import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  createDshSubagentExecutor,
  executeWorkflowPipeline,
  getWorkflowRun,
  listWorkflowRuns,
  resumeWorkflowRun,
} from './engine.js'
import {
  computeOutcomeDigest,
  inspectWorkflowAssets,
  listEvolutions,
  logOutcome,
  readAllowedWorkflowAsset,
  rollbackEvolution,
} from './evolve.js'
import {
  buildAutonomousSubagentPrompt,
  completeWorkflowStep,
  startWorkflowRunSession,
} from './session.js'
import {
  createStarterWorkflowSpec,
  deleteWorkflow,
  exportWorkflowJson,
  getWorkflow,
  importWorkflowSpec,
  listWorkflows,
  resolveWorkflowRoots,
  resolveWriteRoot,
  sanitizeSlug,
  saveWorkflow,
} from './store.js'

import { autoLayoutWorkflow, compileWorkflowBlueprint } from './compiler.js'

const MCP_SERVER_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'mcp-server.mjs')

async function fetchWorkflowJsonFromUrl(rawUrl) {
  const cleaned = String(rawUrl ?? '').trim()
  let parsed
  try {
    parsed = new URL(cleaned)
  } catch {
    throw new Error('Invalid workflow URL.')
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Workflow install URL must use https://')
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10_000)
  timer.unref?.()
  try {
    const res = await fetch(parsed.toString(), { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Could not download workflow (HTTP ${res.status}).`)
    }
    const text = await res.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_IMPORT_BYTES) {
      throw new Error('Workflow JSON exceeds 512 KB limit.')
    }
    return text
  } finally {
    clearTimeout(timer)
  }
}

export const name = 'ecom-workflows'

export function findWorkflowsRoot(hintCwd) {
  return resolveWriteRoot(hintCwd)
}

const MAX_IMPORT_BYTES = 512 * 1024

export async function startWorkflowActivation({
  root,
  workflowId,
  task,
  vars = {},
  approvalMode = 'default',
  outputLane = '',
  botId = '',
  name,
  provider,
  model,
  parent,
  signal,
  subagents,
  onUpdate = null,
} = {}) {
  const wf = getWorkflow(root, workflowId)
  if (!wf.compiled || wf.compiled.ok !== true) {
    const errs = (wf.compiled?.errors || []).join('; ') || 'Workflow failed validation.'
    throw new Error(`Workflow "${wf.id}" cannot run until errors are fixed: ${errs}`)
  }
  if (!subagents) {
    throw new Error('subagents service is unavailable in this runtime')
  }
  if (!parent) {
    throw new Error('workflow_run requires a calling agent context (exec.agent was undefined)')
  }
  const cleanBotId = botId ? sanitizeSlug(botId) : ''
  const mergedVars = {
    ...(vars && typeof vars === 'object' ? vars : {}),
    ...(outputLane ? { outputLane: String(outputLane).trim() } : {}),
  }
  const sessionStart = startWorkflowRunSession({
    root,
    workflowId: wf.id,
    task,
    vars: mergedVars,
    approvalMode,
    cwd: root,
    onUpdate,
  })
  const prompt = buildAutonomousSubagentPrompt(wf, sessionStart)
  const chosenProvider =
    provider === 'antigravity-acp' && subagents.getProvider?.('antigravity-acp')
      ? 'antigravity-acp'
      : provider === 'codex' && subagents.getProvider?.('codex')
        ? 'codex'
        : 'spawn'
  const agentPreset = cleanBotId ? `bot-${cleanBotId}` : 'standard'
  const agentOptions =
    chosenProvider === 'spawn' && model
      ? {
          ...(provider && provider !== 'spawn' ? { provider } : {}),
          model,
        }
      : undefined
  const started = await subagents.startActivation({
    provider: chosenProvider,
    label: `[Workflow: ${wf.name}] ${String(task || '').slice(0, 64)}`,
    ...(name ? { name } : {}),
    prompt: [{ type: 'text', text: prompt }],
    parent,
    ...(chosenProvider === 'spawn' ? { agentPreset } : {}),
    ...(agentOptions ? { agentOptions } : {}),
    signal,
    delivery: 'parent',
  })
  return {
    kind: 'workflow-activation',
    name: started.name,
    runId: sessionStart.runId,
    workflowId: wf.id,
    workflowName: wf.name,
    status: sessionStart.status,
    provider: chosenProvider,
    botId: cleanBotId,
    outputLane: outputLane ? String(outputLane).trim() : '',
    stageCount: wf.compiled.stageCount,
    nodeCount: wf.compiled.nodeCount,
  }
}

export async function handleWorkflowsRpc(endpoint, payload, rootOverride, { onChanged = null } = {}) {
  try {
    const root = rootOverride || findWorkflowsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}
    const emitChange = (id) => {
      if (typeof onChanged === 'function') {
        try {
          onChanged({ workflowId: id })
        } catch {
          // non-fatal listener error
        }
      }
    }

    if (endpoint === 'list') {
      return { ok: true, value: { workflows: listWorkflows(root) } }
    }
    if (endpoint === 'get') {
      return { ok: true, value: getWorkflow(root, body.workflowId || body.id) }
    }
    if (endpoint === 'starter') {
      const wf = createStarterWorkflowSpec(body.name || 'New Workflow')
      const saved = saveWorkflow(root, wf)
      emitChange(saved.id)
      return { ok: true, value: saved }
    }
    if (endpoint === 'save') {
      const saved = saveWorkflow(root, body.workflow || body, {
        applyAutoLayout: Boolean(body.autoLayout),
      })
      emitChange(saved.id)
      return { ok: true, value: saved }
    }
    if (endpoint === 'autoLayout') {
      const laidOut = autoLayoutWorkflow(body.workflow || body)
      return {
        ok: true,
        value: {
          ...laidOut,
          compiled: compileWorkflowBlueprint(laidOut),
        },
      }
    }
    if (endpoint === 'compile') {
      if (body.workflow && Array.isArray(body.workflow.nodes)) {
        return { ok: true, value: compileWorkflowBlueprint(body.workflow) }
      }
      const wf = getWorkflow(root, body.workflowId || body.id)
      return { ok: true, value: wf.compiled }
    }
    if (endpoint === 'export') {
      return { ok: true, value: exportWorkflowJson(root, body.workflowId || body.id) }
    }
    if (endpoint === 'import') {
      const raw = body.url ? await fetchWorkflowJsonFromUrl(body.url) : body.json ?? body.workflow
      const installed = importWorkflowSpec(root, raw, {
        applyAutoLayout: body.autoLayout !== false,
      })
      emitChange(installed.id)
      return { ok: true, value: installed }
    }
    if (endpoint === 'delete') {
      const deleted = deleteWorkflow(root, body.workflowId || body.id)
      emitChange(deleted.id)
      return { ok: true, value: deleted }
    }
    if (endpoint === 'runs.list') {
      return { ok: true, value: { runs: listWorkflowRuns(root, body.workflowId || body.id) } }
    }
    if (endpoint === 'runs.get') {
      return { ok: true, value: getWorkflowRun(root, body.workflowId || body.id, body.runId) }
    }
    if (endpoint === 'runs.reject') {
      const rejected = await resumeWorkflowRun({
        root,
        workflowId: body.workflowId || body.id,
        runId: body.runId,
        decision: 'reject',
        note: body.note || 'Rejected from Workflows canvas.',
      })
      emitChange(rejected.workflowId)
      return { ok: true, value: rejected }
    }
    if (endpoint === 'evolve.overview') {
      const wfId = body.workflowId || body.id || ''
      const digest = computeOutcomeDigest({ workflowId: wfId })
      const evolutions = listEvolutions({ workflowId: wfId, limit: 30 })
      const assetsInfo = wfId ? inspectWorkflowAssets(root, wfId) : { workflowId: '', assets: [] }
      return {
        ok: true,
        value: {
          digest,
          evolutions,
          assets: assetsInfo.assets || [],
          workflowName: assetsInfo.workflowName || '',
        },
      }
    }
    if (endpoint === 'evolve.readAsset') {
      return {
        ok: true,
        value: readAllowedWorkflowAsset(root, body.filePath || body.path),
      }
    }
    if (endpoint === 'evolve.logOutcome') {
      const rec = logOutcome({
        kind: body.kind || 'owner',
        verdict: body.verdict || 'fail',
        workflowId: body.workflowId || '',
        skill: body.skill || '',
        issue: body.issue || '',
        caseId: body.caseId || '',
        note: body.note || '',
      })
      emitChange(rec.workflowId || '')
      return { ok: true, value: rec }
    }
    if (endpoint === 'evolve.rollback') {
      const rolled = rollbackEvolution({
        evoId: body.evoId,
        reason: body.reason || 'Rolled back from Workflows Evolve tab.',
        rootHint: root,
      })
      emitChange(rolled.evolution?.workflowId || '')
      return { ok: true, value: rolled }
    }
    if (endpoint === 'mcpInfo') {
      const workflowRoots = resolveWorkflowRoots(root)
      const workflowCount = listWorkflows(root).length
      const externalConfigSnippet = JSON.stringify(
        {
          mcpServers: {
            'ecom-workflows': {
              command: 'node',
              args: [MCP_SERVER_SCRIPT],
            },
          },
        },
        null,
        2,
      )
      return {
        ok: true,
        value: {
          serverName: 'ecom-workflows',
          version: '0.7.0',
          toolLoading: 'eager',
          mcpScriptPath: MCP_SERVER_SCRIPT,
          workflowRoots,
          workflowCount,
          externalConfigSnippet,
          tools: [
            'workflows_list',
            'workflows_get',
            'workflow_run_start',
            'workflow_step_complete',
            'workflow_run_resume_session',
            'workflow_run_inspect',
            'workflow_validate_step',
            'evolve_log_outcome',
            'evolve_digest',
            'evolve_snapshot',
            'evolve_verify',
            'evolve_rollback',
          ],
          resources: ['workflow://<id>/blueprint', 'workflow://<id>/spec'],
        },
      }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-workflows/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-workflows/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerWorkflowTools(tCtx, rootCtx) {
  const notifyChanged = (workflowId) => {
    try {
      rootCtx?.emit?.('ecom-workflows/changed', { workflowId })
    } catch {
      // non-fatal event emit error
    }
  }
  tCtx.tools.register(
    defineTool({
      name: 'workflow_list',
      description:
        'List all visual mind-map workflows saved under workflows/<id>/workflow.json with node counts and validation status.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            workflows: { type: 'array', items: { type: 'object', additionalProperties: true }, required: true },
          },
        },
        render: (_args, value) => {
          if (!value.workflows.length) {
            return [{ type: 'text', text: 'No workflows found under workflows/.' }]
          }
          return [
            {
              type: 'text',
              text: value.workflows
                .map(
                  (w) =>
                    `- **${w.name}** (\`${w.id}\`): ${w.nodeCount} nodes, ${w.edgeCount} links [${w.valid ? 'Valid' : `${w.errorCount} error(s)`}]`,
                )
                .join('\n'),
            },
          ]
        },
      },
      async execute(_args, exec) {
        return { workflows: listWorkflows(findWorkflowsRoot(exec?.cwd)) }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_inspect',
      description:
        'Inspect a mind-map workflow by id and return its node graph plus compiled deterministic agent execution blueprint.',
      parameters: {
        workflowId: {
          type: 'string',
          required: true,
          description: 'Workflow slug id (e.g. research-to-action).',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: value.compiled?.markdown || `Workflow ${value.name} (${value.id})`,
          },
        ],
      },
      async execute(args, exec) {
        return getWorkflow(findWorkflowsRoot(exec?.cwd), args.workflowId)
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_compile',
      description:
        'Compile a saved mind-map workflow into an exact stage-by-stage agent execution blueprint with validator gates and approval pauses.',
      parameters: {
        workflowId: {
          type: 'string',
          required: true,
          description: 'Workflow slug id to compile.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [{ type: 'text', text: value.markdown || 'Empty blueprint' }],
      },
      async execute(args, exec) {
        const wf = getWorkflow(findWorkflowsRoot(exec?.cwd), args.workflowId)
        return wf.compiled
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_save',
      description:
        'Create or update an n8n-style workflow blueprint under workflows/<id>/ (writes both workflow.json and auto-generated BLUEPRINT.md) connecting plugins, skills, exact tools, memory, parallel subagent lanes, hard rules, validator gates, approvals, and outputs.',
      parameters: {
        id: { type: 'string', description: 'Optional workflow slug id (derived from name when omitted).' },
        name: { type: 'string', required: true, description: 'Human-readable workflow title.' },
        description: { type: 'string', description: 'Short summary of what this workflow accomplishes.' },
        accent: { type: 'string', description: 'Optional hex color.' },
        plugins: { type: 'array', items: { type: 'string' }, description: 'Required DSH plugin names for this blueprint.' },
        skills: { type: 'array', items: { type: 'string' }, description: 'Attached skill slugs or SKILL.md references.' },
        memory: { type: 'array', items: { type: 'string' }, description: 'Memory layers read/written (e.g. dsh-mnemon, dsh-deja).' },
        hardRules: { type: 'array', items: { type: 'string' }, description: 'Non-negotiable workflow-wide MUST / NEVER rules.' },
        parallelStrategy: { type: 'string', description: 'How parallel subagent lanes fan out and merge.' },
        nodes: {
          type: 'array',
          required: true,
          items: { type: 'object', additionalProperties: true },
          description: 'Array of nodes ({ id, type, title, subtitle?, x?, y?, config?: { plugins?, skills?, tools?, memory?, hardRules?, subagentRole?, outputLane?, ... } }).',
        },
        edges: {
          type: 'array',
          required: true,
          items: { type: 'object', additionalProperties: true },
          description: 'Array of directed edges ({ id?, from, to, label? }).',
        },
        autoLayout: {
          type: 'boolean',
          description: 'When true, automatically align node positions left-to-right.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Saved blueprint ${value.name} (\`${value.id}\`): ${value.nodes.length} nodes, ${value.edges.length} links, BLUEPRINT.md updated. Valid: ${value.compiled?.ok ? 'yes' : 'no'}.`,
          },
        ],
      },
      async execute(args, exec) {
        const saved = saveWorkflow(findWorkflowsRoot(exec?.cwd), args, {
          applyAutoLayout: Boolean(args.autoLayout),
        })
        notifyChanged(saved.id)
        return saved
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_run',
      description:
        'Delegate any saved universal workflow to an isolated background subagent with a live tracked runId so it completes the entire workflow uninterrupted and updates the Workflows canvas.',
      parameters: {
        workflowId: {
          type: 'string',
          required: true,
          description: 'Universal workflow slug id to run (e.g. gemini-web-deep-research).',
        },
        task: {
          type: 'string',
          required: true,
          description: 'Goal, inputs, and constraints for this workflow run.',
        },
        vars: {
          type: 'object',
          additionalProperties: true,
          description: 'Optional template vars (e.g. { date, slug }).',
        },
        approvalMode: {
          type: 'string',
          enum: ['default', 'report_only'],
          description: 'Use report_only to auto-skip live writes without pausing.',
        },
        outputLane: {
          type: 'string',
          description: 'Optional disjoint output path or folder owned by this subagent run.',
        },
        botId: {
          type: 'string',
          description: 'Optional specialist bot slug id to run the workflow as (defaults to standard preset).',
        },
        name: {
          type: 'string',
          description: 'Optional child agent name.',
        },
        provider: {
          type: 'string',
          description: 'Optional subagent provider ("spawn", "antigravity-acp", or "codex").',
        },
        model: {
          type: 'string',
          description: 'Optional model id override.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
          properties: {
            kind: { type: 'string', required: true },
            name: { type: 'string', required: true },
            runId: { type: 'string', required: true },
            workflowId: { type: 'string', required: true },
            workflowName: { type: 'string', required: true },
            status: { type: 'string', required: true },
            stageCount: { type: 'number', required: true },
            nodeCount: { type: 'number', required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Started autonomous workflow "${value.workflowName}" (\`${value.workflowId}\`, run \`${value.runId}\`) in a background subagent (${value.nodeCount} nodes, ${value.stageCount} stages${value.botId ? `, bot: ${value.botId}` : ''}). It will complete every stage uninterrupted and report back when done.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findWorkflowsRoot(exec?.cwd)
        const subagents = rootCtx?.get?.('subagents') ?? tCtx?.get?.('subagents')
        return startWorkflowActivation({
          root,
          workflowId: args.workflowId,
          task: args.task,
          vars: args.vars || {},
          approvalMode: args.approvalMode || 'default',
          outputLane: args.outputLane || '',
          botId: args.botId || '',
          name: args.name,
          provider: args.provider,
          model: args.model,
          parent: exec?.agent,
          signal: exec?.signal,
          subagents,
          onUpdate: (run) => notifyChanged(run.workflowId),
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_install',
      description:
        'Install a portable workflow JSON into workflows/<id>/workflow.json from pasted JSON or an https:// URL.',
      parameters: {
        json: { type: 'string', description: 'Raw workflow JSON string.' },
        url: { type: 'string', description: 'HTTPS URL pointing to a workflow JSON file.' },
        autoLayout: { type: 'boolean', description: 'Auto-align node coordinates left-to-right (default true).' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Installed workflow **${value.name}** (\`${value.id}\`): ${value.nodes.length} nodes, ${value.edges.length} links.`,
          },
        ],
      },
      async execute(args, exec) {
        const raw = args.url ? await fetchWorkflowJsonFromUrl(args.url) : args.json
        if (!raw) throw new Error('Provide either json or url to install a workflow.')
        const installed = importWorkflowSpec(findWorkflowsRoot(exec?.cwd), raw, {
          applyAutoLayout: args.autoLayout !== false,
        })
        notifyChanged(installed.id)
        return installed
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_execute',
      description:
        'Execute a saved workflow through the real script-driven pipeline engine: runs stages in order, executes parallel subagent lanes concurrently (Promise.all), runs hard validator scripts in Node with automatic upstream repair retries, and stops mechanically at approval gates (status: waiting_approval).',
      parameters: {
        workflowId: { type: 'string', required: true, description: 'Workflow slug id to execute.' },
        task: { type: 'string', required: true, description: 'Exact goal, store/product scope, and inputs for this run.' },
        vars: {
          type: 'object',
          additionalProperties: true,
          description: 'Optional template variables replacing <date>, <slug>, or <key> in scripts and output lanes.',
        },
        maxValidatorRetries: {
          type: 'number',
          description: 'Max auto-repair attempts when a validator script exits non-zero (default 2, max 5).',
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          const lines = [
            `**Pipeline ${value.workflowName}** (\`${value.runId}\`): **${value.status.toUpperCase()}**`,
            ...Object.values(value.nodes || {}).map(
              (n) => `- [${n.status}] **${n.title}**${n.attempts ? ` (attempts: ${n.attempts})` : ''}${n.error ? ` | ${n.error.slice(0, 140)}` : ''}`,
            ),
          ]
          if (value.status === 'waiting_approval' && value.pendingApproval) {
            lines.push(
              '',
              `Paused at **${value.pendingApproval.title}**. Ask the user for explicit approval, then call \`workflow_run_resume\` with \`runId: "${value.runId}"\` and \`decision: "approve" | "skip_writes" | "reject"\`.`,
            )
          }
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(args, exec) {
        const root = findWorkflowsRoot(exec?.cwd)
        const runtimeDepth = Number(exec?.agent?.options?.subagentDepth ?? 0)
        const headerDepth = Number(exec?.agent?.session?.header?.delegationDepth ?? 0)
        const depth = Math.max(runtimeDepth, headerDepth)
        if (depth >= 1) {
          return startWorkflowRunSession({
            root,
            workflowId: args.workflowId,
            task: args.task,
            vars: args.vars || {},
            maxValidatorRetries: args.maxValidatorRetries ?? 2,
            cwd: exec?.cwd || root,
            onUpdate: (run) => notifyChanged(run.workflowId),
          })
        }
        const subagents = rootCtx?.get?.('subagents') ?? tCtx?.get?.('subagents')
        const stepExecutor = createDshSubagentExecutor({ subagents, parent: exec?.agent, signal: exec?.signal })
        return executeWorkflowPipeline({
          root,
          workflowId: args.workflowId,
          task: args.task,
          vars: args.vars || {},
          maxValidatorRetries: args.maxValidatorRetries ?? 2,
          stepExecutor,
          onUpdate: (run) => notifyChanged(run.workflowId),
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_step_complete',
      description:
        'Mark an active workflow step complete (or failed) inside an autonomous run session. Automatically executes Node validator scripts, triggers retry_required on errors, pauses at approval gates, or returns the next activeSteps.',
      parameters: {
        workflowId: { type: 'string', required: true, description: 'Workflow slug id.' },
        runId: { type: 'string', required: true, description: 'Active runId from workflow_run or workflow_run_start.' },
        nodeId: { type: 'string', required: true, description: 'Completed node id.' },
        summary: { type: 'string', description: 'Verified summary of completed step.' },
        outputFiles: { type: 'array', items: { type: 'string' }, description: 'Exact file paths written by this step.' },
        status: { type: 'string', enum: ['passed', 'failed'], description: 'Step outcome (default passed).' },
        error: { type: 'string', description: 'Failure reason if status is failed.' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Run \`${value.runId}\` (${value.workflowId}) -> **${String(value.status || '').toUpperCase()}**${value.instruction ? `\n${value.instruction}` : ''}`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findWorkflowsRoot(exec?.cwd)
        return completeWorkflowStep({
          root,
          workflowId: args.workflowId,
          runId: args.runId,
          nodeId: args.nodeId,
          summary: args.summary || '',
          outputFiles: Array.isArray(args.outputFiles) ? args.outputFiles : [],
          status: args.status || 'passed',
          error: args.error || '',
          cwd: exec?.cwd || root,
          onUpdate: (run) => notifyChanged(run.workflowId),
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_run_resume',
      description:
        'Resume a workflow run paused at waiting_approval after explicit owner confirmation. Supports decision: approve, skip_writes (report-only), or reject.',
      parameters: {
        workflowId: { type: 'string', required: true, description: 'Workflow slug id.' },
        runId: { type: 'string', required: true, description: 'Paused runId to resume.' },
        decision: {
          type: 'string',
          required: true,
          enum: ['approve', 'skip_writes', 'reject'],
          description: 'Owner decision for the approval gate.',
        },
        note: { type: 'string', description: 'Optional owner note (for example which proposed edits were approved).' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Resumed \`${value.runId}\` (${value.workflowId}) -> status: **${value.status.toUpperCase()}**.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findWorkflowsRoot(exec?.cwd)
        const subagents = rootCtx?.get?.('subagents') ?? tCtx?.get?.('subagents')
        const stepExecutor = createDshSubagentExecutor({ subagents, parent: exec?.agent, signal: exec?.signal })
        return resumeWorkflowRun({
          root,
          workflowId: args.workflowId,
          runId: args.runId,
          decision: args.decision,
          note: args.note || '',
          stepExecutor,
          onUpdate: (run) => notifyChanged(run.workflowId),
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_run_status',
      description: 'List saved pipeline runs for a workflow or inspect one runId with per-node statuses and validator receipts.',
      parameters: {
        workflowId: { type: 'string', required: true, description: 'Workflow slug id.' },
        runId: { type: 'string', description: 'Optional specific runId to inspect.' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, value) => {
          if (value.runs) {
            if (!value.runs.length) return [{ type: 'text', text: 'No pipeline runs recorded yet.' }]
            return [
              {
                type: 'text',
                text: value.runs.map((r) => `- \`${r.runId}\`: **${r.status}** (${r.updatedAt})`).join('\n'),
              },
            ]
          }
          return [
            {
              type: 'text',
              text: `Run \`${value.runId}\` (${value.workflowId}): **${value.status}**`,
            },
          ]
        },
      },
      async execute(args, exec) {
        const root = findWorkflowsRoot(exec?.cwd)
        if (args.runId) return getWorkflowRun(root, args.workflowId, args.runId)
        return { runs: listWorkflowRuns(root, args.workflowId) }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'workflow_delete',
      description: 'Delete a saved workflow by id from workflows/<id>/.',
      parameters: {
        workflowId: {
          type: 'string',
          required: true,
          description: 'Workflow slug id to delete.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            deleted: { type: 'boolean', required: true },
            id: { type: 'string', required: true },
          },
        },
        render: (_args, value) => [{ type: 'text', text: `Deleted workflow \`${value.id}\`.` }],
      },
      async execute(args, exec) {
        const deleted = deleteWorkflow(findWorkflowsRoot(exec?.cwd), args.workflowId)
        notifyChanged(deleted.id)
        return deleted
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerWorkflowTools(tCtx, ctx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-workflows',
            order: 56,
            text: () => {
              const workflows = listWorkflows(findWorkflowsRoot())
              if (!workflows.length) return undefined
              const lines = workflows.map(
                (w) =>
                  `- **${w.name}** (\`${w.id}\`): ${w.nodeCount} steps, ${w.stageCount || 0} stages, ${w.pluginCount || 0} plugins, ${w.skillCount || 0} skills, ${w.hardRuleCount || 0} hard rules (doc: \`workflows/${w.id}/BLUEPRINT.md\`)${w.description ? `, ${w.description}` : ''}`,
              )
              return [
                '## Universal Workflows MCP & Autonomous Execution (`ecom-workflows` MCP, `workflow_run`, `workflow_step_complete`, `workflow_execute`)',
                'All workflows below are exposed eagerly to EVERY agent and subagent from ANY workspace via the **`ecom-workflows` MCP server** (`mcp__ecom-workflows__*`: `workflows_list`, `workflows_get`, `workflow_run_start`, `workflow_step_complete`, `workflow_run_resume_session`, `workflow_run_inspect`, `workflow_validate_step`) and resources (`workflow://<id>/blueprint`, `workflow://<id>/spec`).',
                '- **Delegating from a main agent:** Call `workflow_run({ workflowId, task, vars, approvalMode })` to spawn a background subagent with a live tracked `runId` that completes the entire workflow uninterrupted and reports back only when finished.',
                '- **Inside a subagent given a workflow:** Do NOT stop between stages or spawn nested subagents. Drive every stage directly via `workflow_run_start` (or the provided `runId`) and loop `workflow_step_complete` until `status === "completed"`, `"failed"`, or `"waiting_approval"`.',
                '- **Recursive self-improvement (`evolve_*` MCP):** Validator catches auto-log into `evolve_digest`. Before editing any workflow, skill, or validator script, call `evolve_snapshot`, apply one surgical fix, re-test, then call `evolve_verify` (or `evolve_rollback` on regression).',
                ...lines,
              ].join('\n')
            },
          }),
        'ecom-workflows: system-prompt roster',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-workflows', (endpoint, payload) =>
        handleWorkflowsRpc(endpoint, payload, undefined, {
          onChanged: (info) => {
            try {
              ctx.emit?.('ecom-workflows/changed', info)
            } catch {
              // non-fatal
            }
          },
        }),
      )
    })
  } else if (ctx.tools) {
    registerWorkflowTools(ctx, ctx)
  }
}
