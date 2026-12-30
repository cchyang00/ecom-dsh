import fs from 'node:fs'
import path from 'node:path'
import { autoLayoutWorkflow, compileWorkflowBlueprint, NODE_TYPE_META } from './compiler.js'

const ALLOWED_TYPES = new Set(Object.keys(NODE_TYPE_META))
const DEFAULT_ACCENT = '#4d6bfe'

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
  return {
    id,
    type,
    title: String(raw.title ?? NODE_TYPE_META[type].label).trim() || NODE_TYPE_META[type].label,
    subtitle: String(raw.subtitle ?? '').trim(),
    x: Number.isFinite(Number(raw.x)) ? Math.round(Number(raw.x)) : 60 + idx * 260,
    y: Number.isFinite(Number(raw.y)) ? Math.round(Number(raw.y)) : 120,
    config: {
      ...(cfg.skillRef ? { skillRef: String(cfg.skillRef).trim() } : {}),
      ...(cfg.composioToolkit ? { composioToolkit: String(cfg.composioToolkit).trim() } : {}),
      ...(cfg.targetUrl ? { targetUrl: String(cfg.targetUrl).trim() } : {}),
      ...(cfg.outputLane ? { outputLane: String(cfg.outputLane).trim() } : {}),
      ...(cfg.workflowId ? { workflowId: sanitizeSlug(cfg.workflowId) } : {}),
      ...(cfg.botId ? { botId: String(cfg.botId).trim() } : {}),
      ...(cfg.toolHint ? { toolHint: String(cfg.toolHint).trim() } : {}),
      ...(cfg.instructions ? { instructions: String(cfg.instructions).trim() } : {}),
      ...(cfg.expectedOutput ? { expectedOutput: String(cfg.expectedOutput).trim() } : {}),
      ...(cfg.validatorScript ? { validatorScript: String(cfg.validatorScript).trim() } : {}),
      ...(cfg.requireApproval ? { requireApproval: Boolean(cfg.requireApproval) } : {}),
      ...(cfg.agyModel ? { agyModel: String(cfg.agyModel).trim() } : {}),
      ...(cfg.agyMode ? { agyMode: String(cfg.agyMode).trim() } : {}),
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
    nodes: [
      {
        id: 'trigger',
        type: 'trigger',
        title: 'Goal & Inputs',
        subtitle: 'User request and target outcome',
        x: 60,
        y: 120,
        config: { instructions: 'Clarify exact inputs and constraints before starting.' },
      },
      {
        id: 'run-skill',
        type: 'skill',
        title: 'Run Saved Skill',
        subtitle: 'Composio or local SKILL.md',
        x: 340,
        y: 120,
        config: { instructions: 'Load the bound skill first and follow every step and rule.' },
      },
      {
        id: 'verify',
        type: 'validate',
        title: 'Hard Validator Gate',
        subtitle: 'Zero-hallucination check',
        x: 620,
        y: 120,
        config: { instructions: 'Verify real files and outputs on disk before finishing.' },
      },
      {
        id: 'output',
        type: 'output',
        title: 'Final Output',
        subtitle: 'Verified summary and links',
        x: 900,
        y: 120,
        config: { expectedOutput: 'Short summary with verified paths and checks.' },
      },
    ],
    edges: [
      { id: 'e1', from: 'trigger', to: 'run-skill' },
      { id: 'e2', from: 'run-skill', to: 'verify' },
      { id: 'e3', from: 'verify', to: 'output', label: 'Pass' },
    ],
  })
}

export function listWorkflows(workspaceRoot) {
  const wfRoot = path.join(workspaceRoot, 'workflows')
  if (!fs.existsSync(wfRoot) || !fs.statSync(wfRoot).isDirectory()) {
    return []
  }
  const items = []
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
      const compiled = compileWorkflowBlueprint(wf)
      items.push({
        id: wf.id,
        name: wf.name,
        description: wf.description,
        accent: wf.accent,
        updatedAt: wf.updatedAt,
        nodeCount: wf.nodes.length,
        edgeCount: wf.edges.length,
        valid: compiled.ok,
        errorCount: compiled.errors.length,
      })
    } catch {
      // Skip malformed workflow manifests gracefully.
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
  const wfRoot = path.join(workspaceRoot, 'workflows')
  const wfDir = resolveInside(wfRoot, id)
  const wfPath = path.join(wfDir, 'workflow.json')
  if (!fs.existsSync(wfPath)) {
    throw new Error(`Workflow not found: ${id}`)
  }
  const raw = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
  const workflow = normalizeWorkflow(raw, id)
  return {
    ...workflow,
    compiled: compileWorkflowBlueprint(workflow),
  }
}

export function saveWorkflow(workspaceRoot, spec, { applyAutoLayout = false } = {}) {
  const normalized = normalizeWorkflow({
    ...spec,
    updatedAt: new Date().toISOString(),
  })
  const finalWf = applyAutoLayout ? autoLayoutWorkflow(normalized) : normalized
  const wfRoot = path.join(workspaceRoot, 'workflows')
  fs.mkdirSync(wfRoot, { recursive: true })
  const wfDir = resolveInside(wfRoot, finalWf.id)
  fs.mkdirSync(wfDir, { recursive: true })
  const wfPath = path.join(wfDir, 'workflow.json')
  fs.writeFileSync(wfPath, JSON.stringify(finalWf, null, 2) + '\n', 'utf8')
  return {
    ...finalWf,
    compiled: compileWorkflowBlueprint(finalWf),
  }
}

export function exportWorkflowJson(workspaceRoot, workflowId) {
  const wf = getWorkflow(workspaceRoot, workflowId)
  return {
    schemaVersion: 1,
    id: wf.id,
    name: wf.name,
    description: wf.description,
    accent: wf.accent,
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
  const wfRoot = path.join(workspaceRoot, 'workflows')
  const wfDir = resolveInside(wfRoot, id)
  if (!fs.existsSync(wfDir)) {
    throw new Error(`Workflow not found: ${id}`)
  }
  fs.rmSync(wfDir, { recursive: true, force: true })
  return { deleted: true, id }
}
