import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { AcpClient, AcpSessionPool, probeAgyAcp } from './acp.js'

export { AcpClient, AcpSessionPool, probeAgyAcp }

export const name = 'ecom-antigravity'

export const DEFAULT_AGY_MODEL = 'gemini-4-neon-high'

export const AGY_MODEL_ALIASES = Object.freeze({
  neon: 'gemini-4-neon-high',
  'neon-xhigh': 'gemini-4-neon-xhigh',
  'neon-high': 'gemini-4-neon-high',
  'neon-medium': 'gemini-4-neon-medium',
  'neon-low': 'gemini-4-neon-low',
  carbon: 'gemini-4-carbon-high',
  'carbon-high': 'gemini-4-carbon-high',
  'carbon-medium': 'gemini-4-carbon-medium',
  'carbon-low': 'gemini-4-carbon-low',
  helium: 'gemini-helium-high',
  hydrogen: 'gemini-4-hydrogen-medium',
  'hydrogen-high': 'gemini-4-hydrogen-high',
  'hydrogen-medium': 'gemini-4-hydrogen-medium',
  'hydrogen-low': 'gemini-4-hydrogen-low',
  orchestrator: 'gemini-pro-orchestrator-neon',
  'orchestrator-neon': 'gemini-pro-orchestrator-neon',
  'orchestrator-carbon': 'gemini-pro-orchestrator',
  opus: 'claude-opus-5-5-high',
  sonnet: 'claude-sonnet-5-5-high',
})

const VALID_MODES = new Set(['plan', 'accept-edits', 'auto'])
const INSTALL_HINT =
  'Install the official Antigravity CLI and run "agy login" in a terminal to connect your account safely.'

let cachedModels = null
let cachedModelsAt = 0
const MODELS_CACHE_MS = 60_000

export function resolveAgyModel(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return DEFAULT_AGY_MODEL
  const key = raw.toLowerCase()
  if (Object.prototype.hasOwnProperty.call(AGY_MODEL_ALIASES, key)) {
    return AGY_MODEL_ALIASES[key]
  }
  return raw
}

export function findAgyBinary({ env = process.env, platform = process.platform } = {}) {
  const override = String(env.AGY_BIN || '').trim()
  if (override && fs.existsSync(override)) {
    return { found: true, binary: override }
  }

  const home = os.homedir()
  const candidates =
    platform === 'win32'
      ? [
          path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'agy', 'bin', 'agy.exe'),
          path.join(home, '.local', 'bin', 'agy.exe'),
        ]
      : [
          path.join(home, '.local', 'bin', 'agy'),
          '/usr/local/bin/agy',
          '/opt/homebrew/bin/agy',
        ]

  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { found: true, binary: candidate }
      }
    } catch {
      // keep searching
    }
  }

  const pathEnv = String(env.PATH || env.Path || '')
  const sep = platform === 'win32' ? ';' : ':'
  const names = platform === 'win32' ? ['agy.exe', 'agy.cmd'] : ['agy']
  for (const dir of pathEnv.split(sep)) {
    const cleanDir = dir.trim()
    if (!cleanDir) continue
    for (const file of names) {
      const candidate = path.join(cleanDir, file)
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { found: true, binary: candidate }
        }
      } catch {
        // keep searching
      }
    }
  }

  return { found: false, binary: platform === 'win32' ? 'agy.exe' : 'agy' }
}

export function parseAgyModelsOutput(stdout) {
  const models = []
  for (const rawLine of String(stdout ?? '').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('Fetching ')) continue
    if (line.includes('\t')) {
      const [id, ...rest] = line.split('\t')
      const cleanId = id.trim()
      if (!cleanId) continue
      models.push({ id: cleanId, label: rest.join(' ').trim() || cleanId })
      continue
    }
    const m = line.match(/^(\S+)\s+(.+)$/)
    if (m) {
      models.push({ id: m[1].trim(), label: m[2].trim() })
    }
  }
  return models
}

export function parseAgyUsageOutput(stdout) {
  const rows = []
  for (const rawLine of String(stdout ?? '').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('Fetching ')) continue
    const cols = line.split('\t').map((c) => c.trim())
    if (cols.length >= 3) {
      rows.push({
        group: cols[0],
        metric: cols[1],
        remaining: cols[2],
        resetAt: cols[3] || '',
      })
    }
  }
  return rows
}

export function parseAgyJsonOutput(stdout) {
  const raw = String(stdout ?? '').trim()
  if (!raw) {
    return null
  }
  let obj = null
  const lines = raw.split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i].trim()
    if (!line.startsWith('{')) continue
    try {
      obj = JSON.parse(line)
      break
    } catch {
      // keep scanning upward
    }
  }
  if (!obj) {
    const startIdx = raw.lastIndexOf('\n{')
    const sliceStart = startIdx >= 0 ? startIdx + 1 : raw.indexOf('{')
    const sliceEnd = raw.lastIndexOf('}')
    if (sliceStart >= 0 && sliceEnd > sliceStart) {
      try {
        obj = JSON.parse(raw.slice(sliceStart, sliceEnd + 1))
      } catch {
        obj = null
      }
    }
  }
  if (!obj || typeof obj !== 'object') {
    return null
  }
  return {
    conversationId: String(obj.conversation_id || obj.conversationId || '').trim(),
    status: String(obj.status || 'SUCCESS').trim(),
    response: String(obj.response ?? '').trim(),
    durationSeconds: Number(obj.duration_seconds ?? obj.durationSeconds ?? 0) || 0,
    numTurns: Number(obj.num_turns ?? obj.numTurns ?? 1) || 1,
    usage: obj.usage && typeof obj.usage === 'object' ? obj.usage : null,
  }
}

export function execAgySimple(args, { binary, cwd, timeoutMs = 20_000, execFn } = {}) {
  const bin = binary || findAgyBinary().binary
  if (typeof execFn === 'function') {
    return String(execFn(bin, args, { cwd, timeoutMs }) ?? '')
  }
  return execFileSync(bin, args, {
    cwd,
    encoding: 'utf8',
    timeout: timeoutMs,
    windowsHide: true,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export function getAntigravityModels({ refresh = false, execFn, binary } = {}) {
  const useCache =
    !refresh && typeof execFn !== 'function' && cachedModels && Date.now() - cachedModelsAt < MODELS_CACHE_MS
  if (useCache) {
    return { ok: true, models: cachedModels, cached: true }
  }
  const located = binary ? { found: true, binary } : findAgyBinary()
  if (!located.found) {
    return { ok: false, models: [], error: `Official agy CLI not found. ${INSTALL_HINT}` }
  }
  try {
    const out = execAgySimple(['models'], { binary: located.binary, execFn, timeoutMs: 25_000 })
    const models = parseAgyModelsOutput(out)
    if (typeof execFn !== 'function') {
      cachedModels = models
      cachedModelsAt = Date.now()
    }
    return { ok: true, models, cached: false }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return { ok: false, models: [], error: `Could not list agy models: ${msg}` }
  }
}

export function getAntigravityStatus({ execFn, binary } = {}) {
  const located = binary ? { found: true, binary } : findAgyBinary()
  if (!located.found) {
    return {
      ok: true,
      installed: false,
      signedIn: false,
      binary: located.binary,
      version: '',
      modelsCount: 0,
      models: [],
      usage: [],
      acpSupported: false,
      installHint: INSTALL_HINT,
    }
  }

  let version = ''
  try {
    version = execAgySimple(['--version'], { binary: located.binary, execFn, timeoutMs: 10_000 })
      .trim()
      .split(/\r?\n/)[0]
  } catch {
    version = ''
  }

  let usage = []
  let signedIn = false
  let authError = ''
  try {
    const usageOut = execAgySimple(['usage'], { binary: located.binary, execFn, timeoutMs: 20_000 })
    usage = parseAgyUsageOutput(usageOut)
    signedIn = usage.length > 0
  } catch (err) {
    authError = err instanceof Error ? err.message : String(err)
    signedIn = false
  }

  const modelsRes = getAntigravityModels({ binary: located.binary, execFn })
  const models = modelsRes.ok ? modelsRes.models : []
  if (!signedIn && models.length > 0) {
    signedIn = true
  }

  return {
    ok: true,
    installed: true,
    signedIn,
    binary: located.binary,
    version,
    modelsCount: models.length,
    models,
    usage,
    acpSupported: true,
    ...(authError && !signedIn ? { error: authError } : {}),
    installHint: signedIn ? '' : 'Run "agy login" in a terminal to sign in with Google.',
  }
}

export async function runAntigravityPrompt({
  prompt,
  model,
  mode = 'plan',
  conversationId = '',
  addDirs = [],
  cwd = process.cwd(),
  timeoutSeconds = 240,
  sandbox = false,
  signal,
  binary,
  spawnFn,
} = {}) {
  const cleanPrompt = String(prompt ?? '').trim()
  if (!cleanPrompt) {
    throw new Error('Provide a non-empty prompt for antigravity_run.')
  }

  const located = binary ? { found: true, binary } : findAgyBinary()
  if (!located.found) {
    throw new Error(`Official agy CLI not found. ${INSTALL_HINT}`)
  }

  const resolvedModel = resolveAgyModel(model)
  const cleanModeRaw = String(mode || 'plan').trim().toLowerCase()
  const cleanMode = VALID_MODES.has(cleanModeRaw) ? cleanModeRaw : 'plan'
  const safeTimeout = Math.max(15, Math.min(900, Math.round(Number(timeoutSeconds) || 240)))
  const cleanConvId = String(conversationId || '').trim()

  const args = [
    '-p',
    cleanPrompt,
    '--model',
    resolvedModel,
    '--mode',
    cleanMode,
    '--output-format',
    'json',
    '--print-timeout',
    `${safeTimeout}s`,
  ]
  if (cleanConvId) {
    args.push('--resume', cleanConvId)
  }
  if (Array.isArray(addDirs)) {
    for (const rawDir of addDirs) {
      const d = String(rawDir || '').trim()
      if (d) args.push('--add-dir', path.resolve(cwd || process.cwd(), d))
    }
  }
  if (sandbox === true) {
    args.push('--sandbox')
  }

  const spawnImpl = typeof spawnFn === 'function' ? spawnFn : spawn
  const result = await new Promise((resolve, reject) => {
    const child = spawnImpl(located.binary, args, {
      cwd,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      try {
        child.kill()
      } catch {
        // ignore
      }
      reject(new Error(`Antigravity timed out after ${safeTimeout}s.`))
    }, (safeTimeout + 15) * 1000)
    if (typeof timer.unref === 'function') timer.unref()

    const onAbort = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try {
        child.kill()
      } catch {
        // ignore
      }
      reject(new Error('Antigravity call was cancelled.'))
    }
    if (signal) {
      if (signal.aborted) {
        onAbort()
        return
      }
      signal.addEventListener('abort', onAbort, { once: true })
    }

    child.stdout?.on('data', (chunk) => {
      stdout += String(chunk)
    })
    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
      reject(err)
    })
    child.on('close', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
      resolve({ code: code ?? 0, stdout, stderr })
    })
  })

  const parsed = parseAgyJsonOutput(result.stdout)
  if (!parsed) {
    if (result.code !== 0) {
      const detail = (result.stderr || result.stdout || '').trim().slice(0, 600)
      const hint = /login|auth|sign in|unauthenticated/i.test(detail)
        ? ' Run "agy login" in a terminal if not signed in.'
        : ''
      throw new Error(`Antigravity exited with code ${result.code}: ${detail || 'no output'}.${hint}`)
    }
    return {
      ok: true,
      model: resolvedModel,
      mode: cleanMode,
      conversationId: cleanConvId,
      status: 'SUCCESS',
      response: String(result.stdout || '').trim(),
      durationSeconds: 0,
      numTurns: 1,
      usage: null,
    }
  }

  if (result.code !== 0 && !parsed.response) {
    const detail = (result.stderr || parsed.status || '').trim().slice(0, 600)
    throw new Error(`Antigravity exited with code ${result.code}: ${detail || 'empty response'}.`)
  }

  return {
    ok: true,
    model: resolvedModel,
    mode: cleanMode,
    conversationId: parsed.conversationId || cleanConvId,
    status: parsed.status,
    response: parsed.response,
    durationSeconds: parsed.durationSeconds,
    numTurns: parsed.numTurns,
    usage: parsed.usage,
  }
}

function extractPromptText(contentBlocks) {
  if (typeof contentBlocks === 'string') return contentBlocks.trim()
  if (!Array.isArray(contentBlocks)) return ''
  return contentBlocks
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n')
    .trim()
}

export function createAntigravityAcpSubagentProvider(opts = {}) {
  return {
    name: 'antigravity-acp',
    capabilities: {
      agentOptions: false,
      agentPreset: false,
      depthLimit: false,
    },
    inheritsParentContext: false,
    async start(request) {
      const promptText = extractPromptText(request?.prompt)
      const located = opts.binary ? { found: true, binary: opts.binary } : findAgyBinary()
      const id = `agy-acp-${randomUUID()}`
      if (!located.found) {
        return {
          id,
          result: Promise.resolve({
            output: [],
            stopReason: 'error',
            diagnostic: `Official agy CLI not found. ${INSTALL_HINT}`,
          }),
          async dispose() {},
        }
      }

      const client = new AcpClient({
        binary: located.binary,
        cwd: request?.cwd || process.cwd(),
        mode: 'plan',
        spawnFn: opts.spawnFn,
      })

      const ac = new AbortController()
      const parentSignal = request?.signal
      const onParentAbort = () => ac.abort(parentSignal?.reason || new Error('Cancelled'))
      if (parentSignal) {
        if (parentSignal.aborted) onParentAbort()
        else parentSignal.addEventListener('abort', onParentAbort, { once: true })
      }

      const resultPromise = (async () => {
        try {
          if (ac.signal.aborted) {
            return { output: [], stopReason: 'aborted', diagnostic: 'Cancelled before start.' }
          }
          await client.initialize()
          const session = await client.newSession({ cwd: request?.cwd || process.cwd() })
          await client.setModel({ sessionId: session.sessionId, modelId: DEFAULT_AGY_MODEL })
          const res = await client.prompt({
            sessionId: session.sessionId,
            text: promptText,
            signal: ac.signal,
          })
          return {
            output: res.response ? [{ type: 'text', text: res.response }] : [],
            stopReason: 'completed',
          }
        } catch (err) {
          if (ac.signal.aborted) {
            return { output: [], stopReason: 'aborted', diagnostic: 'Antigravity ACP run was cancelled.' }
          }
          const msg = err instanceof Error ? err.message : String(err)
          return {
            output: [],
            stopReason: 'error',
            diagnostic: msg.slice(0, 1024),
          }
        } finally {
          if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort)
          await client.close()
        }
      })()

      let disposed = false
      return {
        id,
        result: resultPromise,
        async dispose() {
          if (disposed) return
          disposed = true
          ac.abort(new Error('Disposed'))
          if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort)
          await client.close()
          await resultPromise
        },
      }
    },
  }
}

export function registerAntigravityTools(tCtx, opts = {}) {
  const sessionConversations = new Map()
  const acpPool = opts.acpPool || new AcpSessionPool()

  if (typeof tCtx.effect === 'function') {
    tCtx.effect(
      () => () => {
        acpPool.closeAll().catch(() => {})
      },
      'ecom-antigravity: close ACP pool',
    )
  }

  tCtx.tools.register(
    defineTool({
      name: 'antigravity_status',
      description:
        'Check official Google Antigravity CLI (agy) installation, ACP readiness, sign-in status, available model count, and live account quota usage.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          if (!value.installed) {
            return [{ type: 'text', text: `Antigravity CLI not installed. ${value.installHint}` }]
          }
          const lines = [
            `Antigravity CLI: ${value.version || 'installed'} (${value.signedIn ? 'signed in' : 'sign-in required'})`,
            `ACP protocol: ${value.acpSupported ? 'supported (agy acp --stdio)' : 'unavailable'}`,
            `Models available: ${value.modelsCount}`,
          ]
          if (Array.isArray(value.usage) && value.usage.length > 0) {
            lines.push('Quota:')
            for (const row of value.usage) {
              lines.push(
                `- ${row.group} (${row.metric}): ${row.remaining} remaining${row.resetAt ? `, resets ${row.resetAt}` : ''}`,
              )
            }
          }
          if (value.installHint) {
            lines.push(value.installHint)
          }
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute() {
        return getAntigravityStatus({ binary: opts.binary, execFn: opts.execFn })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'antigravity_models',
      description:
        'List all models available through your signed-in official Google Antigravity CLI (Gemini 4 Neon, Carbon, Helium, Hydrogen, Orchestrator, Claude 5.5) and short aliases.',
      parameters: {
        refresh: {
          type: 'boolean',
          description: 'Set true to bypass the 60-second cache and query agy live.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          if (!value.ok) {
            return [{ type: 'text', text: value.error || 'Could not list Antigravity models.' }]
          }
          const lines = (value.models || []).map((m) => `- ${m.id}: ${m.label}`)
          lines.push('', 'Aliases: neon, neon-xhigh, carbon, helium, hydrogen, orchestrator, opus, sonnet')
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(args) {
        const res = getAntigravityModels({
          refresh: Boolean(args?.refresh),
          binary: opts.binary,
          execFn: opts.execFn,
        })
        return { ...res, aliases: AGY_MODEL_ALIASES }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'antigravity_run',
      description:
        'Run a one-shot prompt or coding/planning task through your official signed-in Google Antigravity CLI (agy -p). Defaults to Gemini 4 Neon (High) in safe plan mode; pass mode="accept-edits" or "auto" only when asked to edit files.',
      parameters: {
        prompt: {
          type: 'string',
          required: true,
          description: 'Self-contained prompt or task for Google Antigravity.',
        },
        model: {
          type: 'string',
          description:
            'Model id or alias (default: gemini-4-neon-high). Aliases: neon, neon-xhigh, carbon, helium, hydrogen, orchestrator, opus, sonnet.',
        },
        mode: {
          type: 'string',
          description: 'Execution mode: "plan" (default, safe read-only planning), "accept-edits", or "auto".',
        },
        continueSession: {
          type: 'boolean',
          description: 'When true, resumes the previous Antigravity conversation from this chat.',
        },
        conversationId: {
          type: 'string',
          description: 'Optional explicit Antigravity conversation ID to resume.',
        },
        addDirs: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional extra directory paths to share with Antigravity.',
        },
        timeoutSeconds: {
          type: 'number',
          description: 'Timeout in seconds (15 to 900, default: 240).',
        },
        sandbox: {
          type: 'boolean',
          description: 'When true, runs Antigravity with terminal sandbox restrictions enabled.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          const header = `[Antigravity | ${value.model} | ${value.durationSeconds ? `${value.durationSeconds.toFixed(1)}s` : value.status}]`
          return [{ type: 'text', text: value.response ? `${header}\n${value.response}` : header }]
        },
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id || exec?.agent?.id || '__default__'
        const explicitConv = String(args?.conversationId || '').trim()
        const resumeId =
          explicitConv || (args?.continueSession ? sessionConversations.get(sid) || '' : '')
        const res = await runAntigravityPrompt({
          prompt: args.prompt,
          model: args.model,
          mode: args.mode || 'plan',
          conversationId: resumeId,
          addDirs: args.addDirs,
          cwd: exec?.cwd || process.cwd(),
          timeoutSeconds: args.timeoutSeconds,
          sandbox: Boolean(args?.sandbox),
          signal: exec?.signal,
          binary: opts.binary,
          spawnFn: opts.spawnFn,
        })
        if (res.conversationId) {
          sessionConversations.set(sid, res.conversationId)
        }
        return res
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'antigravity_acp_run',
      description:
        'Send a message over a persistent warm Agent Client Protocol (ACP) stdio session to official Google Antigravity (agy acp --stdio). Ideal for fast multi-turn collaboration in the same chat.',
      parameters: {
        prompt: {
          type: 'string',
          description: 'Message or task for the persistent ACP session (required unless action="close").',
        },
        model: {
          type: 'string',
          description:
            'Model id or alias (default: gemini-4-neon-high). Aliases: neon, neon-xhigh, carbon, helium, hydrogen, orchestrator, opus, sonnet.',
        },
        mode: {
          type: 'string',
          description: 'Permission mode: "plan" (default, read-only), "accept-edits", or "auto".',
        },
        action: {
          type: 'string',
          description: '"prompt" (default) or "close" to terminate the warm ACP process for this chat.',
        },
        resetSession: {
          type: 'boolean',
          description: 'When true, restarts the ACP session fresh before sending the prompt.',
        },
        addDirs: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional extra directory paths to share with Antigravity.',
        },
        sandbox: {
          type: 'boolean',
          description: 'When true, enables ACP terminal sandbox restrictions.',
        },
        timeoutSeconds: {
          type: 'number',
          description: 'Timeout in seconds (15 to 900, default: 240).',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          if (value.closed) {
            return [{ type: 'text', text: 'Closed persistent Antigravity ACP session.' }]
          }
          const header = `[Antigravity ACP | ${value.model} | ${value.stopReason || 'ok'} | ${String(value.sessionId || '').slice(0, 8)}]`
          return [{ type: 'text', text: value.response ? `${header}\n${value.response}` : header }]
        },
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id || exec?.agent?.id || '__default__'
        const action = String(args?.action || 'prompt').trim().toLowerCase()
        const cleanModeRaw = String(args?.mode || 'plan').trim().toLowerCase()
        const cleanMode = VALID_MODES.has(cleanModeRaw) ? cleanModeRaw : 'plan'
        const poolKey = `${sid}::${cleanMode}`

        if (action === 'close') {
          const closed = await acpPool.close(poolKey)
          return { ok: true, closed }
        }

        const cleanPrompt = String(args?.prompt ?? '').trim()
        if (!cleanPrompt) {
          throw new Error('Provide a non-empty prompt for antigravity_acp_run.')
        }

        const located = opts.binary ? { found: true, binary: opts.binary } : findAgyBinary()
        if (!located.found) {
          throw new Error(`Official agy CLI not found. ${INSTALL_HINT}`)
        }

        if (args?.resetSession) {
          await acpPool.close(poolKey)
        }

        const resolvedModel = resolveAgyModel(args?.model)
        const safeTimeoutMs = Math.max(15, Math.min(900, Math.round(Number(args?.timeoutSeconds) || 240))) * 1000
        const cwd = exec?.cwd || process.cwd()

        const entry = await acpPool.getOrCreate(poolKey, async () => {
          const client = new AcpClient({
            binary: located.binary,
            cwd,
            mode: cleanMode,
            addDirs: args?.addDirs,
            sandbox: Boolean(args?.sandbox),
            spawnFn: opts.spawnFn,
          })
          await client.initialize()
          const session = await client.newSession({ cwd })
          return { client, sessionId: session.sessionId }
        })

        await entry.client.setModel({ sessionId: entry.sessionId, modelId: resolvedModel })
        const res = await entry.client.prompt({
          sessionId: entry.sessionId,
          text: cleanPrompt,
          timeoutMs: safeTimeoutMs,
          signal: exec?.signal,
        })

        return {
          ok: true,
          protocol: 'acp',
          model: resolvedModel,
          mode: cleanMode,
          sessionId: res.sessionId,
          stopReason: res.stopReason,
          updatesCount: res.updatesCount,
          response: res.response,
        }
      },
    }),
  )
}

export async function handleAntigravityRpc(action, _params = {}, opts = {}) {
  try {
    if (action === 'status') {
      return { ok: true, value: getAntigravityStatus({ binary: opts.binary, execFn: opts.execFn }) }
    }
    if (action === 'probeAcp') {
      const located = opts.binary ? { found: true, binary: opts.binary } : findAgyBinary()
      if (!located.found) {
        return { ok: true, value: { ok: false, error: `Official agy CLI not found. ${INSTALL_HINT}` } }
      }
      const probe = await probeAgyAcp({
        binary: located.binary,
        spawnFn: opts.spawnFn,
      })
      return { ok: true, value: probe }
    }
    return { ok: false, error: { message: `Unknown antigravity RPC action: ${String(action)}` } }
  } catch (err) {
    return { ok: false, error: { message: err instanceof Error ? err.message : String(err) } }
  }
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerAntigravityTools(tCtx))

    ctx.inject(['subagents'], (sCtx) => {
      if (typeof sCtx.subagents?.registerProvider === 'function') {
        sCtx.effect(
          () => sCtx.subagents.registerProvider(createAntigravityAcpSubagentProvider()),
          'ecom-antigravity: ACP subagent provider',
        )
      }
    })

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-antigravity',
            order: 48,
            text: () =>
              [
                '## Official Google Antigravity Connector (`antigravity_status`, `antigravity_models`, `antigravity_run`, `antigravity_acp_run`)',
                '- Delegates tasks directly through the official signed-in `agy` CLI (`shell: false`, zero OAuth proxies or token scraping).',
                '- Supports both one-shot CLI (`antigravity_run`) and persistent warm Agent Client Protocol sessions (`antigravity_acp_run` over `agy acp --stdio`).',
                '- Also registers native DSH subagent provider `antigravity-acp` for isolated read-only ACP delegation.',
                '- Default model alias is `neon` (`gemini-4-neon-high`). Also supports `neon-xhigh`, `carbon`, `helium`, `hydrogen`, `orchestrator`, `opus`, and `sonnet`.',
                '- Default to `mode: "plan"` for read-only analysis and reviews; use `mode: "accept-edits"` or `"auto"` only when explicitly asked to edit files.',
              ].join('\n'),
          }),
        'ecom-antigravity: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (wCtx) => {
      wCtx.connection.rpc.handle('/ecom-antigravity', async (req) => {
        const body = req && typeof req === 'object' ? req : {}
        const action = String(body.action || body.method || 'status')
        return handleAntigravityRpc(action, body.params || body)
      })
    })
  } else if (ctx.tools) {
    registerAntigravityTools(ctx)
  }
}
