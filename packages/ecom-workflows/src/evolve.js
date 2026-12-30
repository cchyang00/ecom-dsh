import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BUNDLED_REPO_ROOT, getWorkflow, resolveWorkflowRoots } from './store.js'

const VALID_KINDS = new Set(['validator', 'ad', 'qa', 'script', 'research', 'owner'])
const VALID_VERDICTS = new Set(['win', 'fail', 'fix'])
const MAX_ASSET_BYTES = 120 * 1024

const SECRET_PATTERNS = [
  { label: 'Shopify token', regex: /\bshp(?:at|ca|pa|ss)_[A-Za-z0-9_]{10,}/ },
  { label: 'Meta token', regex: /\bEAA[A-Za-z0-9]{20,}/ },
  { label: 'API key', regex: /\bsk-[A-Za-z0-9_-]{16,}/ },
  { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{20,}/ },
  { label: 'Bearer token', regex: /Bearer\s+[A-Za-z0-9._-]{16,}/ },
  { label: 'Session token query', regex: /\?token=/i },
  { label: 'Private key block', regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
]

function containsSecret(text) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) return pat.label
  }
  return ''
}

function normKey(p) {
  const abs = path.resolve(String(p))
  return process.platform === 'win32' ? abs.toLowerCase() : abs
}

function isInsideDir(parentDir, targetPath) {
  const p = normKey(parentDir)
  const t = normKey(targetPath)
  const sep = p.endsWith(path.sep) ? p : p + path.sep
  return t === p || t.startsWith(sep)
}

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

function shortId(prefix) {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)
  return `${prefix}-${stamp}-${randomBytes(2).toString('hex')}`
}

export function getEvolveDir(stateDirOverride = null) {
  if (stateDirOverride) return path.resolve(String(stateDirOverride))
  if (process.env.ECOM_WORKFLOWS_EVOLVE_DIR) {
    return path.resolve(String(process.env.ECOM_WORKFLOWS_EVOLVE_DIR))
  }
  return path.join(os.homedir(), '.dsh', 'ecom-workflows', 'evolve')
}

function outcomesFilePath(stateDirOverride = null) {
  return path.join(getEvolveDir(stateDirOverride), 'outcomes.jsonl')
}

function changelogFilePath(stateDirOverride = null) {
  return path.join(getEvolveDir(stateDirOverride), 'changelog.jsonl')
}

function backupsDirPath(stateDirOverride = null) {
  return path.join(getEvolveDir(stateDirOverride), 'backups')
}

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return []
  const out = []
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue
    try {
      out.push(JSON.parse(line))
    } catch {
      // Skip malformed line without corrupting reader
    }
  }
  return out
}

function writeJsonlAtomic(filePath, rows) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const text = rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : '')
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, text, 'utf8')
  fs.renameSync(tmp, filePath)
}

function appendJsonl(filePath, entry) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.appendFileSync(filePath, JSON.stringify(entry) + '\n', 'utf8')
}

export function extractValidatorIssueSlug(valNodeId, errText = '') {
  const s = String(errText || '').toLowerCase()
  if (/secret|token|api key|credential|bearer/.test(s)) return 'secret-leak'
  if (/em dash|en dash/.test(s)) return 'forbidden-dash'
  if (/word count is too low/.test(s)) return 'word-count-low'
  if (/unique external/.test(s)) return 'insufficient-sources'
  if (/geminichaturl/.test(s)) return 'invalid-gemini-url'
  if (/last 3 days/.test(s)) return 'missing-last3d-window'
  if (/today window/.test(s)) return 'missing-today-window'
  if (/roas mismatch|blended\.mer/.test(s)) return 'roas-mer-mismatch'
  if (/cpa mismatch|aov mismatch|outboundcpc|cvr mismatch/.test(s)) return 'math-mismatch'
  if (/campaign spend sum|pagination/.test(s)) return 'pagination-spend-gap'
  if (/requiresapproval/.test(s)) return 'missing-approval-flag'
  if (/ftyp|magic header/.test(s)) return 'invalid-media-header'
  if (/aspect ratio/.test(s)) return 'aspect-ratio-mismatch'
  if (/placeholder|nan/.test(s)) return 'placeholder-or-nan'
  if (/missing required section|learning_doc/i.test(s)) return 'missing-learning-section'
  if (/unknown receipt id|unverified receipt|cite at least/i.test(s)) return 'unverified-receipt-id'
  if (/learning index|round-1|round-2|minimum .* sources/i.test(s)) return 'learning-index-gate'
  if (/shot_map_sheet|jpeg|magic/i.test(s)) return 'missing-shot-map'
  if (/missing cut|cut parity|blueprint\.json/i.test(s)) return 'cut-parity-mismatch'
  if (/watch original \+ fill|empty swap/i.test(s)) return 'unfinished-dissection-slot'
  if (/file not found|missing or empty|directory not found/.test(s)) return 'missing-output-file'
  const cleanId = String(valNodeId || 'validator')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `validator-fail-${cleanId || 'gate'}`
}

function allowedRootsFor(rootHint = null) {
  const roots = []
  const add = (dir) => {
    if (!dir) return
    const abs = path.resolve(String(dir))
    if (!roots.some((r) => normKey(r) === normKey(abs))) roots.push(abs)
  }

  for (const r of resolveWorkflowRoots(rootHint)) {
    add(path.join(r, 'workflows'))
    add(path.join(r, '.agents', 'skills'))
  }
  if (rootHint) {
    add(path.join(path.resolve(String(rootHint)), 'workflows'))
    add(path.join(path.resolve(String(rootHint)), '.agents', 'skills'))
  }
  add(path.join(BUNDLED_REPO_ROOT, 'workflows'))

  const pkgsDir = path.join(BUNDLED_REPO_ROOT, 'packages')
  if (fs.existsSync(pkgsDir) && fs.statSync(pkgsDir).isDirectory()) {
    for (const entry of fs.readdirSync(pkgsDir)) {
      if (!entry.startsWith('ecom-')) continue
      add(path.join(pkgsDir, entry, 'skills'))
    }
  }
  return roots
}

export function assertAllowedEvolveTarget(targetPath, rootHint = null) {
  const raw = String(targetPath ?? '').trim()
  if (!raw) throw new Error('Target file path is required.')
  const abs = path.isAbsolute(raw)
    ? path.resolve(raw)
    : path.resolve(rootHint || BUNDLED_REPO_ROOT, raw)
  const allowed = allowedRootsFor(rootHint)
  const matched = allowed.find((base) => isInsideDir(base, abs))
  if (!matched) {
    throw new Error(
      `Refusing to access "${abs}". Evolve is strictly limited to workflows/, packages/ecom-*/skills/, and .agents/skills/.`,
    )
  }
  const relLabel = path.relative(path.dirname(matched), abs).split(path.sep).join('/')
  return { absPath: abs, relLabel }
}

export function logOutcome({
  kind = 'validator',
  verdict = 'fail',
  workflowId = '',
  skill = '',
  issue = '',
  caseId = '',
  note = '',
  metrics = null,
  stateDir = null,
} = {}) {
  const cleanKind = String(kind || 'validator').trim().toLowerCase()
  const cleanVerdict = String(verdict || 'fail').trim().toLowerCase()
  if (!VALID_KINDS.has(cleanKind)) {
    throw new Error(`Invalid outcome kind "${kind}". Use one of: ${[...VALID_KINDS].join(', ')}`)
  }
  if (!VALID_VERDICTS.has(cleanVerdict)) {
    throw new Error(`Invalid outcome verdict "${verdict}". Use win, fail, or fix.`)
  }
  const cleanNote = String(note || '').trim().slice(0, 1200)
  const leak = containsSecret(cleanNote) || containsSecret(issue) || containsSecret(caseId)
  if (leak) {
    throw new Error(`Refusing to log outcome containing possible secret (${leak}).`)
  }
  const record = {
    id: shortId('out'),
    at: new Date().toISOString(),
    kind: cleanKind,
    verdict: cleanVerdict,
    workflowId: String(workflowId || '').trim(),
    skill: String(skill || '').trim(),
    issue: String(issue || '').trim(),
    caseId: String(caseId || '').trim(),
    note: cleanNote,
    ...(metrics && typeof metrics === 'object' ? { metrics } : {}),
    absorbedBy: null,
  }
  appendJsonl(outcomesFilePath(stateDir), record)
  return record
}

export function computeOutcomeDigest({ workflowId = '', skill = '', stateDir = null } = {}) {
  const wfFilter = String(workflowId || '').trim()
  const skFilter = String(skill || '').trim()
  const allRows = readJsonl(outcomesFilePath(stateDir))
  const rows = allRows.filter((o) => {
    if (wfFilter && o.workflowId && o.workflowId !== wfFilter) return false
    if (wfFilter && !o.workflowId) return false
    if (skFilter && o.skill !== skFilter) return false
    return true
  })

  // Group by (workflowId, skill, kind, issue); collapse retries of the same caseId to its latest verdict.
  const groups = new Map()
  let unclassifiedFailCount = 0
  let openFailureCount = 0

  for (const o of rows) {
    if (!o.issue || !o.caseId) {
      if (!o.absorbedBy && o.verdict === 'fail') {
        unclassifiedFailCount += 1
        openFailureCount += 1
      }
      continue
    }
    const keyArr = [o.workflowId || '', o.skill || '', o.kind || '', o.issue || '']
    const token = JSON.stringify(keyArr)
    if (!groups.has(token)) groups.set(token, { key: keyArr, cases: new Map() })
    groups.get(token).cases.set(o.caseId, o)
  }

  const reviewItems = []
  for (const { key: [wfId, sk, kind, issue], cases } of groups.values()) {
    const activeFails = [...cases.values()].filter((r) => !r.absorbedBy && r.verdict === 'fail')
    openFailureCount += activeFails.length
    if (activeFails.length < 2) continue
    const sortedFails = [...activeFails].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    reviewItems.push({
      workflowId: wfId,
      skill: sk,
      kind,
      issue,
      count: activeFails.length,
      caseIds: activeFails.map((r) => r.caseId),
      outcomeIds: activeFails.map((r) => r.id),
      latestNote: sortedFails[0]?.note || '',
      latestAt: sortedFails[0]?.at || '',
    })
  }
  reviewItems.sort((a, b) => b.count - a.count || a.issue.localeCompare(b.issue))

  const recentOutcomes = [...rows].reverse().slice(0, 20)
  return {
    totalOutcomes: rows.length,
    openFailureCount,
    unclassifiedFailCount,
    reviewItems,
    recentOutcomes,
  }
}

export function createEvolutionSnapshot({
  filePath,
  reason,
  workflowId = '',
  skill = '',
  outcomeIds = [],
  rootHint = null,
  stateDir = null,
} = {}) {
  const cleanReason = String(reason || '').trim()
  if (!cleanReason) {
    throw new Error('A short reason is required before snapshotting a workflow, skill, or script.')
  }
  const leak = containsSecret(cleanReason)
  if (leak) {
    throw new Error(`Refusing to record snapshot reason containing possible secret (${leak}).`)
  }
  const { absPath, relLabel } = assertAllowedEvolveTarget(filePath, rootHint)
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    throw new Error(`File not found: ${absPath}`)
  }
  const buf = fs.readFileSync(absPath)
  const evoId = shortId('evo')
  const backupPath = path.join(backupsDirPath(stateDir), evoId, 'snapshot')
  fs.mkdirSync(path.dirname(backupPath), { recursive: true })
  fs.writeFileSync(backupPath, buf)

  const record = {
    id: evoId,
    status: 'pending',
    action: 'snapshot',
    filePath: absPath,
    relLabel,
    reason: cleanReason.slice(0, 600),
    workflowId: String(workflowId || '').trim(),
    skill: String(skill || '').trim(),
    outcomeIds: Array.isArray(outcomeIds) ? outcomeIds.map((x) => String(x).trim()).filter(Boolean) : [],
    backupPath,
    beforeSha256: sha256Hex(buf),
    afterSha256: null,
    evidence: '',
    createdAt: new Date().toISOString(),
    verifiedAt: null,
    rolledBackAt: null,
    rollbackReason: '',
  }
  appendJsonl(changelogFilePath(stateDir), record)
  return record
}

export function verifyEvolution({
  evoId,
  evidence,
  rootHint = null,
  stateDir = null,
} = {}) {
  const cleanId = String(evoId || '').trim()
  const cleanEvidence = String(evidence || '').trim()
  if (!cleanId) throw new Error('evoId is required.')
  if (!cleanEvidence) throw new Error('Verification evidence describing what test passed is required.')
  const leak = containsSecret(cleanEvidence)
  if (leak) throw new Error(`Refusing to store verification evidence containing possible secret (${leak}).`)

  const logFile = changelogFilePath(stateDir)
  const rows = readJsonl(logFile)
  const idx = rows.findIndex((r) => r.id === cleanId)
  if (idx < 0) throw new Error(`Evolution snapshot not found: ${cleanId}`)
  const evo = rows[idx]
  if (evo.status !== 'pending') {
    throw new Error(`Evolution "${cleanId}" is already ${evo.status}.`)
  }
  assertAllowedEvolveTarget(evo.filePath, rootHint)
  if (!fs.existsSync(evo.filePath)) {
    throw new Error(`Target file no longer exists on disk: ${evo.filePath}`)
  }

  // Run automatic syntax check for JS/MJS and Python files before allowing verification.
  const ext = path.extname(evo.filePath).toLowerCase()
  if (ext === '.js' || ext === '.mjs') {
    const check = spawnSync(process.execPath, ['--check', evo.filePath], {
      encoding: 'utf8',
      shell: false,
      windowsHide: true,
      timeout: 15_000,
    })
    if (check.status !== 0) {
      throw new Error(`Syntax check failed for ${evo.filePath}: ${(check.stderr || check.stdout || 'unknown error').trim()}`)
    }
  } else if (ext === '.py') {
    let pyRan = false
    for (const pyBin of ['python', 'python3']) {
      const check = spawnSync(pyBin, ['-m', 'py_compile', evo.filePath], {
        encoding: 'utf8',
        shell: false,
        windowsHide: true,
        timeout: 15_000,
      })
      if (check.error && check.error.code === 'ENOENT') continue
      pyRan = true
      if (check.status !== 0) {
        throw new Error(
          `Python syntax check failed for ${evo.filePath}: ${(check.stderr || check.stdout || check.error?.message || 'unknown error').trim()}`,
        )
      }
      break
    }
    if (!pyRan) {
      // Python not installed on this machine; allow verification without blocking.
    }
  }

  const afterBuf = fs.readFileSync(evo.filePath)
  evo.afterSha256 = sha256Hex(afterBuf)
  evo.status = 'verified'
  evo.evidence = cleanEvidence.slice(0, 800)
  evo.verifiedAt = new Date().toISOString()
  rows[idx] = evo
  writeJsonlAtomic(logFile, rows)

  let absorbedCount = 0
  if (Array.isArray(evo.outcomeIds) && evo.outcomeIds.length > 0) {
    const idSet = new Set(evo.outcomeIds)
    const outFile = outcomesFilePath(stateDir)
    const outRows = readJsonl(outFile)
    let touched = false
    for (const o of outRows) {
      if (idSet.has(o.id) && !o.absorbedBy) {
        o.absorbedBy = cleanId
        absorbedCount += 1
        touched = true
      }
    }
    if (touched) writeJsonlAtomic(outFile, outRows)
  }

  return { ok: true, evolution: evo, absorbedCount }
}

export function rollbackEvolution({
  evoId,
  reason = '',
  rootHint = null,
  stateDir = null,
} = {}) {
  const cleanId = String(evoId || '').trim()
  if (!cleanId) throw new Error('evoId is required.')
  const logFile = changelogFilePath(stateDir)
  const rows = readJsonl(logFile)
  const idx = rows.findIndex((r) => r.id === cleanId)
  if (idx < 0) throw new Error(`Evolution snapshot not found: ${cleanId}`)
  const evo = rows[idx]
  assertAllowedEvolveTarget(evo.filePath, rootHint)
  if (!evo.backupPath || !fs.existsSync(evo.backupPath)) {
    throw new Error(`Backup file missing for evolution "${cleanId}": ${evo.backupPath}`)
  }
  const origBuf = fs.readFileSync(evo.backupPath)
  fs.mkdirSync(path.dirname(evo.filePath), { recursive: true })
  fs.writeFileSync(evo.filePath, origBuf)

  evo.status = 'rolled_back'
  evo.rolledBackAt = new Date().toISOString()
  evo.rollbackReason = String(reason || 'Rolled back to snapshot.').trim().slice(0, 400)
  rows[idx] = evo
  writeJsonlAtomic(logFile, rows)
  return { ok: true, evolution: evo }
}

export function listEvolutions({ workflowId = '', skill = '', limit = 30, stateDir = null } = {}) {
  const wfFilter = String(workflowId || '').trim()
  const skFilter = String(skill || '').trim()
  const rows = readJsonl(changelogFilePath(stateDir)).filter((r) => {
    if (wfFilter && r.workflowId && r.workflowId !== wfFilter) return false
    if (wfFilter && !r.workflowId) return false
    if (skFilter && r.skill !== skFilter) return false
    return true
  })
  return rows.reverse().slice(0, Math.max(1, Math.min(200, Number(limit) || 30)))
}

function findSkillFileOnDisk(skillSlug, rootHint = null) {
  const slug = String(skillSlug || '').trim()
  if (!slug || !/^[a-z0-9._-]+$/i.test(slug)) return null
  const candidates = []
  if (rootHint) candidates.push(path.join(path.resolve(String(rootHint)), '.agents', 'skills', slug, 'SKILL.md'))
  for (const r of resolveWorkflowRoots(rootHint)) {
    candidates.push(path.join(r, '.agents', 'skills', slug, 'SKILL.md'))
  }
  candidates.push(path.join(BUNDLED_REPO_ROOT, 'packages', 'ecom-workflows', 'skills', slug, 'SKILL.md'))
  const pkgsDir = path.join(BUNDLED_REPO_ROOT, 'packages')
  if (fs.existsSync(pkgsDir) && fs.statSync(pkgsDir).isDirectory()) {
    for (const entry of fs.readdirSync(pkgsDir)) {
      if (!entry.startsWith('ecom-') || entry === 'ecom-workflows') continue
      candidates.push(path.join(pkgsDir, entry, 'skills', slug, 'SKILL.md'))
    }
  }
  for (const p of candidates) {
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p
  }
  return null
}

function statAsset(fullPath, kind, label, slug, baseRoot) {
  const st = fs.statSync(fullPath)
  const relPath = baseRoot && isInsideDir(baseRoot, fullPath)
    ? path.relative(baseRoot, fullPath).split(path.sep).join('/')
    : path.basename(fullPath)
  return {
    kind,
    label,
    slug,
    path: fullPath,
    relPath,
    exists: true,
    bytes: st.size,
    updatedAt: st.mtime.toISOString(),
  }
}

export function inspectWorkflowAssets(rootHint, workflowId) {
  const wf = getWorkflow(rootHint, workflowId)
  const sourceRoot = wf.sourceRoot || BUNDLED_REPO_ROOT
  const wfDir = path.join(sourceRoot, 'workflows', wf.id)
  const assets = []

  if (fs.existsSync(wfDir) && fs.statSync(wfDir).isDirectory()) {
    for (const name of fs.readdirSync(wfDir).sort()) {
      const full = path.join(wfDir, name)
      if (!fs.statSync(full).isFile()) continue
      if (name === 'workflow.json') assets.push(statAsset(full, 'workflow', name, wf.id, sourceRoot))
      else if (name === 'BLUEPRINT.md') assets.push(statAsset(full, 'blueprint', name, wf.id, sourceRoot))
      else if (name.endsWith('.mjs') || name.endsWith('.js') || name.endsWith('.py')) assets.push(statAsset(full, 'script', name, wf.id, sourceRoot))
      else if (name.endsWith('.md')) assets.push(statAsset(full, 'doc', name, wf.id, sourceRoot))
    }
  }

  const skillSlugs = wf.compiled?.inventory?.skills || []
  for (const slug of skillSlugs) {
    const skillFile = findSkillFileOnDisk(slug, rootHint)
    if (skillFile) {
      assets.push(statAsset(skillFile, 'skill', `${slug}/SKILL.md`, slug, BUNDLED_REPO_ROOT))
    }
  }

  return {
    workflowId: wf.id,
    workflowName: wf.name,
    sourceRoot,
    assets,
  }
}

export function readAllowedWorkflowAsset(rootHint, targetPath) {
  const { absPath, relLabel } = assertAllowedEvolveTarget(targetPath, rootHint)
  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    throw new Error(`Asset not found: ${absPath}`)
  }
  const st = fs.statSync(absPath)
  const raw = fs.readFileSync(absPath, 'utf8')
  const truncated = st.size > MAX_ASSET_BYTES
  return {
    path: absPath,
    relLabel,
    sizeBytes: st.size,
    truncated,
    content: truncated ? raw.slice(0, MAX_ASSET_BYTES) + '\n\n... [truncated at 120 KB]' : raw,
  }
}
