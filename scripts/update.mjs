import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { ROOT_DIR, runNodeScriptOrExit, runPnpmOrExit } from './_lib.mjs'

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    skipPull: false,
    force: false,
    pause: false,
  }
  for (const a of argv) {
    if (a === '--dry-run') opts.dryRun = true
    else if (a === '--skip-pull') opts.skipPull = true
    else if (a === '--force') opts.force = true
    else if (a === '--pause') opts.pause = true
    else if (a === '-h' || a === '--help') {
      console.log(
        [
          'Usage: node ./scripts/update.mjs [options]',
          '',
          'Options:',
          '  --dry-run     Show planned update steps and detected bundles without changing anything',
          '  --skip-pull   Skip git pull and only reinstall, relink bundles, and verify',
          '  --force       Continue even if tracked files have local uncommitted edits',
          '  --pause       Wait for Enter before closing (used by Windows Start Menu shortcut)',
        ].join('\n'),
      )
      process.exit(0)
    }
  }
  return opts
}

export function discoverWorkspaceBundles(rootDir = ROOT_DIR) {
  const packagesDir = path.join(rootDir, 'packages')
  if (!fs.existsSync(packagesDir)) return []
  const bundles = []
  for (const entry of fs.readdirSync(packagesDir).sort()) {
    const pkgPath = path.join(packagesDir, entry, 'package.json')
    if (!fs.existsSync(pkgPath)) continue
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
      if (pkg?.dsh?.bundle) {
        bundles.push(`./packages/${entry}`)
      }
    } catch {
      // skip invalid manifest
    }
  }
  return bundles
}

function getGitInfo() {
  const branchRes = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const statusRes = spawnSync('git', ['status', '--porcelain'], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const trackedChanges = (statusRes.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0 && !line.startsWith('??'))
  return {
    branch: branchRes.status === 0 ? branchRes.stdout.trim() : 'unknown',
    trackedChanges,
  }
}

async function maybePause(shouldPause) {
  if (!shouldPause || !process.stdin.isTTY) return
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  try {
    await rl.question('\nPress Enter to close...')
  } finally {
    rl.close()
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const bundles = discoverWorkspaceBundles(ROOT_DIR)
  const { branch, trackedChanges } = getGitInfo()
  const steps = []
  if (!opts.skipPull) steps.push('git pull --ff-only')
  steps.push('pnpm install')
  if (bundles.length > 0) steps.push(`dsh plugin --profile web add ${bundles.join(' ')}`)
  steps.push('node ./scripts/env.mjs init')
  steps.push('node ./scripts/verify.mjs')

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          repoRoot: ROOT_DIR,
          branch,
          trackedChanges,
          bundles,
          steps,
        },
        null,
        2,
      ),
    )
    return
  }

  try {
    if (!opts.skipPull && !opts.force && trackedChanges.length > 0) {
      console.error('Update paused: you have uncommitted edits in tracked files:')
      for (const line of trackedChanges) {
        console.error(`  ${line}`)
      }
      console.error('\nCommit or stash those changes first, or run:')
      console.error('  pnpm run update -- --skip-pull   (keeps local edits, skips git pull)')
      console.error('  pnpm run update -- --force       (attempts pull anyway)')
      process.exitCode = 1
      await maybePause(opts.pause)
      return
    }

    let stepNum = 1
    if (!opts.skipPull) {
      console.log(`=== ${stepNum++}. Pulling latest updates (${branch}) ===`)
      const pull = spawnSync('git', ['pull', '--ff-only'], {
        cwd: ROOT_DIR,
        stdio: 'inherit',
      })
      if (pull.status !== 0) {
        console.error('\nCould not fast-forward pull from GitHub. Resolve conflicts or run with --skip-pull.')
        process.exitCode = pull.status ?? 1
        await maybePause(opts.pause)
        return
      }
    }

    console.log(`\n=== ${stepNum++}. Installing updated dependencies ===`)
    runPnpmOrExit(['install'])

    if (bundles.length > 0) {
      console.log(`\n=== ${stepNum++}. Re-linking workspace bundles ===`)
      runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', 'web', 'add', ...bundles])
    }

    console.log(`\n=== ${stepNum++}. Checking .env (existing file preserved) ===`)
    runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'env.mjs'), ['init'])

    console.log(`\n=== ${stepNum++}. Running verification checks ===`)
    runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'verify.mjs'))

    console.log('\n==============================================================')
    console.log('  Ecom Harness is up to date!')
    console.log('  Restart the desktop app if it is currently open.')
    console.log('==============================================================')
  } finally {
    await maybePause(opts.pause)
  }
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isEntrypoint) {
  await main()
}
