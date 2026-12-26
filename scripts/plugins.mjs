import fs from 'node:fs'
import path from 'node:path'
import { DSH_HOME, ROOT_DIR, runNodeScriptOrExit, runPnpmOrExit } from './_lib.mjs'

const CATALOG = path.join(ROOT_DIR, 'plugins', 'catalog.json')
const LOCAL_DIR = path.join(ROOT_DIR, 'plugins', 'local')
const TEMPLATE_DIR = path.join(LOCAL_DIR, '_template')
const PROFILE = process.env.DSH_PROFILE || 'web'
const PROFILE_PKG = path.join(DSH_HOME, 'profiles', PROFILE, 'package.json')

const [, , cmd = 'list', ...rest] = process.argv

switch (cmd) {
  case 'list': {
    console.log(`Profile: ${PROFILE}`)
    if (fs.existsSync(PROFILE_PKG)) {
      const pkg = JSON.parse(fs.readFileSync(PROFILE_PKG, 'utf8'))
      console.log('Installed bundles:')
      for (const b of pkg?.dsh?.profile?.bundles ?? []) {
        console.log(`  - ${b}`)
      }
    } else {
      console.log('Installed bundles: (profile not initialized yet)')
    }

    console.log('\nLocal plugins (plugins/local/):')
    if (fs.existsSync(LOCAL_DIR)) {
      for (const entry of fs.readdirSync(LOCAL_DIR).sort()) {
        const full = path.join(LOCAL_DIR, entry)
        if (fs.statSync(full).isDirectory()) {
          console.log(`  - ${entry}${entry === '_template' ? ' (copyable template)' : ''}`)
        }
      }
    }

    console.log('\nCurated community plugin groups (plugins/catalog.json):')
    const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'))
    for (const [group, info] of Object.entries(catalog.groups)) {
      console.log(`  ${group}: ${info.description}`)
      for (const p of info.packages) {
        console.log(`    - ${p.name} (${p.repo}) — ${p.note}`)
      }
    }
    break
  }

  case 'install': {
    if (rest.length < 1) {
      console.error('Usage: node ./scripts/plugins.mjs install <group|package|./local/path> [more...]')
      process.exit(1)
    }
    const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'))
    const pkgs = []
    for (const arg of rest) {
      if (catalog.groups[arg]) {
        for (const p of catalog.groups[arg].packages) {
          pkgs.push(p.name)
        }
      } else {
        pkgs.push(arg)
      }
    }
    console.log(`Installing into profile '${PROFILE}': ${pkgs.join(' ')}`)
    runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', PROFILE, 'add', ...pkgs])
    break
  }

  case 'remove': {
    if (rest.length < 1) {
      console.error('Usage: node ./scripts/plugins.mjs remove <package> [more...]')
      process.exit(1)
    }
    runPnpmOrExit(['exec', 'dsh', 'plugin', '--profile', PROFILE, 'remove', ...rest])
    break
  }

  case 'new': {
    if (rest.length !== 1) {
      console.error('Usage: node ./scripts/plugins.mjs new <slug>')
      process.exit(1)
    }
    const raw = rest[0]
    const slug = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
    if (!slug || slug === '_template') {
      console.error(`Invalid plugin slug: ${raw}`)
      process.exit(1)
    }
    const target = path.join(LOCAL_DIR, slug)
    if (fs.existsSync(target)) {
      console.error(`Plugin directory already exists: ${target}`)
      process.exit(1)
    }
    fs.cpSync(TEMPLATE_DIR, target, { recursive: true })
    const pkgName = `dsh-local-${slug}`

    const pkgPath = path.join(target, 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    pkg.name = pkgName
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

    const patchPath = path.join(target, 'cordis.patch.yml')
    fs.writeFileSync(patchPath, `- insert:\n    - id: ${pkgName}\n      name: ${pkgName}\n`)

    const srcPath = path.join(target, 'src', 'index.js')
    const src = fs
      .readFileSync(srcPath, 'utf8')
      .replaceAll('dsh-local-plugin-template', pkgName)
      .replaceAll('example_echo', `local_${slug.replace(/-/g, '_')}`)
    fs.writeFileSync(srcPath, src)

    console.log(`Scaffolded new local plugin: ${target} (package: ${pkgName})`)
    console.log(`Install it with: node ./scripts/plugins.mjs install ./plugins/local/${slug}`)
    break
  }

  case 'dump': {
    runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'dsh.mjs'), ['--profile', PROFILE, '--dump-config'])
    break
  }

  default:
    console.error('Usage: node ./scripts/plugins.mjs {list|install <group|pkg|path>|remove <pkg>|new <slug>|dump}')
    process.exit(1)
}
