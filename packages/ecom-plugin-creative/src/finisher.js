// FFmpeg video mastering pipeline: Meta-ready 9:16/4:5/1:1 scaling, concat, audio mix, and captions.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { probeMediaMeta, sniffMedia } from './store.js'

const ASPECT_MAP = {
  '9:16': { width: 1080, height: 1920 },
  '4:5': { width: 1080, height: 1350 },
  '1:1': { width: 1080, height: 1080 },
}

function findBinary(binName) {
  try {
    const cmd = process.platform === 'win32' ? 'where.exe' : 'which'
    const out = execFileSync(cmd, [binName], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    })
    const first = out.trim().split(/\r?\n/)[0]?.trim()
    if (first && fs.existsSync(first)) return first
  } catch {
    // fallback search below
  }
  if (process.platform === 'win32') {
    const lad = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    const wingetRoot = path.join(lad, 'Microsoft', 'WinGet', 'Packages')
    if (fs.existsSync(wingetRoot)) {
      for (const dir of fs.readdirSync(wingetRoot)) {
        if (!/ffmpeg/i.test(dir)) continue
        const fullDir = path.join(wingetRoot, dir)
        for (const sub of fs.readdirSync(fullDir)) {
          const candidate = path.join(fullDir, sub, 'bin', `${binName}.exe`)
          if (fs.existsSync(candidate)) return candidate
        }
      }
    }
  }
  return null
}

export function checkFfmpegAvailable() {
  const ffmpegPath = findBinary('ffmpeg')
  const ffprobePath = findBinary('ffprobe')
  let version = ''
  if (ffmpegPath) {
    try {
      const out = execFileSync(ffmpegPath, ['-version'], {
        encoding: 'utf8',
        timeout: 3000,
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      version = (out.split(/\r?\n/)[0] || '').trim().slice(0, 80)
    } catch {
      version = ''
    }
  }
  return {
    available: Boolean(ffmpegPath),
    ffmpegPath,
    ffprobePath,
    version,
  }
}

function formatSrtTime(sec) {
  const clamped = Math.max(0, Number(sec) || 0)
  const hrs = Math.floor(clamped / 3600)
  const mins = Math.floor((clamped % 3600) / 60)
  const s = Math.floor(clamped % 60)
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000) % 1000
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}

export function generateSrtFromLines(lines, totalDurationSec = 10) {
  const clean = (Array.isArray(lines) ? lines : String(lines || '').split(/\r?\n/))
    .map((l) => String(l || '').trim())
    .filter(Boolean)
  if (clean.length === 0) return ''
  const total = Math.max(1, Number(totalDurationSec) || clean.length * 2.5)
  const slice = total / clean.length
  return (
    clean
      .map((line, i) => {
        const start = i * slice
        const end = (i + 1) * slice
        return `${i + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${line}\n`
      })
      .join('\n') + '\n'
  )
}

function escapeSubtitlePath(p) {
  return path
    .resolve(p)
    .replaceAll('\\', '/')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
}

export function finishVideoForMeta({
  workspaceRoot = process.cwd(),
  inputPaths = [],
  outputPath = '',
  audioPath = '',
  musicPath = '',
  musicVolume = 0.18,
  aspect = '9:16',
  captionsText = '',
  srtPath = '',
  maxDurationSec = 0,
} = {}) {
  const ff = checkFfmpegAvailable()
  if (!ff.available || !ff.ffmpegPath) {
    throw new Error('FFmpeg is not installed or not found in PATH.')
  }
  const root = path.resolve(workspaceRoot)
  const inputs = (Array.isArray(inputPaths) ? inputPaths : [inputPaths])
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .map((p) => path.resolve(root, p))
  if (inputs.length === 0) {
    throw new Error('At least one input video clip is required.')
  }
  for (const inp of inputs) {
    if (!fs.existsSync(inp)) throw new Error(`Input clip not found: ${inp}`)
  }

  const dim = ASPECT_MAP[aspect] || ASPECT_MAP['9:16']
  const defaultOut = path.join(
    path.dirname(inputs[0]),
    `${path.basename(inputs[0], path.extname(inputs[0]))}-meta-${aspect.replace(':', 'x')}.mp4`,
  )
  const finalOut = outputPath ? path.resolve(root, outputPath) : defaultOut
  fs.mkdirSync(path.dirname(finalOut), { recursive: true })

  const tmpFiles = []
  let tempSrt = ''
  let concatList = ''
  try {
    let sourceInput = inputs[0]
    if (inputs.length > 1) {
      concatList = path.join(os.tmpdir(), `ecom-concat-${Date.now()}.txt`)
      fs.writeFileSync(
        concatList,
        inputs.map((p) => `file '${p.replaceAll('\\', '/').replace(/'/g, "'\\''")}'`).join('\n') + '\n',
        'utf8',
      )
      tmpFiles.push(concatList)
    }

    let activeSrt = srtPath ? path.resolve(root, srtPath) : ''
    if (!activeSrt && captionsText && String(captionsText).trim()) {
      const meta = probeMediaMeta(sourceInput)
      const dur = meta?.durationSec || 10
      const srtBody = generateSrtFromLines(captionsText, dur)
      if (srtBody) {
        tempSrt = path.join(os.tmpdir(), `ecom-caps-${Date.now()}.srt`)
        fs.writeFileSync(tempSrt, srtBody, 'utf8')
        activeSrt = tempSrt
        tmpFiles.push(tempSrt)
      }
    }

    const args = ['-y']
    if (concatList) {
      args.push('-f', 'concat', '-safe', '0', '-i', concatList)
    } else {
      args.push('-i', sourceInput)
    }

    const hasVoice = Boolean(audioPath && fs.existsSync(path.resolve(root, audioPath)))
    const hasMusic = Boolean(musicPath && fs.existsSync(path.resolve(root, musicPath)))
    let nextIdx = 1
    let voiceIdx = -1
    let musicIdx = -1
    if (hasVoice) {
      voiceIdx = nextIdx++
      args.push('-i', path.resolve(root, audioPath))
    }
    if (hasMusic) {
      musicIdx = nextIdx++
      args.push('-i', path.resolve(root, musicPath))
    }

    const scaleCrop = `scale=${dim.width}:${dim.height}:force_original_aspect_ratio=increase,crop=${dim.width}:${dim.height},setsar=1,format=yuv420p`
    const runEncode = (withSubs) => {
      const filters = [scaleCrop]
      if (withSubs && activeSrt && fs.existsSync(activeSrt)) {
        filters.push(
          `subtitles='${escapeSubtitlePath(activeSrt)}':force_style='FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Alignment=2,MarginV=120'`,
        )
      }
      const encArgs = [...args, '-vf', filters.join(',')]
      if (voiceIdx > 0 && musicIdx > 0) {
        const vol = Math.max(0, Math.min(1, Number(musicVolume) || 0.18))
        encArgs.push(
          '-filter_complex',
          `[${musicIdx}:a]volume=${vol}[bg];[${voiceIdx}:a][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
          '-map',
          '0:v:0',
          '-map',
          '[aout]',
        )
      } else if (voiceIdx > 0) {
        encArgs.push('-map', '0:v:0', '-map', `${voiceIdx}:a:0`, '-shortest')
      } else if (musicIdx > 0) {
        const vol = Math.max(0, Math.min(1, Number(musicVolume) || 0.18))
        encArgs.push(
          '-filter_complex',
          `[${musicIdx}:a]volume=${vol}[aout]`,
          '-map',
          '0:v:0',
          '-map',
          '[aout]',
          '-shortest',
        )
      }
      if (maxDurationSec > 0) {
        encArgs.push('-t', String(Number(maxDurationSec)))
      }
      encArgs.push(
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '21',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        finalOut,
      )
      execFileSync(ff.ffmpegPath, encArgs, {
        stdio: ['ignore', 'ignore', 'pipe'],
        timeout: 180_000,
      })
    }

    let captionsBurned = false
    let captionSidecar = ''
    if (activeSrt) {
      try {
        runEncode(true)
        captionsBurned = true
      } catch {
        // Fallback safely without burn-in if libass is missing, and emit .srt sidecar.
        runEncode(false)
        captionSidecar = finalOut.replace(/\.[^.]+$/, '.srt')
        fs.copyFileSync(activeSrt, captionSidecar)
      }
    } else {
      runEncode(false)
    }

    const head = fs.readFileSync(finalOut).subarray(0, 16)
    const kindInfo = sniffMedia(head)
    if (!kindInfo || kindInfo.kind !== 'video') {
      throw new Error('Output file did not verify as a valid video.')
    }
    const meta = probeMediaMeta(finalOut)
    const stat = fs.statSync(finalOut)
    return {
      ok: true,
      outputPath: finalOut,
      relPath: path.relative(root, finalOut).replaceAll('\\', '/'),
      aspect,
      width: meta?.width || dim.width,
      height: meta?.height || dim.height,
      durationSec: meta?.durationSec || null,
      codec: meta?.codec || 'h264',
      bytes: stat.size,
      captionsBurned,
      captionSidecar: captionSidecar ? path.relative(root, captionSidecar).replaceAll('\\', '/') : '',
    }
  } finally {
    for (const f of tmpFiles) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f)
      } catch {
        // ignore cleanup error
      }
    }
  }
}
