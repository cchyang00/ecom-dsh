import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { autoLayoutWorkflow, compileWorkflowBlueprint, NODE_TYPE_META } from './compiler.js'

const ALLOWED_TYPES = new Set(Object.keys(NODE_TYPE_META))
const DEFAULT_ACCENT = '#4d6bfe'
export const BUNDLED_REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

function hasWorkflowsDir(candidate) {
  if (!candidate) return false
  try {
    const dir = path.join(path.resolve(String(candidate)), 'workflows')
    return fs.existsSync(dir) && fs.statSync(dir).isDirectory()
  } catch {
    return false
  }
}

function normRootKey(dirPath) {
  const abs = path.resolve(String(dirPath))
  return process.platform === 'win32' ? abs.toLowerCase() : abs
}

export function resolveWorkflowRoots(hintCwd = null) {
  const candidates = [
    process.env.ECOM_WORKFLOWS_ROOT || '',
    hintCwd || '',
    process.cwd(),
    path.join(os.homedir(), '.dsh', 'ecom-workflows'),
    BUNDLED_REPO_ROOT,
  ]
  const seen = new Set()
  const out = []
  for (const raw of candidates) {
    if (!raw || !hasWorkflowsDir(raw)) continue
    const abs = path.resolve(String(raw))
    const key = normRootKey(abs)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(abs)
  }
  return out
}

export function resolveWorkflowRootForId(hintCwd, workflowId) {
  const id = sanitizeSlug(workflowId)
  const roots = resolveWorkflowRoots(hintCwd)
  for (const r of roots) {
    try {
      const wfDir = resolveInside(path.join(r, 'workflows'), id)
      const wfPath = path.join(wfDir, 'workflow.json')
      if (fs.existsSync(wfPath) && fs.statSync(wfPath).isFile()) {
        return r
      }
    } catch {
      // skip invalid path candidate
    }
  }
  if (hintCwd) return path.resolve(String(hintCwd))
  return roots[0] || BUNDLED_REPO_ROOT
}

export function resolveWriteRoot(hintCwd = null) {
  if (process.env.ECOM_WORKFLOWS_ROOT) {
    return path.resolve(String(process.env.ECOM_WORKFLOWS_ROOT))
  }
  if (hasWorkflowsDir(hintCwd)) return path.resolve(String(hintCwd))
  if (hasWorkflowsDir(process.cwd())) return path.resolve(process.cwd())
  if (hasWorkflowsDir(BUNDLED_REPO_ROOT)) return BUNDLED_REPO_ROOT
  return path.resolve(String(hintCwd || process.cwd()))
}

export function sanitizeSlug(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error(`Invalid workflow slug: ${JSON.stringify(raw)}`)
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

export function normalizeStringList(raw, { splitCommas = true } = {}) {
  const items = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(splitCommas ? /[\r\n,]+/ : /[\r\n]+/)
      : []
  const seen = new Set()
  const out = []
  for (const entry of items) {
    const cleaned = String(entry ?? '').trim()
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    out.push(cleaned)
  }
  return out
}

function normalizeNode(raw, idx) {
  if (!raw || typeof raw !== 'object') return null
  const rawType = String(raw.type || 'skill').trim().toLowerCase()
  const type = ALLOWED_TYPES.has(rawType) ? rawType : 'skill'
  const id = (() => {
    try {
      return sanitizeSlug(raw.id || `step-${idx + 1}`)
    } catch {
      return `step-${idx + 1}`
    }
  })()
  const cfg = raw.config && typeof raw.config === 'object' ? raw.config : {}
  const plugins = normalizeStringList(cfg.plugins)
  const skills = normalizeStringList([
    ...(Array.isArray(cfg.skills) ? cfg.skills : normalizeStringList(cfg.skills)),
    ...(cfg.skillRef ? [cfg.skillRef] : []),
  ])
  const tools = normalizeStringList(
    Array.isArray(cfg.tools) && cfg.tools.length > 0
      ? cfg.tools
      : typeof cfg.tools === 'string' && cfg.tools.trim()
        ? cfg.tools
        : cfg.toolHint || '',
  )
  const memory = normalizeStringList(cfg.memory)
  const hardRules = normalizeStringList(cfg.hardRules, { splitCommas: false })

  return {
    id,
    type,
    title: String(raw.title ?? NODE_TYPE_META[type].label).trim() || NODE_TYPE_META[type].label,
    subtitle: String(raw.subtitle ?? '').trim(),
    x: Number.isFinite(Number(raw.x)) ? Math.round(Number(raw.x)) : 60 + idx * 340,
    y: Number.isFinite(Number(raw.y)) ? Math.round(Number(raw.y)) : 120,
    config: {
      ...(cfg.skillRef ? { skillRef: String(cfg.skillRef).trim() } : skills[0] ? { skillRef: skills[0] } : {}),
      ...(skills.length ? { skills } : {}),
      ...(plugins.length ? { plugins } : {}),
      ...(tools.length ? { tools } : {}),
      ...(memory.length ? { memory } : {}),
      ...(hardRules.length ? { hardRules } : {}),
      ...(cfg.subagentRole ? { subagentRole: String(cfg.subagentRole).trim() } : {}),
      ...(cfg.composioToolkit ? { composioToolkit: String(cfg.composioToolkit).trim() } : {}),
      ...(cfg.targetUrl ? { targetUrl: String(cfg.targetUrl).trim() } : {}),
      ...(cfg.outputLane ? { outputLane: String(cfg.outputLane).trim() } : {}),
      ...(cfg.workflowId ? { workflowId: sanitizeSlug(cfg.workflowId) } : {}),
      ...(cfg.botId ? { botId: String(cfg.botId).trim() } : {}),
      ...(cfg.toolHint ? { toolHint: String(cfg.toolHint).trim() } : tools.length ? { toolHint: tools.join(', ') } : {}),
      ...(cfg.instructions ? { instructions: String(cfg.instructions).trim() } : {}),
      ...(cfg.expectedOutput ? { expectedOutput: String(cfg.expectedOutput).trim() } : {}),
      ...(cfg.validatorScript ? { validatorScript: String(cfg.validatorScript).trim() } : {}),
      ...(cfg.requireApproval ? { requireApproval: Boolean(cfg.requireApproval) } : {}),
      ...(cfg.agyModel ? { agyModel: String(cfg.agyModel).trim() } : {}),
      ...(cfg.agyMode ? { agyMode: String(cfg.agyMode).trim() } : {}),
      ...(cfg.codexTaskType ? { codexTaskType: String(cfg.codexTaskType).trim() } : {}),
      ...(cfg.codexSandbox ? { codexSandbox: String(cfg.codexSandbox).trim() } : {}),
      ...(cfg.codexModel ? { codexModel: String(cfg.codexModel).trim() } : {}),
    },
  }
}

function normalizeEdge(raw, idx) {
  if (!raw || typeof raw !== 'object') return null
  const from = String(raw.from ?? '').trim()
  const to = String(raw.to ?? '').trim()
  if (!from || !to) return null
  const id = String(raw.id || `e-${from}-${to}-${idx + 1}`).trim()
  return {
    id,
    from,
    to,
    ...(raw.label ? { label: String(raw.label).trim() } : {}),
  }
}

export function normalizeWorkflow(raw, fallbackId = null) {
  const name = String(raw?.name ?? fallbackId ?? 'Untitled Workflow').trim() || 'Untitled Workflow'
  const id = sanitizeSlug(raw?.id || fallbackId || name)
  const nodes = (Array.isArray(raw?.nodes) ? raw.nodes : []).map(normalizeNode).filter(Boolean)
  const edges = (Array.isArray(raw?.edges) ? raw.edges : []).map(normalizeEdge).filter(Boolean)
  return {
    id,
    name,
    description: String(raw?.description ?? '').trim(),
    accent: String(raw?.accent ?? DEFAULT_ACCENT).trim() || DEFAULT_ACCENT,
    updatedAt: String(raw?.updatedAt ?? new Date().toISOString()),
    plugins: normalizeStringList(raw?.plugins),
    skills: normalizeStringList(raw?.skills),
    memory: normalizeStringList(raw?.memory),
    hardRules: normalizeStringList(raw?.hardRules, { splitCommas: false }),
    parallelStrategy: String(raw?.parallelStrategy ?? '').trim(),
    nodes,
    edges,
  }
}

export function createStarterWorkflowSpec(name = 'New Workflow') {
  const id = sanitizeSlug(name)
  return autoLayoutWorkflow({
    id,
    name: String(name).trim() || 'New Workflow',
    description: 'Describe what this workflow achieves end to end.',
    accent: '#4d6bfe',
    updatedAt: new Date().toISOString(),
    plugins: ['ecom-dsh-composio', 'dsh-mnemon'],
    skills: ['composio'],
    memory: ['dsh-mnemon'],
    hardRules: [
      'Never invent metrics, URLs, or file paths.',
      'Run the validator gate before delivering outputs.',
    ],
    parallelStrategy: 'Run independent read-only steps in parallel onto disjoint output lanes.',
    nodes: [
      {
        id: 'trigger',
        type: 'trigger',
        title: 'Goal & Inputs',
        subtitle: 'User request and target outcome',
        x: 60,
        y: 120,
        config: {
          instructions: 'Clarify exact inputs and constraints before starting.',
          hardRules: ['Lock target output path before writing files.'],
        },
      },
      {
        id: 'run-skill',
        type: 'skill',
        title: 'Run Saved Skill',
        subtitle: 'Composio or local SKILL.md',
        x: 400,
        y: 120,
        config: {
          skillRef: 'composio',
          skills: ['composio'],
          plugins: ['ecom-dsh-composio'],
          tools: ['COMPOSIO_SEARCH_SKILLS', 'COMPOSIO_SEARCH_TOOLS'],
          instructions: 'Load the bound skill first and follow every step and rule.',
        },
      },
      {
        id: 'verify',
        type: 'validate',
        title: 'Hard Validator Gate',
        subtitle: 'Zero-hallucination check',
        x: 740,
        y: 120,
        config: {
          instructions: 'Verify real files and outputs on disk before finishing.',
        },
      },
      {
        id: 'output',
        type: 'output',
        title: 'Final Output',
        subtitle: 'Verified summary and links',
        x: 1080,
        y: 120,
        config: {
          memory: ['dsh-mnemon'],
          expectedOutput: 'Short summary with verified paths and checks.',
        },
      },
    ],
    edges: [
      { id: 'e1', from: 'trigger', to: 'run-skill' },
      { id: 'e2', from: 'run-skill', to: 'verify' },
      { id: 'e3', from: 'verify', to: 'output', label: 'Pass' },
    ],
  })
}

export function listWorkflows(workspaceRoot, { includeFallbacks = true } = {}) {
  const roots = includeFallbacks
    ? resolveWorkflowRoots(workspaceRoot)
    : hasWorkflowsDir(workspaceRoot)
      ? [path.resolve(String(workspaceRoot))]
      : []
  const seenIds = new Set()
  const items = []
  for (const root of roots) {
    const wfRoot = path.join(root, 'workflows')
    if (!fs.existsSync(wfRoot) || !fs.statSync(wfRoot).isDirectory()) continue
    for (const entry of fs.readdirSync(wfRoot).sort()) {
      let wfDir
      try {
        wfDir = resolveInside(wfRoot, entry)
      } catch {
        continue
      }
      const wfPath = path.join(wfDir, 'workflow.json')
      if (!fs.existsSync(wfPath) || !fs.statSync(wfPath).isFile()) continue
      try {
        const raw = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
        const wf = normalizeWorkflow(raw, entry)
        if (seenIds.has(wf.id)) continue
        seenIds.add(wf.id)
        const compiled = compileWorkflowBlueprint(wf)
        const inv = compiled.inventory || {}
        items.push({
          id: wf.id,
          name: wf.name,
          description: wf.description,
          accent: wf.accent,
          updatedAt: wf.updatedAt,
          sourceRoot: root,
          nodeCount: wf.nodes.length,
          edgeCount: wf.edges.length,
          stageCount: compiled.stageCount,
          pluginCount: (inv.plugins || []).length,
          skillCount: (inv.skills || []).length,
          toolCount: (inv.tools || []).length,
          hardRuleCount: (inv.hardRules || []).length,
          parallelStageCount: (inv.parallelStages || []).length,
          valid: compiled.ok,
          errorCount: compiled.errors.length,
        })
      } catch {
        // Skip malformed workflow manifests gracefully.
      }
    }
  }
  return items.sort((a, b) => a.name.localeCompare(b.name))
}

export function getWorkflow(workspaceRoot, workflowId) {
  const rawId = String(workflowId ?? '').trim()
  if (!rawId || rawId.includes('..') || rawId.includes('/') || rawId.includes('\\')) {
    throw new Error(`Invalid workflow slug: ${JSON.stringify(workflowId)}`)
  }
  const id = sanitizeSlug(rawId)
  const candidates = []
  if (workspaceRoot) candidates.push(path.resolve(String(workspaceRoot)))
  for (const r of resolveWorkflowRoots(workspaceRoot)) {
    if (!candidates.some((c) => normRootKey(c) === normRootKey(r))) candidates.push(r)
  }
  for (const root of candidates) {
    const wfRoot = path.join(root, 'workflows')
    if (!fs.existsSync(wfRoot)) continue
    let wfDir
    try {
      wfDir = resolveInside(wfRoot, id)
    } catch {
      continue
    }
    const wfPath = path.join(wfDir, 'workflow.json')
    if (!fs.existsSync(wfPath)) continue
    const raw = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
    const workflow = normalizeWorkflow(raw, id)
    return {
      ...workflow,
      sourceRoot: root,
      compiled: compileWorkflowBlueprint(workflow),
    }
  }
  throw new Error(`Workflow not found: ${id}`)
}

export function saveWorkflow(workspaceRoot, spec, { applyAutoLayout = false } = {}) {
  const normalized = normalizeWorkflow({
    ...spec,
    updatedAt: new Date().toISOString(),
  })
  const finalWf = applyAutoLayout ? autoLayoutWorkflow(normalized) : normalized
  const compiled = compileWorkflowBlueprint(finalWf)
  const targetRoot = workspaceRoot ? path.resolve(String(workspaceRoot)) : resolveWriteRoot(null)
  const wfRoot = path.join(targetRoot, 'workflows')
  fs.mkdirSync(wfRoot, { recursive: true })
  const wfDir = resolveInside(wfRoot, finalWf.id)
  fs.mkdirSync(wfDir, { recursive: true })
  const wfPath = path.join(wfDir, 'workflow.json')
  const bpPath = path.join(wfDir, 'BLUEPRINT.md')
  fs.writeFileSync(wfPath, JSON.stringify(finalWf, null, 2) + '\n', 'utf8')
  fs.writeFileSync(bpPath, compiled.markdown + '\n', 'utf8')
  return {
    ...finalWf,
    sourceRoot: targetRoot,
    blueprintPath: bpPath,
    compiled,
  }
}

export function exportWorkflowJson(workspaceRoot, workflowId) {
  const wf = getWorkflow(workspaceRoot, workflowId)
  return {
    schemaVersion: 2,
    id: wf.id,
    name: wf.name,
    description: wf.description,
    accent: wf.accent,
    plugins: wf.plugins,
    skills: wf.skills,
    memory: wf.memory,
    hardRules: wf.hardRules,
    parallelStrategy: wf.parallelStrategy,
    nodes: wf.nodes,
    edges: wf.edges,
  }
}

export function importWorkflowSpec(workspaceRoot, rawInput, { applyAutoLayout = true } = {}) {
  let parsed = rawInput
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim()
    if (!trimmed) throw new Error('Workflow JSON is empty.')
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      throw new Error('Could not parse workflow JSON. Make sure it is valid JSON.')
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Workflow JSON must be an object with nodes and edges arrays.')
  }
  if (!Array.isArray(parsed.nodes)) {
    throw new Error('Workflow JSON is missing a nodes array.')
  }
  if (!Array.isArray(parsed.edges)) {
    throw new Error('Workflow JSON is missing an edges array.')
  }
  const hasPositions = parsed.nodes.every((n) => n && Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y)))
  return saveWorkflow(workspaceRoot, parsed, {
    applyAutoLayout: applyAutoLayout || !hasPositions,
  })
}

export function deleteWorkflow(workspaceRoot, workflowId) {
  const rawId = String(workflowId ?? '').trim()
  if (!rawId || rawId.includes('..') || rawId.includes('/') || rawId.includes('\\')) {
    throw new Error(`Invalid workflow slug: ${JSON.stringify(workflowId)}`)
  }
  const id = sanitizeSlug(rawId)
  const targetRoot = resolveWorkflowRootForId(workspaceRoot, id)
  const wfRoot = path.join(targetRoot, 'workflows')
  const wfDir = resolveInside(wfRoot, id)
  if (!fs.existsSync(wfDir)) {
    throw new Error(`Workflow not found: ${id}`)
  }
  fs.rmSync(wfDir, { recursive: true, force: true })
  return { deleted: true, id }
}
