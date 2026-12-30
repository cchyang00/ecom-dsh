import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import {
  computeOutcomeDigest,
  createEvolutionSnapshot,
  logOutcome,
  rollbackEvolution,
  verifyEvolution,
} from './evolve.js'
import {
  getWorkflowRun,
  listWorkflowRuns,
} from './engine.js'
import {
  completeWorkflowStep,
  resumeWorkflowSession,
  startWorkflowRunSession,
  validateWorkflowStepNow,
} from './session.js'
import {
  getWorkflow,
  listWorkflows,
  resolveWorkflowRoots,
  resolveWriteRoot,
} from './store.js'

const SERVER_NAME = 'ecom-workflows'
const SERVER_VERSION = '0.6.0'
const DEFAULT_PROTOCOL_VERSION = '2024-11-05'

const SERVER_INSTRUCTIONS = [
  'All saved workflows are exposed universally through this MCP server from any workspace.',
  '1. Discover workflows with workflows_list and inspect full blueprints/rules with workflows_get (or read workflow://<id>/blueprint).',
  '2. To run an entire workflow uninterrupted, call workflow_run_start({ workflowId, task, vars, cwd, approvalMode }).',
  '3. Execute the returned activeSteps immediately without pausing or asking check-in questions. After each step, call workflow_step_complete({ workflowId, runId, nodeId, summary, outputFiles }).',
  '4. Validator scripts execute mechanically in Node. If status="retry_required", fix the exact errors and call workflow_step_complete again. Stop ONLY when status is "completed", "failed", "waiting_approval", or a real browser login/2FA/CAPTCHA/quota prompt.',
  '5. Recursive self-improvement: check repeat failures via evolve_digest, log observed ad/QA/script outcomes via evolve_log_outcome, snapshot before editing any workflow/skill/script via evolve_snapshot, verify after re-testing via evolve_verify, or undo via evolve_rollback.',
].join(' ')

const TOOLS = [
  {
    name: 'workflows_list',
    description: 'List all saved workflows visible across the workspace, ~/.dsh/ecom-workflows, and bundled repo roots.',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: 'Optional workspace directory to check first.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'workflows_get',
    description: 'Get a workflow graph, compiled stage-by-stage Blueprint Markdown, hard rules, plugins, skills, tools, and validator scripts.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id (e.g. gemini-web-deep-research).' },
        cwd: { type: 'string', description: 'Optional workspace directory to check first.' },
      },
      required: ['workflowId'],
      additionalProperties: false,
    },
  },
  {
    name: 'workflow_run_start',
    description: 'Start a persisted uninterrupted workflow run session and return Stage 1 activeSteps plus the autonomy directive. Runs are tracked live in workflows/<id>/runs/<runId>.json.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id to run.' },
        task: { type: 'string', description: 'Goal, topic, and constraints for this workflow run.' },
        vars: { type: 'object', additionalProperties: true, description: 'Optional template vars (e.g. { date, slug }).' },
        maxValidatorRetries: { type: 'number', description: 'Max auto-repair attempts when a validator fails (default 2).' },
        approvalMode: { type: 'string', enum: ['default', 'report_only'], description: 'Use report_only to skip live writes automatically without pausing.' },
        cwd: { type: 'string', description: 'Output workspace directory where files are written.' },
      },
      required: ['workflowId', 'task'],
      additionalProperties: false,
    },
  },
  {
    name: 'workflow_step_complete',
    description: 'Mark an active step complete (or failed), automatically run any mechanical Node validator scripts, trigger retry_required with exact errors if validation fails, pause at waiting_approval gates, or advance straight to the next stage.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id.' },
        runId: { type: 'string', description: 'Active runId from workflow_run_start.' },
        nodeId: { type: 'string', description: 'Completed node id.' },
        summary: { type: 'string', description: 'Verified summary of what was accomplished and checked.' },
        outputFiles: { type: 'array', items: { type: 'string' }, description: 'Exact file paths written by this step.' },
        status: { type: 'string', enum: ['passed', 'failed'], description: 'Step outcome (default passed).' },
        error: { type: 'string', description: 'Optional failure reason if status is failed.' },
        cwd: { type: 'string', description: 'Optional output workspace directory override.' },
      },
      required: ['workflowId', 'runId', 'nodeId'],
      additionalProperties: false,
    },
  },
  {
    name: 'workflow_run_resume_session',
    description: 'Resume a workflow run session paused at waiting_approval after explicit owner confirmation (approve, skip_writes, or reject).',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id.' },
        runId: { type: 'string', description: 'Paused runId.' },
        decision: { type: 'string', enum: ['approve', 'skip_writes', 'reject'], description: 'Owner decision.' },
        note: { type: 'string', description: 'Optional owner note.' },
        cwd: { type: 'string', description: 'Optional output workspace directory override.' },
      },
      required: ['workflowId', 'runId', 'decision'],
      additionalProperties: false,
    },
  },
  {
    name: 'workflow_run_inspect',
    description: 'List saved pipeline runs for a workflow or inspect one specific runId with node statuses and validator receipts.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id.' },
        runId: { type: 'string', description: 'Optional runId to inspect in detail.' },
        cwd: { type: 'string', description: 'Optional workspace directory hint.' },
      },
      required: ['workflowId'],
      additionalProperties: false,
    },
  },
  {
    name: 'workflow_validate_step',
    description: 'Run a workflow mechanical validator script (validate-*.mjs) immediately and return its JSON receipt.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Workflow slug id.' },
        nodeId: { type: 'string', description: 'Optional validate node id (defaults to first validate node).' },
        vars: { type: 'object', additionalProperties: true, description: 'Optional template vars for validator command.' },
        cwd: { type: 'string', description: 'Output workspace directory where validated files live.' },
      },
      required: ['workflowId'],
      additionalProperties: false,
    },
  },
  {
    name: 'evolve_log_outcome',
    description: 'Log an observed outcome (validator, ad, qa, script, research, or owner) into the recursive self-improvement ledger. Retries sharing a caseId collapse to one case.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['validator', 'ad', 'qa', 'script', 'research', 'owner'], description: 'Evidence category.' },
        verdict: { type: 'string', enum: ['win', 'fail', 'fix'], description: 'Outcome verdict.' },
        workflowId: { type: 'string', description: 'Optional workflow slug id.' },
        skill: { type: 'string', description: 'Optional skill slug or validator node id.' },
        issue: { type: 'string', description: 'Short stable issue slug so repeat failures cluster cleanly.' },
        caseId: { type: 'string', description: 'Unique run/ad/example ID so retries do not double count.' },
        note: { type: 'string', description: 'Short evidence summary (zero secrets).' },
        metrics: { type: 'object', additionalProperties: true, description: 'Optional numeric metrics (roas, cpa, spend, etc.).' },
      },
      required: ['kind', 'verdict', 'note'],
      additionalProperties: false,
    },
  },
  {
    name: 'evolve_digest',
    description: 'Inspect open repeat issues (2+ independent failed cases), recent logged outcomes, and counts for a workflow or skill.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'Optional workflow slug id filter.' },
        skill: { type: 'string', description: 'Optional skill slug filter.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'evolve_snapshot',
    description: 'Create a reversible byte backup of a workflow, skill SKILL.md, or validator script BEFORE editing it. Returns evoId for evolve_verify or evolve_rollback.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Target file path inside workflows/, packages/ecom-*/skills/, or .agents/skills/.' },
        reason: { type: 'string', description: 'Short root-cause reason for the edit.' },
        workflowId: { type: 'string', description: 'Optional workflow slug id.' },
        skill: { type: 'string', description: 'Optional skill slug.' },
        outcomeIds: { type: 'array', items: { type: 'string' }, description: 'Optional open outcome IDs addressed by this edit.' },
        cwd: { type: 'string', description: 'Optional workspace directory hint.' },
      },
      required: ['filePath', 'reason'],
      additionalProperties: false,
    },
  },
  {
    name: 'evolve_verify',
    description: 'Mark a pending evolution snapshot verified after re-testing. Runs node --check automatically for .js/.mjs files and closes only linked outcomeIds.',
    inputSchema: {
      type: 'object',
      properties: {
        evoId: { type: 'string', description: 'Evolution snapshot ID returned by evolve_snapshot.' },
        evidence: { type: 'string', description: 'Exact test run and observed passing result.' },
        cwd: { type: 'string', description: 'Optional workspace directory hint.' },
      },
      required: ['evoId', 'evidence'],
      additionalProperties: false,
    },
  },
  {
    name: 'evolve_rollback',
    description: 'Restore the exact original file bytes from a saved evolution snapshot and mark it rolled_back.',
    inputSchema: {
      type: 'object',
      properties: {
        evoId: { type: 'string', description: 'Evolution snapshot ID to restore.' },
        reason: { type: 'string', description: 'Optional reason for rollback.' },
        cwd: { type: 'string', description: 'Optional workspace directory hint.' },
      },
      required: ['evoId'],
      additionalProperties: false,
    },
  },
]

function writeJsonRpc(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n')
}

function defaultRoot(args) {
  if (args?.cwd) return path.resolve(String(args.cwd))
  return resolveWriteRoot(null)
}

function handleToolCall(name, rawArgs) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {}
  const root = defaultRoot(args)
  if (name === 'workflows_list') {
    const workflows = listWorkflows(args.cwd || null)
    return {
      roots: resolveWorkflowRoots(args.cwd || null),
      count: workflows.length,
      workflows,
    }
  }
  if (name === 'workflows_get') {
    return getWorkflow(args.cwd || null, args.workflowId)
  }
  if (name === 'workflow_run_start') {
    return startWorkflowRunSession({
      root,
      workflowId: args.workflowId,
      task: args.task,
      vars: args.vars || {},
      maxValidatorRetries: args.maxValidatorRetries ?? 2,
      approvalMode: args.approvalMode || 'default',
      cwd: args.cwd || root,
    })
  }
  if (name === 'workflow_step_complete') {
    return completeWorkflowStep({
      root,
      workflowId: args.workflowId,
      runId: args.runId,
      nodeId: args.nodeId,
      summary: args.summary || '',
      outputFiles: Array.isArray(args.outputFiles) ? args.outputFiles : [],
      status: args.status || 'passed',
      error: args.error || '',
      cwd: args.cwd || '',
    })
  }
  if (name === 'workflow_run_resume_session') {
    return resumeWorkflowSession({
      root,
      workflowId: args.workflowId,
      runId: args.runId,
      decision: args.decision,
      note: args.note || '',
      cwd: args.cwd || '',
    })
  }
  if (name === 'workflow_run_inspect') {
    if (args.runId) return getWorkflowRun(root, args.workflowId, args.runId)
    return { workflowId: args.workflowId, runs: listWorkflowRuns(root, args.workflowId) }
  }
  if (name === 'workflow_validate_step') {
    return validateWorkflowStepNow({
      root,
      workflowId: args.workflowId,
      nodeId: args.nodeId || '',
      vars: args.vars || {},
      cwd: args.cwd || root,
    })
  }
  if (name === 'evolve_log_outcome') {
    return logOutcome({
      kind: args.kind,
      verdict: args.verdict,
      workflowId: args.workflowId || '',
      skill: args.skill || '',
      issue: args.issue || '',
      caseId: args.caseId || '',
      note: args.note || '',
      metrics: args.metrics || null,
    })
  }
  if (name === 'evolve_digest') {
    return computeOutcomeDigest({
      workflowId: args.workflowId || '',
      skill: args.skill || '',
    })
  }
  if (name === 'evolve_snapshot') {
    return createEvolutionSnapshot({
      filePath: args.filePath,
      reason: args.reason,
      workflowId: args.workflowId || '',
      skill: args.skill || '',
      outcomeIds: Array.isArray(args.outcomeIds) ? args.outcomeIds : [],
      rootHint: args.cwd || root,
    })
  }
  if (name === 'evolve_verify') {
    return verifyEvolution({
      evoId: args.evoId,
      evidence: args.evidence,
      rootHint: args.cwd || root,
    })
  }
  if (name === 'evolve_rollback') {
    return rollbackEvolution({
      evoId: args.evoId,
      reason: args.reason || '',
      rootHint: args.cwd || root,
    })
  }
  throw new Error(`Unknown MCP tool: ${name}`)
}

function handleResourcesList() {
  const workflows = listWorkflows(null)
  const resources = []
  for (const wf of workflows) {
    resources.push({
      uri: `workflow://${wf.id}/blueprint`,
      name: `${wf.name} (Blueprint)`,
      description: wf.description || `Compiled Markdown blueprint for ${wf.id}.`,
      mimeType: 'text/markdown',
    })
    resources.push({
      uri: `workflow://${wf.id}/spec`,
      name: `${wf.name} (JSON Spec)`,
      description: `Machine-readable workflow.json specification for ${wf.id}.`,
      mimeType: 'application/json',
    })
  }
  return { resources }
}

function handleResourceRead(uriRaw) {
  const uri = String(uriRaw ?? '').trim()
  const match = uri.match(/^workflow:\/\/([a-z0-9-]+)\/(blueprint|spec)$/i)
  if (!match) {
    throw new Error(`Unsupported resource URI: ${uri}`)
  }
  const workflowId = match[1]
  const kind = match[2].toLowerCase()
  const wf = getWorkflow(null, workflowId)
  if (kind === 'blueprint') {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/markdown',
          text: wf.compiled?.markdown || '',
        },
      ],
    }
  }
  const { compiled: _compiled, sourceRoot: _sourceRoot, ...spec } = wf
  return {
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(spec, null, 2),
      },
    ],
  }
}

async function handleRequest(msg) {
  const { id, method, params } = msg
  if (method === 'notifications/initialized' || method === 'initialized') {
    return
  }
  if (method === 'ping') {
    if (id !== undefined) writeJsonRpc({ jsonrpc: '2.0', id, result: {} })
    return
  }
  if (method === 'initialize') {
    if (id !== undefined) {
      writeJsonRpc({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || DEFAULT_PROTOCOL_VERSION,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION,
          },
          instructions: SERVER_INSTRUCTIONS,
        },
      })
    }
    return
  }
  if (method === 'tools/list') {
    if (id !== undefined) writeJsonRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } })
    return
  }
  if (method === 'tools/call') {
    try {
      const value = await handleToolCall(params?.name, params?.arguments)
      if (id !== undefined) {
        writeJsonRpc({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
            isError: false,
          },
        })
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err)
      if (id !== undefined) {
        writeJsonRpc({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text }],
            isError: true,
          },
        })
      }
    }
    return
  }
  if (method === 'resources/list') {
    try {
      if (id !== undefined) writeJsonRpc({ jsonrpc: '2.0', id, result: handleResourcesList() })
    } catch (err) {
      if (id !== undefined) {
        writeJsonRpc({
          jsonrpc: '2.0',
          id,
          error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
        })
      }
    }
    return
  }
  if (method === 'resources/read') {
    try {
      if (id !== undefined) writeJsonRpc({ jsonrpc: '2.0', id, result: handleResourceRead(params?.uri) })
    } catch (err) {
      if (id !== undefined) {
        writeJsonRpc({
          jsonrpc: '2.0',
          id,
          error: { code: -32002, message: err instanceof Error ? err.message : String(err) },
        })
      }
    }
    return
  }
  if (id !== undefined) {
    writeJsonRpc({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    })
  }
}

export function startMcpServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  })
  rl.on('line', (line) => {
    const trimmed = String(line || '').trim()
    if (!trimmed) return
    let msg
    try {
      msg = JSON.parse(trimmed)
    } catch (err) {
      process.stderr.write(`[ecom-workflows mcp] invalid JSON line: ${err instanceof Error ? err.message : String(err)}\n`)
      return
    }
    Promise.resolve(handleRequest(msg)).catch((err) => {
      process.stderr.write(`[ecom-workflows mcp] handler error: ${err instanceof Error ? err.message : String(err)}\n`)
      if (msg && msg.id !== undefined) {
        writeJsonRpc({
          jsonrpc: '2.0',
          id: msg.id,
          error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
        })
      }
    })
  })
  rl.on('close', () => {
    process.exit(0)
  })
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  startMcpServer()
}
