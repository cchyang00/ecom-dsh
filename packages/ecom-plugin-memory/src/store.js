import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'

export const USER_CHAR_LIMIT = 1500
export const MEMORY_CHAR_LIMIT = 2600
export const PROJECT_CHAR_LIMIT = 2600
export const BOT_CHAR_LIMIT = 3200
const MAX_CHUNKS_PER_SESSION = 200
const MAX_CHUNK_CHARS = 1500
const MAX_CHECKPOINT_CHARS = 1800
const ZSTD_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd])

const VALID_FACT_KINDS = new Set(['fact', 'lesson', 'playbook', 'decision', 'mistake', 'state'])

const DEFAULT_SETTINGS = {
  autoMemory: true,
  reviewEveryTurns: 6,
}

const MEMORY_CUE_RE =
  /\b(always|never|from now on|remember that|remember to|i prefer|my preference|call me|my name is|for this project|in this project|in this repo|we always|make sure you|don't do|do not do|stop doing|instead use|next time|actually use|lesson learned)\b/i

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

function sanitizeSlug(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'workspace'
}

export function projectInfoFromCwd(cwd) {
  const raw = String(cwd || process.cwd()).trim()
  const resolved = path.resolve(raw)
  const normalized = resolved.replaceAll('\\', '/').toLowerCase()
  const baseName = path.basename(resolved) || 'workspace'
  const hash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 6)
  const slug = `${sanitizeSlug(baseName)}-${hash}`
  return {
    slug,
    name: baseName,
    cwd: resolved,
  }
}

function fileInfoForTarget(target) {
  const key = String(target ?? '').trim().toLowerCase()
  if (key === 'user') {
    return { target: 'user', filename: 'USER.md', limit: USER_CHAR_LIMIT }
  }
  if (key === 'memory') {
    return { target: 'memory', filename: 'MEMORY.md', limit: MEMORY_CHAR_LIMIT }
  }
  throw new Error(`Invalid memory target: ${JSON.stringify(target)}. Use "user", "memory", or "project".`)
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

function formatBudgetInfo(target, content, limit, extras = {}) {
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
    ...extras,
  }
}

export function readMemorySettings(memoryDir) {
  const dir = ensureMemoryDir(memoryDir)
  const settingsPath = path.join(dir, 'settings.json')
  if (!fs.existsSync(settingsPath)) {
    return { ...DEFAULT_SETTINGS }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(settingsPath, 'utf8'))
    return {
      autoMemory: typeof raw.autoMemory === 'boolean' ? raw.autoMemory : DEFAULT_SETTINGS.autoMemory,
      reviewEveryTurns:
        Number.isFinite(Number(raw.reviewEveryTurns)) && Number(raw.reviewEveryTurns) >= 1
          ? Math.min(30, Math.round(Number(raw.reviewEveryTurns)))
          : DEFAULT_SETTINGS.reviewEveryTurns,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function writeMemorySettings(memoryDir, patch = {}) {
  const dir = ensureMemoryDir(memoryDir)
  const current = readMemorySettings(dir)
  const next = {
    autoMemory: typeof patch.autoMemory === 'boolean' ? patch.autoMemory : current.autoMemory,
    reviewEveryTurns:
      patch.reviewEveryTurns !== undefined && Number.isFinite(Number(patch.reviewEveryTurns))
        ? Math.max(1, Math.min(30, Math.round(Number(patch.reviewEveryTurns))))
        : current.reviewEveryTurns,
  }
  atomicWriteFile(path.join(dir, 'settings.json'), JSON.stringify(next, null, 2) + '\n')
  return next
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

function resolveProjectDir(memoryDir, cwdOrSlug) {
  const dir = ensureMemoryDir(memoryDir)
  const projectsRoot = path.join(dir, 'projects')
  fs.mkdirSync(projectsRoot, { recursive: true })
  const raw = String(cwdOrSlug || process.cwd()).trim()
  // Direct slug lookup if folder already exists and input has no path separators.
  if (raw && !raw.includes('/') && !raw.includes('\\') && !raw.includes(':')) {
    const directSlug = sanitizeSlug(raw)
    const directDir = path.join(projectsRoot, directSlug)
    if (fs.existsSync(directDir)) {
      const metaPath = path.join(directDir, 'meta.json')
      let meta = { slug: directSlug, name: directSlug, cwd: '' }
      if (fs.existsSync(metaPath)) {
        try {
          meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) }
        } catch {
          // ignore malformed meta
        }
      }
      return { projectsRoot, projectDir: directDir, meta }
    }
  }
  const info = projectInfoFromCwd(raw)
  const projectDir = path.join(projectsRoot, info.slug)
  return { projectsRoot, projectDir, meta: info }
}

export function ensureProjectMemory(memoryDir, cwdOrSlug) {
  const { projectDir, meta } = resolveProjectDir(memoryDir, cwdOrSlug)
  fs.mkdirSync(projectDir, { recursive: true })
  const filePath = path.join(projectDir, 'PROJECT.md')
  const metaPath = path.join(projectDir, 'meta.json')
  if (!fs.existsSync(filePath)) {
    atomicWriteFile(filePath, '')
  }
  let storedMeta = meta
  if (fs.existsSync(metaPath)) {
    try {
      storedMeta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) }
    } catch {
      storedMeta = meta
    }
  } else {
    storedMeta = { ...meta, updatedAt: new Date().toISOString() }
    atomicWriteFile(metaPath, JSON.stringify(storedMeta, null, 2) + '\n')
  }
  return { projectDir, filePath, metaPath, meta: storedMeta }
}

export function readProjectMemory(memoryDir, cwdOrSlug) {
  const { filePath, meta } = ensureProjectMemory(memoryDir, cwdOrSlug)
  const content = fs.readFileSync(filePath, 'utf8')
  return formatBudgetInfo('project', content, PROJECT_CHAR_LIMIT, {
    slug: meta.slug,
    name: meta.name,
    cwd: meta.cwd || '',
    updatedAt: meta.updatedAt || '',
  })
}

export function writeProjectMemory(memoryDir, cwdOrSlug, rawContent) {
  const { filePath, metaPath, meta } = ensureProjectMemory(memoryDir, cwdOrSlug)
  const content = String(rawContent ?? '').replace(/\r\n/g, '\n').trimEnd()
  const finalContent = content ? `${content}\n` : ''
  assertNoSecrets(finalContent)
  if (finalContent.length > PROJECT_CHAR_LIMIT) {
    throw new Error(
      `PROJECT.md limit exceeded (${finalContent.length} / ${PROJECT_CHAR_LIMIT} chars) for project "${meta.name}". Condense or remove an older entry first.`,
    )
  }
  atomicWriteFile(filePath, finalContent)
  const nextMeta = { ...meta, updatedAt: new Date().toISOString() }
  atomicWriteFile(metaPath, JSON.stringify(nextMeta, null, 2) + '\n')
  return formatBudgetInfo('project', finalContent, PROJECT_CHAR_LIMIT, {
    slug: nextMeta.slug,
    name: nextMeta.name,
    cwd: nextMeta.cwd || '',
    updatedAt: nextMeta.updatedAt,
  })
}

function applyEntryMutation(currentText, filename, { action = 'add', content = '', oldText = '' } = {}) {
  const current = String(currentText ?? '').replace(/\r\n/g, '\n')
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
      return current
    }
    return [...existingLines, entry].join('\n')
  }

  if (act === 'replace') {
    if (!cleanOld || !cleanContent) {
      throw new Error('Both oldText and content are required when replacing a memory entry.')
    }
    assertNoSecrets(cleanContent)
    if (!current.includes(cleanOld)) {
      throw new Error(`Could not find matching text in ${filename}: ${JSON.stringify(cleanOld.slice(0, 60))}`)
    }
    return current.replace(cleanOld, cleanContent)
  }

  if (act === 'remove') {
    const matchTarget = cleanOld || cleanContent
    if (!matchTarget) {
      throw new Error('oldText or content is required when removing a memory entry.')
    }
    const lines = current.split('\n')
    const filtered = lines.filter((line) => !line.includes(matchTarget))
    if (filtered.length === lines.length) {
      throw new Error(`Could not find matching entry in ${filename} to remove.`)
    }
    return filtered.join('\n').trim()
  }

  throw new Error(`Unsupported memory action: ${JSON.stringify(action)}. Use "add", "replace", or "remove".`)
}

export function mutateProjectEntry(memoryDir, cwdOrSlug, mutation = {}) {
  const { filePath, meta } = ensureProjectMemory(memoryDir, cwdOrSlug)
  const current = fs.readFileSync(filePath, 'utf8')
  const next = applyEntryMutation(current, `PROJECT.md (${meta.name})`, mutation)
  return writeProjectMemory(memoryDir, cwdOrSlug, next)
}

export function listProjects(memoryDir) {
  const dir = ensureMemoryDir(memoryDir)
  const projectsRoot = path.join(dir, 'projects')
  if (!fs.existsSync(projectsRoot)) return []
  const items = []
  for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const projectDir = path.join(projectsRoot, entry.name)
    const filePath = path.join(projectDir, 'PROJECT.md')
    const metaPath = path.join(projectDir, 'meta.json')
    let meta = { slug: entry.name, name: entry.name, cwd: '', updatedAt: '' }
    if (fs.existsSync(metaPath)) {
      try {
        meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) }
      } catch {
        // ignore malformed meta
      }
    }
    const content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''
    items.push({
      slug: meta.slug || entry.name,
      name: meta.name || entry.name,
      cwd: meta.cwd || '',
      updatedAt: meta.updatedAt || '',
      chars: content.length,
      limit: PROJECT_CHAR_LIMIT,
      percent: Math.min(100, Math.round((content.length / PROJECT_CHAR_LIMIT) * 100)),
    })
  }
  return items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

function normalizeFactKind(kind) {
  const cleaned = String(kind ?? 'fact').trim().toLowerCase()
  return VALID_FACT_KINDS.has(cleaned) ? cleaned : 'fact'
}

function resolveBotMemoryDir(memoryDir, botId) {
  const dir = ensureMemoryDir(memoryDir)
  const botsRoot = path.join(dir, 'bots')
  fs.mkdirSync(botsRoot, { recursive: true })
  const cleanId = sanitizeSlug(botId)
  if (!cleanId) {
    throw new Error('A valid botId is required for bot memory.')
  }
  return {
    botsRoot,
    botId: cleanId,
    botDir: path.join(botsRoot, cleanId),
  }
}

export function ensureBotMemory(memoryDir, botId, botName = '') {
  const { botId: cleanId, botDir } = resolveBotMemoryDir(memoryDir, botId)
  fs.mkdirSync(botDir, { recursive: true })
  const filePath = path.join(botDir, 'BOT.md')
  const metaPath = path.join(botDir, 'meta.json')
  if (!fs.existsSync(filePath)) {
    atomicWriteFile(filePath, '')
  }
  let meta = {
    botId: cleanId,
    name: String(botName || cleanId).trim() || cleanId,
    updatedAt: new Date().toISOString(),
  }
  if (fs.existsSync(metaPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
      meta = {
        ...meta,
        ...existing,
        botId: cleanId,
        name: String(botName || existing.name || cleanId).trim() || cleanId,
      }
    } catch {
      // ignore malformed meta
    }
  } else {
    atomicWriteFile(metaPath, JSON.stringify(meta, null, 2) + '\n')
  }
  return { botDir, filePath, metaPath, meta }
}

export function readBotMemory(memoryDir, botId, botName = '') {
  const { filePath, meta } = ensureBotMemory(memoryDir, botId, botName)
  const content = fs.readFileSync(filePath, 'utf8')
  return formatBudgetInfo('bot', content, BOT_CHAR_LIMIT, {
    botId: meta.botId,
    name: meta.name,
    updatedAt: meta.updatedAt || '',
  })
}

export function writeBotMemory(memoryDir, botId, rawContent, botName = '') {
  const { filePath, metaPath, meta } = ensureBotMemory(memoryDir, botId, botName)
  const content = String(rawContent ?? '').replace(/\r\n/g, '\n').trimEnd()
  const finalContent = content ? `${content}\n` : ''
  assertNoSecrets(finalContent)
  if (finalContent.length > BOT_CHAR_LIMIT) {
    throw new Error(
      `BOT.md limit exceeded (${finalContent.length} / ${BOT_CHAR_LIMIT} chars) for bot "${meta.name}". Condense or remove an older entry first.`,
    )
  }
  atomicWriteFile(filePath, finalContent)
  const nextMeta = {
    ...meta,
    botId: meta.botId,
    name: String(botName || meta.name || meta.botId).trim() || meta.botId,
    updatedAt: new Date().toISOString(),
  }
  atomicWriteFile(metaPath, JSON.stringify(nextMeta, null, 2) + '\n')
  return formatBudgetInfo('bot', finalContent, BOT_CHAR_LIMIT, {
    botId: nextMeta.botId,
    name: nextMeta.name,
    updatedAt: nextMeta.updatedAt,
  })
}

export function mutateBotEntry(memoryDir, botId, mutation = {}, botName = '') {
  const { filePath, meta } = ensureBotMemory(memoryDir, botId, botName)
  const current = fs.readFileSync(filePath, 'utf8')
  const next = applyEntryMutation(current, `BOT.md (${meta.botId})`, mutation)
  return writeBotMemory(memoryDir, meta.botId, next, botName || meta.name)
}

export function listBotMemories(memoryDir) {
  const dir = ensureMemoryDir(memoryDir)
  const botsRoot = path.join(dir, 'bots')
  if (!fs.existsSync(botsRoot)) return []
  const items = []
  for (const entry of fs.readdirSync(botsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const botDir = path.join(botsRoot, entry.name)
    const filePath = path.join(botDir, 'BOT.md')
    const metaPath = path.join(botDir, 'meta.json')
    let meta = { botId: entry.name, name: entry.name, updatedAt: '' }
    if (fs.existsSync(metaPath)) {
      try {
        meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) }
      } catch {
        // ignore malformed meta
      }
    }
    const content = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''
    items.push({
      botId: meta.botId || entry.name,
      name: meta.name || entry.name,
      updatedAt: meta.updatedAt || '',
      chars: content.length,
      limit: BOT_CHAR_LIMIT,
      percent: Math.min(100, Math.round((content.length / BOT_CHAR_LIMIT) * 100)),
    })
  }
  return items.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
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
  const info = fileInfoForTarget(target)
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
  const info = fileInfoForTarget(target)
  const filePath = path.join(dir, info.filename)
  const current = fs.readFileSync(filePath, 'utf8')
  const next = applyEntryMutation(current, info.filename, { action, content, oldText })
  return writeCuratedMemory(dir, info.target, next)
}

export function shouldNudgeAutoMemory({
  userTurnsSinceReview = 0,
  wroteMemoryThisTurn = false,
  lastUserText = '',
  reviewEveryTurns = DEFAULT_SETTINGS.reviewEveryTurns,
  compactedSinceReview = false,
  hadToolErrorThisTurn = false,
  isBotSession = false,
} = {}) {
  if (wroteMemoryThisTurn) {
    return { shouldNudge: false, reason: 'already-wrote' }
  }
  if (compactedSinceReview) {
    return { shouldNudge: true, reason: 'post-compaction' }
  }
  const text = String(lastUserText || '').trim()
  if (text.length >= 16 && MEMORY_CUE_RE.test(text)) {
    return { shouldNudge: true, reason: 'preference-or-decision' }
  }
  if (hadToolErrorThisTurn && isBotSession) {
    return { shouldNudge: true, reason: 'error-lesson' }
  }
  if (Number(userTurnsSinceReview) >= Number(reviewEveryTurns || DEFAULT_SETTINGS.reviewEveryTurns)) {
    return { shouldNudge: true, reason: 'periodic-review' }
  }
  return { shouldNudge: false, reason: 'none' }
}

export function buildMemoryPromptBlock(memoryDir, { cwd = null, botId = null, botName = '', autoMemory = null } = {}) {
  const data = readCuratedMemory(memoryDir)
  const settings = readMemorySettings(memoryDir)
  const autoOn = typeof autoMemory === 'boolean' ? autoMemory : settings.autoMemory
  const project = cwd ? readProjectMemory(memoryDir, cwd) : null
  const cleanBotId = botId ? sanitizeSlug(botId) : ''
  const botMem = cleanBotId ? readBotMemory(memoryDir, cleanBotId, botName) : null
  const botFacts = cleanBotId
    ? listFacts(memoryDir, { scope: `bot:${cleanBotId}`, status: 'active', limit: 10 })
    : []
  const botCheckpoints = cleanBotId
    ? listBotCheckpoints(memoryDir, { botId: cleanBotId, limit: 3 })
    : []

  const parts = [
    '## Persistent Memory (Global Basic + Active Project + Deep Bot Memory, Frozen Session Snapshot)',
  ]

  const userText = data.user.content.trim()
  const memoryText = data.memory.content.trim()
  const projectText = project ? project.content.trim() : ''

  if (userText) {
    parts.push(`### Global User Profile: USER.md (${data.user.chars}/${data.user.limit} chars)`)
    parts.push(userText)
  }
  if (memoryText) {
    parts.push(`### Global Basic Memory: MEMORY.md (${data.memory.chars}/${data.memory.limit} chars)`)
    parts.push(memoryText)
  }
  if (project) {
    parts.push(`### Project Memory: ${project.name} (${project.chars}/${project.limit} chars, scope \`${project.slug}\`)`)
    if (projectText) {
      parts.push(projectText)
    } else {
      parts.push('(No project-specific notes saved yet.)')
    }
  }
  if (botMem) {
    const botText = botMem.content.trim()
    parts.push(`### Deep Bot Memory: ${botMem.name || botMem.botId} (${botMem.chars}/${botMem.limit} chars, scope \`bot:${botMem.botId}\`)`)
    if (botText) {
      parts.push(botText)
    } else {
      parts.push('(No bot-specific lessons saved yet.)')
    }
    if (botFacts.length > 0) {
      parts.push('### Bot Active Lessons & Rules')
      for (const f of botFacts) {
        parts.push(`- [${f.kind || 'fact'}] ${f.key}: ${f.value}`)
      }
    }
    if (botCheckpoints.length > 0) {
      parts.push(`### Forever-Chat Compaction Trail (Last ${botCheckpoints.length} Chapters)`)
      for (const cp of botCheckpoints) {
        const dateLabel = String(cp.createdAt || '').slice(0, 10) || 'chapter'
        const excerpt = String(cp.summary || '').replace(/\s+/g, ' ').trim().slice(0, 380)
        parts.push(`- [${dateLabel}] ${excerpt}${String(cp.summary || '').length > 380 ? '...' : ''}`)
      }
    }
  }

  const autoLines = autoOn
    ? [
        '### Natural Memory Capture (Automatic)',
        'Learn naturally during conversations without interrupting or asking permission for obvious durable details:',
        '- Standing personal preferences, tone, or habits -> `memory_write(target: "user")`',
        '- Global facts, tools, or rules useful across every project -> `memory_write(target: "memory")`',
        `- Architecture, goals, decisions, or quirks specific to **${project ? project.name : 'the current workspace'}** -> \`memory_write(target: "project")\``,
        ...(botMem
          ? [
              `- Bot-specific lessons, proven steps, mistakes to avoid, and active forever-chat goals for **${botMem.name || botMem.botId}** -> \`memory_write(target: "bot")\` or \`memory_write(target: "fact", scope: "bot:${botMem.botId}", kind: "lesson|playbook|mistake|state")\``,
            ]
          : []),
        '- Never save secrets, tokens, passwords, or one-off chatter. Condense with `replace` when near a cap.',
        '- Use `memory_search` anytime to recall earlier pre-compaction chapters, past chats, or older lessons.',
      ]
    : ['Use `memory_search` to recall past chats or pre-compaction chapters, and `memory_write` only when asked to save a note.']

  parts.push(autoLines.join('\n'))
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
      kind TEXT NOT NULL DEFAULT 'fact',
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
    CREATE TABLE IF NOT EXISTS bot_checkpoints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bot_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      compaction_id TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      token_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS bot_checkpoints_fts USING fts5(
      checkpoint_id UNINDEXED,
      bot_id,
      session_id UNINDEXED,
      summary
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
  const factCols = db.prepare('PRAGMA table_info(facts)').all()
  if (!factCols.some((c) => c.name === 'kind')) {
    db.exec("ALTER TABLE facts ADD COLUMN kind TEXT NOT NULL DEFAULT 'fact'")
  }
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

export function recordFact(memoryDir, { scope = 'global', key, value, kind = 'fact' } = {}) {
  const cleanScope = String(scope || 'global').trim().toLowerCase() || 'global'
  const cleanKey = String(key ?? '').trim()
  const cleanValue = String(value ?? '').trim()
  const cleanKind = normalizeFactKind(kind)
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
        "INSERT INTO facts (scope, fact_key, value, kind, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'active', ?, ?)",
      )
      .run(cleanScope, cleanKey, cleanValue, cleanKind, now, now)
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
      kind: cleanKind,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    }
  })
}

export function listFacts(memoryDir, { scope = null, status = 'active', kind = null, limit = 100 } = {}) {
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100))
  const cleanScope = scope ? String(scope).trim().toLowerCase() : null
  const cleanKind = kind ? normalizeFactKind(kind) : null
  return withMemoryDb(memoryDir, (db) => {
    const where = []
    const params = []
    if (cleanScope) {
      where.push('scope = ?')
      params.push(cleanScope)
    }
    if (status) {
      where.push('status = ?')
      params.push(String(status))
    }
    if (cleanKind) {
      where.push('kind = ?')
      params.push(cleanKind)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const rows = db
      .prepare(`SELECT * FROM facts ${whereSql} ORDER BY updated_at DESC LIMIT ?`)
      .all(...params, safeLimit)
    return rows.map((r) => ({
      id: r.id,
      scope: r.scope,
      key: r.fact_key,
      value: r.value,
      kind: r.kind || 'fact',
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }))
  })
}

function cleanCheckpointSummary(summary) {
  return redactSecrets(
    String(summary ?? '')
      .replace(/<\/?compacted-summary>/gi, '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  ).slice(0, MAX_CHECKPOINT_CHARS)
}

export function recordCompactionCheckpoint(
  memoryDir,
  { botId = '_general', sessionId = '', compactionId = '', summary = '', tokenCount = 0 } = {},
) {
  const cleanedSummary = cleanCheckpointSummary(summary)
  if (!cleanedSummary) return null
  const rawBot = String(botId || '_general').trim().toLowerCase()
  const cleanBotId = rawBot === '_general' ? '_general' : sanitizeSlug(rawBot)
  const cleanSessionId = String(sessionId || '').trim()
  const cleanCompactionId = String(compactionId || '').trim()
  const safeTokens = Math.max(0, Math.round(Number(tokenCount) || 0))
  const now = new Date().toISOString()

  return withMemoryDb(memoryDir, (db) => {
    if (cleanCompactionId) {
      const existing = db
        .prepare('SELECT * FROM bot_checkpoints WHERE compaction_id = ? LIMIT 1')
        .get(cleanCompactionId)
      if (existing) {
        return {
          id: existing.id,
          botId: existing.bot_id,
          sessionId: existing.session_id,
          compactionId: existing.compaction_id,
          summary: existing.summary,
          tokenCount: Number(existing.token_count) || 0,
          createdAt: existing.created_at,
        }
      }
    }
    const res = db
      .prepare(
        'INSERT INTO bot_checkpoints (bot_id, session_id, compaction_id, summary, token_count, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(cleanBotId, cleanSessionId, cleanCompactionId, cleanedSummary, safeTokens, now)
    const id = Number(res.lastInsertRowid)
    db.prepare(
      'INSERT INTO bot_checkpoints_fts (checkpoint_id, bot_id, session_id, summary) VALUES (?, ?, ?, ?)',
    ).run(String(id), cleanBotId, cleanSessionId, cleanedSummary)
    return {
      id,
      botId: cleanBotId,
      sessionId: cleanSessionId,
      compactionId: cleanCompactionId,
      summary: cleanedSummary,
      tokenCount: safeTokens,
      createdAt: now,
    }
  })
}

export function listBotCheckpoints(memoryDir, { botId = null, sessionId = null, limit = 5 } = {}) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 5))
  const cleanBotId = botId
    ? String(botId).trim().toLowerCase() === '_general'
      ? '_general'
      : sanitizeSlug(botId)
    : null
  const cleanSessionId = sessionId ? String(sessionId).trim() : null
  return withMemoryDb(memoryDir, (db) => {
    const where = []
    const params = []
    if (cleanBotId) {
      where.push('bot_id = ?')
      params.push(cleanBotId)
    }
    if (cleanSessionId) {
      where.push('session_id = ?')
      params.push(cleanSessionId)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const rows = db
      .prepare(`SELECT * FROM bot_checkpoints ${whereSql} ORDER BY id DESC LIMIT ?`)
      .all(...params, safeLimit)
    return rows.map((r) => ({
      id: r.id,
      botId: r.bot_id,
      sessionId: r.session_id,
      compactionId: r.compaction_id || '',
      summary: r.summary,
      tokenCount: Number(r.token_count) || 0,
      createdAt: r.created_at,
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

export function searchMemory(memoryDir, { query, scope = 'all', limit = 10, projectSlug = null, botId = null } = {}) {
  const ftsQuery = sanitizeFtsQuery(query)
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10))
  const mode = String(scope || 'all').trim().toLowerCase()
  const filterSlug = projectSlug ? sanitizeSlug(projectSlug) : null
  const filterBot = botId ? sanitizeSlug(botId) : null
  if (!ftsQuery) {
    return { query: String(query ?? ''), facts: [], sessions: [], checkpoints: [] }
  }

  return withMemoryDb(memoryDir, (db) => {
    let facts = []
    let sessions = []
    let checkpoints = []

    if (mode === 'all' || mode === 'facts' || mode === 'bot') {
      const rows = db
        .prepare(`
          SELECT f.id, f.scope, f.fact_key, f.value, f.kind, f.updated_at,
                 snippet(facts_fts, 3, '', '', '...', 18) AS snippet
          FROM facts_fts
          JOIN facts f ON f.id = CAST(facts_fts.fact_id AS INTEGER)
          WHERE facts_fts MATCH ? AND f.status = 'active'
          LIMIT ?
        `)
        .all(ftsQuery, filterSlug || filterBot || mode === 'bot' ? safeLimit * 3 : safeLimit)
      facts = rows
        .filter((r) => {
          if (filterSlug && r.scope !== `project:${filterSlug}` && r.scope !== filterSlug) return false
          if (filterBot && r.scope !== `bot:${filterBot}` && r.scope !== filterBot) return false
          if (mode === 'bot' && !filterBot && !String(r.scope || '').startsWith('bot:')) return false
          return true
        })
        .slice(0, safeLimit)
        .map((r) => ({
          id: r.id,
          scope: r.scope,
          key: r.fact_key,
          value: r.value,
          kind: r.kind || 'fact',
          snippet: r.snippet || r.value,
          updatedAt: r.updated_at,
        }))
    }

    if (mode === 'all' || mode === 'sessions' || mode === 'bot') {
      const rows = db
        .prepare(`
          SELECT session_chunks_fts.session_id,
                 session_chunks_fts.role,
                 session_chunks_fts.title,
                 snippet(session_chunks_fts, 3, '', '', '...', 24) AS snippet,
                 s.preset_id,
                 s.cwd,
                 s.created_at
          FROM session_chunks_fts
          LEFT JOIN indexed_sessions s ON s.session_id = session_chunks_fts.session_id
          WHERE session_chunks_fts MATCH ?
          LIMIT ?
        `)
        .all(ftsQuery, filterSlug || filterBot ? safeLimit * 3 : safeLimit)
      sessions = rows
        .filter((r) => {
          if (filterSlug && !(r.cwd && projectInfoFromCwd(r.cwd).slug === filterSlug)) return false
          if (filterBot && r.preset_id !== `bot-${filterBot}`) return false
          if (mode === 'bot' && !filterBot && !String(r.preset_id || '').startsWith('bot-')) return false
          return true
        })
        .slice(0, safeLimit)
        .map((r) => ({
          sessionId: r.session_id,
          role: r.role,
          title: r.title || r.session_id,
          presetId: r.preset_id || '',
          cwd: r.cwd || '',
          snippet: r.snippet || '',
          createdAt: r.created_at || '',
        }))
    }

    if (mode === 'all' || mode === 'checkpoints' || mode === 'bot') {
      const rows = db
        .prepare(`
          SELECT c.id, c.bot_id, c.session_id, c.summary, c.token_count, c.created_at,
                 snippet(bot_checkpoints_fts, 3, '', '', '...', 24) AS snippet
          FROM bot_checkpoints_fts
          JOIN bot_checkpoints c ON c.id = CAST(bot_checkpoints_fts.checkpoint_id AS INTEGER)
          WHERE bot_checkpoints_fts MATCH ?
          LIMIT ?
        `)
        .all(ftsQuery, filterBot ? safeLimit * 3 : safeLimit)
      checkpoints = rows
        .filter((r) => {
          if (filterBot && r.bot_id !== filterBot) return false
          return true
        })
        .slice(0, safeLimit)
        .map((r) => ({
          id: r.id,
          botId: r.bot_id,
          sessionId: r.session_id,
          summary: r.summary,
          snippet: r.snippet || r.summary.slice(0, 180),
          tokenCount: Number(r.token_count) || 0,
          createdAt: r.created_at,
        }))
    }

    return { query: String(query ?? ''), facts, sessions, checkpoints }
  })
}

export function getMemoryStats(memoryDir) {
  return withMemoryDb(memoryDir, (db) => {
    const activeFacts = db.prepare("SELECT COUNT(*) AS cnt FROM facts WHERE status = 'active'").get()?.cnt ?? 0
    const indexedSessions = db.prepare('SELECT COUNT(*) AS cnt FROM indexed_sessions').get()?.cnt ?? 0
    const indexedChunks = db.prepare('SELECT COUNT(*) AS cnt FROM session_chunks').get()?.cnt ?? 0
    const botCheckpoints = db.prepare('SELECT COUNT(*) AS cnt FROM bot_checkpoints').get()?.cnt ?? 0
    return {
      activeFacts: Number(activeFacts),
      indexedSessions: Number(indexedSessions),
      indexedChunks: Number(indexedChunks),
      botCheckpoints: Number(botCheckpoints),
    }
  })
}

export function getMemoryStatus(memoryDir, { cwd = null, projectSlug = null, botId = null } = {}) {
  const curated = readCuratedMemory(memoryDir)
  const settings = readMemorySettings(curated.memoryDir)
  const stats = getMemoryStats(curated.memoryDir)
  const targetProject = projectSlug || cwd || process.cwd()
  const activeProject = readProjectMemory(curated.memoryDir, targetProject)
  const projects = listProjects(curated.memoryDir)
  const bots = listBotMemories(curated.memoryDir)
  const targetBotId = botId ? sanitizeSlug(botId) : bots[0]?.botId || ''
  const activeBot = targetBotId ? readBotMemory(curated.memoryDir, targetBotId) : null
  const botCheckpoints = activeBot
    ? listBotCheckpoints(curated.memoryDir, { botId: activeBot.botId, limit: 8 })
    : []
  const botFacts = activeBot
    ? listFacts(curated.memoryDir, { scope: `bot:${activeBot.botId}`, status: 'active', limit: 30 })
    : []
  return {
    ...curated,
    settings,
    activeProject,
    projects,
    activeBot,
    bots,
    botCheckpoints,
    botFacts,
    stats,
  }
}
