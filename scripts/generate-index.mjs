import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT_DIR } from './_lib.mjs'

const REPO_URL = 'https://github.com/cchyang00/ecom-dsh'
const INDEX_URL = 'https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json'

const PLUGIN_SPECS = [
  {
    dir: 'packages/ecom-plugin-composio',
    title: 'Composio',
    category: 'connectors',
    labels: ['official', 'oauth', 'no-build'],
    keywords: ['composio', 'oauth', 'shopify', 'meta-ads', 'gmail', 'drive', 'skills', 'mcp'],
  },
  {
    dir: 'packages/ecom-plugin-browser',
    title: 'Persistent Agent Browser',
    category: 'automation',
    labels: ['official', 'no-build'],
    keywords: ['browser', 'chrome', 'cdp', 'playwright', 'agent-browser', 'google-flow', 'persistent'],
  },
  {
    dir: 'packages/ecom-workflows',
    title: 'Visual Workflows',
    category: 'automation',
    labels: ['official', 'no-build'],
    keywords: ['workflows', 'n8n', 'mind-map', 'automation', 'antigravity', 'composio'],
  },
  {
    dir: 'packages/ecom-plugin-antigravity',
    title: 'Antigravity Connector',
    category: 'models',
    labels: ['official', 'no-build'],
    keywords: ['antigravity', 'agy', 'gemini', 'neon', 'carbon', 'orchestrator', 'cli'],
  },
]

function parseArgs(argv) {
  let commit = ''
  let timestamp = 0
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--commit' && argv[i + 1]) commit = String(argv[++i]).trim()
    else if (a === '--timestamp' && argv[i + 1]) timestamp = Number(argv[++i])
  }
  if (!commit) {
    commit = execSync('git rev-parse HEAD', { cwd: ROOT_DIR, encoding: 'utf8' }).trim()
  }
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`Invalid commit SHA "${commit}". Expected a 40-char lowercase hex SHA.`)
  }
  if (!Number.isInteger(timestamp) || timestamp <= 0) {
    timestamp = Math.floor(Date.now() / 1000)
  }
  return { commit, timestamp }
}

function loadMarketIndexModule() {
  const pnpmDir = path.join(ROOT_DIR, 'node_modules', '.pnpm')
  const match = fs.readdirSync(pnpmDir).find((d) => d.startsWith('@deepseek-ai+dsh-plugin-market-index@'))
  if (!match) {
    const allDirs = fs.readdirSync(pnpmDir).filter((d) => d.startsWith('@deepseek-ai+dsh-plugin-mar'))
    for (const dir of allDirs) {
      const candidate = path.join(
        pnpmDir,
        dir,
        'node_modules',
        '@deepseek-ai',
        'dsh-plugin-market-index',
        'lib',
        'index.js',
      )
      if (fs.existsSync(candidate)) {
        return candidate
      }
    }
    throw new Error('Could not locate @deepseek-ai/dsh-plugin-market-index in node_modules/.pnpm.')
  }
  return path.join(
    pnpmDir,
    match,
    'node_modules',
    '@deepseek-ai',
    'dsh-plugin-market-index',
    'lib',
    'index.js',
  )
}

function readIconDataUrl(pkgDir) {
  const iconPath = path.join(pkgDir, 'icon.svg')
  if (!fs.existsSync(iconPath)) {
    throw new Error(`Missing icon.svg in ${pkgDir}`)
  }
  const svgBuf = fs.readFileSync(iconPath)
  if (svgBuf.length === 0 || svgBuf.length > 32 * 1024) {
    throw new Error(`icon.svg in ${pkgDir} must be non-empty and <= 32 KiB.`)
  }
  return `data:image/svg+xml;base64,${svgBuf.toString('base64')}`
}

async function main() {
  const { commit, timestamp } = parseArgs(process.argv.slice(2))

  const plugins = PLUGIN_SPECS.map((spec) => {
    const absDir = path.join(ROOT_DIR, spec.dir)
    const pkgPath = path.join(absDir, 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    if (pkg.scripts && pkg.scripts.prepare) {
      throw new Error(`${pkg.name} must not define a prepare script (keeps Git install zero-build).`)
    }
    const versionEntry = {
      version: pkg.version,
      publishTimestamp: timestamp,
      source: {
        type: 'git',
        url: REPO_URL,
        commit,
        path: spec.dir,
      },
      ...(pkg.engines?.dsh ? { engines: { dsh: pkg.engines.dsh } } : {}),
    }
    return {
      name: pkg.name,
      title: spec.title,
      description: pkg.description,
      icon: readIconDataUrl(absDir),
      author: pkg.author || 'cchyang00',
      homepage: pkg.homepage || `${REPO_URL}/tree/main/${spec.dir}`,
      repository: {
        url: REPO_URL,
        directory: spec.dir,
      },
      metadata: {
        category: spec.category,
        keywords: spec.keywords,
        labels: spec.labels,
      },
      versions: [versionEntry],
    }
  })

  const indexDoc = {
    format: 1,
    title: 'Ecom DSH Plugin Pack',
    description:
      'Lean 4-plugin pack for official DeepSeek Harness: Composio OAuth, Single Attached Persistent Agent Browser, Visual Workflows, and Official Antigravity CLI Connector.',
    metadata: {
      categories: {
        connectors: { title: 'Connectors' },
        automation: { title: 'Automation' },
        models: { title: 'Models & AI' },
      },
      labels: {
        official: { title: 'Official' },
        oauth: { title: '1-Click OAuth' },
        'no-build': { title: 'Zero Build' },
      },
    },
    plugins,
  }

  const validatorPath = loadMarketIndexModule()
  const { parseMarketIndex, marketInstallTarget } = await import(pathToFileURL(validatorPath).href)
  const validated = parseMarketIndex(indexDoc, INDEX_URL)

  for (const p of validated.plugins) {
    const target = marketInstallTarget(p.name, p.versions[0])
    if (!target.spec.includes(commit)) {
      throw new Error(`Install spec for ${p.name} did not include commit ${commit}`)
    }
  }

  const outPath = path.join(ROOT_DIR, 'index.json')
  fs.writeFileSync(outPath, JSON.stringify(indexDoc, null, 2) + '\n', 'utf8')
  console.log(`Wrote & validated ${outPath}`)
  console.log(`Commit: ${commit}`)
  console.log(`Plugins (${validated.plugins.length}): ${validated.plugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
}

await main()
