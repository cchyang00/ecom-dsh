import { spawn } from 'node:child_process'
import { ensureBrowser, getAttachedBrowserConfig, getBrowserStatus } from './config.js'

async function main() {
  const cfg = getAttachedBrowserConfig()
  const status = await getBrowserStatus()

  if (!status.running) {
    if (cfg.mode === 'external') {
      process.stderr.write(
        `Attached Main Browser (port ${cfg.port}) is not running. Reopen it with --remote-debugging-port=${cfg.port}, or switch back to the managed persistent browser in Settings -> Browser.\n`,
      )
      process.exit(1)
    }
    const ensured = await ensureBrowser({ waitMs: 10000 })
    if (!ensured.running) {
      process.stderr.write(
        ensured.warning ||
          `Main Browser on port ${cfg.port} did not respond in time. Open Settings -> Browser to attach it.\n`,
      )
      process.exit(1)
    }
  }

  const browserUrl = `http://127.0.0.1:${cfg.port}`
  const mcpArgs = [
    '-y',
    'chrome-devtools-mcp@latest',
    `--browserUrl=${browserUrl}`,
    '--no-usageStatistics',
    '--redactNetworkHeaders',
    '--categoryPerformance=false',
    '--categoryMemory=false',
  ]
  const isWin = process.platform === 'win32'
  const child = isWin
    ? spawn('cmd.exe', ['/d', '/s', '/c', 'npx', ...mcpArgs], {
        stdio: 'inherit',
        windowsHide: true,
      })
    : spawn('npx', mcpArgs, {
        stdio: 'inherit',
        shell: false,
      })

  const forward = (sig) => {
    if (child && !child.killed) {
      try {
        child.kill(sig)
      } catch {
        // ignore
      }
    }
  }

  process.on('SIGINT', () => forward('SIGINT'))
  process.on('SIGTERM', () => forward('SIGTERM'))

  child.on('error', (err) => {
    process.stderr.write(
      `Failed to start Google Chrome DevTools MCP bridge: ${err instanceof Error ? err.message : String(err)}\n`,
    )
    process.exit(1)
  })

  child.on('exit', (code) => {
    process.exit(code ?? 0)
  })
}

await main()
