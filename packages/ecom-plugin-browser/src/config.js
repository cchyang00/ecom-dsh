import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const DEFAULT_PORT = 9355
const RESERVED_PORTS = new Set([9344])
const APP_PATH_PREFIXES = ['/fx/tools/flow', '/videos', '/signin', '/app']

let launchInFlight = null

export function getBrowserConfigFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_BROWSER_CONFIG_FILE) {
    return path.resolve(process.env.ECOM_BROWSER_CONFIG_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-browser', 'config.json')
}

export function getDefaultBrowserProfileDir() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(localAppData, 'ecom-dsh', 'agent-browser-profile')
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'ecom-dsh', 'agent-browser-profile')
  }
  const xdg = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
  return path.join(xdg, 'ecom-dsh', 'agent-browser-profile')
}

export function validateBrowserPort(raw) {
  const num = Number(raw)
  if (!Number.isInteger(num) || num < 1024 || num > 65535) {
    throw new Error(`Invalid browser CDP port "${raw}". Use an integer between 1024 and 65535.`)
  }
  if (RESERVED_PORTS.has(num)) {
    throw new Error(`Port ${num} is reserved and cannot be attached. Choose another port such as 9355 or 9222.`)
  }
  return num
}

function readRawBrowserConfig(configFile = null) {
  const file = getBrowserConfigFile(configFile)
  try {
    if (!fs.existsSync(file)) return {}
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeRawBrowserConfig(data, configFile = null) {
  const file = getBrowserConfigFile(configFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

function tryValidPort(raw) {
  const num = Number(raw)
  if (Number.isInteger(num) && num >= 1024 && num <= 65535 && !RESERVED_PORTS.has(num)) {
    return num
  }
  return null
}

export function getAttachedBrowserConfig({ configFile = null } = {}) {
  const raw = readRawBrowserConfig(configFile)
  const envPort = tryValidPort(process.env.ECOM_BROWSER_PORT)
  const savedPort = tryValidPort(raw.port)
  const port = envPort ?? savedPort ?? DEFAULT_PORT
  const mode = raw.mode === 'external' ? 'external' : 'managed'
  const profileDir =
    process.env.ECOM_BROWSER_PROFILE
      ? path.resolve(process.env.ECOM_BROWSER_PROFILE)
      : mode === 'managed'
        ? raw.profileDir
          ? path.resolve(String(raw.profileDir))
          : getDefaultBrowserProfileDir()
        : ''
  return {
    attached: Boolean(raw.attached),
    mode,
    port,
    cdpUrl: `http://127.0.0.1:${port}`,
    profileDir,
    browserVersion: raw.browserVersion || null,
    label:
      raw.label ||
      (mode === 'external' ? `Attached Browser (Port ${port})` : 'Main Agent Browser'),
    attachedAt: raw.attachedAt || null,
  }
}

export function saveAttachedBrowserConfig(patch = {}, { configFile = null } = {}) {
  const current = readRawBrowserConfig(configFile)
  const nextMode =
    patch.mode !== undefined
      ? String(patch.mode).trim().toLowerCase() === 'external'
        ? 'external'
        : 'managed'
      : current.mode === 'external'
        ? 'external'
        : 'managed'
  const nextPort =
    patch.port !== undefined && patch.port !== null && patch.port !== ''
      ? validateBrowserPort(patch.port)
      : tryValidPort(current.port) ?? DEFAULT_PORT
  const nextProfileDir =
    patch.profileDir !== undefined
      ? String(patch.profileDir)
      : nextMode === 'managed'
        ? current.profileDir || getDefaultBrowserProfileDir()
        : ''
  const next = {
    attached: patch.attached !== undefined ? Boolean(patch.attached) : Boolean(current.attached),
    mode: nextMode,
    port: nextPort,
    cdpUrl: `http://127.0.0.1:${nextPort}`,
    profileDir: nextProfileDir,
    browserVersion:
      patch.browserVersion !== undefined ? patch.browserVersion || null : current.browserVersion || null,
    label:
      patch.label !== undefined
        ? String(patch.label)
        : nextMode === 'external'
          ? `Attached Browser (Port ${nextPort})`
          : 'Main Agent Browser',
    attachedAt:
      patch.attachedAt !== undefined ? patch.attachedAt || null : current.attachedAt || null,
  }
  writeRawBrowserConfig(next, configFile)
  return getAttachedBrowserConfig({ configFile })
}

export function resetAttachedBrowserConfig({ configFile = null } = {}) {
  const fresh = {
    attached: false,
    mode: 'managed',
    port: DEFAULT_PORT,
    cdpUrl: `http://127.0.0.1:${DEFAULT_PORT}`,
    profileDir: getDefaultBrowserProfileDir(),
    browserVersion: null,
    label: 'Main Agent Browser',
    attachedAt: null,
  }
  writeRawBrowserConfig(fresh, configFile)
  return getAttachedBrowserConfig({ configFile })
}

export function getBrowserPort(opts = {}) {
  return getAttachedBrowserConfig(opts).port
}

export function getBrowserProfileDir(opts = {}) {
  const cfg = getAttachedBrowserConfig(opts)
  return cfg.profileDir || getDefaultBrowserProfileDir()
}

export function findChromeBinary() {
  const override = process.env.ECOM_BROWSER_BIN
  if (override && fs.existsSync(override)) return override

  const candidates = []
  if (process.platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:\\Program Files'
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)'
    const lad = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(lad, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    )
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    )
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/brave-browser',
    )
  }

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin
  }
  return null
}

export function validateSafeUrl(raw) {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) throw new Error('URL is required.')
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

export async function fetchJson(url, timeoutMs = 2000, method = 'GET') {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { method, signal: controller.signal })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function findMatchingTab(tabs, safeUrl) {
  if (!Array.isArray(tabs) || tabs.length === 0) return null
  let target
  try {
    target = new URL(safeUrl)
  } catch {
    return null
  }
  for (const tab of tabs) {
    if (!tab || !tab.url) continue
    let existing
    try {
      existing = new URL(tab.url)
    } catch {
      continue
    }
    if (existing.hostname !== target.hostname) continue
    if (existing.href === target.href || existing.pathname === target.pathname) {
      return tab
    }
    const matchingPrefix = APP_PATH_PREFIXES.find(
      (p) => target.pathname.startsWith(p) && existing.pathname.startsWith(p),
    )
    if (matchingPrefix) return tab
  }
  return null
}

export async function openOrActivateTabViaCdp(port, url, existingTabs = []) {
  const safeUrl = validateSafeUrl(url)
  const matched = findMatchingTab(existingTabs, safeUrl)
  if (matched && matched.id) {
    await fetchJson(`http://127.0.0.1:${port}/json/activate/${encodeURIComponent(matched.id)}`, 2000, 'GET')
    return { reused: true, tab: matched }
  }
  const target = `http://127.0.0.1:${port}/json/new?${encodeURIComponent(safeUrl)}`
  const putRes = await fetchJson(target, 3000, 'PUT')
  if (putRes) return { reused: false, tab: putRes }
  const getRes = await fetchJson(target, 3000, 'GET')
  return { reused: false, tab: getRes }
}

export async function getBrowserStatus({ configFile = null } = {}) {
  const cfg = getAttachedBrowserConfig({ configFile })
  const browserBin = findChromeBinary()
  const version = await fetchJson(`${cfg.cdpUrl}/json/version`, 2000)

  if (!version) {
    return {
      running: false,
      attached: cfg.attached,
      mode: cfg.mode,
      port: cfg.port,
      cdpUrl: cfg.cdpUrl,
      profileDir: cfg.profileDir,
      label: cfg.label,
      attachedAt: cfg.attachedAt,
      browserBin,
      browserVersion: cfg.browserVersion || null,
      tabs: [],
    }
  }

  const rawTargets = (await fetchJson(`${cfg.cdpUrl}/json/list`, 2000)) || []
  const tabs = Array.isArray(rawTargets)
    ? rawTargets
        .filter((t) => t && t.type === 'page')
        .map((t) => ({
          id: String(t.id || ''),
          title: String(t.title || '(Untitled)'),
          url: String(t.url || ''),
          type: 'page',
        }))
    : []

  return {
    running: true,
    attached: cfg.attached,
    mode: cfg.mode,
    port: cfg.port,
    cdpUrl: cfg.cdpUrl,
    profileDir: cfg.profileDir,
    label: cfg.label,
    attachedAt: cfg.attachedAt,
    browserBin,
    browserVersion: version.Browser || cfg.browserVersion || null,
    tabs,
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function ensureBrowser({ urls = [], waitMs = 10000, configFile = null } = {}) {
  const safeUrls = (Array.isArray(urls) ? urls : []).map((u) => validateSafeUrl(u))
  const cfg = getAttachedBrowserConfig({ configFile })
  const current = await getBrowserStatus({ configFile })

  if (current.running) {
    for (const url of safeUrls) {
      await openOrActivateTabViaCdp(current.port, url, current.tabs)
    }
    if (!cfg.attached) {
      saveAttachedBrowserConfig(
        {
          attached: true,
          mode: cfg.mode,
          port: current.port,
          profileDir: cfg.profileDir,
          browserVersion: current.browserVersion,
          attachedAt: new Date().toISOString(),
        },
        { configFile },
      )
    }
    return {
      ...(await getBrowserStatus({ configFile })),
      launched: false,
      hint: `agent-browser --cdp ${current.port} snapshot`,
    }
  }

  if (cfg.mode === 'external') {
    throw new Error(
      `Your attached Main Browser (port ${cfg.port}) is not running. Reopen it with --remote-debugging-port=${cfg.port}, or switch back to the managed persistent browser in Settings -> Browser.`,
    )
  }

  if (!current.browserBin) {
    throw new Error(
      'No Chrome, Brave, or Edge executable found. Install Google Chrome or set ECOM_BROWSER_BIN.',
    )
  }

  const doLaunch = async () => {
    const profileDir = cfg.profileDir || getDefaultBrowserProfileDir()
    fs.mkdirSync(profileDir, { recursive: true })
    const args = [
      `--remote-debugging-port=${cfg.port}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      ...safeUrls,
    ]

    const child = spawn(current.browserBin, args, {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    })
    child.unref()

    const deadline = Date.now() + Math.max(1500, Number(waitMs) || 10000)
    while (Date.now() < deadline) {
      await sleep(350)
      const polled = await getBrowserStatus({ configFile })
      if (polled.running) {
        saveAttachedBrowserConfig(
          {
            attached: true,
            mode: 'managed',
            port: polled.port,
            profileDir,
            browserVersion: polled.browserVersion,
            label: 'Main Agent Browser',
            attachedAt: new Date().toISOString(),
          },
          { configFile },
        )
        return {
          ...(await getBrowserStatus({ configFile })),
          launched: true,
          hint: `agent-browser --cdp ${polled.port} snapshot`,
        }
      }
    }

    const finalStatus = await getBrowserStatus({ configFile })
    return {
      ...finalStatus,
      launched: true,
      hint: `agent-browser --cdp ${cfg.port} snapshot`,
      warning: `Browser window opened, but CDP port ${cfg.port} did not respond. Close any Chrome window already using ${profileDir} and retry in Settings -> Browser.`,
    }
  }

  if (launchInFlight) {
    await launchInFlight
    const refreshed = await getBrowserStatus({ configFile })
    if (refreshed.running) {
      for (const url of safeUrls) {
        await openOrActivateTabViaCdp(refreshed.port, url, refreshed.tabs)
      }
    }
    return {
      ...(await getBrowserStatus({ configFile })),
      launched: false,
      hint: `agent-browser --cdp ${refreshed.port} snapshot`,
    }
  }

  launchInFlight = doLaunch()
  try {
    return await launchInFlight
  } finally {
    launchInFlight = null
  }
}

export async function attachMainBrowser({
  mode = 'managed',
  port = null,
  urls = [],
  waitMs = 10000,
  configFile = null,
} = {}) {
  const safeUrls = (Array.isArray(urls) ? urls : []).map((u) => validateSafeUrl(u))
  const currentCfg = getAttachedBrowserConfig({ configFile })
  const targetPort =
    port !== null && port !== undefined && port !== ''
      ? validateBrowserPort(port)
      : currentCfg.port
  const cleanMode = String(mode || 'managed').trim().toLowerCase() === 'external' ? 'external' : 'managed'

  if (cleanMode === 'external') {
    const version = await fetchJson(`http://127.0.0.1:${targetPort}/json/version`, 2500)
    if (!version) {
      throw new Error(
        `No debuggable browser responded on port ${targetPort}. Launch Chrome/Edge with --remote-debugging-port=${targetPort} first, or use Launch & Attach Main Browser.`,
      )
    }
    saveAttachedBrowserConfig(
      {
        attached: true,
        mode: 'external',
        port: targetPort,
        profileDir: '',
        browserVersion: version.Browser || null,
        label: `Attached Browser (Port ${targetPort})`,
        attachedAt: new Date().toISOString(),
      },
      { configFile },
    )
    const status = await getBrowserStatus({ configFile })
    for (const url of safeUrls) {
      await openOrActivateTabViaCdp(targetPort, url, status.tabs)
    }
    return {
      ...(await getBrowserStatus({ configFile })),
      launched: false,
      hint: `agent-browser --cdp ${targetPort} snapshot`,
    }
  }

  saveAttachedBrowserConfig(
    {
      attached: true,
      mode: 'managed',
      port: targetPort,
      profileDir: getDefaultBrowserProfileDir(),
      label: 'Main Agent Browser',
      attachedAt: new Date().toISOString(),
    },
    { configFile },
  )
  return await ensureBrowser({ urls: safeUrls, waitMs, configFile })
}
