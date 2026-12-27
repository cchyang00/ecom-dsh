// Secondary API-credit creative provider slot (Gemini Imagen, OpenAI Images, or custom endpoint).
// Keys are strictly read from process.env or workspace .env and never persisted into state JSON.

import fs from 'node:fs'
import path from 'node:path'
import { getStateFilePath, sniffMedia } from './store.js'

export const API_PROVIDERS = Object.freeze([
  {
    id: 'gemini',
    label: 'Google Gemini / Imagen API',
    envKey: 'GEMINI_API_KEY',
    defaultModel: 'imagen-3.0-generate-002',
  },
  {
    id: 'openai',
    label: 'OpenAI Images API',
    envKey: 'OPENAI_API_KEY',
    defaultModel: 'gpt-image-1',
  },
  {
    id: 'custom',
    label: 'Custom JSON Endpoint',
    envKey: 'CREATIVE_API_KEY',
    defaultModel: 'default',
  },
])

function readDotEnvKey(workspaceRoot, keyName) {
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

function readCreativeConfig(stateFile = null) {
  const file = getStateFilePath(stateFile)
  try {
    if (!fs.existsSync(file)) return {}
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return parsed?.engine && typeof parsed.engine === 'object' ? parsed.engine : {}
  } catch {
    return {}
  }
}

function writeCreativeConfig(enginePatch, stateFile = null) {
  const file = getStateFilePath(stateFile)
  let root = { accounts: {} }
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (parsed && typeof parsed === 'object') root = parsed
    }
  } catch {
    root = { accounts: {} }
  }
  root.engine = {
    ...(root.engine && typeof root.engine === 'object' ? root.engine : {}),
    ...enginePatch,
  }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(root, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
  return root.engine
}

export function getApiEngineStatus({ stateFile = null, workspaceRoot = process.cwd() } = {}) {
  const cfg = readCreativeConfig(stateFile)
  const activeEngine = cfg.activeEngine === 'api-credits' ? 'api-credits' : 'google-flow'
  const apiProvider = API_PROVIDERS.some((p) => p.id === cfg.apiProvider) ? cfg.apiProvider : 'gemini'
  const providers = API_PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    envKey: p.envKey,
    defaultModel: p.defaultModel,
    configured: Boolean(readDotEnvKey(workspaceRoot, p.envKey)),
  }))
  return {
    activeEngine,
    apiProvider,
    apiModel: String(cfg.apiModel || ''),
    providers,
  }
}

export function configureCreativeEngine({ activeEngine, apiProvider, apiModel, stateFile = null } = {}) {
  const patch = {}
  if (activeEngine === 'google-flow' || activeEngine === 'api-credits') {
    patch.activeEngine = activeEngine
  }
  if (apiProvider && API_PROVIDERS.some((p) => p.id === apiProvider)) {
    patch.apiProvider = apiProvider
  }
  if (typeof apiModel === 'string') {
    patch.apiModel = apiModel.trim().slice(0, 100)
  }
  const next = writeCreativeConfig(patch, stateFile)
  return { ok: true, engine: next }
}

function safeStem(raw) {
  const s = String(raw || 'api-creative')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return s || 'api-creative'
}

export async function generateWithApiCredits({
  prompt,
  aspectRatio = '4:5',
  folder = 'creatives/drafts',
  prefix = 'api-gen',
  provider = '',
  model = '',
  workspaceRoot = process.cwd(),
  stateFile = null,
  fetchImpl = fetch,
} = {}) {
  const cleanPrompt = String(prompt || '').trim()
  if (!cleanPrompt) throw new Error('prompt is required.')

  const status = getApiEngineStatus({ stateFile, workspaceRoot })
  const chosenProvider = API_PROVIDERS.find((p) => p.id === (provider || status.apiProvider))
  if (!chosenProvider) throw new Error(`Unsupported API provider: ${provider}`)

  const apiKey = readDotEnvKey(workspaceRoot, chosenProvider.envKey)
  if (!apiKey) {
    throw new Error(`Missing ${chosenProvider.envKey}. Add it in .env or Setup & Remote QR first.`)
  }
  const chosenModel = String(model || status.apiModel || chosenProvider.defaultModel).trim()

  let imgBuf = null
  if (chosenProvider.id === 'openai') {
    const sizeMap = { '1:1': '1024x1024', '9:16': '1024x1536', '4:5': '1024x1536', '16:9': '1536x1024' }
    const res = await fetchImpl('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: chosenModel,
        prompt: cleanPrompt,
        size: sizeMap[aspectRatio] || '1024x1024',
        n: 1,
      }),
    })
    if (!res.ok) throw new Error(`OpenAI image generation failed (HTTP ${res.status}).`)
    const data = await res.json()
    const b64 = data?.data?.[0]?.b64_json
    if (!b64) throw new Error('OpenAI response did not include image bytes.')
    imgBuf = Buffer.from(b64, 'base64')
  } else if (chosenProvider.id === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:predict?key=${encodeURIComponent(apiKey)}`
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt: cleanPrompt }],
        parameters: { sampleCount: 1, aspectRatio: aspectRatio || '3:4' },
      }),
    })
    if (!res.ok) throw new Error(`Gemini image generation failed (HTTP ${res.status}).`)
    const data = await res.json()
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded
    if (!b64) throw new Error('Gemini response did not include image bytes.')
    imgBuf = Buffer.from(b64, 'base64')
  } else {
    const endpoint = readDotEnvKey(workspaceRoot, 'CREATIVE_API_URL')
    if (!endpoint) throw new Error('Missing CREATIVE_API_URL for custom creative API provider.')
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ prompt: cleanPrompt, aspectRatio, model: chosenModel }),
    })
    if (!res.ok) throw new Error(`Custom creative API failed (HTTP ${res.status}).`)
    const data = await res.json()
    const b64 = data?.imageBase64 || data?.b64_json
    if (b64) {
      imgBuf = Buffer.from(b64, 'base64')
    } else if (data?.url) {
      const imgRes = await fetchImpl(data.url)
      if (!imgRes.ok) throw new Error(`Could not fetch generated image URL (HTTP ${imgRes.status}).`)
      imgBuf = Buffer.from(await imgRes.arrayBuffer())
    } else {
      throw new Error('Custom creative API response missing imageBase64 or url.')
    }
  }

  const info = sniffMedia(imgBuf.subarray(0, 16))
  if (!info || info.kind !== 'image') {
    throw new Error('Generated response did not verify as a valid image.')
  }

  const root = path.resolve(workspaceRoot)
  const targetDir = path.resolve(root, folder || 'creatives/drafts')
  const rKey = process.platform === 'win32' ? root.toLowerCase() : root
  const tKey = process.platform === 'win32' ? targetDir.toLowerCase() : targetDir
  if (tKey !== rKey && !tKey.startsWith(rKey + path.sep)) {
    throw new Error('Target folder escapes workspace root.')
  }
  fs.mkdirSync(targetDir, { recursive: true })
  const fileName = `${safeStem(prefix)}-${Date.now()}${info.ext}`
  const absPath = path.join(targetDir, fileName)
  fs.writeFileSync(absPath, imgBuf)

  return {
    ok: true,
    provider: chosenProvider.id,
    model: chosenModel,
    relPath: path.relative(root, absPath).replaceAll('\\', '/'),
    fileName,
    kind: info.kind,
    mime: info.mime,
    bytes: imgBuf.length,
  }
}
