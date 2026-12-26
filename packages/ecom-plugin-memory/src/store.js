import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'

export const USER_CHAR_LIMIT = 1500
export const MEMORY_CHAR_LIMIT = 2600
const MAX_CHUNKS_PER_SESSION = 200
const MAX_CHUNK_CHARS = 1500
const ZSTD_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])

const SECRET_PATTERNS = [
  { label: 'API key (sk-...)', re: /\bsk-[a-zA-Z0-9_-]{16,}/ },
  { label: 'API key (ck_...)', re: /\bck_[a-zA-Z0-9_-]{12,}/ },
  { label: 'Shopify token (shpat_...)', re: /\bshpat_[a-zA-Z0-9_-]{12,}/ },
  { label: 'GitHub token (ghp_...)', re: /\bghp_[a-zA-Z0-9]{16,}/ },
  { label: 'Meta token (EAA...)', re: /\bEAA[a-zA-Z0-9]{20,}/ },
  { label: 'Bearer token', re: /Bearer\s+[a-zA-Z0-9._-]{16,}/i },
  { label: 'Private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
]

export function getDefaultMemoryDir() {
  if (process.env.ECOM_MEMORY_DIR) {
    return path.resolve(process.env.ECOM_MEMORY_DIR)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-memory')
}

export function getDefaultSessionsRoot() {
  if (process.env.ECOM_DSH_SESSIONS_DIR) {
    return path.resolve(process.env.ECOM_DSH_SESSIONS_DIR)
  }
  return path.join(os.homedir(), '.dsh', 'sessions')
}

export function assertNoSecrets(text) {
  const input = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(input)) {
      throw new Error(`Blocked secret in memory write: detected ${pat.label}. Never store keys or tokens in memory.`)
    }
  }
}

export function redactSecrets(text) {
  let out = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    const g = new RegExp(pat.re.source, pat.re.flags.includes('g') ? pat.re.flags : `${pat.re.flags}g`)
    out = out.replace(g, '[redacted]')
  }
  return out
}

function fileInfoForTarget(memoryDir, target) {
  const key = String(target ?? '').trim().toLowerCase()
  if (key === 'user') {
    return { target: 'user', filename: 'USER.md', limit: USER_CHAR_LIMIT }
  }
  if (key === 'memory') {
    return { target: 'memory', filename: 'MEMORY.md', limit: MEMORY_CHAR_LIMIT }
  }
  throw new Error(`Invalid memory target: ${JSON.stringify(target)}. Use "user" or "memory".`)
}

function ensureMemoryDir(memoryDir) {
  const dir = memoryDir || getDefaultMemoryDir()
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function atomicWriteFile(filePath, content) {
  const dir = path.dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmpPath, content, 'utf8')
  fs.renameSync(tmpPath, filePath)
}

function formatBudgetInfo(target, content, limit) {
  const normalized = String(content ?? '')
  const chars = normalized.length
  const percent = limit > 0 ? Math.min(100, Math.round((chars / limit) * 100)) : 0
  return {
    target,
    content: normalized,
    chars,
    limit,
    percent,
    remaining: Math.max(0, limit - chars),
  }
}

export function ensureCuratedFiles(memoryDir) {
  const dir = ensureMemoryDir(memoryDir)
  for (const filename of ['USER.md', 'MEMORY.md']) {
    const p = path.join(dir, filename)
    if (!fs.existsSync(p)) {
      atomicWriteFile(p, '')
    }
  }
  return dir
}

export function readCuratedMemory(memoryDir) {
  const dir = ensureCuratedFiles(memoryDir)
  const userContent = fs.readFileSync(path.join(dir, 'USER.md'), 'utf8')
  const memoryContent = fs.readFileSync(path.join(dir, 'MEMORY.md'), 'utf8')
  return {
    memoryDir: dir,
    user: formatBudgetInfo('user', userContent, USER_CHAR_LIMIT),
    memory: formatBudgetInfo('memory', memoryContent, MEMORY_CHAR_LIMIT),
  }
}

export function writeCuratedMemory(memoryDir, target, rawContent) {
  const dir = ensureCuratedFiles(memoryDir)
  const info = fileInfoForTarget(dir, target)
  const content = String(rawContent ?? '').replace(/\r\n/g, '\n').trimEnd()
  const finalContent = content ? `${content}\n` : ''
  assertNoSecrets(finalContent)
  if (finalContent.length > info.limit) {
    throw new Error(
      `${info.filename} limit exceeded (${finalContent.length} / ${info.limit} chars). Condense or remove an older entry first.`,
    )
  }
  const filePath = path.join(dir, info.filename)
  atomicWriteFile(filePath, finalContent)
  return formatBudgetInfo(info.target, finalContent, info.limit)
}

export function mutateCuratedEntry(memoryDir, { target, action = 'add', content = '', oldText = '' } = {}) {
  const dir = ensureCuratedFiles(memoryDir)
  const info = fileInfoForTarget(dir, target)
  const filePath = path.join(dir, info.filename)
  const current = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n')
  const act = String(action || 'add').trim().toLowerCase()
  const cleanContent = String(content ?? '').trim()
  const cleanOld = String(oldText ?? '').trim()

  if (act === 'add') {
    if (!cleanContent) {
      throw new Error('Content is required when adding a memory entry.')
    }
    assertNoSecrets(cleanContent)
    const entry = cleanContent.startsWith('- ') ? cleanContent : `- ${cleanContent}`
    const existingLines = current.trim() ? current.trimEnd().split('\n') : []
    if (existingLines.some((l) => l.trim() === entry.trim())) {
      return formatBudgetInfo(info.target, current, info.limit)
    }
    const next = [...existingLines, entry].join('\n')
    return writeCuratedMemory(dir, info.target, next)
  }

  if (act === 'replace') {
    if (!cleanOld || !cleanContent) {
      throw new Error('Both oldText and content are required when replacing a memory entry.')
    }
    assertNoSecrets(cleanContent)
    if (!current.includes(cleanOld)) {
      throw new Error(`Could not find matching text in ${info.filename}: ${JSON.stringify(cleanOld.slice(0, 60))}`)
    }
    const next = current.replace(cleanOld, cleanContent)
    return writeCuratedMemory(dir, info.target, next)
  }

  if (act === 'remove') {
    const matchTarget = cleanOld || cleanContent
    if (!matchTarget) {
      throw new Error('oldText or content is required when removing a memory entry.')
    }
    const lines = current.split('\n')
    const filtered = lines.filter((line) => !line.includes(matchTarget))
    if (filtered.length === lines.length) {
      throw new Error(`Could not find matching entry in ${info.filename} to remove.`)
    }
    return writeCuratedMemory(dir, info.target, filtered.join('\n').trim())
  }

  throw new Error(`Unsupported memory action: ${JSON.stringify(action)}. Use "add", "replace", or "remove".`)
}

export function buildMemoryPromptBlock(memoryDir) {
  const data = readCuratedMemory(memoryDir)
  const userText = data.user.content.trim()
  const memoryText = data.memory.content.trim()
  if (!userText && !memoryText) {
    return [
      '## Persistent Memory (`memory_read`, `memory_write`, `memory_search`, `memory_sync_sessions`)',
      `Hot memory is ready (USER.md 0/${USER_CHAR_LIMIT} chars, MEMORY.md 0/${MEMORY_CHAR_LIMIT} chars). Save lasting preferences with \`memory_write\` and recall past chats with \`memory_search\`.`,
    ].join('\n')
  }
  const parts = [
    '## Persistent Memory (`USER.md` + `MEMORY.md`, Frozen Session Snapshot)',
  ]
  if (userText) {
    parts.push(`### USER.md (${data.user.chars}/${data.user.limit} chars)`)
    parts.push(userText)
  }
  if (memoryText) {
    parts.push(`### MEMORY.md (${data.memory.chars}/${data.memory.limit} chars)`)
    parts.push(memoryText)
  }
  parts.push('Use `memory_search` to recall past chats and saved facts without bloating context. Use `memory_write` to save durable updates.')
  return parts.join('\n')
}

function openDb(memoryDir) {
  const dir = ensureMemoryDir(memoryDir)
  const dbPath = path.join(dir, 'state.db')
  const db = new DatabaseSync(dbPath)
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS facts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scope TEXT NOT NULL,
      fact_key TEXT NOT NULL,
      value TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS facts_fts USING fts5(
      fact_id UNINDEXED,
      scope,
      fact_key,
      value
    );
    CREATE TABLE IF NOT EXISTS indexed_sessions (
      session_id TEXT PRIMARY KEY,
      file_path TEXT NOT NULL,
      mtime_ms INTEGER NOT NULL,
      size_bytes INTEGER NOT NULL,
      title TEXT,
      preset_id TEXT,
      cwd TEXT,
      created_at TEXT,
      message_count INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS session_chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      seq INTEGER NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS session_chunks_fts USING fts5(
      session_id UNINDEXED,
      role UNINDEXED,
      title,
      content
    );
  `)
  return db
}

export function withMemoryDb(memoryDir, fn) {
  const db = openDb(memoryDir)
  try {
    return fn(db)
  } finally {
    try {
      db.close()
    } catch {
      // ignore close errors
    }
  }
}

export function recordFact(memoryDir, { scope = 'global', key, value } = {}) {
  const cleanScope = String(scope || 'global').trim().toLowerCase() || 'global'
  const cleanKey = String(key ?? '').trim()
  const cleanValue = String(value ?? '').trim()
  if (!cleanKey || !cleanValue) {
    throw new Error('Both key and value are required to record a fact.')
  }
  assertNoSecrets(cleanKey)
  assertNoSecrets(cleanValue)
  const now = new Date().toISOString()

  return withMemoryDb(memoryDir, (db) => {
    const oldRows = db
      .prepare("SELECT id FROM facts WHERE scope = ? AND fact_key = ? AND status = 'active'")
      .all(cleanScope, cleanKey)
    for (const row of oldRows) {
      db.prepare("UPDATE facts SET status = 'superseded', updated_at = ? WHERE id = ?").run(now, row.id)
      db.prepare('DELETE FROM facts_fts WHERE fact_id = ?').run(String(row.id))
    }
    const res = db
      .prepare(
        "INSERT INTO facts (scope, fact_key, value, status, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, ?)",
      )
      .run(cleanScope, cleanKey, cleanValue, now, now)
    const id = Number(res.lastInsertRowid)
    db.prepare('INSERT INTO facts_fts (fact_id, scope, fact_key, value) VALUES (?, ?, ?, ?)').run(
      String(id),
      cleanScope,
      cleanKey,
      cleanValue,
    )
    return {
      id,
      scope: cleanScope,
      key: cleanKey,
      value: cleanValue,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    }
  })
}

export function listFacts(memoryDir, { scope = null, status = 'active', limit = 100 } = {}) {
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100))
  return withMemoryDb(memoryDir, (db) => {
    let rows
    if (scope && status) {
      rows = db
        .prepare('SELECT * FROM facts WHERE scope = ? AND status = ? ORDER BY updated_at DESC LIMIT ?')
        .all(String(scope).trim().toLowerCase(), String(status), safeLimit)
    } else if (status) {
      rows = db
        .prepare('SELECT * FROM facts WHERE status = ? ORDER BY updated_at DESC LIMIT ?')
        .all(String(status), safeLimit)
    } else {
      rows = db.prepare('SELECT * FROM facts ORDER BY updated_at DESC LIMIT ?').all(safeLimit)
    }
    return rows.map((r) => ({
      id: r.id,
      scope: r.scope,
      key: r.fact_key,
      value: r.value,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }))
  })
}

export function archiveFact(memoryDir, factId) {
  const id = Number(factId)
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`Invalid fact id: ${JSON.stringify(factId)}`)
  }
  const now = new Date().toISOString()
  return withMemoryDb(memoryDir, (db) => {
    db.prepare("UPDATE facts SET status = 'archived', updated_at = ? WHERE id = ?").run(now, id)
    db.prepare('DELETE FROM facts_fts WHERE fact_id = ?').run(String(id))
    return { archived: true, id }
  })
}

export function decodeZstdFrames(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer)
  if (typeof zlib.zstdDecompressSync !== 'function') {
    throw new Error('This Node runtime does not include built-in zlib.zstdDecompressSync.')
  }
  let pos = 0
  const chunks = []
  while (pos < buf.length) {
    const start = buf.indexOf(ZSTD_MAGIC, pos)
    if (start < 0) break
    const next = buf.indexOf(ZSTD_MAGIC, start + 4)
    const slice = next >= 0 ? buf.subarray(start, next) : buf.subarray(start)
    try {
      chunks.push(zlib.zstdDecompressSync(slice))
    } catch {
      // Skip a partial or corrupt trailing frame gracefully.
    }
    if (next < 0) break
    pos = next
  }
  return Buffer.concat(chunks).toString('utf8')
}

function extractTextBlocks(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text.trim())
    .filter(Boolean)
    .join('\n')
}

function parseSessionJsonl(text, fallbackId) {
  const lines = String(text ?? '').split(/\r?\n/)
  let sessionId = fallbackId
  let title = ''
  let presetId = ''
  let cwd = ''
  let createdAt = ''
  const chunks = []

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i].trim()
    if (!raw) continue
    let evt
    try {
      evt = JSON.parse(raw)
    } catch {
      continue
    }
    if (!evt || typeof evt !== 'object') continue
    if (evt.type === 'session') {
      if (evt.id) sessionId = String(evt.id)
      if (evt.cwd) cwd = String(evt.cwd)
      if (evt.createdAt) createdAt = String(evt.createdAt)
      if (evt.agentPreset) presetId = String(evt.agentPreset)
    } else if (evt.type === 'agent-preset/selected' && evt.data?.agentPreset) {
      presetId = String(evt.data.agentPreset)
    } else if (evt.type === 'session/title' && evt.data?.title) {
      title = String(evt.data.title)
    } else if (evt.type === 'user/message') {
      const txt = extractTextBlocks(evt.data?.content)
      if (txt) {
        chunks.push({ role: 'user', content: redactSecrets(txt).slice(0, MAX_CHUNK_CHARS), seq: evt.seq ?? i })
      }
    } else if (evt.type === 'assistant/message') {
      const txt = extractTextBlocks(evt.data?.message?.content)
      if (txt) {
        chunks.push({ role: 'assistant', content: redactSecrets(txt).slice(0, MAX_CHUNK_CHARS), seq: evt.seq ?? i })
      }
    } else if (evt.type === 'compaction/summary') {
      const txt = extractTextBlocks(evt.data?.summary || evt.data?.content)
      if (txt) {
        chunks.push({ role: 'summary', content: redactSecrets(txt).slice(0, MAX_CHUNK_CHARS), seq: evt.seq ?? i })
      }
    }
  }

  return {
    sessionId,
    title: title || sessionId,
    presetId,
    cwd,
    createdAt,
    chunks: chunks.slice(-MAX_CHUNKS_PER_SESSION),
  }
}

function walkSessionFiles(dir, out = []) {
  if (!dir || !fs.existsSync(dir)) return out
  let entries = []
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const e of entries) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      walkSessionFiles(p, out)
    } else if (e.name.endsWith('.jsonl.zstd') || e.name.endsWith('.jsonl')) {
      out.push(p)
    }
  }
  return out
}

export function syncDshSessions(memoryDir, sessionsRoot = getDefaultSessionsRoot()) {
  const files = walkSessionFiles(sessionsRoot)
  let indexed = 0
  let skipped = 0

  return withMemoryDb(memoryDir, (db) => {
    const getExisting = db.prepare('SELECT mtime_ms, size_bytes FROM indexed_sessions WHERE file_path = ?')
    const delChunks = db.prepare('DELETE FROM session_chunks WHERE session_id = ?')
    const delFts = db.prepare('DELETE FROM session_chunks_fts WHERE session_id = ?')
    const upsertSession = db.prepare(`
      INSERT INTO indexed_sessions (session_id, file_path, mtime_ms, size_bytes, title, preset_id, cwd, created_at, message_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        file_path = excluded.file_path,
        mtime_ms = excluded.mtime_ms,
        size_bytes = excluded.size_bytes,
        title = excluded.title,
        preset_id = excluded.preset_id,
        cwd = excluded.cwd,
        created_at = excluded.created_at,
        message_count = excluded.message_count
    `)
    const insChunk = db.prepare('INSERT INTO session_chunks (session_id, role, content, seq) VALUES (?, ?, ?, ?)')
    const insFts = db.prepare('INSERT INTO session_chunks_fts (session_id, role, title, content) VALUES (?, ?, ?, ?)')

    for (const filePath of files) {
      let stat
      try {
        stat = fs.statSync(filePath)
      } catch {
        continue
      }
      const mtimeMs = Math.floor(stat.mtimeMs)
      const sizeBytes = stat.size
      const existing = getExisting.get(filePath)
      if (existing && existing.mtime_ms === mtimeMs && existing.size_bytes === sizeBytes) {
        skipped += 1
        continue
      }

      let rawText = ''
      try {
        const buf = fs.readFileSync(filePath)
        rawText = filePath.endsWith('.zstd') ? decodeZstdFrames(buf) : buf.toString('utf8')
      } catch {
        skipped += 1
        continue
      }
      if (!rawText.trim()) {
        skipped += 1
        continue
      }

      const fallbackId = path.basename(path.dirname(filePath)) || path.basename(filePath)
      const parsed = parseSessionJsonl(rawText, fallbackId)

      db.exec('BEGIN')
      try {
        delChunks.run(parsed.sessionId)
        delFts.run(parsed.sessionId)
        upsertSession.run(
          parsed.sessionId,
          filePath,
          mtimeMs,
          sizeBytes,
          parsed.title,
          parsed.presetId,
          parsed.cwd,
          parsed.createdAt,
          parsed.chunks.length,
        )
        for (const ch of parsed.chunks) {
          insChunk.run(parsed.sessionId, ch.role, ch.content, Number(ch.seq) || 0)
          insFts.run(parsed.sessionId, ch.role, parsed.title, ch.content)
        }
        db.exec('COMMIT')
        indexed += 1
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    }

    const totalSessions = db.prepare('SELECT COUNT(*) AS cnt FROM indexed_sessions').get()?.cnt ?? 0
    const totalMessages = db.prepare('SELECT COUNT(*) AS cnt FROM session_chunks').get()?.cnt ?? 0
    return {
      indexed,
      skipped,
      totalSessions: Number(totalSessions),
      totalMessages: Number(totalMessages),
    }
  })
}

export function sanitizeFtsQuery(rawQuery) {
  const tokens = String(rawQuery ?? '')
    .replace(/[^\p{L}\p{N}_-]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 1)
    .slice(0, 12)
  if (!tokens.length) return ''
  return tokens.map((t) => `"${t.replace(/"/g, '')}"`).join(' ')
}

export function searchMemory(memoryDir, { query, scope = 'all', limit = 10 } = {}) {
  const ftsQuery = sanitizeFtsQuery(query)
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10))
  const mode = String(scope || 'all').trim().toLowerCase()
  if (!ftsQuery) {
    return { query: String(query ?? ''), facts: [], sessions: [] }
  }

  return withMemoryDb(memoryDir, (db) => {
    let facts = []
    let sessions = []

    if (mode === 'all' || mode === 'facts') {
      const rows = db
        .prepare(`
          SELECT f.id, f.scope, f.fact_key, f.value, f.updated_at,
                 snippet(facts_fts, 3, '', '', '...', 18) AS snippet
          FROM facts_fts
          JOIN facts f ON f.id = CAST(facts_fts.fact_id AS INTEGER)
          WHERE facts_fts MATCH ? AND f.status = 'active'
          LIMIT ?
        `)
        .all(ftsQuery, safeLimit)
      facts = rows.map((r) => ({
        id: r.id,
        scope: r.scope,
        key: r.fact_key,
        value: r.value,
        snippet: r.snippet || r.value,
        updatedAt: r.updated_at,
      }))
    }

    if (mode === 'all' || mode === 'sessions') {
      const rows = db
        .prepare(`
          SELECT session_chunks_fts.session_id,
                 session_chunks_fts.role,
                 session_chunks_fts.title,
                 snippet(session_chunks_fts, 3, '', '', '...', 24) AS snippet,
                 s.preset_id,
                 s.created_at
          FROM session_chunks_fts
          LEFT JOIN indexed_sessions s ON s.session_id = session_chunks_fts.session_id
          WHERE session_chunks_fts MATCH ?
          LIMIT ?
        `)
        .all(ftsQuery, safeLimit)
      sessions = rows.map((r) => ({
        sessionId: r.session_id,
        role: r.role,
        title: r.title || r.session_id,
        presetId: r.preset_id || '',
        snippet: r.snippet || '',
        createdAt: r.created_at || '',
      }))
    }

    return { query: String(query ?? ''), facts, sessions }
  })
}

export function getMemoryStats(memoryDir) {
  return withMemoryDb(memoryDir, (db) => {
    const activeFacts = db.prepare("SELECT COUNT(*) AS cnt FROM facts WHERE status = 'active'").get()?.cnt ?? 0
    const indexedSessions = db.prepare('SELECT COUNT(*) AS cnt FROM indexed_sessions').get()?.cnt ?? 0
    const indexedChunks = db.prepare('SELECT COUNT(*) AS cnt FROM session_chunks').get()?.cnt ?? 0
    return {
      activeFacts: Number(activeFacts),
      indexedSessions: Number(indexedSessions),
      indexedChunks: Number(indexedChunks),
    }
  })
}

export function getMemoryStatus(memoryDir) {
  const curated = readCuratedMemory(memoryDir)
  const stats = getMemoryStats(curated.memoryDir)
  return {
    ...curated,
    stats,
  }
}
