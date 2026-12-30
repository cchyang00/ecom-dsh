export const NODE_TYPE_META = {
  trigger: { label: 'Trigger', color: '#4d6bfe', category: 'Triggers', hint: 'Starting goal, inputs, or schedule' },
  bot: { label: 'Bot', color: '#6366f1', category: 'Bots & Skills', hint: 'Delegate step to a dedicated bot' },
  skill: { label: 'Skill', color: '#7c3aed', category: 'Bots & Skills', hint: 'Composio saved skill or local SKILL.md' },
  antigravity: { label: 'Antigravity', color: '#1f2937', category: 'Bots & Skills', hint: 'Delegate step to Google Antigravity (Neon / Carbon / Orchestrator)' },
  codex: { label: 'Codex', color: '#0f172a', category: 'Bots & Skills', hint: 'Delegate step or review to official OpenAI Codex CLI' },
  composio: { label: 'Composio App', color: '#d97706', category: 'Apps & Browser', hint: 'Shopify, Meta Ads, Gmail, Drive, 500+ apps' },
  browser: { label: 'Browser', color: '#0284c7', category: 'Apps & Browser', hint: 'Attached Main Browser (default CDP 9355)' },
  'computer-use': { label: 'Computer Use', color: '#0d9488', category: 'Apps & Browser', hint: 'Desktop window control' },
  subagent: { label: 'Parallel Subagent', color: '#0ea5e9', category: 'Flow & Safety', hint: 'Run parallel helper on a disjoint lane' },
  validate: { label: 'Validator Gate', color: '#059669', category: 'Flow & Safety', hint: 'Hard mechanical verification check' },
  approval: { label: 'Human Approval', color: '#e11d48', category: 'Flow & Safety', hint: 'Pause for explicit owner confirmation' },
  output: { label: 'Output', color: '#334155', category: 'Output', hint: 'Final verified deliverable and /learn capture' },
}

export function compileWorkflowBlueprint(workflow, { botsMap = null, currentBotId = null } = {}) {
  const wf = workflow && typeof workflow === 'object' ? workflow : {}
  const nodes = Array.isArray(wf.nodes) ? wf.nodes : []
  const edges = Array.isArray(wf.edges) ? wf.edges : []
  const errors = []
  const warnings = []

  const nodeMap = new Map()
  for (const node of nodes) {
    if (!node || !node.id) {
      errors.push('Found a node missing an id.')
      continue
    }
    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node id: ${node.id}`)
      continue
    }
    nodeMap.set(node.id, node)
  }

  const incoming = new Map()
  const outgoing = new Map()
  const inDegree = new Map()
  for (const id of nodeMap.keys()) {
    incoming.set(id, [])
    outgoing.set(id, [])
    inDegree.set(id, 0)
  }

  for (const edge of edges) {
    if (!edge || !edge.from || !edge.to) {
      warnings.push('Ignored malformed edge missing from/to.')
      continue
    }
    if (!nodeMap.has(edge.from)) {
      errors.push(`Edge references missing source node: ${edge.from}`)
      continue
    }
    if (!nodeMap.has(edge.to)) {
      errors.push(`Edge references missing target node: ${edge.to}`)
      continue
    }
    if (edge.from === edge.to) {
      errors.push(`Self-loop detected on node: ${edge.from}`)
      continue
    }
    outgoing.get(edge.from).push(edge)
    incoming.get(edge.to).push(edge)
    inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1)
  }

  if (nodes.length === 0) {
    warnings.push('Workflow has no nodes yet.')
  }

  // Kahn's topological sort grouped into deterministic execution stages.
  const stages = []
  const orderedNodes = []
  const remaining = new Map(inDegree)
  let currentLevel = [...remaining.entries()]
    .filter(([, deg]) => deg === 0)
    .map(([id]) => id)
    .sort((a, b) => {
      const na = nodeMap.get(a)
      const nb = nodeMap.get(b)
      return (na?.x ?? 0) - (nb?.x ?? 0) || (na?.y ?? 0) - (nb?.y ?? 0)
    })

  const visited = new Set()
  while (currentLevel.length > 0) {
    stages.push(currentLevel.map((id) => nodeMap.get(id)))
    const nextSet = new Set()
    for (const id of currentLevel) {
      visited.add(id)
      orderedNodes.push(nodeMap.get(id))
      remaining.delete(id)
      for (const edge of outgoing.get(id) || []) {
        const nextDeg = (remaining.get(edge.to) ?? 1) - 1
        remaining.set(edge.to, nextDeg)
        if (nextDeg === 0) nextSet.add(edge.to)
      }
    }
    currentLevel = [...nextSet].sort((a, b) => {
      const na = nodeMap.get(a)
      const nb = nodeMap.get(b)
      return (na?.y ?? 0) - (nb?.y ?? 0) || (na?.x ?? 0) - (nb?.x ?? 0)
    })
  }

  if (visited.size < nodeMap.size) {
    const cycleNodes = [...nodeMap.keys()].filter((id) => !visited.has(id))
    errors.push(`Cycle detected involving nodes: ${cycleNodes.join(', ')}. Remove loop-back arrows to compile cleanly.`)
  }

  for (const node of nodeMap.values()) {
    const inCount = (incoming.get(node.id) || []).length
    const outCount = (outgoing.get(node.id) || []).length
    if (nodes.length > 1 && inCount === 0 && outCount === 0) {
      warnings.push(`Isolated node "${node.title || node.id}" has no connections.`)
    }
  }

  const ok = errors.length === 0
  const lines = [
    `# Workflow Blueprint: ${wf.name || wf.id || 'Untitled Workflow'}`,
    wf.description ? wf.description : '',
    '',
  ]

  if (errors.length > 0) {
    lines.push('## Validation Errors (Fix Before Running)')
    for (const e of errors) lines.push(`- ${e}`)
    lines.push('')
  }
  if (warnings.length > 0) {
    lines.push('## Warnings')
    for (const w of warnings) lines.push(`- ${w}`)
    lines.push('')
  }

  lines.push('## Execution Contract')
  lines.push('Follow every stage strictly in order. Do not skip validator gates or approval pauses. Never invent results or file paths.')
  lines.push('')

  stages.forEach((stageNodes, sIdx) => {
    lines.push(`### Stage ${sIdx + 1}${stageNodes.length > 1 ? ' (Parallel Eligible)' : ''}`)
    for (const node of stageNodes) {
      const meta = NODE_TYPE_META[node.type] || { label: node.type || 'Step' }
      const cfg = node.config && typeof node.config === 'object' ? node.config : {}
      const inEdges = incoming.get(node.id) || []
      const outEdges = outgoing.get(node.id) || []
      const inDesc = inEdges
        .map((e) => {
          const src = nodeMap.get(e.from)
          return `${src?.title || e.from}${e.label ? ` [${e.label}]` : ''}`
        })
        .join(', ')
      const outDesc = outEdges
        .map((e) => {
          const dst = nodeMap.get(e.to)
          return `${dst?.title || e.to}${e.label ? ` [${e.label}]` : ''}`
        })
        .join(', ')

      lines.push(`- **[${meta.label}] ${node.title || node.id}** (\`${node.id}\`)`)
      if (node.subtitle) lines.push(`  - Summary: ${node.subtitle}`)
      if (cfg.skillRef) {
        lines.push(`  - Skill: \`${cfg.skillRef}\` (load via COMPOSIO_USE_SKILL or local SKILL.md before executing).`)
      }
      if (node.type === 'antigravity' || cfg.agyModel) {
        const agyModel = cfg.agyModel || 'gemini-4-neon-high'
        const agyMode = cfg.agyMode || 'plan'
        lines.push(
          `  - Google Antigravity Step: Call \`antigravity_run\` (model: \`${agyModel}\`, mode: \`${agyMode}\`) with the step goal and upstream context, then verify its output before passing downstream.`,
        )
      }
      if (node.type === 'codex' || cfg.codexTaskType) {
        const codexTask = cfg.codexTaskType === 'review' ? 'review' : 'run'
        const codexSandbox = cfg.codexSandbox || 'read-only'
        const codexModel = cfg.codexModel ? `, model: \`${cfg.codexModel}\`` : ''
        if (codexTask === 'review') {
          lines.push(
            `  - OpenAI Codex Review Step: Call \`codex_review\` (uncommitted: true${codexModel}) with the step focus, then address or report findings downstream.`,
          )
        } else {
          lines.push(
            `  - OpenAI Codex Step: Call \`codex_run\` (sandbox: \`${codexSandbox}\`${codexModel}) with the step goal and upstream context, then verify its output before passing downstream.`,
          )
        }
      }
      if (cfg.composioToolkit) {
        lines.push(`  - Connected App: \`${cfg.composioToolkit}\` (via Composio OAuth; check ACTIVE connection first).`)
      }
      if (cfg.targetUrl) {
        lines.push(`  - Target URL: ${cfg.targetUrl} (via attached Main Browser).`)
      }
      if (cfg.outputLane) {
        lines.push(`  - Disjoint Output Lane: \`${cfg.outputLane}\`.`)
      }
      if (cfg.workflowId) {
        lines.push(
          `  - Subagent Universal Workflow: \`${cfg.workflowId}\`. Spawn an isolated subagent via \`workflow_run\` (workflowId: \`${cfg.workflowId}\`${cfg.outputLane ? `, outputLane: \`${cfg.outputLane}\`` : ''}) so it runs this universal workflow cleanly.`,
        )
      }
      if (cfg.botId) {
        if (currentBotId && cfg.botId === currentBotId) {
          lines.push(`  - Assigned Bot: \`${cfg.botId}\` (this is you). Execute this step directly yourself without spawning a recursive \`bot_run\`.`)
        } else {
          const botName = botsMap?.get?.(cfg.botId)?.name || cfg.botId
          lines.push(`  - Assigned Bot: \`${cfg.botId}\` (${botName}). Run via \`bot_run\` (or parallel \`bot_team_run\` for parallel stages) or its preset \`bot-${cfg.botId}\`.`)
        }
      }
      if (cfg.toolHint) lines.push(`  - Tool / App: ${cfg.toolHint}`)
      if (cfg.instructions) lines.push(`  - Exact Steps: ${cfg.instructions.replace(/\r?\n/g, ' ')}`)
      if (cfg.expectedOutput) lines.push(`  - Expected Output: ${cfg.expectedOutput}`)
      if (node.type === 'validate' || cfg.validatorScript) {
        lines.push(
          `  - HARD VALIDATION GATE: Verify every deliverable on disk${cfg.validatorScript ? ` (run \`${cfg.validatorScript}\`)` : ' (inspect real files, run checks, and confirm zero placeholders)'}. Fix any failure before moving forward.`,
        )
      }
      if (node.type === 'approval' || cfg.requireApproval) {
        lines.push('  - HUMAN APPROVAL PAUSE: Stop and ask the user for explicit confirmation before running downstream steps.')
      }
      if (inDesc) lines.push(`  - Inputs from: ${inDesc}`)
      if (outDesc) lines.push(`  - Hands off to: ${outDesc}`)
    }
    lines.push('')
  })

  return {
    ok,
    errors,
    warnings,
    nodeCount: nodeMap.size,
    edgeCount: edges.length,
    stageCount: stages.length,
    stages: stages.map((st, idx) => ({
      stage: idx + 1,
      nodeIds: st.map((n) => n.id),
    })),
    orderedNodeIds: orderedNodes.map((n) => n.id),
    markdown: lines.filter((l) => l !== undefined).join('\n').trim(),
  }
}

export function buildWorkflowSubagentPrompt(
  workflow,
  { task = '', outputLane = '', currentBotId = null, botsMap = null } = {},
) {
  const compiled = compileWorkflowBlueprint(workflow, { botsMap, currentBotId })
  const parts = [
    'Run this universal workflow stage by stage strictly in order. Never skip validator gates or approval pauses, and never invent file paths or results.',
    '',
    compiled.markdown,
  ]
  if (outputLane) {
    parts.push(
      '',
      '## Disjoint Output Lane',
      `Write your deliverable strictly inside \`${String(outputLane).trim()}\` and avoid colliding with parallel tasks.`,
    )
  }
  parts.push('', '## Assigned Inputs & Goal', String(task || 'Execute this workflow carefully.').trim())
  return parts.join('\n')
}

export function autoLayoutWorkflow(workflow, { xGap = 280, yGap = 150, startX = 60, startY = 80 } = {}) {
  const wf = workflow && typeof workflow === 'object' ? workflow : {}
  const nodes = Array.isArray(wf.nodes) ? wf.nodes.map((n) => ({ ...n })) : []
  const compiled = compileWorkflowBlueprint({ ...wf, nodes })
  const posById = new Map()

  const stageSizes = compiled.stages.map((s) => s.nodeIds.length)
  const maxRows = Math.max(1, ...stageSizes)
  const totalHeight = (maxRows - 1) * yGap

  compiled.stages.forEach((st, colIdx) => {
    const colHeight = (st.nodeIds.length - 1) * yGap
    const offsetY = startY + Math.max(0, Math.round((totalHeight - colHeight) / 2))
    st.nodeIds.forEach((id, rowIdx) => {
      posById.set(id, {
        x: startX + colIdx * xGap,
        y: offsetY + rowIdx * yGap,
      })
    })
  })

  let orphanIdx = 0
  const positioned = nodes.map((node) => {
    const pos = posById.get(node.id)
    if (pos) return { ...node, x: pos.x, y: pos.y }
    const x = startX + orphanIdx * xGap
    const y = startY + totalHeight + yGap
    orphanIdx += 1
    return { ...node, x, y }
  })

  return {
    ...wf,
    nodes: positioned,
  }
}
