// Built-in voiceover TTS engine: free local OS voices (zero keys) plus optional OpenAI & ElevenLabs APIs.
// Keys are strictly read from process.env or workspace .env and never logged or persisted.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { checkFfmpegAvailable } from './finisher.js'
import { probeMediaMeta, sniffMedia } from './store.js'

export const TTS_PROVIDERS = Object.freeze([
  {
    id: 'local',
    label: 'Free Built-In Voice (Local OS)',
    envKey: '',
    defaultVoice: '',
    voices: [],
    paid: false,
  },
  {
    id: 'openai',
    label: 'OpenAI TTS API',
    envKey: 'OPENAI_API_KEY',
    defaultVoice: 'nova',
    voices: ['alloy', 'nova', 'shimmer', 'onyx', 'echo', 'fable'],
    paid: true,
  },
  {
    id: 'elevenlabs',
    label: 'ElevenLabs API',
    envKey: 'ELEVENLABS_API_KEY',
    defaultVoice: '21m00Tcm4TlvDq8ikWAM',
    voices: [],
    paid: true,
  },
])

function readDotEnvKey(workspaceRoot, keyName) {
  if (!keyName) return ''
  if (process.env[keyName]) return process.env[keyName].trim()
  const envFile = path.join(path.resolve(workspaceRoot || process.cwd()), '.env')
  if (!fs.existsSync(envFile)) return ''
  for (const raw of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    if (line.slice(0, eq).trim() !== keyName) continue
    return line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
  }
  return ''
}

function safeStem(raw) {
  const s = String(raw || 'voiceover')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return s || 'voiceover'
}

export function getTtsStatus({ workspaceRoot = process.cwd() } = {}) {
  const localSupported = process.platform === 'win32' || process.platform === 'darwin'
  return {
    providers: TTS_PROVIDERS.map((p) => ({
      id: p.id,
      label: p.label,
      envKey: p.envKey,
      defaultVoice: p.defaultVoice,
      voices: p.voices,
      paid: p.paid,
      configured: p.id === 'local' ? localSupported : Boolean(readDotEnvKey(workspaceRoot, p.envKey)),
    })),
  }
}

function synthesizeLocal({ text, voice = '', speed = 1.0, outDir, stem }) {
  const stamp = `${safeStem(stem)}-${Date.now()}`
  const tmpText = path.join(os.tmpdir(), `ecom-tts-${stamp}.txt`)
  const tmpWav = path.join(os.tmpdir(), `ecom-tts-${stamp}.wav`)
  const tmpPs1 = path.join(os.tmpdir(), `ecom-tts-${stamp}.ps1`)
  const ff = checkFfmpegAvailable()

  try {
    fs.writeFileSync(tmpText, text, 'utf8')

    if (process.platform === 'win32') {
      // Rate range in System.Speech is -10..10 (0 is normal). Map speed 0.5..2.0 safely.
      const spd = Math.max(0.5, Math.min(2.0, Number(speed) || 1.0))
      const rate = Math.max(-6, Math.min(6, Math.round((spd - 1.0) * 6)))
      const script = [
        'param([string]$TextPath, [string]$OutWav, [int]$Rate, [string]$VoiceName)',
        'Add-Type -AssemblyName System.Speech',
        '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
        '$synth.Rate = $Rate',
        'if ($VoiceName) { try { $synth.SelectVoice($VoiceName) } catch {} }',
        '$body = [System.IO.File]::ReadAllText($TextPath, [System.Text.Encoding]::UTF8)',
        '$synth.SetOutputToWaveFile($OutWav)',
        '$synth.Speak($body)',
        '$synth.Dispose()',
      ].join('\r\n')
      fs.writeFileSync(tmpPs1, script, 'utf8')
      execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          tmpPs1,
          '-TextPath',
          tmpText,
          '-OutWav',
          tmpWav,
          '-Rate',
          String(rate),
          '-VoiceName',
          String(voice || '').trim(),
        ],
        { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 },
      )
    } else if (process.platform === 'darwin') {
      const tmpAiff = path.join(os.tmpdir(), `ecom-tts-${stamp}.aiff`)
      const args = ['-f', tmpText, '-o', tmpAiff]
      if (voice) args.push('-v', String(voice).trim())
      execFileSync('say', args, { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 })
      if (!ff.available || !ff.ffmpegPath) {
        const finalAiff = path.join(outDir, `${stamp}.aiff`)
        fs.copyFileSync(tmpAiff, finalAiff)
        try { fs.unlinkSync(tmpAiff) } catch { /* ignore */ }
        return { absPath: finalAiff, fileName: `${stamp}.aiff`, voiceUsed: voice || 'system-default' }
      }
      execFileSync(ff.ffmpegPath, ['-y', '-i', tmpAiff, '-ar', '44100', tmpWav], {
        stdio: ['ignore', 'ignore', 'pipe'],
        timeout: 60_000,
      })
      try { fs.unlinkSync(tmpAiff) } catch { /* ignore */ }
    } else {
      throw new Error('Local built-in TTS is currently supported on Windows and macOS. Use openai or elevenlabs instead.')
    }

    if (!fs.existsSync(tmpWav) || fs.statSync(tmpWav).size < 44) {
      throw new Error('Local voice synthesis produced an empty audio file.')
    }

    if (ff.available && ff.ffmpegPath) {
      const finalMp3 = path.join(outDir, `${stamp}.mp3`)
      execFileSync(
        ff.ffmpegPath,
        ['-y', '-i', tmpWav, '-codec:a', 'libmp3lame', '-b:a', '128k', finalMp3],
        { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 },
      )
      return { absPath: finalMp3, fileName: `${stamp}.mp3`, voiceUsed: voice || 'system-default' }
    }

    const finalWav = path.join(outDir, `${stamp}.wav`)
    fs.copyFileSync(tmpWav, finalWav)
    return { absPath: finalWav, fileName: `${stamp}.wav`, voiceUsed: voice || 'system-default' }
  } finally {
    for (const f of [tmpText, tmpWav, tmpPs1]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f)
      } catch {
        // ignore cleanup error
      }
    }
  }
}

export async function generateVoiceover({
  text,
  provider = 'local',
  voice = '',
  speed = 1.0,
  folder = 'creatives/drafts',
  prefix = 'voiceover',
  workspaceRoot = process.cwd(),
  fetchImpl = fetch,
} = {}) {
  const cleanText = String(text || '').trim()
  if (!cleanText) throw new Error('text is required for voiceover generation.')
  if (cleanText.length > 5000) throw new Error('text must be 5000 characters or fewer.')

  const provId = String(provider || 'local').trim().toLowerCase()
  const prov = TTS_PROVIDERS.find((p) => p.id === provId)
  if (!prov) {
    throw new Error(`Unsupported TTS provider: ${provider}. Use local, openai, or elevenlabs.`)
  }

  const root = path.resolve(workspaceRoot)
  const outDir = path.resolve(root, folder || 'creatives/drafts')
  const rKey = process.platform === 'win32' ? root.toLowerCase() : root
  const oKey = process.platform === 'win32' ? outDir.toLowerCase() : outDir
  if (oKey !== rKey && !oKey.startsWith(rKey + path.sep)) {
    throw new Error('Target folder escapes workspace root.')
  }
  fs.mkdirSync(outDir, { recursive: true })

  let absPath = ''
  let fileName = ''
  let voiceUsed = String(voice || prov.defaultVoice || '').trim()

  if (prov.id === 'local') {
    const res = synthesizeLocal({ text: cleanText, voice: voiceUsed, speed, outDir, stem: prefix })
    absPath = res.absPath
    fileName = res.fileName
    voiceUsed = res.voiceUsed
  } else if (prov.id === 'openai') {
    const apiKey = readDotEnvKey(root, 'OPENAI_API_KEY')
    if (!apiKey) throw new Error('Missing OPENAI_API_KEY. Add it in .env or Setup & Remote QR first.')
    const res = await fetchImpl('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        input: cleanText,
        voice: voiceUsed || 'nova',
        speed: Math.max(0.25, Math.min(4.0, Number(speed) || 1.0)),
      }),
    })
    if (!res.ok) throw new Error(`OpenAI TTS failed (HTTP ${res.status}).`)
    const buf = Buffer.from(await res.arrayBuffer())
    fileName = `${safeStem(prefix)}-${Date.now()}.mp3`
    absPath = path.join(outDir, fileName)
    fs.writeFileSync(absPath, buf)
  } else {
    const apiKey = readDotEnvKey(root, 'ELEVENLABS_API_KEY')
    if (!apiKey) throw new Error('Missing ELEVENLABS_API_KEY. Add it in .env first.')
    const voiceId = voiceUsed || prov.defaultVoice
    const res = await fetchImpl(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'content-type': 'application/json',
        accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: 'eleven_turbo_v2_5',
      }),
    })
    if (!res.ok) throw new Error(`ElevenLabs TTS failed (HTTP ${res.status}).`)
    const buf = Buffer.from(await res.arrayBuffer())
    fileName = `${safeStem(prefix)}-${Date.now()}.mp3`
    absPath = path.join(outDir, fileName)
    fs.writeFileSync(absPath, buf)
  }

  const head = fs.readFileSync(absPath).subarray(0, 16)
  const info = sniffMedia(head)
  if (!info || info.kind !== 'audio') {
    throw new Error('Generated voiceover did not verify as a valid audio file.')
  }
  const meta = probeMediaMeta(absPath)
  const stat = fs.statSync(absPath)

  return {
    ok: true,
    provider: prov.id,
    voice: voiceUsed,
    relPath: path.relative(root, absPath).replaceAll('\\', '/'),
    fileName,
    kind: info.kind,
    mime: info.mime,
    bytes: stat.size,
    durationSec: meta?.durationSec || null,
  }
}
