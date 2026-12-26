import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
export const BUNDLED_PNPM_CJS = path.join(
  os.homedir(),
  '.dsh',
  'dsh-runtimes',
  'dsh-primary-runtime',
  'dependencies',
  'pnpm',
  'bin',
  'pnpm.cjs',
)

export function detectChrome() {
  if (process.env.BROWSER_EXECUTABLE_PATH) {
    return process.env.BROWSER_EXECUTABLE_PATH
  }
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          process.env.LOCALAPPDATA
            ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
            : '',
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate
    }
  }
  return null
}

export function buildEnv(extraEnv = {}) {
  const env = { ...process.env, ...extraEnv }
  const binDir = path.join(ROOT_DIR, 'node_modules', '.bin')
  const pathKey = Object.keys(env).find((k) => k.toLowerCase() === 'path') || 'PATH'
  const currentPath = env[pathKey] || ''
  env[pathKey] = currentPath ? `${binDir}${path.delimiter}${currentPath}` : binDir

  if (!env.BROWSER_EXECUTABLE_PATH) {
    const chrome = detectChrome()
    if (chrome) env.BROWSER_EXECUTABLE_PATH = chrome
  }
  return env
}

function quoteWinArg(arg) {
  const s = String(arg)
  if (!/[\s"&|<>^()]/.test(s)) return s
  return `"${s.replace(/"/g, '""')}"`
}

let cachedPnpm = null

export function getPnpmInvocation() {
  if (cachedPnpm) return cachedPnpm

  const isWin = process.platform === 'win32'
  const probe = spawnSync('pnpm', ['--version'], {
    shell: isWin,
    stdio: 'ignore',
    env: buildEnv(),
  })

  if (!probe.error && probe.status === 0) {
    cachedPnpm = { command: 'pnpm', prefixArgs: [], shell: isWin, source: 'PATH' }
    return cachedPnpm
  }

  if (fs.existsSync(BUNDLED_PNPM_CJS)) {
    cachedPnpm = {
      command: process.execPath,
      prefixArgs: [BUNDLED_PNPM_CJS],
      shell: false,
      source: BUNDLED_PNPM_CJS,
    }
    return cachedPnpm
  }

  return null
}

export function getPnpmVersion() {
  const inv = getPnpmInvocation()
  if (!inv) return null
  const res = spawnSync(inv.command, [...inv.prefixArgs, '--version'], {
    shell: inv.shell,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    env: buildEnv(),
  })
  if (res.error || res.status !== 0) return null
  return res.stdout.trim()
}

export function runPnpm(args, options = {}) {
  const inv = getPnpmInvocation()
  if (!inv) {
    console.error(
      "Error: pnpm is not installed. Install it (e.g. 'npm i -g pnpm') and retry.",
    )
    process.exit(1)
  }
  const fullArgs = [...inv.prefixArgs, ...args]
  const finalArgs = inv.shell ? fullArgs.map(quoteWinArg) : fullArgs
  return spawnSync(inv.command, finalArgs, {
    cwd: options.cwd ?? ROOT_DIR,
    stdio: options.stdio ?? 'inherit',
    encoding: options.encoding,
    shell: inv.shell,
    env: buildEnv(options.env),
  })
}

export function runPnpmOrExit(args, options = {}) {
  const res = runPnpm(args, options)
  if (res.error) {
    console.error(`Failed to run pnpm: ${res.error.message}`)
    process.exit(1)
  }
  if (res.status !== 0) {
    process.exit(res.status ?? 1)
  }
  return res
}

export function runNodeScriptOrExit(scriptPath, args = [], options = {}) {
  const res = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: options.cwd ?? ROOT_DIR,
    stdio: options.stdio ?? 'inherit',
    encoding: options.encoding,
    env: buildEnv(options.env),
  })
  if (res.error) {
    console.error(`Failed to run ${scriptPath}: ${res.error.message}`)
    process.exit(1)
  }
  if (res.status !== 0) {
    process.exit(res.status ?? 1)
  }
  return res
}
