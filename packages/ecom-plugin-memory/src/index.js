import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  archiveFact,
  BOT_CHAR_LIMIT,
  buildMemoryPromptBlock,
  getDefaultMemoryDir,
  getDefaultSessionsRoot,
  getMemoryStatus,
  listBotCheckpoints,
  listBotMemories,
  listFacts,
  mutateBotEntry,
  mutateCuratedEntry,
  mutateProjectEntry,
  projectInfoFromCwd,
  readBotMemory,
  readMemorySettings,
  recordCompactionCheckpoint,
  recordFact,
  searchMemory,
  shouldNudgeAutoMemory,
  syncDshSessions,
  writeBotMemory,
  writeCuratedMemory,
  writeMemorySettings,
  writeProjectMemory,
} from './store.js'

export const name = 'ecom-memory'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = path.join(PLUGIN_ROOT, 'skills')

const sessionSnapshots = new Map()
const sessionBotIds = new Map()
let syncTimer = null

export function extractSummaryText(summaryField) {
  if (typeof summaryField === 'string') return summaryField.trim()
  if (Array.isArray(summaryField)) {
    return summaryField
      .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text.trim())
      .filter(Boolean)
      .join('\n')
  }
  return ''
}

export function resolveBotIdFromSession(session, ctx = null) {
  let presetId = null
  try {
    const agentPresets = ctx?.get?.('agentPresets')
    if (agentPresets && typeof agentPresets.presetForSession === 'function' && session) {
      presetId = agentPresets.presetForSession(session)
    }
  } catch {
    presetId = null
  }
  if (!presetId) {
    presetId =
      session?.header?.agentPreset ||
      session?.agentPreset ||
      session?.presetId ||
      null
  }
  if (typeof presetId === 'string' && presetId.startsWith('bot-')) {
    return presetId.slice(4) || null
  }
  const sid = session?.id || session?.session?.id
  if (sid && sessionBotIds.has(sid)) {
    return sessionBotIds.get(sid) || null
  }
  return null
}

export class SessionMemoryTracker {
  constructor() {
    this.sessions = new Map()
  }

  get(sessionId) {
    const key = sessionId || '__default__'
    if (!this.sessions.has(key)) {
      this.sessions.set(key, {
        userTurnsSinceReview: 0,
        lastUserText: '',
        wroteMemoryThisTurn: false,
        hadToolErrorThisTurn: false,
        compactedSinceReview: false,
        nudgedThisTurn: false,
        botId: null,
      })
    }
    return this.sessions.get(key)
  }

  setBotId(sessionId, botId) {
    const st = this.get(sessionId)
    st.botId = botId ? String(botId).trim().toLowerCase() : null
  }

  onTurnStart(sessionId) {
    const st = this.get(sessionId)
    st.wroteMemoryThisTurn = false
    st.hadToolErrorThisTurn = false
    st.nudgedThisTurn = false
    st.userTurnsSinceReview += 1
  }

  onUserMessage(sessionId, text) {
    const st = this.get(sessionId)
    const cleaned = String(text ?? '').trim()
    if (cleaned) st.lastUserText = cleaned
  }

  onToolResult(sessionId, toolName, result) {
    const st = this.get(sessionId)
    const tool = String(toolName || '').trim().toLowerCase()
    const isErr = Boolean(result?.isError || result?.error || result?.ok === false)
    if (tool === 'memory_write' && !isErr) {
      st.wroteMemoryThisTurn = true
      st.userTurnsSinceReview = 0
      st.compactedSinceReview = false
      st.hadToolErrorThisTurn = false
      return
    }
    if (isErr && !tool.startsWith('memory_')) {
      st.hadToolErrorThisTurn = true
    }
  }

  onCompaction(sessionId) {
    const st = this.get(sessionId)
    st.compactedSinceReview = true
  }

  evaluateTurnStopping({ sessionId, memoryDir = getDefaultMemoryDir(), botId = null } = {}) {
    const st = this.get(sessionId)
    if (st.nudgedThisTurn) {
      return { shouldSteer: false, reason: 'already-nudged' }
    }
    const settings = readMemorySettings(memoryDir)
    if (!settings.autoMemory) {
      return { shouldSteer: false, reason: 'auto-disabled' }
    }
    const resolvedBotId = botId || st.botId || null
    const check = shouldNudgeAutoMemory({
      userTurnsSinceReview: st.userTurnsSinceReview,
      wroteMemoryThisTurn: st.wroteMemoryThisTurn,
      lastUserText: st.lastUserText,
      reviewEveryTurns: settings.reviewEveryTurns,
      compactedSinceReview: st.compactedSinceReview,
      hadToolErrorThisTurn: st.hadToolErrorThisTurn,
      isBotSession: Boolean(resolvedBotId),
    })
    if (!check.shouldNudge) {
      return { shouldSteer: false, reason: check.reason }
    }
    st.nudgedThisTurn = true
    st.userTurnsSinceReview = 0
    st.compactedSinceReview = false
    st.hadToolErrorThisTurn = false

    const targetHint = resolvedBotId
      ? `Save bot-specific lessons, proven steps, mistakes to avoid, or active forever-chat goals with \`memory_write(target: "bot", botId: "${resolvedBotId}")\` or \`memory_write(target: "fact", scope: "bot:${resolvedBotId}", kind: "lesson|playbook|mistake|state")\`.`
      : 'Save standing personal preferences with `memory_write(target: "user")`, global facts with `target: "memory"`, or workspace decisions with `target: "project"`.'

    const triggerLabel =
      check.reason === 'post-compaction'
        ? 'This chat recently compacted.'
        : check.reason === 'error-lesson'
          ? 'A tool step failed earlier in this turn.'
          : check.reason === 'preference-or-decision'
            ? 'The user stated a lasting preference, rule, or correction.'
            : 'Periodic memory review.'

    return {
      shouldSteer: true,
      reason: check.reason,
      message: [
        `Automatic Memory Check (${triggerLabel}):`,
        targetHint,
        'Only save genuinely durable facts (never secrets or temporary chatter). If nothing durable changed, finish without writing anything. Do not mention this memory check in your reply.',
      ].join(' '),
    }
  }

  delete(sessionId) {
    this.sessions.delete(sessionId || '__default__')
  }
}

export function getSessionCwd(session, fallbackCwd = null) {
  return session?.header?.cwd || session?.cwd || fallbackCwd || process.cwd()
}

function snapshotKey(sessionId, cwd, botId) {
  const sid = sessionId || '__default__'
  const pSlug = cwd ? projectInfoFromCwd(cwd).slug : 'global'
  const bSlug = botId ? String(botId).trim().toLowerCase() : 'none'
  return `${sid}::${pSlug}::${bSlug}`
}

export function getFrozenMemorySnapshot(sessionId, memoryDir = getDefaultMemoryDir(), cwd = null, botId = null) {
  const key = snapshotKey(sessionId, cwd, botId)
  if (!sessionSnapshots.has(key)) {
    sessionSnapshots.set(key, buildMemoryPromptBlock(memoryDir, { cwd, botId }))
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

function scheduleBackgroundSync(delayMs = 3000) {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    syncTimer = null
    try {
      syncDshSessions(getDefaultMemoryDir(), getDefaultSessionsRoot())
    } catch {
      // Non-fatal background sync.
    }
  }, delayMs)
  if (typeof syncTimer.unref === 'function') syncTimer.unref()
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
          ...getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: body.projectSlug || null,
            botId: body.botId || null,
          }),
          facts: listFacts(dir, { limit: 60 }),
        },
      }
    }
    if (endpoint === 'saveFile') {
      const target = String(body.target || '').trim().toLowerCase()
      const updated =
        target === 'project'
          ? writeProjectMemory(dir, body.projectSlug || body.cwd || process.cwd(), body.content)
          : target === 'bot'
            ? writeBotMemory(dir, body.botId, body.content, body.botName || '')
            : writeCuratedMemory(dir, target, body.content)
      return {
        ok: true,
        value: {
          updated,
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: target === 'project' ? updated.slug : body.projectSlug || null,
            botId: target === 'bot' ? updated.botId : body.botId || null,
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
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: body.projectSlug || null,
            botId: body.botId || null,
          }),
        },
      }
    }
    if (endpoint === 'syncSessions') {
      const sync = syncDshSessions(dir, sRoot)
      return {
        ok: true,
        value: {
          sync,
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: body.projectSlug || null,
            botId: body.botId || null,
          }),
        },
      }
    }
    if (endpoint === 'search') {
      const res = searchMemory(dir, {
        query: body.query,
        scope: body.scope || 'all',
        limit: body.limit || 12,
        projectSlug: body.projectSlug || null,
        botId: body.botId || null,
      })
      return { ok: true, value: res }
    }
    if (endpoint === 'checkpoints') {
      return {
        ok: true,
        value: listBotCheckpoints(dir, {
          botId: body.botId || null,
          sessionId: body.sessionId || null,
          limit: body.limit || 12,
        }),
      }
    }
    if (endpoint === 'facts') {
      return {
        ok: true,
        value: listFacts(dir, {
          scope: body.scope || null,
          status: body.status || 'active',
          kind: body.kind || null,
          limit: body.limit || 100,
        }),
      }
    }
    if (endpoint === 'addFact') {
      const fact = recordFact(dir, {
        scope: body.scope || 'global',
        key: body.key,
        value: body.value,
        kind: body.kind || 'fact',
      })
      return {
        ok: true,
        value: {
          fact,
          facts: listFacts(dir, { limit: 60 }),
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: body.projectSlug || null,
            botId: body.botId || null,
          }),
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
          status: getMemoryStatus(dir, {
            cwd: body.cwd || null,
            projectSlug: body.projectSlug || null,
            botId: body.botId || null,
          }),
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

function registerMemoryTools(tCtx, rootCtx = null) {
  tCtx.tools.register(
    defineTool({
      name: 'memory_read',
      description:
        'Read global basic memory (USER.md and MEMORY.md), the active project memory (PROJECT.md), deep bot memory (BOT.md, lessons, and compaction checkpoints), and SQLite FTS5 archive stats.',
      parameters: {
        botId: {
          type: 'string',
          description: 'Optional bot slug id to inspect (defaults to the active bot session when inside a bot chat).',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          const lines = [
            `USER.md (${value.user.chars}/${value.user.limit} chars, ${value.user.percent}%):`,
            value.user.content.trim() || '(empty)',
            '',
            `MEMORY.md (${value.memory.chars}/${value.memory.limit} chars, ${value.memory.percent}%):`,
            value.memory.content.trim() || '(empty)',
            '',
            `Project ${value.activeProject?.name || 'workspace'} (${value.activeProject?.chars || 0}/${value.activeProject?.limit || 2600} chars):`,
            value.activeProject?.content?.trim() || '(empty)',
          ]
          if (value.activeBot) {
            lines.push(
              '',
              `Bot ${value.activeBot.name || value.activeBot.botId} (${value.activeBot.chars}/${value.activeBot.limit} chars):`,
              value.activeBot.content.trim() || '(empty)',
            )
            if (value.botCheckpoints?.length) {
              lines.push(`Recent compaction checkpoints (${value.botCheckpoints.length}):`)
              for (const cp of value.botCheckpoints.slice(0, 3)) {
                lines.push(`- [${String(cp.createdAt || '').slice(0, 10)}] ${String(cp.summary || '').slice(0, 220)}`)
              }
            }
          }
          lines.push(
            '',
            `Archive: ${value.stats.activeFacts} active facts, ${value.stats.botCheckpoints || 0} checkpoints, ${value.stats.indexedSessions} indexed chats (${value.stats.indexedChunks} messages), ${value.projects?.length || 0} project(s), ${value.bots?.length || 0} bot(s).`,
          )
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(args, exec) {
        const cwd = getSessionCwd(exec?.agent?.session, exec?.cwd)
        const activeBotId = args?.botId || resolveBotIdFromSession(exec?.agent?.session, rootCtx)
        return getMemoryStatus(getDefaultMemoryDir(), { cwd, botId: activeBotId || null })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'memory_write',
      description:
        'Save, replace, or remove a durable memory entry. Use "user" for global personal preferences, "memory" for global basic facts, "project" for active workspace decisions, "bot" for deep per-bot forever-chat memory, or "fact" for structured scoped key/value facts/lessons. Rejects secrets and enforces strict character caps.',
      parameters: {
        target: {
          type: 'string',
          required: true,
          description: 'Where to write: "user", "memory", "project", "bot", or "fact".',
        },
        action: {
          type: 'string',
          description: 'Operation for user/memory/project/bot: "add", "replace", or "remove" (default: "add").',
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
          description: 'Optional fact scope when target is "fact" (e.g. "global", "project:<slug>", "bot:<id>").',
        },
        key: {
          type: 'string',
          description: 'Required fact key when target is "fact" (supersedes previous active fact with same scope+key).',
        },
        kind: {
          type: 'string',
          description: 'Optional fact kind when target is "fact": "fact", "lesson", "playbook", "decision", "mistake", or "state".',
        },
        botId: {
          type: 'string',
          description: 'Optional explicit bot slug id when target is "bot" or "fact" (defaults to the active bot session).',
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
              ? `Saved ${value.fact.kind || 'fact'} [${value.fact.scope}] ${value.fact.key}: ${value.fact.value}`
              : value.updated.target === 'bot'
                ? `Updated bot memory "${value.updated.botId}" (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`
                : value.updated.target === 'project'
                  ? `Updated project memory "${value.updated.name}" (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`
                  : `Updated ${value.updated.target.toUpperCase()}.md (${value.updated.chars}/${value.updated.limit} chars, ${value.updated.percent}%).`,
          },
        ],
      },
      async execute(args, exec) {
        const dir = getDefaultMemoryDir()
        const target = String(args.target || '').trim().toLowerCase()
        const sessionBotId = resolveBotIdFromSession(exec?.agent?.session, rootCtx)
        if (target === 'fact') {
          const defaultScope = args.botId
            ? `bot:${String(args.botId).trim().toLowerCase()}`
            : sessionBotId
              ? `bot:${sessionBotId}`
              : 'global'
          const fact = recordFact(dir, {
            scope: args.scope || defaultScope,
            key: args.key || args.oldText || args.content.slice(0, 40),
            value: args.content,
            kind: args.kind || 'fact',
          })
          return { fact }
        }
        if (target === 'bot') {
          const resolvedBotId = args.botId || sessionBotId
          if (!resolvedBotId) {
            throw new Error('Specify botId when calling memory_write with target="bot" outside a bot chat.')
          }
          const updated = mutateBotEntry(dir, resolvedBotId, {
            action: args.action || 'add',
            content: args.content,
            oldText: args.oldText || '',
          })
          return { updated }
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
        'Search past DSH conversations, compaction checkpoints, and saved structured facts/lessons locally via SQLite FTS5. Optionally filter by projectSlug or botId.',
      parameters: {
        query: {
          type: 'string',
          required: true,
          description: 'Keywords to search across past chats, compaction checkpoints, and saved facts.',
        },
        scope: {
          type: 'string',
          description: 'Search scope: "all", "sessions", "facts", "checkpoints", or "bot" (default: "all").',
        },
        projectSlug: {
          type: 'string',
          description: 'Optional project slug to narrow results to one workspace.',
        },
        botId: {
          type: 'string',
          description: 'Optional bot slug id to narrow results to one bot.',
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
              lines.push(`- [${f.scope}${f.kind && f.kind !== 'fact' ? `/${f.kind}` : ''}] ${f.key}: ${f.value}`)
            }
          }
          if (value.checkpoints?.length) {
            if (lines.length) lines.push('')
            lines.push('Matching Compaction Checkpoints:')
            for (const cp of value.checkpoints) {
              lines.push(`- [${cp.botId} · ${String(cp.createdAt || '').slice(0, 10)}] ${cp.snippet}`)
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
            lines.push(`No memory, checkpoint, or past chat matches found for "${value.query}".`)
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
          botId: args.botId || null,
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

export function apply(ctx, opts = {}) {
  const memTracker = new SessionMemoryTracker()
  const memDirFn = () => opts.memoryDir || getDefaultMemoryDir()
  const sessionsRootFn = () => opts.sessionsRoot || getDefaultSessionsRoot()

  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerMemoryTools(tCtx, ctx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-memory',
            order: 40,
            text: (assembleCtx) => {
              const sid = assembleCtx?.session?.id || '__default__'
              const cwd = getSessionCwd(assembleCtx?.session)
              const botId = resolveBotIdFromSession(assembleCtx?.session, ctx)
              return getFrozenMemorySnapshot(sid, memDirFn(), cwd, botId)
            },
          }),
        'ecom-memory: frozen global + project + deep bot snapshot section',
      )
    })

    if (typeof ctx.on === 'function') {
      ctx.on('session/event', (session, event) => {
        const sid = session?.id
        const type = event?.type
        if (!sid || !type) return
        if (type === 'agent-preset/selected' && typeof event?.data?.agentPreset === 'string') {
          const preset = event.data.agentPreset
          if (preset.startsWith('bot-')) {
            const bid = preset.slice(4)
            sessionBotIds.set(sid, bid)
            memTracker.setBotId(sid, bid)
          }
        } else if (type === 'turn/start') {
          memTracker.onTurnStart(sid)
        } else if (type === 'user/message') {
          const txt = extractSummaryText(event?.data?.content)
          if (txt) memTracker.onUserMessage(sid, txt)
        } else if (type === 'compaction/summary') {
          try {
            const summary = extractSummaryText(event?.data?.summary || event?.data?.content)
            const botId = resolveBotIdFromSession(session, ctx) || '_general'
            if (summary) {
              recordCompactionCheckpoint(memDirFn(), {
                botId,
                sessionId: sid,
                compactionId: event?.data?.compactionId || '',
                summary,
                tokenCount: Number(event?.data?.shadowedTokenCount) || 0,
              })
            }
          } catch {
            // Non-fatal checkpoint capture.
          }
          invalidateMemorySnapshot(sid)
          memTracker.onCompaction(sid)
          if (!opts.memoryDir) scheduleBackgroundSync(500)
        } else if (type.startsWith('compaction/')) {
          invalidateMemorySnapshot(sid)
          memTracker.onCompaction(sid)
        } else if (type === 'turn/end') {
          if (!opts.memoryDir) scheduleBackgroundSync(3000)
        }
      })

      ctx.on('tools/result', (exec, result) => {
        try {
          const sid = exec?.agent?.session?.id || exec?.agent?.id
          if (!sid) return
          memTracker.onToolResult(sid, exec?.name, result)
        } catch {
          // Non-fatal observer.
        }
      })

      ctx.on('agent/turn-stopping', async ({ agent }) => {
        try {
          const sid = agent?.session?.id || agent?.id
          if (!sid) return
          const botId = resolveBotIdFromSession(agent?.session || agent, ctx)
          const res = memTracker.evaluateTurnStopping({
            sessionId: sid,
            memoryDir: memDirFn(),
            botId,
          })
          if (res.shouldSteer && typeof agent?.steer === 'function') {
            agent.steer({
              id: randomUUID(),
              role: 'user',
              timestamp: Date.now(),
              content: [{ type: 'text', text: res.message }],
              source: { kind: 'user' },
            })
          }
        } catch {
          // Never block turn shutdown on unexpected memory hook error.
        }
      })
    }

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-memory', (endpoint, payload) =>
        handleMemoryRpc(endpoint, payload, { memoryDir: memDirFn(), sessionsRoot: sessionsRootFn() }),
      )
    })
  } else if (ctx.tools) {
    registerMemoryTools(ctx, ctx)
  }
}
