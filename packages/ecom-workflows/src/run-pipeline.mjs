import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  executeWorkflowPipeline,
  interpolateTemplate,
  listWorkflowRuns,
  resumeWorkflowRun,
} from './engine.js'
import { getWorkflow } from './store.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DEFAULT_ROOT = path.resolve(__dirname, '..', '..', '..')

function parseArgs(argv) {
  const opts = {
    workflowId: '',
    root: DEFAULT_ROOT,
    task: '',
    vars: {},
    dryRun: false,
    listRuns: false,
    resumeRunId: '',
    decision: 'approve',
    note: '',
    maxRetries: 2,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i])
    else if (a === '--task' && argv[i + 1]) opts.task = String(argv[++i])
    else if (a === '--resume' && argv[i + 1]) opts.resumeRunId = String(argv[++i])
    else if (a === '--decision' && argv[i + 1]) opts.decision = String(argv[++i])
    else if (a === '--note' && argv[i + 1]) opts.note = String(argv[++i])
    else if (a === '--max-retries' && argv[i + 1]) opts.maxRetries = Number(argv[++i])
    else if (a === '--var' && argv[i + 1]) {
      const pair = String(argv[++i])
      const eq = pair.indexOf('=')
      if (eq > 0) opts.vars[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim()
    } else if (a === '--dry-run') opts.dryRun = true
    else if (a === '--list-runs') opts.listRuns = true
    else if (!opts.workflowId && !a.startsWith('--')) opts.workflowId = a
  }
  return opts
}

async function createCliStepExecutor(root) {
  let runAntigravityPrompt = null
  let runCodexPrompt = null
  let runCodexReview = null
  try {
    const agyMod = await import(pathToFileURL(path.join(root, 'packages', 'ecom-plugin-antigravity', 'src', 'index.js')).href)
    if (typeof agyMod.runAntigravityPrompt === 'function') runAntigravityPrompt = agyMod.runAntigravityPrompt
  } catch {
    // Antigravity connector optional
  }
  try {
    const codexMod = await import(pathToFileURL(path.join(root, 'packages', 'ecom-plugin-codex', 'src', 'index.js')).href)
    if (typeof codexMod.runCodexPrompt === 'function') runCodexPrompt = codexMod.runCodexPrompt
    if (typeof codexMod.runCodexReview === 'function') runCodexReview = codexMod.runCodexReview
  } catch {
    // Codex connector optional
  }

  return async ({ node, prompt }) => {
    const cfg = node.config || {}
    if (node.type === 'codex' && runCodexPrompt) {
      if (cfg.codexTaskType === 'review' && runCodexReview) {
        const res = await runCodexReview({ uncommitted: true, model: cfg.codexModel, cwd: root })
        return { ok: Boolean(res?.ok !== false), summary: String(res?.response || res?.output || res?.summary || 'Codex review complete.') }
      }
      const res = await runCodexPrompt({
        prompt,
        sandbox: cfg.codexSandbox || 'danger-full-access',
        model: cfg.codexModel,
        cwd: root,
      })
      return { ok: Boolean(res?.ok !== false), summary: String(res?.response || res?.output || res?.summary || 'Codex step complete.') }
    }
    if (runAntigravityPrompt) {
      const res = await runAntigravityPrompt({
        prompt,
        model: cfg.agyModel || 'gemini-4-neon-high',
        mode: cfg.agyMode || 'auto',
        cwd: root,
      })
      return { ok: Boolean(res?.ok !== false), summary: String(res?.response || res?.output || res?.text || 'Antigravity step complete.') }
    }
    return {
      ok: false,
      summary: '',
      error: `No CLI executor available for node "${node.id}" (type: ${node.type}). Run inside DeepSeek Harness via workflow_execute or install agy CLI.`,
    }
  }
}

function printDryRun(wf, vars) {
  const mergedVars = { date: new Date().toISOString().slice(0, 10), slug: 'dry-run', ...vars }
  const nodeById = new Map(wf.nodes.map((n) => [n.id, n]))
  console.log(`DRY RUN: ${wf.name} (${wf.id})`)
  console.log(`Stages: ${wf.compiled.stageCount} | Steps: ${wf.nodes.length} | Valid: ${wf.compiled.ok}`)
  for (const st of wf.compiled.stages) {
    console.log(`\nStage ${st.stage}${st.parallel ? ` (PARALLEL Promise.all x${st.nodeIds.length})` : ''}:`)
    for (const id of st.nodeIds) {
      const n = nodeById.get(id)
      const val = n.config?.validatorScript ? ` -> SCRIPT: ${interpolateTemplate(n.config.validatorScript, mergedVars)}` : ''
      const app = n.type === 'approval' || n.config?.requireApproval ? ' -> HARD APPROVAL PAUSE' : ''
      console.log(`  - [${n.type}] ${n.title} (${n.id})${val}${app}`)
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts.workflowId) {
    console.error('Usage: node packages/ecom-workflows/src/run-pipeline.mjs <workflowId> [--task "..."] [--var key=val] [--dry-run] [--list-runs] [--resume <runId> --decision approve|skip_writes|reject]')
    process.exit(1)
  }

  if (opts.listRuns) {
    const runs = listWorkflowRuns(opts.root, opts.workflowId)
    console.log(JSON.stringify({ workflowId: opts.workflowId, runs }, null, 2))
    return
  }

  const wf = getWorkflow(opts.root, opts.workflowId)
  if (opts.dryRun) {
    printDryRun(wf, opts.vars)
    return
  }

  const stepExecutor = await createCliStepExecutor(opts.root)
  const run = opts.resumeRunId
    ? await resumeWorkflowRun({
        root: opts.root,
        workflowId: opts.workflowId,
        runId: opts.resumeRunId,
        decision: opts.decision,
        note: opts.note,
        stepExecutor,
      })
    : await executeWorkflowPipeline({
        root: opts.root,
        workflowId: opts.workflowId,
        task: opts.task || `Run ${wf.name}`,
        vars: opts.vars,
        maxValidatorRetries: opts.maxRetries,
        stepExecutor,
      })

  console.log(
    JSON.stringify(
      {
        runId: run.runId,
        workflowId: run.workflowId,
        status: run.status,
        pausedAtNodeId: run.pausedAtNodeId,
        pendingApproval: run.pendingApproval,
        nodes: Object.fromEntries(
          Object.entries(run.nodes).map(([id, ns]) => [
            id,
            { status: ns.status, attempts: ns.attempts, durationMs: ns.durationMs, error: ns.error || undefined },
          ]),
        ),
      },
      null,
      2,
    ),
  )

  if (run.status === 'waiting_approval') {
    console.log(`\nPaused for approval. Resume with:`)
    console.log(`  node packages/ecom-workflows/src/run-pipeline.mjs ${run.workflowId} --resume ${run.runId} --decision approve`)
    process.exit(2)
  }
  process.exit(run.status === 'completed' || run.status === 'rejected' ? 0 : 1)
}

await main()
