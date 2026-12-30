// Human-paced browser actions, cooldown tracking, human-gate detection, and safe media transfer.

import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPO_ROOT = path.resolve(PLUGIN_ROOT, '..', '..')
const req = createRequire(import.meta.url)

function resolveAgentBrowserEntry() {
  try {
    const pkgPath = req.resolve('agent-browser/package.json')
    const candidate = path.join(path.dirname(pkgPath), 'bin', 'agent-browser.js')
    if (fs.existsSync(candidate)) return candidate
  } catch {
    // fall through to local repo lookup
  }
  const repoCandidate = path.join(REPO_ROOT, 'node_modules', 'agent-browser', 'bin', 'agent-browser.js')
  if (fs.existsSync(repoCandidate)) return repoCandidate
  return null
}

export const PACING_POLICY = Object.freeze({
  defaultMinPauseMs: 900,
  defaultMaxPauseMs: 2400,
  hoverMinMs: 280,
  hoverMaxMs: 650,
  typeChunkMinMs: 110,
  typeChunkMaxMs: 260,
  cooldownsSec: Object.freeze({
    image: 12,
    video_draft: 30,
    upscale_720p: 18,
    submit: 10,
  }),
  batchClipCap: 6,
  batchBreakSec: 1200,
  unusualActivityPauseSec: 3600,
})

export const VALID_PACING_EVENTS = Object.freeze([
  'image',
  'video_draft',
  'upscale_720p',
  'submit',
  'unusual_activity',
  'batch_reset',
  'clear_lockout',
])

export const ALLOWED_PACED_ACTIONS = Object.freeze([
  'open',
  'snapshot',
  'click',
  'fill',
  'type',
  'press',
  'hover',
  'scroll',
  'upload',
  'screenshot',
  'wait',
])

const MEDIA_EXT_INFO = Object.freeze({
  png: { ext: '.png', mime: 'image/png', kind: 'image' },
  jpg: { ext: '.jpg', mime: 'image/jpeg', kind: 'image' },
  webp: { ext: '.webp', mime: 'image/webp', kind: 'image' },
  gif: { ext: '.gif', mime: 'image/gif', kind: 'image' },
  mp4: { ext: '.mp4', mime: 'video/mp4', kind: 'video' },
  webm: { ext: '.webm', mime: 'video/webm', kind: 'video' },
  mov: { ext: '.mov', mime: 'video/quicktime', kind: 'video' },
})

const KNOWN_MEDIA_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.webm', '.mov'])
const IN_PROGRESS_EXT_RE = /\.(?:crdownload|part|tmp|download)$/i
const MAX_MEDIA_BYTES = 300 * 1024 * 1024
const WINDOWS_RESERVED_RE = /^(con|prn|aux|nul|com\d|lpt\d)$/i

const GATE_CHECKS = [
  {
    kind: 'captcha',
    re: /captcha|verify you are human|i['\u2019]?m not a robot|recaptcha|hcaptcha|cloudflare turnstile/i,
    reason: 'Verification or CAPTCHA challenge detected. Pause and ask the user to complete it directly in the visible browser.',
  },
  {
    kind: 'rate_limit',
    re: /PUBLIC_ERROR_UNUSUAL_ACTIVITY|unusual activity|too many requests|rate limit exceeded|try again later/i,
    reason: 'Site rate-limit or unusual-activity notice detected. Stop retries and pause for a cooldown break.',
  },
  {
    kind: '2fa',
    re: /2-step verification|two-factor|verify it['\u2019]?s you|enter verification code|use your passkey/i,
    reason: 'Two-factor or passkey check detected. Pause and ask the user to verify directly in the visible browser.',
  },
  {
    kind: 'login',
    re: /accounts\.google\.com\/(?:v3\/signin|signin|ServiceLogin)|sign in to continue|enter your password|choose an account/i,
    reason: 'Sign-in screen detected. Pause and ask the user to log in once inside the Persistent Browser window.',
  },
]

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function clampPause(val, fallback) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(0, Math.min(15000, Math.round(n)))
}

export function pickHumanPauseMs({
  minMs = PACING_POLICY.defaultMinPauseMs,
  maxMs = PACING_POLICY.defaultMaxPauseMs,
  rng = Math.random,
} = {}) {
  const lo = clampPause(minMs, PACING_POLICY.defaultMinPauseMs)
  const hi = Math.max(lo, clampPause(maxMs, Math.max(lo, PACING_POLICY.defaultMaxPauseMs)))
  if (hi === lo) return lo
  const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0))
  return Math.round(lo + r * (hi - lo))
}

export function detectHumanGate(text) {
  const hay = String(text ?? '')
  if (!hay.trim()) return { blocked: false, kind: null, reason: '' }
  for (const check of GATE_CHECKS) {
    if (check.re.test(hay)) {
      return { blocked: true, kind: check.kind, reason: check.reason }
    }
  }
  return { blocked: false, kind: null, reason: '' }
}

export function getPacingStateFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_BROWSER_PACING_FILE) {
    return path.resolve(process.env.ECOM_BROWSER_PACING_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-browser', 'pacing.json')
}

function makeSlotKey(site = 'google-flow', accountSlot = 'u0') {
  const cleanSite = String(site || 'google-flow').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-') || 'google-flow'
  const cleanSlot = String(accountSlot || 'u0').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-') || 'u0'
  return `${cleanSite}:${cleanSlot}`
}

function emptySlotRecord() {
  return {
    lastByAction: {},
    lastSubmitMs: 0,
    videoTimestamps: [],
    unusualActivityUntilMs: 0,
    lastEventNote: '',
  }
}

function readPacingStore(stateFile = null) {
  const file = getPacingStateFile(stateFile)
  try {
    if (!fs.existsSync(file)) return { slots: {} }
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (parsed && typeof parsed === 'object' && parsed.slots && typeof parsed.slots === 'object') {
      return parsed
    }
  } catch {
    // start fresh on unreadable state
  }
  return { slots: {} }
}

function writePacingStore(data, stateFile = null) {
  const file = getPacingStateFile(stateFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

function normalizeActionKey(action) {
  const a = String(action || 'video_draft').trim().toLowerCase()
  if (Object.prototype.hasOwnProperty.call(PACING_POLICY.cooldownsSec, a)) return a
  return 'submit'
}

export function checkPacingCooldown({
  site = 'google-flow',
  accountSlot = 'u0',
  action = 'video_draft',
  stateFile = null,
  now = Date.now(),
} = {}) {
  const key = makeSlotKey(site, accountSlot)
  const act = normalizeActionKey(action)
  const store = readPacingStore(stateFile)
  const rec = store.slots[key] ? { ...emptySlotRecord(), ...store.slots[key] } : emptySlotRecord()
  const windowStart = now - PACING_POLICY.batchBreakSec * 1000
  const recentVideos = (Array.isArray(rec.videoTimestamps) ? rec.videoTimestamps : []).filter(
    (ts) => Number.isFinite(ts) && ts > windowStart,
  )
  const batchClipsUsed = recentVideos.length

  if (Number(rec.unusualActivityUntilMs) > now) {
    const waitSeconds = Math.ceil((Number(rec.unusualActivityUntilMs) - now) / 1000)
    return {
      allowed: false,
      site,
      accountSlot,
      slotKey: key,
      action: act,
      waitSeconds,
      recommendedJitterSec: 0,
      batchClipsUsed,
      batchCap: PACING_POLICY.batchClipCap,
      lockoutActive: true,
      reason: 'Paused after unusual activity notice. Wait for timer or ask the user before resuming.',
    }
  }

  if (act === 'video_draft' && batchClipsUsed >= PACING_POLICY.batchClipCap) {
    const oldest = Math.min(...recentVideos)
    const waitSeconds = Math.max(1, Math.ceil((oldest + PACING_POLICY.batchBreakSec * 1000 - now) / 1000))
    return {
      allowed: false,
      site,
      accountSlot,
      slotKey: key,
      action: act,
      waitSeconds,
      recommendedJitterSec: 0,
      batchClipsUsed,
      batchCap: PACING_POLICY.batchClipCap,
      lockoutActive: false,
      reason: `Batch limit reached (${PACING_POLICY.batchClipCap} video drafts). Take a short break with Flow tab closed.`,
    }
  }

  const lastActionMs = Number(rec.lastByAction?.[act] || 0)
  const lastSubmitMs = Number(rec.lastSubmitMs || 0)
  const minActionMs = PACING_POLICY.cooldownsSec[act] * 1000
  const minSubmitMs = PACING_POLICY.cooldownsSec.submit * 1000

  let waitMs = 0
  if (lastActionMs > 0) {
    waitMs = Math.max(waitMs, lastActionMs + minActionMs - now)
  }
  if (lastSubmitMs > 0) {
    waitMs = Math.max(waitMs, lastSubmitMs + minSubmitMs - now)
  }

  if (waitMs > 0) {
    return {
      allowed: false,
      site,
      accountSlot,
      slotKey: key,
      action: act,
      waitSeconds: Math.ceil(waitMs / 1000),
      recommendedJitterSec: 2,
      batchClipsUsed,
      batchCap: PACING_POLICY.batchClipCap,
      lockoutActive: false,
      reason: 'Respectful pacing cooldown active. Wait before next submit.',
    }
  }

  return {
    allowed: true,
    site,
    accountSlot,
    slotKey: key,
    action: act,
    waitSeconds: 0,
    recommendedJitterSec: 2,
    batchClipsUsed,
    batchCap: PACING_POLICY.batchClipCap,
    lockoutActive: false,
    reason: 'Clear to proceed with normal human pacing.',
  }
}

export function recordPacingEvent({
  site = 'google-flow',
  accountSlot = 'u0',
  event = 'video_draft',
  note = '',
  stateFile = null,
  now = Date.now(),
} = {}) {
  const ev = String(event || '').trim().toLowerCase()
  if (!VALID_PACING_EVENTS.includes(ev)) {
    throw new Error(`Unsupported pacing event "${ev}". Use one of: ${VALID_PACING_EVENTS.join(', ')}`)
  }
  const key = makeSlotKey(site, accountSlot)
  const store = readPacingStore(stateFile)
  const rec = store.slots[key] ? { ...emptySlotRecord(), ...store.slots[key] } : emptySlotRecord()
  rec.lastByAction = rec.lastByAction && typeof rec.lastByAction === 'object' ? { ...rec.lastByAction } : {}
  const windowStart = now - PACING_POLICY.batchBreakSec * 1000
  rec.videoTimestamps = (Array.isArray(rec.videoTimestamps) ? rec.videoTimestamps : []).filter(
    (ts) => Number.isFinite(ts) && ts > windowStart,
  )

  if (ev === 'unusual_activity') {
    rec.unusualActivityUntilMs = now + PACING_POLICY.unusualActivityPauseSec * 1000
  } else if (ev === 'clear_lockout') {
    rec.unusualActivityUntilMs = 0
  } else if (ev === 'batch_reset') {
    rec.videoTimestamps = []
  } else {
    rec.lastByAction[ev] = now
    rec.lastSubmitMs = now
    if (ev === 'video_draft') {
      rec.videoTimestamps.push(now)
    }
  }
  rec.lastEventNote = String(note || '').slice(0, 240)
  store.slots[key] = rec
  writePacingStore(store, stateFile)

  const checkAction =
    ev === 'unusual_activity' || ev === 'clear_lockout' || ev === 'batch_reset' ? 'video_draft' : ev
  return {
    ok: true,
    recordedEvent: ev,
    state: checkPacingCooldown({ site, accountSlot, action: checkAction, stateFile, now }),
  }
}

export function resetPacingCooldown({ site = 'google-flow', accountSlot = 'u0', stateFile = null } = {}) {
  const key = makeSlotKey(site, accountSlot)
  const store = readPacingStore(stateFile)
  delete store.slots[key]
  writePacingStore(store, stateFile)
  return {
    ok: true,
    slotKey: key,
    state: checkPacingCooldown({ site, accountSlot, action: 'video_draft', stateFile }),
  }
}

function validateHttpUrl(raw) {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) throw new Error('URL is required for open action.')
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  let parsed
  try {
    parsed = new URL(withScheme)
  } catch {
    throw new Error(`Invalid URL: ${trimmed}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Only http:// and https:// URLs are allowed: ${parsed.protocol}`)
  }
  return parsed.toString()
}

function splitIntoTypingChunks(text, wordsPerChunk = 3) {
  const raw = String(text ?? '')
  if (!raw) return []
  const tokens = raw.match(/\S+\s*/g)
  if (!tokens) return [raw]
  const chunks = []
  for (let i = 0; i < tokens.length; i += wordsPerChunk) {
    chunks.push(tokens.slice(i, i + wordsPerChunk).join(''))
  }
  return chunks
}

let globalAgentBrowserCache = null

function hasGlobalAgentBrowser() {
  if (globalAgentBrowserCache !== null) return globalAgentBrowserCache
  const probe = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['agent-browser'], {
    stdio: 'ignore',
    shell: false,
    windowsHide: true,
  })
  globalAgentBrowserCache = probe.status === 0
  return globalAgentBrowserCache
}

function defaultExecAgentBrowser({ port, args, timeoutMs = 25000 }) {
  const fullArgs = ['--cdp', String(port), ...args]
  const entryJs = resolveAgentBrowserEntry()
  if (entryJs) {
    const res = spawnSync(process.execPath, [entryJs, ...fullArgs], {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: timeoutMs,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return {
      status: res.status ?? (res.error ? 1 : 0),
      stdout: String(res.stdout || ''),
      stderr: String(res.stderr || (res.error ? res.error.message : '')),
    }
  }

  const binName = process.platform === 'win32' ? 'agent-browser.cmd' : 'agent-browser'
  const localBin = path.join(REPO_ROOT, 'node_modules', '.bin', binName)
  if (fs.existsSync(localBin)) {
    const res = spawnSync(localBin, fullArgs, {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: timeoutMs,
      shell: process.platform === 'win32',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return {
      status: res.status ?? (res.error ? 1 : 0),
      stdout: String(res.stdout || ''),
      stderr: String(res.stderr || (res.error ? res.error.message : '')),
    }
  }

  if (hasGlobalAgentBrowser()) {
    const res = spawnSync('agent-browser', fullArgs, {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: timeoutMs,
      shell: process.platform === 'win32',
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return {
      status: res.status ?? (res.error ? 1 : 0),
      stdout: String(res.stdout || ''),
      stderr: String(res.stderr || (res.error ? res.error.message : '')),
    }
  }

  const res =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npx', '-y', 'agent-browser@latest', ...fullArgs], {
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: Math.max(timeoutMs, 30000),
          shell: false,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe'],
        })
      : spawnSync('npx', ['-y', 'agent-browser@latest', ...fullArgs], {
          cwd: process.cwd(),
          encoding: 'utf8',
          timeout: Math.max(timeoutMs, 30000),
          shell: false,
          stdio: ['ignore', 'pipe', 'pipe'],
        })
  return {
    status: res.status ?? (res.error ? 1 : 0),
    stdout: String(res.stdout || ''),
    stderr: String(res.stderr || (res.error ? res.error.message : '')),
  }
}

export async function runPacedBrowserAction({
  port = 9355,
  action,
  target = '',
  value = '',
  files = [],
  minPauseMs,
  maxPauseMs,
  hoverFirst = true,
  humanTyping = true,
  timeoutMs = 20000,
  sleepFn = defaultSleep,
  execFn = defaultExecAgentBrowser,
  rng = Math.random,
} = {}) {
  const act = String(action || '').trim().toLowerCase()
  if (!ALLOWED_PACED_ACTIONS.includes(act)) {
    throw new Error(`Unsupported browser action "${act}". Use one of: ${ALLOWED_PACED_ACTIONS.join(', ')}`)
  }
  const cleanPort = Number.isInteger(Number(port)) ? Number(port) : 9355
  let waitedMs = 0

  const doSleep = async (ms) => {
    if (ms <= 0) return
    waitedMs += ms
    await sleepFn(ms)
  }

  if (act === 'wait') {
    const pause = pickHumanPauseMs({
      minMs: minPauseMs ?? 1200,
      maxMs: maxPauseMs ?? 3000,
      rng,
    })
    await doSleep(pause)
    return {
      ok: true,
      pausedForHuman: false,
      gate: { blocked: false, kind: null, reason: '' },
      action: act,
      port: cleanPort,
      waitedMs,
      output: `Paused naturally for ${waitedMs}ms.`,
    }
  }

  const prePause = pickHumanPauseMs({
    minMs: minPauseMs ?? PACING_POLICY.defaultMinPauseMs,
    maxMs: maxPauseMs ?? PACING_POLICY.defaultMaxPauseMs,
    rng,
  })
  await doSleep(prePause)

  const runCmd = (args) => {
    const res = execFn({ port: cleanPort, args, timeoutMs })
    const out = `${res?.stdout || ''}\n${res?.stderr || ''}`.trim()
    return { status: res?.status ?? 0, output: out }
  }

  let finalRes = { status: 0, output: '' }
  if (act === 'open') {
    finalRes = runCmd(['open', validateHttpUrl(target || value)])
  } else if (act === 'snapshot') {
    finalRes = runCmd(['snapshot'])
  } else if (act === 'hover') {
    if (!target) throw new Error('target selector or @ref is required for hover.')
    finalRes = runCmd(['hover', String(target)])
  } else if (act === 'click') {
    if (!target) throw new Error('target selector or @ref is required for click.')
    if (hoverFirst !== false) {
      runCmd(['hover', String(target)])
      await doSleep(
        pickHumanPauseMs({
          minMs: PACING_POLICY.hoverMinMs,
          maxMs: PACING_POLICY.hoverMaxMs,
          rng,
        }),
      )
    }
    finalRes = runCmd(['click', String(target)])
  } else if (act === 'fill') {
    if (!target) throw new Error('target selector or @ref is required for fill.')
    finalRes = runCmd(['fill', String(target), String(value ?? '')])
  } else if (act === 'type') {
    if (!target) throw new Error('target selector or @ref is required for type.')
    const text = String(value ?? '')
    if (humanTyping !== false && text.length > 16) {
      const focusRes = runCmd(['focus', String(target)])
      if (focusRes.status !== 0) {
        finalRes = focusRes
      } else {
        const chunks = splitIntoTypingChunks(text, 3)
        const outputs = []
        let lastStatus = 0
        for (let i = 0; i < chunks.length; i += 1) {
          const r = runCmd(['keyboard', 'type', chunks[i]])
          if (r.output) outputs.push(r.output)
          lastStatus = r.status
          if (lastStatus !== 0) break
          if (i < chunks.length - 1) {
            await doSleep(
              pickHumanPauseMs({
                minMs: PACING_POLICY.typeChunkMinMs,
                maxMs: PACING_POLICY.typeChunkMaxMs,
                rng,
              }),
            )
          }
        }
        finalRes = { status: lastStatus, output: outputs.join('\n') || `Typed ${text.length} character(s) in ${chunks.length} chunk(s).` }
      }
    } else {
      finalRes = runCmd(['type', String(target), text])
    }
  } else if (act === 'press') {
    const key = String(value || target || '').trim()
    if (!key) throw new Error('value (key name) is required for press.')
    finalRes = runCmd(['press', key])
  } else if (act === 'scroll') {
    const dir = String(target || 'down').trim() || 'down'
    const px = String(value || '420').trim() || '420'
    finalRes = runCmd(['scroll', dir, px])
  } else if (act === 'upload') {
    if (!target) throw new Error('target selector or @ref is required for upload.')
    const fileList = (Array.isArray(files) ? files : []).map((f) => path.resolve(String(f || '')))
    if (fileList.length === 0) throw new Error('files array must include at least one existing file path.')
    for (const f of fileList) {
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) {
        throw new Error(`Upload file not found: ${f}`)
      }
    }
    finalRes = runCmd(['upload', String(target), ...fileList])
  } else if (act === 'screenshot') {
    const outPath = String(value || target || '').trim()
    finalRes = runCmd(outPath ? ['screenshot', outPath] : ['screenshot'])
  }

  const trimmedOutput = finalRes.output.slice(0, 16000)
  const gate = detectHumanGate(trimmedOutput)
  if (gate.blocked) {
    return {
      ok: true,
      pausedForHuman: true,
      gate,
      action: act,
      port: cleanPort,
      waitedMs,
      output: trimmedOutput,
      instruction:
        'STOP immediately. Ask the user to handle this login, 2FA, verification, or rate-limit prompt directly in the visible Persistent Browser window. Never bypass or retry.',
    }
  }

  return {
    ok: finalRes.status === 0,
    pausedForHuman: false,
    gate,
    action: act,
    port: cleanPort,
    waitedMs,
    output: trimmedOutput,
  }
}

// Lightweight media transfer bridge (magic-byte check, temp upload staging, Downloads ingest)

export function sniffMediaBytes(buf) {
  if (!buf || buf.length < 12) return null
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return MEDIA_EXT_INFO.png
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return MEDIA_EXT_INFO.jpg
  const head = buf.subarray(0, 12).toString('latin1')
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return MEDIA_EXT_INFO.gif
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return MEDIA_EXT_INFO.webp
  if (buf.readUInt32BE(0) === 0x1a45dfa3) return MEDIA_EXT_INFO.webm
  const box = head.slice(4, 8)
  if (box === 'ftyp') {
    const brand = head.slice(8, 12)
    if (/^(?:M4A |M4B |M4P |M4V |avif|avis|heic|heix|hevc|mif1|msf1)$/.test(brand)) return null
    return brand === 'qt  ' ? MEDIA_EXT_INFO.mov : MEDIA_EXT_INFO.mp4
  }
  if (['moov', 'mdat', 'wide', 'free', 'skip', 'pnot'].includes(box)) return MEDIA_EXT_INFO.mov
  return null
}

function readHeadBytes(filePath, n = 32) {
  const fd = fs.openSync(filePath, 'r')
  try {
    const buf = Buffer.alloc(n)
    const count = fs.readSync(fd, buf, 0, n, 0)
    return buf.subarray(0, count)
  } finally {
    fs.closeSync(fd)
  }
}

function pathKey(p) {
  const abs = path.resolve(p)
  return process.platform === 'win32' ? abs.toLowerCase() : abs
}

function isInsideDir(rootDir, targetPath) {
  const root = pathKey(rootDir)
  const target = pathKey(targetPath)
  const sep = root.endsWith(path.sep) ? root : root + path.sep
  return target !== root && target.startsWith(sep)
}

function cleanFileStem(raw, fallback = 'media') {
  const base = path.basename(String(raw || '').replace(/\\/g, '/'))
  const ext = path.extname(base).toLowerCase()
  const rawStem = KNOWN_MEDIA_EXTS.has(ext) ? base.slice(0, -ext.length) : base
  const stem = rawStem
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/-{2,}/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 72)
    .replace(/[-._]+$/, '')
  if (!stem || WINDOWS_RESERVED_RE.test(stem)) {
    return `${fallback}-${Date.now()}`
  }
  return stem
}

function pickUniquePath(dir, fileName) {
  const ext = path.extname(fileName)
  const stem = fileName.slice(0, -ext.length)
  for (let i = 1; i < 1000; i += 1) {
    const candidate = path.join(dir, i === 1 ? fileName : `${stem}-${i}${ext}`)
    if (!fs.existsSync(candidate)) return candidate
  }
  throw new Error('Could not pick a free output filename.')
}

export function getTempUploadDir(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_BROWSER_TEMP_DIR) {
    return path.resolve(process.env.ECOM_BROWSER_TEMP_DIR)
  }
  return path.join(os.tmpdir(), 'ecom-dsh-upload')
}

export function getDownloadsDir(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_DOWNLOADS_DIR) {
    return path.resolve(process.env.ECOM_DOWNLOADS_DIR)
  }
  return path.join(os.homedir(), 'Downloads')
}

export function stageUploadToTemp({ sourcePath, workspaceRoot = process.cwd(), tempDir = null } = {}) {
  const raw = String(sourcePath ?? '').trim()
  if (!raw) throw new Error('sourcePath is required for stage_upload.')
  const resolvedSource = path.resolve(workspaceRoot, raw)
  if (!fs.existsSync(resolvedSource) || !fs.statSync(resolvedSource).isFile()) {
    throw new Error(`Source file not found: ${resolvedSource}`)
  }
  const st = fs.statSync(resolvedSource)
  if (st.size <= 0 || st.size > MAX_MEDIA_BYTES) {
    throw new Error('Source file must be non-empty and under 300 MB.')
  }
  const type = sniffMediaBytes(readHeadBytes(resolvedSource))
  if (!type) {
    throw new Error('Source file is not a valid image or video (PNG, JPG, WEBP, GIF, MP4, WEBM, MOV).')
  }
  const targetDir = getTempUploadDir(tempDir)
  fs.mkdirSync(targetDir, { recursive: true })
  const fileName = `${Date.now()}-${randomBytes(3).toString('hex')}-${cleanFileStem(resolvedSource, 'upload')}${type.ext}`
  const tempPath = path.join(targetDir, fileName)
  fs.copyFileSync(resolvedSource, tempPath)
  return {
    ok: true,
    tempPath,
    kind: type.kind,
    mime: type.mime,
    bytes: st.size,
  }
}

export function cleanupTempUploads({
  tempPath = '',
  allStale = false,
  maxAgeMinutes = 30,
  tempDir = null,
} = {}) {
  const dir = getTempUploadDir(tempDir)
  if (!fs.existsSync(dir)) {
    return { ok: true, tempDir: dir, removedCount: 0, removed: [] }
  }
  const removed = []
  if (tempPath) {
    const abs = path.resolve(String(tempPath))
    if (!isInsideDir(dir, abs)) {
      throw new Error('Refusing to delete file outside temp upload directory.')
    }
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      fs.unlinkSync(abs)
      removed.push(abs)
    }
  } else if (allStale) {
    const cutoff = Date.now() - Math.max(1, Number(maxAgeMinutes) || 30) * 60_000
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      const full = path.join(dir, entry.name)
      const st = fs.statSync(full)
      if (st.mtimeMs <= cutoff) {
        fs.unlinkSync(full)
        removed.push(full)
      }
    }
  }
  return { ok: true, tempDir: dir, removedCount: removed.length, removed }
}

export async function ingestDownloads({
  workspaceRoot = process.cwd(),
  downloadsDir = null,
  folder = 'outputs/google-flow',
  sinceIso = '',
  sinceMinutes = 15,
  kind = 'any',
  prefix = '',
  limit = 10,
  move = true,
  waitForActiveDownloads = true,
  sleepFn = defaultSleep,
} = {}) {
  const root = path.resolve(workspaceRoot)
  const relClean = String(folder || 'outputs/google-flow').trim().replaceAll('\\', '/').replace(/^\/+|\/+$/g, '') || 'outputs/google-flow'
  const outDir = path.resolve(root, relClean)
  if (!isInsideDir(root, outDir)) {
    throw new Error(`Output folder escapes workspace root: ${relClean}`)
  }

  const dlDir = getDownloadsDir(downloadsDir)
  if (!fs.existsSync(dlDir)) {
    return {
      ok: true,
      downloadsDir: dlDir,
      relFolder: relClean,
      ingestedCount: 0,
      ingested: [],
      hint: `Downloads directory not found: ${dlDir}`,
    }
  }

  if (waitForActiveDownloads) {
    const deadline = Date.now() + 12_000
    while (Date.now() < deadline) {
      const active = fs.readdirSync(dlDir).some((n) => IN_PROGRESS_EXT_RE.test(n))
      if (!active) break
      await sleepFn(600)
    }
  }

  const parsedSince = sinceIso ? Date.parse(sinceIso) : NaN
  const sinceMs = Number.isFinite(parsedSince)
    ? parsedSince - 1000
    : Date.now() - Math.max(1, Number(sinceMinutes) || 15) * 60_000
  const wantKind = ['image', 'video'].includes(String(kind || 'any').toLowerCase())
    ? String(kind).toLowerCase()
    : 'any'
  const cap = Math.max(1, Math.min(50, Number(limit) || 10))

  const candidates = []
  for (const entry of fs.readdirSync(dlDir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith('.') || IN_PROGRESS_EXT_RE.test(entry.name)) continue
    const ext = path.extname(entry.name).toLowerCase()
    if (!KNOWN_MEDIA_EXTS.has(ext)) continue
    const full = path.join(dlDir, entry.name)
    const st = fs.statSync(full)
    if (st.size <= 0 || st.size > MAX_MEDIA_BYTES || st.mtimeMs < sinceMs) continue
    const sniffed = sniffMediaBytes(readHeadBytes(full))
    if (!sniffed) continue
    if (wantKind !== 'any' && sniffed.kind !== wantKind) continue
    candidates.push({ full, name: entry.name, st, sniffed })
  }

  candidates.sort((a, b) => a.st.mtimeMs - b.st.mtimeMs)
  const chosen = candidates.slice(-cap)
  if (chosen.length === 0) {
    return {
      ok: true,
      downloadsDir: dlDir,
      relFolder: relClean,
      ingestedCount: 0,
      ingested: [],
      hint: 'No finished matching media files found in Downloads.',
    }
  }

  fs.mkdirSync(outDir, { recursive: true })
  const ingested = []
  for (let i = 0; i < chosen.length; i += 1) {
    const item = chosen[i]
    const baseStem = prefix
      ? cleanFileStem(prefix, 'flow') + (chosen.length > 1 ? `-${i + 1}` : '')
      : cleanFileStem(item.name, 'flow')
    const destPath = pickUniquePath(outDir, `${baseStem}${item.sniffed.ext}`)
    fs.copyFileSync(item.full, destPath)
    const copiedBytes = fs.statSync(destPath).size
    if (copiedBytes !== item.st.size) {
      fs.unlinkSync(destPath)
      throw new Error(`Copy size mismatch while ingesting ${item.name}`)
    }
    if (move) {
      try {
        fs.unlinkSync(item.full)
      } catch {
        // leave source intact if OS holds a temporary lock
      }
    }
    ingested.push({
      fileName: path.basename(destPath),
      relPath: path.relative(root, destPath).replaceAll(path.sep, '/'),
      absPath: destPath,
      kind: item.sniffed.kind,
      mime: item.sniffed.mime,
      bytes: copiedBytes,
    })
  }

  return {
    ok: true,
    downloadsDir: dlDir,
    relFolder: relClean,
    ingestedCount: ingested.length,
    ingested,
  }
}
