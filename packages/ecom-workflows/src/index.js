import fs from 'node:fs'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { autoLayoutWorkflow, compileWorkflowBlueprint } from './compiler.js'
import {
  createStarterWorkflowSpec,
  deleteWorkflow,
  exportWorkflowJson,
  getWorkflow,
  importWorkflowSpec,
  listWorkflows,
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

export async function handleWorkflowsRpc(endpoint, payload, rootOverride) {
  try {
    const root = rootOverride || findWorkflowsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}

    if (endpoint === 'list') {
      return { ok: true, value: { workflows: listWorkflows(root) } }
    }
    if (endpoint === 'get') {
      return { ok: true, value: getWorkflow(root, body.workflowId || body.id) }
    }
    if (endpoint === 'starter') {
      const wf = createStarterWorkflowSpec(body.name || 'New Workflow')
      return { ok: true, value: saveWorkflow(root, wf) }
    }
    if (endpoint === 'save') {
      const saved = saveWorkflow(root, body.workflow || body, {
        applyAutoLayout: Boolean(body.autoLayout),
      })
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
      return { ok: true, value: installed }
    }
    if (endpoint === 'delete') {
      return { ok: true, value: deleteWorkflow(root, body.workflowId || body.id) }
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

function registerWorkflowTools(tCtx) {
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
        'Create or update an n8n-style workflow under workflows/<id>/workflow.json connecting triggers, skills, Composio apps, persistent browser, parallel subagents, computer use, validator gates, approvals, and outputs.',
      parameters: {
        id: { type: 'string', description: 'Optional workflow slug id (derived from name when omitted).' },
        name: { type: 'string', required: true, description: 'Human-readable workflow title.' },
        description: { type: 'string', description: 'Short summary of what this workflow accomplishes.' },
        accent: { type: 'string', description: 'Optional hex color.' },
        nodes: {
          type: 'array',
          required: true,
          items: { type: 'object', additionalProperties: true },
          description: 'Array of nodes ({ id, type, title, subtitle?, x?, y?, config? }).',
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
            text: `Saved workflow ${value.name} (\`${value.id}\`): ${value.nodes.length} nodes, ${value.edges.length} links. Valid: ${value.compiled?.ok ? 'yes' : 'no'}.`,
          },
        ],
      },
      async execute(args, exec) {
        return saveWorkflow(findWorkflowsRoot(exec?.cwd), args, {
          applyAutoLayout: Boolean(args.autoLayout),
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
        return importWorkflowSpec(findWorkflowsRoot(exec?.cwd), raw, {
          applyAutoLayout: args.autoLayout !== false,
        })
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
        return deleteWorkflow(findWorkflowsRoot(exec?.cwd), args.workflowId)
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerWorkflowTools(tCtx))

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
                (w) => `- **${w.name}** (\`${w.id}\`): ${w.nodeCount} nodes, ${w.edgeCount} links${w.description ? `, ${w.description}` : ''}`,
              )
              return [
                '## Workflows (`workflow_list`, `workflow_inspect`, `workflow_compile`, `workflow_save`, `workflow_install`)',
                'When asked to run a saved workflow, compile it first with `workflow_compile` and follow every stage, skill, validator gate, and approval pause in order:',
                ...lines,
              ].join('\n')
            },
          }),
        'ecom-workflows: system-prompt roster',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-workflows', (endpoint, payload) =>
        handleWorkflowsRpc(endpoint, payload),
      )
    })
  } else if (ctx.tools) {
    registerWorkflowTools(ctx)
  }
}
