import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
function getArg(flag) {
  const idx = args.indexOf(flag)
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : ''
}

const root = path.resolve(getArg('--root') || process.cwd())
const botId = getArg('--bot')
const checks = []

if (!botId) {
  console.log(
    JSON.stringify({
      ok: false,
      checks: [{ name: 'bot-id', ok: false, detail: 'Missing --bot <slug> argument' }],
    }),
  )
  process.exit(1)
}

const botDir = path.join(root, 'bots', botId)
const manifestPath = path.join(botDir, 'bot.json')

if (!fs.existsSync(manifestPath)) {
  checks.push({ name: 'manifest-exists', ok: false, detail: `Missing ${manifestPath}` })
  console.log(JSON.stringify({ ok: false, checks }))
  process.exit(1)
}

let manifest = null
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  checks.push({ name: 'manifest-json', ok: true, detail: 'bot.json parsed cleanly' })
} catch (err) {
  checks.push({
    name: 'manifest-json',
    ok: false,
    detail: `Invalid bot.json: ${err instanceof Error ? err.message : String(err)}`,
  })
  console.log(JSON.stringify({ ok: false, checks }))
  process.exit(1)
}

for (const field of ['id', 'name', 'tagline']) {
  const present = typeof manifest[field] === 'string' && manifest[field].trim().length > 0
  checks.push({
    name: `manifest-field:${field}`,
    ok: present,
    detail: present ? `${field} is set` : `Missing required field "${field}" in bot.json`,
  })
}

const hasPermMode =
  manifest.permissions &&
  ['read-only', 'workspace-write', 'full-with-confirm'].includes(String(manifest.permissions.mode || ''))
checks.push({
  name: 'permissions-mode',
  ok: Boolean(hasPermMode),
  detail: hasPermMode
    ? `Valid mode: ${manifest.permissions.mode}`
    : 'permissions.mode must be read-only, workspace-write, or full-with-confirm',
})

// Syntax-check any bot-owned validator scripts.
const botSkillsDir = path.join(botDir, 'skills')
let checkedScripts = 0
if (fs.existsSync(botSkillsDir)) {
  for (const skName of fs.readdirSync(botSkillsDir)) {
    const valDir = path.join(botSkillsDir, skName, 'validators')
    if (!fs.existsSync(valDir) || !fs.statSync(valDir).isDirectory()) continue
    for (const fn of fs.readdirSync(valDir)) {
      if (!/\.(mjs|js)$/i.test(fn)) continue
      const full = path.join(valDir, fn)
      checkedScripts += 1
      try {
        execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' })
        checks.push({
          name: `syntax:${skName}/${fn}`,
          ok: true,
          detail: 'Validator script syntax OK',
        })
      } catch (err) {
        checks.push({
          name: `syntax:${skName}/${fn}`,
          ok: false,
          detail: String(err?.stderr || err?.message || 'Syntax error').trim().slice(0, 200),
        })
      }
    }
  }
}

checks.push({
  name: 'bot-owned-validators',
  ok: true,
  detail: `Syntax-checked ${checkedScripts} bot-owned validator script(s)`,
})

const ok = checks.every((c) => c.ok)
console.log(JSON.stringify({ ok, checks }))
process.exit(ok ? 0 : 1)
