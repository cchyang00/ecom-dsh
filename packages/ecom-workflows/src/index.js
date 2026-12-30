import fs from 'node:fs'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { autoLayoutWorkflow, buildWorkflowSubagentPrompt, compileWorkflowBlueprint } from './compiler.js'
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

const MAX_IMPORT_BYTES = 512 * 1024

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
    prompt,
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
                '## Universal Workflow Blueprints (`workflow_list`, `workflow_inspect`, `workflow_compile`, `workflow_run`, `workflow_save`, `workflow_install`)',
                'Workflows are detailed n8n-style blueprints with attached plugins, skills, exact tools, memory, parallel subagent lanes, validators, and hard rules. Every save writes `workflows/<id>/workflow.json` and `workflows/<id>/BLUEPRINT.md`. Compile with `workflow_compile` to run directly, or call `workflow_run` in a background subagent:',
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
