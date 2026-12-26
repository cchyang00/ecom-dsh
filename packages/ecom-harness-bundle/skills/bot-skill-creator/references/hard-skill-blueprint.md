# Hard-Enforced Skill & Bot Blueprint

Use these exact templates when creating or upgrading a specialist bot under `bots/<slug>/`.

## 1. Directory Layout

```text
bots/<slug>/
  bot.json
  skills/<skill-slug>/
    SKILL.md
    rules.json
    references/<guide>.md
    validators/validate.mjs
```

## 2. `rules.json` Template

```json
{
  "version": 1,
  "requireReadReferences": ["references/guide.md"],
  "requiredSteps": ["gather-inputs", "verify-outputs"],
  "bannedPatterns": [
    { "pattern": "\\[TODO\\]|\\bTBD\\b|PLACEHOLDER", "reason": "Remove placeholders before finalizing." }
  ],
  "validators": ["validators/validate.mjs"],
  "requireValidatorPassBeforeDone": true,
  "noHallucination": {
    "verifyReferencedFilesExist": true,
    "forbidUnverifiedClaims": true
  }
}
```

## 3. Minimal Validator Script Template (`validators/validate.mjs`)

Validator scripts accept `--root <workspace> --bot <slug>` (optional `--target <path>`) and print structured JSON to stdout:

```js
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const getArg = (flag) => {
  const i = args.indexOf(flag)
  return i >= 0 ? args[i + 1] : ''
}
const root = getArg('--root') || process.cwd()
const botId = getArg('--bot')
const checks = []

const manifestPath = path.join(root, 'bots', botId, 'bot.json')
checks.push({
  name: 'manifest-exists',
  ok: fs.existsSync(manifestPath),
  detail: fs.existsSync(manifestPath) ? 'bot.json present' : 'Missing bot.json',
})

const ok = checks.every((c) => c.ok)
console.log(JSON.stringify({ ok, checks }))
process.exit(ok ? 0 : 1)
```

## 4. Zero-Hallucination Checklist

Before claiming work is done:
- Every file path you mention exists on disk right now.
- Every skill declared in `bot.json` resolves cleanly (`found: true`).
- Every `requireReadReferences` and `validators` entry exists on disk.
- Every attached workflow slug exists under `workflows/<slug>/workflow.json`.
- Zero API keys, tokens, passwords, or private data exist inside tracked bot files.
- `bot_validate` returned `ok: true` with exact check counts.
