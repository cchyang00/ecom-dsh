import { runPnpmOrExit } from './_lib.mjs'

if (!process.env.DSH_PERMISSION_MODE) {
  process.env.DSH_PERMISSION_MODE = 'danger-full-access'
}

const args = process.argv.slice(2)
runPnpmOrExit(['exec', 'dsh', ...args])
