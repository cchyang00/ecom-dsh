import fs from 'node:fs'
import path from 'node:path'
import { DSH_HOME, ROOT_DIR, getPnpmInvocation, getPnpmVersion, runNodeScriptOrExit, runPnpmOrExit } from './_lib.mjs'

const PROFILE = 'web'
const PROFILE_DIR = path.join(DSH_HOME, 'profiles', PROFILE)
const PROFILE_PKG = path.join(PROFILE_DIR, 'package.json')

const CORE_BUNDLES = [
  'packages/ecom-plugin-composio',
  'packages/ecom-plugin-browser',
  'packages/ecom-workflows',
  'packages/ecom-plugin-antigravity',
  'packages/ecom-plugin-codex',
  'packages/ecom-plugin-themes',
  'packages/ecom-plugin-compaction',
]

const RECOMMENDED_NPM_BUNDLES = [
  'dsh-plugin@2.6.0',
  'dsh-plugin-upgrader@1.13.1',
  // Node 22 Auto Pack (13 live-verified plugins on DSH 0.4.0-rc.2)
  'dsh-mnemon@1.0.11',
  'dsh-deja@0.26.3',
  '@liustack/modlens@3.28.1',
  '@liustack/modsearch@5.10.19',
  'dsh-video-lens@0.3.2',
  'dsh-rewind-plugin@0.30.2',
  'dsh-client-auto-continue@0.24.3',
  '@changfenhuang/dsh-genui@0.23.0',
  'dsh-context@0.101.3',
  'dsh-cost-meter@1.9.143',
  'dsh-pocket@2.16.4',
  'dsh-config-manager@0.20.0',
  '@nanmicoder/dsh-agent-teams@0.1.34',
]

const LEGACY_BUNDLES = [
  'ecom-dsh-bundle',
  'ecom-dsh-bots',
  'ecom-bots',
  'ecom-dsh-harness',
  'ecom-harness-bundle',
  'ecom-dsh-ops',
  'ecom-plugin-ops',
  'ecom-dsh-creative',
  'ecom-plugin-creative',
  'ecom-dsh-memory',
  'ecom-plugin-memory',
  'ecom-dsh-computer-use',
  'ecom-plugin-computer-use',
]

console.log('=== 1. Check Node.js and pnpm ===')
const pnpmInv = getPnpmInvocation()
if (!pnpmInv) {
  console.error("Error: pnpm is not installed. Install it (e.g. 'npm i -g pnpm') and retry.")
  process.exit(1)
}
console.log(`  Node: ${process.version}`)
console.log(`  pnpm: ${getPnpmVersion()} (${pnpmInv.source})`)

console.log('\n=== 2. Install workspace dependencies ===')
runPnpmOrExit(['install'])

console.log(`\n=== 3. Initialize DSH '${PROFILE}' profile (never touches 'desktop') ===`)
runPnpmOrExit(['exec', 'dsh', '--profile', PROFILE, '--dump-config'], {
  stdio: ['ignore', 'ignore', 'inherit'],
})

if (!fs.existsSync(PROFILE_PKG)) {
  console.error(`Error: expected profile manifest at ${PROFILE_PKG}`)
  process.exit(1)
}

console.log('\n=== 4. Prune legacy custom harness bundles from web profile ===')
const pkg = JSON.parse(fs.readFileSync(PROFILE_PKG, 'utf8'))
const toRemove = []
for (const legacy of LEGACY_BUNDLES) {
  if (pkg.dependencies && Object.prototype.hasOwnProperty.call(pkg.dependencies, legacy)) {
    toRemove.push(legacy)
  }
}
if (Array.isArray(pkg.dsh?.profile?.bundles)) {
  const beforeLen = pkg.dsh.profile.bundles.length
  pkg.dsh.profile.bundles = pkg.dsh.profile.bundles.filter((b) => !LEGACY_BUNDLES.includes(b))
  if (pkg.dsh.profile.bundles.length !== beforeLen) {
    console.log(`  Removed ${beforeLen - pkg.dsh.profile.bundles.length} legacy bundle entry(s) from package.json`)
  }
}
pkg.dsh ??= {}
pkg.dsh.profile ??= {}
pkg.dsh.profile.bundles ??= []
for (const builtin of ['@deepseek-ai/dsh-client-ui-connectors']) {
  if (!pkg.dsh.profile.bundles.includes(builtin)) {
    pkg.dsh.profile.bundles.push(builtin)
    console.log(`  Enabled built-in bundle: ${builtin}`)
  }
}
fs.writeFileSync(PROFILE_PKG, JSON.stringify(pkg, null, 2) + '\n', 'utf8')

if (toRemove.length > 0) {
  console.log(`  Removing legacy deps: ${toRemove.join(', ')}`)
  runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', PROFILE, 'remove', ...toRemove])
} else {
  console.log('  No legacy harness deps found.')
}

console.log('\n=== 5. Link the 7 standalone plugins ===')
const bundlePaths = CORE_BUNDLES.map((rel) => path.join(ROOT_DIR, rel))
runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', PROFILE, 'add', ...bundlePaths])

console.log('\n=== 6. Install in-app Plugin Library & Upgrader ===')
runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', PROFILE, 'add', ...RECOMMENDED_NPM_BUNDLES])

console.log('\n=== 7. Run verification suite ===')
runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'verify.mjs'))

console.log('\nSetup complete! Start stock DSH Web UI with: pnpm run web')
