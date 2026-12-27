// Scheduled bot routines with webhook, Telegram, Slack, email, and in-app alert support.

import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const MAX_HISTORY = 10

export const DEFAULT_ROUTINES = Object.freeze([
  {
    id: 'morning-ads-check',
    name: 'Morning Meta Ads & Bleeder Check',
    botId: 'media-buyer-auditor',
    enabled: false,
    scheduleType: 'daily',
    time: '08:00',
    weekday: 1,
    channel: 'in_app',
    webhookUrl: '',
    prompt:
      'Audit active ad campaigns against the active product SSOT.md target CPA and ROAS. Flag bleeders, rising CPMs, and winners to watch. Do NOT make any live edits; deliver a short plain-English morning brief.',
    lastRunAt: null,
    lastStatus: null,
    lastSummary: '',
    history: [],
  },
  {
    id: 'daily-store-digest',
    name: 'Daily Store & Support Digest',
    botId: 'store-support-ops',
    enabled: false,
    scheduleType: 'daily',
    time: '18:00',
    weekday: 1,
    channel: 'in_app',
    webhookUrl: '',
    prompt:
      'Check today\'s orders, fulfillment status, and open customer support items via connected Composio apps. Return a calm 5-line end-of-day digest highlighting anything urgent that needs approval.',
    lastRunAt: null,
    lastStatus: null,
    lastSummary: '',
    history: [],
  },
  {
    id: 'weekly-competitor-sweep',
    name: 'Weekly Competitor & Creative Spy',
    botId: 'research-scout',
    enabled: false,
    scheduleType: 'weekly',
    time: '09:00',
    weekday: 1,
    channel: 'in_app',
    webhookUrl: '',
    prompt:
      'Check active competitors and trending creative angles for the active store/product. Save a short scannable brief with source links inside the active product research/ folder.',
    lastRunAt: null,
    lastStatus: null,
    lastSummary: '',
    history: [],
  },
])

export function getRoutinesFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_OPS_ROUTINES_FILE) {
    return path.resolve(process.env.ECOM_OPS_ROUTINES_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-ops', 'routines.json')
}

function normalizeTime(raw) {
  const m = String(raw || '08:00').trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return '08:00'
  const hh = Math.max(0, Math.min(23, Number(m[1])))
  const mm = Math.max(0, Math.min(59, Number(m[2])))
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

function cleanSlug(raw) {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return s || `routine-${randomUUID().slice(0, 6)}`
}

function readRaw(file) {
  try {
    if (!fs.existsSync(file)) return null
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeRaw(file, routines) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(routines, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

export function listRoutines({ routinesFile = null } = {}) {
  const file = getRoutinesFile(routinesFile)
  let list = readRaw(file)
  if (!list) {
    list = DEFAULT_ROUTINES.map((r) => ({ ...r, history: [] }))
    writeRaw(file, list)
  }
  return {
    ok: true,
    routines: list,
  }
}

export function saveRoutine(input = {}, { routinesFile = null } = {}) {
  const file = getRoutinesFile(routinesFile)
  const { routines } = listRoutines({ routinesFile: file })
  const id = cleanSlug(input.id || input.name)
  const scheduleType = input.scheduleType === 'weekly' ? 'weekly' : 'daily'
  const channel = ['in_app', 'webhook', 'telegram', 'slack', 'email'].includes(input.channel)
    ? input.channel
    : 'in_app'
  const weekday = Number.isInteger(Number(input.weekday))
    ? Math.max(0, Math.min(6, Number(input.weekday)))
    : 1
  const existingIdx = routines.findIndex((r) => r.id === id)
  const prev = existingIdx >= 0 ? routines[existingIdx] : null

  const next = {
    id,
    name: String(input.name || prev?.name || id).trim().slice(0, 100),
    botId: String(input.botId || prev?.botId || 'research-scout').trim().slice(0, 64),
    enabled: typeof input.enabled === 'boolean' ? input.enabled : Boolean(prev?.enabled),
    scheduleType,
    time: normalizeTime(input.time || prev?.time || '08:00'),
    weekday,
    channel,
    webhookUrl: String(input.webhookUrl ?? prev?.webhookUrl ?? '').trim().slice(0, 500),
    prompt: String(input.prompt || prev?.prompt || '').trim().slice(0, 2000),
    lastRunAt: prev?.lastRunAt || null,
    lastStatus: prev?.lastStatus || null,
    lastSummary: prev?.lastSummary || '',
    history: Array.isArray(prev?.history) ? prev.history : [],
  }

  if (!next.prompt) {
    throw new Error('Routine prompt instructions are required.')
  }

  if (existingIdx >= 0) routines[existingIdx] = next
  else routines.push(next)
  writeRaw(file, routines)
  return { ok: true, routine: next }
}

export function toggleRoutine(id, enabled, { routinesFile = null } = {}) {
  const file = getRoutinesFile(routinesFile)
  const { routines } = listRoutines({ routinesFile: file })
  const target = routines.find((r) => r.id === id)
  if (!target) throw new Error(`Routine not found: ${id}`)
  target.enabled = Boolean(enabled)
  writeRaw(file, routines)
  return { ok: true, routine: target }
}

export function deleteRoutine(id, { routinesFile = null } = {}) {
  const file = getRoutinesFile(routinesFile)
  const { routines } = listRoutines({ routinesFile: file })
  const next = routines.filter((r) => r.id !== id)
  if (next.length === routines.length) {
    throw new Error(`Routine not found: ${id}`)
  }
  writeRaw(file, next)
  return { ok: true, deletedId: id }
}

export function isRoutineDue(routine, nowDate = new Date()) {
  if (!routine || !routine.enabled) return false
  const [hh, mm] = normalizeTime(routine.time).split(':').map(Number)
  if (nowDate.getHours() !== hh || nowDate.getMinutes() !== mm) return false
  if (routine.scheduleType === 'weekly' && nowDate.getDay() !== Number(routine.weekday ?? 1)) {
    return false
  }
  if (routine.lastRunAt) {
    const last = new Date(routine.lastRunAt)
    if (
      !Number.isNaN(last.getTime()) &&
      last.getFullYear() === nowDate.getFullYear() &&
      last.getMonth() === nowDate.getMonth() &&
      last.getDate() === nowDate.getDate() &&
      last.getHours() === nowDate.getHours() &&
      last.getMinutes() === nowDate.getMinutes()
    ) {
      return false
    }
  }
  return true
}

export function recordRoutineRun({
  id,
  status = 'ok',
  summary = '',
  output = '',
  routinesFile = null,
  now = new Date(),
} = {}) {
  const file = getRoutinesFile(routinesFile)
  const { routines } = listRoutines({ routinesFile: file })
  const target = routines.find((r) => r.id === id)
  if (!target) throw new Error(`Routine not found: ${id}`)
  const iso = now instanceof Date ? now.toISOString() : new Date(now).toISOString()
  target.lastRunAt = iso
  target.lastStatus = status
  target.lastSummary = String(summary || output || '').slice(0, 300)
  target.history = Array.isArray(target.history) ? target.history : []
  target.history.unshift({
    at: iso,
    status,
    summary: target.lastSummary,
  })
  if (target.history.length > MAX_HISTORY) {
    target.history = target.history.slice(0, MAX_HISTORY)
  }
  writeRaw(file, routines)
  return { ok: true, routine: target }
}

export async function deliverWebhookNotification(webhookUrl, payload, { fetchImpl = fetch } = {}) {
  const raw = String(webhookUrl || '').trim()
  if (!raw) return { ok: false, skipped: true }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return { ok: false, error: 'Invalid webhook URL.' }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Webhook URL must use http or https.' }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetchImpl(parsed.toString(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    return { ok: res.ok, status: res.status }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  } finally {
    clearTimeout(timer)
  }
}

export function buildRoutinePrompt({ routine, ssotPrompt = '' } = {}) {
  const lines = [
    `[Scheduled Routine: ${routine?.name || 'Unnamed'}]`,
    String(routine?.prompt || '').trim(),
  ]
  if (ssotPrompt) {
    lines.push('', ssotPrompt)
  }
  const ch = String(routine?.channel || 'in_app')
  if (ch === 'telegram' || ch === 'slack' || ch === 'email') {
    lines.push(
      '',
      `Delivery note: The owner asked for alerts on ${ch}. If ${ch} is connected via Composio, prepare or send the concise summary while respecting approval rules.`,
    )
  }
  lines.push(
    '',
    'Keep the final answer crisp, scannable, and plain English so it works well as a short notification summary.',
  )
  return lines.join('\n')
}

function textFromContent(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim()
}

export function extractLastAssistantText(session, maxChars = 1200) {
  if (!session || typeof session !== 'object') return ''
  const sources = [session.events, session.messages]
  for (const list of sources) {
    if (!Array.isArray(list)) continue
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i]
      if (!item || typeof item !== 'object') continue
      // Direct message object
      if (item.role === 'assistant') {
        const txt = textFromContent(item.content)
        if (txt) return txt.slice(0, maxChars)
      }
      // Event-wrapped assistant message
      if (item.type === 'message' || item.type === 'assistant/message' || item.type === 'turn/assistant') {
        const msg = item.message || item.data || item.payload || item
        if (msg && (msg.role === 'assistant' || item.type !== 'message')) {
          const txt = textFromContent(msg.content ?? msg.text)
          if (txt) return txt.slice(0, maxChars)
        }
      }
    }
  }
  return ''
}
