import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT_DIR, buildEnv, detectChrome } from './_lib.mjs'

function parseArgs(argv) {
  const opts = {
    port: 3080,
    dryRun: false,
    noWait: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--port' && argv[i + 1]) opts.port = Number(argv[++i])
    else if (a === '--dry-run') opts.dryRun = true
    else if (a === '--no-wait') opts.noWait = true
    else if (a === '-h' || a === '--help') {
      console.log(
        [
          'Usage: node ./scripts/app.mjs [options]',
          '',
          'Options:',
          '  --port <num>   Local server port (default: 3080)',
          '  --dry-run      Print resolved browser, profile dir, and URL without launching',
          '  --no-wait      Detach browser window cleanly',
        ].join('\n'),
      )
      process.exit(0)
    }
  }
  if (!Number.isInteger(opts.port) || opts.port <= 0 || opts.port > 65535) {
    console.error(`Invalid --port: ${opts.port}`)
    process.exit(1)
  }
  return opts
}

export function detectAppBrowser() {
  const chrome = detectChrome()
  if (chrome) return chrome

  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
          process.env.LOCALAPPDATA
            ? path.join(process.env.LOCALAPPDATA, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
            : '',
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
        : ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge']

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate
  }
  return null
}

export function getAppProfileDir() {
  if (process.platform === 'win32') {
    return path.join(process.env.LOCALAPPDATA || os.homedir(), 'ecom-dsh', 'app-profile')
  }
  return path.join(os.homedir(), '.ecom-dsh', 'app-profile')
}

function isPortListening(port, host = '127.0.0.1', timeoutMs = 800) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port })
    let settled = false
    const done = (val) => {
      if (settled) return
      settled = true
      try {
        socket.destroy()
      } catch {
        // ignore
      }
      resolve(val)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false))
    socket.once('error', () => done(false))
  })
}

function killProcessTree(child) {
  if (!child || child.exitCode !== null || child.killed) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    try {
      child.kill('SIGTERM')
    } catch {
      // ignore
    }
  }
}

async function startDshServer(port) {
  const dsh = spawn(
    process.execPath,
    [path.join(ROOT_DIR, 'scripts', 'dsh.mjs'), 'web', '--port', String(port), '--no-open'],
    {
      cwd: ROOT_DIR,
      env: buildEnv(),
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )

  const url = await new Promise((resolve, reject) => {
    let stdoutBuf = ''
    let stderrBuf = ''
    const timer = setTimeout(() => {
      reject(
        new Error(
          `Timed out waiting for DeepSeek Harness server on port ${port}.\n${stderrBuf || stdoutBuf}`,
        ),
      )
    }, 30000)

    const scan = (chunk, isErr) => {
      const text = chunk.toString('utf8')
      if (isErr) {
        stderrBuf += text
        process.stderr.write(text)
      } else {
        stdoutBuf += text
      }
      const match = (isErr ? stderrBuf : stdoutBuf).match(
        new RegExp(`https?://127\\.0\\.0\\.1:${port}[^\\s"'<>]*`),
      )
      if (match) {
        clearTimeout(timer)
        resolve(match[0])
      }
    }

    dsh.stdout.on('data', (c) => scan(c, false))
    dsh.stderr.on('data', (c) => scan(c, true))
    dsh.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
    dsh.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`DeepSeek Harness exited early with code ${code}.\n${stderrBuf || stdoutBuf}`))
    })
  }).catch((err) => {
    killProcessTree(dsh)
    throw err
  })

  return { dsh, url }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const browser = detectAppBrowser()
  const appProfileDir = getAppProfileDir()
  const baseUrl = `http://127.0.0.1:${opts.port}`

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          browser: browser || 'not found',
          appProfileDir,
          port: opts.port,
          url: baseUrl,
        },
        null,
        2,
      ),
    )
    return
  }

  if (!browser) {
    console.error('Could not find Chrome or Microsoft Edge to launch the standalone app window.')
    process.exit(1)
  }

  fs.mkdirSync(appProfileDir, { recursive: true })

  let spawnedServer = null
  let targetUrl = `${baseUrl}/`
  const listening = await isPortListening(opts.port)

  if (!listening) {
    console.log(`Starting Ecom Harness server on ${baseUrl}...`)
    const started = await startDshServer(opts.port)
    spawnedServer = started.dsh
    targetUrl = started.url
  } else {
    console.log(`Reusing running Ecom Harness server on ${baseUrl}...`)
  }

  const launchArgs = [
    `--app=${targetUrl}`,
    `--user-data-dir=${appProfileDir}`,
    '--window-size=1360,860',
    '--no-first-run',
    '--no-default-browser-check',
  ]

  const startedAt = Date.now()
  const win = spawn(browser, launchArgs, {
    cwd: ROOT_DIR,
    detached: opts.noWait,
    stdio: 'ignore',
  })

  if (opts.noWait) {
    win.unref()
  }

  console.log(`Opened Ecom Harness desktop window (${path.basename(browser)}) -> ${baseUrl}`)

  if (!spawnedServer) {
    return
  }

  let cleaning = false
  const shutdown = () => {
    if (cleaning) return
    cleaning = true
    killProcessTree(spawnedServer)
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  win.on('exit', () => {
    const livedMs = Date.now() - startedAt
    if (livedMs > 4000 && !opts.noWait) {
      shutdown()
    }
  })

  spawnedServer.on('exit', (code) => {
    if (!cleaning) {
      process.exit(code ?? 0)
    }
  })
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isEntrypoint) {
  await main()
}
