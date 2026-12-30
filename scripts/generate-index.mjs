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
    keywords: ['browser', 'chrome', 'cdp', 'chrome-devtools-mcp', 'chrome-devtools', 'agent-browser', 'google-flow', 'persistent'],
  },
  {
    dir: 'packages/ecom-workflows',
    title: 'Visual Workflows',
    category: 'automation',
    labels: ['official', 'no-build'],
    keywords: ['workflows', 'n8n', 'mind-map', 'automation', 'antigravity', 'codex', 'composio'],
  },
  {
    dir: 'packages/ecom-plugin-antigravity',
    title: 'Antigravity Connector (CLI + ACP)',
    category: 'models',
    labels: ['official', 'no-build'],
    keywords: ['antigravity', 'agy', 'acp', 'gemini', 'neon', 'carbon', 'orchestrator', 'subagent'],
  },
  {
    dir: 'packages/ecom-plugin-codex',
    title: 'Codex Connector',
    category: 'models',
    labels: ['official', 'no-build'],
    keywords: ['codex', 'openai', 'cli', 'review', 'resume', 'subagent'],
  },
  {
    dir: 'packages/ecom-plugin-themes',
    title: 'Designer Themes',
    category: 'appearance',
    labels: ['official', 'no-build'],
    keywords: ['themes', 'dark-mode', 'light-mode', 'tokyo-night', 'catppuccin', 'accent', 'palette'],
  },
  {
    dir: 'packages/ecom-plugin-compaction',
    title: 'Smart Auto-Compaction',
    category: 'performance',
    labels: ['official', 'no-build'],
    keywords: ['compaction', 'tokens', 'context', 'pruner', 'memory', 'efficiency', '350k'],
  },
]

function svgDataUrl(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
}

// Verified live via `dsh plugin add` + `--dump-config` on stock @deepseek-ai/dsh@0.4.0-rc.2.
const COMMUNITY_PICKS = [
  {
    name: 'dsh-context',
    version: '0.101.3',
    title: 'DSH Context Inspector',
    description:
      'Live context usage dashboard, token trends, file activity, and /context command to see exactly what fills every conversation.',
    author: 'bowenliang123',
    homepage: 'https://github.com/bowenliang123/dsh-context',
    repository: { url: 'https://github.com/bowenliang123/dsh-context' },
    engines: { dsh: '>=0.4.0-rc.1' },
    keywords: ['context', 'tokens', 'dashboard', 'inspector', 'dsh-plugin'],
    icon: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#0f172a"/><rect x="14" y="34" width="8" height="16" rx="2" fill="#38bdf8"/><rect x="28" y="22" width="8" height="28" rx="2" fill="#818cf8"/><rect x="42" y="14" width="8" height="36" rx="2" fill="#a78bfa"/></svg>',
    ),
  },
  {
    name: 'dsh-better-sidebar',
    version: '0.37.0',
    title: 'Better Sidebar Workbench',
    description:
      'Upgrades the right sidebar into an editable file, terminal, Git, and subagent workbench with one-click fallback to official tabs.',
    author: 'omdsh-dev',
    homepage: 'https://github.com/omdsh-dev/dsh-better-sidebar',
    repository: { url: 'https://github.com/omdsh-dev/dsh-better-sidebar' },
    engines: { dsh: '>=0.4.0-rc.1 <0.5.0' },
    keywords: ['sidebar', 'workbench', 'terminal', 'git', 'files', 'dsh-plugin'],
    icon: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#18181b"/><rect x="13" y="14" width="38" height="36" rx="6" fill="none" stroke="#e4e4e7" stroke-width="3.5"/><line x1="36" y1="14" x2="36" y2="50" stroke="#e4e4e7" stroke-width="3.5"/><rect x="40" y="21" width="7" height="4" rx="1.5" fill="#94a3b8"/><rect x="40" y="29" width="7" height="4" rx="1.5" fill="#94a3b8"/></svg>',
    ),
  },
  {
    name: 'dsh-deja',
    version: '0.26.3',
    title: 'Deja-Vu Session Recall',
    description:
      'Local zero-cloud MCP memory and session history search across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.',
    author: 'vshulcz',
    homepage: 'https://github.com/vshulcz/deja-vu',
    repository: { url: 'https://github.com/vshulcz/deja-vu' },
    engines: { dsh: '>=0.2.0-rc.2' },
    keywords: ['memory', 'search', 'history', 'recall', 'mcp', 'local'],
    icon: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#1e293b"/><circle cx="29" cy="29" r="11" fill="none" stroke="#e2e8f0" stroke-width="4"/><line x1="37" y1="37" x2="48" y2="48" stroke="#e2e8f0" stroke-width="4.5" stroke-linecap="round"/></svg>',
    ),
  },
  {
    name: '@nanmicoder/dsh-agent-teams',
    version: '0.1.34',
    title: 'Agent Teams',
    description:
      'Multi-agent team collaboration (captain, members, task dependencies, messaging) driven by natural language with a live tree monitor.',
    author: 'nanmicoder',
    homepage: 'https://github.com/nanmicoder/dsh-agent-teams',
    repository: { url: 'https://github.com/nanmicoder/dsh-agent-teams' },
    engines: { dsh: '>=0.1.2-alpha.2' },
    keywords: ['multi-agent', 'teams', 'swarm', 'orchestration', 'dsh-plugin'],
    icon: svgDataUrl(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#171717"/><circle cx="32" cy="20" r="6" fill="#f5f5f5"/><circle cx="19" cy="41" r="5" fill="#a3a3a3"/><circle cx="45" cy="41" r="5" fill="#a3a3a3"/><path d="M29 25l-7 11M35 25l7 11" stroke="#737373" stroke-width="3" stroke-linecap="round"/></svg>',
    ),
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

  const gitPlugins = PLUGIN_SPECS.map((spec) => {
    const absDir = path.join(ROOT_DIR, spec.dir)
    const pkgPath = path.join(absDir, 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    if (pkg.scripts && pkg.scripts.prepare) {
      throw new Error(`${pkg.name} must not define a prepare script (keeps Git install zero-build).`)
    }
    if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
      throw new Error(`${pkg.name} must stay zero-dependency for clean 1-click Git installs.`)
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

  const npmPlugins = COMMUNITY_PICKS.map((pick) => ({
    name: pick.name,
    title: pick.title,
    description: pick.description,
    icon: pick.icon,
    author: pick.author,
    homepage: pick.homepage,
    repository: pick.repository,
    metadata: {
      category: 'community',
      keywords: pick.keywords,
      labels: ['community'],
    },
    versions: [
      {
        version: pick.version,
        publishTimestamp: timestamp,
        source: { type: 'npm' },
        ...(pick.engines ? { engines: pick.engines } : {}),
      },
    ],
  }))

  const indexDoc = {
    format: 1,
    title: 'Ecom DSH Plugin Pack',
    description:
      'Lean zero-build plugin pack for official DeepSeek Harness 0.4.x: Composio OAuth, Single Attached Browser, Visual Workflows, Antigravity (CLI + ACP), Codex, Designer Themes, Smart Auto-Compaction, plus verified dsh-plugin.org picks.',
    metadata: {
      categories: {
        connectors: { title: 'Connectors' },
        models: { title: 'Models & AI' },
        automation: { title: 'Automation' },
        appearance: { title: 'Appearance' },
        performance: { title: 'Context & Speed' },
        community: { title: 'Community Picks' },
      },
      labels: {
        official: { title: 'Official' },
        oauth: { title: '1-Click OAuth' },
        'no-build': { title: 'Zero Build' },
        community: { title: 'dsh-plugin.org' },
      },
    },
    plugins: [...gitPlugins, ...npmPlugins],
  }

  const validatorPath = loadMarketIndexModule()
  const { parseMarketIndex, marketInstallTarget } = await import(pathToFileURL(validatorPath).href)
  const validated = parseMarketIndex(indexDoc, INDEX_URL)

  for (const p of validated.plugins) {
    const v = p.versions[0]
    const target = marketInstallTarget(p.name, v)
    if (v.source.type === 'git' && !target.spec.includes(commit)) {
      throw new Error(`Install spec for ${p.name} did not include commit ${commit}`)
    }
    if (v.source.type === 'npm' && target.spec !== `${p.name}@${v.version}`) {
      throw new Error(`Unexpected npm spec for ${p.name}: ${target.spec}`)
    }
  }

  const outPath = path.join(ROOT_DIR, 'index.json')
  fs.writeFileSync(outPath, JSON.stringify(indexDoc, null, 2) + '\n', 'utf8')
  console.log(`Wrote & validated ${outPath}`)
  console.log(`Commit: ${commit}`)
  console.log(`Git Plugins (${gitPlugins.length}): ${gitPlugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
  console.log(`Community Picks (${npmPlugins.length}): ${npmPlugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
}

await main()
