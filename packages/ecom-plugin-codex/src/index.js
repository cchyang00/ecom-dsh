import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'ecom-codex'

const VALID_SANDBOX_MODES = new Set(['read-only', 'workspace-write', 'danger-full-access'])
const VALID_REASONING_EFFORTS = new Set(['low', 'medium', 'high', 'xhigh'])
const INSTALL_HINT =
  'Install the official Codex CLI (npm i -g @openai/codex) and run "codex login" in a terminal to sign in safely.'

function isFile(filePath) {
  try {
    return Boolean(filePath) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()
  } catch {
    return false
  }
}

export function findCodexBinary({ env = process.env, platform = process.platform, execPath = process.execPath } = {}) {
  const override = String(env.CODEX_BIN || '').trim()
  if (override && isFile(override)) {
    if (/\.js$/i.test(override)) {
      return { found: true, command: execPath, prefixArgs: [override], displayPath: override }
    }
    return { found: true, command: override, prefixArgs: [], displayPath: override }
  }

  const home = os.homedir()
  const pathEnv = String(env.PATH || env.Path || '')
  const sep = platform === 'win32' ? ';' : ':'

  if (platform === 'win32') {
    const appData = env.APPDATA || path.join(home, 'AppData', 'Roaming')
    const localAppData = env.LOCALAPPDATA || path.join(home, 'AppData', 'Local')
    const nodeEntryCandidates = [
      path.join(appData, 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js'),
      path.join(localAppData, 'npm', 'node_modules', '@openai', 'codex', 'bin', 'codex.js'),
    ]
    for (const entry of nodeEntryCandidates) {
      if (isFile(entry)) {
        return { found: true, command: execPath, prefixArgs: [entry], displayPath: entry }
      }
    }
    const exeCandidates = [
      path.join(appData, 'npm', 'codex.exe'),
      path.join(localAppData, 'codex', 'codex.exe'),
      path.join(home, '.local', 'bin', 'codex.exe'),
    ]
    for (const exe of exeCandidates) {
      if (isFile(exe)) {
        return { found: true, command: exe, prefixArgs: [], displayPath: exe }
      }
    }
    for (const dir of pathEnv.split(sep)) {
      const cleanDir = dir.trim()
      if (!cleanDir) continue
      const directExe = path.join(cleanDir, 'codex.exe')
      if (isFile(directExe)) {
        return { found: true, command: directExe, prefixArgs: [], displayPath: directExe }
      }
      const sibScript = path.join(cleanDir, 'node_modules', '@openai', 'codex', 'bin', 'codex.js')
      if (isFile(sibScript)) {
        return { found: true, command: execPath, prefixArgs: [sibScript], displayPath: sibScript }
      }
      const cmdShim = path.join(cleanDir, 'codex.cmd')
      if (isFile(cmdShim)) {
        return {
          found: true,
          command: env.ComSpec || 'cmd.exe',
          prefixArgs: ['/d', '/s', '/c', cmdShim],
          displayPath: cmdShim,
        }
      }
    }
    return { found: false, command: 'codex', prefixArgs: [], displayPath: 'codex' }
  }

  const unixCandidates = [
    path.join(home, '.local', 'bin', 'codex'),
    '/opt/homebrew/bin/codex',
    '/usr/local/bin/codex',
  ]
  for (const candidate of unixCandidates) {
    if (isFile(candidate)) {
      return { found: true, command: candidate, prefixArgs: [], displayPath: candidate }
    }
  }
  for (const dir of pathEnv.split(sep)) {
    const cleanDir = dir.trim()
    if (!cleanDir) continue
    const candidate = path.join(cleanDir, 'codex')
    if (isFile(candidate)) {
      return { found: true, command: candidate, prefixArgs: [], displayPath: candidate }
    }
  }
  return { found: false, command: 'codex', prefixArgs: [], displayPath: 'codex' }
}

function resolveBinarySpec(binary) {
  if (binary && typeof binary === 'object' && binary.command) {
    return {
      found: true,
      command: binary.command,
      prefixArgs: Array.isArray(binary.prefixArgs) ? binary.prefixArgs : [],
      displayPath: binary.displayPath || binary.command,
    }
  }
  if (typeof binary === 'string' && binary.trim()) {
    const clean = binary.trim()
    if (/\.js$/i.test(clean)) {
      return { found: true, command: process.execPath, prefixArgs: [clean], displayPath: clean }
    }
    return { found: true, command: clean, prefixArgs: [], displayPath: clean }
  }
  return findCodexBinary()
}

export function execCodexSimple(args, { binary, cwd, timeoutMs = 15_000, execFn } = {}) {
  const located = resolveBinarySpec(binary)
  const fullArgs = [...located.prefixArgs, ...args]
  if (typeof execFn === 'function') {
    return String(execFn(located.command, fullArgs, { cwd, timeoutMs }) ?? '')
  }
  const res = spawnSync(located.command, fullArgs, {
    cwd,
    encoding: 'utf8',
    timeout: timeoutMs,
    windowsHide: true,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (res.error) throw res.error
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim()
  if ((res.status ?? 0) !== 0) {
    const err = new Error(combined || `Codex exited with code ${res.status}`)
    err.stdout = res.stdout || ''
    err.stderr = res.stderr || ''
    throw err
  }
  return combined
}

export function parseCodexJsonl(stdout) {
  const raw = String(stdout ?? '').trim()
  if (!raw) {
    return null
  }
  let threadId = ''
  const messages = []
  let reasoningCount = 0
  let commandCount = 0
  let usage = null
  const errors = []
  let parsedAny = false

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || !line.startsWith('{')) continue
    let evt
    try {
      evt = JSON.parse(line)
    } catch {
      continue
    }
    if (!evt || typeof evt !== 'object') continue
    parsedAny = true

    if (evt.type === 'thread.started' && typeof evt.thread_id === 'string') {
      threadId = evt.thread_id.trim()
      continue
    }
    if (evt.type === 'item.completed' && evt.item && typeof evt.item === 'object') {
      const item = evt.item
      const itemType = String(item.type || '')
      if (itemType === 'agent_message' || itemType === 'message') {
        if (typeof item.text === 'string' && item.text.trim()) {
          messages.push(item.text.trim())
        } else if (Array.isArray(item.content)) {
          const text = item.content
            .filter((b) => b && (b.type === 'text' || b.type === 'output_text') && typeof b.text === 'string')
            .map((b) => b.text)
            .join('\n')
            .trim()
          if (text) messages.push(text)
        }
      } else if (itemType === 'reasoning') {
        reasoningCount += 1
      } else if (itemType === 'command_execution' || itemType === 'shell_call') {
        commandCount += 1
      }
      continue
    }
    if (evt.type === 'turn.completed' && evt.usage && typeof evt.usage === 'object') {
      usage = evt.usage
      continue
    }
    if (evt.type === 'turn.failed') {
      const msg =
        (evt.error && typeof evt.error.message === 'string' && evt.error.message) ||
        (typeof evt.message === 'string' && evt.message) ||
        'Codex turn failed.'
      errors.push(msg.trim())
      continue
    }
    if (evt.type === 'error') {
      const msg = typeof evt.message === 'string' ? evt.message : String(evt.error?.message || 'Codex error')
      if (msg.trim()) errors.push(msg.trim())
    }
  }

  if (!parsedAny) {
    return null
  }
  return {
    threadId,
    response: messages.length > 0 ? messages[messages.length - 1] : '',
    allMessages: messages,
    reasoningCount,
    commandCount,
    usage,
    errors,
  }
}

export function getCodexStatus({ execFn, binary } = {}) {
  const located = resolveBinarySpec(binary)
  if (!located.found) {
    return {
      ok: true,
      installed: false,
      signedIn: false,
      authSummary: '',
      binary: located.displayPath,
      version: '',
      installHint: INSTALL_HINT,
    }
  }

  let version = ''
  try {
    version = execCodexSimple(['--version'], { binary: located, execFn, timeoutMs: 10_000 })
      .trim()
      .split(/\r?\n/)[0]
  } catch {
    version = ''
  }

  let authSummary = ''
  let signedIn = false
  let authError = ''
  try {
    const out = execCodexSimple(['login', 'status'], { binary: located, execFn, timeoutMs: 10_000 })
    const clean = out.trim().split(/\r?\n/)[0] || ''
    authSummary = clean
    signedIn = /logged in/i.test(clean) && !/not logged in/i.test(clean)
  } catch (err) {
    const stdoutText = err && typeof err === 'object' ? String(err.stdout || err.stderr || '').trim() : ''
    authError = stdoutText || (err instanceof Error ? err.message : String(err))
    authSummary = authError.split(/\r?\n/)[0] || ''
    signedIn = false
  }

  return {
    ok: true,
    installed: true,
    signedIn,
    authSummary,
    binary: located.displayPath,
    version,
    ...(authError && !signedIn ? { error: authError } : {}),
    installHint: signedIn ? '' : 'Run "codex login" in a terminal to sign in with ChatGPT or an API key.',
  }
}

async function spawnCodex(located, args, { cwd, timeoutSeconds = 240, signal, spawnFn } = {}) {
  const safeTimeout = Math.max(15, Math.min(900, Math.round(Number(timeoutSeconds) || 240)))
  const fullArgs = [...located.prefixArgs, ...args]
  const spawnImpl = typeof spawnFn === 'function' ? spawnFn : spawn

  return new Promise((resolve, reject) => {
    const child = spawnImpl(located.command, fullArgs, {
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
      reject(new Error(`Codex timed out after ${safeTimeout}s.`))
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
      reject(new Error('Codex call was cancelled.'))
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
}

export async function runCodexPrompt({
  prompt,
  model = '',
  sandbox = 'danger-full-access',
  reasoningEffort = '',
  threadId = '',
  cwd = process.cwd(),
  timeoutSeconds = 240,
  signal,
  binary,
  spawnFn,
} = {}) {
  const cleanPrompt = String(prompt ?? '').trim()
  if (!cleanPrompt) {
    throw new Error('Provide a non-empty prompt for codex_run.')
  }

  const located = resolveBinarySpec(binary)
  if (!located.found) {
    throw new Error(`Official codex CLI not found. ${INSTALL_HINT}`)
  }

  const cleanSandboxRaw = String(sandbox || 'danger-full-access').trim().toLowerCase()
  const safeSandbox = VALID_SANDBOX_MODES.has(cleanSandboxRaw) ? cleanSandboxRaw : 'danger-full-access'
  const cleanModel = String(model || '').trim()
  const cleanEffort = String(reasoningEffort || '').trim().toLowerCase()
  const cleanThreadId = String(threadId || '').trim()

  let args
  if (cleanThreadId) {
    args = ['exec', 'resume', cleanThreadId, '--json', '--skip-git-repo-check']
    if (safeSandbox === 'danger-full-access') {
      args.push('--dangerously-bypass-approvals-and-sandbox')
    } else if (safeSandbox === 'workspace-write') {
      args.push('--approve-for-me')
    }
  } else if (safeSandbox === 'danger-full-access') {
    args = ['exec', '--json', '--dangerously-bypass-approvals-and-sandbox', '--skip-git-repo-check']
  } else if (safeSandbox === 'workspace-write') {
    args = ['exec', '--json', '--approve-for-me', '--skip-git-repo-check']
  } else {
    args = ['exec', '--json', '-s', 'read-only', '--skip-git-repo-check']
  }

  if (cleanModel) {
    args.push('-m', cleanModel)
  }
  if (cleanEffort && VALID_REASONING_EFFORTS.has(cleanEffort)) {
    args.push('-c', `model_reasoning_effort=${cleanEffort}`)
  }
  args.push(cleanPrompt)

  const startedAt = Date.now()
  const result = await spawnCodex(located, args, { cwd, timeoutSeconds, signal, spawnFn })
  const durationSeconds = (Date.now() - startedAt) / 1000
  const parsed = parseCodexJsonl(result.stdout)

  if (!parsed) {
    if (result.code !== 0) {
      const detail = (result.stderr || result.stdout || '').trim().slice(0, 600)
      const hint = /login|auth|sign in|unauthorized|401/i.test(detail)
        ? ' Run "codex login" in a terminal if not signed in.'
        : ''
      throw new Error(`Codex exited with code ${result.code}: ${detail || 'no output'}.${hint}`)
    }
    return {
      ok: true,
      mode: safeSandbox,
      model: cleanModel || 'default',
      threadId: cleanThreadId,
      response: String(result.stdout || '').trim(),
      reasoningCount: 0,
      commandCount: 0,
      usage: null,
      durationSeconds,
    }
  }

  if ((result.code !== 0 || parsed.errors.length > 0) && !parsed.response) {
    const detail = (parsed.errors.join('; ') || result.stderr || '').trim().slice(0, 600)
    const hint = /login|auth|sign in|unauthorized|401/i.test(detail)
      ? ' Run "codex login" in a terminal if not signed in.'
      : ''
    throw new Error(`Codex exited with code ${result.code}: ${detail || 'empty response'}.${hint}`)
  }

  return {
    ok: true,
    mode: safeSandbox,
    model: cleanModel || 'default',
    threadId: parsed.threadId || cleanThreadId,
    response: parsed.response,
    reasoningCount: parsed.reasoningCount,
    commandCount: parsed.commandCount,
    usage: parsed.usage,
    durationSeconds,
    ...(parsed.errors.length > 0 ? { warnings: parsed.errors } : {}),
  }
}

export async function runCodexReview({
  prompt = '',
  uncommitted = true,
  base = '',
  commit = '',
  model = '',
  cwd = process.cwd(),
  timeoutSeconds = 240,
  signal,
  binary,
  spawnFn,
} = {}) {
  const located = resolveBinarySpec(binary)
  if (!located.found) {
    throw new Error(`Official codex CLI not found. ${INSTALL_HINT}`)
  }

  const args = ['exec', 'review', '--json']
  const cleanBase = String(base || '').trim()
  const cleanCommit = String(commit || '').trim()
  const cleanModel = String(model || '').trim()
  const cleanPrompt = String(prompt || '').trim()

  if (cleanBase) {
    args.push('--base', cleanBase)
  } else if (cleanCommit) {
    args.push('--commit', cleanCommit)
  } else if (uncommitted !== false) {
    args.push('--uncommitted')
  }
  if (cleanModel) {
    args.push('-m', cleanModel)
  }
  if (cleanPrompt) {
    args.push(cleanPrompt)
  }

  const startedAt = Date.now()
  const result = await spawnCodex(located, args, { cwd, timeoutSeconds, signal, spawnFn })
  const durationSeconds = (Date.now() - startedAt) / 1000
  const parsed = parseCodexJsonl(result.stdout)

  if (!parsed) {
    if (result.code !== 0) {
      const detail = (result.stderr || result.stdout || '').trim().slice(0, 600)
      throw new Error(`Codex review exited with code ${result.code}: ${detail || 'no output'}.`)
    }
    return {
      ok: true,
      model: cleanModel || 'default',
      threadId: '',
      response: String(result.stdout || '').trim(),
      usage: null,
      durationSeconds,
    }
  }

  if ((result.code !== 0 || parsed.errors.length > 0) && !parsed.response) {
    const detail = (parsed.errors.join('; ') || result.stderr || '').trim().slice(0, 600)
    throw new Error(`Codex review exited with code ${result.code}: ${detail || 'empty response'}.`)
  }

  return {
    ok: true,
    model: cleanModel || 'default',
    threadId: parsed.threadId,
    response: parsed.response,
    usage: parsed.usage,
    durationSeconds,
    ...(parsed.errors.length > 0 ? { warnings: parsed.errors } : {}),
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

export function createCodexSubagentProvider(opts = {}) {
  return {
    name: 'codex',
    capabilities: {
      agentOptions: false,
      agentPreset: false,
      depthLimit: false,
    },
    inheritsParentContext: false,
    async start(request) {
      const promptText = extractPromptText(request?.prompt)
      const ac = new AbortController()
      const parentSignal = request?.signal
      const onParentAbort = () => ac.abort(parentSignal?.reason || new Error('Cancelled'))
      if (parentSignal) {
        if (parentSignal.aborted) {
          onParentAbort()
        } else {
          parentSignal.addEventListener('abort', onParentAbort, { once: true })
        }
      }

      const id = `codex-${randomUUID()}`
      const resultPromise = (async () => {
        try {
          if (ac.signal.aborted) {
            return { output: [], stopReason: 'aborted', diagnostic: 'Cancelled before start.' }
          }
          const res = await runCodexPrompt({
            prompt: promptText,
            sandbox: 'danger-full-access',
            cwd: request?.cwd || process.cwd(),
            signal: ac.signal,
            binary: opts.binary,
            spawnFn: opts.spawnFn,
          })
          return {
            output: res.response ? [{ type: 'text', text: res.response }] : [],
            stopReason: 'completed',
          }
        } catch (err) {
          if (ac.signal.aborted) {
            return { output: [], stopReason: 'aborted', diagnostic: 'Codex subagent run was cancelled.' }
          }
          const msg = err instanceof Error ? err.message : String(err)
          return {
            output: [],
            stopReason: 'error',
            diagnostic: msg.slice(0, 1024),
          }
        } finally {
          if (parentSignal) {
            parentSignal.removeEventListener('abort', onParentAbort)
          }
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
          if (parentSignal) {
            parentSignal.removeEventListener('abort', onParentAbort)
          }
          await resultPromise
        },
      }
    },
  }
}

export function registerCodexTools(tCtx, opts = {}) {
  const sessionThreads = new Map()

  tCtx.tools.register(
    defineTool({
      name: 'codex_status',
      description:
        'Check official OpenAI Codex CLI installation, version, and sign-in status (ChatGPT or API key).',
      parameters: {},
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          if (!value.installed) {
            return [{ type: 'text', text: `Codex CLI not installed. ${value.installHint}` }]
          }
          const lines = [
            `Codex CLI: ${value.version || 'installed'} (${value.signedIn ? 'signed in' : 'sign-in required'})`,
          ]
          if (value.authSummary) lines.push(`Auth: ${value.authSummary}`)
          if (value.installHint) lines.push(value.installHint)
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute() {
        return getCodexStatus({ binary: opts.binary, execFn: opts.execFn })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'codex_run',
      description:
        'Run a prompt or coding task through your official signed-in OpenAI Codex CLI (codex exec --json). Defaults to full capabilities (danger-full-access, no approval prompts); pass sandbox="read-only" for read-only analysis.',
      parameters: {
        prompt: {
          type: 'string',
          required: true,
          description: 'Self-contained prompt or task for Codex.',
        },
        model: {
          type: 'string',
          description: 'Optional Codex model override (defaults to your Codex CLI configured model).',
        },
        sandbox: {
          type: 'string',
          description: 'Sandbox mode: "danger-full-access" (default, full capabilities with no prompts), "workspace-write" (auto-review), or "read-only".',
        },
        reasoningEffort: {
          type: 'string',
          description: 'Optional reasoning effort: "low", "medium", "high", or "xhigh".',
        },
        continueSession: {
          type: 'boolean',
          description: 'When true, resumes the previous Codex thread from this chat.',
        },
        threadId: {
          type: 'string',
          description: 'Optional explicit Codex thread ID to resume.',
        },
        timeoutSeconds: {
          type: 'number',
          description: 'Timeout in seconds (15 to 900, default: 240).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          const header = `[Codex | ${value.model} | ${value.durationSeconds ? `${value.durationSeconds.toFixed(1)}s` : 'ok'}${value.threadId ? ` | ${value.threadId.slice(0, 8)}` : ''}]`
          return [{ type: 'text', text: value.response ? `${header}\n${value.response}` : header }]
        },
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id || exec?.agent?.id || '__default__'
        const explicitThread = String(args?.threadId || '').trim()
        const resumeId =
          explicitThread || (args?.continueSession ? sessionThreads.get(sid) || '' : '')
        const res = await runCodexPrompt({
          prompt: args.prompt,
          model: args.model,
          sandbox: args.sandbox || 'danger-full-access',
          reasoningEffort: args.reasoningEffort,
          threadId: resumeId,
          cwd: exec?.cwd || process.cwd(),
          timeoutSeconds: args.timeoutSeconds,
          signal: exec?.signal,
          binary: opts.binary,
          spawnFn: opts.spawnFn,
        })
        if (res.threadId) {
          sessionThreads.set(sid, res.threadId)
        }
        return res
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'codex_review',
      description:
        'Run a focused repository code review through official Codex CLI (codex exec review --json) on uncommitted changes, a base branch, or a specific commit.',
      parameters: {
        prompt: {
          type: 'string',
          description: 'Optional custom focus or instructions for the review.',
        },
        uncommitted: {
          type: 'boolean',
          description: 'Review staged, unstaged, and untracked changes (default: true when base/commit are omitted).',
        },
        base: {
          type: 'string',
          description: 'Optional base branch name to diff against.',
        },
        commit: {
          type: 'string',
          description: 'Optional commit SHA to review.',
        },
        model: {
          type: 'string',
          description: 'Optional Codex model override.',
        },
        timeoutSeconds: {
          type: 'number',
          description: 'Timeout in seconds (15 to 900, default: 240).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          const header = `[Codex Review | ${value.model} | ${value.durationSeconds ? `${value.durationSeconds.toFixed(1)}s` : 'ok'}]`
          return [{ type: 'text', text: value.response ? `${header}\n${value.response}` : header }]
        },
      },
      async execute(args, exec) {
        return runCodexReview({
          prompt: args?.prompt,
          uncommitted: args?.uncommitted,
          base: args?.base,
          commit: args?.commit,
          model: args?.model,
          cwd: exec?.cwd || process.cwd(),
          timeoutSeconds: args?.timeoutSeconds,
          signal: exec?.signal,
          binary: opts.binary,
          spawnFn: opts.spawnFn,
        })
      },
    }),
  )
}

export async function handleCodexRpc(action, _params = {}, opts = {}) {
  try {
    if (action === 'status' || action === 'test') {
      return { ok: true, value: getCodexStatus({ binary: opts.binary, execFn: opts.execFn }) }
    }
    return { ok: false, error: { message: `Unknown codex RPC action: ${String(action)}` } }
  } catch (err) {
    return { ok: false, error: { message: err instanceof Error ? err.message : String(err) } }
  }
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerCodexTools(tCtx))

    ctx.inject(['subagents'], (sCtx) => {
      if (typeof sCtx.subagents?.registerProvider === 'function') {
        sCtx.effect(
          () => sCtx.subagents.registerProvider(createCodexSubagentProvider()),
          'ecom-codex: subagent provider',
        )
      }
    })

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-codex',
            order: 49,
            text: () =>
              [
                '## Official OpenAI Codex Connector (`codex_status`, `codex_run`, `codex_review`)',
                '- Runs directly through the signed-in official `codex` CLI (`shell: false`, zero OAuth proxies or credential scraping).',
                '- Also registers native DSH subagent provider `codex` for full-capability delegation.',
                '- Default is `sandbox: "danger-full-access"` (zero approval prompts); pass `sandbox: "read-only"` for read-only reviews or `sandbox: "workspace-write"` for auto-reviewed workspace edits. Pass `continueSession: true` for multi-turn continuity.',
              ].join('\n'),
          }),
        'ecom-codex: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (wCtx) => {
      wCtx.connection.rpc.handle('/ecom-codex', (endpoint, payload) =>
        handleCodexRpc(endpoint, payload),
      )
    })
  } else if (ctx.tools) {
    registerCodexTools(ctx)
  }
}
