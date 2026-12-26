import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT_DIR } from './_lib.mjs'

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    desktop: true,
    startMenu: true,
  }
  for (const a of argv) {
    if (a === '--dry-run') opts.dryRun = true
    else if (a === '--no-desktop') opts.desktop = false
    else if (a === '--no-start-menu') opts.startMenu = false
    else if (a === '-h' || a === '--help') {
      console.log(
        [
          'Usage: node ./scripts/install-shortcuts.mjs [options]',
          '',
          'Options:',
          '  --dry-run         Show planned icon and shortcut paths without creating them',
          '  --no-desktop      Skip creating the Desktop shortcut',
          '  --no-start-menu   Skip creating Start Menu shortcuts',
        ].join('\n'),
      )
      process.exit(0)
    }
  }
  return opts
}

function generateIcoBuffer() {
  const size = 32
  const pixelBytes = size * size * 4
  const maskRowBytes = Math.ceil(size / 32) * 4
  const maskBytes = maskRowBytes * size
  const bmpHeaderSize = 40
  const imageDataSize = bmpHeaderSize + pixelBytes + maskBytes

  const buf = Buffer.alloc(6 + 16 + imageDataSize)

  // ICONDIR header
  buf.writeUInt16LE(0, 0) // reserved
  buf.writeUInt16LE(1, 2) // type: icon
  buf.writeUInt16LE(1, 4) // image count

  // ICONDIRENTRY (32x32, 32-bit RGBA)
  buf.writeUInt8(size, 6)
  buf.writeUInt8(size, 7)
  buf.writeUInt8(0, 8) // palette count
  buf.writeUInt8(0, 9) // reserved
  buf.writeUInt16LE(1, 10) // color planes
  buf.writeUInt16LE(32, 12) // bits per pixel
  buf.writeUInt32LE(imageDataSize, 14) // bytes in resource
  buf.writeUInt32LE(22, 18) // offset

  // BITMAPINFOHEADER
  const hOff = 22
  buf.writeUInt32LE(bmpHeaderSize, hOff)
  buf.writeInt32LE(size, hOff + 4)
  buf.writeInt32LE(size * 2, hOff + 8) // XOR + AND height
  buf.writeUInt16LE(1, hOff + 12) // planes
  buf.writeUInt16LE(32, hOff + 14) // bit count
  buf.writeUInt32LE(0, hOff + 16) // BI_RGB
  buf.writeUInt32LE(pixelBytes + maskBytes, hOff + 20)

  // Draw rounded dark-indigo tile (#1e1b4b -> #4d6bfe gradient) with white bot/spark emblem
  const pOff = hOff + bmpHeaderSize
  const cornerR = 7
  const isInsideRoundedRect = (x, y) => {
    const cx = x < cornerR ? cornerR : x > size - 1 - cornerR ? size - 1 - cornerR : x
    const cy = y < cornerR ? cornerR : y > size - 1 - cornerR ? size - 1 - cornerR : y
    const dx = x - cx
    const dy = y - cy
    return dx * dx + dy * dy <= cornerR * cornerR
  }

  for (let yTop = 0; yTop < size; yTop += 1) {
    const yBmp = size - 1 - yTop
    for (let x = 0; x < size; x += 1) {
      const idx = pOff + (yBmp * size + x) * 4
      if (!isInsideRoundedRect(x, yTop)) {
        buf.writeUInt32LE(0, idx)
        continue
      }

      const t = (x + yTop) / ((size - 1) * 2)
      let r = Math.round(30 + (77 - 30) * t)
      let g = Math.round(27 + (107 - 27) * t)
      let b = Math.round(75 + (254 - 75) * t)
      let a = 255

      // Minimal geometric bot head + antenna + eyes in crisp white
      const inAntennaStem = x >= 15 && x <= 16 && yTop >= 6 && yTop <= 10
      const inAntennaDot = (x - 15.5) ** 2 + (yTop - 5.5) ** 2 <= 2.3 ** 2
      const inHeadOuter = x >= 8 && x <= 23 && yTop >= 11 && yTop <= 24 && !((x === 8 || x === 23) && (yTop === 11 || yTop === 24))
      const inHeadInner = x >= 10 && x <= 21 && yTop >= 13 && yTop <= 22
      const inLeftEye = (x - 13) ** 2 + (yTop - 17.5) ** 2 <= 1.7 ** 2
      const inRightEye = (x - 18.5) ** 2 + (yTop - 17.5) ** 2 <= 1.7 ** 2

      if (inAntennaStem || inAntennaDot || (inHeadOuter && !inHeadInner) || inLeftEye || inRightEye) {
        r = 255
        g = 255
        b = 255
      }

      buf[idx] = b
      buf[idx + 1] = g
      buf[idx + 2] = r
      buf[idx + 3] = a
    }
  }

  return buf
}

function getShortcutPaths() {
  const desktopDir = path.join(os.homedir(), 'Desktop')
  const startMenuDir = path.join(
    process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'),
    'Microsoft',
    'Windows',
    'Start Menu',
    'Programs',
    'Ecom Harness',
  )
  return {
    iconPath: path.join(ROOT_DIR, 'assets', 'ecom-harness.ico'),
    vbsPath: path.join(ROOT_DIR, 'scripts', 'launch-app.vbs'),
    desktopShortcut: path.join(desktopDir, 'Ecom Harness.lnk'),
    startMenuDir,
    startMenuAppShortcut: path.join(startMenuDir, 'Ecom Harness.lnk'),
    startMenuUpdateShortcut: path.join(startMenuDir, 'Update Ecom Harness.lnk'),
  }
}

function psQuote(value) {
  return `'${String(value).replaceAll("'", "''")}'`
}

function createWindowsShortcut({ shortcutPath, targetPath, args, workingDir, iconPath, description }) {
  const psScript = [
    '$ws = New-Object -ComObject WScript.Shell',
    `$sc = $ws.CreateShortcut(${psQuote(shortcutPath)})`,
    `$sc.TargetPath = ${psQuote(targetPath)}`,
    `$sc.Arguments = ${psQuote(args)}`,
    `$sc.WorkingDirectory = ${psQuote(workingDir)}`,
    `$sc.IconLocation = ${psQuote(iconPath)}`,
    `$sc.Description = ${psQuote(description)}`,
    '$sc.Save()',
  ].join('; ')

  const res = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', psScript],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )
  if (res.status !== 0) {
    throw new Error(`Failed to create shortcut ${shortcutPath}: ${res.stderr || res.stdout}`)
  }
}

function resolveWindowsDesktop() {
  const res = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', "[Environment]::GetFolderPath('Desktop')"],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  )
  const out = (res.stdout || '').trim()
  return out || path.join(os.homedir(), 'Desktop')
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  const paths = getShortcutPaths()
  if (process.platform === 'win32') {
    paths.desktopShortcut = path.join(resolveWindowsDesktop(), 'Ecom Harness.lnk')
  }

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          platform: process.platform,
          iconPath: paths.iconPath,
          vbsPath: paths.vbsPath,
          desktopShortcut: opts.desktop ? paths.desktopShortcut : null,
          startMenuAppShortcut: opts.startMenu ? paths.startMenuAppShortcut : null,
          startMenuUpdateShortcut: opts.startMenu ? paths.startMenuUpdateShortcut : null,
        },
        null,
        2,
      ),
    )
    return
  }

  fs.mkdirSync(path.dirname(paths.iconPath), { recursive: true })
  fs.writeFileSync(paths.iconPath, generateIcoBuffer())
  console.log(`Created icon: ${paths.iconPath}`)

  if (process.platform !== 'win32') {
    console.log('Non-Windows OS detected. Launch the desktop app anytime with: pnpm run app')
    console.log('Update from GitHub anytime with: pnpm run update')
    return
  }

  const vbsContent = [
    'Set shell = CreateObject("WScript.Shell")',
    'Set fso = CreateObject("Scripting.FileSystemObject")',
    'rootDir = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))',
    'shell.CurrentDirectory = rootDir',
    'shell.Run "node """ & rootDir & "\\scripts\\app.mjs""", 0, False',
    '',
  ].join('\r\n')
  fs.writeFileSync(paths.vbsPath, vbsContent, 'utf8')
  console.log(`Created silent launcher: ${paths.vbsPath}`)

  if (opts.desktop) {
    createWindowsShortcut({
      shortcutPath: paths.desktopShortcut,
      targetPath: 'wscript.exe',
      args: `"${paths.vbsPath}"`,
      workingDir: ROOT_DIR,
      iconPath: paths.iconPath,
      description: 'Launch Ecom Harness desktop app',
    })
    console.log(`Created Desktop shortcut: ${paths.desktopShortcut}`)
  }

  if (opts.startMenu) {
    fs.mkdirSync(paths.startMenuDir, { recursive: true })
    createWindowsShortcut({
      shortcutPath: paths.startMenuAppShortcut,
      targetPath: 'wscript.exe',
      args: `"${paths.vbsPath}"`,
      workingDir: ROOT_DIR,
      iconPath: paths.iconPath,
      description: 'Launch Ecom Harness desktop app',
    })
    console.log(`Created Start Menu shortcut: ${paths.startMenuAppShortcut}`)

    createWindowsShortcut({
      shortcutPath: paths.startMenuUpdateShortcut,
      targetPath: 'cmd.exe',
      args: `/c node "${path.join(ROOT_DIR, 'scripts', 'update.mjs')}" --pause`,
      workingDir: ROOT_DIR,
      iconPath: paths.iconPath,
      description: 'Pull latest updates from GitHub and verify Ecom Harness',
    })
    console.log(`Created Start Menu updater: ${paths.startMenuUpdateShortcut}`)
  }

  console.log('\nDesktop app shortcuts installed! Double-click "Ecom Harness" anytime to launch.')
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isEntrypoint) {
  main()
}
