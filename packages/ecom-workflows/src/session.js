import path from 'node:path'
import { compileWorkflowBlueprint, extractNodeCapabilities } from './compiler.js'
import {
  buildStepPrompt,
  createInitialRun,
  executeValidatorScript,
  getWorkflowRun,
  incomingMap,
  interpolateTemplate,
  logEvent,
  markRemainingBlocked,
  MUTATION_NODE_TYPES,
  saveWorkflowRun,
} from './engine.js'
import { extractValidatorIssueSlug, logOutcome } from './evolve.js'
import { getWorkflow, resolveWorkflowRootForId } from './store.js'

function formatActiveStep(workflow, node, run, { retryFeedback = '' } = {}) {
  const cap = extractNodeCapabilities(node)
  const vars = run.vars || {}
  return {
    nodeId: node.id,
    type: node.type,
    title: node.title,
    subtitle: node.subtitle || '',
    outputLane: cap.outputLane ? interpolateTemplate(cap.outputLane, vars) : '',
    plugins: cap.plugins,
    skills: cap.skills,
    tools: cap.tools,
    memory: cap.memory,
    hardRules: cap.hardRules,
    ...(retryFeedback ? { retryFeedback } : {}),
    prompt: buildStepPrompt(workflow, node, run, { retryFeedback }),
  }
}

function buildAutonomyDirective(workflow, run) {
  return [
    `UNINTERRUPTED WORKFLOW EXECUTION: You own run "${run.runId}" of "${workflow.name}" (${workflow.id}) from Stage 1 to completion.`,
    'Complete EVERY stage in order without stopping to ask check-in questions, without pausing between stages, and without disturbing the parent agent.',
    'After completing each active step, call mcp__ecom-workflows__workflow_step_complete (or workflow_step_complete) with exact summary and outputFiles.',
    'If the response returns status="retry_required", fix the exact validator errors immediately in the listed step(s) and call workflow_step_complete again.',
    'Stop early ONLY on: status="completed", status="failed", status="waiting_approval" (hard owner approval gate before live writes/spend), or a real browser sign-in/2FA/CAPTCHA/quota prompt.',
  ].join(' ')
}

function advanceSessionFromStage({
  root,
  workflow,
  run,
  startStageIndex,
  cwd = '',
  validatorExecutor = null,
  onUpdate = null,
}) {
  const compiled = workflow.compiled || compileWorkflowBlueprint(workflow)
  const stages = compiled.stages
  const nodeById = new Map(workflow.nodes.map((n) => [n.id, n]))
  const incMap = incomingMap(workflow.edges)
  const runValidator =
    typeof validatorExecutor === 'function'
      ? validatorExecutor
      : (commandStr, opts) => executeValidatorScript(commandStr, opts)

  const persist = () => {
    saveWorkflowRun(root, run)
    if (typeof onUpdate === 'function') {
      try {
        onUpdate(run)
      } catch {
        // non-fatal observer error
      }
    }
  }

  run.status = 'running'
  run.pausedAtNodeId = null
  run.pendingApproval = null

  for (let sIdx = startStageIndex; sIdx < stages.length; sIdx += 1) {
    const stage = stages[sIdx]
    run.currentStage = sIdx + 1
    const stageNodes = stage.nodeIds.map((id) => nodeById.get(id)).filter(Boolean)

    // 1. Check approval gates BEFORE executing anything else in this stage.
    for (const node of stageNodes) {
      const cap = extractNodeCapabilities(node)
      if (!cap.requireApproval || run.approvals[node.id]) continue

      if (run.approvalMode === 'report_only') {
        run.approvals[node.id] = {
          nodeId: node.id,
          nodeTitle: node.title,
          decision: 'skip_writes',
          note: 'Auto-approved as report-only (approvalMode: report_only).',
          at: new Date().toISOString(),
        }
        run.skipMutationsAfterApproval = true
        const ns = run.nodes[node.id]
        if (ns) {
          ns.status = 'passed'
          ns.summary = 'Auto-skipped live writes (report_only mode).'
          ns.endedAt = new Date().toISOString()
        }
        logEvent(run, `AUTO-APPROVAL (report_only): ${node.title}`, node.id)
        continue
      }

      const ns = run.nodes[node.id]
      if (ns) {
        ns.status = 'waiting_approval'
        ns.startedAt = ns.startedAt || new Date().toISOString()
      }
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
      persist()
      return {
        ok: true,
        status: 'waiting_approval',
        runId: run.runId,
        workflowId: workflow.id,
        workflowName: workflow.name,
        currentStage: run.currentStage,
        totalStages: stages.length,
        pausedAtNodeId: node.id,
        pendingApproval: run.pendingApproval,
        instruction:
          'Paused at a hard approval gate before live writes or spend. Surface pendingApproval to the user and call workflow_run_resume_session once approved.',
        run,
      }
    }

    // 2. Partition stage into skipped mutations, validator scripts, and executable steps.
    const activeNodes = []
    const validatorNodes = []
    for (const node of stageNodes) {
      const ns = run.nodes[node.id]
      if (!ns || ns.status === 'passed' || ns.status === 'skipped') continue
      if (run.skipMutationsAfterApproval && MUTATION_NODE_TYPES.has(node.type)) {
        ns.status = 'skipped'
        ns.summary = 'Skipped live writes per report-only decision.'
        ns.endedAt = new Date().toISOString()
        logEvent(run, `SKIPPED (report-only): ${node.title}`, node.id)
        continue
      }
      if (node.type === 'validate' && node.config?.validatorScript) {
        validatorNodes.push(node)
      } else {
        activeNodes.push(node)
      }
    }

    // 3. Hand back executable step(s) for this stage immediately.
    if (activeNodes.length > 0) {
      const nowIso = new Date().toISOString()
      const activeSteps = activeNodes.map((node) => {
        const ns = run.nodes[node.id]
        ns.status = 'running'
        if (!ns.attempts || ns.attempts < 1) ns.attempts = 1
        ns.startedAt = ns.startedAt || nowIso
        ns.error = ''
        return formatActiveStep(workflow, node, run)
      })
      logEvent(
        run,
        `Stage ${run.currentStage}: active step(s) ${activeNodes.map((n) => n.id).join(', ')}`,
      )
      persist()
      return {
        ok: true,
        status: 'running',
        runId: run.runId,
        workflowId: workflow.id,
        workflowName: workflow.name,
        currentStage: run.currentStage,
        totalStages: stages.length,
        outputRoot: run.outputRoot,
        workflowRoot: run.workflowRoot,
        activeSteps,
        instruction:
          'Continue immediately without pausing or asking check-in questions. Execute these step(s) now and call workflow_step_complete when finished.',
        run,
      }
    }

    // 4. Execute mechanical validator scripts directly in Node.
    for (const valNode of validatorNodes) {
      const ns = run.nodes[valNode.id]
      const cmd = valNode.config.validatorScript
      ns.attempts = Number(ns.attempts || 0) + 1
      ns.status = ns.attempts === 1 ? 'running' : 'retrying'
      ns.startedAt = new Date().toISOString()

      const receipt = runValidator(cmd, {
        cwd: cwd || run.outputRoot || root,
        workflowRoot: run.workflowRoot || workflow.sourceRoot || resolveWorkflowRootForId(root, workflow.id),
        vars: run.vars,
      })
      ns.receipt = receipt
      ns.durationMs = Number(receipt.durationMs || 0)
      ns.endedAt = new Date().toISOString()

      if (receipt.ok) {
        ns.status = 'passed'
        const prevIssue = ns.lastFailIssue || ''
        ns.lastFailIssue = ''
        ns.error = ''
        ns.summary = `Validator PASS (exit 0): ${receipt.command}`
        logEvent(run, `VALIDATOR PASS: ${valNode.title} (attempt ${ns.attempts})`, valNode.id)
        if (prevIssue && !run.disableAutoEvolveLog) {
          try {
            logOutcome({
              kind: 'validator',
              verdict: 'fix',
              workflowId: workflow.id,
              skill: valNode.id,
              issue: prevIssue,
              caseId: run.runId,
              note: `Passed on retry attempt ${ns.attempts}.`,
            })
          } catch {
            // non-fatal evolve logging
          }
        }
        continue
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
      const issueSlug = extractValidatorIssueSlug(valNode.id, errText)
      ns.lastFailIssue = issueSlug
      logEvent(run, `VALIDATOR FAIL: ${valNode.title} (attempt ${ns.attempts}, exit ${receipt.exitCode})`, valNode.id)
      if (!run.disableAutoEvolveLog) {
        try {
          logOutcome({
            kind: 'validator',
            verdict: 'fail',
            workflowId: workflow.id,
            skill: valNode.id,
            issue: issueSlug,
            caseId: run.runId,
            note: errText.slice(0, 320),
          })
        } catch {
          // non-fatal evolve logging
        }
      }

      if (ns.attempts <= run.maxValidatorRetries) {
        ns.status = 'retrying'
        const upstreamIds = incMap.get(valNode.id) || []
        const upstreamNodes = upstreamIds
          .map((id) => nodeById.get(id))
          .filter((n) => n && n.type !== 'validate' && n.type !== 'approval')
        if (upstreamNodes.length > 0) {
          const retrySteps = upstreamNodes.map((upNode) => {
            const upState = run.nodes[upNode.id]
            upState.status = 'running'
            upState.attempts = Number(upState.attempts || 0) + 1
            upState.startedAt = new Date().toISOString()
            upState.error = ''
            return formatActiveStep(workflow, upNode, run, { retryFeedback: errText })
          })
          const attemptsRemaining = Math.max(0, run.maxValidatorRetries - ns.attempts + 1)
          logEvent(
            run,
            `Auto-retry ${ns.attempts}/${run.maxValidatorRetries}: re-running ${upstreamNodes.map((n) => n.id).join(', ')} with validator errors`,
            valNode.id,
          )
          persist()
          return {
            ok: true,
            status: 'retry_required',
            runId: run.runId,
            workflowId: workflow.id,
            workflowName: workflow.name,
            currentStage: run.currentStage,
            totalStages: stages.length,
            validatorNodeId: valNode.id,
            validatorReceipt: receipt,
            attemptsRemaining,
            activeSteps: retrySteps,
            instruction:
              'Validator failed. Do NOT stop or ask the user. Fix these exact errors in the listed step(s) immediately and call workflow_step_complete again.',
            run,
          }
        }
      }

      ns.status = 'failed'
      run.status = 'failed'
      markRemainingBlocked(run, stages, sIdx + 1, `Blocked because validator "${valNode.title}" failed.`)
      persist()
      return {
        ok: false,
        status: 'failed',
        runId: run.runId,
        workflowId: workflow.id,
        workflowName: workflow.name,
        validatorNodeId: valNode.id,
        validatorReceipt: receipt,
        error: errText.slice(0, 4000),
        run,
      }
    }
  }

  run.status = 'completed'
  logEvent(run, `COMPLETED workflow ${workflow.id}`)
  persist()

  const completedSteps = workflow.nodes
    .map((n) => run.nodes[n.id])
    .filter(Boolean)
    .map((ns) => ({
      nodeId: ns.id,
      title: ns.title,
      status: ns.status,
      attempts: ns.attempts,
      summary: ns.summary,
      outputFiles: ns.outputFiles || [],
    }))
  const validatorReceipts = workflow.nodes
    .filter((n) => run.nodes[n.id]?.receipt)
    .map((n) => ({
      nodeId: n.id,
      title: n.title,
      ok: Boolean(run.nodes[n.id].receipt.ok),
      exitCode: run.nodes[n.id].receipt.exitCode,
      command: run.nodes[n.id].receipt.command,
    }))

  return {
    ok: true,
    status: 'completed',
    runId: run.runId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    currentStage: stages.length,
    totalStages: stages.length,
    outputRoot: run.outputRoot,
    workflowRoot: run.workflowRoot,
    completedSteps,
    validatorReceipts,
    run,
  }
}

export function startWorkflowRunSession({
  root,
  workflowId,
  task = '',
  vars = {},
  maxValidatorRetries = 2,
  approvalMode = 'default',
  cwd = '',
  runId = '',
  onUpdate = null,
} = {}) {
  const workflow = getWorkflow(root, workflowId)
  if (!workflow.compiled?.ok) {
    const errs = (workflow.compiled?.errors || []).join('; ') || 'Workflow failed validation.'
    throw new Error(`Workflow "${workflow.id}" cannot start until errors are fixed: ${errs}`)
  }
  const workflowRoot = workflow.sourceRoot || resolveWorkflowRootForId(root, workflow.id)
  const outputRoot = path.resolve(String(cwd || root || process.cwd()))
  const run = createInitialRun(workflow, { task, vars, maxValidatorRetries, runId })
  run.executionMode = 'autonomous-session'
  run.workflowRoot = workflowRoot
  run.outputRoot = outputRoot
  run.approvalMode = approvalMode === 'report_only' ? 'report_only' : 'default'
  logEvent(run, `STARTED autonomous session for ${workflow.id} (${workflow.compiled.stageCount} stages)`)

  const stepRes = advanceSessionFromStage({
    root,
    workflow,
    run,
    startStageIndex: 0,
    cwd: outputRoot,
    onUpdate,
  })
  return {
    ...stepRes,
    autonomyDirective: buildAutonomyDirective(workflow, run),
  }
}

export function completeWorkflowStep({
  root,
  workflowId,
  runId,
  nodeId,
  summary = '',
  outputFiles = [],
  status = 'passed',
  error = '',
  cwd = '',
  validatorExecutor = null,
  onUpdate = null,
} = {}) {
  const workflow = getWorkflow(root, workflowId)
  const run = getWorkflowRun(root, workflowId, runId)
  const cleanNodeId = String(nodeId ?? '').trim()
  const ns = run.nodes?.[cleanNodeId]
  if (!ns) {
    throw new Error(`Node "${cleanNodeId}" not found in workflow "${workflow.id}".`)
  }
  const compiled = workflow.compiled || compileWorkflowBlueprint(workflow)
  const stages = compiled.stages
  const stageIdx = stages.findIndex((s) => s.nodeIds.includes(cleanNodeId))
  if (stageIdx < 0) {
    throw new Error(`Node "${cleanNodeId}" is not scheduled in any stage of "${workflow.id}".`)
  }

  const now = Date.now()
  const startedMs = ns.startedAt ? Date.parse(ns.startedAt) : now
  ns.endedAt = new Date(now).toISOString()
  ns.durationMs = Number.isFinite(startedMs) ? Math.max(0, now - startedMs) : 0
  ns.summary = String(summary || '').trim().slice(0, 4000)
  if (Array.isArray(outputFiles) && outputFiles.length > 0) {
    ns.outputFiles = outputFiles.map((f) => String(f)).filter(Boolean)
  }

  const cleanStatus = String(status || 'passed').trim().toLowerCase()
  const cleanError = String(error || '').trim()
  if (cleanStatus === 'failed' || cleanError) {
    ns.status = 'failed'
    ns.error = cleanError || ns.summary || 'Step reported failure.'
    run.status = 'failed'
    logEvent(run, `FAILED: ${ns.title} (${ns.error})`, cleanNodeId)
    markRemainingBlocked(run, stages, stageIdx + 1, `Blocked because "${ns.title}" failed.`)
    saveWorkflowRun(root, run)
    if (typeof onUpdate === 'function') {
      try {
        onUpdate(run)
      } catch {
        // non-fatal
      }
    }
    return {
      ok: false,
      status: 'failed',
      runId: run.runId,
      workflowId: workflow.id,
      workflowName: workflow.name,
      failedNodeId: cleanNodeId,
      error: ns.error,
      run,
    }
  }

  ns.status = 'passed'
  ns.error = ''
  logEvent(run, `PASSED: ${ns.title} (attempt ${ns.attempts || 1})`, cleanNodeId)

  // If sibling steps in this same parallel stage are still pending or running, wait for them first.
  const currentStage = stages[stageIdx]
  const nodeById = new Map(workflow.nodes.map((n) => [n.id, n]))
  const pendingSiblings = currentStage.nodeIds
    .filter((id) => {
      const st = run.nodes[id]?.status
      return st === 'pending' || st === 'running'
    })
    .map((id) => nodeById.get(id))
    .filter(Boolean)

  if (pendingSiblings.length > 0) {
    const activeSteps = pendingSiblings.map((node) => formatActiveStep(workflow, node, run))
    saveWorkflowRun(root, run)
    if (typeof onUpdate === 'function') {
      try {
        onUpdate(run)
      } catch {
        // non-fatal
      }
    }
    return {
      ok: true,
      status: 'running',
      runId: run.runId,
      workflowId: workflow.id,
      workflowName: workflow.name,
      currentStage: stageIdx + 1,
      totalStages: stages.length,
      outputRoot: run.outputRoot,
      workflowRoot: run.workflowRoot,
      activeSteps,
      instruction: 'Finish the remaining step(s) in this stage and call workflow_step_complete.',
      run,
    }
  }

  return advanceSessionFromStage({
    root,
    workflow,
    run,
    startStageIndex: stageIdx + 1,
    cwd: cwd || run.outputRoot || root,
    validatorExecutor,
    onUpdate,
  })
}

export function resumeWorkflowSession({
  root,
  workflowId,
  runId,
  decision = 'approve',
  note = '',
  cwd = '',
  validatorExecutor = null,
  onUpdate = null,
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

  const stages = workflow.compiled.stages
  const pausedStageIdx = stages.findIndex((s) => s.nodeIds.includes(gateId))

  if (cleanDecision === 'reject') {
    if (gateState) {
      gateState.status = 'rejected'
      gateState.summary = `Rejected by owner${note ? `: ${note}` : '.'}`
      gateState.endedAt = new Date().toISOString()
    }
    run.status = 'rejected'
    run.pausedAtNodeId = null
    run.pendingApproval = null
    if (pausedStageIdx >= 0) {
      markRemainingBlocked(run, stages, pausedStageIdx + 1, 'Skipped after owner rejection.')
    }
    logEvent(run, `REJECTED at approval gate: ${gateNode?.title || gateId}`, gateId)
    saveWorkflowRun(root, run)
    if (typeof onUpdate === 'function') {
      try {
        onUpdate(run)
      } catch {
        // non-fatal
      }
    }
    return {
      ok: true,
      status: 'rejected',
      runId: run.runId,
      workflowId: workflow.id,
      workflowName: workflow.name,
      run,
    }
  }

  if (gateState) {
    gateState.status = 'passed'
    gateState.summary =
      cleanDecision === 'skip_writes'
        ? `Report-only approved (skip live writes)${note ? `: ${note}` : '.'}`
        : `Approved by owner${note ? `: ${note}` : '.'}`
    gateState.endedAt = new Date().toISOString()
  }
  if (cleanDecision === 'skip_writes') {
    run.skipMutationsAfterApproval = true
  }
  logEvent(run, `APPROVED (${cleanDecision}): ${gateNode?.title || gateId}`, gateId)

  return advanceSessionFromStage({
    root,
    workflow,
    run,
    startStageIndex: pausedStageIdx >= 0 ? pausedStageIdx + 1 : 0,
    cwd: cwd || run.outputRoot || root,
    validatorExecutor,
    onUpdate,
  })
}

export function validateWorkflowStepNow({ root, workflowId, nodeId = '', vars = {}, cwd = '' } = {}) {
  const workflow = getWorkflow(root, workflowId)
  const targetNode = nodeId
    ? workflow.nodes.find((n) => n.id === nodeId)
    : workflow.nodes.find((n) => n.type === 'validate' && n.config?.validatorScript)
  if (!targetNode) {
    throw new Error(
      nodeId
        ? `Validator node "${nodeId}" not found in "${workflow.id}".`
        : `Workflow "${workflow.id}" has no validate node with a validatorScript.`,
    )
  }
  const cmd = targetNode.config?.validatorScript
  if (!cmd) {
    throw new Error(`Node "${targetNode.id}" does not define a validatorScript.`)
  }
  const workflowRoot = workflow.sourceRoot || resolveWorkflowRootForId(root, workflow.id)
  const receipt = executeValidatorScript(cmd, {
    cwd: cwd || root || process.cwd(),
    workflowRoot,
    vars,
  })
  return {
    workflowId: workflow.id,
    nodeId: targetNode.id,
    title: targetNode.title,
    ...receipt,
  }
}

export function buildAutonomousSubagentPrompt(workflow, sessionStart) {
  const steps = Array.isArray(sessionStart?.activeSteps) ? sessionStart.activeSteps : []
  const lines = [
    '# AUTONOMOUS WORKFLOW MISSION (COMPLETE UNINTERRUPTED)',
    '',
    sessionStart?.autonomyDirective || buildAutonomyDirective(workflow, sessionStart),
    '',
    '## Active Run State',
    `- **Workflow:** ${workflow.name} (\`${workflow.id}\`)`,
    `- **Run ID:** \`${sessionStart.runId}\``,
    `- **Output Root:** \`${sessionStart.outputRoot}\``,
    `- **Stages:** ${sessionStart.totalStages}`,
    `- **Status:** \`${sessionStart.status}\``,
    '',
    '## Exact Execution Loop (DO NOT STOP EARLY)',
    '1. Execute the active step(s) listed below.',
    '2. Call `mcp__ecom-workflows__workflow_step_complete` (or `workflow_step_complete`) passing `workflowId`, `runId`, `nodeId`, `summary`, and `outputFiles`.',
    '3. Read the returned JSON:',
    '   - `status: "running"`: immediately execute the newly returned `activeSteps` and call `workflow_step_complete` again.',
    '   - `status: "retry_required"`: a real validator script failed. Fix the exact errors in the returned step(s) right now and call `workflow_step_complete` again.',
    '   - `status: "waiting_approval"`: pause cleanly and return `pendingApproval` so the owner can decide.',
    '   - `status: "completed"` or `status: "failed"`: return your final crisp summary with verified file paths and validator receipts.',
    '4. NEVER stop for intermediate check-ins or ask "should I continue?" between stages.',
    '',
    '## Stage 1 Active Step(s)',
  ]
  for (const s of steps) {
    lines.push('', `### Step \`${s.nodeId}\`: ${s.title}`, s.prompt)
  }
  lines.push('', '## Full Workflow Blueprint Reference', '', workflow.compiled?.markdown || '')
  return lines.join('\n')
}
