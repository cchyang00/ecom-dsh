import { randomUUID } from 'node:crypto'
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
  mutateProjectEntry,
  projectInfoFromCwd,
  readMemorySettings,
  recordFact,
  searchMemory,
  shouldNudgeAutoMemory,
  syncDshSessions,
  writeCuratedMemory,
  writeMemorySettings,
  writeProjectMemory,
} from './store.js'

export const name = 'ecom-memory'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = path.join(PLUGIN_ROOT, 'skills')

const sessionSnapshots = new Map()
const sessionTrackers = new Map()
let syncTimer = null

function getTracker(sessionId) {
  const key = sessionId || '__default__'
  if (!sessionTrackers.has(key)) {
    sessionTrackers.set(key, {
      userTurnsSinceReview: 0,
      wroteMemoryThisTurn: false,
      nudgedThisTurn: false,
      lastUserText: '',
    })
  }
  return sessionTrackers.get(key)
}

export function getSessionCwd(session, fallbackCwd = null) {
  return session?.header?.cwd || session?.cwd || fallbackCwd || process.cwd()
}

function snapshotKey(sessionId, cwd) {
  const sid = sessionId || '__default__'
  const pSlug = cwd ? projectInfoFromCwd(cwd).slug : 'global'
  return `${sid}::${pSlug}`
}

export function getFrozenMemorySnapshot(sessionId, memoryDir = getDefaultMemoryDir(), cwd = null) {
  const key = snapshotKey(sessionId, cwd)
  if (!sessionSnapshots.has(key)) {
    sessionSnapshots.set(key, buildMemoryPromptBlock(memoryDir, { cwd }))
  }
  return sessionSnapshots.get(key)
}

export function invalidateMemorySnapshot(sessionId) {
  if (!sessionId) {
    sessionSnapshots.clear()
    return
  }
  const prefix = `${sessionId}::`
  for (const k of [...sessionSnapshots.keys()]) {
    if (k === sessionId || k.startsWith(prefix)) {
      sessionSnapshots.delete(k)
    }
  }
}

function scheduleBackgroundSync() {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    syncTimer = null
    try {
      syncDshSessions(getDefaultMemoryDir(), getDefaultSessionsRoot())
    } catch {
      // Non-fatal background sync.
    }
  }, 3000)
  if (typeof syncTimer.unref === 'function') syncTimer.unref()
}

function extractPlainUserText(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text.trim())
    .filter(Boolean)
    .join('\n')
}

function makeSteerMessage(text) {
  return {
    id: randomUUID(),
    role: 'user',
    timestamp: Date.now(),
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }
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
          ...getMemoryStatus(dir, { cwd: body.cwd || null, projectSlug: body.projectSlug || null }),
          facts: listFacts(dir, { limit: 60 }),
        },
      }
    }
    if (endpoint === 'saveFile') {
      const target = String(body.target || '').trim().toLowerCase()
      const updated =
        target === 'project'
          ? writeProjectMemory(dir, body.projectSlug || body.cwd || process.cwd(), body.content)
          : writeCuratedMemory(dir, target, body.content)
      return {
        ok: true,
        value: {
          updated,
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: target === 'project' ? updated.slug : body.projectSlug || null,
          }),
        },
      }
    }
    if (endpoint === 'setSettings') {
      const settings = writeMemorySettings(dir, body)
      return {
        ok: true,
        value: {
          settings,
          status: getMemoryStatus(dir, { cwd: body.cwd || null, projectSlug: body.projectSlug || null }),
        },
      }
    }
    if (endpoint === 'syncSessions') {
      const sync = syncDshSessions(dir, sRoot)
      return {
        ok: true,
        value: {
          sync,
          status: getMemoryStatus(dir, { cwd: body.cwd || null, projectSlug: body.projectSlug || null }),
        },
      }
    }
    if (endpoint === 'search') {
      const res = searchMemory(dir, {
        query: body.query,
        scope: body.scope || 'all',
        limit: body.limit || 12,
        projectSlug: body.projectSlug || null,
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
          status: getMemoryStatus(dir, { cwd: body.cwd || null, projectSlug: body.projectSlug || null }),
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
          status: getMemoryStatus(dir, { cwd: body.cwd || null, projectSlug: body.projectSlug || null }),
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
        'Read global basic memory (USER.md and MEMORY.md), the active project memory (PROJECT.md scoped to the current workspace folder), known projects, and SQLite FTS5 archive stats.',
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
              `Project ${value.activeProject?.name || 'workspace'} (${value.activeProject?.chars || 0}/${value.activeProject?.limit || 2600} chars):`,
              value.activeProject?.content?.trim() || '(empty)',
              '',
              `Archive: ${value.stats.activeFacts} active facts, ${value.stats.indexedSessions} indexed chats (${value.stats.indexedChunks} messages), ${value.projects?.length || 0} project(s).`,
            ].join('\n'),
          },
        ],
      },
      async execute(_args, exec) {
        const cwd = getSessionCwd(exec?.agent?.session, exec?.cwd)
        return getMemoryStatus(getDefaultMemoryDir(), { cwd })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'memory_write',
      description:
        'Save, replace, or remove a durable memory entry. Use "user" for global personal preferences, "memory" for global basic facts, "project" for active workspace decisions, or "fact" for structured scoped key/value facts. Rejects secrets and enforces strict character caps.',
      parameters: {
        target: {
          type: 'string',
          required: true,
          description: 'Where to write: "user", "memory", "project", or "fact".',
        },
        action: {
          type: 'string',
          description: 'Operation for user/memory/project: "add", "replace", or "remove" (default: "add").',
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
          description: 'Optional fact scope when target is "fact" (e.g. "global", "project:<slug>").',
        },
        key: {
          type: 'string',
          description: 'Required fact key when target is "fact" (supersedes previous active fact with same scope+key).',
        },
        projectSlug: {
          type: 'string',
          description: 'Optional explicit project slug or folder path when target is "project" (defaults to current workspace folder).',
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
              : value.updated.target === 'project'
                ? `Updated project memory "${value.updated.name}" (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`
                : `Updated ${value.updated.target.toUpperCase()}.md (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`,
          },
        ],
      },
      async execute(args, exec) {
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
        if (target === 'project') {
          const cwd = args.projectSlug || getSessionCwd(exec?.agent?.session, exec?.cwd)
          const updated = mutateProjectEntry(dir, cwd, {
            action: args.action || 'add',
            content: args.content,
            oldText: args.oldText || '',
          })
          return { updated }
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
        'Search past DSH conversations and saved structured facts locally via SQLite FTS5. Optionally filter by projectSlug or sync new session logs first.',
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
        projectSlug: {
          type: 'string',
          description: 'Optional project slug to narrow results to one workspace.',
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
            // Non-fatal: still search already indexed sessions and facts.
          }
        }
        return searchMemory(dir, {
          query: args.query,
          scope: args.scope || 'all',
          limit: args.limit || 10,
          projectSlug: args.projectSlug || null,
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
              const cwd = getSessionCwd(assembleCtx?.session)
              return getFrozenMemorySnapshot(sid, getDefaultMemoryDir(), cwd)
            },
          }),
        'ecom-memory: frozen global + project snapshot section',
      )
    })

    if (typeof ctx.on === 'function') {
      ctx.on('tools/result', (exec) => {
        if (exec?.name === 'memory_write') {
          const sid = exec?.agent?.id || exec?.agent?.session?.id
          const st = getTracker(sid)
          st.wroteMemoryThisTurn = true
          st.userTurnsSinceReview = 0
        }
      })

      ctx.on('session/event', (session, event) => {
        const sid = session?.id
        const type = event?.type
        if (!sid || !type) return
        if (type.startsWith('compaction/')) {
          invalidateMemorySnapshot(sid)
        } else if (type === 'turn/start') {
          const st = getTracker(sid)
          st.wroteMemoryThisTurn = false
          st.nudgedThisTurn = false
        } else if (type === 'user/message') {
          const st = getTracker(sid)
          const txt = extractPlainUserText(event.data?.content)
          if (txt) {
            st.lastUserText = txt
            st.userTurnsSinceReview += 1
          }
        } else if (type === 'turn/end') {
          scheduleBackgroundSync()
        }
      })

      ctx.on('agent/turn-stopping', async ({ agent }) => {
        try {
          const settings = readMemorySettings(getDefaultMemoryDir())
          if (!settings.autoMemory) return
          const sid = agent?.id || agent?.session?.id
          const st = getTracker(sid)
          if (st.nudgedThisTurn) return
          const check = shouldNudgeAutoMemory({
            userTurnsSinceReview: st.userTurnsSinceReview,
            wroteMemoryThisTurn: st.wroteMemoryThisTurn,
            lastUserText: st.lastUserText,
            reviewEveryTurns: settings.reviewEveryTurns,
          })
          if (check.shouldNudge && typeof agent?.steer === 'function') {
            st.nudgedThisTurn = true
            st.userTurnsSinceReview = 0
            agent.steer(
              makeSteerMessage(
                'Silent Hermes memory check: briefly check if this conversation revealed any NEW durable user preference (`memory_write` target `"user"`), global basic fact (`"memory"`), or project-specific decision (`"project"`). If yes, save it concisely with zero secrets. If nothing durable changed, do not write anything. Then complete your response cleanly.',
              ),
            )
          }
        } catch {
          // Never block turn shutdown on unexpected auto-memory errors.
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
