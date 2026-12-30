import { spawn } from 'node:child_process'
import path from 'node:path'

const DEFAULT_IDLE_TTL_MS = 15 * 60_000

function pickPermissionOutcome(options, mode) {
  const list = Array.isArray(options) ? options : []
  if (mode === 'accept-edits' || mode === 'auto') {
    const allow =
      list.find((o) => String(o?.kind || '').toLowerCase() === 'allow_once') ||
      list.find((o) => String(o?.kind || '').toLowerCase().includes('allow')) ||
      list.find((o) => /allow/i.test(String(o?.optionId || o?.name || '')))
    if (allow && allow.optionId) {
      return { outcome: { outcome: 'selected', optionId: String(allow.optionId) } }
    }
    if (list[0]?.optionId) {
      return { outcome: { outcome: 'selected', optionId: String(list[0].optionId) } }
    }
    return { outcome: { outcome: 'cancelled' } }
  }

  const deny =
    list.find((o) => String(o?.kind || '').toLowerCase().includes('reject')) ||
    list.find((o) => /reject|deny|cancel/i.test(String(o?.optionId || o?.name || '')))
  if (deny && deny.optionId) {
    return { outcome: { outcome: 'selected', optionId: String(deny.optionId) } }
  }
  return { outcome: { outcome: 'cancelled' } }
}

function extractUpdateText(update) {
  if (!update || typeof update !== 'object') return ''
  const kind = String(update.sessionUpdate || update.type || '')
  if (kind && kind !== 'agent_message_chunk' && kind !== 'message_chunk' && kind !== 'text') {
    return ''
  }
  const content = update.content
  if (typeof content === 'string') return content
  if (content && typeof content === 'object') {
    if (typeof content.text === 'string') return content.text
    if (Array.isArray(content.parts)) {
      return content.parts
        .filter((p) => p && typeof p.text === 'string')
        .map((p) => p.text)
        .join('')
    }
  }
  if (typeof update.text === 'string') return update.text
  if (typeof update.delta === 'string') return update.delta
  return ''
}

export class AcpClient {
  constructor({
    binary,
    cwd = process.cwd(),
    mode = 'plan',
    addDirs = [],
    sandbox = false,
    spawnFn = spawn,
  } = {}) {
    if (!binary) {
      throw new Error('AcpClient requires a binary path.')
    }
    this.binary = binary
    this.cwd = cwd
    this.mode = mode === 'accept-edits' || mode === 'auto' ? mode : 'plan'
    this.addDirs = Array.isArray(addDirs) ? addDirs : []
    this.sandbox = Boolean(sandbox)
    this.spawnFn = spawnFn

    this.child = null
    this.nextId = 1
    this.pending = new Map()
    this.stdoutBuf = ''
    this.stderrBuf = ''
    this.closed = false
    this.activePrompt = null
    this.serverInfo = null
    this.activeSessionId = ''
  }

  _buildArgs() {
    const args = ['acp', '--stdio']
    for (const rawDir of this.addDirs) {
      const clean = String(rawDir || '').trim()
      if (clean) {
        args.push('--add-dir', path.resolve(this.cwd || process.cwd(), clean))
      }
    }
    if (this.sandbox) {
      args.push('--sandbox')
    }
    if (this.mode === 'auto') {
      args.push('--dangerously-skip-permissions')
    }
    return args
  }

  _ensureStarted() {
    if (this.closed) {
      throw new Error('ACP client is already closed.')
    }
    if (this.child) return

    const child = this.spawnFn(this.binary, this._buildArgs(), {
      cwd: this.cwd,
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    this.child = child

    child.stdout?.on('data', (chunk) => this._onStdout(chunk))
    child.stderr?.on('data', (chunk) => {
      if (this.stderrBuf.length < 4096) {
        this.stderrBuf += String(chunk)
      }
    })
    child.on('error', (err) => {
      this._rejectAll(err instanceof Error ? err : new Error(String(err)))
      this.closed = true
    })
    child.on('close', (code) => {
      const detail = this.stderrBuf.trim().slice(0, 400)
      const err = new Error(
        `ACP server closed (exit code ${code ?? 'unknown'})${detail ? `: ${detail}` : ''}`,
      )
      this._rejectAll(err)
      this.closed = true
      this.child = null
    })
  }

  _rejectAll(err) {
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer)
      this.pending.delete(id)
      entry.reject(err)
    }
  }

  _onStdout(chunk) {
    this.stdoutBuf += String(chunk)
    let nlIdx
    while ((nlIdx = this.stdoutBuf.indexOf('\n')) >= 0) {
      const line = this.stdoutBuf.slice(0, nlIdx).trim()
      this.stdoutBuf = this.stdoutBuf.slice(nlIdx + 1)
      if (!line || !line.startsWith('{')) continue
      let msg
      try {
        msg = JSON.parse(line)
      } catch {
        continue
      }
      this._handleMessage(msg)
    }
  }

  _write(payload) {
    if (!this.child?.stdin || this.child.stdin.destroyed || this.closed) {
      throw new Error('ACP stdin is not writable.')
    }
    this.child.stdin.write(JSON.stringify(payload) + '\n')
  }

  _handleMessage(msg) {
    if (!msg || typeof msg !== 'object') return

    // Server-to-client request (e.g. permission approval prompt)
    if (msg.method && Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== null) {
      if (msg.method === 'session/request_permission' || msg.method === 'request_permission') {
        const result = pickPermissionOutcome(msg.params?.options, this.mode)
        try {
          this._write({ jsonrpc: '2.0', id: msg.id, result })
        } catch {
          // ignore write after close
        }
        return
      }
      try {
        this._write({
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32601, message: `Unsupported client method: ${msg.method}` },
        })
      } catch {
        // ignore write after close
      }
      return
    }

    // Notification
    if (msg.method) {
      if (msg.method === 'session/update' && this.activePrompt) {
        const targetSid = msg.params?.sessionId || ''
        if (!targetSid || !this.activePrompt.sessionId || targetSid === this.activePrompt.sessionId) {
          this.activePrompt.updatesCount += 1
          const text = extractUpdateText(msg.params?.update || msg.params)
          if (text) {
            this.activePrompt.chunks.push(text)
          }
        }
      }
      return
    }

    // Response to our request
    if (Object.prototype.hasOwnProperty.call(msg, 'id') && this.pending.has(msg.id)) {
      const entry = this.pending.get(msg.id)
      this.pending.delete(msg.id)
      clearTimeout(entry.timer)
      if (msg.error) {
        const errMsg = msg.error.message || JSON.stringify(msg.error)
        const err = new Error(`ACP error (${msg.error.code ?? 'unknown'}): ${errMsg}`)
        err.code = msg.error.code
        entry.reject(err)
      } else {
        entry.resolve(msg.result)
      }
    }
  }

  request(method, params = {}, { timeoutMs = 20_000, signal } = {}) {
    this._ensureStarted()
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      let onAbort
      const timer = setTimeout(() => {
        if (!this.pending.has(id)) return
        this.pending.delete(id)
        if (signal && onAbort) signal.removeEventListener('abort', onAbort)
        reject(new Error(`ACP request "${method}" timed out after ${Math.round(timeoutMs / 1000)}s.`))
      }, timeoutMs)
      if (typeof timer.unref === 'function') timer.unref()

      if (signal) {
        onAbort = () => {
          if (!this.pending.has(id)) return
          this.pending.delete(id)
          clearTimeout(timer)
          try {
            if (this.activeSessionId) {
              this._write({
                jsonrpc: '2.0',
                method: 'session/cancel',
                params: { sessionId: this.activeSessionId },
              })
            }
          } catch {
            // ignore
          }
          reject(new Error(`ACP request "${method}" was cancelled.`))
        }
        if (signal.aborted) {
          clearTimeout(timer)
          reject(new Error(`ACP request "${method}" was cancelled.`))
          return
        }
        signal.addEventListener('abort', onAbort, { once: true })
      }

      this.pending.set(id, {
        timer,
        resolve: (val) => {
          if (signal && onAbort) signal.removeEventListener('abort', onAbort)
          resolve(val)
        },
        reject: (err) => {
          if (signal && onAbort) signal.removeEventListener('abort', onAbort)
          reject(err)
        },
      })

      try {
        this._write({ jsonrpc: '2.0', id, method, params })
      } catch (err) {
        clearTimeout(timer)
        this.pending.delete(id)
        if (signal && onAbort) signal.removeEventListener('abort', onAbort)
        reject(err)
      }
    })
  }

  async initialize({ timeoutMs = 15_000 } = {}) {
    const res = await this.request(
      'initialize',
      { protocolVersion: 1, clientCapabilities: {} },
      { timeoutMs },
    )
    this.serverInfo = res
    return {
      protocolVersion: res?.protocolVersion ?? 1,
      agentInfo: res?.agentInfo || { name: 'Antigravity ACP Server', version: '' },
      agentCapabilities: res?.agentCapabilities || {},
      authMethods: Array.isArray(res?.authMethods) ? res.authMethods : [],
    }
  }

  async newSession({ cwd = this.cwd, mcpServers = [], timeoutMs = 20_000 } = {}) {
    const res = await this.request('session/new', { cwd, mcpServers }, { timeoutMs })
    const sessionId = String(res?.sessionId || '').trim()
    if (!sessionId) {
      throw new Error('ACP session/new returned no sessionId.')
    }
    this.activeSessionId = sessionId
    return {
      sessionId,
      models: res?.models || null,
      modes: res?.modes || null,
    }
  }

  async setModel({ sessionId = this.activeSessionId, modelId, timeoutMs = 10_000 } = {}) {
    const cleanModel = String(modelId || '').trim()
    if (!sessionId || !cleanModel) return { ok: false, skipped: true }
    try {
      await this.request('session/set_model', { sessionId, modelId: cleanModel }, { timeoutMs })
      return { ok: true, modelId: cleanModel }
    } catch {
      return { ok: false, skipped: true }
    }
  }

  async setMode({ sessionId = this.activeSessionId, modeId, timeoutMs = 10_000 } = {}) {
    const cleanMode = String(modeId || '').trim()
    if (!sessionId || !cleanMode) return { ok: false, skipped: true }
    try {
      await this.request('session/set_mode', { sessionId, modeId: cleanMode }, { timeoutMs })
      return { ok: true, modeId: cleanMode }
    } catch {
      return { ok: false, skipped: true }
    }
  }

  async prompt({ sessionId = this.activeSessionId, text, timeoutMs = 240_000, signal } = {}) {
    const cleanText = String(text ?? '').trim()
    if (!sessionId) {
      throw new Error('ACP prompt requires an active sessionId.')
    }
    if (!cleanText) {
      throw new Error('Provide a non-empty prompt for Antigravity ACP.')
    }
    const collector = { sessionId, chunks: [], updatesCount: 0 }
    this.activePrompt = collector
    try {
      const res = await this.request(
        'session/prompt',
        { sessionId, prompt: [{ type: 'text', text: cleanText }] },
        { timeoutMs, signal },
      )
      const collected = collector.chunks.join('').trim()
      const fallbackText =
        typeof res?.text === 'string'
          ? res.text.trim()
          : Array.isArray(res?.content)
            ? res.content
                .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
                .map((b) => b.text)
                .join('')
                .trim()
            : ''
      return {
        sessionId,
        stopReason: String(res?.stopReason || 'end_turn'),
        response: collected || fallbackText,
        updatesCount: collector.updatesCount,
      }
    } finally {
      if (this.activePrompt === collector) {
        this.activePrompt = null
      }
    }
  }

  async close() {
    if (this.closed) return
    this.closed = true
    this._rejectAll(new Error('ACP client closed.'))
    const child = this.child
    this.child = null
    if (!child) return
    try {
      child.stdin?.end()
    } catch {
      // ignore
    }
    try {
      child.kill('SIGTERM')
    } catch {
      try {
        child.kill()
      } catch {
        // ignore
      }
    }
    const forceTimer = setTimeout(() => {
      try {
        if (!child.killed) child.kill('SIGKILL')
      } catch {
        // ignore
      }
    }, 800)
    if (typeof forceTimer.unref === 'function') forceTimer.unref()
  }
}

export async function probeAgyAcp({ binary, cwd = process.cwd(), timeoutMs = 10_000, spawnFn } = {}) {
  if (!binary) {
    return { ok: false, error: 'Official agy CLI not found.' }
  }
  const client = new AcpClient({ binary, cwd, mode: 'plan', spawnFn })
  try {
    const info = await client.initialize({ timeoutMs })
    return {
      ok: true,
      agentName: info.agentInfo?.name || 'Antigravity ACP Server',
      agentVersion: info.agentInfo?.version || '',
      protocolVersion: info.protocolVersion,
      capabilities: info.agentCapabilities,
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    }
  } finally {
    await client.close()
  }
}

export class AcpSessionPool {
  constructor({ idleTtlMs = DEFAULT_IDLE_TTL_MS } = {}) {
    this.idleTtlMs = idleTtlMs
    this.entries = new Map()
  }

  async getOrCreate(key, createFn) {
    const existing = this.entries.get(key)
    if (existing && !existing.client.closed) {
      this._touch(key, existing)
      return existing
    }
    if (existing) {
      this.entries.delete(key)
    }
    const created = await createFn()
    const entry = { ...created, lastUsedAt: Date.now(), timer: null }
    this.entries.set(key, entry)
    this._touch(key, entry)
    return entry
  }

  _touch(key, entry) {
    entry.lastUsedAt = Date.now()
    if (entry.timer) clearTimeout(entry.timer)
    entry.timer = setTimeout(() => {
      this.close(key).catch(() => {})
    }, this.idleTtlMs)
    if (typeof entry.timer.unref === 'function') entry.timer.unref()
  }

  async close(key) {
    const entry = this.entries.get(key)
    if (!entry) return false
    this.entries.delete(key)
    if (entry.timer) clearTimeout(entry.timer)
    await entry.client.close()
    return true
  }

  async closeAll() {
    const keys = [...this.entries.keys()]
    await Promise.all(keys.map((k) => this.close(k)))
  }

  get size() {
    return this.entries.size
  }
}
