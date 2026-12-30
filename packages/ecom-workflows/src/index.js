import fs from 'node:fs'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  createDshSubagentExecutor,
  executeWorkflowPipeline,
  getWorkflowRun,
  listWorkflowRuns,
  resumeWorkflowRun,
} from './engine.js'
import {
  createStarterWorkflowSpec,
  deleteWorkflow,
  exportWorkflowJson,
  getWorkflow,
  importWorkflowSpec,
  listWorkflows,
  sanitizeSlug,
  saveWorkflow,
} from './store.js'

import { autoLayoutWorkflow, buildWorkflowSubagentPrompt, compileWorkflowBlueprint } from './compiler.js'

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
  if (hintCwd && fs.existsSync(path.join(hintCwd, 'workflows'))) {
    return path.resolve(hintCwd)
  }
  return process.cwd()
}

const MAX_IMPORT_BYTES = 512 * 1024

export async function startWorkflowActivation({
  root,
  workflowId,
  task,
  outputLane = '',
  botId = '',
  name,
  provider,
  model,
  parent,
  signal,
  subagents,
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
  const prompt = buildWorkflowSubagentPrompt(wf, {
    task,
    outputLane,
    currentBotId: cleanBotId || null,
  })
  const agentPreset = cleanBotId ? `bot-${cleanBotId}` : 'standard'
  const agentOptions =
    provider || model
      ? {
          ...(provider ? { provider } : {}),
          ...(model ? { model } : {}),
        }
      : undefined
  const started = await subagents.startActivation({
    provider: 'spawn',
    label: `[Workflow: ${wf.name}] ${String(task || '').slice(0, 64)}`,
    ...(name ? { name } : {}),
    prompt: [{ type: 'text', text: prompt }],
    parent,
    agentPreset,
    ...(agentOptions ? { agentOptions } : {}),
    signal,
    delivery: 'parent',
  })
  return {
    kind: 'workflow-activation',
    name: started.name,
    workflowId: wf.id,
    workflowName: wf.name,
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
        'Run any saved universal workflow inside an isolated subagent (like n8n sub-workflows). Works standalone with no bot required, or optionally runs using a chosen botId.',
      parameters: {
        workflowId: {
          type: 'string',
          required: true,
          description: 'Universal workflow slug id to run (e.g. google-flow-media).',
        },
        task: {
          type: 'string',
          required: true,
          description: 'Goal, inputs, and constraints for this workflow run.',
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
          description: 'Optional model provider override.',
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
            workflowId: { type: 'string', required: true },
            workflowName: { type: 'string', required: true },
            stageCount: { type: 'number', required: true },
            nodeCount: { type: 'number', required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Started universal workflow "${value.workflowName}" (\`${value.workflowId}\`) in a background subagent (${value.nodeCount} nodes, ${value.stageCount} stages${value.botId ? `, bot: ${value.botId}` : ''}).`,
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
          outputLane: args.outputLane || '',
          botId: args.botId || '',
          name: args.name,
          provider: args.provider,
          model: args.model,
          parent: exec?.agent,
          signal: exec?.signal,
          subagents,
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
                '## Universal Workflow Blueprints & Script-Driven Engine (`workflow_execute`, `workflow_run_resume`, `workflow_run_status`, `workflow_list`, `workflow_inspect`, `workflow_save`)',
                'Workflows are real code-enforced pipelines backed by `workflows/<id>/workflow.json`, `BLUEPRINT.md`, and `packages/ecom-workflows/src/engine.js`. Prefer `workflow_execute` to run a workflow deterministically (real parallel subagents via Promise.all, Node-executed validator scripts with auto-retry, and code-locked approval pauses). Call `workflow_run_resume` after explicit owner approval:',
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
