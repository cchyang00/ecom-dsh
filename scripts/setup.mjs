import fs from 'node:fs'
import path from 'node:path'
import {
  DSH_HOME,
  ROOT_DIR,
  getPnpmInvocation,
  getPnpmVersion,
  runNodeScriptOrExit,
  runPnpmOrExit,
} from './_lib.mjs'
import { discoverWorkspaceBundles } from './update.mjs'

const PROFILE = 'web'
const PROFILE_PKG = path.join(DSH_HOME, 'profiles', PROFILE, 'package.json')

console.log('=== 1. Check Node.js and pnpm ===')
const pnpmInv = getPnpmInvocation()
if (!pnpmInv) {
  console.error(
    "Error: pnpm is not installed. Install it (e.g. 'npm i -g pnpm') and retry.",
  )
  process.exit(1)
}
const nodeVer = process.version
const nodeMajor = Number(nodeVer.replace(/^v(\d+).*/, '$1'))
const pnpmVer = getPnpmVersion()
console.log(`  Node: ${nodeVer}`)
console.log(`  pnpm: ${pnpmVer} (${pnpmInv.source})`)
if (nodeMajor < 24) {
  console.log(
    `  Note: @deepseek-ai/dsh@0.3.0-rc.5 prefers Node >=24.22.3 (Node 24 LTS). Continuing on ${nodeVer}.`,
  )
}

console.log('\n=== 2. Install workspace dependencies ===')
runPnpmOrExit(['install'])

console.log(`\n=== 3. Initialize DSH '${PROFILE}' profile ===`)
runPnpmOrExit(['exec', 'dsh', '--profile', PROFILE, '--dump-config'], {
  stdio: ['ignore', 'ignore', 'inherit'],
})

if (!fs.existsSync(PROFILE_PKG)) {
  console.error(`Error: expected profile manifest at ${PROFILE_PKG}`)
  process.exit(1)
}

console.log('\n=== 4. Enable official Connectors UI bundle ===')
const pkg = JSON.parse(fs.readFileSync(PROFILE_PKG, 'utf8'))
pkg.dsh ??= {}
pkg.dsh.profile ??= {}
pkg.dsh.profile.bundles ??= []

for (const bundle of ['@deepseek-ai/dsh-client-ui-connectors']) {
  if (!pkg.dsh.profile.bundles.includes(bundle)) {
    pkg.dsh.profile.bundles.push(bundle)
    console.log(`  Added bundle: ${bundle}`)
  } else {
    console.log(`  Already enabled: ${bundle}`)
  }
}

fs.writeFileSync(PROFILE_PKG, JSON.stringify(pkg, null, 2) + '\n')

console.log('\n=== 5. Link custom harness and official plugin bundles ===')
const workspaceBundles = discoverWorkspaceBundles(ROOT_DIR)
runPnpmOrExit([
  'exec',
  'dsh',
  'plugin',
  '--profile',
  PROFILE,
  'add',
  ...workspaceBundles,
])

console.log('\n=== 6. Initialize .env ===')
runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'env.mjs'), ['init'])

console.log('\n=== 7. Verify setup ===')
runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'verify.mjs'))

console.log('\nSetup complete! Next steps:')
console.log('  1. Edit .env and add your keys (ALIBABA_CODING_API_KEY, GLM_CODING_API_KEY, COMPOSIO_API_KEY)')
console.log('  2. Run: pnpm run env:check')
console.log('  3. Start the Web UI with: pnpm run web')
console.log('  4. (Optional) Install community plugins: pnpm run plugins install market')
