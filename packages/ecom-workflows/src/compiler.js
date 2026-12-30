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

function uniqueList(values, { splitCommas = true } = {}) {
  const seen = new Set()
  const out = []
  for (const raw of values) {
    const parts = Array.isArray(raw)
      ? raw
      : typeof raw === 'string'
        ? raw.split(splitCommas ? /[\r\n,]+/ : /[\r\n]+/)
        : []
    for (const part of parts) {
      const cleaned = String(part ?? '').trim()
      if (!cleaned || seen.has(cleaned)) continue
      seen.add(cleaned)
      out.push(cleaned)
    }
  }
  return out
}

export function extractNodeCapabilities(node) {
  const cfg = node && node.config && typeof node.config === 'object' ? node.config : {}
  const plugins = uniqueList([cfg.plugins])
  const skills = uniqueList([cfg.skills, cfg.skillRef])
  const tools = uniqueList([
    Array.isArray(cfg.tools) && cfg.tools.length > 0
      ? cfg.tools
      : typeof cfg.tools === 'string' && cfg.tools.trim()
        ? cfg.tools
        : cfg.toolHint || '',
  ])
  const memory = uniqueList([cfg.memory])
  const hardRules = uniqueList([cfg.hardRules], { splitCommas: false })
  let model = ''
  if (node?.type === 'antigravity' || cfg.agyModel) {
    model = `${cfg.agyModel || 'gemini-4-neon-high'} (${cfg.agyMode || 'auto'})`
  } else if (node?.type === 'codex' || cfg.codexTaskType) {
    const task = cfg.codexTaskType === 'review' ? 'review' : 'run'
    const sandbox = cfg.codexSandbox || 'danger-full-access'
    model = `codex:${task}${cfg.codexModel ? ` ${cfg.codexModel}` : ''} (${sandbox})`
  }
  return {
    plugins,
    skills,
    tools,
    memory,
    hardRules,
    model,
    validatorScript: cfg.validatorScript ? String(cfg.validatorScript).trim() : '',
    outputLane: cfg.outputLane ? String(cfg.outputLane).trim() : '',
    workflowId: cfg.workflowId ? String(cfg.workflowId).trim() : '',
    subagentRole: cfg.subagentRole ? String(cfg.subagentRole).trim() : '',
    requireApproval: Boolean(node?.type === 'approval' || cfg.requireApproval),
    isValidator: Boolean(node?.type === 'validate' || cfg.validatorScript),
  }
}

function fmtCodeList(items) {
  return items.length ? items.map((x) => `\`${x}\``).join(', ') : 'None declared'
}

export function compileWorkflowBlueprint(workflow, { botsMap = null, currentBotId = null } = {}) {
  const wf = workflow && typeof workflow === 'object' ? workflow : {}
  const nodes = Array.isArray(wf.nodes) ? wf.nodes : []
  const edges = Array.isArray(wf.edges) ? wf.edges : []
  const wfPlugins = uniqueList([wf.plugins])
  const wfSkills = uniqueList([wf.skills])
  const wfMemory = uniqueList([wf.memory])
  const wfHardRules = uniqueList([wf.hardRules], { splitCommas: false })
  const parallelStrategy = String(wf.parallelStrategy ?? '').trim()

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

  // Build deduplicated Blueprint Inventory across workflow + all steps.
  const allPlugins = [...wfPlugins]
  const allSkills = [...wfSkills]
  const allTools = []
  const allMemory = [...wfMemory]
  const allModels = []
  const allValidators = []
  const allSubWorkflows = []
  const allHardRules = wfHardRules.map((rule) => ({ scope: 'workflow', text: rule }))
  const parallelStages = []

  const pushUnique = (arr, item) => {
    if (item && !arr.includes(item)) arr.push(item)
  }

  stages.forEach((stageNodes, sIdx) => {
    if (stageNodes.length > 1) {
      parallelStages.push({
        stage: sIdx + 1,
        nodeIds: stageNodes.map((n) => n.id),
        titles: stageNodes.map((n) => n.title || n.id),
        lanes: stageNodes.map((n) => n.config?.outputLane || n.id),
      })
    }
    for (const node of stageNodes) {
      const cap = extractNodeCapabilities(node)
      for (const p of cap.plugins) pushUnique(allPlugins, p)
      for (const s of cap.skills) pushUnique(allSkills, s)
      for (const t of cap.tools) pushUnique(allTools, t)
      for (const m of cap.memory) pushUnique(allMemory, m)
      if (cap.model) pushUnique(allModels, cap.model)
      if (cap.validatorScript) pushUnique(allValidators, cap.validatorScript)
      if (cap.workflowId) pushUnique(allSubWorkflows, cap.workflowId)
      for (const r of cap.hardRules) {
        allHardRules.push({ scope: node.title || node.id, nodeId: node.id, text: r })
      }
    }
  })

  const inventory = {
    plugins: allPlugins,
    skills: allSkills,
    tools: allTools,
    memory: allMemory,
    models: allModels,
    validators: allValidators,
    subWorkflows: allSubWorkflows,
    parallelStages,
    hardRules: allHardRules,
  }

  const ok = errors.length === 0
  const lines = [
    `# Workflow Blueprint: ${wf.name || wf.id || 'Untitled Workflow'}`,
    '',
  ]
  if (wf.id) lines.push(`- **Workflow ID:** \`${wf.id}\``)
  if (wf.description) lines.push(`- **Purpose:** ${wf.description}`)
  lines.push(`- **Graph:** ${nodeMap.size} steps, ${edges.length} connections, ${stages.length} stages (${parallelStages.length} parallel fan-out)`)
  lines.push('')

  lines.push('## Blueprint Stack & Capabilities')
  lines.push('')
  lines.push('| Layer | Attached Stack |')
  lines.push('| :--- | :--- |')
  lines.push(`| **Plugins** | ${fmtCodeList(allPlugins)} |`)
  lines.push(`| **Skills** | ${fmtCodeList(allSkills)} |`)
  lines.push(`| **Exact Tools** | ${fmtCodeList(allTools)} |`)
  lines.push(`| **Models / Brains** | ${fmtCodeList(allModels)} |`)
  lines.push(`| **Memory** | ${fmtCodeList(allMemory)} |`)
  lines.push(`| **Hard Validators** | ${fmtCodeList(allValidators)} |`)
  lines.push(
    `| **Parallel Subagent Stages** | ${
      parallelStages.length
        ? parallelStages.map((ps) => `Stage ${ps.stage} (${ps.titles.join(' + ')})`).join('; ')
        : 'Sequential only'
    } |`,
  )
  lines.push(`| **Nested Sub-Workflows** | ${fmtCodeList(allSubWorkflows)} |`)
  lines.push('')

  lines.push('## Non-Negotiable Hard Rules')
  lines.push('')
  if (parallelStrategy) {
    lines.push(`- **Parallel Strategy:** ${parallelStrategy}`)
  }
  if (wfHardRules.length > 0) {
    for (const r of wfHardRules) lines.push(`- ${r}`)
  } else {
    lines.push('- Follow every stage strictly in order. Do not skip validator gates or approval pauses. Never invent results, URLs, or file paths.')
  }
  lines.push('')

  if (errors.length > 0) {
    lines.push('## Validation Errors (Fix Before Running)')
    lines.push('')
    for (const e of errors) lines.push(`- ${e}`)
    lines.push('')
  }
  if (warnings.length > 0) {
    lines.push('## Warnings')
    lines.push('')
    for (const w of warnings) lines.push(`- ${w}`)
    lines.push('')
  }

  lines.push('## Execution Graph (Stage by Stage)')
  lines.push('')

  stages.forEach((stageNodes, sIdx) => {
    const isParallel = stageNodes.length > 1
    lines.push(
      `### Stage ${sIdx + 1}${isParallel ? ` (Parallel Fan-Out: ${stageNodes.length} Subagent Lanes)` : ''}`,
    )
    lines.push('')
    for (const node of stageNodes) {
      const meta = NODE_TYPE_META[node.type] || { label: node.type || 'Step' }
      const cfg = node.config && typeof node.config === 'object' ? node.config : {}
      const cap = extractNodeCapabilities(node)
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

      lines.push(`#### [${meta.label}] ${node.title || node.id} (\`${node.id}\`)`)
      if (node.subtitle) lines.push(`- **Summary:** ${node.subtitle}`)
      if (cap.plugins.length) lines.push(`- **Plugins:** ${fmtCodeList(cap.plugins)}`)
      if (cap.skills.length) {
        lines.push(`- **Skills:** ${fmtCodeList(cap.skills)} (load before executing this step)`)
      }
      if (cap.tools.length) lines.push(`- **Exact Tools:** ${fmtCodeList(cap.tools)}`)
      if (cap.memory.length) lines.push(`- **Memory:** ${fmtCodeList(cap.memory)}`)
      if (cap.subagentRole || cap.outputLane) {
        const parts = []
        if (cap.subagentRole) parts.push(`Role: ${cap.subagentRole}`)
        if (cap.outputLane) parts.push(`Lane: \`${cap.outputLane}\``)
        lines.push(`- **Subagent / Disjoint Lane:** ${parts.join(' | ')}`)
      }
      if (node.type === 'antigravity' || cfg.agyModel) {
        const agyModel = cfg.agyModel || 'gemini-4-neon-high'
        const agyMode = cfg.agyMode || 'auto'
        lines.push(
          `- **Google Antigravity Step:** Call \`antigravity_acp_run\` or \`antigravity_run\` (model: \`${agyModel}\`, mode: \`${agyMode}\`) with upstream context and verify output before handing off.`,
        )
      }
      if (node.type === 'codex' || cfg.codexTaskType) {
        const codexTask = cfg.codexTaskType === 'review' ? 'review' : 'run'
        const codexSandbox = cfg.codexSandbox || 'danger-full-access'
        const codexModel = cfg.codexModel ? `, model: \`${cfg.codexModel}\`` : ''
        if (codexTask === 'review') {
          lines.push(
            `- **OpenAI Codex Review Step:** Call \`codex_review\` (uncommitted: true${codexModel}) with the step focus and report findings downstream.`,
          )
        } else {
          lines.push(
            `- **OpenAI Codex Step:** Call \`codex_run\` (sandbox: \`${codexSandbox}\`${codexModel}) with upstream context and verify output before handing off.`,
          )
        }
      }
      if (cfg.composioToolkit) {
        lines.push(`- **Connected App:** \`${cfg.composioToolkit}\` (via Composio OAuth; verify ACTIVE connection first).`)
      }
      if (cfg.targetUrl) {
        lines.push(`- **Target URL:** ${cfg.targetUrl} (via attached Main Browser).`)
      }
      if (cfg.workflowId) {
        lines.push(
          `- **Nested Universal Workflow:** \`${cfg.workflowId}\`. Spawn an isolated subagent via \`workflow_run\` (workflowId: \`${cfg.workflowId}\`${cfg.outputLane ? `, outputLane: \`${cfg.outputLane}\`` : ''}).`,
        )
      }
      if (cfg.botId) {
        if (currentBotId && cfg.botId === currentBotId) {
          lines.push(`- **Assigned Bot:** \`${cfg.botId}\` (this is you). Execute directly without recursive \`bot_run\`.`)
        } else {
          const botName = botsMap?.get?.(cfg.botId)?.name || cfg.botId
          lines.push(`- **Assigned Bot:** \`${cfg.botId}\` (${botName}). Run via \`bot_run\` or preset \`bot-${cfg.botId}\`.`)
        }
      }
      if (cfg.instructions) lines.push(`- **Exact Steps:** ${cfg.instructions.replace(/\r?\n/g, ' ')}`)
      if (cap.hardRules.length) {
        lines.push(`- **Step Hard Rules:**`)
        for (const hr of cap.hardRules) lines.push(`  - ${hr}`)
      }
      if (cap.isValidator) {
        lines.push(
          `- **HARD VALIDATION GATE:** Verify every deliverable on disk${cap.validatorScript ? ` by running \`${cap.validatorScript}\`` : ' (inspect real files, run checks, and confirm zero placeholders)'}. Fix any failure before moving forward.`,
        )
      }
      if (cap.requireApproval) {
        lines.push('- **HUMAN APPROVAL PAUSE:** Stop and ask the user for explicit confirmation before running downstream steps.')
      }
      if (cfg.expectedOutput) lines.push(`- **Expected Output:** ${cfg.expectedOutput}`)
      if (inDesc) lines.push(`- **Inputs from:** ${inDesc}`)
      if (outDesc) lines.push(`- **Hands off to:** ${outDesc}`)
      lines.push('')
    }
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
      parallel: st.length > 1,
      nodeIds: st.map((n) => n.id),
    })),
    orderedNodeIds: orderedNodes.map((n) => n.id),
    inventory,
    markdown: lines.filter((l) => l !== undefined).join('\n').trim(),
  }
}

export function buildWorkflowSubagentPrompt(
  workflow,
  { task = '', outputLane = '', currentBotId = null, botsMap = null } = {},
) {
  const compiled = compileWorkflowBlueprint(workflow, { botsMap, currentBotId })
  const parts = [
    'Run this universal workflow blueprint stage by stage strictly in order. Respect every attached plugin, skill, exact tool, validator gate, hard rule, and approval pause. Never invent file paths, URLs, or metrics.',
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

export function autoLayoutWorkflow(workflow, { xGap = 340, yGap = 210, startX = 60, startY = 80 } = {}) {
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
