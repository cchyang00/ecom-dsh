import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT_DIR, buildEnv } from './_lib.mjs'

function loadDotEnvValue(key) {
  if (process.env[key]) return process.env[key].trim()
  const envFile = path.join(ROOT_DIR, '.env')
  if (!fs.existsSync(envFile)) return ''
  for (const raw of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    if (line.slice(0, eq).trim() !== key) continue
    return line
      .slice(eq + 1)
      .trim()
      .replace(/^(['"])(.*)\1$/, '$2')
  }
  return ''
}

function parseArgs(argv) {
  const opts = {
    mode: 'auto',
    port: 3080,
    hostname: loadDotEnvValue('REMOTE_PUBLIC_HOSTNAME'),
    tunnelToken: loadDotEnvValue('CLOUDFLARE_TUNNEL_TOKEN'),
    dryRun: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i].toLowerCase()
    else if (a === '--port' && argv[i + 1]) opts.port = Number(argv[++i])
    else if (a === '--hostname' && argv[i + 1]) opts.hostname = argv[++i].trim()
    else if (a === '--tunnel-token' && argv[i + 1]) opts.tunnelToken = argv[++i].trim()
    else if (a === '--dry-run') opts.dryRun = true
    else if (a === '-h' || a === '--help') {
      console.log(
        [
          'Usage: node ./scripts/remote.mjs [options]',
          '',
          'Options:',
          '  --mode auto|cloudflare|tailscale|lan   Access mode (default: auto)',
          '  --port <num>                           Local port (default: 3080)',
          '  --hostname <domain>                    Cloudflare Named Tunnel hostname (or REMOTE_PUBLIC_HOSTNAME)',
          '  --tunnel-token <token>                 Cloudflare Named Tunnel token (or CLOUDFLARE_TUNNEL_TOKEN)',
          '  --dry-run                              Show resolved mode, URL, and commands without starting servers',
        ].join('\n'),
      )
      process.exit(0)
    }
  }
  if (!['auto', 'cloudflare', 'tailscale', 'lan'].includes(opts.mode)) {
    console.error(`Invalid --mode: ${opts.mode}. Use auto, cloudflare, tailscale, or lan.`)
    process.exit(1)
  }
  if (!Number.isInteger(opts.port) || opts.port <= 0 || opts.port > 65535) {
    console.error(`Invalid --port: ${opts.port}`)
    process.exit(1)
  }
  return opts
}

function findExecutable(binName, extraCandidates = []) {
  const probe = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', [binName], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  if (probe.status === 0 && probe.stdout.trim()) {
    return probe.stdout.trim().split(/\r?\n/)[0].trim()
  }
  for (const candidate of extraCandidates) {
    if (candidate && fs.existsSync(candidate)) return candidate
  }
  return null
}

function findCloudflared() {
  const extras =
    process.platform === 'win32'
      ? [
          process.env.LOCALAPPDATA
            ? path.join(process.env.LOCALAPPDATA, 'ecom-dsh', 'bin', 'cloudflared.exe')
            : '',
          'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
          'C:\\Program Files\\cloudflared\\cloudflared.exe',
        ]
      : ['/usr/local/bin/cloudflared', '/opt/homebrew/bin/cloudflared']
  return findExecutable('cloudflared', extras)
}

function findTailscale() {
  const extras =
    process.platform === 'win32'
      ? ['C:\\Program Files\\Tailscale\\tailscale.exe']
      : ['/usr/local/bin/tailscale', '/opt/homebrew/bin/tailscale']
  return findExecutable('tailscale', extras)
}

function getTailscaleInfo(tsBin) {
  if (!tsBin) return null
  const ipRes = spawnSync(tsBin, ['ip', '-4'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  if (ipRes.status !== 0 || !ipRes.stdout.trim()) return null
  const ip = ipRes.stdout.trim().split(/\r?\n/)[0].trim()
  let dnsName = ''
  const stRes = spawnSync(tsBin, ['status', '--json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  if (stRes.status === 0 && stRes.stdout.trim()) {
    try {
      const parsed = JSON.parse(stRes.stdout)
      dnsName = String(parsed?.Self?.DNSName || '').replace(/\.$/, '')
    } catch {
      dnsName = ''
    }
  }
  return { ip, dnsName }
}

function isVirtualAdapter(name) {
  return /hyper-v|vethernet|wsl|docker|virtualbox|vmware|loopback|tailscale|teredo|bluetooth|tun|tap/i.test(
    name,
  )
}

function isPrivateLanIp(ip) {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  )
}

export function detectLanIp() {
  const ifaces = os.networkInterfaces()
  const candidates = []
  for (const [name, addrs] of Object.entries(ifaces)) {
    for (const addr of addrs || []) {
      const isV4 = addr.family === 'IPv4' || addr.family === 4
      if (!isV4 || addr.internal) continue
      const score =
        (isVirtualAdapter(name) ? 0 : 10) +
        (isPrivateLanIp(addr.address) ? 5 : 1) +
        (addr.address.startsWith('192.168.') ? 2 : 0)
      candidates.push({ name, address: addr.address, score })
    }
  }
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0]?.address || '127.0.0.1'
}

function installHint(tool) {
  if (tool === 'cloudflared') {
    return process.platform === 'win32'
      ? 'winget install Cloudflare.cloudflared'
      : process.platform === 'darwin'
        ? 'brew install cloudflared'
        : 'Install cloudflared from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/'
  }
  return process.platform === 'win32'
    ? 'winget install Tailscale.Tailscale   (then run: tailscale up)'
    : process.platform === 'darwin'
      ? 'brew install --cask tailscale   (then sign in)'
      : 'curl -fsSL https://tailscale.com/install.sh | sh   (then run: tailscale up)'
}

function printBanner({ modeLabel, url, extras = [] }) {
  console.log('\n==============================================================')
  console.log('  ecom-dsh Remote Session Access')
  console.log('==============================================================')
  console.log(`  Mode:       ${modeLabel}`)
  console.log(`  Remote URL: ${url}`)
  console.log('  Pairing:    Open Settings -> Remote Connection to scan the')
  console.log('              QR code or copy a private login link on your phone.')
  for (const line of extras) {
    console.log(`  ${line}`)
  }
  console.log('==============================================================\n')
}

function setupShutdown(children) {
  let shuttingDown = false
  const stopAll = () => {
    if (shuttingDown) return
    shuttingDown = true
    for (const child of children) {
      if (child && !child.killed) {
        try {
          child.kill('SIGTERM')
        } catch {
          // ignore
        }
      }
    }
    setTimeout(() => process.exit(0), 300).unref()
  }
  process.on('SIGINT', stopAll)
  process.on('SIGTERM', stopAll)
  return stopAll
}

function spawnDsh(dshArgs) {
  return spawn(process.execPath, [path.join(ROOT_DIR, 'scripts', 'dsh.mjs'), ...dshArgs], {
    cwd: ROOT_DIR,
    env: buildEnv(),
    stdio: 'inherit',
  })
}

async function runCloudflareQuick(cfBin, port) {
  console.log('Starting Cloudflare Quick Tunnel...')
  const cf = spawn(cfBin, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], {
    cwd: ROOT_DIR,
    env: buildEnv(),
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const children = [cf]
  const stopAll = setupShutdown(children)

  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for Cloudflare Quick Tunnel URL (25s).'))
    }, 25000)
    const onData = (chunk) => {
      const text = chunk.toString('utf8')
      const match = text.match(/https:\/\/([a-z0-9-]+\.trycloudflare\.com)/i)
      if (match) {
        clearTimeout(timer)
        resolve(match[0])
      }
    }
    cf.stdout.on('data', onData)
    cf.stderr.on('data', onData)
    cf.on('error', (err) => {
      clearTimeout(timer)
      reject(err)
    })
    cf.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`cloudflared exited early with code ${code}`))
    })
  }).catch((err) => {
    stopAll()
    console.error(err.message)
    process.exit(1)
  })

  const hostname = new URL(url).hostname
  printBanner({
    modeLabel: 'Cloudflare Quick Tunnel (anywhere HTTPS)',
    url,
    extras: [`Local bind: http://127.0.0.1:${port}`],
  })

  const dsh = spawnDsh([
    'web',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--no-open',
    '--public-url',
    url,
    '--trusted-host',
    hostname,
  ])
  children.push(dsh)
  dsh.on('exit', (code) => {
    stopAll()
    process.exit(code ?? 0)
  })
  cf.on('exit', () => {
    stopAll()
  })
}

function runCloudflareNamed(cfBin, port, hostname, token) {
  const url = `https://${hostname}`
  printBanner({
    modeLabel: 'Cloudflare Named Tunnel (anywhere HTTPS)',
    url,
    extras: [`Local bind: http://127.0.0.1:${port}`],
  })
  const dsh = spawnDsh([
    'web',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--no-open',
    '--public-url',
    url,
    '--trusted-host',
    hostname,
  ])
  const cf = spawn(cfBin, ['tunnel', '--no-autoupdate', 'run', '--token', token], {
    cwd: ROOT_DIR,
    env: buildEnv(),
    stdio: 'inherit',
  })
  const stopAll = setupShutdown([dsh, cf])
  dsh.on('exit', (code) => {
    stopAll()
    process.exit(code ?? 0)
  })
  cf.on('exit', (code) => {
    stopAll()
    process.exit(code ?? 0)
  })
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const cfBin = findCloudflared()
  const tsBin = findTailscale()
  const tsInfo = getTailscaleInfo(tsBin)
  const lanIp = detectLanIp()

  let chosen = opts.mode
  if (chosen === 'auto') {
    if (cfBin && opts.tunnelToken && opts.hostname) chosen = 'cloudflare-named'
    else if (cfBin) chosen = 'cloudflare-quick'
    else if (tsInfo) chosen = 'tailscale'
    else chosen = 'lan'
  } else if (chosen === 'cloudflare') {
    chosen = opts.tunnelToken && opts.hostname ? 'cloudflare-named' : 'cloudflare-quick'
  }

  if (opts.dryRun) {
    const info = {
      requestedMode: opts.mode,
      resolvedMode: chosen,
      port: opts.port,
      cloudflared: cfBin || 'not installed',
      tailscale: tsInfo ? `${tsInfo.ip}${tsInfo.dnsName ? ` (${tsInfo.dnsName})` : ''}` : tsBin ? 'installed (not connected)' : 'not installed',
      lanIp,
    }
    if (chosen === 'cloudflare-named') {
      info.url = `https://${opts.hostname}`
      info.commands = [
        `node ./scripts/dsh.mjs web --host 127.0.0.1 --port ${opts.port} --no-open --public-url https://${opts.hostname} --trusted-host ${opts.hostname}`,
        'cloudflared tunnel --no-autoupdate run --token <CLOUDFLARE_TUNNEL_TOKEN>',
      ]
    } else if (chosen === 'cloudflare-quick') {
      info.url = 'https://<generated>.trycloudflare.com'
      info.commands = [
        `cloudflared tunnel --no-autoupdate --url http://127.0.0.1:${opts.port}`,
        `node ./scripts/dsh.mjs web --host 127.0.0.1 --port ${opts.port} --no-open --public-url <tunnel-url> --trusted-host <tunnel-host>`,
      ]
    } else if (chosen === 'tailscale') {
      const host = tsInfo?.ip || '<tailscale-ip>'
      info.url = `http://${host}:${opts.port}`
      info.commands = [
        `node ./scripts/dsh.mjs web --host ${host} --port ${opts.port} --no-open${tsInfo?.dnsName ? ` --trusted-host ${tsInfo.dnsName}:${opts.port}` : ''}`,
      ]
    } else {
      info.url = `http://${lanIp}:${opts.port}`
      info.commands = [
        `node ./scripts/dsh.mjs web --host ${lanIp} --port ${opts.port} --no-open`,
      ]
    }
    console.log(JSON.stringify(info, null, 2))
    return
  }

  if (chosen === 'cloudflare-named' || chosen === 'cloudflare-quick') {
    if (!cfBin) {
      console.error('cloudflared is not installed.')
      console.error(`Install it with: ${installHint('cloudflared')}`)
      process.exit(1)
    }
    if (chosen === 'cloudflare-named') {
      runCloudflareNamed(cfBin, opts.port, opts.hostname, opts.tunnelToken)
    } else {
      await runCloudflareQuick(cfBin, opts.port)
    }
    return
  }

  if (chosen === 'tailscale') {
    if (!tsInfo) {
      console.error('Tailscale is not installed or not connected.')
      console.error(`Install/connect with: ${installHint('tailscale')}`)
      process.exit(1)
    }
    const dshArgs = ['web', '--host', tsInfo.ip, '--port', String(opts.port), '--no-open']
    const extras = []
    if (tsInfo.dnsName) {
      dshArgs.push('--trusted-host', `${tsInfo.dnsName}:${opts.port}`)
      extras.push(`MagicDNS:   http://${tsInfo.dnsName}:${opts.port}`)
    }
    printBanner({
      modeLabel: 'Tailscale (private encrypted VPN)',
      url: `http://${tsInfo.ip}:${opts.port}`,
      extras,
    })
    const dsh = spawnDsh(dshArgs)
    setupShutdown([dsh])
    dsh.on('exit', (code) => process.exit(code ?? 0))
    return
  }

  const extras = []
  if (!cfBin) extras.push(`Away-from-home tip (Cloudflare): ${installHint('cloudflared')}`)
  if (!tsInfo) extras.push(`Private VPN tip (Tailscale):     ${installHint('tailscale')}`)
  printBanner({
    modeLabel: 'LAN Wi-Fi (same local network)',
    url: `http://${lanIp}:${opts.port}`,
    extras,
  })
  const dsh = spawnDsh(['web', '--host', lanIp, '--port', String(opts.port), '--no-open'])
  setupShutdown([dsh])
  dsh.on('exit', (code) => process.exit(code ?? 0))
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isEntrypoint) {
  await main()
}
