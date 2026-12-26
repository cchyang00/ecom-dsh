import fs from 'node:fs'
import path from 'node:path'
import { ROOT_DIR, runPnpmOrExit } from './_lib.mjs'

const args = process.argv.slice(2)
const mcpsPatch = path.join(ROOT_DIR, 'config', 'mcps.patch.yml')

const extraArgs = []
if (fs.existsSync(mcpsPatch)) {
  const content = fs.readFileSync(mcpsPatch, 'utf8')
  const hasListEntry = content.split(/\r?\n/).some((line) => /^\s*-\s/.test(line))
  if (hasListEntry && args[0] !== 'plugin') {
    extraArgs.push('--patch', mcpsPatch)
  }
}

let finalArgs
if (extraArgs.length > 0 && args.length > 0) {
  if (args[0] === '--profile' && args.length >= 2) {
    finalArgs = [args[0], args[1], ...extraArgs, ...args.slice(2)]
  } else {
    finalArgs = [args[0], ...extraArgs, ...args.slice(1)]
  }
} else {
  finalArgs = args
}

runPnpmOrExit(['exec', 'dsh', ...finalArgs])
