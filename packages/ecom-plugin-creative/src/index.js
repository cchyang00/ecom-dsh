import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  COOLDOWN_POLICY,
  CREATIVE_ENGINES,
  checkCooldown,
  cleanupTempUploads,
  getDownloadsDir,
  getTempUploadDir,
  ingestDownloads,
  listStagedTempUploads,
  logCooldownEvent,
  scanDownloads,
  stageUploadToTemp,
  summarizeCooldowns,
} from './store.js'

export const name = 'ecom-creative'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILL_PATH = path.join(PLUGIN_ROOT, 'skills', 'google-flow-creative', 'SKILL.md')
const DEFAULT_BROWSER_PORT = 9355
const RESERVED_PORTS = new Set([9344])

const SURFACE_URLS = {
  flow: 'https://labs.google/fx/tools/flow',
  vids: 'https://docs.google.com/videos',
  music: 'https://www.flowmusic.app',
  gemini: 'https://gemini.google.com',
}

function getBrowserPort() {
  const raw = Number(process.env.ECOM_BROWSER_PORT)
  if (Number.isInteger(raw) && raw >= 1024 && raw <= 65535 && !RESERVED_PORTS.has(raw)) {
    return raw
  }
  return DEFAULT_BROWSER_PORT
}

function getBrowserProfileDir() {
  if (process.env.ECOM_BROWSER_PROFILE) return path.resolve(process.env.ECOM_BROWSER_PROFILE)
  if (process.platform === 'win32') {
    const lad = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(lad, 'ecom-dsh', 'agent-browser-profile')
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'ecom-dsh', 'agent-browser-profile')
  }
  const xdg = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
  return path.join(xdg, 'ecom-dsh', 'agent-browser-profile')
}

function findChromeBinary() {
  const override = process.env.ECOM_BROWSER_BIN
  if (override && fs.existsSync(override)) return override
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Google', 'Chrome', 'Application', 'chrome.exe'),
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin
  }
  return null
}

function buildSurfaceUrl(surfaceRaw, accountIndexRaw) {
  const key = String(surfaceRaw || 'flow').trim().toLowerCase()
  const surface = SURFACE_URLS[key] ? key : 'flow'
  const n = Number.isInteger(Number(accountIndexRaw)) ? Math.max(0, Math.min(9, Math.trunc(Number(accountIndexRaw)))) : 0
  if (surface === 'vids') return n > 0 ? `https://docs.google.com/videos/u/${n}/` : SURFACE_URLS.vids
  if (surface === 'gemini') return n > 0 ? `https://gemini.google.com/u/${n}/` : SURFACE_URLS.gemini
  if (surface === 'music') return n > 0 ? `https://www.flowmusic.app/?authuser=${n}` : SURFACE_URLS.music
  return n > 0 ? `https://labs.google/fx/tools/flow?authuser=${n}` : SURFACE_URLS.flow
}

async function fetchJson(url, timeoutMs = 2000, method = 'GET') {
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

async function inspectBrowserTabs(port) {
  const cdpUrl = `http://127.0.0.1:${port}`
  const version = await fetchJson(`${cdpUrl}/json/version`, 2000)
  if (!version) return { running: false, cdpUrl, tabs: [] }
  const raw = (await fetchJson(`${cdpUrl}/json/list`, 2000)) || []
  const tabs = Array.isArray(raw)
    ? raw
        .filter((t) => t && t.type === 'page')
        .map((t) => ({ id: String(t.id || ''), title: String(t.title || ''), url: String(t.url || '') }))
    : []
  return { running: true, cdpUrl, tabs }
}

async function openSurfaceInPersistentBrowser({ surface = 'flow', accountIndex = 0 } = {}) {
  const port = getBrowserPort()
  const url = buildSurfaceUrl(surface, accountIndex)
  const key = String(surface || 'flow').trim().toLowerCase()
  const resolvedSurface = SURFACE_URLS[key] ? key : 'flow'
  const current = await inspectBrowserTabs(port)

  if (current.running) {
    const targetHost = new URL(SURFACE_URLS[resolvedSurface]).hostname
    const existing = current.tabs.find((t) => t.url.includes(targetHost))
    if (existing) {
      await fetchJson(`${current.cdpUrl}/json/activate/${encodeURIComponent(existing.id)}`, 2000).catch(() => null)
      return {
        ok: true,
        launched: false,
        focused: true,
        surface: resolvedSurface,
        url: existing.url,
        port,
        cdpUrl: current.cdpUrl,
        hint: `agent-browser --cdp ${port} snapshot`,
      }
    }
    const endpoint = `${current.cdpUrl}/json/new?${encodeURIComponent(url)}`
    await fetchJson(endpoint, 3000, 'PUT').then((r) => r || fetchJson(endpoint, 3000, 'GET'))
    return {
      ok: true,
      launched: false,
      focused: true,
      surface: resolvedSurface,
      url,
      port,
      cdpUrl: current.cdpUrl,
      hint: `agent-browser --cdp ${port} snapshot`,
    }
  }

  const bin = findChromeBinary()
  if (!bin) {
    throw new Error('No Chrome executable found. Install Google Chrome or set ECOM_BROWSER_BIN.')
  }
  const profileDir = getBrowserProfileDir()
  fs.mkdirSync(profileDir, { recursive: true })
  const child = spawn(
    bin,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      url,
    ],
    { detached: true, stdio: 'ignore', windowsHide: false },
  )
  child.unref()

  const deadline = Date.now() + 9000
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 350))
    const polled = await inspectBrowserTabs(port)
    if (polled.running) {
      return {
        ok: true,
        launched: true,
        focused: true,
        surface: resolvedSurface,
        url,
        port,
        cdpUrl: polled.cdpUrl,
        hint: `agent-browser --cdp ${port} snapshot`,
      }
    }
  }

  return {
    ok: true,
    launched: true,
    focused: false,
    surface: resolvedSurface,
    url,
    port,
    cdpUrl: `http://127.0.0.1:${port}`,
    hint: `agent-browser --cdp ${port} snapshot`,
  }
}

export async function getCreativeStatus({ stateFile = null, tempDir = null, downloadsDir = null } = {}) {
  const port = getBrowserPort()
  const browser = await inspectBrowserTabs(port)
  const flowOpen = browser.tabs.some((t) => /labs\.google\/.*tools\/flow|flow\.google\.com/i.test(t.url))
  const vidsOpen = browser.tabs.some((t) => /docs\.google\.com\/videos/i.test(t.url))
  const musicOpen = browser.tabs.some((t) => /flowmusic\.app/i.test(t.url))
  const signInOpen = browser.tabs.some((t) => /accounts\.google\.com/i.test(t.url))
  const dl = scanDownloads({ downloadsDir, sinceMs: Date.now() - 30 * 60_000, kind: 'any', limit: 15 })
  const temp = listStagedTempUploads({ tempDir })
  const cooldowns = summarizeCooldowns({ stateFile })

  return {
    ok: true,
    checkpointIso: new Date().toISOString(),
    engines: CREATIVE_ENGINES,
    browser: {
      running: browser.running,
      port,
      cdpUrl: browser.cdpUrl,
      flowOpen,
      vidsOpen,
      musicOpen,
      signInOpen,
      tabCount: browser.tabs.length,
    },
    downloads: {
      dir: getDownloadsDir(downloadsDir),
      recentCount: dl.files.length,
      inProgressCount: dl.inProgress.length,
    },
    tempUploads: {
      dir: getTempUploadDir(tempDir),
      stagedCount: temp.count,
    },
    cooldownPolicy: COOLDOWN_POLICY,
    cooldowns,
  }
}

function readCreativeSkill() {
  if (!fs.existsSync(SKILL_PATH)) {
    throw new Error('google-flow-creative SKILL.md not found.')
  }
  return {
    name: 'google-flow-creative',
    description:
      'Drive Google Flow and Google Vids via Persistent Browser (CDP 9355) with temp upload staging, Downloads ingest, and cooldown pacing.',
    content: fs.readFileSync(SKILL_PATH, 'utf8'),
  }
}

export async function handleCreativeRpc(endpoint, payload, opts = {}) {
  try {
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'status') {
      return { ok: true, value: await getCreativeStatus(opts) }
    }
    if (endpoint === 'open') {
      return {
        ok: true,
        value: await openSurfaceInPersistentBrowser({
          surface: body.surface || 'flow',
          accountIndex: body.accountIndex || 0,
        }),
      }
    }
    if (endpoint === 'cooldown') {
      const action = String(body.action || 'check').toLowerCase()
      if (action === 'log') {
        return {
          ok: true,
          value: logCooldownEvent({
            accountSlot: body.accountSlot || 'u0',
            event: body.event,
            note: body.note || '',
            stateFile: opts.stateFile || null,
          }),
        }
      }
      return {
        ok: true,
        value: checkCooldown({
          accountSlot: body.accountSlot || 'u0',
          action: body.targetAction || 'video_draft',
          stateFile: opts.stateFile || null,
        }),
      }
    }
    if (endpoint === 'cleanupTemp') {
      return {
        ok: true,
        value: cleanupTempUploads({
          tempPath: body.tempPath || '',
          allStale: body.allStale === true,
          maxAgeMinutes: body.maxAgeMinutes ?? 30,
          tempDir: opts.tempDir || null,
        }),
      }
    }
    if (endpoint === 'skill') {
      return { ok: true, value: readCreativeSkill() }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-creative/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-creative/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerCreativeTools(tCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'creative_flow_status',
      description:
        'Check Google Flow / Google Vids Creative Engine readiness, Persistent Browser tabs (CDP 9355), recent Downloads, staged temp uploads, and cooldown pacing.',
      parameters: {},
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: [
              `Creative Engine Ready (Google Flow browser mode on CDP ${value.browser.port})`,
              `Browser: ${value.browser.running ? 'RUNNING' : 'STOPPED'} (Flow=${value.browser.flowOpen}, Vids=${value.browser.vidsOpen}, Music=${value.browser.musicOpen})`,
              `Downloads: ${value.downloads.recentCount} recent, ${value.downloads.inProgressCount} in progress`,
              `Temp uploads staged: ${value.tempUploads.stagedCount}`,
              `Checkpoint: ${value.checkpointIso}`,
            ].join('\n'),
          },
        ],
      },
      async execute() {
        return await getCreativeStatus()
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'creative_flow_open',
      description:
        'Ensure the dedicated Persistent Browser (CDP 9355) is running and open Google Flow, Google Vids, Flow Music, or Gemini without touching user Chrome windows.',
      parameters: {
        surface: {
          type: 'string',
          description: 'Which surface to open: "flow", "vids", "music", or "gemini" (default: "flow").',
        },
        accountIndex: {
          type: 'number',
          description: 'Optional Google account index (0-9) for /u/N/ or ?authuser=N routing.',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Opened ${value.surface} (${value.url}) in Persistent Browser port ${value.port}. Next: ${value.hint}`,
          },
        ],
      },
      async execute(args) {
        return await openSurfaceInPersistentBrowser({
          surface: args.surface || 'flow',
          accountIndex: args.accountIndex || 0,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'creative_stage_upload',
      description:
        'Verify media magic bytes and copy a local workspace image, video, or audio file into %TEMP%/ecom-dsh-upload/ so Persistent Browser upload tools can attach it reliably.',
      parameters: {
        sourcePath: {
          type: 'string',
          required: true,
          description: 'Path to the local image, video, or audio file (relative to workspace or absolute).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Staged ${value.kind} (${value.bytes} bytes) at: ${value.tempPath}\nUpload from that temp path, then call creative_cleanup_temp.`,
          },
        ],
      },
      async execute(args, exec) {
        return stageUploadToTemp({
          sourcePath: args.sourcePath,
          workspaceRoot: exec?.cwd || process.cwd(),
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'creative_cleanup_temp',
      description:
        'Delete a staged temp upload file (or clear stale temp files) strictly inside %TEMP%/ecom-dsh-upload/.',
      parameters: {
        tempPath: {
          type: 'string',
          description: 'Exact tempPath returned by creative_stage_upload (omit to remove stale files).',
        },
        allStale: {
          type: 'boolean',
          description: 'When true (and no tempPath is given), delete files older than maxAgeMinutes.',
        },
        maxAgeMinutes: {
          type: 'number',
          description: 'Age cutoff in minutes when allStale is true (default: 30).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Cleaned ${value.removedCount} staged temp file(s) from ${value.tempDir}.`,
          },
        ],
      },
      async execute(args) {
        return cleanupTempUploads({
          tempPath: args.tempPath || '',
          allStale: args.allStale === true,
          maxAgeMinutes: args.maxAgeMinutes ?? 30,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'creative_ingest_downloads',
      description:
        'Wait for active browser downloads to finish, verify real media magic bytes, and move or copy finished images, videos, or audio from Downloads into the workspace creatives folder.',
      parameters: {
        folder: {
          type: 'string',
          description: 'Target relative folder inside workspace (default: creatives/images, creatives/videos, or creatives/audio).',
        },
        sinceIso: {
          type: 'string',
          description: 'ISO timestamp checkpoint from creative_flow_status before clicking Download.',
        },
        sinceMinutes: {
          type: 'number',
          description: 'Fallback lookback window in minutes if sinceIso is omitted (default: 15).',
        },
        kind: {
          type: 'string',
          description: 'Filter media kind: "any", "image", "video", or "audio" (default: "any").',
        },
        prefix: {
          type: 'string',
          description: 'Optional clean filename prefix (e.g. "hero-hook").',
        },
        limit: {
          type: 'number',
          description: 'Max files to ingest (1-50, default: 10).',
        },
        move: {
          type: 'boolean',
          description: 'Move out of Downloads after copying & verifying (default: true).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: value.ingestedCount > 0
              ? `Saved ${value.ingestedCount} creative file(s) into ${value.relFolder}:\n${value.ingested.map((f) => `- ${f.relPath} (${f.kind}, ${f.bytes} bytes)`).join('\n')}`
              : value.hint || 'No finished media files found in Downloads.',
          },
        ],
      },
      async execute(args, exec) {
        return await ingestDownloads({
          workspaceRoot: exec?.cwd || process.cwd(),
          folder: args.folder || '',
          sinceIso: args.sinceIso || '',
          sinceMinutes: args.sinceMinutes ?? 15,
          kind: args.kind || 'any',
          prefix: args.prefix || '',
          limit: args.limit ?? 10,
          move: args.move !== false,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'creative_flow_cooldown',
      description:
        'Check or log Google Flow anti-ban pacing (30s video spacing, 18s upscale spacing, 6-clip batch cap, 60-min unusual activity lockout).',
      parameters: {
        action: {
          type: 'string',
          description: 'Operation: "check" or "log" (default: "check").',
        },
        targetAction: {
          type: 'string',
          description: 'When checking: "video_draft", "upscale_720p", "image", or "music".',
        },
        event: {
          type: 'string',
          description: 'When logging: "video_draft", "upscale_720p", "image", "music", "unusual_activity", "batch_reset", or "clear_lockout".',
        },
        accountSlot: {
          type: 'string',
          description: 'Account slot label such as "u0" or "u1" (default: "u0").',
        },
        note: {
          type: 'string',
          description: 'Optional note when logging an event.',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          const st = value.state || value
          return [
            {
              type: 'text',
              text: `${st.accountSlot} [${st.action}]: ${st.allowed ? 'ALLOWED' : 'WAIT ' + st.waitSeconds + 's'} (${st.batchClipsUsed}/${st.batchCap} batch clips). ${st.reason}`,
            },
          ]
        },
      },
      async execute(args) {
        if (String(args.action || 'check').toLowerCase() === 'log') {
          return logCooldownEvent({
            accountSlot: args.accountSlot || 'u0',
            event: args.event,
            note: args.note || '',
          })
        }
        return checkCooldown({
          accountSlot: args.accountSlot || 'u0',
          action: args.targetAction || 'video_draft',
        })
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerCreativeTools(tCtx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-creative',
            order: 47,
            text: () =>
              [
                '## Creative Engine (`google-flow` Browser + Extensible API Credits)',
                '- Primary subscription creative engine: **Google Flow & Google Vids** via Persistent Browser (`CDP port ' +
                  getBrowserPort() +
                  '`). Never use user Chrome port 9344.',
                '- Upload loop: `creative_stage_upload` -> upload from returned `%TEMP%` path in browser -> `creative_cleanup_temp` right after.',
                '- Download loop: record `checkpointIso` via `creative_flow_status` -> click Download -> `creative_ingest_downloads` into `creatives/`.',
                '- Pacing: check & log video submits with `creative_flow_cooldown` (30s draft spacing, 18s upscale spacing, 6-clip batch cap). Pause calmly on logins, CAPTCHAs, or unusual-activity lockouts.',
                '- Paid API-credit creative engines can be added alongside Google Flow via Composio or custom plugins.',
              ].join('\n'),
          }),
        'ecom-creative: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-creative', (endpoint, payload) =>
        handleCreativeRpc(endpoint, payload),
      )
    })
  } else if (ctx.tools) {
    registerCreativeTools(ctx)
  }
}
