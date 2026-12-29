import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PRESET_AVATARS_DIR = path.join(PACKAGE_ROOT, 'assets', 'avatars')
const MAX_CUSTOM_AVATAR_BYTES = 512 * 1024

export function getUserBotsDir(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_USER_BOTS_DIR) return path.resolve(process.env.ECOM_USER_BOTS_DIR)
  return path.join(os.homedir(), '.dsh', 'ecom-bots')
}

export function getProjectLinksFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_PROJECT_BOTS_FILE) return path.resolve(process.env.ECOM_PROJECT_BOTS_FILE)
  return path.join(getUserBotsDir(), 'projects.json')
}

export function normalizeProjectKey(projectPath) {
  const abs = path.resolve(String(projectPath || '').trim())
  return process.platform === 'win32' ? abs.toLowerCase() : abs
}

function readLinksStore(linksFile = null) {
  const file = getProjectLinksFile(linksFile)
  try {
    if (!fs.existsSync(file)) return { projects: {}, globalPlaybooks: [] }
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return {
      projects: parsed?.projects && typeof parsed.projects === 'object' ? parsed.projects : {},
      globalPlaybooks: Array.isArray(parsed?.globalPlaybooks) ? parsed.globalPlaybooks : [],
    }
  } catch {
    return { projects: {}, globalPlaybooks: [] }
  }
}

function writeLinksStore(data, linksFile = null) {
  const file = getProjectLinksFile(linksFile)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

export function listAllProjectAttachments({ linksFile = null } = {}) {
  return readLinksStore(linksFile).projects
}

export function getProjectRecord({ projectPath, linksFile = null } = {}) {
  if (!projectPath) return { projectPath: '', attachedBotIds: [], playbooks: [] }
  const abs = path.resolve(String(projectPath))
  const key = normalizeProjectKey(abs)
  const store = readLinksStore(linksFile)
  const rec = store.projects[key] || {}
  return {
    projectPath: rec.projectPath || abs,
    attachedBotIds: Array.isArray(rec.attachedBotIds) ? rec.attachedBotIds : [],
    playbooks: Array.isArray(rec.playbooks) ? rec.playbooks : [],
  }
}

export function setProjectBotAttachment({ projectPath, botId, attached = true, linksFile = null } = {}) {
  if (!projectPath) throw new Error('projectPath is required.')
  const id = sanitizeSlug(botId)
  const abs = path.resolve(String(projectPath))
  const key = normalizeProjectKey(abs)
  const store = readLinksStore(linksFile)
  const prev = store.projects[key] || { projectPath: abs, attachedBotIds: [], playbooks: [] }
  const list = new Set(Array.isArray(prev.attachedBotIds) ? prev.attachedBotIds : [])
  if (attached) list.add(id)
  else list.delete(id)
  store.projects[key] = {
    projectPath: abs,
    attachedBotIds: [...list].sort(),
    playbooks: Array.isArray(prev.playbooks) ? prev.playbooks : [],
  }
  writeLinksStore(store, linksFile)
  return {
    ok: true,
    projectPath: abs,
    botId: id,
    attached: Boolean(attached),
    attachedBotIds: store.projects[key].attachedBotIds,
  }
}

export function listTeamPlaybooks({ projectPath = '', linksFile = null } = {}) {
  const store = readLinksStore(linksFile)
  if (!projectPath) {
    return {
      ok: true,
      scope: 'global',
      playbooks: store.globalPlaybooks,
    }
  }
  const key = normalizeProjectKey(projectPath)
  const rec = store.projects[key]
  const projPlaybooks = Array.isArray(rec?.playbooks) ? rec.playbooks : []
  return {
    ok: true,
    scope: 'project',
    projectPath: path.resolve(String(projectPath)),
    playbooks: [
      ...projPlaybooks.map((p) => ({ ...p, scope: 'project' })),
      ...store.globalPlaybooks.map((p) => ({ ...p, scope: 'global' })),
    ],
  }
}

export function saveTeamPlaybook({
  projectPath = '',
  id,
  name,
  description = '',
  assignments = [],
  reviewBy = '',
  linksFile = null,
} = {}) {
  const cleanName = String(name || '').trim()
  if (!cleanName) throw new Error('Playbook name is required.')
  const slug = sanitizeSlug(id || cleanName)
  const cleanAssignments = (Array.isArray(assignments) ? assignments : [])
    .filter((a) => a && a.botId && a.task)
    .map((a) => ({
      botId: sanitizeSlug(a.botId),
      task: String(a.task).trim(),
      ...(a.outputPath ? { outputPath: String(a.outputPath).trim() } : {}),
    }))
  if (cleanAssignments.length === 0) {
    throw new Error('Playbook must include at least one bot assignment.')
  }
  const entry = {
    id: slug,
    name: cleanName.slice(0, 80),
    description: String(description || '').trim().slice(0, 240),
    assignments: cleanAssignments,
    reviewBy: reviewBy ? sanitizeSlug(reviewBy) : '',
    updatedAt: new Date().toISOString(),
  }

  const store = readLinksStore(linksFile)
  if (projectPath) {
    const abs = path.resolve(String(projectPath))
    const key = normalizeProjectKey(abs)
    const prev = store.projects[key] || { projectPath: abs, attachedBotIds: [], playbooks: [] }
    const list = Array.isArray(prev.playbooks) ? prev.playbooks.filter((p) => p.id !== slug) : []
    list.unshift(entry)
    store.projects[key] = { ...prev, projectPath: abs, playbooks: list }
  } else {
    store.globalPlaybooks = store.globalPlaybooks.filter((p) => p.id !== slug)
    store.globalPlaybooks.unshift(entry)
  }
  writeLinksStore(store, linksFile)
  return { ok: true, scope: projectPath ? 'project' : 'global', playbook: entry }
}
const AVATAR_LABELS = {
  builder: 'Spark',
  researcher: 'Pip',
  strategist: 'Sunny',
  writer: 'Boba',
  operator: 'Sprout',
  assistant: 'Mochi',
  cocoa: 'Cocoa',
  astro: 'Astro',
  pixel: 'Pixel',
  pebble: 'Pebble',
  clover: 'Clover',
  cloud: 'Cloud',
}
const AVATAR_ORDER = [
  'builder',
  'researcher',
  'strategist',
  'writer',
  'operator',
  'assistant',
  'cocoa',
  'astro',
  'pixel',
  'pebble',
  'clover',
  'cloud',
]
let cachedPresetAvatars = null

function mimeForExt(ext) {
  const e = String(ext || '').toLowerCase()
  if (e === '.png') return 'image/png'
  if (e === '.jpg' || e === '.jpeg') return 'image/jpeg'
  if (e === '.webp') return 'image/webp'
  return null
}

function fileToDataUrl(absPath) {
  try {
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) return null
    const mime = mimeForExt(path.extname(absPath))
    if (!mime) return null
    const b64 = fs.readFileSync(absPath).toString('base64')
    return `data:${mime};base64,${b64}`
  } catch {
    return null
  }
}

export function listPresetAvatars({ refresh = false } = {}) {
  if (cachedPresetAvatars && !refresh) return cachedPresetAvatars
  if (!fs.existsSync(PRESET_AVATARS_DIR) || !fs.statSync(PRESET_AVATARS_DIR).isDirectory()) {
    return []
  }
  const order = AVATAR_ORDER
  const items = []
  for (const entry of fs.readdirSync(PRESET_AVATARS_DIR).sort()) {
    const ext = path.extname(entry).toLowerCase()
    if (!mimeForExt(ext)) continue
    const slug = path.basename(entry, ext).toLowerCase()
    const dataUrl = fileToDataUrl(path.join(PRESET_AVATARS_DIR, entry))
    if (!dataUrl) continue
    items.push({
      id: `preset:${slug}`,
      slug,
      label: AVATAR_LABELS[slug] || slug.charAt(0).toUpperCase() + slug.slice(1),
      dataUrl,
    })
  }
  items.sort((a, b) => {
    const ia = order.indexOf(a.slug)
    const ib = order.indexOf(b.slug)
    return (ia >= 0 ? ia : 99) - (ib >= 0 ? ib : 99) || a.slug.localeCompare(b.slug)
  })
  cachedPresetAvatars = items
  return items
}

export function resolveBotAvatarDataUrl(botDir, avatarSpec) {
  const spec = String(avatarSpec ?? '').trim()
  if (spec.startsWith('preset:')) {
    const slug = spec.slice(7).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '')
    if (slug) {
      const hit = listPresetAvatars().find((a) => a.slug === slug)
      if (hit) return hit.dataUrl
    }
  }
  if (spec && !spec.includes('..') && !path.isAbsolute(spec)) {
    try {
      const customPath = resolveInside(botDir, spec)
      const url = fileToDataUrl(customPath)
      if (url) return url
    } catch {
      // fall through
    }
  }
  for (const candidate of ['avatar.png', 'avatar.webp', 'avatar.jpg']) {
    const url = fileToDataUrl(path.join(botDir, candidate))
    if (url) return url
  }
  return null
}

export function saveCustomBotAvatar(botDir, dataUrl) {
  const m = String(dataUrl ?? '').match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=\s]+)$/)
  if (!m) {
    throw new Error('Custom avatar must be a PNG, JPEG, or WebP data URL.')
  }
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
  const buf = Buffer.from(m[2].replace(/\s+/g, ''), 'base64')
  if (buf.length === 0 || buf.length > MAX_CUSTOM_AVATAR_BYTES) {
    throw new Error('Custom avatar must be smaller than 512 KB.')
  }
  for (const old of ['avatar.png', 'avatar.jpg', 'avatar.webp']) {
    const p = path.join(botDir, old)
    if (fs.existsSync(p)) fs.rmSync(p, { force: true })
  }
  const filename = `avatar.${ext}`
  fs.writeFileSync(path.join(botDir, filename), buf)
  return filename
}

export function pickPresetAvatar({ name = '', tagline = '', description = '', existingAvatars = [] } = {}) {
  const hay = `${name} ${tagline} ${description}`.toLowerCase()
  let preferred = 'preset:assistant'
  if (/(research|scout|find|search|scrape|trend|spy|audit|analy)/.test(hay)) preferred = 'preset:researcher'
  else if (/(strateg|plan|growth|ads|media|buy|scale|finance|pricing|launch|funnel)/.test(hay)) preferred = 'preset:strategist'
  else if (/(write|copy|script|content|email|blog|story|hook|creative|draft)/.test(hay)) preferred = 'preset:writer'
  else if (/(ops|operator|support|ticket|order|fulfill|ship|track|qa|validat|check|admin)/.test(hay)) preferred = 'preset:operator'
  else if (/(build|code|dev|harness|plugin|tool|workflow|engineer|architect|setup)/.test(hay)) preferred = 'preset:builder'
  else if (/(audio|music|voice|podcast|chat|cozy|cafe|brand)/.test(hay)) preferred = 'preset:cocoa'
  else if (/(space|future|vision|ai|model|data|lab)/.test(hay)) preferred = 'preset:astro'
  else if (/(design|pixel|video|social|thumb|art|visual|creative)/.test(hay)) preferred = 'preset:pixel'
  else if (/(travel|ship|log|delivery|map|route|explore)/.test(hay)) preferred = 'preset:pebble'
  else if (/(grow|health|care|seo|garden|organic|eco)/.test(hay)) preferred = 'preset:clover'
  else if (/(cloud|note|memory|sync|calm|inbox|remind)/.test(hay)) preferred = 'preset:cloud'

  const used = new Set(
    (Array.isArray(existingAvatars) ? existingAvatars : [])
      .map((a) => String(a ?? '').trim().toLowerCase())
      .filter((a) => a.startsWith('preset:')),
  )
  if (!used.has(preferred)) return preferred

  const unused = AVATAR_ORDER.map((slug) => `preset:${slug}`).filter((p) => !used.has(p))
  if (unused.length === 0) return preferred

  let hash = 0
  const seed = `${name}|${tagline}|${description}`
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return unused[hash % unused.length]
}

const ALLOWED_TOOLKIT_KINDS = new Set(['tool', 'mcp', 'cli'])
const ALLOWED_PERMISSION_MODES = new Set(['read-only', 'workspace-write', 'full-with-confirm'])
const DEFAULT_ACCENT = '#6366f1'
const DEFAULT_ICON = 'bot'
const DEFAULT_PRESET = 'standard'
const DEFAULT_CONFIRM_FOR = [
  'spending money or changing budgets',
  'sending emails or external messages',
  'deleting existing files',
  'publishing live changes',
]

export function sanitizeSlug(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error(`Invalid slug: ${JSON.stringify(raw)}`)
  }
  return cleaned
}

export function resolveInside(root, ...segments) {
  const resolvedRoot = path.resolve(root)
  const resolvedTarget = path.resolve(resolvedRoot, ...segments)
  const rel = path.relative(resolvedRoot, resolvedTarget)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path escapes workspace root: ${resolvedTarget}`)
  }
  return resolvedTarget
}

function unquote(val) {
  const s = String(val ?? '').trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

export function parseSkillFrontmatter(markdown) {
  const text = String(markdown ?? '')
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) {
    return { name: '', description: '', body: text.trim() }
  }
  const rawYaml = match[1]
  const body = match[2].trim()
  const lines = rawYaml.split(/\r?\n/)
  const fields = {}

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    const key = kv[1].trim()
    const rawVal = kv[2].trim()
    if (rawVal === '>' || rawVal === '>-' || rawVal === '|' || rawVal === '|-') {
      const block = []
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) {
        i += 1
        block.push(lines[i].trim())
      }
      fields[key] = rawVal.startsWith('|') ? block.join('\n') : block.join(' ')
    } else {
      fields[key] = unquote(rawVal)
    }
  }

  return {
    name: fields.name || '',
    description: fields.description || '',
    body,
  }
}

export function discoverSkillRoots(workspaceRoot, botDir = null) {
  const roots = []
  const resolvedBotDir = botDir ? path.resolve(botDir) : null
  if (resolvedBotDir) {
    roots.push({ dir: path.join(resolvedBotDir, 'skills'), source: 'bot-owned' })
  }
  const packagesDir = path.join(workspaceRoot, 'packages')
  if (fs.existsSync(packagesDir) && fs.statSync(packagesDir).isDirectory()) {
    for (const pkgEntry of fs.readdirSync(packagesDir).sort()) {
      const pkgSkillsDir = path.join(packagesDir, pkgEntry, 'skills')
      if (fs.existsSync(pkgSkillsDir) && fs.statSync(pkgSkillsDir).isDirectory()) {
        roots.push({
          dir: pkgSkillsDir,
          source: pkgEntry === 'ecom-harness-bundle' ? 'bundle' : 'plugin',
        })
      }
    }
  }
  roots.push(
    { dir: path.join(workspaceRoot, '.agents', 'skills'), source: 'workspace' },
    { dir: path.join(workspaceRoot, 'skills'), source: 'workspace' },
  )
  const botRootsToScan = [path.join(workspaceRoot, 'bots'), getUserBotsDir()]
  for (const botsDir of botRootsToScan) {
    if (!fs.existsSync(botsDir) || !fs.statSync(botsDir).isDirectory()) continue
    for (const entry of fs.readdirSync(botsDir).sort()) {
      if (entry.startsWith('.')) continue
      const otherDir = path.resolve(botsDir, entry)
      if (resolvedBotDir && otherDir === resolvedBotDir) continue
      const otherSkillsDir = path.join(otherDir, 'skills')
      if (fs.existsSync(otherSkillsDir) && fs.statSync(otherSkillsDir).isDirectory()) {
        roots.push({ dir: otherSkillsDir, source: 'shared-bot' })
      }
    }
  }
  return roots
}

function normalizeToolkit(tk, idx) {
  if (!tk || typeof tk !== 'object') return null
  const label = String(tk.label ?? tk.id ?? `Toolkit ${idx + 1}`).trim()
  const id = (() => {
    try {
      return sanitizeSlug(tk.id || label)
    } catch {
      return `toolkit-${idx + 1}`
    }
  })()
  const rawKind = String(tk.kind ?? 'tool').trim().toLowerCase()
  const kind = ALLOWED_TOOLKIT_KINDS.has(rawKind) ? rawKind : 'tool'
  const tools = Array.isArray(tk.tools)
    ? tk.tools.map((t) => String(t).trim()).filter(Boolean)
    : []
  const result = {
    id,
    label,
    kind,
    tools,
    description: String(tk.description ?? '').trim(),
  }
  if (tk.mcpServer) {
    result.mcpServer = String(tk.mcpServer).trim()
  }
  return result
}

export function normalizePermissions(raw) {
  const input = raw && typeof raw === 'object' ? raw : {}
  const rawMode = String(input.mode ?? 'workspace-write').trim().toLowerCase()
  const mode = ALLOWED_PERMISSION_MODES.has(rawMode) ? rawMode : 'workspace-write'
  let requireConfirmFor = DEFAULT_CONFIRM_FOR
  if (Array.isArray(input.requireConfirmFor)) {
    requireConfirmFor = input.requireConfirmFor
      .map((item) => String(item ?? '').trim())
      .filter(Boolean)
  } else if (typeof input.requireConfirmFor === 'string') {
    requireConfirmFor = input.requireConfirmFor
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return {
    mode,
    requireConfirmFor,
    rules: String(input.rules ?? '').trim(),
  }
}

export function normalizeComposioSources(raw) {
  if (!Array.isArray(raw)) return []
  const bySlug = new Map()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const slug = String(item.slug ?? '').trim()
    if (!slug) continue
    bySlug.set(slug, {
      slug,
      title: String(item.title ?? slug).trim() || slug,
      skillName: item.skillName ? sanitizeSlug(item.skillName) : null,
      syncedAt: String(item.syncedAt ?? new Date().toISOString()),
    })
  }
  return [...bySlug.values()]
}

function listRelativeFiles(baseDir, subDir, filterFn) {
  const dir = path.join(baseDir, subDir)
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return []
  const results = []
  const walk = (curr) => {
    for (const entry of fs.readdirSync(curr, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(curr, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (!filterFn || filterFn(entry.name)) {
        results.push(path.relative(baseDir, full).replaceAll(path.sep, '/'))
      }
    }
  }
  walk(dir)
  return results
}

function displayPath(workspaceRoot, absPath) {
  const rel = path.relative(workspaceRoot, absPath)
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
    return rel.replaceAll(path.sep, '/')
  }
  return path.resolve(absPath).replaceAll(path.sep, '/')
}

function readSkillFile(workspaceRoot, skillFilePath, fallbackName, source, includeContent = false) {
  const content = fs.readFileSync(skillFilePath, 'utf8')
  const parsed = parseSkillFrontmatter(content)
  const relPath = displayPath(workspaceRoot, skillFilePath)
  const skillDirAbs = path.dirname(skillFilePath)
  const skillDir = displayPath(workspaceRoot, skillDirAbs)
  const rulesPath = path.join(skillDirAbs, 'rules.json')
  let rules = null
  let hasRules = false
  let rulesError = null
  if (fs.existsSync(rulesPath) && fs.statSync(rulesPath).isFile()) {
    hasRules = true
    try {
      rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'))
    } catch (err) {
      rulesError = err instanceof Error ? err.message : String(err)
    }
  }
  const references = listRelativeFiles(skillDirAbs, 'references')
  const validators = listRelativeFiles(skillDirAbs, 'validators', (fn) => /\.(mjs|js)$/i.test(fn))

  const entry = {
    name: parsed.name || fallbackName,
    description: parsed.description || '',
    source,
    path: relPath,
    skillDir,
    found: true,
    hasRules,
    rules,
    rulesError,
    references,
    validators,
    hardEnforced: Boolean(hasRules || validators.length > 0),
  }
  if (includeContent) {
    entry.content = content
  }
  return entry
}

export function resolveBotSkills(
  workspaceRoot,
  botDir,
  declaredSkills = [],
  { includeContent = false } = {},
) {
  const roots = discoverSkillRoots(workspaceRoot, botDir)
  const orderedNames = []
  const seen = new Set()

  const addName = (raw) => {
    const cleaned = String(raw ?? '').trim()
    if (!cleaned) return
    let slug
    try {
      slug = sanitizeSlug(cleaned)
    } catch {
      return
    }
    if (!seen.has(slug)) {
      seen.add(slug)
      orderedNames.push(slug)
    }
  }

  for (const s of Array.isArray(declaredSkills) ? declaredSkills : []) {
    addName(typeof s === 'string' ? s : s?.name)
  }

  const botSkillsDir = path.join(botDir, 'skills')
  if (fs.existsSync(botSkillsDir) && fs.statSync(botSkillsDir).isDirectory()) {
    for (const entry of fs.readdirSync(botSkillsDir).sort()) {
      const skillFile = path.join(botSkillsDir, entry, 'SKILL.md')
      if (fs.existsSync(skillFile)) {
        addName(entry)
      }
    }
  }

  const resolved = []
  for (const skillName of orderedNames) {
    let foundEntry = null
    for (const root of roots) {
      if (!fs.existsSync(root.dir)) continue
      let candidate
      try {
        candidate = resolveInside(root.dir, skillName, 'SKILL.md')
      } catch {
        continue
      }
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        foundEntry = readSkillFile(workspaceRoot, candidate, skillName, root.source, includeContent)
        break
      }
    }
    if (foundEntry) {
      resolved.push(foundEntry)
    } else {
      resolved.push({
        name: skillName,
        description: '',
        source: 'missing',
        path: '',
        found: false,
      })
    }
  }
  return resolved
}

export function listAvailableSkills(workspaceRoot) {
  const byName = new Map()
  const sharedRoots = discoverSkillRoots(workspaceRoot, null)

  for (const root of sharedRoots) {
    if (!fs.existsSync(root.dir) || !fs.statSync(root.dir).isDirectory()) continue
    for (const entry of fs.readdirSync(root.dir).sort()) {
      const skillFile = path.join(root.dir, entry, 'SKILL.md')
      if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) continue
      const info = readSkillFile(workspaceRoot, skillFile, entry, root.source, false)
      const key = sanitizeSlug(info.name)
      if (!byName.has(key)) {
        byName.set(key, {
          name: info.name,
          description: info.description,
          source: root.source,
          ownerBotId: null,
          path: info.path,
        })
      }
    }
  }

  const botDirsToScan = [path.join(workspaceRoot, 'bots'), getUserBotsDir()]
  for (const botsDir of botDirsToScan) {
    if (!fs.existsSync(botsDir) || !fs.statSync(botsDir).isDirectory()) continue
    for (const botEntry of fs.readdirSync(botsDir).sort()) {
      if (botEntry.startsWith('.')) continue
      const botRoot = path.join(botsDir, botEntry)
      let composioMap = new Map()
      const manifestFile = path.join(botRoot, 'bot.json')
      if (fs.existsSync(manifestFile)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
          for (const src of normalizeComposioSources(parsed.composioSources)) {
            if (src.skillName) composioMap.set(src.skillName, src)
          }
        } catch {
          // ignore malformed manifest metadata while scanning skills
        }
      }
      const botSkillsDir = path.join(botRoot, 'skills')
      if (!fs.existsSync(botSkillsDir) || !fs.statSync(botSkillsDir).isDirectory()) continue
      for (const skillEntry of fs.readdirSync(botSkillsDir).sort()) {
        const skillFile = path.join(botSkillsDir, skillEntry, 'SKILL.md')
        if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) continue
        const info = readSkillFile(workspaceRoot, skillFile, skillEntry, 'bot-owned', false)
        const key = sanitizeSlug(info.name)
        const srcMeta = composioMap.get(key) || null
        if (!byName.has(key)) {
          byName.set(key, {
            name: info.name,
            description: info.description,
            source: srcMeta ? 'composio' : 'bot-owned',
            fromComposio: Boolean(srcMeta),
            composioSlug: srcMeta ? srcMeta.slug : null,
            syncedAt: srcMeta ? srcMeta.syncedAt : null,
            ownerBotId: botEntry,
            path: info.path,
          })
        } else if (srcMeta) {
          const existing = byName.get(key)
          if (!existing.fromComposio) {
            existing.fromComposio = true
            existing.composioSlug = srcMeta.slug
            existing.syncedAt = srcMeta.syncedAt
          }
        }
      }
    }
  }

  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function hydrateBot(
  workspaceRoot,
  botDir,
  raw,
  { includeSkillBodies = false, scope = 'builtin', projectPath = null } = {},
) {
  const folderId = path.basename(botDir)
  const id = sanitizeSlug(raw.id || folderId)
  const instructionsPath = path.join(botDir, 'INSTRUCTIONS.md')
  let instructions = typeof raw.instructions === 'string' ? raw.instructions.trim() : ''
  if (!instructions && fs.existsSync(instructionsPath)) {
    instructions = fs.readFileSync(instructionsPath, 'utf8').trim()
  }

  const toolkits = (Array.isArray(raw.toolkits) ? raw.toolkits : [])
    .map((tk, i) => normalizeToolkit(tk, i))
    .filter(Boolean)

  const composioSources = normalizeComposioSources(raw.composioSources)
  const composioBySkill = new Set(composioSources.map((c) => c.skillName).filter(Boolean))

  const skills = resolveBotSkills(workspaceRoot, botDir, raw.skills, {
    includeContent: includeSkillBodies,
  }).map((sk) => ({
    ...sk,
    fromComposio: composioBySkill.has(sanitizeSlug(sk.name)),
  }))

  const workflows = Array.isArray(raw.workflows)
    ? [...new Set(raw.workflows.map((w) => {
        try {
          return sanitizeSlug(w)
        } catch {
          return ''
        }
      }).filter(Boolean))]
    : []

  const avatar = String(raw.avatar ?? '').trim()
  const avatarDataUrl = resolveBotAvatarDataUrl(botDir, avatar)
  const resolvedScope =
    scope === 'project' || scope === 'global' || scope === 'builtin'
      ? scope
      : raw.scope === 'project'
        ? 'project'
        : raw.scope === 'global'
          ? 'global'
          : 'builtin'

  return {
    id,
    presetId: `bot-${id}`,
    name: String(raw.name ?? id).trim() || id,
    icon: String(raw.icon ?? DEFAULT_ICON).trim() || DEFAULT_ICON,
    avatar,
    avatarDataUrl,
    accent: String(raw.accent ?? DEFAULT_ACCENT).trim() || DEFAULT_ACCENT,
    tagline: String(raw.tagline ?? '').trim(),
    description: String(raw.description ?? '').trim(),
    workflow: String(raw.workflow ?? '').trim(),
    workflows,
    communicationStyle: String(raw.communicationStyle ?? '').trim(),
    permissions: normalizePermissions(raw.permissions),
    composioSources,
    agentPreset: String(raw.agentPreset ?? DEFAULT_PRESET).trim() || DEFAULT_PRESET,
    defaultModel: raw.defaultModel && typeof raw.defaultModel === 'object' ? raw.defaultModel : null,
    skills,
    toolkits,
    instructions,
    scope: resolvedScope,
    projectPath: resolvedScope === 'project' ? (projectPath || raw.projectPath || null) : null,
    storageDir: path.resolve(botDir),
    botDir: displayPath(workspaceRoot, botDir),
  }
}

function writeSkillExtras(skDir, spec) {
  if (!spec || typeof spec !== 'object') return
  if (spec.rules && typeof spec.rules === 'object') {
    fs.writeFileSync(path.join(skDir, 'rules.json'), JSON.stringify(spec.rules, null, 2) + '\n', 'utf8')
  }
  if (Array.isArray(spec.references)) {
    for (const ref of spec.references) {
      if (!ref || !ref.name || typeof ref.content !== 'string') continue
      const safeName = path.basename(String(ref.name).trim())
      if (!safeName) continue
      const refsDir = path.join(skDir, 'references')
      fs.mkdirSync(refsDir, { recursive: true })
      fs.writeFileSync(path.join(refsDir, safeName), ref.content, 'utf8')
    }
  }
  if (Array.isArray(spec.validators)) {
    for (const val of spec.validators) {
      if (!val || !val.name || typeof val.content !== 'string') continue
      const safeName = path.basename(String(val.name).trim())
      if (!safeName) continue
      const valsDir = path.join(skDir, 'validators')
      fs.mkdirSync(valsDir, { recursive: true })
      fs.writeFileSync(path.join(valsDir, safeName), val.content, 'utf8')
    }
  }
}

function writeBakedSkills(botDir, bakedSkills, skillList, seenSkills, composioSourcesMap) {
  if (!Array.isArray(bakedSkills)) return
  for (const item of bakedSkills) {
    if (!item || typeof item !== 'object') continue
    const rawName = item.name || item.slug || item.composioSlug
    if (!rawName) continue
    const skSlug = sanitizeSlug(rawName)
    const rawContent = String(item.content ?? item.body ?? '').trim()
    if (!rawContent) continue
    const hasFrontmatter = /^---\r?\n[\s\S]*?\r?\n---/.test(rawContent)
    const skDesc = String(item.description ?? `Baked-in skill ${skSlug}`).trim()
    const finalContent = hasFrontmatter
      ? `${rawContent}\n`
      : `---\nname: ${skSlug}\ndescription: ${skDesc}\n---\n\n${rawContent}\n`

    const skDir = resolveInside(botDir, 'skills', skSlug)
    fs.mkdirSync(skDir, { recursive: true })
    fs.writeFileSync(path.join(skDir, 'SKILL.md'), finalContent, 'utf8')
    writeSkillExtras(skDir, item)

    if (!seenSkills.has(skSlug)) {
      seenSkills.add(skSlug)
      skillList.push(skSlug)
    }

    if (item.composioSlug) {
      const srcSlug = String(item.composioSlug).trim()
      if (srcSlug) {
        composioSourcesMap.set(srcSlug, {
          slug: srcSlug,
          title: String(item.title ?? item.name ?? skSlug).trim() || skSlug,
          skillName: skSlug,
          syncedAt: new Date().toISOString(),
        })
      }
    }
  }
}

function scanBotsRoot(workspaceRoot, botsRoot, scope, projectPath, byId, includeSkillBodies = false) {
  if (!botsRoot || !fs.existsSync(botsRoot) || !fs.statSync(botsRoot).isDirectory()) return
  for (const entry of fs.readdirSync(botsRoot).sort()) {
    if (entry.startsWith('.')) continue
    let botDir
    try {
      botDir = resolveInside(botsRoot, entry)
    } catch {
      continue
    }
    const manifestPath = path.join(botDir, 'bot.json')
    if (!fs.existsSync(manifestPath) || !fs.statSync(manifestPath).isFile()) continue
    try {
      const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
      const hydrated = hydrateBot(workspaceRoot, botDir, raw, { includeSkillBodies, scope, projectPath })
      byId.set(hydrated.id, hydrated)
    } catch {
      // Skip malformed manifests cleanly so other bots still load.
    }
  }
}

export function listBots(workspaceRoot, opts = {}) {
  const byId = new Map()
  // Layer 1: Built-in bots in <repo>/bots/ (kept minimal: Bot Builder only).
  scanBotsRoot(workspaceRoot, path.join(workspaceRoot, 'bots'), 'builtin', null, byId, false)

  // Layer 2: Private personal global bots in ~/.dsh/ecom-bots/ (outside Git).
  const userDir = getUserBotsDir(opts.userBotsDir)
  scanBotsRoot(workspaceRoot, userDir, 'global', null, byId, false)

  // Layer 3: Project-only bots in <project>/.ecom-bots/.
  const knownProjects = new Set()
  const links = readLinksStore(opts.linksFile)
  for (const rec of Object.values(links.projects)) {
    if (rec && rec.projectPath) knownProjects.add(path.resolve(String(rec.projectPath)))
  }
  if (opts.projectPath) knownProjects.add(path.resolve(String(opts.projectPath)))
  for (const projPath of knownProjects) {
    scanBotsRoot(workspaceRoot, path.join(projPath, '.ecom-bots'), 'project', projPath, byId, false)
  }

  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function listBotsForProject({ workspaceRoot, projectPath, userBotsDir = null, linksFile = null } = {}) {
  const all = listBots(workspaceRoot, { projectPath, userBotsDir, linksFile })
  if (!projectPath) return all
  const projKey = normalizeProjectKey(projectPath)
  const rec = getProjectRecord({ projectPath, linksFile })
  const attached = new Set(rec.attachedBotIds)
  const filtered = all.filter((b) => {
    if (b.scope === 'project' && b.projectPath && normalizeProjectKey(b.projectPath) === projKey) return true
    if (attached.has(b.id)) return true
    return false
  })
  if (filtered.length > 0) return filtered
  const builder = all.find((b) => b.id === 'harness-builder')
  return builder ? [builder] : []
}

function assertSafeLookupId(raw, label = 'id') {
  const s = String(raw ?? '').trim()
  if (!s || s.includes('..') || s.includes('/') || s.includes('\\')) {
    throw new Error(`Invalid slug for ${label}: ${JSON.stringify(raw)}`)
  }
  return sanitizeSlug(s)
}

function findBotLocation(workspaceRoot, id, opts = {}) {
  const candidates = []
  if (opts.projectPath) {
    candidates.push({
      dir: path.join(path.resolve(String(opts.projectPath)), '.ecom-bots', id),
      scope: 'project',
      projectPath: path.resolve(String(opts.projectPath)),
    })
  }
  const links = readLinksStore(opts.linksFile)
  for (const rec of Object.values(links.projects)) {
    if (rec && rec.projectPath) {
      const absProj = path.resolve(String(rec.projectPath))
      candidates.push({
        dir: path.join(absProj, '.ecom-bots', id),
        scope: 'project',
        projectPath: absProj,
      })
    }
  }
  candidates.push({
    dir: path.join(getUserBotsDir(opts.userBotsDir), id),
    scope: 'global',
    projectPath: null,
  })
  candidates.push({
    dir: path.join(workspaceRoot, 'bots', id),
    scope: 'builtin',
    projectPath: null,
  })
  for (const c of candidates) {
    const manifestPath = path.join(c.dir, 'bot.json')
    if (fs.existsSync(manifestPath) && fs.statSync(manifestPath).isFile()) {
      return { ...c, manifestPath }
    }
  }
  return null
}

export function getBot(workspaceRoot, botId, opts = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const includeSkillBodies = opts.includeSkillBodies !== false
  const loc = findBotLocation(workspaceRoot, id, opts)
  if (!loc) {
    throw new Error(`Bot not found: ${id}`)
  }
  const raw = JSON.parse(fs.readFileSync(loc.manifestPath, 'utf8'))
  return hydrateBot(workspaceRoot, loc.dir, raw, {
    includeSkillBodies,
    scope: loc.scope,
    projectPath: loc.projectPath,
  })
}

export function readBotSkill(workspaceRoot, botId, skillName, opts = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const targetSkill = assertSafeLookupId(skillName, 'skill')
  const loc = findBotLocation(workspaceRoot, id, opts)
  if (!loc) {
    throw new Error(`Bot not found: ${id}`)
  }
  const botDir = loc.dir
  const roots = discoverSkillRoots(workspaceRoot, botDir)
  for (const root of roots) {
    if (!fs.existsSync(root.dir)) continue
    let candidate
    try {
      candidate = resolveInside(root.dir, targetSkill, 'SKILL.md')
    } catch {
      continue
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const info = readSkillFile(workspaceRoot, candidate, targetSkill, root.source, true)
      return {
        name: info.name,
        description: info.description,
        source: info.source,
        path: info.path,
        content: info.content,
      }
    }
  }
  throw new Error(`Skill "${targetSkill}" not found for bot "${id}"`)
}

export function createBot(workspaceRoot, spec = {}, opts = {}) {
  const name = String(spec.name ?? '').trim()
  if (!name) {
    throw new Error('Bot name is required')
  }
  const id = sanitizeSlug(spec.id || name)
  const requestedScope = String(spec.scope || 'global').trim().toLowerCase()
  const scope = requestedScope === 'project' && spec.projectPath ? 'project' : 'global'
  const projectPath = scope === 'project' ? path.resolve(String(spec.projectPath)) : null

  let botsRoot
  if (opts.storageRoot) {
    botsRoot = path.resolve(String(opts.storageRoot))
  } else if (scope === 'project' && projectPath) {
    botsRoot = path.join(projectPath, '.ecom-bots')
  } else {
    botsRoot = getUserBotsDir(opts.userBotsDir)
  }
  fs.mkdirSync(botsRoot, { recursive: true })
  const botDir = resolveInside(botsRoot, id)
  const manifestPath = path.join(botDir, 'bot.json')

  if (fs.existsSync(manifestPath) && spec.overwrite !== true) {
    throw new Error(`Bot already exists: ${id}`)
  }

  fs.mkdirSync(botDir, { recursive: true })

  const skillList = []
  const seenSkills = new Set()
  for (const s of Array.isArray(spec.skills) ? spec.skills : []) {
    const cleaned = String(typeof s === 'string' ? s : s?.name ?? '').trim()
    if (!cleaned) continue
    const skillSlug = sanitizeSlug(cleaned)
    if (!seenSkills.has(skillSlug)) {
      seenSkills.add(skillSlug)
      skillList.push(skillSlug)
    }
  }

  if (spec.starterSkill && typeof spec.starterSkill === 'object' && spec.starterSkill.name) {
    const skSlug = sanitizeSlug(spec.starterSkill.name)
    const skDesc = String(spec.starterSkill.description ?? `Playbook for ${name}`).trim()
    const skBody = String(
      spec.starterSkill.body ??
        `# ${skSlug}\n\nDescribe the step-by-step workflow, inputs, and quality checks for this skill.`,
    ).trim()
    const skDir = resolveInside(botDir, 'skills', skSlug)
    fs.mkdirSync(skDir, { recursive: true })
    const skContent = `---\nname: ${skSlug}\ndescription: ${skDesc}\n---\n\n${skBody}\n`
    fs.writeFileSync(path.join(skDir, 'SKILL.md'), skContent, 'utf8')
    writeSkillExtras(skDir, spec.starterSkill)
    if (!seenSkills.has(skSlug)) {
      seenSkills.add(skSlug)
      skillList.unshift(skSlug)
    }
  }

  if (spec.disableSelfImprove !== true && !seenSkills.has('bot-self-improve')) {
    seenSkills.add('bot-self-improve')
    skillList.push('bot-self-improve')
  }

  const composioSourcesMap = new Map()
  for (const src of normalizeComposioSources(spec.composioSources)) {
    composioSourcesMap.set(src.slug, src)
  }
  writeBakedSkills(botDir, spec.bakedSkills, skillList, seenSkills, composioSourcesMap)

  const toolkits = (Array.isArray(spec.toolkits) ? spec.toolkits : [])
    .map((tk, i) => normalizeToolkit(tk, i))
    .filter(Boolean)

  const workflows = Array.isArray(spec.workflows)
    ? [...new Set(spec.workflows.map((w) => sanitizeSlug(w)).filter(Boolean))]
    : []

  let avatar = String(spec.avatar ?? '').trim()
  if (spec.avatarDataUrl && String(spec.avatarDataUrl).startsWith('data:image/')) {
    avatar = saveCustomBotAvatar(botDir, spec.avatarDataUrl)
  } else if (!avatar) {
    const existingAvatars = listBots(workspaceRoot, opts)
      .filter((b) => b.id !== id)
      .map((b) => b.avatar)
      .filter(Boolean)
    avatar = pickPresetAvatar({
      name,
      tagline: spec.tagline,
      description: spec.description,
      existingAvatars,
    })
  }

  const manifest = {
    id,
    name,
    icon: String(spec.icon ?? DEFAULT_ICON).trim() || DEFAULT_ICON,
    avatar,
    accent: String(spec.accent ?? DEFAULT_ACCENT).trim() || DEFAULT_ACCENT,
    tagline: String(spec.tagline ?? '').trim(),
    description: String(spec.description ?? '').trim(),
    workflow: String(spec.workflow ?? '').trim(),
    workflows,
    communicationStyle: String(spec.communicationStyle ?? '').trim(),
    permissions: normalizePermissions(spec.permissions),
    composioSources: [...composioSourcesMap.values()],
    agentPreset: String(spec.agentPreset ?? DEFAULT_PRESET).trim() || DEFAULT_PRESET,
    defaultModel: spec.defaultModel && typeof spec.defaultModel === 'object' ? spec.defaultModel : null,
    skills: skillList,
    toolkits,
    instructions: String(spec.instructions ?? '').trim(),
    scope,
    ...(projectPath ? { projectPath } : {}),
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  if (scope === 'project' && projectPath) {
    setProjectBotAttachment({ projectPath, botId: id, attached: true, linksFile: opts.linksFile })
  } else if (spec.attachProjectPath) {
    setProjectBotAttachment({
      projectPath: String(spec.attachProjectPath),
      botId: id,
      attached: true,
      linksFile: opts.linksFile,
    })
  }
  return hydrateBot(workspaceRoot, botDir, manifest, {
    includeSkillBodies: true,
    scope,
    projectPath,
  })
}

export function updateBot(workspaceRoot, botId, patch = {}, opts = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const loc = findBotLocation(workspaceRoot, id, opts)
  if (!loc) {
    throw new Error(`Bot not found: ${id}`)
  }
  const botDir = loc.dir
  const manifestPath = loc.manifestPath
  const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  const allowed = [
    'name',
    'icon',
    'avatar',
    'accent',
    'tagline',
    'description',
    'workflow',
    'workflows',
    'communicationStyle',
    'permissions',
    'composioSources',
    'agentPreset',
    'defaultModel',
    'skills',
    'toolkits',
    'instructions',
  ]
  const next = { ...existing, id }
  for (const key of allowed) {
    if (!(key in patch)) continue
    if (key === 'toolkits') {
      next.toolkits = (Array.isArray(patch.toolkits) ? patch.toolkits : [])
        .map((tk, i) => normalizeToolkit(tk, i))
        .filter(Boolean)
    } else if (key === 'skills') {
      next.skills = (Array.isArray(patch.skills) ? patch.skills : [])
        .map((s) => sanitizeSlug(typeof s === 'string' ? s : s?.name ?? ''))
        .filter(Boolean)
    } else if (key === 'workflows') {
      next.workflows = [...new Set((Array.isArray(patch.workflows) ? patch.workflows : []).map((w) => sanitizeSlug(w)).filter(Boolean))]
    } else if (key === 'permissions') {
      next.permissions = normalizePermissions(patch.permissions)
    } else if (key === 'composioSources') {
      next.composioSources = normalizeComposioSources(patch.composioSources)
    } else {
      next[key] = patch[key]
    }
  }

  const skillList = Array.isArray(next.skills) ? [...next.skills] : []
  const seenSkills = new Set(skillList.map((s) => sanitizeSlug(s)))

  const composioSourcesMap = new Map()
  for (const src of normalizeComposioSources(next.composioSources)) {
    composioSourcesMap.set(src.slug, src)
  }

  if (Array.isArray(patch.bakedSkills) && patch.bakedSkills.length > 0) {
    writeBakedSkills(botDir, patch.bakedSkills, skillList, seenSkills, composioSourcesMap)
    next.skills = skillList
    next.composioSources = [...composioSourcesMap.values()]
  }
  if (patch.avatarDataUrl && String(patch.avatarDataUrl).startsWith('data:image/')) {
    next.avatar = saveCustomBotAvatar(botDir, patch.avatarDataUrl)
  } else if (typeof patch.avatar === 'string' && patch.avatar.startsWith('preset:')) {
    for (const old of ['avatar.png', 'avatar.jpg', 'avatar.webp']) {
      const p = path.join(botDir, old)
      if (fs.existsSync(p)) fs.rmSync(p, { force: true })
    }
    next.avatar = patch.avatar.trim()
  }

  fs.writeFileSync(manifestPath, JSON.stringify(next, null, 2) + '\n', 'utf8')
  return hydrateBot(workspaceRoot, botDir, next, {
    includeSkillBodies: true,
    scope: loc.scope,
    projectPath: loc.projectPath,
  })
}

export function deleteBot(workspaceRoot, botId, opts = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const loc = findBotLocation(workspaceRoot, id, opts)
  if (id === 'harness-builder' || id === 'workflow-builder' || (loc && loc.scope === 'builtin')) {
    throw new Error('Built-in tool bots cannot be deleted.')
  }
  if (!loc) {
    throw new Error(`Bot not found: ${id}`)
  }
  fs.rmSync(loc.dir, { recursive: true, force: true })
  const links = readLinksStore(opts.linksFile)
  let changed = false
  for (const rec of Object.values(links.projects)) {
    if (Array.isArray(rec?.attachedBotIds) && rec.attachedBotIds.includes(id)) {
      rec.attachedBotIds = rec.attachedBotIds.filter((b) => b !== id)
      changed = true
    }
  }
  if (changed) writeLinksStore(links, opts.linksFile)
  return { deleted: true, id }
}

export function buildBotPersonaPrefix(bot, { compiledWorkflows = [], botMemoryPrompt = '' } = {}) {
  const parts = [
    `You are "${bot.name}" (bot id: \`${bot.id}\`), a dedicated specialist bot powered by the {{model}} model.`,
  ]

  if (bot.tagline) {
    parts.push(`Role: ${bot.tagline}`)
  }
  if (bot.description) {
    parts.push(bot.description)
  }
  if (bot.workflow) {
    parts.push('', '## How You Work', bot.workflow)
  }
  if (bot.communicationStyle) {
    parts.push('', '## How You Communicate', bot.communicationStyle)
  }

  parts.push(
    '',
    '## Teamwork & Clear Updates',
    '- You can call teammate specialist bots simultaneously in parallel using `bot_team_run` (or `bot_run`) whenever parallel help speeds up a task, then combine their answers cleanly.',
    '- Write progress updates and final answers in plain, non-technical worker language unless the user explicitly asks for code or technical details.',
    '',
    '## Recursive Self-Improvement & Deep Bot Memory (`bot-self-improve`)',
    `- You have compaction-proof deep memory scoped strictly to \`${bot.id}\` so you keep getting smarter across forever chats.`,
    `- Save durable lessons, proven steps, mistakes to avoid, and active goals with \`memory_write(target: "bot", botId: "${bot.id}")\` or \`memory_write(target: "fact", scope: "bot:${bot.id}", kind: "lesson|playbook|mistake|state")\`.`,
    `- Call \`memory_search(botId: "${bot.id}")\` anytime to recall earlier pre-compaction chapters, past chats, or saved lessons.`,
    '- Always run `bot_validate` after editing a bot manifest or skill. If your mode is read-only, propose the exact short upgrade and ask first.',
  )

  if (botMemoryPrompt && String(botMemoryPrompt).trim()) {
    parts.push('', String(botMemoryPrompt).trim())
  }

  const perms = normalizePermissions(bot.permissions)
  const permLines = [`- Default mode: **${perms.mode}**`]
  if (perms.requireConfirmFor.length > 0) {
    permLines.push(`- Always ask for explicit confirmation before: ${perms.requireConfirmFor.join(', ')}`)
  }
  if (perms.rules) {
    permLines.push(perms.rules)
  }
  parts.push('', '## Permission Rules & Boundaries', ...permLines)

  const enforcedSkills = (bot.skills || []).filter((s) => s.found && s.hardEnforced)
  if (enforcedSkills.length > 0) {
    parts.push('', '## Hard-Enforced Skill Contracts (Mechanically Checked)')
    for (const sk of enforcedSkills) {
      const lines = [`- **${sk.name}** (${sk.skillDir || sk.path}):`]
      if (sk.rules?.requireReadReferences?.length) {
        lines.push(`  - Must read before editing: ${sk.rules.requireReadReferences.map((r) => `\`${sk.skillDir}/${r}\``).join(', ')}`)
      }
      if (sk.rules?.bannedPatterns?.length) {
        lines.push(`  - Blocked patterns: ${sk.rules.bannedPatterns.map((b) => b.reason || b.pattern).join('; ')}`)
      }
      if (sk.rules?.requireValidatorPassBeforeDone) {
        lines.push(`  - Required before finishing: call \`bot_validate\` (botId: \`${bot.id}\`) after any edit.`)
      }
      parts.push(...lines)
    }
  }

  if (Array.isArray(compiledWorkflows) && compiledWorkflows.length > 0) {
    parts.push(
      '',
      '## Attached Universal Workflows (Follow Strictly Stage by Stage)',
      'These universal workflows are attached to you. Whenever the user\'s request matches an attached workflow, follow EVERY stage, tool, validator gate, and human approval pause strictly in order. Never skip stages or invent file paths. For parallel stages or sub-workflows, call `workflow_run` or `bot_team_run`.',
      '',
    )
    for (const wfMarkdown of compiledWorkflows) {
      if (wfMarkdown) parts.push(wfMarkdown, '')
    }
  }

  if (bot.instructions) {
    parts.push('', '## Additional Instructions', bot.instructions)
  }

  const foundSkills = (bot.skills || []).filter((s) => s.found)
  if (foundSkills.length > 0) {
    parts.push('', '## Baked-In Skills (Already Loaded)')
    for (const sk of foundSkills) {
      const origin = sk.fromComposio ? 'baked from Composio' : sk.source
      parts.push(`### Skill: ${sk.name} (${origin})`)
      if (sk.content) {
        parts.push(sk.content.trim())
      } else if (sk.description) {
        parts.push(sk.description)
      }
      parts.push('')
    }
  }

  if (Array.isArray(bot.toolkits) && bot.toolkits.length > 0) {
    parts.push('', '## Available Toolkits')
    for (const tk of bot.toolkits) {
      const toolList = Array.isArray(tk.tools) && tk.tools.length > 0 ? tk.tools.join(', ') : 'general'
      const mcpHint =
        tk.kind === 'mcp' && tk.mcpServer
          ? ` (call \`mcp__${tk.mcpServer}__load_tools\` on demand when needed)`
          : ''
      const desc = tk.description ? `: ${tk.description}` : ''
      parts.push(`- **[${String(tk.kind).toUpperCase()}] ${tk.label}** [${toolList}]${desc}${mcpHint}`)
    }
  }

  return parts.join('\n')
}

export function buildBotSubagentPrompt(bot, taskPrompt, opts = {}) {
  return [
    buildBotPersonaPrefix(bot, opts),
    '',
    '## Assigned Task',
    String(taskPrompt ?? '').trim(),
  ].join('\n')
}
