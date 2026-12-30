import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { compileWorkflowBlueprint, extractNodeCapabilities } from './compiler.js'
import { extractValidatorIssueSlug, logOutcome } from './evolve.js'
import { getWorkflow, resolveInside, resolveWorkflowRootForId, sanitizeSlug } from './store.js'

const RUN_ID_RE = /^[a-z0-9][a-z0-9-]{2,80}$/
export const MUTATION_NODE_TYPES = new Set(['composio', 'browser', 'computer-use'])

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

function makeRunId(workflowId) {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)
  const rand = Math.random().toString(36).slice(2, 6)
  return `${sanitizeSlug(workflowId).slice(0, 24)}-${stamp}-${rand}`
}

export function sanitizeRunId(raw) {
  const cleaned = String(raw ?? '').trim().toLowerCase()
  if (!RUN_ID_RE.test(cleaned)) {
    throw new Error(`Invalid runId: ${JSON.stringify(raw)}`)
  }
  return cleaned
}

export function interpolateTemplate(input, vars = {}) {
  const dateVal = String(vars.date || todayIsoDate())
  const slugVal = String(vars.slug || vars.runId || 'run')
  let out = String(input ?? '')
  out = out.replace(/<date>/gi, dateVal)
  out = out.replace(/<slug>/gi, slugVal)
  for (const [k, v] of Object.entries(vars || {})) {
    if (v === undefined || v === null) continue
    const val = String(v)
    out = out.split(`<${k}>`).join(val)
    out = out.split(`{{${k}}}`).join(val)
  }
  return out
}

export function parseCommandArgs(commandStr) {
  const tokens = []
  let current = ''
  let quote = ''
  let escaped = false
  const text = String(commandStr ?? '').trim()
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (ch === '\\' && quote === '"') {
      escaped = true
      continue
    }
    if (quote) {
      if (ch === quote) quote = ''
      else current += ch
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += ch
  }
  if (current.length > 0) tokens.push(current)
  return tokens
}

function tryParseJson(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function executeValidatorScript(commandStr, { cwd = process.cwd(), workflowRoot = null, vars = {}, timeoutMs = 60_000 } = {}) {
  const interpolated = interpolateTemplate(commandStr, vars).trim()
  const tokens = parseCommandArgs(interpolated)
  if (tokens.length === 0) {
    return {
      ok: false,
      exitCode: 1,
      command: interpolated,
      stdout: '',
      stderr: 'Validator command is empty.',
      parsedJson: null,
    }
  }
  const lowerCmd = tokens[0].toLowerCase()
  const isNode = lowerCmd === 'node'
  const isPython = lowerCmd === 'python' || lowerCmd === 'python3'
  const cmd = isNode ? process.execPath : tokens[0]
  const args = tokens.slice(1)
  if ((isNode || isPython) && args[0] && !args[0].startsWith('-') && !path.isAbsolute(args[0])) {
    const localScript = path.resolve(cwd, args[0])
    if (!fs.existsSync(localScript) && workflowRoot) {
      const altScript = path.resolve(workflowRoot, args[0])
      if (fs.existsSync(altScript)) {
        args[0] = altScript
      }
    }
  }
  const startedAt = Date.now()
  const res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    shell: false,
    timeout: timeoutMs,
    windowsHide: true,
    maxBuffer: 4 * 1024 * 1024,
  })
  const stdout = String(res.stdout ?? '')
  const stderr = String(res.stderr ?? '')
  const exitCode = typeof res.status === 'number' ? res.status : res.error ? 1 : 0
  const errMsg = res.error ? res.error.message : ''
  return {
    ok: exitCode === 0 && !res.error,
    exitCode,
    durationMs: Date.now() - startedAt,
    command: interpolated,
    stdout: stdout.trim().slice(0, 8000),
    stderr: (stderr || errMsg).trim().slice(0, 4000),
    parsedJson: tryParseJson(stdout),
  }
}

function runsDirFor(workspaceRoot, workflowId) {
  const ownerRoot = resolveWorkflowRootForId(workspaceRoot, workflowId)
  const wfDir = resolveInside(path.join(ownerRoot, 'workflows'), sanitizeSlug(workflowId))
  return path.join(wfDir, 'runs')
}

export function saveWorkflowRun(workspaceRoot, run) {
  const runsDir = runsDirFor(workspaceRoot, run.workflowId)
  fs.mkdirSync(runsDir, { recursive: true })
  const runId = sanitizeRunId(run.runId)
  const outPath = resolveInside(runsDir, `${runId}.json`)
  const updated = {
    ...run,
    runId,
    updatedAt: new Date().toISOString(),
  }
  const tmpPath = `${outPath}.${process.pid}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(updated, null, 2) + '\n', 'utf8')
  fs.renameSync(tmpPath, outPath)
  return updated
}

export function getWorkflowRun(workspaceRoot, workflowId, runId) {
  const runsDir = runsDirFor(workspaceRoot, workflowId)
  const cleanRunId = sanitizeRunId(runId)
  const target = resolveInside(runsDir, `${cleanRunId}.json`)
  if (!fs.existsSync(target)) {
    throw new Error(`Workflow run not found: ${workflowId}/${cleanRunId}`)
  }
  return JSON.parse(fs.readFileSync(target, 'utf8'))
}

export function listWorkflowRuns(workspaceRoot, workflowId) {
  const runsDir = runsDirFor(workspaceRoot, workflowId)
  if (!fs.existsSync(runsDir) || !fs.statSync(runsDir).isDirectory()) return []
  const items = []
  for (const name of fs.readdirSync(runsDir)) {
    if (!name.endsWith('.json')) continue
    try {
      const data = JSON.parse(fs.readFileSync(path.join(runsDir, name), 'utf8'))
      const nodeStatuses = {}
      for (const [nid, ns] of Object.entries(data.nodes || {})) {
        nodeStatuses[nid] = ns?.status || 'pending'
      }
      items.push({
        runId: data.runId,
        workflowId: data.workflowId,
        workflowName: data.workflowName,
        status: data.status,
        task: data.task,
        startedAt: data.startedAt,
        updatedAt: data.updatedAt,
        pausedAtNodeId: data.pausedAtNodeId || null,
        stageCount: data.stageCount || 0,
        nodeStatuses,
      })
    } catch {
      // Skip unreadable run records gracefully.
    }
  }
  return items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
}

export function incomingMap(edges) {
  const map = new Map()
  for (const e of edges || []) {
    if (!e?.from || !e?.to) continue
    if (!map.has(e.to)) map.set(e.to, [])
    map.get(e.to).push(e.from)
  }
  return map
}

function extractTextFromBlocks(blocks) {
  if (typeof blocks === 'string') return blocks
  if (!Array.isArray(blocks)) return ''
  return blocks
    .map((b) => {
      if (typeof b === 'string') return b
      if (b && typeof b.text === 'string') return b.text
      return ''
    })
    .filter(Boolean)
    .join('\n')
    .trim()
}

export function buildStepPrompt(workflow, node, run, { retryFeedback = '' } = {}) {
  const cfg = node.config || {}
  const cap = extractNodeCapabilities(node)
  const vars = run.vars || {}
  const inc = incomingMap(workflow.edges).get(node.id) || []
  const upstreamLines = inc.map((srcId) => {
    const srcState = run.nodes?.[srcId] || {}
    const srcNode = workflow.nodes.find((n) => n.id === srcId)
    const label = srcNode?.title || srcId
    const lane = srcState.outputLane ? ` (file: \`${srcState.outputLane}\`)` : ''
    const summary = String(srcState.summary || '').trim().slice(0, 1200)
    return `- **${label}** [${srcState.status || 'unknown'}]${lane}: ${summary || 'Completed.'}`
  })

  const parts = [
    `You are executing ONE strict step inside the code-enforced workflow pipeline **${workflow.name}** (\`${workflow.id}\`, run \`${run.runId}\`).`,
    'The pipeline runner handles scheduling, parallel fan-out, validator scripts, and approval pauses. Execute ONLY this step thoroughly and truthfully.',
    '',
    `## Overall Goal`,
    interpolateTemplate(run.task || 'Execute this workflow carefully.', vars),
    '',
    `## Your Step: [${node.type}] ${node.title} (\`${node.id}\`)`,
  ]
  if (node.subtitle) parts.push(`- **Summary:** ${node.subtitle}`)
  if (cap.plugins.length) parts.push(`- **Required Plugins:** ${cap.plugins.map((p) => `\`${p}\``).join(', ')}`)
  if (cap.skills.length) parts.push(`- **Attached Skills (read before executing):** ${cap.skills.map((s) => `\`${s}\``).join(', ')}`)
  if (cap.tools.length) parts.push(`- **Exact Tools to Use:** ${cap.tools.map((t) => `\`${t}\``).join(', ')}`)
  if (cap.memory.length) parts.push(`- **Memory Layers:** ${cap.memory.map((m) => `\`${m}\``).join(', ')}`)
  if (cap.subagentRole) parts.push(`- **Your Role:** ${cap.subagentRole}`)
  if (cap.outputLane) parts.push(`- **Output Lane (write strictly here):** \`${interpolateTemplate(cap.outputLane, vars)}\``)
  if (cfg.composioToolkit) parts.push(`- **Connected Composio App:** \`${cfg.composioToolkit}\` (confirm ACTIVE connection first).`)
  if (cfg.targetUrl) parts.push(`- **Target URL:** ${interpolateTemplate(cfg.targetUrl, vars)}`)
  if (cfg.instructions) parts.push(`- **Exact Steps:** ${interpolateTemplate(cfg.instructions, vars)}`)
  if (cfg.expectedOutput) parts.push(`- **Expected Output:** ${interpolateTemplate(cfg.expectedOutput, vars)}`)

  const allRules = [
    ...((workflow.hardRules || []).map((r) => `[workflow] ${r}`)),
    ...(cap.hardRules.map((r) => `[step] ${r}`)),
  ]
  if (allRules.length) {
    parts.push('', '## Non-Negotiable Hard Rules')
    for (const r of allRules) parts.push(`- ${r}`)
  }

  if (upstreamLines.length) {
    parts.push('', '## Verified Upstream Outputs')
    parts.push(...upstreamLines)
  }

  const approvalNotes = Object.values(run.approvals || {}).filter((a) => a && a.decision)
  if (approvalNotes.length) {
    parts.push('', '## Owner Approval Decisions')
    for (const a of approvalNotes) {
      parts.push(`- **${a.nodeTitle || a.nodeId}**: \`${a.decision}\`${a.note ? ` | Note: ${a.note}` : ''}`)
    }
  }

  if (retryFeedback) {
    parts.push(
      '',
      '## VALIDATOR FAILED: FIX THESE EXACT ERRORS BEFORE FINISHING',
      retryFeedback,
      'Fix the root cause on disk in your output lane and report clearly what you changed.',
    )
  }

  parts.push(
    '',
    '## Return Contract',
    'Finish with a crisp plain-English summary listing exact file paths written, verified figures/checks, and any blocker encountered. Never invent metrics, URLs, or results.',
  )
  return parts.join('\n')
}

export function createDshSubagentExecutor({ subagents, parent, signal } = {}) {
  return async ({ workflow, node, prompt, run, attempt }) => {
    if (!subagents) {
      throw new Error('subagents service is unavailable in this runtime.')
    }
    if (!parent) {
      throw new Error('workflow_execute requires a calling agent context (exec.agent was undefined).')
    }
    const cfg = node.config || {}
    let provider = 'spawn'
    if (node.type === 'antigravity' && subagents.getProvider?.('antigravity-acp')) {
      provider = 'antigravity-acp'
    } else if (node.type === 'codex' && subagents.getProvider?.('codex')) {
      provider = 'codex'
    }
    const activation = await subagents.startActivation({
      provider,
      label: `[${workflow.id}] ${node.title}${attempt > 1 ? ` (retry ${attempt - 1})` : ''}`,
      prompt: [{ type: 'text', text: prompt }],
      parent,
      signal,
      delivery: 'caller',
      ...(provider === 'spawn' && cfg.agentPreset ? { agentPreset: cfg.agentPreset } : {}),
    })
    const settled = await activation.result
    try {
      await activation.dispose()
    } catch {
      // Teardown error must not mask captured step result.
    }
    const summary = extractTextFromBlocks(settled.output)
    const ok = settled.stopReason === 'completed'
    return {
      ok,
      summary: summary || (ok ? 'Step completed.' : `Stopped with reason: ${settled.stopReason}`),
      error: ok ? '' : settled.diagnostic || `Subagent stopReason: ${settled.stopReason}`,
      provider,
      childName: activation.name,
    }
  }
}

export function createInitialRun(workflow, { task, vars, maxValidatorRetries, runId }) {
  const cleanRunId = runId ? sanitizeRunId(runId) : makeRunId(workflow.id)
  const mergedVars = {
    date: todayIsoDate(),
    slug: cleanRunId,
    runId: cleanRunId,
    ...(vars && typeof vars === 'object' ? vars : {}),
  }
  const nodes = {}
  for (const n of workflow.nodes) {
    nodes[n.id] = {
      id: n.id,
      type: n.type,
      title: n.title,
      status: 'pending',
      attempts: 0,
      durationMs: 0,
      outputLane: n.config?.outputLane ? interpolateTemplate(n.config.outputLane, mergedVars) : '',
      summary: '',
      error: '',
      receipt: null,
      startedAt: null,
      endedAt: null,
    }
  }
  return {
    schemaVersion: 1,
    runId: cleanRunId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    task: String(task || '').trim(),
    vars: mergedVars,
    maxValidatorRetries: Number.isFinite(Number(maxValidatorRetries)) ? Math.max(0, Math.min(5, Number(maxValidatorRetries))) : 2,
    status: 'running',
    stageCount: workflow.compiled.stageCount,
    currentStage: 1,
    pausedAtNodeId: null,
    pendingApproval: null,
    approvals: {},
    skipMutationsAfterApproval: false,
    nodes,
    log: [],
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export function logEvent(run, message, nodeId = null) {
  run.log.push({
    at: new Date().toISOString(),
    ...(nodeId ? { nodeId } : {}),
    message: String(message),
  })
  if (run.log.length > 200) run.log = run.log.slice(-200)
}

export function markRemainingBlocked(run, stages, startIdx, reason) {
  for (let i = startIdx; i < stages.length; i += 1) {
    for (const nodeId of stages[i].nodeIds) {
      if (run.nodes[nodeId] && (run.nodes[nodeId].status === 'pending' || run.nodes[nodeId].status === 'running')) {
        run.nodes[nodeId].status = 'blocked'
        run.nodes[nodeId].error = reason
      }
    }
  }
}

async function runSingleAiNode({ workflow, node, run, root, stepExecutor, validatorExecutor, retryFeedback = '', emit }) {
  const ns = run.nodes[node.id]
  const started = Date.now()
  ns.status = 'running'
  ns.attempts += 1
  ns.startedAt = new Date().toISOString()
  ns.error = ''
  emit(run)

  try {
    let result
    if (node.type === 'subagent' && node.config?.workflowId) {
      const nested = await executeWorkflowPipeline({
        root,
        workflowId: node.config.workflowId,
        task: interpolateTemplate(node.config.instructions || run.task, run.vars),
        vars: run.vars,
        maxValidatorRetries: run.maxValidatorRetries,
        stepExecutor,
        validatorExecutor,
      })
      result = {
        ok: nested.status === 'completed',
        summary: `Nested workflow ${nested.workflowId} (${nested.runId}) finished with status: ${nested.status}`,
        error: nested.status === 'completed' ? '' : `Nested workflow status: ${nested.status}`,
        nestedRunId: nested.runId,
      }
    } else {
      const prompt = buildStepPrompt(workflow, node, run, { retryFeedback })
      result = await stepExecutor({ workflow, node, prompt, run, attempt: ns.attempts, retryFeedback })
    }
    ns.durationMs = Date.now() - started
    ns.endedAt = new Date().toISOString()
    ns.summary = String(result?.summary || '').slice(0, 4000)
    if (result?.ok === false) {
      ns.status = 'failed'
      ns.error = String(result.error || 'Step returned failure.')
      logEvent(run, `FAILED: ${node.title} (${ns.error})`, node.id)
      emit(run)
      return { ok: false, error: ns.error }
    }
    ns.status = 'passed'
    logEvent(run, `PASSED: ${node.title} (${ns.durationMs}ms, attempt ${ns.attempts})`, node.id)
    emit(run)
    return { ok: true, summary: ns.summary }
  } catch (err) {
    ns.durationMs = Date.now() - started
    ns.endedAt = new Date().toISOString()
    ns.status = 'failed'
    ns.error = err instanceof Error ? err.message : String(err)
    logEvent(run, `ERROR: ${node.title} (${ns.error})`, node.id)
    emit(run)
    return { ok: false, error: ns.error }
  }
}

async function advancePipeline({ root, workflow, run, startStageIndex, stepExecutor, validatorExecutor, onUpdate }) {
  const compiled = workflow.compiled || compileWorkflowBlueprint(workflow)
  const stages = compiled.stages
  const nodeById = new Map(workflow.nodes.map((n) => [n.id, n]))
  const incMap = incomingMap(workflow.edges)
  const runValidator =
    typeof validatorExecutor === 'function'
      ? validatorExecutor
      : (commandStr, opts) => executeValidatorScript(commandStr, opts)

  const emit = (r) => {
    saveWorkflowRun(root, r)
    if (typeof onUpdate === 'function') {
      try {
        onUpdate(r)
      } catch {
        // non-fatal observer error
      }
    }
  }

  run.status = 'running'
  run.pausedAtNodeId = null
  run.pendingApproval = null
  emit(run)

  for (let sIdx = startStageIndex; sIdx < stages.length; sIdx += 1) {
    const stage = stages[sIdx]
    run.currentStage = sIdx + 1
    const stageNodes = stage.nodeIds.map((id) => nodeById.get(id)).filter(Boolean)

    // 1. Check approval gates BEFORE running anything else in this stage.
    for (const node of stageNodes) {
      const cap = extractNodeCapabilities(node)
      if (cap.requireApproval && !run.approvals[node.id]) {
        const ns = run.nodes[node.id]
        ns.status = 'waiting_approval'
        run.status = 'waiting_approval'
        run.pausedAtNodeId = node.id
        const incIds = incMap.get(node.id) || []
        run.pendingApproval = {
          nodeId: node.id,
          title: node.title,
          instructions: interpolateTemplate(node.config?.instructions || '', run.vars),
          upstreamSummaries: incIds.map((id) => ({
            nodeId: id,
            title: nodeById.get(id)?.title || id,
            summary: run.nodes[id]?.summary || '',
            receipt: run.nodes[id]?.receipt || null,
          })),
        }
        logEvent(run, `PAUSED at approval gate: ${node.title}`, node.id)
        emit(run)
        return run
      }
    }

    // 2. Partition stage into already-approved, skip-mutation, validator gates, and parallel AI nodes.
    const aiNodes = []
    const validatorNodes = []
    for (const node of stageNodes) {
      const ns = run.nodes[node.id]
      if (ns.status === 'passed' || ns.status === 'skipped') continue
      if (run.skipMutationsAfterApproval && MUTATION_NODE_TYPES.has(node.type)) {
        ns.status = 'skipped'
        ns.summary = 'Skipped live writes per owner report-only decision.'
        logEvent(run, `SKIPPED (report-only): ${node.title}`, node.id)
        emit(run)
        continue
      }
      if (node.type === 'validate' && node.config?.validatorScript) {
        validatorNodes.push(node)
      } else {
        aiNodes.push(node)
      }
    }

    // 3. Execute parallel AI nodes in this stage concurrently via Promise.all.
    if (aiNodes.length > 0) {
      if (aiNodes.length > 1) {
        logEvent(run, `Stage ${sIdx + 1}: launching ${aiNodes.length} parallel subagent lanes (${aiNodes.map((n) => n.id).join(', ')})`)
      }
      const results = await Promise.all(
        aiNodes.map((node) =>
          runSingleAiNode({ workflow, node, run, root, stepExecutor, validatorExecutor, emit }),
        ),
      )
      const failed = results.find((r) => !r.ok)
      if (failed) {
        run.status = 'failed'
        markRemainingBlocked(run, stages, sIdx + 1, 'Blocked by upstream failure.')
        emit(run)
        return run
      }
    }

    // 4. Execute hard mechanical validator scripts with automatic upstream repair retries.
    for (const valNode of validatorNodes) {
      const ns = run.nodes[valNode.id]
      const cmd = valNode.config.validatorScript
      let passed = false
      let lastFailIssue = ''
      for (let attempt = 0; attempt <= run.maxValidatorRetries; attempt += 1) {
        ns.status = attempt === 0 ? 'running' : 'retrying'
        ns.attempts = attempt + 1
        ns.startedAt = new Date().toISOString()
        emit(run)

        const receipt = await runValidator(cmd, {
          cwd: root,
          workflowRoot: workflow.sourceRoot || resolveWorkflowRootForId(root, workflow.id),
          vars: run.vars,
        })
        ns.receipt = receipt
        ns.durationMs = Number(receipt.durationMs || 0)
        ns.endedAt = new Date().toISOString()

        if (receipt.ok) {
          ns.status = 'passed'
          ns.error = ''
          ns.summary = `Validator PASS (exit 0): ${receipt.command}`
          logEvent(run, `VALIDATOR PASS: ${valNode.title} (attempt ${ns.attempts})`, valNode.id)
          if (lastFailIssue && !run.disableAutoEvolveLog) {
            try {
              logOutcome({
                kind: 'validator',
                verdict: 'fix',
                workflowId: workflow.id,
                skill: valNode.id,
                issue: lastFailIssue,
                caseId: run.runId,
                note: `Passed on retry attempt ${ns.attempts}.`,
              })
            } catch {
              // non-fatal evolve logging
            }
          }
          emit(run)
          passed = true
          break
        }

        const errText = [
          `Command: ${receipt.command}`,
          `Exit code: ${receipt.exitCode}`,
          receipt.stdout ? `Stdout:\n${receipt.stdout}` : '',
          receipt.stderr ? `Stderr:\n${receipt.stderr}` : '',
        ]
          .filter(Boolean)
          .join('\n')
        ns.error = errText.slice(0, 4000)
        ns.summary = `Validator FAIL (exit ${receipt.exitCode}) on attempt ${ns.attempts}`
        logEvent(run, `VALIDATOR FAIL: ${valNode.title} (attempt ${ns.attempts}, exit ${receipt.exitCode})`, valNode.id)
        lastFailIssue = extractValidatorIssueSlug(valNode.id, errText)
        if (!run.disableAutoEvolveLog) {
          try {
            logOutcome({
              kind: 'validator',
              verdict: 'fail',
              workflowId: workflow.id,
              skill: valNode.id,
              issue: lastFailIssue,
              caseId: run.runId,
              note: errText.slice(0, 320),
            })
          } catch {
            // non-fatal evolve logging
          }
        }
        emit(run)

        if (attempt < run.maxValidatorRetries) {
          const upstreamIds = incMap.get(valNode.id) || []
          const upstreamNodes = upstreamIds
            .map((id) => nodeById.get(id))
            .filter((n) => n && n.type !== 'validate' && n.type !== 'approval')
          if (upstreamNodes.length === 0) break
          logEvent(
            run,
            `Auto-retry ${attempt + 1}/${run.maxValidatorRetries}: re-running ${upstreamNodes.map((n) => n.id).join(', ')} with validator errors`,
            valNode.id,
          )
          const repairResults = await Promise.all(
            upstreamNodes.map((upNode) =>
              runSingleAiNode({
                workflow,
                node: upNode,
                run,
                root,
                stepExecutor,
                validatorExecutor,
                retryFeedback: errText,
                emit,
              }),
            ),
          )
          if (repairResults.some((r) => !r.ok)) break
        }
      }

      if (!passed) {
        ns.status = 'failed'
        run.status = 'failed'
        markRemainingBlocked(run, stages, sIdx + 1, `Blocked because validator "${valNode.title}" failed.`)
        emit(run)
        return run
      }
    }
  }

  run.status = 'completed'
  logEvent(run, `COMPLETED workflow ${workflow.id}`)
  emit(run)
  return run
}

export async function executeWorkflowPipeline({
  root,
  workflowId,
  task = '',
  vars = {},
  maxValidatorRetries = 2,
  runId = '',
  stepExecutor,
  validatorExecutor,
  onUpdate,
} = {}) {
  const workflow = getWorkflow(root, workflowId)
  if (!workflow.compiled?.ok) {
    const errs = (workflow.compiled?.errors || []).join('; ') || 'Workflow failed validation.'
    throw new Error(`Workflow "${workflow.id}" cannot execute until errors are fixed: ${errs}`)
  }
  if (typeof stepExecutor !== 'function') {
    throw new Error('executeWorkflowPipeline requires a stepExecutor function.')
  }
  const run = createInitialRun(workflow, { task, vars, maxValidatorRetries, runId })
  logEvent(run, `STARTED workflow ${workflow.id} (${workflow.compiled.stageCount} stages)`)
  return advancePipeline({
    root,
    workflow,
    run,
    startStageIndex: 0,
    stepExecutor,
    validatorExecutor,
    onUpdate,
  })
}

export async function resumeWorkflowRun({
  root,
  workflowId,
  runId,
  decision = 'approve',
  note = '',
  stepExecutor,
  validatorExecutor,
  onUpdate,
} = {}) {
  const workflow = getWorkflow(root, workflowId)
  const run = getWorkflowRun(root, workflowId, runId)
  if (run.status !== 'waiting_approval' || !run.pausedAtNodeId) {
    throw new Error(`Run "${run.runId}" is not waiting for approval (status: ${run.status}).`)
  }
  const cleanDecision = String(decision || '').trim().toLowerCase()
  if (!['approve', 'skip_writes', 'reject'].includes(cleanDecision)) {
    throw new Error(`Invalid decision "${decision}". Use approve, skip_writes, or reject.`)
  }
  const gateId = run.pausedAtNodeId
  const gateNode = workflow.nodes.find((n) => n.id === gateId)
  const gateState = run.nodes[gateId]

  run.approvals[gateId] = {
    nodeId: gateId,
    nodeTitle: gateNode?.title || gateId,
    decision: cleanDecision,
    note: String(note || '').trim(),
    at: new Date().toISOString(),
  }

  if (cleanDecision === 'reject') {
    if (gateState) {
      gateState.status = 'rejected'
      gateState.summary = `Rejected by owner${note ? `: ${note}` : '.'}`
    }
    run.status = 'rejected'
    run.pausedAtNodeId = null
    run.pendingApproval = null
    const stageIdx = workflow.compiled.stages.findIndex((s) => s.nodeIds.includes(gateId))
    if (stageIdx >= 0) {
      markRemainingBlocked(run, workflow.compiled.stages, stageIdx + 1, 'Skipped after owner rejection.')
    }
    logEvent(run, `REJECTED at approval gate: ${gateNode?.title || gateId}`, gateId)
    return saveWorkflowRun(root, run)
  }

  if (gateState) {
    gateState.status = 'passed'
    gateState.summary =
      cleanDecision === 'skip_writes'
        ? `Report-only approved (skip live writes)${note ? `: ${note}` : '.'}`
        : `Approved by owner${note ? `: ${note}` : '.'}`
  }
  if (cleanDecision === 'skip_writes') {
    run.skipMutationsAfterApproval = true
  }
  logEvent(run, `APPROVED (${cleanDecision}): ${gateNode?.title || gateId}`, gateId)

  if (typeof stepExecutor !== 'function') {
    throw new Error('resumeWorkflowRun requires a stepExecutor function.')
  }
  const pausedStageIdx = workflow.compiled.stages.findIndex((s) => s.nodeIds.includes(gateId))
  const nextStageIdx = pausedStageIdx >= 0 ? pausedStageIdx + 1 : 0
  return advancePipeline({
    root,
    workflow,
    run,
    startStageIndex: nextStageIdx,
    stepExecutor,
    validatorExecutor,
    onUpdate,
  })
}
