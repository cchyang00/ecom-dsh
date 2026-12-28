import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
function getArg(flag) {
  const idx = args.indexOf(flag)
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : ''
}

const root = path.resolve(getArg('--root') || process.cwd())
const workflowsDir = path.join(root, 'workflows')
const checks = []

const SECRET_RE = /(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|xoxb-[0-9A-Za-z-]{10,})/
const BANNED_RE = /\u2014|\u2013|\b(TODO|FIXME|TBD|PLACEHOLDER)\b/

async function loadCompiler() {
  try {
    return await import('ecom-dsh-workflows/compiler')
  } catch {
    const here = path.dirname(fileURLToPath(import.meta.url))
    const fallback = path.resolve(here, '..', '..', '..', '..', 'ecom-workflows', 'src', 'compiler.js')
    return import(new URL(`file:///${fallback.replaceAll('\\', '/')}`).href)
  }
}

if (!fs.existsSync(workflowsDir) || !fs.statSync(workflowsDir).isDirectory()) {
  checks.push({
    name: 'workflows-dir',
    ok: true,
    detail: 'No workflows directory present yet (0 workflows to check)',
  })
  console.log(JSON.stringify({ ok: true, checks }))
  process.exit(0)
}

const { compileWorkflowBlueprint } = await loadCompiler()
const entries = fs
  .readdirSync(workflowsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
  .sort((a, b) => a.name.localeCompare(b.name))

let checkedCount = 0
for (const entry of entries) {
  const wfFile = path.join(workflowsDir, entry.name, 'workflow.json')
  if (!fs.existsSync(wfFile)) continue
  checkedCount += 1
  const rawText = fs.readFileSync(wfFile, 'utf8')

  if (SECRET_RE.test(rawText)) {
    checks.push({
      name: `workflow-secret:${entry.name}`,
      ok: false,
      detail: 'Detected secret-like token inside workflow.json',
    })
  } else {
    checks.push({
      name: `workflow-secret:${entry.name}`,
      ok: true,
      detail: 'No secret tokens detected',
    })
  }

  const bannedMatch = rawText.match(BANNED_RE)
  if (bannedMatch) {
    checks.push({
      name: `workflow-hygiene:${entry.name}`,
      ok: false,
      detail: `Found banned pattern in workflow.json: ${JSON.stringify(bannedMatch[0])}`,
    })
  } else {
    checks.push({
      name: `workflow-hygiene:${entry.name}`,
      ok: true,
      detail: 'Clean text (no placeholders or em/en dashes)',
    })
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch (err) {
    checks.push({
      name: `workflow-compile:${entry.name}`,
      ok: false,
      detail: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    })
    continue
  }

  const compiled = compileWorkflowBlueprint(parsed)
  checks.push({
    name: `workflow-compile:${entry.name}`,
    ok: Boolean(compiled.ok),
    detail: compiled.ok
      ? `Compiled ${compiled.nodeCount} node(s) across ${compiled.stageCount} stage(s) with zero cycles`
      : (compiled.errors || []).join('; ') || 'Workflow compile error',
  })
}

if (checkedCount === 0) {
  checks.push({
    name: 'workflows-count',
    ok: true,
    detail: 'No workflow.json files found yet',
  })
}

const ok = checks.every((c) => c.ok)
console.log(JSON.stringify({ ok, checks }))
process.exit(ok ? 0 : 1)
