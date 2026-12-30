import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const MIN_BYTES = 10 * 1024
const RATIO_MAP = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
  '4:5': 4 / 5,
}

function parseCliArgs(argv) {
  let filePath = ''
  let expectedRatio = ''
  let minSeconds = 3
  let requireAudio = false
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--ratio' && argv[i + 1]) expectedRatio = String(argv[++i]).trim()
    else if (a === '--min-seconds' && argv[i + 1]) minSeconds = Number(argv[++i])
    else if (a === '--require-audio') requireAudio = true
    else if (!filePath && !a.startsWith('--')) filePath = a
  }
  return { filePath, expectedRatio, minSeconds, requireAudio }
}

function hasFtypHeader(headerHex) {
  const hex = String(headerHex ?? '').toLowerCase()
  // ASCII "ftyp" at byte offset 4..7 => hex offset 8..15
  return hex.length >= 16 && hex.slice(8, 16) === '66747970'
}

export function validateRenderResult({
  filePath = '',
  sizeBytes = 0,
  headerHex = '',
  probe = null,
  expectedRatio = '',
  minSeconds = 3,
  requireAudio = false,
} = {}) {
  const errors = []
  const warnings = []

  if (!filePath) errors.push('Missing output video filePath.')
  if (!Number.isFinite(sizeBytes) || sizeBytes < MIN_BYTES) {
    errors.push(`Video file is missing or too small (${sizeBytes} bytes; minimum ${MIN_BYTES}).`)
  }
  if (!hasFtypHeader(headerHex)) {
    errors.push('File does not have a valid MP4/MOV ftyp magic header at offset 4.')
  }

  let width = null
  let height = null
  let durationSec = null
  let hasAudio = false

  if (probe && typeof probe === 'object') {
    const streams = Array.isArray(probe.streams) ? probe.streams : []
    const videoStream = streams.find((s) => s && s.codec_type === 'video')
    const audioStream = streams.find((s) => s && s.codec_type === 'audio')
    hasAudio = Boolean(audioStream)

    if (!videoStream) {
      errors.push('ffprobe found no video stream in output file.')
    } else {
      width = Number(videoStream.width)
      height = Number(videoStream.height)
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        errors.push(`Invalid video dimensions: ${videoStream.width}x${videoStream.height}.`)
      } else if (expectedRatio) {
        const target = RATIO_MAP[expectedRatio]
        if (!target) {
          errors.push(`Unsupported expected ratio: ${expectedRatio}. Use 9:16, 16:9, 4:5, or 1:1.`)
        } else {
          const actual = width / height
          const relErr = Math.abs(actual - target) / target
          if (relErr > 0.03) {
            errors.push(`Aspect ratio mismatch: got ${width}x${height} (${actual.toFixed(3)}), expected ${expectedRatio} (${target.toFixed(3)}).`)
          }
        }
      }
    }

    const rawDur = probe.format?.duration ?? videoStream?.duration
    durationSec = Number(rawDur)
    if (!Number.isFinite(durationSec) || durationSec < minSeconds) {
      errors.push(`Video duration (${rawDur}) is below minimum ${minSeconds}s.`)
    }

    if (requireAudio && !hasAudio) {
      errors.push('Output video is missing a required audio stream.')
    }
  } else {
    warnings.push('ffprobe metadata unavailable; only magic bytes and file size were verified.')
    if (requireAudio) {
      errors.push('Cannot verify required audio stream without ffprobe.')
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      filePath,
      sizeBytes,
      width,
      height,
      durationSec: Number.isFinite(durationSec) ? Number(durationSec.toFixed(3)) : null,
      hasAudio,
    },
  }
}

function readHeaderHex(absPath, bytes = 16) {
  const fd = fs.openSync(absPath, 'r')
  try {
    const buf = Buffer.alloc(bytes)
    const read = fs.readSync(fd, buf, 0, bytes, 0)
    return buf.subarray(0, read).toString('hex')
  } finally {
    fs.closeSync(fd)
  }
}

function runFfprobe(absPath) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', absPath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000 },
    )
    return { ok: true, data: JSON.parse(out) }
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { ok: false, missing: true, message: 'ffprobe is not installed on PATH.' }
    }
    return { ok: false, missing: false, message: err instanceof Error ? err.message : String(err) }
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.filePath) {
    console.error('Usage: node workflows/pure-code-video-opuscar/validate-render.mjs <path-to-video.mp4> [--ratio 9:16|16:9|1:1|4:5] [--min-seconds 3] [--require-audio]')
    process.exit(1)
  }
  const absPath = path.resolve(opts.filePath)
  if (!fs.existsSync(absPath)) {
    console.error(`FAIL: Video file not found: ${absPath}`)
    process.exit(1)
  }
  const stat = fs.statSync(absPath)
  const headerHex = readHeaderHex(absPath, 16)
  const probeRes = runFfprobe(absPath)
  const result = validateRenderResult({
    filePath: absPath,
    sizeBytes: stat.size,
    headerHex,
    probe: probeRes.ok ? probeRes.data : null,
    expectedRatio: opts.expectedRatio,
    minSeconds: opts.minSeconds,
    requireAudio: opts.requireAudio,
  })
  if (!probeRes.ok && !probeRes.missing) {
    result.ok = false
    result.errors.push(`ffprobe failed: ${probeRes.message}`)
  }
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
