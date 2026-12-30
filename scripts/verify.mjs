import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import { register } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT_DIR, runNodeScriptOrExit } from './_lib.mjs'

const PLUGIN_SPECS = [
  { dir: 'packages/ecom-plugin-composio', pkgName: 'ecom-dsh-composio' },
  { dir: 'packages/ecom-plugin-browser', pkgName: 'ecom-dsh-browser' },
  { dir: 'packages/ecom-workflows', pkgName: 'ecom-dsh-workflows' },
  { dir: 'packages/ecom-plugin-antigravity', pkgName: 'ecom-dsh-antigravity' },
]

// Register resolver hook so standalone plugin imports of @deepseek-ai/dsh-tools resolve in Node.
const pnpmDir = path.join(ROOT_DIR, 'node_modules', '.pnpm')
const toolsHit = fs.readdirSync(pnpmDir).find((d) => d.startsWith('@deepseek-ai+dsh-tools@'))
if (!toolsHit) {
  console.error('Error: could not locate @deepseek-ai/dsh-tools in node_modules/.pnpm')
  process.exit(1)
}
const toolsUrl = pathToFileURL(
  path.join(pnpmDir, toolsHit, 'node_modules', '@deepseek-ai', 'dsh-tools', 'lib', 'index.js'),
).href
register(
  `data:text/javascript,${encodeURIComponent(
    `export async function resolve(specifier, ctx, next) { if (specifier === '@deepseek-ai/dsh-tools') return { url: ${JSON.stringify(toolsUrl)}, shortCircuit: true }; return next(specifier, ctx); }`,
  )}`,
)

console.log('=== 1. dump-config assertions (4 standalone plugins only) ===')
const dumpRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'dsh.mjs'),
  ['--profile', 'web', '--dump-config'],
  {
    stdio: ['ignore', 'pipe', 'inherit'],
    encoding: 'utf8',
  },
)
const dumpOut = dumpRes.stdout
const requiredNeedles = [
  'mcp-server-composio',
  'credentialKey: mcp-client/composio',
  'ecom-composio',
  'ecom-composio-skills',
  'mcp-server-playwright',
  'playwright-bridge.mjs',
  'ecom-browser',
  'ecom-browser-skills',
  'ecom-workflows',
  'ecom-antigravity',
  'ecom-antigravity-skills',
  'toolLoading: on-demand',
]
for (const needle of requiredNeedles) {
  assert.ok(dumpOut.includes(needle), `Missing required dump-config entry: ${needle}`)
  console.log(`  OK: ${needle}`)
}

assert.ok(!dumpOut.includes('--headless'), 'mcp-server-playwright must NOT use --headless')
console.log('  OK: playwright-bridge attaches via CDP (no --headless)')

const forbiddenLegacy = [
  'ecom-bots',
  'ecom-dsh-bots',
  'ecom-ops',
  'ecom-dsh-ops',
  'ecom-memory',
  'ecom-dsh-memory',
  'ecom-creative',
  'ecom-dsh-creative',
  'ecom-core',
  'ecom-dsh-harness',
  'ecom-computer-use',
  'ecom-dsh-computer-use',
]
for (const legacy of forbiddenLegacy) {
  assert.ok(!dumpOut.includes(legacy), `Legacy custom harness entry must be removed: ${legacy}`)
  console.log(`  OK (absent): ${legacy}`)
}

console.log('\n=== 2. ecom-dsh-composio verification ===')
const composioMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-composio', 'src', 'index.js')).href
)
assert.equal(composioMod.name, 'ecom-composio')
const composioIcon = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-composio', 'icon.svg'),
  'utf8',
)
assert.ok(composioIcon.includes('#4F46E5'), 'Composio icon.svg must use the official #4F46E5 badge')
const composioClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-composio', 'src', 'client.js'),
  'utf8',
)
assert.ok(!composioClient.includes('#10b981'), 'Composio UI must not use green connected dot')

const composioMockState = { state: 'waiting-authorization', authorization: null, cancelledId: null, signedOut: false }
const mockMcpManager = {
  list() {
    return [
      {
        name: 'composio',
        configured: true,
        status:
          composioMockState.state === 'connected'
            ? { state: 'connected', toolCount: 12, connectedAt: Date.now() }
            : { state: 'waiting-authorization', reason: 'missing', lastError: 'Sign in required' },
        authorization: composioMockState.authorization,
      },
    ]
  },
  async startAuthorization(serverName) {
    assert.equal(serverName, 'composio')
    composioMockState.authorization = {
      id: 'att-1',
      phase: 'waiting-browser',
      authorizationUrl: 'https://connect.composio.dev/oauth/authorize?state=test',
    }
    return composioMockState.authorization
  },
  async cancelAuthorization(serverName, id) {
    assert.equal(serverName, 'composio')
    composioMockState.cancelledId = id
    composioMockState.authorization = { id, phase: 'cancelled' }
  },
  async signOut(serverName) {
    assert.equal(serverName, 'composio')
    composioMockState.signedOut = true
    composioMockState.state = 'waiting-authorization'
  },
}
const mockComposioCtx = { get: (svc) => (svc === 'mcpManager' ? mockMcpManager : undefined) }
const compStatus = await composioMod.handleComposioRpc('status', {}, { ctx: mockComposioCtx })
assert.equal(compStatus.ok, true)
assert.equal(compStatus.value.authMode, 'oauth')
const compStart = await composioMod.handleComposioRpc('startAuth', { openBrowser: false }, { ctx: mockComposioCtx })
assert.equal(compStart.ok, true)
assert.equal(compStart.value.authorization.phase, 'waiting-browser')
const compCancel = await composioMod.handleComposioRpc('cancelAuth', { id: 'att-1' }, { ctx: mockComposioCtx })
assert.equal(compCancel.ok, true)
assert.equal(composioMockState.cancelledId, 'att-1')
const compSignOut = await composioMod.handleComposioRpc('signOut', {}, { ctx: mockComposioCtx })
assert.equal(compSignOut.ok, true)
assert.equal(composioMockState.signedOut, true)
const compSkill = await composioMod.handleComposioRpc('skill', { slug: 'composio' }, { ctx: mockComposioCtx })
assert.equal(compSkill.ok, true)
assert.ok(compSkill.value.content.includes('COMPOSIO_SEARCH_SKILLS'))

const mockCallMcp = async (toolName, args) => {
  if (toolName === 'COMPOSIO_SEARCH_SKILLS') {
    return { content: [{ type: 'text', text: JSON.stringify({ skills: [{ slug: 'ad-audit', title: 'Ad Audit', summary: 'Test' }] }) }] }
  }
  if (toolName === 'COMPOSIO_USE_SKILL') {
    return { content: [{ type: 'text', text: JSON.stringify({ slug: args.slug, title: 'Ad Audit', summary: 'Test', markdown: '# Ad Audit\n\nStep 1.' }) }] }
  }
  throw new Error(`Unexpected tool: ${toolName}`)
}
const compSearch = await composioMod.handleComposioRpc('skills.search', { query: 'audit' }, { ctx: mockComposioCtx, callMcpTool: mockCallMcp })
assert.equal(compSearch.ok, true)
assert.equal(compSearch.value.skills.length, 1)
const compPull = await composioMod.handleComposioRpc('skills.pull', { slug: 'ad-audit' }, { ctx: mockComposioCtx, callMcpTool: mockCallMcp })
assert.equal(compPull.ok, true)
assert.ok(compPull.value.content.includes('# Ad Audit'))
console.log('  OK: Composio official icon, monochrome badge, OAuth RPCs, and skills search/pull passed')

console.log('\n=== 3. ecom-dsh-browser verification (Single Attached Main Browser) ===')
const browserMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'index.js')).href
)
const pacingMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'pacing.js')).href
)
assert.equal(browserMod.name, 'ecom-browser')
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'playwright-bridge.mjs')))

const browserClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'client.js'),
  'utf8',
)
assert.ok(!browserClient.includes('#10b981'), 'Browser UI must not use green dots')
assert.ok(browserClient.includes('Attach Main Browser'), 'Browser UI must feature Attach Main Browser')

const brTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-br-verify-'))
const cfgFile = path.join(brTmp, 'config.json')
const brStateFile = path.join(brTmp, 'pacing.json')
const brWs = path.join(brTmp, 'ws')
const brTempDir = path.join(brTmp, 'temp-upload')
const brDlDir = path.join(brTmp, 'downloads')
fs.mkdirSync(brWs, { recursive: true })
fs.mkdirSync(brTempDir, { recursive: true })
fs.mkdirSync(brDlDir, { recursive: true })
const prevCfgEnv = process.env.ECOM_BROWSER_CONFIG_FILE
const prevPortEnv = process.env.ECOM_BROWSER_PORT
process.env.ECOM_BROWSER_CONFIG_FILE = cfgFile
delete process.env.ECOM_BROWSER_PORT

try {
  assert.equal(browserMod.getBrowserPort({ configFile: cfgFile }), 9355)
  assert.throws(() => browserMod.validateBrowserPort(9344), /reserved/i)

  const savedExt = browserMod.saveAttachedBrowserConfig(
    { attached: true, mode: 'external', port: 9222 },
    { configFile: cfgFile },
  )
  assert.equal(savedExt.mode, 'external')
  assert.equal(browserMod.getBrowserPort({ configFile: cfgFile }), 9222)

  const reject9344 = await browserMod.handleBrowserRpc('attach', { mode: 'external', port: 9344 }, { configFile: cfgFile })
  assert.equal(reject9344.ok, false)

  const rejectDeadPort = await browserMod.handleBrowserRpc('attach', { mode: 'external', port: 65431 }, { configFile: cfgFile })
  assert.equal(rejectDeadPort.ok, false)

  browserMod.saveAttachedBrowserConfig(
    { attached: true, mode: 'external', port: 65431 },
    { configFile: cfgFile },
  )
  await assert.rejects(
    () => browserMod.ensureBrowser({ configFile: cfgFile }),
    /not running/i,
  )

  const resetCfg = browserMod.resetAttachedBrowserConfig({ configFile: cfgFile })
  assert.equal(resetCfg.mode, 'managed')
  assert.equal(resetCfg.port, 9355)
  assert.equal(resetCfg.attached, false)

  const browserTools = new Map()
  browserMod.apply({
    inject(deps, fn) {
      if (deps.includes('tools')) fn({ tools: { register: (t) => browserTools.set(t.name, t) } })
      if (deps.includes('systemPrompt')) fn({ effect: (s) => s(), systemPrompt: { section: () => () => {} } })
      if (deps.includes('connection') && deps.includes('webServer')) {
        fn({ connection: { rpc: { handle: () => {} } } })
      }
    },
  })
  for (const tn of [
    'browser_status',
    'browser_attach',
    'browser_ensure',
    'browser_open_setup',
    'browser_paced_action',
    'browser_pacing_cooldown',
    'browser_transfer_media',
  ]) {
    assert.ok(browserTools.has(tn), `Missing browser tool: ${tn}`)
  }

  // Pacing, cooldowns, human gate, and media transfer checks
  assert.equal(pacingMod.detectHumanGate('Google Flow ready').blocked, false)
  assert.equal(pacingMod.detectHumanGate('Please verify you are human (CAPTCHA)').kind, 'captcha')
  assert.equal(pacingMod.detectHumanGate('PUBLIC_ERROR_UNUSUAL_ACTIVITY').kind, 'rate_limit')
  const t0 = 1_700_100_000_000
  pacingMod.recordPacingEvent({ event: 'image', stateFile: brStateFile, now: t0 })
  assert.equal(pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 + 5_000 }).allowed, false)
  assert.equal(pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 + 13_000 }).allowed, true)
  const clickCalls = []
  const clickRes = await pacingMod.runPacedBrowserAction({
    port: 9355,
    action: 'click',
    target: '@e12',
    hoverFirst: true,
    rng: () => 0.2,
    sleepFn: async () => {},
    execFn: ({ args }) => {
      clickCalls.push(args)
      return { status: 0, stdout: 'ok', stderr: '' }
    },
  })
  assert.equal(clickRes.ok, true)
  assert.deepEqual(clickCalls, [['hover', '@e12'], ['click', '@e12']])

  const srcPng = path.join(brWs, 'ref.png')
  fs.writeFileSync(srcPng, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))
  const staged = pacingMod.stageUploadToTemp({ sourcePath: srcPng, workspaceRoot: brWs, tempDir: brTempDir })
  assert.equal(staged.kind, 'image')
  const cleaned = pacingMod.cleanupTempUploads({ tempPath: staged.tempPath, tempDir: brTempDir })
  assert.equal(cleaned.removedCount, 1)
  const dlPng = path.join(brDlDir, 'flow-shot.png')
  fs.writeFileSync(dlPng, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]))
  const ingested = await pacingMod.ingestDownloads({
    workspaceRoot: brWs,
    downloadsDir: brDlDir,
    folder: 'outputs/google-flow',
    move: true,
    waitForActiveDownloads: false,
  })
  assert.equal(ingested.ingestedCount, 1)
  console.log('  OK: Single Attached Main Browser, port 9344 block, browser_attach, pacing, and media transfer passed')
} finally {
  if (prevCfgEnv === undefined) delete process.env.ECOM_BROWSER_CONFIG_FILE
  else process.env.ECOM_BROWSER_CONFIG_FILE = prevCfgEnv
  if (prevPortEnv === undefined) delete process.env.ECOM_BROWSER_PORT
  else process.env.ECOM_BROWSER_PORT = prevPortEnv
  await fsp.rm(brTmp, { recursive: true, force: true })
}

console.log('\n=== 4. ecom-dsh-workflows verification ===')
const wfMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'index.js')).href
)
const wfCompiler = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'compiler.js')).href
)
assert.equal(wfMod.name, 'ecom-workflows')
const wfClientSrc = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'client.js'),
  'utf8',
)
assert.ok(!wfClientSrc.includes('/ecom-bots'), 'workflows client must NOT call /ecom-bots')
assert.ok(!wfClientSrc.includes('sidebar.session.action'), 'workflows client must NOT hijack sidebar.session.action')
assert.ok(wfClientSrc.includes("sidebar.panellist"), 'workflows client must register in native sidebar.panellist')

const wfTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-verify-'))
try {
  const starterRes = await wfMod.handleWorkflowsRpc('starter', { name: 'Verify Flow' }, wfTmp)
  assert.equal(starterRes.ok, true)
  const agyCompiled = wfCompiler.compileWorkflowBlueprint({
    id: 'agy-test',
    name: 'AGY Test',
    nodes: [
      { id: 't', type: 'trigger', title: 'Goal', x: 0, y: 0, config: {} },
      { id: 'g', type: 'antigravity', title: 'Neon Step', x: 260, y: 0, config: { agyModel: 'gemini-4-neon-high', agyMode: 'plan' } },
      { id: 'o', type: 'output', title: 'Done', x: 520, y: 0, config: {} },
    ],
    edges: [
      { id: 'e1', from: 't', to: 'g' },
      { id: 'e2', from: 'g', to: 'o' },
    ],
  })
  assert.equal(agyCompiled.ok, true)
  assert.ok(agyCompiled.markdown.includes('antigravity_run'))
  assert.ok(agyCompiled.markdown.includes('gemini-4-neon-high'))

  // Validate repo starter workflows
  for (const wfId of ['google-flow-media', 'research-to-action']) {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'workflows', wfId, 'workflow.json'), 'utf8'))
    const res = wfCompiler.compileWorkflowBlueprint(raw)
    assert.equal(res.ok, true, `Starter workflow ${wfId} failed compile: ${res.errors.join('; ')}`)
    console.log(`  OK: starter workflow ${wfId} (${res.nodeCount} nodes, ${res.stageCount} stages)`)
  }
} finally {
  await fsp.rm(wfTmp, { recursive: true, force: true })
}

console.log('\n=== 5. ecom-dsh-antigravity verification ===')
const agyMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-antigravity', 'src', 'index.js')).href
)
assert.equal(agyMod.name, 'ecom-antigravity')
assert.equal(agyMod.resolveAgyModel('neon'), 'gemini-4-neon-high')
assert.equal(agyMod.resolveAgyModel('carbon'), 'gemini-4-carbon-high')
assert.equal(agyMod.resolveAgyModel('orchestrator'), 'gemini-pro-orchestrator-neon')
const parsedModels = agyMod.parseAgyModelsOutput('Fetching...\ngemini-4-neon-high\tGemini 4 Neon (High)\n')
assert.equal(parsedModels.length, 1)
assert.equal(parsedModels[0].id, 'gemini-4-neon-high')
const parsedJson = agyMod.parseAgyJsonOutput('Warning: harmless\n{"conversation_id":"c-1","status":"SUCCESS","response":"Hello","duration_seconds":1.2,"num_turns":1}\n')
assert.equal(parsedJson.conversationId, 'c-1')
assert.equal(parsedJson.response, 'Hello')

const agyTools = new Map()
agyMod.apply({
  inject(deps, fn) {
    if (deps.includes('tools')) fn({ tools: { register: (t) => agyTools.set(t.name, t) } })
    if (deps.includes('systemPrompt')) fn({ effect: (s) => s(), systemPrompt: { section: () => () => {} } })
  },
})
for (const tn of ['antigravity_status', 'antigravity_models', 'antigravity_run']) {
  assert.ok(agyTools.has(tn), `Missing Antigravity tool: ${tn}`)
}
const liveAgy = agyMod.getAntigravityStatus()
console.log(
  `  OK: Antigravity bridge (installed=${liveAgy.installed}, signedIn=${liveAgy.signedIn}, models=${liveAgy.modelsCount})`,
)

// Mock run check
const mockRes = await agyMod.runAntigravityPrompt({
  prompt: 'ping',
  model: 'neon',
  mode: 'plan',
  binary: process.execPath,
  spawnFn: () => {
    const ee = new EventEmitter()
    ee.stdout = new EventEmitter()
    ee.stderr = new EventEmitter()
    ee.kill = () => {}
    process.nextTick(() => {
      ee.stdout.emit('data', JSON.stringify({ conversation_id: 'c-mock', status: 'SUCCESS', response: 'pong', duration_seconds: 0.4, num_turns: 1 }))
      ee.emit('close', 0)
    })
    return ee
  },
})
assert.equal(mockRes.response, 'pong')
assert.equal(mockRes.conversationId, 'c-mock')

console.log('\n=== 6. Plugin Market index.json validation ===')
const marketDirs = fs.readdirSync(pnpmDir).filter((d) => d.startsWith('@deepseek-ai+dsh-plugin-mar'))
let validatorEntry = null
for (const d of marketDirs) {
  const c = path.join(pnpmDir, d, 'node_modules', '@deepseek-ai', 'dsh-plugin-market-index', 'lib', 'index.js')
  if (fs.existsSync(c)) {
    validatorEntry = c
    break
  }
}
assert.ok(validatorEntry, 'Could not locate @deepseek-ai/dsh-plugin-market-index')
const { parseMarketIndex } = await import(pathToFileURL(validatorEntry).href)
const indexPath = path.join(ROOT_DIR, 'index.json')
assert.ok(fs.existsSync(indexPath), 'Missing root index.json (run pnpm run index:build)')
const indexJson = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
const parsedIndex = parseMarketIndex(indexJson, 'https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json')
assert.equal(parsedIndex.plugins.length, 4)

for (const spec of PLUGIN_SPECS) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, spec.dir, 'package.json'), 'utf8'))
  assert.ok(!pkg.scripts?.prepare, `${pkg.name} must not define a prepare script`)
  assert.ok(pkg.engines?.dsh, `${pkg.name} must declare engines.dsh`)
  assert.ok(fs.existsSync(path.join(ROOT_DIR, spec.dir, 'icon.svg')), `${pkg.name} must ship icon.svg`)
  const entry = parsedIndex.plugins.find((p) => p.name === pkg.name)
  assert.ok(entry, `index.json missing ${pkg.name}`)
  assert.equal(entry.versions[0].version, pkg.version, `Version mismatch for ${pkg.name}`)
  console.log(`  OK: ${pkg.name}@${pkg.version} valid in index.json`)
}

console.log('\n=== 7. UTF-8 em/en dash scan ===')
const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.json', '.yml', '.yaml', '.md', '.svg', '.css'])
const SKIP_DIRS = new Set(['node_modules', '.git', '.pnpm'])
const dashHits = []
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (entry.isFile() && SCAN_EXTS.has(path.extname(entry.name).toLowerCase())) {
      if (path.resolve(full) === path.resolve(path.join(ROOT_DIR, 'README.md'))) continue
      const content = fs.readFileSync(full, 'utf8')
      if (content.includes('\u2014') || content.includes('\u2013')) {
        dashHits.push(path.relative(ROOT_DIR, full))
      }
    }
  }
}
walk(ROOT_DIR)
assert.equal(dashHits.length, 0, `Found em/en dashes in: ${dashHits.join(', ')}`)
console.log('  OK: DASH_HITS=0 across all tracked source files')

console.log('\nALL VERIFICATIONS PASSED!')
