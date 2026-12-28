// Family-ready First-Run Setup Wizard status, safe .env key writer, and local QR remote info.

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { renderQrSvg } from './qr.js'
import { listStoresAndProducts, loadOpsState, saveOpsState } from './workspace-store.js'

export const PROVIDER_ENV_KEYS = Object.freeze({
  openrouter: 'OPENROUTER_API_KEY',
  'kimi-code': 'KIMI_CODE_API_KEY',
  moonshot: 'MOONSHOT_API_KEY',
  alibaba: 'ALIBABA_CODING_API_KEY',
  glm: 'GLM_CODING_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  gemini: 'GEMINI_API_KEY',
  openai: 'OPENAI_API_KEY',
})

function readDotEnvMap(dirPath) {
  const envFile = path.join(path.resolve(dirPath), '.env')
  const map = new Map()
  if (!fs.existsSync(envFile)) return map
  for (const raw of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    const val = line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (val) map.set(key, val)
  }
  return map
}

function hasCredentialInYaml(filePath, envVar) {
  if (!filePath || !envVar || !fs.existsSync(filePath)) return false
  try {
    const content = fs.readFileSync(filePath, 'utf8')
    const escaped = String(envVar).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const lineRe = new RegExp(`^\\s*['"]?${escaped}['"]?\\s*:\\s*(.+)$`, 'm')
    const m = content.match(lineRe)
    if (!m) return false
    const rawVal = m[1].trim().replace(/^(['"])(.*)\1$/, '$2').trim()
    return Boolean(rawVal && rawVal !== 'null' && rawVal !== '~')
  } catch {
    return false
  }
}

export function getOnboardingStatus({ workspaceRoot = process.cwd(), ctx = null, stateFile = null } = {}) {
  const root = path.resolve(workspaceRoot)
  const dshHome = path.join(os.homedir(), '.dsh')
  const credsYamlPath = path.join(dshHome, '.credentials.yaml')
  const state = loadOpsState({ stateFile })
  const envMap = readDotEnvMap(root)
  const dshEnvMap = readDotEnvMap(dshHome)

  let configuredProvider = ''
  for (const [provider, envVar] of Object.entries(PROVIDER_ENV_KEYS)) {
    if (
      process.env[envVar] ||
      envMap.get(envVar) ||
      hasCredentialInYaml(credsYamlPath, envVar) ||
      dshEnvMap.get(envVar)
    ) {
      configuredProvider = provider
      break
    }
  }
  const modelReady = Boolean(configuredProvider)

  let composioReady = false
  try {
    const mcpManager = ctx?.get?.('mcpManager')
    if (mcpManager && typeof mcpManager.list === 'function') {
      const row = (mcpManager.list() || []).find(
        (v) => v?.name === 'composio' || v?.serverName === 'composio',
      )
      composioReady = row?.status?.state === 'connected'
    }
  } catch {
    composioReady = false
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share')
  const browserProfileDir = path.join(localAppData, 'ecom-dsh', 'agent-browser-profile')
  const browserReady = fs.existsSync(browserProfileDir)

  const ws = listStoresAndProducts({ workspaceRoot: root, stateFile })
  const productCount = ws.stores.reduce((sum, s) => sum + s.products.length, 0)
  const storeReady = productCount > 0

  const steps = [
    {
      id: 'model',
      title: 'Add Model API Key',
      desc: modelReady ? `Connected (${configuredProvider})` : 'Paste your OpenRouter, Kimi, GLM, Qwen, DeepSeek, or Gemini key.',
      ready: modelReady,
    },
    {
      id: 'composio',
      title: 'Connect Composio Apps',
      desc: composioReady
        ? 'Connected to Composio'
        : 'Connect Meta Ads, Shopify, and 500+ apps via 1-click OAuth in ... More -> Settings -> Composio.',
      ready: composioReady,
    },
    {
      id: 'browser',
      title: 'Launch Persistent Browser',
      desc: browserReady
        ? 'Browser profile ready'
        : 'Launch Persistent Browser (port 9355) once to keep logins saved across workflows.',
      ready: browserReady,
    },
    {
      id: 'store',
      title: 'Create First Store & Product',
      desc: storeReady ? `${productCount} product workspace(s) ready` : 'Set up your first product SSOT and creative folders.',
      ready: storeReady,
    },
  ]

  const readyCount = steps.filter((s) => s.ready).length
  return {
    ok: true,
    completed: state.onboarding.completed || readyCount === steps.length,
    dismissed: state.onboarding.dismissed,
    configuredProvider,
    readyCount,
    total: steps.length,
    steps,
  }
}

export function saveModelApiKey({ workspaceRoot = process.cwd(), provider = 'kimi-code', apiKey = '' } = {}) {
  const envVar = PROVIDER_ENV_KEYS[String(provider || '').trim().toLowerCase()]
  if (!envVar) {
    throw new Error(`Unsupported provider: ${provider}. Use one of: ${Object.keys(PROVIDER_ENV_KEYS).join(', ')}`)
  }
  const cleanKey = String(apiKey || '').trim()
  if (!cleanKey || cleanKey.length < 8) {
    throw new Error('Please paste a valid API key.')
  }
  if (/[\r\n"']/.test(cleanKey)) {
    throw new Error('API key cannot contain newlines or quote characters.')
  }

  const root = path.resolve(workspaceRoot)
  fs.mkdirSync(root, { recursive: true })
  const envFile = path.join(root, '.env')
  const existing = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : ''
  const lines = existing ? existing.split(/\r?\n/) : []
  let replaced = false
  const nextLines = lines.map((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith(`${envVar}=`) || trimmed.startsWith(`#${envVar}=`)) {
      replaced = true
      return `${envVar}=${cleanKey}`
    }
    return line
  })
  if (!replaced) {
    if (nextLines.length > 0 && nextLines[nextLines.length - 1] !== '') nextLines.push('')
    nextLines.push(`${envVar}=${cleanKey}`)
  }
  fs.writeFileSync(envFile, nextLines.join('\n').replace(/\n*$/, '\n'), 'utf8')
  process.env[envVar] = cleanKey

  return {
    ok: true,
    provider: String(provider).trim().toLowerCase(),
    envVar,
  }
}

export function markOnboarding({ completed, dismissed, stateFile = null } = {}) {
  const state = loadOpsState({ stateFile })
  if (typeof completed === 'boolean') {
    state.onboarding.completed = completed
    if (completed) state.onboarding.completedAt = new Date().toISOString()
  }
  if (typeof dismissed === 'boolean') {
    state.onboarding.dismissed = dismissed
  }
  saveOpsState(state, { stateFile })
  return { ok: true, onboarding: state.onboarding }
}

function isVirtualAdapter(name) {
  return /hyper-v|vethernet|wsl|docker|virtualbox|vmware|loopback|tailscale|teredo|bluetooth|tun|tap/i.test(
    name,
  )
}

function isPrivateLanIp(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  )
}

function detectLanIp() {
  const ifaces = os.networkInterfaces()
  const candidates = []
  for (const [name, addrs] of Object.entries(ifaces)) {
    for (const addr of addrs || []) {
      const isV4 = addr.family === 'IPv4' || addr.family === 4
      if (!isV4 || addr.internal) continue
      const score =
        (isVirtualAdapter(name) ? 0 : 10) +
        (isPrivateLanIp(addr.address) ? 5 : 1) +
        (addr.address.startsWith('192.168.') ? 2 : 0)
      candidates.push({ address: addr.address, score })
    }
  }
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0]?.address || '127.0.0.1'
}

function detectTailscaleUrl(port) {
  try {
    const res = spawnSync('tailscale', ['ip', '-4'], {
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
    if (res.status === 0 && res.stdout.trim()) {
      const ip = res.stdout.trim().split(/\r?\n/)[0].trim()
      if (ip) return `http://${ip}:${port}`
    }
  } catch {
    // ignore if tailscale not installed
  }
  return ''
}

export function getRemoteAccessInfo({ workspaceRoot = process.cwd(), port = 3080 } = {}) {
  const envMap = readDotEnvMap(workspaceRoot)
  const lanIp = detectLanIp()
  const lanUrl = `http://${lanIp}:${port}`
  const tailscaleUrl = detectTailscaleUrl(port)
  const host = String(process.env.REMOTE_PUBLIC_HOSTNAME || envMap.get('REMOTE_PUBLIC_HOSTNAME') || '').trim()
  const publicUrl = host ? (host.startsWith('http') ? host : `https://${host}`) : ''
  const primaryUrl = publicUrl || tailscaleUrl || lanUrl
  let qrSvg = ''
  try {
    qrSvg = renderQrSvg(primaryUrl, { size: 176, margin: 4 })
  } catch {
    qrSvg = ''
  }
  return {
    ok: true,
    port,
    primaryUrl,
    lanUrl,
    tailscaleUrl,
    publicUrl,
    qrSvg,
    hint: publicUrl
      ? 'Scan with your phone camera to open from anywhere.'
      : tailscaleUrl
        ? 'Scan on any device signed into your Tailscale network.'
        : 'Scan on your home Wi-Fi, or run "pnpm run remote" for away-from-home access.',
  }
}
