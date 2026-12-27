import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PRESET_AVATARS_DIR = path.join(PACKAGE_ROOT, 'assets', 'avatars')
const MAX_CUSTOM_AVATAR_BYTES = 512 * 1024
const AVATAR_LABELS = {
  builder: 'Builder',
  researcher: 'Researcher',
  strategist: 'Strategist',
  writer: 'Writer',
  operator: 'Operator',
  assistant: 'Assistant',
}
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
  const order = ['builder', 'researcher', 'strategist', 'writer', 'operator', 'assistant']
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

export function buildPortraitPrompt({ name = '', tagline = '', accent = '#5B6CFF', customIdea = '' } = {}) {
  const roleDesc = String(customIdea || '').trim() ||
    [String(name || 'specialist bot').trim(), String(tagline || '').trim()].filter(Boolean).join(', ')
  return [
    'Minimalist stylized 3D GrokBot-inspired mascot avatar portrait, square 1:1 profile framing, zero text, zero letters, zero logos, zero watermarks.',
    `Subject: a cute, sleek tactile matte-vinyl 3D mascot droid representing "${roleDesc}", primary color accent ${String(accent || '#5B6CFF').trim()}, distinct iconic silhouette centered with generous breathing room, smooth glossy dark visor face displaying two expressive glowing white capsule eyes.`,
    'Background: clean soft pastel studio radial gradient matching the primary accent color.',
    'Style: Apple hardware toy studio render, soft diffused lighting, ultra crisp and readable at 48px thumbnail size.',
  ].join(' ')
}

function hasValidImageMagic(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return false
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true
  // WebP (RIFF....WEBP)
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return true
  return false
}

export function resizeImageFileToAvatarDataUrl(absImagePath, size = 256) {
  const resolved = path.resolve(String(absImagePath || ''))
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    throw new Error(`Image file not found: ${resolved}`)
  }
  const rawBuf = fs.readFileSync(resolved)
  if (!hasValidImageMagic(rawBuf)) {
    throw new Error('Selected file is not a valid PNG, JPEG, or WebP image.')
  }
  const targetSize = Math.max(64, Math.min(512, Math.round(Number(size) || 256)))

  if (process.platform === 'win32') {
    const tmpOut = path.join(os.tmpdir(), `ecom-bot-av-${process.pid}-${Date.now()}.png`)
    const esc = (p) => String(p).replace(/'/g, "''")
    const ps = [
      'Add-Type -AssemblyName System.Drawing;',
      `$img = [System.Drawing.Image]::FromFile('${esc(resolved)}');`,
      `$side = [Math]::Min($img.Width, $img.Height);`,
      `$sx = [int][Math]::Floor(($img.Width - $side) / 2);`,
      `$sy = [int][Math]::Floor(($img.Height - $side) / 2);`,
      `$bmp = New-Object System.Drawing.Bitmap(${targetSize}, ${targetSize});`,
      '$g = [System.Drawing.Graphics]::FromImage($bmp);',
      '$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic;',
      '$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality;',
      '$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality;',
      `$g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, ${targetSize}, ${targetSize})), $sx, $sy, $side, $side, [System.Drawing.GraphicsUnit]::Pixel);`,
      `$bmp.Save('${esc(tmpOut)}', [System.Drawing.Imaging.ImageFormat]::Png);`,
      '$g.Dispose(); $bmp.Dispose(); $img.Dispose();',
    ].join(' ')
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
        stdio: 'pipe',
        timeout: 15000,
      })
      const outBuf = fs.readFileSync(tmpOut)
      return {
        dataUrl: `data:image/png;base64,${outBuf.toString('base64')}`,
        bytes: outBuf.length,
        sourceFile: resolved,
      }
    } finally {
      if (fs.existsSync(tmpOut)) fs.rmSync(tmpOut, { force: true })
    }
  }

  if (rawBuf.length <= MAX_CUSTOM_AVATAR_BYTES) {
    const mime = mimeForExt(path.extname(resolved)) || 'image/png'
    return {
      dataUrl: `data:${mime};base64,${rawBuf.toString('base64')}`,
      bytes: rawBuf.length,
      sourceFile: resolved,
    }
  }
  throw new Error('Image is larger than 512 KB. Resize it or use Upload Custom in the app.')
}

export function findLatestDownloadedImage({ downloadsDir = null, maxAgeMinutes = 60 } = {}) {
  const dir = downloadsDir ? path.resolve(downloadsDir) : path.join(os.homedir(), 'Downloads')
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    throw new Error(`Downloads folder not found: ${dir}`)
  }
  const cutoff = Date.now() - Math.max(1, Number(maxAgeMinutes) || 60) * 60 * 1000
  let newest = null
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const ext = path.extname(entry.name).toLowerCase()
    if (!mimeForExt(ext)) continue
    const full = path.join(dir, entry.name)
    let st
    try {
      st = fs.statSync(full)
    } catch {
      continue
    }
    if (st.mtimeMs < cutoff || st.size === 0) continue
    if (!newest || st.mtimeMs > newest.mtimeMs) {
      newest = { filePath: full, filename: entry.name, mtimeMs: st.mtimeMs, size: st.size }
    }
  }
  if (!newest) {
    throw new Error(`No recent PNG/JPG/WebP image found in Downloads (last ${maxAgeMinutes} min). Download your portrait from Google Flow first.`)
  }
  return newest
}

export function setBotAvatarFromFile(workspaceRoot, botId, absImagePath) {
  const id = assertSafeLookupId(botId, 'bot')
  const botsRoot = path.join(workspaceRoot, 'bots')
  const botDir = resolveInside(botsRoot, id)
  const manifestPath = path.join(botDir, 'bot.json')
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Bot not found: ${id}`)
  }
  const resized = resizeImageFileToAvatarDataUrl(absImagePath, 256)
  const filename = saveCustomBotAvatar(botDir, resized.dataUrl)
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  manifest.avatar = filename
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  return getBot(workspaceRoot, id, { includeSkillBodies: true })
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
  const botsDir = path.join(workspaceRoot, 'bots')
  if (fs.existsSync(botsDir) && fs.statSync(botsDir).isDirectory()) {
    for (const entry of fs.readdirSync(botsDir).sort()) {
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

function readSkillFile(workspaceRoot, skillFilePath, fallbackName, source, includeContent = false) {
  const content = fs.readFileSync(skillFilePath, 'utf8')
  const parsed = parseSkillFrontmatter(content)
  const relPath = path.relative(workspaceRoot, skillFilePath).replaceAll(path.sep, '/')
  const skillDirAbs = path.dirname(skillFilePath)
  const skillDir = path.relative(workspaceRoot, skillDirAbs).replaceAll(path.sep, '/')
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

  const botsDir = path.join(workspaceRoot, 'bots')
  if (fs.existsSync(botsDir) && fs.statSync(botsDir).isDirectory()) {
    for (const botEntry of fs.readdirSync(botsDir).sort()) {
      const botSkillsDir = path.join(botsDir, botEntry, 'skills')
      if (!fs.existsSync(botSkillsDir) || !fs.statSync(botSkillsDir).isDirectory()) continue
      for (const skillEntry of fs.readdirSync(botSkillsDir).sort()) {
        const skillFile = path.join(botSkillsDir, skillEntry, 'SKILL.md')
        if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) continue
        const info = readSkillFile(workspaceRoot, skillFile, skillEntry, 'bot-owned', false)
        const key = sanitizeSlug(info.name)
        if (!byName.has(key)) {
          byName.set(key, {
            name: info.name,
            description: info.description,
            source: 'bot-owned',
            ownerBotId: botEntry,
            path: info.path,
          })
        }
      }
    }
  }

  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function hydrateBot(workspaceRoot, botDir, raw, { includeSkillBodies = false } = {}) {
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
    botDir: path.relative(workspaceRoot, botDir).replaceAll(path.sep, '/'),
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

export function listBots(workspaceRoot) {
  const botsRoot = path.join(workspaceRoot, 'bots')
  if (!fs.existsSync(botsRoot) || !fs.statSync(botsRoot).isDirectory()) {
    return []
  }
  const bots = []
  for (const entry of fs.readdirSync(botsRoot).sort()) {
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
      bots.push(hydrateBot(workspaceRoot, botDir, raw, { includeSkillBodies: false }))
    } catch {
      // Skip malformed manifests cleanly so other bots still load.
    }
  }
  return bots.sort((a, b) => a.name.localeCompare(b.name))
}

function assertSafeLookupId(raw, label = 'id') {
  const s = String(raw ?? '').trim()
  if (!s || s.includes('..') || s.includes('/') || s.includes('\\')) {
    throw new Error(`Invalid slug for ${label}: ${JSON.stringify(raw)}`)
  }
  return sanitizeSlug(s)
}

export function getBot(workspaceRoot, botId, { includeSkillBodies = true } = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const botsRoot = path.join(workspaceRoot, 'bots')
  const botDir = resolveInside(botsRoot, id)
  const manifestPath = path.join(botDir, 'bot.json')
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Bot not found: ${id}`)
  }
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  return hydrateBot(workspaceRoot, botDir, raw, { includeSkillBodies })
}

export function readBotSkill(workspaceRoot, botId, skillName) {
  const id = assertSafeLookupId(botId, 'bot')
  const targetSkill = assertSafeLookupId(skillName, 'skill')
  const botsRoot = path.join(workspaceRoot, 'bots')
  const botDir = resolveInside(botsRoot, id)
  const manifestPath = path.join(botDir, 'bot.json')
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Bot not found: ${id}`)
  }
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

export function createBot(workspaceRoot, spec = {}) {
  const name = String(spec.name ?? '').trim()
  if (!name) {
    throw new Error('Bot name is required')
  }
  const id = sanitizeSlug(spec.id || name)
  const botsRoot = path.join(workspaceRoot, 'bots')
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
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  return getBot(workspaceRoot, id, { includeSkillBodies: true })
}

export function updateBot(workspaceRoot, botId, patch = {}) {
  const id = assertSafeLookupId(botId, 'bot')
  const botsRoot = path.join(workspaceRoot, 'bots')
  const botDir = resolveInside(botsRoot, id)
  const manifestPath = path.join(botDir, 'bot.json')
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Bot not found: ${id}`)
  }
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
  return getBot(workspaceRoot, id, { includeSkillBodies: true })
}

export function deleteBot(workspaceRoot, botId) {
  const id = assertSafeLookupId(botId, 'bot')
  const botsRoot = path.join(workspaceRoot, 'bots')
  const botDir = resolveInside(botsRoot, id)
  if (!fs.existsSync(botDir)) {
    throw new Error(`Bot not found: ${id}`)
  }
  fs.rmSync(botDir, { recursive: true, force: true })
  return { deleted: true, id }
}

export function buildBotPersonaPrefix(bot, { compiledWorkflows = [] } = {}) {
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
    parts.push('', '## Attached Mind-Map Workflows')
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
