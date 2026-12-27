// Interactive approval queue and hard daily spend guard (GrokBot Auto-Review + Codex Approvals).

import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const GRANT_TTL_MS = 15 * 60 * 1000
const MAX_HISTORY = 50
const MAX_PENDING = 40

export const DEFAULT_SAFETY_POLICY = Object.freeze({
  maxDailySpendChangeUsd: 100,
})

export function getSafetyFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_OPS_SAFETY_FILE) {
    return path.resolve(process.env.ECOM_OPS_SAFETY_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-ops', 'safety.json')
}

function todayKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10)
}

function freshState(nowMs = Date.now()) {
  return {
    maxDailySpendChangeUsd: DEFAULT_SAFETY_POLICY.maxDailySpendChangeUsd,
    dailySpendDate: todayKey(nowMs),
    dailySpendChangedUsd: 0,
    alwaysAllowRules: [],
    oneTimeGrants: [],
    pending: [],
    history: [],
  }
}

export function loadSafetyState({ safetyFile = null, now = Date.now() } = {}) {
  const file = getSafetyFile(safetyFile)
  let raw = null
  try {
    if (fs.existsSync(file)) {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    }
  } catch {
    raw = null
  }
  const base = freshState(now)
  const merged = {
    ...base,
    ...(raw && typeof raw === 'object' ? raw : {}),
  }
  const today = todayKey(now)
  if (merged.dailySpendDate !== today) {
    merged.dailySpendDate = today
    merged.dailySpendChangedUsd = 0
  }
  merged.maxDailySpendChangeUsd = Math.max(0, Number(merged.maxDailySpendChangeUsd) || 0)
  merged.dailySpendChangedUsd = Math.max(0, Number(merged.dailySpendChangedUsd) || 0)
  merged.alwaysAllowRules = Array.isArray(merged.alwaysAllowRules) ? merged.alwaysAllowRules : []
  merged.oneTimeGrants = Array.isArray(merged.oneTimeGrants)
    ? merged.oneTimeGrants.filter((g) => g && Number(g.expiresAt) > now)
    : []
  merged.pending = Array.isArray(merged.pending) ? merged.pending : []
  merged.history = Array.isArray(merged.history) ? merged.history : []
  return merged
}

function saveSafetyState(state, { safetyFile = null } = {}) {
  const file = getSafetyFile(safetyFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

function stableStringify(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val)
  if (Array.isArray(val)) return '[' + val.map(stableStringify).join(',') + ']'
  const keys = Object.keys(val).sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(val[k])).join(',') + '}'
}

function computeFingerprint(toolName, args) {
  const h = createHash('sha256')
  h.update(String(toolName || '').toLowerCase())
  h.update('|')
  h.update(stableStringify(args || {}))
  return h.digest('hex').slice(0, 20)
}

function extractEstimatedUsd(args) {
  if (!args || typeof args !== 'object') return 0
  for (const key of [
    'daily_budget',
    'dailyBudget',
    'lifetime_budget',
    'lifetimeBudget',
    'budget',
    'amount',
    'spendCap',
    'estimatedUsd',
    'refund_amount',
    'refundAmount',
  ]) {
    if (args[key] !== undefined && args[key] !== null) {
      const n = Number(String(args[key]).replace(/[^0-9.]/g, ''))
      if (Number.isFinite(n) && n > 0) return Math.round(n * 100) / 100
    }
  }
  const text = stableStringify(args)
  const m = text.match(/\$\s*(\d+(?:\.\d{1,2})?)/)
  if (m) {
    const n = Number(m[1])
    if (Number.isFinite(n) && n > 0) return Math.round(n * 100) / 100
  }
  return 0
}

function safePreview(args) {
  try {
    const raw = stableStringify(args || {})
      .replace(/\b(sk-|ck_|shpat_|ghp_|EAA)[A-Za-z0-9_-]{8,}/g, '[REDACTED]')
      .slice(0, 260)
    return raw
  } catch {
    return '{}'
  }
}

export function classifyToolRisk({ toolName, args } = {}) {
  const name = String(toolName || '').trim().toLowerCase()
  const serialized = stableStringify(args || {}).toLowerCase()

  // Always safe read/status/draft/internal tools
  if (
    /^(read|read_file|view_file|grep|glob|find|ls|list_dir|search|web_search|web_fetch|skill|todo_write|memory_|bot_list|bot_inspect|bot_validate|workflow_list|workflow_inspect|workflow_compile|ecom_workspace_|ecom_ssot_|checkpoint_list|checkpoint_create|safety_guard_status|routine_list|creative_flow_status|creative_gallery_list|creative_stage_upload|creative_cleanup_temp|creative_ingest_downloads|creative_flow_cooldown|composio_status|browser_status|computer_use_status)/.test(
      name,
    )
  ) {
    return { risky: false }
  }

  // Paid API-credit creative generation
  if (name === 'creative_generate_api') {
    const est = extractEstimatedUsd(args) || 0.25
    return {
      risky: true,
      category: 'spend_budget',
      estimatedUsd: est,
      summary: `Generate creative with paid API credits (est. $${est.toFixed(2)})`,
    }
  }

  // Voiceover TTS: free local OS voice runs directly; paid API voices pause for approval
  if (name === 'creative_tts') {
    const prov = String(args?.provider || 'local').trim().toLowerCase()
    if (prov === 'openai' || prov === 'elevenlabs') {
      const est = extractEstimatedUsd(args) || 0.1
      return {
        risky: true,
        category: 'spend_budget',
        estimatedUsd: est,
        summary: `Generate voiceover via paid ${prov} TTS API (est. $${est.toFixed(2)})`,
      }
    }
    return { risky: false }
  }

  // Destructive deletes
  if (
    name === 'bot_delete' ||
    name.includes('delete_product') ||
    name.includes('delete_campaign') ||
    name.includes('drop_table') ||
    ((name === 'bash' || name === 'pwsh') &&
      /(\brm\s+-rf\b|\bremove-item\b.*-recurse|\bdel\s+\/[sfq]|\bgit\s+reset\s+--hard\b|\bgit\s+push\b.*--force)/i.test(
        serialized,
      ))
  ) {
    return {
      risky: true,
      category: 'delete_data',
      estimatedUsd: 0,
      summary: `Destructive delete or force command via ${toolName}`,
    }
  }

  // Refunds and money movement
  if (
    /refund|payout|charge_customer|transfer_funds|send_invoice|create_invoice/.test(name) ||
    (name.includes('composio') && /"refund|"payout|"transfer_funds|"charge/.test(serialized))
  ) {
    const est = extractEstimatedUsd(args)
    return {
      risky: true,
      category: 'refund_money',
      estimatedUsd: est,
      summary: est > 0 ? `Refund or money movement ($${est.toFixed(2)}) via ${toolName}` : `Refund or money movement via ${toolName}`,
    }
  }

  // Ad spend, budgets, or turning ads live
  if (
    /set_budget|update_budget|meta_set_budget|meta_set_status|set_spend_limit/.test(name) ||
    (name.includes('composio') &&
      /(daily_budget|lifetime_budget|ad_budget|campaign_budget|status"\s*:\s*"active")/.test(serialized))
  ) {
    const est = extractEstimatedUsd(args)
    return {
      risky: true,
      category: 'spend_budget',
      estimatedUsd: est,
      summary:
        est > 0
          ? `Change ad spend/budget ($${est.toFixed(2)}) via ${toolName}`
          : `Change live ad status or budget via ${toolName}`,
    }
  }

  // Live store publishes or git push
  if (
    /publish_theme|publish_product|publish_policies|shopify_.*update|shopify_.*create/.test(name) ||
    ((name === 'bash' || name === 'pwsh') && /\bgit\s+push\b/i.test(serialized)) ||
    (name.includes('composio') && /(publish_product|publish_theme|create_product|update_product)/.test(serialized))
  ) {
    return {
      risky: true,
      category: 'live_publish',
      estimatedUsd: 0,
      summary: `Publish or push live changes via ${toolName}`,
    }
  }

  // External messages (email, Slack, Discord, Telegram, SMS)
  if (
    /send_email|send_reply|send_message|post_message|send_sms|send_draft/.test(name) ||
    (name.includes('composio') &&
      /(gmail_send|send_email|slack_.*post|discord_.*send|telegram_.*send|send_message|reply_to)/.test(serialized))
  ) {
    return {
      risky: true,
      category: 'send_external',
      estimatedUsd: 0,
      summary: `Send an external message via ${toolName}`,
    }
  }

  return { risky: false }
}

export function evaluateSafetyGuard({
  toolName,
  args,
  botId = '',
  safetyFile = null,
  now = Date.now(),
} = {}) {
  const risk = classifyToolRisk({ toolName, args })
  if (!risk.risky) {
    return { kind: 'allow', risky: false }
  }

  const state = loadSafetyState({ safetyFile, now })
  const fingerprint = computeFingerprint(toolName, args)
  const projectedDaily = state.dailySpendChangedUsd + (risk.estimatedUsd || 0)
  const overCap =
    risk.category === 'spend_budget' &&
    risk.estimatedUsd > 0 &&
    projectedDaily > state.maxDailySpendChangeUsd

  // Check one-time grant for exact action retry
  const grantIdx = state.oneTimeGrants.findIndex((g) => g.fingerprint === fingerprint && g.expiresAt > now)
  if (grantIdx !== -1) {
    state.oneTimeGrants.splice(grantIdx, 1)
    if (risk.category === 'spend_budget' && risk.estimatedUsd > 0) {
      state.dailySpendChangedUsd = Math.round(projectedDaily * 100) / 100
    }
    saveSafetyState(state, { safetyFile })
    return { kind: 'allow', risky: true, via: 'one-time-grant', category: risk.category }
  }

  // Check Always-Allow rules (never bypasses daily spend cap!)
  if (!overCap) {
    const allowedRule = state.alwaysAllowRules.find(
      (r) => r.category === risk.category && r.toolName === String(toolName || '').toLowerCase(),
    )
    if (allowedRule) {
      if (risk.category === 'spend_budget' && risk.estimatedUsd > 0) {
        state.dailySpendChangedUsd = Math.round(projectedDaily * 100) / 100
      }
      saveSafetyState(state, { safetyFile })
      return { kind: 'allow', risky: true, via: 'always-allow', category: risk.category }
    }
  }

  // Dedupe identical pending approval
  let entry = state.pending.find((p) => p.fingerprint === fingerprint)
  if (!entry) {
    entry = {
      id: `ap-${Date.now()}-${randomUUID().slice(0, 8)}`,
      createdAt: new Date(now).toISOString(),
      botId: String(botId || '').slice(0, 64),
      toolName: String(toolName || ''),
      category: risk.category,
      summary: risk.summary,
      estimatedUsd: risk.estimatedUsd || 0,
      overCap,
      argsPreview: safePreview(args),
      fingerprint,
    }
    state.pending.unshift(entry)
    if (state.pending.length > MAX_PENDING) state.pending = state.pending.slice(0, MAX_PENDING)
    saveSafetyState(state, { safetyFile })
  }

  const capNote = overCap
    ? ` Daily spend cap alert: $${projectedDaily.toFixed(2)} exceeds your $${state.maxDailySpendChangeUsd.toFixed(2)}/day limit.`
    : ''
  return {
    kind: 'require_approval',
    entry,
    overCap,
    reason: `Safety Approval Required: ${entry.summary}.${capNote} Ask the owner to open Manage -> Approvals & Undo to click Allow Once, Always Allow, or Deny before retrying.`,
  }
}

export function decideApproval({
  approvalId,
  decision,
  safetyFile = null,
  now = Date.now(),
} = {}) {
  const act = String(decision || '').trim().toLowerCase()
  if (!['allow-once', 'always-allow', 'deny'].includes(act)) {
    throw new Error('decision must be allow-once, always-allow, or deny.')
  }
  const state = loadSafetyState({ safetyFile, now })
  const idx = state.pending.findIndex((p) => p.id === approvalId)
  if (idx === -1) {
    throw new Error(`Pending approval not found: ${approvalId}`)
  }
  const [item] = state.pending.splice(idx, 1)

  if (act === 'allow-once' || act === 'always-allow') {
    state.oneTimeGrants.push({
      id: `gr-${randomUUID().slice(0, 8)}`,
      fingerprint: item.fingerprint,
      expiresAt: now + GRANT_TTL_MS,
      category: item.category,
      estimatedUsd: item.estimatedUsd || 0,
    })
  }

  if (act === 'always-allow') {
    const toolNorm = String(item.toolName || '').toLowerCase()
    const exists = state.alwaysAllowRules.some(
      (r) => r.category === item.category && r.toolName === toolNorm,
    )
    if (!exists) {
      state.alwaysAllowRules.push({
        id: `rule-${randomUUID().slice(0, 8)}`,
        category: item.category,
        toolName: toolNorm,
        createdAt: new Date(now).toISOString(),
      })
    }
  }

  state.history.unshift({
    ...item,
    decision: act,
    decidedAt: new Date(now).toISOString(),
  })
  if (state.history.length > MAX_HISTORY) state.history = state.history.slice(0, MAX_HISTORY)

  saveSafetyState(state, { safetyFile })
  return {
    ok: true,
    approvalId,
    decision: act,
    pendingCount: state.pending.length,
    item,
  }
}

export function updateSafetySettings({
  maxDailySpendChangeUsd,
  removeRuleId,
  resetDailySpend = false,
  safetyFile = null,
  now = Date.now(),
} = {}) {
  const state = loadSafetyState({ safetyFile, now })
  if (maxDailySpendChangeUsd !== undefined && maxDailySpendChangeUsd !== null) {
    const num = Number(maxDailySpendChangeUsd)
    if (!Number.isFinite(num) || num < 0) {
      throw new Error('maxDailySpendChangeUsd must be a non-negative number.')
    }
    state.maxDailySpendChangeUsd = Math.round(num * 100) / 100
  }
  if (removeRuleId) {
    state.alwaysAllowRules = state.alwaysAllowRules.filter((r) => r.id !== removeRuleId)
  }
  if (resetDailySpend) {
    state.dailySpendChangedUsd = 0
  }
  saveSafetyState(state, { safetyFile })
  return {
    ok: true,
    status: getSafetyStatus({ safetyFile, now }),
  }
}

export function getSafetyStatus({ safetyFile = null, now = Date.now() } = {}) {
  const state = loadSafetyState({ safetyFile, now })
  return {
    maxDailySpendChangeUsd: state.maxDailySpendChangeUsd,
    dailySpendDate: state.dailySpendDate,
    dailySpendChangedUsd: state.dailySpendChangedUsd,
    pendingCount: state.pending.length,
    pending: state.pending,
    alwaysAllowRules: state.alwaysAllowRules,
    history: state.history.slice(0, 20),
  }
}
