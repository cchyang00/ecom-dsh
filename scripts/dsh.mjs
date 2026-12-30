import { runPnpmOrExit } from './_lib.mjs'

const args = process.argv.slice(2)
runPnpmOrExit(['exec', 'dsh', ...args])
