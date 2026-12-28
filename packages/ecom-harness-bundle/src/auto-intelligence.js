import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const KNOWN_MODEL_EFFORTS = new Map([
  // Kimi Code Plan
  ['kimi-code/k3.2-flash', ['low', 'medium', 'high']],
  ['kimi-code/k3.1-pro', ['off', 'low', 'medium', 'high']],
  ['kimi-code/kimi-for-coding', ['off', 'low', 'medium', 'high']],
  // Moonshot AI / Kimi
  ['moonshot-kimi/kimi-k3.2-flash', ['low', 'medium', 'high']],
  ['moonshot-kimi/kimi-k3.1-pro', ['off', 'low', 'medium', 'high']],
  ['moonshot-kimi/kimi-k3.1-pro-highspeed', ['off', 'low', 'medium', 'high']],
  // Alibaba Model Studio
  ['alibaba-model-studio/qwen4-max', ['off', 'low', 'medium', 'high']],
  ['alibaba-model-studio/qwen3.8-max', ['off', 'low', 'medium', 'high']],
  ['alibaba-model-studio/qwen3.8-flash', ['off', 'low', 'medium', 'high']],
  // Alibaba Coding Plan
  ['alibaba-coding-plan/qwen4-max', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/qwen3.8-max', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/qwen3.7-plus', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/qwen3.6-plus', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/qwen3.5-plus', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/kimi-k2.5', ['off', 'low', 'medium', 'high']],
  ['alibaba-coding-plan/glm-5', ['off', 'low', 'medium', 'high']],
  // GLM Coding Plan (Z.AI)
  ['glm-coding-plan/glm-5.4', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5.3', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5.3-flash', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5.2', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5.1', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5-turbo', ['off', 'low', 'medium', 'high']],
  ['glm-coding-plan/glm-5', ['off', 'low', 'medium', 'high']],
])

const TIER_RANK = {
  off: 0,
  minimal: 1,
  low: 2,
  medium: 3,
  high: 4,
  xhigh: 5,
  max: 6,
}

const EFFORT_PREFERENCES = {
  low: ['low', 'minimal', 'off', 'medium'],
  medium: ['medium', 'low', 'high'],
  high: ['high', 'xhigh', 'max', 'medium'],
  xhigh: ['xhigh', 'max', 'high', 'medium'],
}

export function getAutoIntelConfigPath(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_AUTO_INTEL_FILE) return path.resolve(process.env.ECOM_AUTO_INTEL_FILE)
  return path.join(os.homedir(), '.dsh', 'ecom-auto-intelligence.json')
}

export function readAutoIntelConfig(override = null) {
  const file = getAutoIntelConfigPath(override)
  try {
    if (!fs.existsSync(file)) return { enabled: true }
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return {
      enabled: parsed?.enabled !== false,
    }
  } catch {
    return { enabled: true }
  }
}

export function setAutoIntelEnabled(enabled, override = null) {
  const file = getAutoIntelConfigPath(override)
  const next = {
    enabled: Boolean(enabled),
    updatedAt: new Date().toISOString(),
  }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
  return next
}

const TRIVIAL_CHAT_RE =
  /^(hi|hey|hello|yo|thanks|thank you|thx|ok|okay|yes|no|nope|yup|yep|sure|cool|nice|great|awesome|love it|looks good|push it|commit it|run it|status|help|got it|sounds good)[!?. ]*$/i
const DEEP_CUE_RE =
  /\b(think hard|think really hard|deep dive|ultrathink|step by step|thoroughly|carefully analyze|root cause|from scratch|full architecture|comprehensive audit)\b/i
const MAX_CUE_RE = /\b(ultrathink|think really hard|maximum reasoning)\b/i
const FAST_CUE_RE = /\b(quick|briefly|short answer|just say|one line|tldr|tl;dr|yes or no)\b/i
const STACK_OR_CODE_RE =
  /```|\b(TypeError|ReferenceError|SyntaxError|AssertionError|RangeError|ENOENT|EACCES|HTTP\s+5\d\d|stack trace)\b|Error:|at\s+file:\/\//i
const ANALYSIS_WORD_RE = /\b(analyze|compare|audit|review|explain|debug|fix|inspect|read)\b/i
const HARD_KEYWORD_GROUPS = [
  /\b(architect|architecture|design .* system|migration|schema|database)\b/i,
  /\b(debug|diagnose|refactor|optimize|performance|memory leak|race condition|fix .* bug)\b/i,
  /\b(strategy|compare|tradeoff|trade-off|audit|security|vulnerability)\b/i,
  /\b(workflow|multi-agent|subagent|teamwork|\/goal|\/teamwork|bot_team_run|pipeline)\b/i,
]
const MEDIUM_KEYWORD_RE =
  /\b(write|draft|edit|update|create|build|make|summarize|research|search|check|review|email|script|hook|ad copy|shopify|meta ads|composio|browser)\b/i

export function classifyTaskDifficulty({
  text = '',
  attachmentsCount = 0,
  step = 1,
  hadToolError = false,
} = {}) {
  const raw = String(text ?? '').trim()
  const len = raw.length
  const attCount = Math.max(0, Number(attachmentsCount) || 0)
  const stepNum = Math.max(1, Number(step) || 1)
  const isErr = Boolean(hadToolError)

  // Fast-path trivial greetings and tiny confirmations when no errors or deep loop steps exist
  if (
    len > 0 &&
    len <= 45 &&
    attCount === 0 &&
    stepNum < 4 &&
    !isErr &&
    TRIVIAL_CHAT_RE.test(raw) &&
    !DEEP_CUE_RE.test(raw)
  ) {
    return { tier: 'low', score: 0, reason: 'Quick chat' }
  }

  let score = 0
  const reasons = []
  let preferMax = false

  if (DEEP_CUE_RE.test(raw)) {
    score += 5
    reasons.push('deep cue')
    if (MAX_CUE_RE.test(raw)) preferMax = true
  }
  if (FAST_CUE_RE.test(raw)) {
    score -= 3
    reasons.push('quick cue')
  }

  if (len >= 160) {
    score += 1
    reasons.push('detailed prompt')
  }
  if (len >= 450) score += 2
  if (len >= 1100) score += 2

  const bulletLines = raw
    .split(/\r?\n/)
    .filter((l) => /^\s*([-*]|\d+[.)])\s+\S/.test(l)).length
  if (bulletLines >= 3) {
    score += 2
    reasons.push('multi-part list')
  }

  if (STACK_OR_CODE_RE.test(raw)) {
    score += 3
    reasons.push('code or error trace')
  }

  const questionCount = (raw.match(/\?/g) || []).length
  if (questionCount >= 2) {
    score += 1
    reasons.push('multiple questions')
  }

  if (attCount >= 1) {
    score += ANALYSIS_WORD_RE.test(raw) ? 2 : 1
    reasons.push('attachments')
  }

  let hardHits = 0
  for (const re of HARD_KEYWORD_GROUPS) {
    if (re.test(raw)) hardHits += 1
  }
  if (hardHits > 0) {
    score += Math.min(6, hardHits * 2)
    reasons.push('complex task')
  } else if (MEDIUM_KEYWORD_RE.test(raw)) {
    score += 2
    reasons.push('standard work')
  }

  // Mid-turn adaptive escalation
  if (isErr) {
    score += 2
    reasons.push('tool error recovery')
  }
  if (stepNum >= 7) {
    score += 3
    reasons.push('deep multi-step loop')
  } else if (stepNum >= 4) {
    score += 2
    reasons.push('multi-step loop')
  }

  let tier = 'low'
  if (preferMax && score >= 6) tier = 'xhigh'
  else if (score >= 5) tier = 'high'
  else if (score >= 2) tier = 'medium'

  if (isErr && tier === 'low') tier = 'medium'

  return {
    tier,
    score,
    reason: reasons.length > 0 ? reasons.join(', ') : 'Quick chat',
  }
}

export function pickEffortForModel(tier, supportedEfforts) {
  if (!Array.isArray(supportedEfforts) || supportedEfforts.length === 0) return undefined
  const allowed = new Set(supportedEfforts.map((e) => String(e).trim().toLowerCase()).filter(Boolean))
  const prefs = EFFORT_PREFERENCES[tier] || EFFORT_PREFERENCES.medium
  for (const candidate of prefs) {
    if (allowed.has(candidate)) return candidate
  }
  return supportedEfforts[0]
}

function extractUserMessageInfo(msg) {
  if (!msg || msg.role !== 'user') return null
  const content = msg.content
  if (typeof content === 'string') {
    return { text: content.trim(), attachmentsCount: 0 }
  }
  if (!Array.isArray(content)) return null
  const texts = []
  let attachmentsCount = 0
  for (const block of content) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text)
    else if (block.type === 'image' || block.type === 'file' || block.type === 'attachment') {
      attachmentsCount += 1
    }
  }
  const text = texts.join('\n').trim()
  if (!text && attachmentsCount === 0) return null
  return { text, attachmentsCount }
}

function isToolResultError(data) {
  if (!data || typeof data !== 'object') return false
  if (data.isError === true || data.ok === false) return true
  if (data.error) return true
  if (data.result && typeof data.result === 'object' && data.result.isError === true) return true
  return false
}

export function installAutoIntelligence(ctx, { configFile = null } = {}) {
  const effortCache = new Map(KNOWN_MODEL_EFFORTS)
  const warmingKeys = new Set()
  const sessionState = new Map()
  const applyingSessions = new Set()
  let lastDecision = null

  const getState = (sessionId) => {
    let st = sessionState.get(sessionId)
    if (!st) {
      st = {
        lastUserText: '',
        lastAttachmentsCount: 0,
        step: 1,
        hadToolError: false,
        lastTier: null,
        lastEffort: null,
        lastReason: '',
        lastScore: 0,
      }
      sessionState.set(sessionId, st)
    }
    return st
  }

  const warmModelEfforts = (provider, model) => {
    if (!provider || !model) return
    const key = `${provider}/${model}`
    if (effortCache.has(key) || warmingKeys.has(key)) return
    const llm = ctx?.get?.('llm')
    if (!llm || typeof llm.resolveModelInfo !== 'function') return
    warmingKeys.add(key)
    Promise.resolve()
      .then(() => llm.resolveModelInfo(provider, model))
      .then((info) => {
        const efforts = Array.isArray(info?.reasoning?.efforts)
          ? info.reasoning.efforts.map((e) => (typeof e === 'string' ? e : e?.id)).filter(Boolean)
          : []
        effortCache.set(key, efforts)
      })
      .catch(() => {
        // Leave uncached so a later call can retry once the adapter mounts.
      })
      .finally(() => {
        warmingKeys.delete(key)
      })
  }

  const applyScaledEffort = (session, st, { escalateOnly = false } = {}) => {
    if (!readAutoIntelConfig(configFile).enabled) return
    const agents = ctx?.get?.('agents')
    const agent = agents && typeof agents.get === 'function' ? agents.get(session.id) : null
    if (!agent || !agent.model || typeof agent.model.current !== 'function' || typeof agent.model.select !== 'function') {
      return
    }
    const sel = agent.model.current()
    if (!sel || !sel.provider || !sel.model) return
    const key = `${sel.provider}/${sel.model}`
    warmModelEfforts(sel.provider, sel.model)
    const supported = effortCache.get(key)
    if (!Array.isArray(supported) || supported.length === 0) return

    const decision = classifyTaskDifficulty({
      text: st.lastUserText,
      attachmentsCount: st.lastAttachmentsCount,
      step: st.step,
      hadToolError: st.hadToolError,
    })
    const targetEffort = pickEffortForModel(decision.tier, supported)
    if (!targetEffort) return

    if (escalateOnly && st.lastEffort) {
      const prevRank = TIER_RANK[st.lastEffort] ?? 0
      const nextRank = TIER_RANK[targetEffort] ?? 0
      if (nextRank <= prevRank) return
    }

    st.lastTier = decision.tier
    st.lastEffort = targetEffort
    st.lastReason = decision.reason
    st.lastScore = decision.score
    lastDecision = {
      sessionId: session.id,
      provider: sel.provider,
      model: sel.model,
      tier: decision.tier,
      effort: targetEffort,
      score: decision.score,
      reason: decision.reason,
      updatedAt: new Date().toISOString(),
    }

    if (sel.reasoningEffort === targetEffort) return
    applyingSessions.add(session.id)
    try {
      agent.model.select({
        provider: sel.provider,
        model: sel.model,
        reasoningEffort: targetEffort,
      })
    } finally {
      applyingSessions.delete(session.id)
    }
  }

  const handleRpc = async (endpoint, payload) => {
    try {
      const body = payload && typeof payload === 'object' ? payload : {}
      if (endpoint === 'status') {
        return {
          ok: true,
          value: {
            enabled: readAutoIntelConfig(configFile).enabled,
            lastDecision,
          },
        }
      }
      if (endpoint === 'setEnabled') {
        const next = setAutoIntelEnabled(Boolean(body.enabled), configFile)
        return {
          ok: true,
          value: {
            enabled: next.enabled,
            lastDecision,
          },
        }
      }
      if (endpoint === 'classify') {
        return {
          ok: true,
          value: classifyTaskDifficulty(body),
        }
      }
      return {
        ok: false,
        error: {
          code: 'ecom-auto-intelligence/unknown-endpoint',
          message: `Unknown endpoint: ${endpoint}`,
          details: {},
        },
      }
    } catch (err) {
      return {
        ok: false,
        error: {
          code: 'ecom-auto-intelligence/error',
          message: err instanceof Error ? err.message : String(err),
          details: {},
        },
      }
    }
  }

  if (typeof ctx.on === 'function') {
    ctx.on('llm/adapters-updated', () => {
      for (const k of [...effortCache.keys()]) {
        if (!KNOWN_MODEL_EFFORTS.has(k)) effortCache.delete(k)
      }
    })

    ctx.on('session/event', (session, event) => {
      if (!session || !session.id || !event) return
      const st = getState(session.id)
      if (event.type === 'agent/inbox/spliced') {
        const inserted = Array.isArray(event.data?.inserted) ? event.data.inserted : []
        for (const msg of inserted) {
          const info = extractUserMessageInfo(msg)
          if (info) {
            st.lastUserText = info.text
            st.lastAttachmentsCount = info.attachmentsCount
          }
        }
      } else if (event.type === 'user/message') {
        const info = extractUserMessageInfo(event.data)
        if (info) {
          st.lastUserText = info.text
          st.lastAttachmentsCount = info.attachmentsCount
        }
      } else if (event.type === 'model/selection') {
        if (!applyingSessions.has(session.id) && event.data?.provider && event.data?.model) {
          warmModelEfforts(event.data.provider, event.data.model)
        }
      } else if (event.type === 'turn/start') {
        st.step = 1
        st.hadToolError = false
        st.lastEffort = null
        applyScaledEffort(session, st, { escalateOnly: false })
      } else if (event.type === 'tool/result') {
        if (isToolResultError(event.data)) {
          st.hadToolError = true
        }
      } else if (event.type === 'step/end') {
        st.step += 1
        if (st.hadToolError || st.step >= 4) {
          applyScaledEffort(session, st, { escalateOnly: true })
        }
      }
    })
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-auto-intelligence', (endpoint, payload) =>
        handleRpc(endpoint, payload),
      )
    })
  }

  return {
    handleRpc,
    getLastDecision: () => lastDecision,
    getEffortCache: () => effortCache,
  }
}
