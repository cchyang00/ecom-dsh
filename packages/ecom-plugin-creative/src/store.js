// Zero-dependency Creative Engine storage, temp upload bridge, Downloads ingest,
// media magic-byte verification, and Google Flow cooldown governor.

import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const CREATIVE_ENGINES = Object.freeze([
  {
    id: 'google-flow',
    name: 'Google Flow (Browser)',
    status: 'active',
    mode: 'browser',
    description:
      'Subscription-based image and video generation via Persistent Browser (CDP 9355) with temp upload staging, Downloads ingest, and cooldown pacing.',
    surfaces: {
      flow: 'https://labs.google/fx/tools/flow',
      vids: 'https://docs.google.com/videos',
      music: 'https://www.flowmusic.app',
      gemini: 'https://gemini.google.com',
    },
  },
  {
    id: 'api-credits',
    name: 'API Credits (Extensible)',
    status: 'extensible',
    mode: 'api',
    description:
      'Slot for direct credit-based image/video APIs connected through Composio or custom plugins when you want automated API runs alongside Google Flow.',
    surfaces: {},
  },
])

export const COOLDOWN_POLICY = Object.freeze({
  videoSpacingSec: 30,
  upscaleSpacingSec: 18,
  batchClipCap: 6,
  batchCooldownSec: 1200,
  unusualActivityLockoutSec: 3600,
  musicSpacingSec: 20,
})

export const VALID_COOLDOWN_EVENTS = Object.freeze([
  'video_draft',
  'upscale_720p',
  'image',
  'music',
  'unusual_activity',
  'batch_reset',
  'clear_lockout',
])

export const MEDIA_TYPES = Object.freeze({
  png: { ext: '.png', mime: 'image/png', kind: 'image' },
  jpg: { ext: '.jpg', mime: 'image/jpeg', kind: 'image' },
  webp: { ext: '.webp', mime: 'image/webp', kind: 'image' },
  gif: { ext: '.gif', mime: 'image/gif', kind: 'image' },
  mp4: { ext: '.mp4', mime: 'video/mp4', kind: 'video' },
  webm: { ext: '.webm', mime: 'video/webm', kind: 'video' },
  mov: { ext: '.mov', mime: 'video/quicktime', kind: 'video' },
  mp3: { ext: '.mp3', mime: 'audio/mpeg', kind: 'audio' },
  wav: { ext: '.wav', mime: 'audio/wav', kind: 'audio' },
  m4a: { ext: '.m4a', mime: 'audio/mp4', kind: 'audio' },
  ogg: { ext: '.ogg', mime: 'audio/ogg', kind: 'audio' },
  flac: { ext: '.flac', mime: 'audio/flac', kind: 'audio' },
})

export const MEDIA_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.wav',
  '.m4a',
  '.ogg',
  '.flac',
])

const IN_PROGRESS_EXT = /\.(?:crdownload|part|tmp|download)$/i
const MAX_MEDIA_BYTES = 300 * 1024 * 1024
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i

export function getTempUploadDir(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_CREATIVE_TEMP_DIR) {
    return path.resolve(process.env.ECOM_CREATIVE_TEMP_DIR)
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

export function getStateFilePath(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_CREATIVE_STATE_FILE) {
    return path.resolve(process.env.ECOM_CREATIVE_STATE_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-creative', 'state.json')
}

function pathKey(p) {
  const resolved = path.resolve(p)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function isInsideDir(rootDir, targetPath) {
  const root = pathKey(rootDir)
  const target = pathKey(targetPath)
  const sep = root.endsWith(path.sep) ? root : root + path.sep
  return target !== root && target.startsWith(sep)
}

function statOrNull(p) {
  try {
    return fs.statSync(p)
  } catch {
    return null
  }
}

function readHead(filePath, n = 32) {
  const fd = fs.openSync(filePath, 'r')
  try {
    const buf = Buffer.alloc(n)
    const read = fs.readSync(fd, buf, 0, n, 0)
    return buf.subarray(0, read)
  } finally {
    fs.closeSync(fd)
  }
}

export function sniffMedia(buf) {
  if (!buf || buf.length < 4) return null
  const head4 = buf.subarray(0, 4).toString('latin1')
  if (head4.startsWith('ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return MEDIA_TYPES.mp3
  if (head4 === 'OggS') return MEDIA_TYPES.ogg
  if (head4 === 'fLaC') return MEDIA_TYPES.flac
  if (buf.length < 12) return null

  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return MEDIA_TYPES.png
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return MEDIA_TYPES.jpg
  const head = buf.subarray(0, 12).toString('latin1')
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) return MEDIA_TYPES.gif
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return MEDIA_TYPES.webp
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WAVE') return MEDIA_TYPES.wav
  if (buf.readUInt32BE(0) === 0x1a45dfa3) return MEDIA_TYPES.webm
  const box = head.slice(4, 8)
  if (box === 'ftyp') {
    const brand = head.slice(8, 12)
    if (/^(?:M4A |M4B |M4P |M4V )$/.test(brand)) return MEDIA_TYPES.m4a
    if (/^(?:avif|avis|heic|heix|hevc|mif1|msf1)$/.test(brand)) return null
    return brand === 'qt  ' ? MEDIA_TYPES.mov : MEDIA_TYPES.mp4
  }
  if (['moov', 'mdat', 'wide', 'free', 'skip', 'pnot'].includes(box)) return MEDIA_TYPES.mov
  return null
}

export function probeMediaMeta(filePath) {
  try {
    const out = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels:format=duration',
        '-of',
        'json',
        filePath,
      ],
      { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] },
    )
    const parsed = JSON.parse(out)
    const streams = Array.isArray(parsed?.streams) ? parsed.streams : []
    const videoStream = streams.find((s) => s.codec_type === 'video') || null
    const audioStream = streams.find((s) => s.codec_type === 'audio') || null
    const width = Number(videoStream?.width) || null
    const height = Number(videoStream?.height) || null
    const durationSec = parsed?.format?.duration ? Math.round(Number(parsed.format.duration) * 100) / 100 : null
    let fps = null
    if (typeof videoStream?.r_frame_rate === 'string' && videoStream.r_frame_rate.includes('/')) {
      const [num, den] = videoStream.r_frame_rate.split('/').map(Number)
      if (num > 0 && den > 0) fps = Math.round((num / den) * 100) / 100
    }
    const sampleRate = Number(audioStream?.sample_rate) || null
    const channels = Number(audioStream?.channels) || null
    const codec = videoStream?.codec_name || audioStream?.codec_name || null
    if (!width && !height && !durationSec && !sampleRate) return null
    return { width, height, durationSec, fps, codec, sampleRate, channels }
  } catch {
    return null
  }
}

function cleanFileStem(raw, fallback = 'creative') {
  const base = path.basename(String(raw || '').replace(/\\/g, '/'))
  const ext = path.extname(base).toLowerCase()
  const withoutExt = MEDIA_EXTS.has(ext) ? base.slice(0, -ext.length) : base
  const stem = withoutExt
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/-{2,}/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 80)
    .replace(/[-._]+$/, '')
  if (!stem || WINDOWS_RESERVED.test(stem)) {
    return `${fallback}-${Date.now()}`
  }
  return stem
}

function pickUniquePath(dir, fileName, overwrite = false) {
  if (overwrite) return path.join(dir, fileName)
  const ext = path.extname(fileName)
  const stem = fileName.slice(0, -ext.length)
  for (let i = 1; i < 1000; i += 1) {
    const candidate = path.join(dir, i === 1 ? fileName : `${stem}-${i}${ext}`)
    if (!statOrNull(candidate)) return candidate
  }
  throw new Error('Could not find a free filename. Pass a different prefix.')
}

function placeFile(tmpPath, finalPath) {
  try {
    fs.renameSync(tmpPath, finalPath)
  } catch {
    fs.copyFileSync(tmpPath, finalPath)
    try {
      fs.unlinkSync(tmpPath)
    } catch {
      // ignore cleanup error
    }
  }
}

// Temp upload staging bridge (lets browser upload tools read workspace files cleanly via %TEMP%)

export function listStagedTempUploads({ tempDir = null } = {}) {
  const dir = getTempUploadDir(tempDir)
  if (!fs.existsSync(dir)) return { tempDir: dir, count: 0, files: [] }
  const now = Date.now()
  const files = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile() || e.name.startsWith('.')) continue
    const full = path.join(dir, e.name)
    const st = statOrNull(full)
    if (!st) continue
    files.push({
      name: e.name,
      tempPath: full,
      bytes: st.size,
      ageMinutes: Math.max(0, Math.round((now - st.mtimeMs) / 60_000)),
      mtimeIso: new Date(st.mtimeMs).toISOString(),
    })
  }
  files.sort((a, b) => b.mtimeIso.localeCompare(a.mtimeIso))
  return { tempDir: dir, count: files.length, files }
}

export function stageUploadToTemp({ sourcePath, workspaceRoot = process.cwd(), tempDir = null } = {}) {
  const raw = String(sourcePath ?? '').trim()
  if (!raw) throw new Error('sourcePath is required.')
  const resolvedSource = path.resolve(workspaceRoot, raw)
  const st = statOrNull(resolvedSource)
  if (!st || !st.isFile()) {
    throw new Error(`Source file not found: ${resolvedSource}`)
  }
  if (st.size <= 0 || st.size > MAX_MEDIA_BYTES) {
    throw new Error(`Source file must be between 1 byte and ${Math.round(MAX_MEDIA_BYTES / 1048576)} MB.`)
  }
  const type = sniffMedia(readHead(resolvedSource))
  if (!type) {
    throw new Error(
      'Source file is not a valid image, video, or audio file (PNG, JPG, WEBP, GIF, MP4, WEBM, MOV, MP3, WAV, M4A, OGG, FLAC).',
    )
  }

  const targetDir = getTempUploadDir(tempDir)
  fs.mkdirSync(targetDir, { recursive: true })
  const stem = cleanFileStem(resolvedSource, 'upload')
  const fileName = `${Date.now()}-${randomBytes(3).toString('hex')}-${stem}${type.ext}`
  const tempPath = path.join(targetDir, fileName)
  fs.copyFileSync(resolvedSource, tempPath)

  return {
    ok: true,
    tempPath,
    originalPath: resolvedSource,
    fileName,
    kind: type.kind,
    mime: type.mime,
    bytes: st.size,
    hint: `Upload "${tempPath}" in the Persistent Browser file input, then call creative_cleanup_temp with tempPath to delete the temp copy.`,
  }
}

export function cleanupTempUploads({
  tempPath = '',
  allStale = false,
  maxAgeMinutes = 30,
  tempDir = null,
} = {}) {
  const dir = getTempUploadDir(tempDir)
  const removed = []

  if (tempPath) {
    const resolved = path.resolve(String(tempPath))
    if (!isInsideDir(dir, resolved)) {
      throw new Error(`Refused to delete path outside temp upload directory (${dir}).`)
    }
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved)
      removed.push(resolved)
    }
    return { ok: true, tempDir: dir, removedCount: removed.length, removed }
  }

  if (!fs.existsSync(dir)) {
    return { ok: true, tempDir: dir, removedCount: 0, removed }
  }

  const cutoffMs = allStale ? Date.now() - Math.max(0, Number(maxAgeMinutes) || 0) * 60_000 : Infinity
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile()) continue
    const full = path.join(dir, e.name)
    const st = statOrNull(full)
    if (!st) continue
    if (!allStale || st.mtimeMs <= cutoffMs) {
      try {
        fs.unlinkSync(full)
        removed.push(full)
      } catch {
        // ignore locked file
      }
    }
  }
  return { ok: true, tempDir: dir, removedCount: removed.length, removed }
}

// Downloads scanning & ingest bridge

export function scanDownloads({ downloadsDir = null, sinceMs = 0, kind = 'any', limit = 25 } = {}) {
  const dir = getDownloadsDir(downloadsDir)
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return { exists: false, downloadsDir: dir, inProgress: [], files: [] }
  }
  const inProgress = []
  const files = []
  const now = Date.now()
  for (const e of entries) {
    if (!e.isFile() || e.name.startsWith('.')) continue
    const full = path.join(dir, e.name)
    const st = statOrNull(full)
    if (!st || !st.isFile()) continue
    if (IN_PROGRESS_EXT.test(e.name)) {
      if (now - st.mtimeMs < 15 * 60_000) {
        inProgress.push({ name: e.name, bytes: st.size, mtimeIso: new Date(st.mtimeMs).toISOString() })
      }
      continue
    }
    const ext = path.extname(e.name).toLowerCase()
    if (!MEDIA_EXTS.has(ext)) continue
    if (sinceMs > 0 && st.mtimeMs < sinceMs) continue
    if (st.size <= 0 || st.size > MAX_MEDIA_BYTES) continue
    const fileKind = /^\.(png|jpe?g|webp|gif)$/.test(ext)
      ? 'image'
      : /^\.(mp3|wav|m4a|ogg|flac)$/.test(ext)
        ? 'audio'
        : 'video'
    if (kind !== 'any' && fileKind !== kind) continue
    files.push({
      name: e.name,
      absPath: full,
      kind: fileKind,
      bytes: st.size,
      mtimeMs: st.mtimeMs,
      mtimeIso: new Date(st.mtimeMs).toISOString(),
      ageSeconds: Math.max(0, Math.round((now - st.mtimeMs) / 1000)),
    })
  }
  files.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const cap = Math.max(1, Math.min(100, Number(limit) || 25))
  return { exists: true, downloadsDir: dir, inProgress, files: files.slice(0, cap) }
}

function parseSinceMs({ sinceIso, sinceMinutes = 15 } = {}) {
  if (sinceIso) {
    const parsed = Date.parse(String(sinceIso))
    if (!Number.isFinite(parsed)) {
      throw new Error(`Invalid sinceIso timestamp: "${sinceIso}".`)
    }
    return parsed - 2000
  }
  const mins = Number(sinceMinutes)
  const safeMins = Number.isFinite(mins) && mins > 0 ? Math.min(mins, 24 * 60) : 15
  return Date.now() - safeMins * 60_000
}

function resolveCreativeTargetDir(workspaceRoot, folderRaw, defaultKind) {
  const root = path.resolve(workspaceRoot || process.cwd())
  const fallbackFolder =
    defaultKind === 'video'
      ? 'creatives/videos'
      : defaultKind === 'audio'
        ? 'creatives/audio'
        : 'creatives/images'
  const cleaned = String(folderRaw || fallbackFolder)
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
  if (!cleaned || cleaned.includes('..') || path.isAbsolute(cleaned) || cleaned.includes(':')) {
    throw new Error(`Invalid target folder: "${folderRaw}". Pass a safe relative path inside the workspace.`)
  }
  const full = path.resolve(root, cleaned)
  if (!isInsideDir(root, full)) {
    throw new Error(`Target folder escapes workspace: "${folderRaw}".`)
  }
  return { root, relFolder: cleaned, fullDir: full }
}

export async function ingestDownloads({
  workspaceRoot = process.cwd(),
  folder = '',
  sinceIso = '',
  sinceMinutes = 15,
  kind = 'any',
  limit = 10,
  move = true,
  overwrite = false,
  prefix = '',
  downloadsDir = null,
  waitForActiveDownloads = true,
} = {}) {
  const safeKind = ['any', 'image', 'video', 'audio'].includes(String(kind || 'any'))
    ? String(kind || 'any')
    : 'any'
  const sinceMs = parseSinceMs({ sinceIso, sinceMinutes })
  const target = resolveCreativeTargetDir(workspaceRoot, folder, safeKind)

  if (waitForActiveDownloads) {
    const deadline = Date.now() + 12_000
    while (Date.now() < deadline) {
      const check = scanDownloads({ downloadsDir, sinceMs, kind: safeKind, limit })
      if (!check.inProgress.length) break
      await new Promise((r) => setTimeout(r, 1000))
    }
  }

  const scan = scanDownloads({ downloadsDir, sinceMs, kind: safeKind, limit })
  if (!scan.exists) {
    throw new Error(`Downloads folder not found: ${scan.downloadsDir}`)
  }
  if (!scan.files.length) {
    return {
      ok: true,
      targetDir: target.fullDir,
      relFolder: target.relFolder,
      downloadsDir: scan.downloadsDir,
      inProgressCount: scan.inProgress.length,
      ingestedCount: 0,
      ingested: [],
      skipped: [],
      hint: scan.inProgress.length
        ? 'Downloads are still in progress. Call creative_ingest_downloads again in a few seconds.'
        : `No finished ${safeKind === 'any' ? 'media' : safeKind} files found in Downloads since ${new Date(sinceMs).toISOString()}.`,
    }
  }

  fs.mkdirSync(target.fullDir, { recursive: true })
  const ordered = [...scan.files].reverse()
  const ingested = []
  const skipped = []

  for (let i = 0; i < ordered.length; i += 1) {
    const item = ordered[i]
    const tmp = path.join(target.fullDir, `.ingest-${process.pid}-${randomBytes(4).toString('hex')}.part`)
    try {
      fs.copyFileSync(item.absPath, tmp)
      const type = sniffMedia(readHead(tmp))
      if (!type || (safeKind !== 'any' && type.kind !== safeKind)) {
        skipped.push({
          name: item.name,
          reason: !type ? 'Not a valid media file' : `Expected ${safeKind}, got ${type.kind}`,
        })
        continue
      }
      const rawBase = prefix
        ? ordered.length === 1
          ? prefix
          : `${prefix}-${String(i + 1).padStart(2, '0')}`
        : item.name
      const fileName = `${cleanFileStem(rawBase, 'creative')}${type.ext}`
      const finalPath = pickUniquePath(target.fullDir, fileName, overwrite)
      placeFile(tmp, finalPath)
      let moved = false
      if (move) {
        try {
          fs.unlinkSync(item.absPath)
          moved = true
        } catch {
          moved = false
        }
      }
      const entry = {
        sourceName: item.name,
        absPath: finalPath,
        relPath: path.relative(target.root, finalPath).split(path.sep).join('/'),
        bytes: statOrNull(finalPath)?.size ?? item.bytes,
        kind: type.kind,
        mime: type.mime,
        moved,
      }
      if (type.kind === 'video') {
        const meta = probeMediaMeta(finalPath)
        if (meta) entry.videoMeta = meta
      }
      ingested.push(entry)
    } catch (err) {
      skipped.push({ name: item.name, reason: err instanceof Error ? err.message : String(err) })
    } finally {
      try {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
      } catch {
        // ignore cleanup error
      }
    }
  }

  return {
    ok: true,
    targetDir: target.fullDir,
    relFolder: target.relFolder,
    downloadsDir: scan.downloadsDir,
    ingestedCount: ingested.length,
    ingested,
    skipped,
  }
}

// Persistent Google Flow cooldown governor

function normalizeSlot(raw) {
  const s = String(raw ?? 'u0').trim().toLowerCase()
  if (!s) return 'u0'
  if (/^\d$/.test(s)) return `u${s}`
  const clean = s.replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)
  return clean || 'u0'
}

function readState(stateFile) {
  const file = getStateFilePath(stateFile)
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!parsed || typeof parsed !== 'object') return { version: 1, accounts: {} }
    return {
      version: 1,
      accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
    }
  } catch {
    return { version: 1, accounts: {} }
  }
}

function writeState(state, stateFile) {
  const file = getStateFilePath(stateFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`
  fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
  placeFile(tmp, file)
  return file
}

function freshRecord(rec = {}, now = Date.now()) {
  const out = {
    lastVideoSubmitAt: Number(rec.lastVideoSubmitAt) || 0,
    lastUpscaleAt: Number(rec.lastUpscaleAt) || 0,
    lastImageAt: Number(rec.lastImageAt) || 0,
    lastMusicSubmitAt: Number(rec.lastMusicSubmitAt) || 0,
    batchClips: Number(rec.batchClips) || 0,
    lastBatchClipAt: Number(rec.lastBatchClipAt) || 0,
    batchCooldownUntil: Number(rec.batchCooldownUntil) || 0,
    lockoutUntil: Number(rec.lockoutUntil) || 0,
    lastErrorNote: typeof rec.lastErrorNote === 'string' ? rec.lastErrorNote : '',
    updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : null,
  }
  if (out.batchClips > 0 && out.lastBatchClipAt > 0 && now - out.lastBatchClipAt >= COOLDOWN_POLICY.batchCooldownSec * 1000) {
    out.batchClips = 0
    out.batchCooldownUntil = 0
  }
  if (out.batchCooldownUntil > 0 && now >= out.batchCooldownUntil) {
    out.batchCooldownUntil = 0
    if (out.batchClips >= COOLDOWN_POLICY.batchClipCap) out.batchClips = 0
  }
  if (out.lockoutUntil > 0 && now >= out.lockoutUntil) {
    out.lockoutUntil = 0
    out.lastErrorNote = ''
  }
  return out
}

function secLeft(untilMs, now) {
  return untilMs > now ? Math.ceil((untilMs - now) / 1000) : 0
}

export function checkCooldown({
  accountSlot = 'u0',
  action = 'video_draft',
  stateFile = null,
  now = Date.now(),
} = {}) {
  const slot = normalizeSlot(accountSlot)
  const act = ['video_draft', 'upscale_720p', 'image', 'music'].includes(String(action))
    ? String(action)
    : 'video_draft'
  const state = readState(stateFile)
  const rec = freshRecord(state.accounts[slot], now)

  const lockoutRemainingSeconds = secLeft(rec.lockoutUntil, now)
  const batchCooldownSeconds = secLeft(rec.batchCooldownUntil, now)
  const videoSpacingSeconds =
    rec.lastVideoSubmitAt > 0 ? secLeft(rec.lastVideoSubmitAt + COOLDOWN_POLICY.videoSpacingSec * 1000, now) : 0
  const upscaleSpacingSeconds =
    rec.lastUpscaleAt > 0 ? secLeft(rec.lastUpscaleAt + COOLDOWN_POLICY.upscaleSpacingSec * 1000, now) : 0
  const musicSpacingSeconds =
    rec.lastMusicSubmitAt > 0 ? secLeft(rec.lastMusicSubmitAt + COOLDOWN_POLICY.musicSpacingSec * 1000, now) : 0

  let allowed = true
  let waitSeconds = 0
  let reason = 'Ready to generate.'

  if (act === 'music') {
    if (musicSpacingSeconds > 0) {
      allowed = false
      waitSeconds = musicSpacingSeconds
      reason = `Respect 20s spacing between Flow Music clicks (${musicSpacingSeconds}s left on ${slot}).`
    }
  } else if (lockoutRemainingSeconds > 0) {
    allowed = false
    waitSeconds = lockoutRemainingSeconds
    reason = `Hard lockout active on ${slot} (${rec.lastErrorNote || 'unusual_activity'}). Wait ${Math.ceil(waitSeconds / 60)} min or switch to Google Vids or another account slot.`
  } else if (act === 'video_draft') {
    if (batchCooldownSeconds > 0 || rec.batchClips >= COOLDOWN_POLICY.batchClipCap) {
      allowed = false
      waitSeconds = batchCooldownSeconds || COOLDOWN_POLICY.batchCooldownSec
      reason = `6-clip batch cap reached on ${slot}. Close Flow tabs on ${slot} and wait ${Math.ceil(waitSeconds / 60)} min, or use Google Vids.`
    } else if (videoSpacingSeconds > 0) {
      allowed = false
      waitSeconds = videoSpacingSeconds
      reason = `Flow draft spacing: wait ${videoSpacingSeconds}s before submitting next video draft on ${slot}.`
    }
  } else if (act === 'upscale_720p') {
    if (upscaleSpacingSeconds > 0) {
      allowed = false
      waitSeconds = upscaleSpacingSeconds
      reason = `Flow 720p upscale spacing: wait ${upscaleSpacingSeconds}s on ${slot}.`
    }
  }

  return {
    accountSlot: slot,
    action: act,
    allowed,
    waitSeconds,
    reason,
    batchClipsUsed: rec.batchClips,
    batchClipsRemaining: Math.max(0, COOLDOWN_POLICY.batchClipCap - rec.batchClips),
    batchCap: COOLDOWN_POLICY.batchClipCap,
    lockoutActive: lockoutRemainingSeconds > 0,
    lockoutRemainingSeconds,
    lastErrorNote: rec.lastErrorNote || null,
    policy: COOLDOWN_POLICY,
  }
}

export function logCooldownEvent({
  accountSlot = 'u0',
  event,
  note = '',
  stateFile = null,
  now = Date.now(),
} = {}) {
  const slot = normalizeSlot(accountSlot)
  if (!VALID_COOLDOWN_EVENTS.includes(event)) {
    throw new Error(`event must be one of: ${VALID_COOLDOWN_EVENTS.join(', ')}`)
  }
  const state = readState(stateFile)
  const rec = freshRecord(state.accounts[slot], now)

  if (event === 'video_draft') {
    rec.lastVideoSubmitAt = now
    rec.lastBatchClipAt = now
    rec.batchClips += 1
    if (rec.batchClips >= COOLDOWN_POLICY.batchClipCap) {
      rec.batchCooldownUntil = now + COOLDOWN_POLICY.batchCooldownSec * 1000
    }
  } else if (event === 'upscale_720p') {
    rec.lastUpscaleAt = now
  } else if (event === 'image') {
    rec.lastImageAt = now
  } else if (event === 'music') {
    rec.lastMusicSubmitAt = now
  } else if (event === 'unusual_activity') {
    rec.lockoutUntil = now + COOLDOWN_POLICY.unusualActivityLockoutSec * 1000
    rec.lastErrorNote = String(note || 'PUBLIC_ERROR_UNUSUAL_ACTIVITY').trim()
  } else if (event === 'batch_reset') {
    rec.batchClips = 0
    rec.lastBatchClipAt = 0
    rec.batchCooldownUntil = 0
  } else if (event === 'clear_lockout') {
    rec.lockoutUntil = 0
    rec.lastErrorNote = ''
  }

  rec.updatedAt = new Date(now).toISOString()
  state.accounts[slot] = rec
  writeState(state, stateFile)

  const nextAction =
    event === 'upscale_720p'
      ? 'upscale_720p'
      : event === 'music'
        ? 'music'
        : event === 'image'
          ? 'image'
          : 'video_draft'
  return {
    ok: true,
    recordedEvent: event,
    state: checkCooldown({ accountSlot: slot, action: nextAction, stateFile, now }),
  }
}

export function summarizeCooldowns({ stateFile = null, now = Date.now() } = {}) {
  const state = readState(stateFile)
  const slots = new Set(['u0', ...Object.keys(state.accounts)])
  const out = {}
  for (const s of [...slots].sort()) {
    out[s] = checkCooldown({ accountSlot: s, action: 'video_draft', stateFile, now })
  }
  return out
}

// Creative Studio Gallery, Review Workflow (Draft -> Ready / Reroll / Launched), and Safe Media Resolution

function readMetaMap(creativesDir) {
  const metaPath = path.join(creativesDir, '.creative-meta.json')
  try {
    if (!fs.existsSync(metaPath)) return {}
    const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMetaMap(creativesDir, map) {
  fs.mkdirSync(creativesDir, { recursive: true })
  const metaPath = path.join(creativesDir, '.creative-meta.json')
  fs.writeFileSync(metaPath, JSON.stringify(map, null, 2) + '\n', 'utf8')
}

function findActiveProductFromOps() {
  try {
    const opsFile = process.env.ECOM_OPS_STATE_FILE || path.join(os.homedir(), '.dsh', 'ecom-ops', 'state.json')
    if (!fs.existsSync(opsFile)) return null
    const parsed = JSON.parse(fs.readFileSync(opsFile, 'utf8'))
    if (parsed?.active?.store && parsed?.active?.product) {
      return { store: String(parsed.active.store), product: String(parsed.active.product) }
    }
  } catch {
    // ignore
  }
  return null
}

function resolveCreativesRoot({ workspaceRoot = process.cwd(), store = '', product = '' } = {}) {
  const root = path.resolve(workspaceRoot)
  let st = String(store || '').trim()
  let pr = String(product || '').trim()
  if (!st || !pr) {
    const act = findActiveProductFromOps()
    if (act) {
      const candidate = path.join(root, 'stores', act.store, 'products', act.product, 'creatives')
      if (fs.existsSync(candidate)) {
        return { root, creativesDir: candidate, scope: `${act.store}/${act.product}` }
      }
    }
  } else {
    const candidate = path.join(root, 'stores', st, 'products', pr, 'creatives')
    return { root, creativesDir: candidate, scope: `${st}/${pr}` }
  }
  return { root, creativesDir: path.join(root, 'creatives'), scope: 'workspace' }
}

export function resolveSafeMediaFile({ workspaceRoot = process.cwd(), relPath } = {}) {
  const raw = String(relPath || '').trim().replaceAll('\\', '/')
  if (!raw || raw.includes('\0') || path.isAbsolute(raw)) {
    throw new Error('Invalid media path.')
  }
  const segments = raw.split('/')
  if (segments.some((s) => s === '..' || s === '.')) {
    throw new Error('Path traversal is not allowed.')
  }
  const root = path.resolve(workspaceRoot)
  const storesRoot = path.join(root, 'stores')
  const creativesRoot = path.join(root, 'creatives')
  const absPath = path.resolve(root, raw)
  if (!isInsideDir(storesRoot, absPath) && !isInsideDir(creativesRoot, absPath)) {
    throw new Error('Access denied: media path must reside inside stores/ or creatives/.')
  }
  const st = statOrNull(absPath)
  if (!st || !st.isFile()) {
    throw new Error('Media file not found.')
  }
  const type = sniffMedia(readHead(absPath))
  if (!type) {
    throw new Error('File is not a supported media asset.')
  }
  return { absPath, mime: type.mime, kind: type.kind, size: st.size }
}

function collectMediaFromDir(dir, stage, root, metaMap, out) {
  if (!fs.existsSync(dir)) return
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile() || e.name.startsWith('.')) continue
    const ext = path.extname(e.name).toLowerCase()
    if (!MEDIA_EXTS.has(ext)) continue
    const full = path.join(dir, e.name)
    const st = statOrNull(full)
    if (!st) continue
    const type = sniffMedia(readHead(full))
    if (!type) continue
    const relPath = path.relative(root, full).replaceAll('\\', '/')
    const meta = metaMap[relPath] || metaMap[e.name] || {}
    out.push({
      relPath,
      fileName: e.name,
      kind: type.kind,
      mime: type.mime,
      stage,
      bytes: st.size,
      mtimeIso: new Date(st.mtimeMs).toISOString(),
      mediaUrl: `/ecom-media?path=${encodeURIComponent(relPath)}`,
      note: meta.note || '',
      reviewedAt: meta.reviewedAt || null,
    })
  }
}

export function listCreativeGallery({
  workspaceRoot = process.cwd(),
  store = '',
  product = '',
  stage = 'all',
} = {}) {
  const { root, creativesDir, scope } = resolveCreativesRoot({ workspaceRoot, store, product })
  const metaMap = readMetaMap(creativesDir)
  const items = []
  collectMediaFromDir(path.join(creativesDir, 'drafts'), 'drafts', root, metaMap, items)
  collectMediaFromDir(path.join(creativesDir, 'drafts', '_reroll'), 'reroll', root, metaMap, items)
  collectMediaFromDir(path.join(creativesDir, 'ready'), 'ready', root, metaMap, items)
  collectMediaFromDir(path.join(creativesDir, 'launched'), 'launched', root, metaMap, items)
  // Also surface legacy flat creatives/images and creatives/videos as drafts
  collectMediaFromDir(path.join(creativesDir, 'images'), 'drafts', root, metaMap, items)
  collectMediaFromDir(path.join(creativesDir, 'videos'), 'drafts', root, metaMap, items)

  items.sort((a, b) => b.mtimeIso.localeCompare(a.mtimeIso))
  const counts = {
    all: items.length,
    drafts: items.filter((i) => i.stage === 'drafts').length,
    reroll: items.filter((i) => i.stage === 'reroll').length,
    ready: items.filter((i) => i.stage === 'ready').length,
    launched: items.filter((i) => i.stage === 'launched').length,
  }
  const filtered = stage && stage !== 'all' ? items.filter((i) => i.stage === stage) : items
  return {
    ok: true,
    scope,
    creativesDir: path.relative(root, creativesDir).replaceAll('\\', '/'),
    counts,
    items: filtered,
  }
}

export function reviewCreativeAsset({
  workspaceRoot = process.cwd(),
  relPath,
  decision,
  note = '',
} = {}) {
  const act = String(decision || '').trim().toLowerCase()
  const stageMap = {
    approve: 'ready',
    ready: 'ready',
    reroll: path.join('drafts', '_reroll'),
    launched: 'launched',
    draft: 'drafts',
    drafts: 'drafts',
  }
  if (!stageMap[act]) {
    throw new Error('decision must be approve, reroll, launched, or draft.')
  }
  const root = path.resolve(workspaceRoot)
  const resolved = resolveSafeMediaFile({ workspaceRoot: root, relPath })
  const srcRel = path.relative(root, resolved.absPath).replaceAll('\\', '/')

  // Locate owning creatives/ root from the file path
  const marker = '/creatives/'
  const idx = srcRel.toLowerCase().indexOf(marker)
  const creativesDir =
    idx >= 0 ? path.join(root, srcRel.slice(0, idx), 'creatives') : path.join(root, 'creatives')
  const destDir = path.join(creativesDir, stageMap[act])
  fs.mkdirSync(destDir, { recursive: true })

  const targetPath =
    pathKey(path.dirname(resolved.absPath)) === pathKey(destDir)
      ? resolved.absPath
      : pickUniquePath(destDir, path.basename(resolved.absPath), false)
  if (targetPath !== resolved.absPath) {
    placeFile(resolved.absPath, targetPath)
  }

  const destRel = path.relative(root, targetPath).replaceAll('\\', '/')
  const metaMap = readMetaMap(creativesDir)
  delete metaMap[srcRel]
  metaMap[destRel] = {
    note: String(note || '').trim().slice(0, 300),
    decision: act,
    reviewedAt: new Date().toISOString(),
  }
  writeMetaMap(creativesDir, metaMap)

  return {
    ok: true,
    decision: act,
    fromRelPath: srcRel,
    relPath: destRel,
    stage: act === 'approve' ? 'ready' : act === 'draft' ? 'drafts' : act,
    note: metaMap[destRel].note,
    mediaUrl: `/ecom-media?path=${encodeURIComponent(destRel)}`,
  }
}
