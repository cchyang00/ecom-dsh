import { spawn } from 'node:child_process'
import { resolveBrowserInstance } from './config.js'

function parseInstanceArg(argv = process.argv.slice(2)) {
  for (let i = 0; i < argv.length; i += 1) {
    const token = String(argv[i] || '')
    if (token === '--instance' && argv[i + 1]) {
      return String(argv[i + 1]).trim()
    }
    if (token.startsWith('--instance=')) {
      return token.slice('--instance='.length).trim()
    }
  }
  return 'main'
}

async function main() {
  const instanceId = parseInstanceArg()
  const inst = resolveBrowserInstance({ instance: instanceId })

  // Lazy CDP connection: chrome-devtools-mcp initializes cleanly even when the target
  // Chrome instance is closed, preventing extra Chrome windows from popping open on DSH boot.
  const browserUrl = `http://127.0.0.1:${inst.port}`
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
      `Failed to start Google Chrome DevTools MCP bridge for "${inst.id}" (${browserUrl}): ${err instanceof Error ? err.message : String(err)}\n`,
    )
    process.exit(1)
  })

  child.on('exit', (code) => {
    process.exit(code ?? 0)
  })
}

await main()
