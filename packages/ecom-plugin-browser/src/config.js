import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const DEFAULT_PORT = 9355
const DEFAULT_INSTANCE_ID = 'main'
const DEFAULT_INSTANCE_NAME = 'Main Browser'
const SCHEMA_VERSION = 2
const RESERVED_PORTS = new Set([9344, 9345, 9346, 9347, 9348, 9349, 9350])
const APP_PATH_PREFIXES = ['/fx/tools/flow', '/videos', '/signin', '/app']

const launchInFlightById = new Map()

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

export function getBrowserInstancesRootDir() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(localAppData, 'ecom-dsh', 'browser-instances')
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'ecom-dsh', 'browser-instances')
  }
  const xdg = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
  return path.join(xdg, 'ecom-dsh', 'browser-instances')
}

export function sanitizeInstanceId(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/g, '')
  return cleaned || 'browser'
}

export function getInstanceProfileDir(instanceId) {
  const id = sanitizeInstanceId(instanceId)
  if (id === DEFAULT_INSTANCE_ID) return getDefaultBrowserProfileDir()
  return path.join(getBrowserInstancesRootDir(), id)
}

export function getMcpServerNameForInstance(instanceId) {
  const id = sanitizeInstanceId(instanceId)
  if (id === DEFAULT_INSTANCE_ID) return 'chrome-devtools'
  return `chrome-devtools-${id}`
}

export function validateBrowserPort(raw) {
  const num = Number(raw)
  if (!Number.isInteger(num) || num < 1024 || num > 65535) {
    throw new Error(`Invalid browser CDP port "${raw}". Use an integer between 1024 and 65535.`)
  }
  if (RESERVED_PORTS.has(num)) {
    throw new Error(
      `Port ${num} is reserved and cannot be attached. Ports 9344-9350 are blocked; choose another port such as 9355 or 9222.`,
    )
  }
  return num
}

function tryValidPort(raw) {
  const num = Number(raw)
  if (Number.isInteger(num) && num >= 1024 && num <= 65535 && !RESERVED_PORTS.has(num)) {
    return num
  }
  return null
}

function readRawJson(configFile = null) {
  const file = getBrowserConfigFile(configFile)
  try {
    if (!fs.existsSync(file)) return null
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function writeRawJson(data, configFile = null) {
  const file = getBrowserConfigFile(configFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

function normalizeInstanceRecord(raw, fallbackId = DEFAULT_INSTANCE_ID) {
  const id = sanitizeInstanceId(raw?.id || fallbackId)
  const mode = String(raw?.mode || 'managed').trim().toLowerCase() === 'external' ? 'external' : 'managed'
  const port = tryValidPort(raw?.port) ?? DEFAULT_PORT
  const defaultName =
    id === DEFAULT_INSTANCE_ID
      ? mode === 'external'
        ? `Attached Browser (Port ${port})`
        : DEFAULT_INSTANCE_NAME
      : `Browser ${id}`
  const name = String(raw?.name || raw?.label || defaultName).trim().slice(0, 60) || defaultName
  const profileDir =
    mode === 'managed'
      ? raw?.profileDir
        ? path.resolve(String(raw.profileDir))
        : getInstanceProfileDir(id)
      : ''
  return {
    id,
    name,
    mode,
    port,
    profileDir,
    attached: Boolean(raw?.attached),
    browserVersion: raw?.browserVersion ? String(raw.browserVersion) : null,
    createdAt: raw?.createdAt ? String(raw.createdAt) : new Date(0).toISOString(),
    attachedAt: raw?.attachedAt ? String(raw.attachedAt) : null,
  }
}

function buildDefaultMainInstance() {
  const envPort = tryValidPort(process.env.ECOM_BROWSER_PORT)
  const envProfile = process.env.ECOM_BROWSER_PROFILE
    ? path.resolve(process.env.ECOM_BROWSER_PROFILE)
    : getDefaultBrowserProfileDir()
  return {
    id: DEFAULT_INSTANCE_ID,
    name: DEFAULT_INSTANCE_NAME,
    mode: 'managed',
    port: envPort ?? DEFAULT_PORT,
    profileDir: envProfile,
    attached: false,
    browserVersion: null,
    createdAt: new Date(0).toISOString(),
    attachedAt: null,
  }
}

export function readBrowserStore({ configFile = null } = {}) {
  const raw = readRawJson(configFile)
  if (!raw) {
    return {
      schemaVersion: SCHEMA_VERSION,
      defaultInstanceId: DEFAULT_INSTANCE_ID,
      instances: [buildDefaultMainInstance()],
      sessionBindings: {},
    }
  }

  let instances = []
  let defaultInstanceId = DEFAULT_INSTANCE_ID
  let sessionBindings = {}

  if (raw.schemaVersion === SCHEMA_VERSION || Array.isArray(raw.instances)) {
    const seenIds = new Set()
    const list = Array.isArray(raw.instances) ? raw.instances : []
    for (const item of list) {
      if (!item || typeof item !== 'object') continue
      const norm = normalizeInstanceRecord(item)
      if (seenIds.has(norm.id)) continue
      seenIds.add(norm.id)
      instances.push(norm)
    }
    if (!seenIds.has(DEFAULT_INSTANCE_ID)) {
      instances.unshift(buildDefaultMainInstance())
    }
    const candidateDefault = raw.defaultInstanceId ? sanitizeInstanceId(raw.defaultInstanceId) : DEFAULT_INSTANCE_ID
    defaultInstanceId = instances.some((i) => i.id === candidateDefault)
      ? candidateDefault
      : DEFAULT_INSTANCE_ID

    if (raw.sessionBindings && typeof raw.sessionBindings === 'object' && !Array.isArray(raw.sessionBindings)) {
      const validIds = new Set(instances.map((i) => i.id))
      for (const [sid, iid] of Object.entries(raw.sessionBindings)) {
        const cleanSid = String(sid || '').trim()
        const cleanIid = sanitizeInstanceId(iid)
        if (cleanSid && validIds.has(cleanIid)) {
          sessionBindings[cleanSid] = cleanIid
        }
      }
    }
  } else {
    // Lossless migration from legacy v1 single-browser config.json
    const migratedMain = normalizeInstanceRecord(
      {
        id: DEFAULT_INSTANCE_ID,
        name: raw.label || (raw.mode === 'external' ? `Attached Browser (Port ${tryValidPort(raw.port) ?? DEFAULT_PORT})` : DEFAULT_INSTANCE_NAME),
        mode: raw.mode,
        port: raw.port,
        profileDir: raw.profileDir,
        attached: raw.attached,
        browserVersion: raw.browserVersion,
        attachedAt: raw.attachedAt,
        createdAt: raw.attachedAt || new Date(0).toISOString(),
      },
      DEFAULT_INSTANCE_ID,
    )
    instances = [migratedMain]
    defaultInstanceId = DEFAULT_INSTANCE_ID
    sessionBindings = {}
  }

  // Apply env overrides strictly to the main instance without mutating saved non-main instances.
  const envPort = tryValidPort(process.env.ECOM_BROWSER_PORT)
  const envProfile = process.env.ECOM_BROWSER_PROFILE
    ? path.resolve(process.env.ECOM_BROWSER_PROFILE)
    : null
  if (envPort !== null || envProfile) {
    instances = instances.map((inst) => {
      if (inst.id !== DEFAULT_INSTANCE_ID) return inst
      return {
        ...inst,
        port: envPort ?? inst.port,
        profileDir: envProfile && inst.mode === 'managed' ? envProfile : inst.profileDir,
      }
    })
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    defaultInstanceId,
    instances,
    sessionBindings,
  }
}

function saveBrowserStore(store, { configFile = null } = {}) {
  const cleanInstances = (Array.isArray(store.instances) ? store.instances : []).map((i) =>
    normalizeInstanceRecord(i, i?.id || DEFAULT_INSTANCE_ID),
  )
  if (!cleanInstances.some((i) => i.id === DEFAULT_INSTANCE_ID)) {
    cleanInstances.unshift(buildDefaultMainInstance())
  }
  const validIds = new Set(cleanInstances.map((i) => i.id))
  const defaultInstanceId = validIds.has(store.defaultInstanceId)
    ? store.defaultInstanceId
    : DEFAULT_INSTANCE_ID
  const sessionBindings = {}
  if (store.sessionBindings && typeof store.sessionBindings === 'object') {
    for (const [sid, iid] of Object.entries(store.sessionBindings)) {
      const cleanSid = String(sid || '').trim()
      if (cleanSid && validIds.has(iid)) {
        sessionBindings[cleanSid] = iid
      }
    }
  }
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    defaultInstanceId,
    instances: cleanInstances,
    sessionBindings,
  }
  writeRawJson(payload, configFile)
  return payload
}

export function pickNextFreePort(instances = [], preferred = DEFAULT_PORT) {
  const used = new Set(
    (Array.isArray(instances) ? instances : [])
      .map((i) => Number(i?.port))
      .filter((n) => Number.isInteger(n)),
  )
  let candidate = Math.max(1024, Number(preferred) || DEFAULT_PORT)
  while (candidate <= 65535) {
    if (!RESERVED_PORTS.has(candidate) && !used.has(candidate)) {
      return candidate
    }
    candidate += 1
  }
  throw new Error('No free CDP port available between 9355 and 65535.')
}

function findInstanceInStore(store, selector) {
  const raw = String(selector ?? '').trim()
  if (!raw) return null
  const lower = raw.toLowerCase()
  const sanitized = sanitizeInstanceId(raw)
  const asNum = Number(raw)
  const isPort = Number.isInteger(asNum) && asNum >= 1024 && asNum <= 65535

  return (
    store.instances.find((i) => i.id === lower || i.id === sanitized) ||
    store.instances.find((i) => i.name.toLowerCase() === lower) ||
    store.instances.find((i) => getMcpServerNameForInstance(i.id).toLowerCase() === lower) ||
    (isPort ? store.instances.find((i) => i.port === asNum) : null) ||
    null
  )
}

function decorateInstance(inst, store, bindingSource = 'default') {
  const mcpServerName = getMcpServerNameForInstance(inst.id)
  return {
    id: inst.id,
    name: inst.name,
    label: inst.name,
    mode: inst.mode,
    port: inst.port,
    cdpUrl: `http://127.0.0.1:${inst.port}`,
    profileDir: inst.profileDir,
    attached: Boolean(inst.attached),
    browserVersion: inst.browserVersion || null,
    createdAt: inst.createdAt || null,
    attachedAt: inst.attachedAt || null,
    mcpServerName,
    isDefault: inst.id === store.defaultInstanceId,
    bindingSource,
  }
}

export function resolveBrowserInstance({ instance = null, sessionId = null, configFile = null } = {}) {
  const store = readBrowserStore({ configFile })
  const explicit = instance !== null && instance !== undefined && String(instance).trim() !== ''
  if (explicit) {
    const matched = findInstanceInStore(store, instance)
    if (!matched) {
      const available = store.instances.map((i) => `${i.id} (${i.port})`).join(', ')
      throw new Error(`Browser instance "${instance}" not found. Available instances: ${available}`)
    }
    return decorateInstance(matched, store, 'explicit')
  }

  const cleanSid = String(sessionId ?? '').trim()
  if (cleanSid && store.sessionBindings[cleanSid]) {
    const bound = store.instances.find((i) => i.id === store.sessionBindings[cleanSid])
    if (bound) {
      return decorateInstance(bound, store, 'session')
    }
  }

  const fallback =
    store.instances.find((i) => i.id === store.defaultInstanceId) ||
    store.instances.find((i) => i.id === DEFAULT_INSTANCE_ID) ||
    store.instances[0]
  return decorateInstance(fallback, store, 'default')
}

function updateInstanceRecord(instanceId, patch = {}, { configFile = null } = {}) {
  const store = readBrowserStore({ configFile })
  const idx = store.instances.findIndex((i) => i.id === sanitizeInstanceId(instanceId))
  if (idx < 0) {
    throw new Error(`Browser instance "${instanceId}" not found.`)
  }
  const current = store.instances[idx]
  const nextMode =
    patch.mode !== undefined
      ? String(patch.mode).trim().toLowerCase() === 'external'
        ? 'external'
        : 'managed'
      : current.mode
  const nextPort =
    patch.port !== undefined && patch.port !== null && patch.port !== ''
      ? validateBrowserPort(patch.port)
      : current.port
  const dupPort = store.instances.find((i, iIdx) => iIdx !== idx && i.port === nextPort)
  if (dupPort) {
    throw new Error(`Port ${nextPort} is already used by instance "${dupPort.name}" (${dupPort.id}).`)
  }
  const nextProfileDir =
    patch.profileDir !== undefined
      ? String(patch.profileDir)
      : nextMode === 'managed'
        ? current.profileDir || getInstanceProfileDir(current.id)
        : ''
  const nextName =
    patch.name !== undefined || patch.label !== undefined
      ? String(patch.name !== undefined ? patch.name : patch.label).trim().slice(0, 60) || current.name
      : current.name

  store.instances[idx] = {
    ...current,
    name: nextName,
    mode: nextMode,
    port: nextPort,
    profileDir: nextProfileDir,
    attached: patch.attached !== undefined ? Boolean(patch.attached) : current.attached,
    browserVersion:
      patch.browserVersion !== undefined ? patch.browserVersion || null : current.browserVersion,
    attachedAt: patch.attachedAt !== undefined ? patch.attachedAt || null : current.attachedAt,
  }
  saveBrowserStore(store, { configFile })
  return resolveBrowserInstance({ instance: store.instances[idx].id, configFile })
}

export function getAttachedBrowserConfig({ instance = null, sessionId = null, configFile = null } = {}) {
  return resolveBrowserInstance({ instance, sessionId, configFile })
}

export function saveAttachedBrowserConfig(patch = {}, { instance = null, configFile = null } = {}) {
  const targetId = instance ? sanitizeInstanceId(instance) : DEFAULT_INSTANCE_ID
  const store = readBrowserStore({ configFile })
  if (!store.instances.some((i) => i.id === targetId)) {
    throw new Error(`Browser instance "${targetId}" not found.`)
  }
  return updateInstanceRecord(targetId, patch, { configFile })
}

export function resetAttachedBrowserConfig({ configFile = null } = {}) {
  const store = readBrowserStore({ configFile })
  const idx = store.instances.findIndex((i) => i.id === DEFAULT_INSTANCE_ID)
  const freshMain = {
    id: DEFAULT_INSTANCE_ID,
    name: DEFAULT_INSTANCE_NAME,
    mode: 'managed',
    port: pickNextFreePort(
      store.instances.filter((i) => i.id !== DEFAULT_INSTANCE_ID),
      DEFAULT_PORT,
    ),
    profileDir: getDefaultBrowserProfileDir(),
    attached: false,
    browserVersion: null,
    createdAt: new Date(0).toISOString(),
    attachedAt: null,
  }
  if (idx >= 0) store.instances[idx] = freshMain
  else store.instances.unshift(freshMain)
  store.defaultInstanceId = DEFAULT_INSTANCE_ID
  saveBrowserStore(store, { configFile })
  return resolveBrowserInstance({ instance: DEFAULT_INSTANCE_ID, configFile })
}

export function getBrowserPort(opts = {}) {
  return resolveBrowserInstance(opts).port
}

export function getBrowserProfileDir(opts = {}) {
  const cfg = resolveBrowserInstance(opts)
  return cfg.profileDir || getInstanceProfileDir(cfg.id)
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

export async function getBrowserStatus({ instance = null, sessionId = null, configFile = null } = {}) {
  const cfg = resolveBrowserInstance({ instance, sessionId, configFile })
  const browserBin = findChromeBinary()
  const version = await fetchJson(`${cfg.cdpUrl}/json/version`, 2000)

  if (!version) {
    return {
      running: false,
      id: cfg.id,
      name: cfg.name,
      attached: cfg.attached,
      mode: cfg.mode,
      port: cfg.port,
      cdpUrl: cfg.cdpUrl,
      profileDir: cfg.profileDir,
      label: cfg.name,
      attachedAt: cfg.attachedAt,
      createdAt: cfg.createdAt,
      mcpServerName: cfg.mcpServerName,
      isDefault: cfg.isDefault,
      bindingSource: cfg.bindingSource,
      browserBin,
      browserVersion: cfg.browserVersion || null,
      tabs: [],
      tabCount: 0,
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
    id: cfg.id,
    name: cfg.name,
    attached: cfg.attached,
    mode: cfg.mode,
    port: cfg.port,
    cdpUrl: cfg.cdpUrl,
    profileDir: cfg.profileDir,
    label: cfg.name,
    attachedAt: cfg.attachedAt,
    createdAt: cfg.createdAt,
    mcpServerName: cfg.mcpServerName,
    isDefault: cfg.isDefault,
    bindingSource: cfg.bindingSource,
    browserBin,
    browserVersion: version.Browser || cfg.browserVersion || null,
    tabs,
    tabCount: tabs.length,
  }
}

export async function listBrowserInstances({ configFile = null } = {}) {
  const store = readBrowserStore({ configFile })
  const statuses = await Promise.all(
    store.instances.map(async (inst) => {
      const status = await getBrowserStatus({ instance: inst.id, configFile })
      const boundSessionIds = Object.entries(store.sessionBindings)
        .filter(([, iid]) => iid === inst.id)
        .map(([sid]) => sid)
      return {
        ...status,
        boundSessionIds,
        boundCount: boundSessionIds.length,
        isDefault: inst.id === store.defaultInstanceId,
        mcpServerName: getMcpServerNameForInstance(inst.id),
      }
    }),
  )
  return {
    defaultInstanceId: store.defaultInstanceId,
    instances: statuses,
    sessionBindings: { ...store.sessionBindings },
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function ensureBrowser({
  instance = null,
  sessionId = null,
  urls = [],
  waitMs = 10000,
  configFile = null,
} = {}) {
  const safeUrls = (Array.isArray(urls) ? urls : []).map((u) => validateSafeUrl(u))
  const cfg = resolveBrowserInstance({ instance, sessionId, configFile })
  const current = await getBrowserStatus({ instance: cfg.id, configFile })

  if (current.running) {
    for (const url of safeUrls) {
      await openOrActivateTabViaCdp(current.port, url, current.tabs)
    }
    if (!cfg.attached) {
      updateInstanceRecord(
        cfg.id,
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
      ...(await getBrowserStatus({ instance: cfg.id, configFile })),
      launched: false,
      hint: `agent-browser --cdp ${current.port} snapshot`,
    }
  }

  if (cfg.mode === 'external') {
    throw new Error(
      `Browser instance "${cfg.name}" (port ${cfg.port}) is not running. Reopen it with --remote-debugging-port=${cfg.port}, or switch back to a managed persistent profile in Settings -> Browsers.`,
    )
  }

  if (!current.browserBin) {
    throw new Error(
      'No Chrome, Brave, or Edge executable found. Install Google Chrome or set ECOM_BROWSER_BIN.',
    )
  }

  const doLaunch = async () => {
    const profileDir = cfg.profileDir || getInstanceProfileDir(cfg.id)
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
      const polled = await getBrowserStatus({ instance: cfg.id, configFile })
      if (polled.running) {
        updateInstanceRecord(
          cfg.id,
          {
            attached: true,
            mode: 'managed',
            port: polled.port,
            profileDir,
            browserVersion: polled.browserVersion,
            attachedAt: new Date().toISOString(),
          },
          { configFile },
        )
        return {
          ...(await getBrowserStatus({ instance: cfg.id, configFile })),
          launched: true,
          hint: `agent-browser --cdp ${polled.port} snapshot`,
        }
      }
    }

    const finalStatus = await getBrowserStatus({ instance: cfg.id, configFile })
    return {
      ...finalStatus,
      launched: true,
      hint: `agent-browser --cdp ${cfg.port} snapshot`,
      warning: `Browser window "${cfg.name}" opened, but CDP port ${cfg.port} did not respond. Close any Chrome window already using ${profileDir} and retry in Settings -> Browsers.`,
    }
  }

  const existingFlight = launchInFlightById.get(cfg.id)
  if (existingFlight) {
    await existingFlight
    const refreshed = await getBrowserStatus({ instance: cfg.id, configFile })
    if (refreshed.running) {
      for (const url of safeUrls) {
        await openOrActivateTabViaCdp(refreshed.port, url, refreshed.tabs)
      }
    }
    return {
      ...(await getBrowserStatus({ instance: cfg.id, configFile })),
      launched: false,
      hint: `agent-browser --cdp ${refreshed.port} snapshot`,
    }
  }

  const flight = doLaunch()
  launchInFlightById.set(cfg.id, flight)
  try {
    return await flight
  } finally {
    if (launchInFlightById.get(cfg.id) === flight) {
      launchInFlightById.delete(cfg.id)
    }
  }
}

export async function createBrowserInstance({
  name = '',
  id = '',
  mode = 'managed',
  port = null,
  launch = false,
  urls = [],
  waitMs = 10000,
  configFile = null,
} = {}) {
  const store = readBrowserStore({ configFile })
  const cleanMode = String(mode || 'managed').trim().toLowerCase() === 'external' ? 'external' : 'managed'
  const rawName = String(name || '').trim()
  const baseId = sanitizeInstanceId(id || rawName || `browser-${store.instances.length + 1}`)
  const existingIds = new Set(store.instances.map((i) => i.id))

  let uniqueId = baseId === DEFAULT_INSTANCE_ID ? 'browser-2' : baseId
  let suffix = 2
  while (existingIds.has(uniqueId)) {
    const tail = `-${suffix}`
    uniqueId = `${baseId.slice(0, Math.max(1, 32 - tail.length))}${tail}`
    suffix += 1
  }

  let targetPort
  if (port !== null && port !== undefined && String(port).trim() !== '') {
    targetPort = validateBrowserPort(port)
    const dup = store.instances.find((i) => i.port === targetPort)
    if (dup) {
      throw new Error(`Port ${targetPort} is already used by instance "${dup.name}" (${dup.id}).`)
    }
  } else if (cleanMode === 'external') {
    throw new Error('A CDP port is required when attaching an external browser instance.')
  } else {
    targetPort = pickNextFreePort(store.instances, DEFAULT_PORT)
  }

  let detectedVersion = null
  if (cleanMode === 'external') {
    const version = await fetchJson(`http://127.0.0.1:${targetPort}/json/version`, 2500)
    if (!version) {
      throw new Error(
        `No debuggable browser responded on port ${targetPort}. Start Chrome or Edge with --remote-debugging-port=${targetPort} first.`,
      )
    }
    detectedVersion = version.Browser || null
  }

  const displayName =
    rawName.slice(0, 60) ||
    (cleanMode === 'external'
      ? `Attached Browser (${targetPort})`
      : `Browser ${store.instances.length + 1}`)

  const record = {
    id: uniqueId,
    name: displayName,
    mode: cleanMode,
    port: targetPort,
    profileDir: cleanMode === 'managed' ? getInstanceProfileDir(uniqueId) : '',
    attached: cleanMode === 'external',
    browserVersion: detectedVersion,
    createdAt: new Date().toISOString(),
    attachedAt: cleanMode === 'external' ? new Date().toISOString() : null,
  }

  store.instances.push(record)
  saveBrowserStore(store, { configFile })

  if (launch || (cleanMode === 'external' && Array.isArray(urls) && urls.length > 0)) {
    return await ensureBrowser({ instance: uniqueId, urls, waitMs, configFile })
  }
  return await getBrowserStatus({ instance: uniqueId, configFile })
}

export function renameBrowserInstance({ instanceId, name, configFile = null } = {}) {
  const cleanName = String(name ?? '').trim().slice(0, 60)
  if (!cleanName) throw new Error('Instance name cannot be empty.')
  const resolved = resolveBrowserInstance({ instance: instanceId, configFile })
  return updateInstanceRecord(resolved.id, { name: cleanName }, { configFile })
}

export function setDefaultBrowserInstance({ instanceId, configFile = null } = {}) {
  const resolved = resolveBrowserInstance({ instance: instanceId, configFile })
  const store = readBrowserStore({ configFile })
  store.defaultInstanceId = resolved.id
  saveBrowserStore(store, { configFile })
  return resolveBrowserInstance({ instance: resolved.id, configFile })
}

export async function stopBrowserInstance({ instanceId, waitMs = 3000, configFile = null } = {}) {
  const resolved = resolveBrowserInstance({ instance: instanceId, configFile })
  const before = await getBrowserStatus({ instance: resolved.id, configFile })
  if (!before.running) {
    return { ok: true, stopped: true, closedTabs: 0, instance: before }
  }

  const rawTargets = (await fetchJson(`${resolved.cdpUrl}/json/list`, 2000)) || []
  let closedTabs = 0
  if (Array.isArray(rawTargets)) {
    for (const target of rawTargets) {
      if (!target || !target.id) continue
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 1500)
      try {
        const res = await fetch(
          `${resolved.cdpUrl}/json/close/${encodeURIComponent(String(target.id))}`,
          { method: 'GET', signal: controller.signal },
        )
        if (res.ok) closedTabs += 1
      } catch {
        // ignore individual close race
      } finally {
        clearTimeout(timer)
      }
    }
  }

  const deadline = Date.now() + Math.max(500, Number(waitMs) || 3000)
  let after = await getBrowserStatus({ instance: resolved.id, configFile })
  while (after.running && Date.now() < deadline) {
    await sleep(250)
    after = await getBrowserStatus({ instance: resolved.id, configFile })
  }
  return {
    ok: true,
    stopped: !after.running,
    closedTabs,
    instance: after,
  }
}

function isStrictlyInsideDir(rootDir, targetPath) {
  const root = path.resolve(rootDir)
  const target = path.resolve(targetPath)
  const rootNorm = process.platform === 'win32' ? root.toLowerCase() : root
  const targetNorm = process.platform === 'win32' ? target.toLowerCase() : target
  const prefix = rootNorm.endsWith(path.sep) ? rootNorm : rootNorm + path.sep
  return targetNorm !== rootNorm && targetNorm.startsWith(prefix)
}

export async function deleteBrowserInstance({
  instanceId,
  removeProfile = false,
  configFile = null,
} = {}) {
  const resolved = resolveBrowserInstance({ instance: instanceId, configFile })
  if (resolved.id === DEFAULT_INSTANCE_ID) {
    throw new Error('Cannot delete the default Main Browser instance.')
  }

  try {
    const st = await getBrowserStatus({ instance: resolved.id, configFile })
    if (st.running) {
      await stopBrowserInstance({ instanceId: resolved.id, configFile })
    }
  } catch {
    // ignore stop errors during removal
  }

  const store = readBrowserStore({ configFile })
  store.instances = store.instances.filter((i) => i.id !== resolved.id)
  if (store.defaultInstanceId === resolved.id) {
    store.defaultInstanceId = DEFAULT_INSTANCE_ID
  }
  for (const [sid, iid] of Object.entries(store.sessionBindings)) {
    if (iid === resolved.id) {
      delete store.sessionBindings[sid]
    }
  }
  saveBrowserStore(store, { configFile })

  let removedProfile = false
  if (removeProfile && resolved.profileDir) {
    const instancesRoot = getBrowserInstancesRootDir()
    if (isStrictlyInsideDir(instancesRoot, resolved.profileDir) && fs.existsSync(resolved.profileDir)) {
      fs.rmSync(resolved.profileDir, { recursive: true, force: true })
      removedProfile = true
    }
  }

  return {
    deletedId: resolved.id,
    removedProfile,
    store: await listBrowserInstances({ configFile }),
  }
}

export function bindSessionToBrowser({ sessionId, instanceId, configFile = null } = {}) {
  const cleanSid = String(sessionId ?? '').trim()
  if (!cleanSid) throw new Error('sessionId is required to bind a chat to a browser instance.')
  const resolved = resolveBrowserInstance({ instance: instanceId, configFile })
  const store = readBrowserStore({ configFile })
  store.sessionBindings[cleanSid] = resolved.id
  saveBrowserStore(store, { configFile })
  return {
    sessionId: cleanSid,
    explicitInstanceId: resolved.id,
    isExplicit: true,
    resolved: resolveBrowserInstance({ sessionId: cleanSid, configFile }),
  }
}

export function unbindSessionBrowser({ sessionId, configFile = null } = {}) {
  const cleanSid = String(sessionId ?? '').trim()
  if (!cleanSid) throw new Error('sessionId is required to unbind a chat browser.')
  const store = readBrowserStore({ configFile })
  delete store.sessionBindings[cleanSid]
  saveBrowserStore(store, { configFile })
  return {
    sessionId: cleanSid,
    explicitInstanceId: null,
    isExplicit: false,
    resolved: resolveBrowserInstance({ sessionId: cleanSid, configFile }),
  }
}

export function getSessionBrowserBinding({ sessionId, configFile = null } = {}) {
  const cleanSid = String(sessionId ?? '').trim()
  const store = readBrowserStore({ configFile })
  const explicitId = cleanSid ? store.sessionBindings[cleanSid] || null : null
  return {
    sessionId: cleanSid || null,
    explicitInstanceId: explicitId,
    isExplicit: Boolean(explicitId),
    resolved: resolveBrowserInstance({ sessionId: cleanSid || null, configFile }),
  }
}

export async function claimFreeBrowserInstance({
  sessionId,
  preferRunning = true,
  configFile = null,
} = {}) {
  const cleanSid = String(sessionId ?? '').trim()
  if (!cleanSid) throw new Error('sessionId is required to claim a browser instance.')
  const existing = getSessionBrowserBinding({ sessionId: cleanSid, configFile })
  if (existing.isExplicit) {
    return {
      ...existing,
      alreadyBound: true,
      alreadyShared: false,
    }
  }

  const list = await listBrowserInstances({ configFile })
  const freeInstances = list.instances.filter((i) => i.boundCount === 0)
  let chosen = null
  let alreadyShared = false

  if (freeInstances.length > 0) {
    if (preferRunning) {
      chosen = freeInstances.find((i) => i.running) || freeInstances[0]
    } else {
      chosen = freeInstances[0]
    }
  } else {
    chosen =
      list.instances.find((i) => i.id === list.defaultInstanceId) ||
      list.instances[0]
    alreadyShared = true
  }

  const bound = bindSessionToBrowser({
    sessionId: cleanSid,
    instanceId: chosen.id,
    configFile,
  })
  return {
    ...bound,
    alreadyBound: false,
    alreadyShared,
  }
}

export async function attachMainBrowser({
  instance = null,
  mode = 'managed',
  port = null,
  urls = [],
  waitMs = 10000,
  configFile = null,
} = {}) {
  const safeUrls = (Array.isArray(urls) ? urls : []).map((u) => validateSafeUrl(u))
  const currentCfg = resolveBrowserInstance({ instance, configFile })
  const targetPort =
    port !== null && port !== undefined && port !== ''
      ? validateBrowserPort(port)
      : currentCfg.port
  const cleanMode = String(mode || 'managed').trim().toLowerCase() === 'external' ? 'external' : 'managed'

  if (cleanMode === 'external') {
    const version = await fetchJson(`http://127.0.0.1:${targetPort}/json/version`, 2500)
    if (!version) {
      throw new Error(
        `No debuggable browser responded on port ${targetPort}. Launch Chrome/Edge with --remote-debugging-port=${targetPort} first, or launch a managed persistent browser in Settings -> Browsers.`,
      )
    }
    updateInstanceRecord(
      currentCfg.id,
      {
        attached: true,
        mode: 'external',
        port: targetPort,
        profileDir: '',
        browserVersion: version.Browser || null,
        name:
          currentCfg.id === DEFAULT_INSTANCE_ID
            ? `Attached Browser (Port ${targetPort})`
            : currentCfg.name,
        attachedAt: new Date().toISOString(),
      },
      { configFile },
    )
    const status = await getBrowserStatus({ instance: currentCfg.id, configFile })
    for (const url of safeUrls) {
      await openOrActivateTabViaCdp(targetPort, url, status.tabs)
    }
    return {
      ...(await getBrowserStatus({ instance: currentCfg.id, configFile })),
      launched: false,
      hint: `agent-browser --cdp ${targetPort} snapshot`,
    }
  }

  updateInstanceRecord(
    currentCfg.id,
    {
      attached: true,
      mode: 'managed',
      port: targetPort,
      profileDir: getInstanceProfileDir(currentCfg.id),
      name: currentCfg.id === DEFAULT_INSTANCE_ID ? DEFAULT_INSTANCE_NAME : currentCfg.name,
      attachedAt: new Date().toISOString(),
    },
    { configFile },
  )
  return await ensureBrowser({ instance: currentCfg.id, urls: safeUrls, waitMs, configFile })
}
