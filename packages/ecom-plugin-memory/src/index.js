import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  archiveFact,
  buildMemoryPromptBlock,
  getDefaultMemoryDir,
  getDefaultSessionsRoot,
  getMemoryStatus,
  listFacts,
  mutateCuratedEntry,
  recordFact,
  searchMemory,
  syncDshSessions,
  writeCuratedMemory,
} from './store.js'

export const name = 'ecom-memory'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = path.join(PLUGIN_ROOT, 'skills')

const sessionSnapshots = new Map()

export function getFrozenMemorySnapshot(sessionId, memoryDir = getDefaultMemoryDir()) {
  const key = sessionId || '__default__'
  if (!sessionSnapshots.has(key)) {
    sessionSnapshots.set(key, buildMemoryPromptBlock(memoryDir))
  }
  return sessionSnapshots.get(key)
}

export function invalidateMemorySnapshot(sessionId) {
  if (!sessionId) {
    sessionSnapshots.clear()
    return
  }
  sessionSnapshots.delete(sessionId)
}

export function readMemorySkill(slug = 'hermes-memory') {
  const cleaned = String(slug ?? 'hermes-memory').trim().toLowerCase()
  if (!cleaned || !/^[a-z0-9-]+$/.test(cleaned)) {
    throw new Error(`Invalid skill slug: ${JSON.stringify(slug)}`)
  }
  const skillFile = path.resolve(SKILLS_DIR, cleaned, 'SKILL.md')
  const rel = path.relative(SKILLS_DIR, skillFile)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Skill path escapes plugin directory: ${cleaned}`)
  }
  if (!fs.existsSync(skillFile)) {
    throw new Error(`Skill not found: ${cleaned}`)
  }
  return {
    name: cleaned,
    slug: cleaned,
    content: fs.readFileSync(skillFile, 'utf8'),
  }
}

export async function handleMemoryRpc(endpoint, payload, { memoryDir, sessionsRoot } = {}) {
  try {
    const dir = memoryDir || getDefaultMemoryDir()
    const sRoot = sessionsRoot || getDefaultSessionsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}

    if (endpoint === 'status') {
      return {
        ok: true,
        value: {
          ...getMemoryStatus(dir),
          facts: listFacts(dir, { limit: 60 }),
        },
      }
    }
    if (endpoint === 'saveFile') {
      const updated = writeCuratedMemory(dir, body.target, body.content)
      return {
        ok: true,
        value: {
          updated,
          status: getMemoryStatus(dir),
        },
      }
    }
    if (endpoint === 'syncSessions') {
      const sync = syncDshSessions(dir, sRoot)
      return {
        ok: true,
        value: {
          sync,
          status: getMemoryStatus(dir),
        },
      }
    }
    if (endpoint === 'search') {
      const res = searchMemory(dir, {
        query: body.query,
        scope: body.scope || 'all',
        limit: body.limit || 12,
      })
      return { ok: true, value: res }
    }
    if (endpoint === 'facts') {
      return {
        ok: true,
        value: listFacts(dir, { scope: body.scope || null, status: body.status || 'active', limit: body.limit || 100 }),
      }
    }
    if (endpoint === 'addFact') {
      const fact = recordFact(dir, { scope: body.scope || 'global', key: body.key, value: body.value })
      return {
        ok: true,
        value: {
          fact,
          facts: listFacts(dir, { limit: 60 }),
          status: getMemoryStatus(dir),
        },
      }
    }
    if (endpoint === 'archiveFact') {
      const res = archiveFact(dir, body.id)
      return {
        ok: true,
        value: {
          ...res,
          facts: listFacts(dir, { limit: 60 }),
          status: getMemoryStatus(dir),
        },
      }
    }
    if (endpoint === 'clearSnapshot') {
      invalidateMemorySnapshot(body.sessionId || null)
      return { ok: true, value: { cleared: true } }
    }
    if (endpoint === 'skill') {
      return { ok: true, value: readMemorySkill(body.slug || 'hermes-memory') }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-memory/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-memory/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerMemoryTools(tCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'memory_read',
      description:
        'Read bounded hot memory (USER.md and MEMORY.md) with character budgets, utilization, and local SQLite FTS5 archive stats.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: [
              `USER.md (${value.user.chars}/${value.user.limit} chars, ${value.user.percent}%):`,
              value.user.content.trim() || '(empty)',
              '',
              `MEMORY.md (${value.memory.chars}/${value.memory.limit} chars, ${value.memory.percent}%):`,
              value.memory.content.trim() || '(empty)',
              '',
              `Archive: ${value.stats.activeFacts} active facts, ${value.stats.indexedSessions} indexed chats (${value.stats.indexedChunks} messages).`,
            ].join('\n'),
          },
        ],
      },
      async execute() {
        return getMemoryStatus(getDefaultMemoryDir())
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'memory_write',
      description:
        'Save, replace, or remove a durable entry in bounded USER.md, MEMORY.md, or structured facts ledger. Rejects secrets and enforces strict character caps.',
      parameters: {
        target: {
          type: 'string',
          required: true,
          description: 'Where to write: "user", "memory", or "fact".',
        },
        action: {
          type: 'string',
          description: 'Operation for user/memory: "add", "replace", or "remove" (default: "add").',
        },
        content: {
          type: 'string',
          required: true,
          description: 'Compact 1-sentence entry or fact value (never include secrets or API keys).',
        },
        oldText: {
          type: 'string',
          description: 'Existing substring to match when action is "replace" or "remove".',
        },
        scope: {
          type: 'string',
          description: 'Optional fact scope when target is "fact" (e.g. "global", "bot:harness-builder").',
        },
        key: {
          type: 'string',
          description: 'Required fact key when target is "fact" (supersedes previous active fact with same scope+key).',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: value.fact
              ? `Saved fact [${value.fact.scope}] ${value.fact.key}: ${value.fact.value}`
              : `Updated ${value.updated.target.toUpperCase()}.md (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`,
          },
        ],
      },
      async execute(args) {
        const dir = getDefaultMemoryDir()
        const target = String(args.target || '').trim().toLowerCase()
        if (target === 'fact') {
          const fact = recordFact(dir, {
            scope: args.scope || 'global',
            key: args.key || args.oldText || args.content.slice(0, 40),
            value: args.content,
          })
          return { fact }
        }
        const updated = mutateCuratedEntry(dir, {
          target,
          action: args.action || 'add',
          content: args.content,
          oldText: args.oldText || '',
        })
        return { updated }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'memory_search',
      description:
        'Search past DSH conversations and saved structured facts locally via SQLite FTS5. Optionally syncs new session logs before searching.',
      parameters: {
        query: {
          type: 'string',
          required: true,
          description: 'Keywords to search across past chats and saved facts.',
        },
        scope: {
          type: 'string',
          description: 'Search scope: "all", "sessions", or "facts" (default: "all").',
        },
        limit: {
          type: 'number',
          description: 'Max results per group (1-50, default: 10).',
        },
        autoSync: {
          type: 'boolean',
          description: 'When true (default), incrementally index new DSH session files first.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          const lines = []
          if (value.facts?.length) {
            lines.push('Matching Facts:')
            for (const f of value.facts) {
              lines.push(`- [${f.scope}] ${f.key}: ${f.value}`)
            }
          }
          if (value.sessions?.length) {
            if (lines.length) lines.push('')
            lines.push('Matching Past Chats:')
            for (const s of value.sessions) {
              lines.push(`- ${s.title} (${s.role}${s.presetId ? `, ${s.presetId}` : ''}): ${s.snippet}`)
            }
          }
          if (!lines.length) {
            lines.push(`No memory or past chat matches found for "${value.query}".`)
          }
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(args) {
        const dir = getDefaultMemoryDir()
        if (args.autoSync !== false) {
          try {
            syncDshSessions(dir, getDefaultSessionsRoot())
          } catch {
            // Non-fatal: still search already indexed sessions & facts.
          }
        }
        return searchMemory(dir, {
          query: args.query,
          scope: args.scope || 'all',
          limit: args.limit || 10,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'memory_sync_sessions',
      description:
        'Incrementally index recent DSH session transcripts into the local SQLite FTS5 archive for fast episodic recall.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            indexed: { type: 'number', required: true },
            skipped: { type: 'number', required: true },
            totalSessions: { type: 'number', required: true },
            totalMessages: { type: 'number', required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Synced past chats: ${value.indexed} newly indexed, ${value.skipped} unchanged (${value.totalSessions} total sessions, ${value.totalMessages} messages).`,
          },
        ],
      },
      async execute() {
        return syncDshSessions(getDefaultMemoryDir(), getDefaultSessionsRoot())
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerMemoryTools(tCtx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-memory',
            order: 40,
            text: (assembleCtx) => {
              const sid = assembleCtx?.session?.id || '__default__'
              return getFrozenMemorySnapshot(sid, getDefaultMemoryDir())
            },
          }),
        'ecom-memory: frozen snapshot system-prompt section',
      )
    })

    if (typeof ctx.on === 'function') {
      ctx.on('session/event', (session, event) => {
        if (event && typeof event.type === 'string' && event.type.startsWith('compaction/')) {
          if (session?.id) invalidateMemorySnapshot(session.id)
        }
      })
    }

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-memory', (endpoint, payload) =>
        handleMemoryRpc(endpoint, payload),
      )
    })
  } else if (ctx.tools) {
    registerMemoryTools(ctx)
  }
}
