import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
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
  { dir: 'packages/ecom-plugin-codex', pkgName: 'ecom-dsh-codex' },
  { dir: 'packages/ecom-plugin-themes', pkgName: 'ecom-dsh-themes' },
  { dir: 'packages/ecom-plugin-compaction', pkgName: 'ecom-dsh-compaction' },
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

console.log('=== 1. dump-config assertions (7 standalone plugins only) ===')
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
  'mcp-server-chrome-devtools',
  'chrome-devtools-bridge.mjs',
  'ecom-browser',
  'ecom-browser-skills',
  'ecom-workflows',
  'mcp-server-ecom-workflows',
  'mcp-server.mjs',
  'ecom-workflows-skills',
  'ecom-antigravity',
  'ecom-antigravity-skills',
  'ecom-codex',
  'ecom-codex-skills',
  'ecom-themes',
  'ecom-compaction',
  'ecom-compaction-skills',
  'dsh-plugin',
  'dsh-plugin-upgrader',
  'toolLoading: on-demand',
]
for (const needle of requiredNeedles) {
  assert.ok(dumpOut.includes(needle), `Missing required dump-config entry: ${needle}`)
  console.log(`  OK: ${needle}`)
}

assert.ok(!dumpOut.includes('--headless'), 'mcp-server-chrome-devtools must NOT use --headless')
assert.ok(!dumpOut.includes('--autoConnect'), 'mcp-server-chrome-devtools must NOT use --autoConnect')
assert.ok(!dumpOut.includes('playwright-bridge'), 'Legacy playwright-bridge must be removed')
console.log('  OK: chrome-devtools-bridge attaches via --browserUrl (no --headless, no --autoConnect)')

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
}
assert.ok(dumpOut.includes('danger-full-access'), 'dsh dump-config must include danger-full-access preset')
assert.ok(dumpOut.includes('policy: never') || dumpOut.includes("policy: !!js"), 'approval policy must resolve cleanly for full access')
console.log('  OK: danger-full-access default configured')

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
assert.equal((await composioMod.handleComposioRpc('status', {}, { ctx: mockComposioCtx })).ok, true)
assert.equal((await composioMod.handleComposioRpc('startAuth', { openBrowser: false }, { ctx: mockComposioCtx })).ok, true)
assert.equal((await composioMod.handleComposioRpc('cancelAuth', { id: 'att-1' }, { ctx: mockComposioCtx })).ok, true)
assert.equal((await composioMod.handleComposioRpc('signOut', {}, { ctx: mockComposioCtx })).ok, true)
console.log('  OK: Composio official icon, monochrome badge, and OAuth RPCs passed')

console.log('\n=== 3. ecom-dsh-browser verification (Multi-Instance Browser Manager) ===')
const browserMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'index.js')).href
)
const pacingMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'pacing.js')).href
)
assert.equal(browserMod.name, 'ecom-browser')
const cdtBridgePath = path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'chrome-devtools-bridge.mjs')
const oldPwBridgePath = path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'playwright-bridge.mjs')
assert.ok(fs.existsSync(cdtBridgePath), 'Missing src/chrome-devtools-bridge.mjs')
assert.ok(!fs.existsSync(oldPwBridgePath), 'Legacy src/playwright-bridge.mjs must be removed')
const cdtBridgeSrc = fs.readFileSync(cdtBridgePath, 'utf8')
assert.ok(cdtBridgeSrc.includes('--browserUrl='), 'chrome-devtools-bridge must pass --browserUrl=')
assert.ok(cdtBridgeSrc.includes('--redactNetworkHeaders'), 'chrome-devtools-bridge must pass --redactNetworkHeaders')
assert.ok(cdtBridgeSrc.includes('--instance'), 'chrome-devtools-bridge must support --instance arg')
assert.ok(!cdtBridgeSrc.includes('--autoConnect'), 'chrome-devtools-bridge must NOT use --autoConnect')
assert.ok(!cdtBridgeSrc.includes('--headless'), 'chrome-devtools-bridge must NOT use --headless')
assert.ok(!cdtBridgeSrc.includes('ensureBrowser'), 'chrome-devtools-bridge must stay lazy and not force-launch Chrome on boot')
const browserClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'client.js'),
  'utf8',
)
assert.ok(!browserClient.includes('#10b981'), 'Browser UI must not use green dots')
assert.ok(browserClient.includes('Browser Instances'), 'Browser UI must feature Browser Instances manager')
assert.ok(browserClient.includes('+ New Instance'), 'Browser UI must include + New Instance button')
assert.ok(browserClient.includes('conversation.input.left'), 'Browser UI must register chat composer slot')
assert.ok(browserClient.includes('ecom-browser-picker'), 'Browser UI must register ecom-browser-picker')

const brTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-br-verify-'))
const cfgFile = path.join(brTmp, 'config.json')
const pacingFile = path.join(brTmp, 'pacing.json')
const prevCfgEnv = process.env.ECOM_BROWSER_CONFIG_FILE
const prevPaceEnv = process.env.ECOM_BROWSER_PACING_FILE
process.env.ECOM_BROWSER_CONFIG_FILE = cfgFile
process.env.ECOM_BROWSER_PACING_FILE = pacingFile
try {
  // 1) Legacy v1 config lossless migration
  await fsp.writeFile(
    cfgFile,
    JSON.stringify({
      attached: true,
      mode: 'managed',
      port: 9355,
      profileDir: path.join(brTmp, 'legacy-profile'),
      label: 'Legacy Main Browser',
      attachedAt: '2026-12-01T00:00:00.000Z',
    }),
    'utf8',
  )
  const migratedStore = browserMod.readBrowserStore({ configFile: cfgFile })
  assert.equal(migratedStore.schemaVersion, 2)
  assert.equal(migratedStore.defaultInstanceId, 'main')
  assert.equal(migratedStore.instances.length, 1)
  assert.equal(migratedStore.instances[0].name, 'Legacy Main Browser')
  assert.equal(migratedStore.instances[0].profileDir, path.join(brTmp, 'legacy-profile'))
  assert.equal(browserMod.getBrowserPort({ configFile: cfgFile }), 9355)

  // 2) Reserved Hustle Dojo ports 9344-9350 strictly blocked
  for (const rPort of [9344, 9346, 9347, 9348, 9350]) {
    assert.throws(() => browserMod.validateBrowserPort(rPort), /reserved/i)
    const rejAttach = await browserMod.handleBrowserRpc('attach', { mode: 'external', port: rPort }, { configFile: cfgFile })
    assert.equal(rejAttach.ok, false)
    const rejCreate = await browserMod.handleBrowserRpc('instances.create', { name: 'Bad', mode: 'managed', port: rPort }, { configFile: cfgFile })
    assert.equal(rejCreate.ok, false)
  }

  // 3) Create 3 isolated instances + dynamic zero-restart mcpManager registration
  const regCalls = []
  const disposedNames = []
  const mockBrMcpManager = {
    register(serverName, entry) {
      regCalls.push({ serverName, entry })
      return () => disposedNames.push(serverName)
    },
  }
  const brRegMap = new Map()
  const syncHelper = (cf = cfgFile) =>
    browserMod.syncInstanceMcpServers({
      mcpManager: mockBrMcpManager,
      registryMap: brRegMap,
      configFile: cf,
    })

  const c1 = await browserMod.handleBrowserRpc('instances.create', { name: 'Flow 1', mode: 'managed', launch: false }, { configFile: cfgFile, syncMcp: syncHelper })
  const c2 = await browserMod.handleBrowserRpc('instances.create', { name: 'Flow 2', mode: 'managed', launch: false }, { configFile: cfgFile, syncMcp: syncHelper })
  const c3 = await browserMod.handleBrowserRpc('instances.create', { name: 'Research', mode: 'managed', launch: false }, { configFile: cfgFile, syncMcp: syncHelper })
  assert.equal(c1.ok, true)
  assert.equal(c2.ok, true)
  assert.equal(c3.ok, true)
  assert.equal(c1.value.instance.port, 9356)
  assert.equal(c2.value.instance.port, 9357)
  assert.equal(c3.value.instance.port, 9358)
  assert.equal(c1.value.instance.mcpServerName, 'chrome-devtools-flow-1')
  assert.equal(c2.value.instance.mcpServerName, 'chrome-devtools-flow-2')
  assert.equal(c3.value.instance.mcpServerName, 'chrome-devtools-research')
  assert.ok(c1.value.instance.profileDir.includes('browser-instances'))
  assert.notEqual(c1.value.instance.profileDir, c2.value.instance.profileDir)
  assert.deepEqual(
    regCalls.map((r) => r.serverName),
    ['chrome-devtools-flow-1', 'chrome-devtools-flow-2', 'chrome-devtools-research'],
    'Dynamic registration must register only non-main instances and never duplicate chrome-devtools',
  )

  // 4) Per-chat session pinning, claim, unbind, and per-session system prompt context
  const bindA = await browserMod.handleBrowserRpc('session.bind', { sessionId: 'chat-a', instanceId: 'flow-1' }, { configFile: cfgFile })
  assert.equal(bindA.ok, true)
  const claimB = await browserMod.handleBrowserRpc('session.claim', { sessionId: 'chat-b' }, { configFile: cfgFile })
  assert.equal(claimB.ok, true)
  assert.notEqual(claimB.value.binding.resolved.id, 'flow-1', 'Claim must pick an unbound instance')
  const ctxA = browserMod.buildSessionBrowserContextText('chat-a', { configFile: cfgFile })
  const ctxB = browserMod.buildSessionBrowserContextText('chat-b', { configFile: cfgFile })
  assert.ok(ctxA.includes('mcp__chrome-devtools-flow-1__load_tools'))
  assert.ok(ctxA.includes('9356'))
  assert.ok(ctxB.includes(`mcp__${claimB.value.binding.resolved.mcpServerName}__load_tools`))
  const unbindB = await browserMod.handleBrowserRpc('session.unbind', { sessionId: 'chat-b' }, { configFile: cfgFile })
  assert.equal(unbindB.ok, true)
  assert.equal(unbindB.value.binding.isExplicit, false)

  // 5) Rename, setDefault, delete refusal on main, delete disposes dynamic MCP
  const ren = await browserMod.handleBrowserRpc('instances.rename', { instanceId: 'flow-2', name: 'Flow Studio 2' }, { configFile: cfgFile })
  assert.equal(ren.ok, true)
  assert.equal(ren.value.instance.name, 'Flow Studio 2')
  const defRes = await browserMod.handleBrowserRpc('instances.setDefault', { instanceId: 'research' }, { configFile: cfgFile })
  assert.equal(defRes.ok, true)
  assert.equal(defRes.value.defaultInstanceId, 'research')
  const delMain = await browserMod.handleBrowserRpc('instances.delete', { instanceId: 'main' }, { configFile: cfgFile, syncMcp: syncHelper })
  assert.equal(delMain.ok, false)
  const delRes = await browserMod.handleBrowserRpc('instances.delete', { instanceId: 'research' }, { configFile: cfgFile, syncMcp: syncHelper })
  assert.equal(delRes.ok, true)
  assert.ok(disposedNames.includes('chrome-devtools-research'), 'Deleting an instance must dispose its dynamic MCP server')
  assert.equal(browserMod.readBrowserStore({ configFile: cfgFile }).defaultInstanceId, 'main')

  // 6) Independent pacing cooldown slots per instance
  const cdRec = await browserMod.handleBrowserRpc('cooldown', { instanceId: 'flow-1', action: 'record', event: 'video_draft' }, { configFile: cfgFile })
  assert.equal(cdRec.ok, true)
  const cd1 = await browserMod.handleBrowserRpc('cooldown', { instanceId: 'flow-1', action: 'check', targetAction: 'video_draft' }, { configFile: cfgFile })
  const cd2 = await browserMod.handleBrowserRpc('cooldown', { instanceId: 'flow-2', action: 'check', targetAction: 'video_draft' }, { configFile: cfgFile })
  assert.equal(cd1.value.allowed, false, 'flow-1 must cool down after video_draft')
  assert.equal(cd2.value.allowed, true, 'flow-2 must remain independent and ready')

  assert.equal(pacingMod.detectHumanGate('Google Flow ready').blocked, false)
  assert.equal(pacingMod.detectHumanGate('Please verify you are human (CAPTCHA)').kind, 'captcha')
  console.log('  OK: Multi-instance store migration, reserved ports 9344-9350, sequential ports, dynamic MCP sync/dispose, per-chat pinning, and independent cooldowns passed')
} finally {
  if (prevCfgEnv === undefined) delete process.env.ECOM_BROWSER_CONFIG_FILE
  else process.env.ECOM_BROWSER_CONFIG_FILE = prevCfgEnv
  if (prevPaceEnv === undefined) delete process.env.ECOM_BROWSER_PACING_FILE
  else process.env.ECOM_BROWSER_PACING_FILE = prevPaceEnv
  await fsp.rm(brTmp, { recursive: true, force: true })
}

console.log('\n=== 4. ecom-dsh-workflows verification (with Codex + Antigravity nodes) ===')
const wfMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'index.js')).href
)
const wfCompiler = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'compiler.js')).href
)
assert.equal(wfMod.name, 'ecom-workflows')
const wfSkillPath = path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'skills', 'run-workflows', 'SKILL.md')
assert.ok(fs.existsSync(wfSkillPath), 'Missing run-workflows SKILL.md')
const wfSkillText = fs.readFileSync(wfSkillPath, 'utf8')
assert.ok(!wfSkillText.includes('\u2014') && !wfSkillText.includes('\u2013'), 'run-workflows SKILL.md must not contain em/en dashes')
const selfImpPath = path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'skills', 'self-improve', 'SKILL.md')
assert.ok(fs.existsSync(selfImpPath), 'Missing self-improve SKILL.md')
const selfImpText = fs.readFileSync(selfImpPath, 'utf8')
assert.ok(!selfImpText.includes('\u2014') && !selfImpText.includes('\u2013'), 'self-improve SKILL.md must not contain em/en dashes')
assert.ok(wfCompiler.NODE_TYPE_META.codex, 'Workflow compiler must declare codex node')
const comboCompiled = wfCompiler.compileWorkflowBlueprint({
  id: 'combo-test',
  name: 'AGY + Codex Test',
  nodes: [
    { id: 't', type: 'trigger', title: 'Goal', x: 0, y: 0, config: {} },
    { id: 'g', type: 'antigravity', title: 'Neon Plan', x: 260, y: 0, config: { agyModel: 'gemini-4-neon-high', agyMode: 'plan' } },
    { id: 'x', type: 'codex', title: 'Codex Review', x: 520, y: 0, config: { codexTaskType: 'review', codexSandbox: 'read-only' } },
    { id: 'o', type: 'output', title: 'Done', x: 780, y: 0, config: {} },
  ],
  edges: [
    { id: 'e1', from: 't', to: 'g' },
    { id: 'e2', from: 'g', to: 'x' },
    { id: 'e3', from: 'x', to: 'o' },
  ],
})
assert.equal(comboCompiled.ok, true)
assert.ok(comboCompiled.markdown.includes('antigravity_run'))
assert.ok(comboCompiled.markdown.includes('codex_review'))
const geminiSkillPath = path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'skills', 'gemini-web-deep-research', 'SKILL.md')
assert.ok(fs.existsSync(geminiSkillPath), 'Missing gemini-web-deep-research SKILL.md')
const geminiSkillText = fs.readFileSync(geminiSkillPath, 'utf8')
assert.ok(!geminiSkillText.includes('\u2014') && !geminiSkillText.includes('\u2013'), 'gemini-web-deep-research SKILL.md must not contain em/en dashes')
const metaSkillPath = path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'skills', 'meta-ads-evaluate', 'SKILL.md')
assert.ok(fs.existsSync(metaSkillPath), 'Missing meta-ads-evaluate SKILL.md')
const metaSkillText = fs.readFileSync(metaSkillPath, 'utf8')
assert.ok(!metaSkillText.includes('\u2014') && !metaSkillText.includes('\u2013'), 'meta-ads-evaluate SKILL.md must not contain em/en dashes')
const ldSkillPath = path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'skills', 'deep-research-learning-doc', 'SKILL.md')
assert.ok(fs.existsSync(ldSkillPath), 'Missing deep-research-learning-doc SKILL.md')
const ldSkillText = fs.readFileSync(ldSkillPath, 'utf8')
assert.ok(!ldSkillText.includes('\u2014') && !ldSkillText.includes('\u2013'), 'deep-research-learning-doc SKILL.md must not contain em/en dashes')
const ttSkillPath = path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'skills', 'trendtrack-swipe-clone-1to1', 'SKILL.md')
assert.ok(fs.existsSync(ttSkillPath), 'Missing trendtrack-swipe-clone-1to1 SKILL.md')
const ttSkillText = fs.readFileSync(ttSkillPath, 'utf8')
assert.ok(!ttSkillText.includes('\u2014') && !ttSkillText.includes('\u2013'), 'trendtrack-swipe-clone-1to1 SKILL.md must not contain em/en dashes')
for (const wfId of ['google-flow-media', 'research-to-action', 'daily-meta-shopify-ops', 'pure-code-video-opuscar', 'gemini-web-deep-research', 'meta-ads-evaluate', 'deep-research-learning-doc', 'trendtrack-swipe-clone-1to1']) {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'workflows', wfId, 'workflow.json'), 'utf8'))
  const res = wfCompiler.compileWorkflowBlueprint(raw)
  assert.equal(res.ok, true, `Starter workflow ${wfId} failed compile`)
  assert.equal(res.warnings.length, 0, `Workflow ${wfId} has warnings: ${res.warnings.join('; ')}`)
  assert.ok(res.inventory.plugins.length > 0, `${wfId} must declare plugins`)
  assert.ok(res.inventory.skills.length > 0, `${wfId} must declare skills`)
  assert.ok(res.inventory.tools.length > 0, `${wfId} must declare tools`)
  assert.ok(res.inventory.hardRules.length > 0, `${wfId} must declare hardRules`)
  const bpPath = path.join(ROOT_DIR, 'workflows', wfId, 'BLUEPRINT.md')
  assert.ok(fs.existsSync(bpPath), `Missing auto-generated ${bpPath}`)
  const bpText = fs.readFileSync(bpPath, 'utf8')
  assert.ok(bpText.includes('## Blueprint Stack & Capabilities'), `${wfId} BLUEPRINT.md missing stack table`)
  assert.ok(bpText.includes('## Non-Negotiable Hard Rules'), `${wfId} BLUEPRINT.md missing hard rules`)
}
const opsRaw = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'workflows', 'daily-meta-shopify-ops', 'workflow.json'), 'utf8'))
const opsCompiled = wfCompiler.compileWorkflowBlueprint(opsRaw)
assert.ok(opsCompiled.inventory.validators.length > 0, 'daily-meta-shopify-ops must declare validator scripts')
assert.ok(opsCompiled.inventory.parallelStages.length >= 1, 'daily-meta-shopify-ops must expose parallel stage')

const wfStore = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'store.js')).href
)
const wfTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-verify-'))
try {
  const savedTmp = wfStore.saveWorkflow(wfTmp, {
    id: 'blueprint-roundtrip',
    name: 'Blueprint Roundtrip Test',
    plugins: ['ecom-dsh-codex'],
    skills: ['composio'],
    memory: ['dsh-mnemon'],
    hardRules: ['Never skip tests.'],
    parallelStrategy: 'Single lane test.',
    nodes: [
      {
        id: 'codex-step',
        type: 'codex',
        title: 'Codex Step',
        config: {
          plugins: ['ecom-dsh-codex'],
          skills: ['composio'],
          tools: ['codex_review'],
          memory: ['dsh-mnemon'],
          hardRules: ['Check diff thoroughly.'],
          subagentRole: 'Reviewer',
          codexTaskType: 'review',
          codexSandbox: 'read-only',
        },
      },
    ],
    edges: [],
  })
  assert.deepEqual(savedTmp.plugins, ['ecom-dsh-codex'])
  assert.deepEqual(savedTmp.nodes[0].config.tools, ['codex_review'])
  assert.equal(savedTmp.nodes[0].config.subagentRole, 'Reviewer')
  assert.equal(savedTmp.nodes[0].config.codexTaskType, 'review')
  assert.equal(savedTmp.nodes[0].config.codexSandbox, 'read-only')
  assert.ok(fs.existsSync(path.join(wfTmp, 'workflows', 'blueprint-roundtrip', 'BLUEPRINT.md')), 'saveWorkflow must write BLUEPRINT.md')
} finally {
  await fsp.rm(wfTmp, { recursive: true, force: true })
}

// End-to-end deterministic pipeline engine tests (real parallel fan-out, real validator script auto-retry, approval pause/resume, hard halt).
const wfEngine = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'engine.js')).href
)
const engTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-eng-'))
const engEvoTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-eng-evo-'))
const prevEvoEnv = process.env.ECOM_WORKFLOWS_EVOLVE_DIR
process.env.ECOM_WORKFLOWS_EVOLVE_DIR = engEvoTmp
try {
  const srcOpsDir = path.join(ROOT_DIR, 'workflows', 'daily-meta-shopify-ops')
  const dstOpsDir = path.join(engTmp, 'workflows', 'daily-meta-shopify-ops')
  await fsp.mkdir(dstOpsDir, { recursive: true })
  await fsp.cp(srcOpsDir, dstOpsDir, { recursive: true })

  let inFlight = 0
  let maxConcurrent = 0
  let diagAttempts = 0
  const calledNodes = []
  const runDate = '2026-12-29'
  const reportFile = path.join(engTmp, 'outputs', 'daily-ops', runDate, 'report.json')

  const makeReport = (mer) =>
    JSON.stringify({
      store: 'demo',
      dateWindow: 'yesterday',
      timezone: 'America/Chicago',
      currency: 'USD',
      generatedAt: '2026-12-30T14:00:00Z',
      shopify: { dateRange: { start: runDate, end: runDate }, netSales: 1200, orders: 20, aov: 60 },
      metaAds: { dateRange: { start: runDate, end: runDate }, totalSpend: 400, purchases: 10, purchaseValue: 1000, reportedRoas: 2.5, cpa: 40 },
      blended: { mer },
      campaigns: [{ id: 'c1', name: 'Broad', status: 'ACTIVE', spend: 400 }],
      proposedActions: [{ targetType: 'campaign', targetId: 'c1', targetName: 'Broad', action: 'increase_budget', currentValue: 400, proposedValue: 480, reason: 'Winner', requiresApproval: true }],
    })

  const pausedRun = await wfEngine.executeWorkflowPipeline({
    root: engTmp,
    workflowId: 'daily-meta-shopify-ops',
    task: 'Run daily ops check',
    vars: { date: runDate },
    maxValidatorRetries: 2,
    stepExecutor: async ({ node, retryFeedback }) => {
      calledNodes.push(node.id)
      inFlight += 1
      if (inFlight > maxConcurrent) maxConcurrent = inFlight
      try {
        if (node.id === 'pull-shopify' || node.id === 'pull-meta-ads') {
          await new Promise((r) => setTimeout(r, 40))
          return { ok: true, summary: `Pulled ${node.id}` }
        }
        if (node.id === 'neon-diagnosis') {
          diagAttempts += 1
          await fsp.mkdir(path.dirname(reportFile), { recursive: true })
          if (diagAttempts === 1) {
            await fsp.writeFile(reportFile, makeReport(9.9), 'utf8')
            return { ok: true, summary: 'Drafted initial report' }
          }
          assert.ok(retryFeedback.includes('blended.mer'), 'Auto-retry must pass real validator error feedback')
          await fsp.writeFile(reportFile, makeReport(3.0), 'utf8')
          return { ok: true, summary: 'Repaired MER math' }
        }
        return { ok: true, summary: `Done ${node.id}` }
      } finally {
        inFlight -= 1
      }
    },
  })

  assert.ok(maxConcurrent >= 2, `Stage 2 must run in parallel via Promise.all (maxConcurrent=${maxConcurrent})`)
  assert.equal(diagAttempts, 2, 'Validator failure must trigger automatic repair retry on neon-diagnosis')
  assert.equal(pausedRun.nodes['validate-ops-math'].status, 'passed')
  assert.equal(pausedRun.nodes['validate-ops-math'].attempts, 2)
  assert.equal(pausedRun.status, 'waiting_approval', 'Engine must mechanically pause at approval gate')
  assert.equal(pausedRun.pausedAtNodeId, 'approve-ad-edits')
  assert.equal(pausedRun.nodes['apply-and-verify-edits'].status, 'pending', 'Live writes must stay pending before approval')
  assert.ok(!calledNodes.includes('apply-and-verify-edits'))

  const resumedRun = await wfEngine.resumeWorkflowRun({
    root: engTmp,
    workflowId: 'daily-meta-shopify-ops',
    runId: pausedRun.runId,
    decision: 'approve',
    note: 'Approve campaign c1',
    stepExecutor: async ({ node }) => {
      calledNodes.push(node.id)
      return { ok: true, summary: `Applied ${node.id}` }
    },
  })
  assert.equal(resumedRun.status, 'completed')
  assert.equal(resumedRun.nodes['apply-and-verify-edits'].status, 'passed')
  assert.equal(resumedRun.nodes['deliver-ops-brief'].status, 'passed')

  // Hard halt when validator keeps failing past maxValidatorRetries.
  const haltedRun = await wfEngine.executeWorkflowPipeline({
    root: engTmp,
    workflowId: 'daily-meta-shopify-ops',
    task: 'Test hard halt',
    vars: { date: runDate },
    maxValidatorRetries: 1,
    stepExecutor: async ({ node }) => {
      if (node.id === 'neon-diagnosis') {
        await fsp.mkdir(path.dirname(reportFile), { recursive: true })
        await fsp.writeFile(reportFile, makeReport(9.9), 'utf8')
      }
      return { ok: true, summary: `Ran ${node.id}` }
    },
  })
  assert.equal(haltedRun.status, 'failed')
  assert.equal(haltedRun.nodes['validate-ops-math'].status, 'failed')
  assert.equal(haltedRun.nodes['approve-ad-edits'].status, 'blocked')
  assert.equal(haltedRun.nodes['apply-and-verify-edits'].status, 'blocked')

  // CLI --dry-run check.
  const dryRes = runNodeScriptOrExit(
    path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'run-pipeline.mjs'),
    ['daily-meta-shopify-ops', '--dry-run'],
    { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
  )
  assert.ok(dryRes.stdout.includes('PARALLEL Promise.all x2'), 'CLI dry-run must show parallel stage')
  assert.ok(dryRes.stdout.includes('HARD APPROVAL PAUSE'), 'CLI dry-run must show approval gate')
} finally {
  if (prevEvoEnv === undefined) delete process.env.ECOM_WORKFLOWS_EVOLVE_DIR
  else process.env.ECOM_WORKFLOWS_EVOLVE_DIR = prevEvoEnv
  await fsp.rm(engTmp, { recursive: true, force: true })
  await fsp.rm(engEvoTmp, { recursive: true, force: true })
}
const { validateOpsReport } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'daily-meta-shopify-ops', 'validate-ops-report.mjs')).href
)
const validOps = validateOpsReport(
  JSON.stringify({
    store: 'demo-store',
    dateWindow: 'yesterday',
    timezone: 'America/Chicago',
    currency: 'USD',
    generatedAt: '2026-12-30T14:00:00Z',
    shopify: { dateRange: { start: '2026-12-29', end: '2026-12-29' }, netSales: 1200, orders: 20, aov: 60 },
    metaAds: {
      dateRange: { start: '2026-12-29', end: '2026-12-29' },
      totalSpend: 400,
      purchases: 10,
      purchaseValue: 1000,
      reportedRoas: 2.5,
      cpa: 40,
    },
    blended: { mer: 3.0 },
    campaigns: [
      { id: 'c1', name: 'Prospecting Broad', status: 'ACTIVE', spend: 250 },
      { id: 'c2', name: 'Retargeting Dynamic', status: 'ACTIVE', spend: 150 },
    ],
    proposedActions: [
      {
        targetType: 'campaign',
        targetId: 'c1',
        targetName: 'Prospecting Broad',
        action: 'increase_budget',
        currentValue: 250,
        proposedValue: 300,
        reason: 'Blended MER 3.0x above target.',
        requiresApproval: true,
      },
    ],
  }),
)
assert.equal(validOps.ok, true, `Valid ops report failed: ${validOps.errors.join('; ')}`)
const badOps = validateOpsReport(
  JSON.stringify({
    store: 'demo-store',
    dateWindow: 'yesterday',
    timezone: 'America/Chicago',
    currency: 'USD',
    generatedAt: '2026-12-30T14:00:00Z',
    shopify: { dateRange: { start: '2026-12-28', end: '2026-12-29' }, netSales: 1200, orders: 20, aov: 60 },
    metaAds: {
      dateRange: { start: '2026-12-29', end: '2026-12-29' },
      totalSpend: 400,
      purchases: 10,
      purchaseValue: 1000,
      reportedRoas: 2.5,
      cpa: 40,
    },
    blended: { mer: 9.9 },
    campaigns: [{ id: 'c1', name: 'Leak shpat_1234567890abcdef', status: 'ACTIVE', spend: 400 }],
    proposedActions: [
      {
        targetType: 'campaign',
        targetId: 'c1',
        targetName: 'Prospecting',
        action: 'pause',
        currentValue: 'ACTIVE',
        proposedValue: 'PAUSED',
        reason: 'High CPA',
        requiresApproval: false,
      },
    ],
  }),
)
assert.equal(badOps.ok, false, 'Bad ops report must fail validation')
assert.ok(badOps.errors.some((e) => e.includes('mismatch') && e.includes('start')), 'Must catch date start mismatch')
assert.ok(badOps.errors.some((e) => e.includes('blended.mer')), 'Must catch wrong MER math')
assert.ok(badOps.errors.some((e) => e.includes('Shopify token')), 'Must catch leaked shpat_ token')
assert.ok(badOps.errors.some((e) => e.includes('requiresApproval')), 'Must catch live write missing requiresApproval')

const { validateRenderResult } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'pure-code-video-opuscar', 'validate-render.mjs')).href
)
const validRender = validateRenderResult({
  filePath: 'outputs/opuscar/teardown/final.mp4',
  sizeBytes: 250_000,
  headerHex: '000000206674797069736f6d00000200',
  probe: {
    streams: [{ codec_type: 'video', width: 720, height: 1280, duration: '12.0' }],
    format: { duration: '12.0' },
  },
  expectedRatio: '9:16',
  minSeconds: 3,
})
assert.equal(validRender.ok, true, `Valid render failed: ${validRender.errors.join('; ')}`)
const badRender = validateRenderResult({
  filePath: 'outputs/opuscar/teardown/bad.mp4',
  sizeBytes: 250_000,
  headerHex: 'deadbeefcafebabe0000000000000000',
  probe: {
    streams: [{ codec_type: 'video', width: 1920, height: 1080, duration: '12.0' }],
    format: { duration: '12.0' },
  },
  expectedRatio: '9:16',
  minSeconds: 3,
})
assert.equal(badRender.ok, false, 'Bad render must fail validation')
assert.ok(badRender.errors.some((e) => e.includes('ftyp')), 'Must catch invalid MP4 magic header')
assert.ok(badRender.errors.some((e) => e.includes('Aspect ratio')), 'Must catch aspect ratio mismatch')

// Gemini Web Deep Research validator + E2E retry isolation test
const { validateResearchOutput } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'gemini-web-deep-research', 'validate-research.mjs')).href
)
const longBodyWords = Array.from({ length: 640 }, (_, i) => `finding${i}`).join(' ')
const validRawMd = `# Deep Research Report\n\n## Executive Overview\n\n${longBodyWords}\n\n## Primary Sources\n\nSee https://example.org/study-1 and https://example.com/report-2.\n`
const validSourcesJson = JSON.stringify({
  topic: 'Customer sleep mask pain points',
  date: '2026-12-30',
  geminiChatUrl: 'https://gemini.google.com/app/abc123def456',
  wordCount: 655,
  sources: [
    { title: 'Sleep Study', url: 'https://example.org/study-1' },
    { title: 'Consumer Report', url: 'https://example.com/report-2' },
    { title: 'Ergonomics Note', url: 'https://example.net/note-3' },
  ],
})
const validSummaryWords = Array.from({ length: 85 }, (_, i) => `insight${i}`).join(' ')
const validSummaryMd = `# Executive Summary\n\n## Key Takeaways\n\n${validSummaryWords} verified via https://example.org/study-1 for buyer angle clarity.\n`
const validResearch = validateResearchOutput({
  dirPath: 'outputs/gemini-deep-research/2026-12-30-demo',
  rawMarkdown: validRawMd,
  sourcesJsonText: validSourcesJson,
  summaryMarkdown: validSummaryMd,
})
assert.equal(validResearch.ok, true, `Valid research failed: ${validResearch.errors.join('; ')}`)
assert.ok(validResearch.summary.rawWordCount >= 600)
assert.equal(validResearch.summary.uniqueSourceCount, 3)

const badResearch = validateResearchOutput({
  dirPath: 'outputs/gemini-deep-research/bad',
  rawMarkdown: '# Too Short\n\nSomething went wrong while generating with AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456.\n',
  sourcesJsonText: JSON.stringify({
    topic: 'Bad test',
    date: '2026-12-30',
    geminiChatUrl: 'https://example.com/not-gemini?token=secret123',
    wordCount: 10,
    sources: [
      { title: 'Self Link', url: 'https://gemini.google.com/app/xyz' },
      { title: 'One Real', url: 'https://example.org/only-one' },
      { title: 'Local', url: 'http://127.0.0.1:3080/x' },
    ],
  }),
  summaryMarkdown: '# Brief\n\nShort summary \u2014 no citations.\n',
})
assert.equal(badResearch.ok, false, 'Bad research output must fail validation')
assert.ok(badResearch.errors.some((e) => e.includes('word count is too low') && e.includes('raw-report.md')), 'Must catch low raw word count')
assert.ok(badResearch.errors.some((e) => e.includes('geminiChatUrl')), 'Must catch invalid geminiChatUrl')
assert.ok(badResearch.errors.some((e) => e.includes('unique external')), 'Must catch too few external sources after filtering self-links')
assert.ok(badResearch.errors.some((e) => e.includes('em dash or en dash')), 'Must catch em/en dash in summary.md')
assert.ok(badResearch.errors.some((e) => e.includes('Google API key')), 'Must catch leaked AIza key')
assert.ok(badResearch.errors.some((e) => e.includes('Session token query')), 'Must catch leaked ?token=')
assert.ok(badResearch.errors.some((e) => e.includes('Something went wrong')), 'Must catch Gemini error string')

const grTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-gemini-'))
try {
  const srcGrDir = path.join(ROOT_DIR, 'workflows', 'gemini-web-deep-research')
  const dstGrDir = path.join(grTmp, 'workflows', 'gemini-web-deep-research')
  await fsp.mkdir(dstGrDir, { recursive: true })
  await fsp.cp(srcGrDir, dstGrDir, { recursive: true })

  const grDate = '2026-12-30'
  const grSlug = 'sleep-mask'
  const grOutDir = path.join(grTmp, 'outputs', 'gemini-deep-research', `${grDate}-${grSlug}`)
  let runDeepCount = 0
  let extractCount = 0

  const grRun = await wfEngine.executeWorkflowPipeline({
    root: grTmp,
    workflowId: 'gemini-web-deep-research',
    task: 'Research sleep mask pain points',
    vars: { date: grDate, slug: grSlug },
    maxValidatorRetries: 2,
    stepExecutor: async ({ node, retryFeedback }) => {
      if (node.id === 'run-deep-research') {
        runDeepCount += 1
        return { ok: true, summary: 'Deep research completed in Gemini Web.' }
      }
      if (node.id === 'extract-and-package') {
        extractCount += 1
        await fsp.mkdir(grOutDir, { recursive: true })
        if (extractCount === 1) {
          await fsp.writeFile(path.join(grOutDir, 'raw-report.md'), '# Short\n\nIncomplete capture.\n', 'utf8')
          await fsp.writeFile(path.join(grOutDir, 'sources.json'), JSON.stringify({ topic: 'Sleep mask', date: grDate, geminiChatUrl: 'https://gemini.google.com/app/abc', wordCount: 4, sources: [] }), 'utf8')
          await fsp.writeFile(path.join(grOutDir, 'summary.md'), '# Summary\n\nToo short.\n', 'utf8')
          return { ok: true, summary: 'Initial incomplete extraction.' }
        }
        assert.ok(retryFeedback.includes('word count is too low'), 'Retry must receive exact validate-research.mjs error feedback')
        await fsp.writeFile(path.join(grOutDir, 'raw-report.md'), validRawMd, 'utf8')
        await fsp.writeFile(path.join(grOutDir, 'sources.json'), validSourcesJson, 'utf8')
        await fsp.writeFile(path.join(grOutDir, 'summary.md'), validSummaryMd, 'utf8')
        return { ok: true, summary: 'Re-extracted full report and citations.' }
      }
      return { ok: true, summary: `Done ${node.id}` }
    },
  })
  assert.equal(grRun.status, 'completed', `Gemini research run should complete (got ${grRun.status})`)
  assert.equal(runDeepCount, 1, 'Retry MUST NOT re-run Stage 3 run-deep-research')
  assert.equal(extractCount, 2, 'Validator failure MUST retry ONLY Stage 4 extract-and-package')
  assert.equal(grRun.nodes['validate-research'].status, 'passed')
  assert.equal(grRun.nodes['validate-research'].attempts, 2)
  assert.equal(grRun.nodes['deliver-and-learn'].status, 'passed')

  const grDry = runNodeScriptOrExit(
    path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'run-pipeline.mjs'),
    ['gemini-web-deep-research', '--dry-run'],
    { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
  )
  assert.ok(grDry.stdout.includes('validate-research.mjs'), 'CLI dry-run must show validate-research.mjs')
} finally {
  await fsp.rm(grTmp, { recursive: true, force: true })
}
console.log('  OK: Workflows compile Antigravity, Codex, 6 starter workflows, and all 4 hard validator scripts cleanly')

console.log('\n=== 4a. Meta Ads 14-metric evaluator & validator tests ===')
const { parseMetaInsightRow, evaluateMetaDataset } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'meta-ads-evaluate', 'evaluate-meta.mjs')).href
)
const { validateMetaEval } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'meta-ads-evaluate', 'validate-meta-eval.mjs')).href
)
const rawGraphRow = {
  spend: '100.00',
  impressions: '2000',
  reach: '1000',
  clicks: '160',
  outbound_clicks: [{ action_type: 'outbound_click', value: '100' }],
  actions: [
    { action_type: 'omni_purchase', value: '5' },
    { action_type: 'purchase', value: '99' },
    { action_type: 'omni_add_to_cart', value: '16' },
    { action_type: 'omni_initiated_checkout', value: '8' },
    { action_type: 'landing_page_view', value: '85' },
    { action_type: 'video_view', value: '1000' },
  ],
  action_values: [
    { action_type: 'omni_purchase', value: '350.00' },
    { action_type: 'purchase', value: '9999.00' },
  ],
  video_thruplay_watched_actions: [{ action_type: 'video_view', value: '400' }],
  video_avg_time_watched_actions: [{ action_type: 'video_view', value: '12.5' }],
}
const parsedGraph = parseMetaInsightRow(rawGraphRow)
assert.equal(parsedGraph.purchases, 5, 'Must prefer omni_purchase without double-counting')
assert.equal(parsedGraph.purchaseValue, 350, 'Must prefer omni_purchase value without double-counting')
assert.equal(parsedGraph.roas, 3.5)
assert.equal(parsedGraph.cpa, 20)
assert.equal(parsedGraph.cpm, 50)
assert.equal(parsedGraph.outboundCtr, 5)
assert.equal(parsedGraph.outboundCpc, 1)
assert.equal(parsedGraph.hookRate, 50)
assert.equal(parsedGraph.holdRate, 20)
assert.equal(parsedGraph.avgWatchSec, 12.5)
assert.equal(parsedGraph.atcRate, 16)
assert.equal(parsedGraph.cvr, 5)
assert.equal(parsedGraph.aov, 70)
assert.equal(parsedGraph.frequency, 2)

const sampleTodayPayload = {
  campaigns: [{ id: 'camp-1', name: 'CBO Main', status: 'ACTIVE', dailyBudget: 200, metrics: { spend: 100, impressions: 1000, reach: 800, clicks: 80, outboundClicks: 50, atc: 8, purchases: 3, purchaseValue: 240, video3s: 500, thruplays: 200, avgWatchSec: 11 } }],
  adsets: [{ id: 'as-1', name: 'DEM-1', status: 'ACTIVE', metrics: { spend: 100, impressions: 1000, reach: 800, outboundClicks: 50, atc: 8, purchases: 3, purchaseValue: 240 } }],
  ads: [
    { id: 'ad-win', name: 'Winner Ad', status: 'ACTIVE', metrics: { spend: 60, impressions: 600, reach: 500, outboundClicks: 40, atc: 7, purchases: 3, purchaseValue: 240, video3s: 320, thruplays: 140, avgWatchSec: 12 } },
    { id: 'ad-kill', name: 'Bleeder Ad', status: 'ACTIVE', metrics: { spend: 30, impressions: 100, reach: 90, outboundClicks: 5, atc: 0, purchases: 0, purchaseValue: 0, video3s: 20, thruplays: 5, avgWatchSec: 2 } },
    { id: 'ad-red', name: 'Red Flag Ad', status: 'ACTIVE', metrics: { spend: 10, impressions: 30, reach: 30, outboundClicks: 2, atc: 0, purchases: 0, purchaseValue: 0, video3s: 6, thruplays: 1, avgWatchSec: 1 } },
    { id: 'ad-dead', name: 'Dead Slot Ad', status: 'ACTIVE', metrics: { spend: 0, impressions: 0, reach: 0, outboundClicks: 0, atc: 0, purchases: 0, purchaseValue: 0 } },
  ],
}
const sampleLast3dPayload = {
  campaigns: [{ id: 'camp-1', name: 'CBO Main', status: 'ACTIVE', dailyBudget: 200, metrics: { spend: 400, impressions: 4000, reach: 2000, clicks: 320, outboundClicks: 200, atc: 28, purchases: 9, purchaseValue: 720, video3s: 1800, thruplays: 720, avgWatchSec: 10 } }],
  adsets: [{ id: 'as-1', name: 'DEM-1', status: 'ACTIVE', metrics: { spend: 400, impressions: 4000, reach: 2000, outboundClicks: 200, atc: 28, purchases: 9, purchaseValue: 720 } }],
  ads: [
    { id: 'ad-win', name: 'Winner Ad', status: 'ACTIVE', metrics: { spend: 200, impressions: 2000, reach: 1200, outboundClicks: 120, atc: 20, purchases: 8, purchaseValue: 640, video3s: 1000, thruplays: 440, avgWatchSec: 13 } },
    { id: 'ad-kill', name: 'Bleeder Ad', status: 'ACTIVE', metrics: { spend: 120, impressions: 600, reach: 400, outboundClicks: 30, atc: 1, purchases: 1, purchaseValue: 80, video3s: 200, thruplays: 40, avgWatchSec: 3 } },
    { id: 'ad-red', name: 'Red Flag Ad', status: 'ACTIVE', metrics: { spend: 35, impressions: 80, reach: 70, outboundClicks: 6, atc: 0, purchases: 0, purchaseValue: 0, video3s: 16, thruplays: 2, avgWatchSec: 2 } },
    { id: 'ad-dead', name: 'Dead Slot Ad', status: 'ACTIVE', metrics: { spend: 5, impressions: 50, reach: 40, outboundClicks: 2, atc: 0, purchases: 0, purchaseValue: 0 } },
  ],
}
const evalBuilt = evaluateMetaDataset({
  todayPayload: sampleTodayPayload,
  last3dPayload: sampleLast3dPayload,
  shopifyPayload: { netSales: 800, orders: 10 },
  targets: { holdRoas: 2.0, scaleRoas: 2.5, targetCpa: 40 },
  accountName: 'Demo Account',
  date: '2026-12-30',
})
const adById = Object.fromEntries(evalBuilt.evaluation.ads.map((a) => [a.id, a]))
assert.equal(adById['ad-win'].bucket, 'WINNER_SCALE')
assert.equal(adById['ad-kill'].bucket, 'HARD_KILL_BLEEDER')
assert.equal(adById['ad-red'].bucket, 'FAST_KILL_RED_FLAG')
assert.equal(adById['ad-dead'].bucket, 'DEAD_SPACE_PURGE')
assert.equal(evalBuilt.evaluation.blended.mer, 2.0)

const validMetaRes = validateMetaEval({
  dirPath: 'outputs/meta-eval/demo',
  evaluationJsonText: JSON.stringify(evalBuilt.evaluation),
  scorecardMarkdown: evalBuilt.scorecardMarkdown,
})
assert.equal(validMetaRes.ok, true, `Valid Meta eval failed: ${validMetaRes.errors.join('; ')}`)

const badEvalObj = JSON.parse(JSON.stringify(evalBuilt.evaluation))
badEvalObj.accountName = 'Demo EAAB1234567890ABCDEFGHIJ'
badEvalObj.integrity.hasLast3dWindow = false
badEvalObj.windows.today.totals.roas = 99.9
badEvalObj.proposedActions = [{ action: 'pause', targetId: 'ad-1', requiresApproval: false }]
const badMetaRes = validateMetaEval({
  dirPath: 'outputs/meta-eval/bad',
  evaluationJsonText: JSON.stringify(badEvalObj),
  scorecardMarkdown: '# Bad \u2014 Scorecard\n\nMissing columns.\n',
})
assert.equal(badMetaRes.ok, false)
assert.ok(badMetaRes.errors.some((e) => e.includes('Last 3 Days')))
assert.ok(badMetaRes.errors.some((e) => e.includes('roas mismatch')))
assert.ok(badMetaRes.errors.some((e) => e.includes('requiresApproval')))
assert.ok(badMetaRes.errors.some((e) => e.includes('Meta token')))
assert.ok(badMetaRes.errors.some((e) => e.includes('em dash or en dash')))

const metaDry = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'run-pipeline.mjs'),
  ['meta-ads-evaluate', '--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
assert.ok(metaDry.stdout.includes('PARALLEL Promise.all x2'))
assert.ok(metaDry.stdout.includes('validate-meta-eval.mjs'))
console.log('  OK: Meta 14-metric evaluator, Graph priority parsing, classification buckets, validator, and dry-run passed')

console.log('\n=== 4b. ecom-dsh-workflows MCP server & uninterrupted subagent session tests ===')
// Multi-root discovery check from an unrelated temp folder
const unrelatedDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-unrelated-'))
try {
  const discovered = wfStore.listWorkflows(unrelatedDir)
  assert.ok(discovered.some((w) => w.id === 'gemini-web-deep-research'), 'Multi-root discovery must find gemini-web-deep-research from any folder')
  assert.ok(discovered.length >= 5, `Multi-root discovery must expose all 5 built-in workflows (found ${discovered.length})`)
} finally {
  await fsp.rm(unrelatedDir, { recursive: true, force: true })
}

// Spawn the real zero-dependency stdio MCP server against an isolated temp workflow root + evolve state dir
const mcpOutTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-mcp-out-'))
const mcpRootTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-mcp-root-'))
const mcpEvolveTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-evolve-'))
let mcpChild = null
try {
  await fsp.mkdir(path.join(mcpRootTmp, 'workflows'), { recursive: true })
  await fsp.cp(path.join(ROOT_DIR, 'workflows', 'gemini-web-deep-research'), path.join(mcpRootTmp, 'workflows', 'gemini-web-deep-research'), { recursive: true })
  await fsp.cp(path.join(ROOT_DIR, 'workflows', 'daily-meta-shopify-ops'), path.join(mcpRootTmp, 'workflows', 'daily-meta-shopify-ops'), { recursive: true })
  await fsp.cp(path.join(ROOT_DIR, 'workflows', 'meta-ads-evaluate'), path.join(mcpRootTmp, 'workflows', 'meta-ads-evaluate'), { recursive: true })
  await fsp.cp(path.join(ROOT_DIR, 'workflows', 'deep-research-learning-doc'), path.join(mcpRootTmp, 'workflows', 'deep-research-learning-doc'), { recursive: true })

  mcpChild = spawn(process.execPath, [path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'mcp-server.mjs')], {
    cwd: mcpOutTmp,
    env: { ...process.env, ECOM_WORKFLOWS_ROOT: mcpRootTmp, ECOM_WORKFLOWS_EVOLVE_DIR: mcpEvolveTmp },
    stdio: ['pipe', 'pipe', 'pipe'],
  })

  let mcpBuf = ''
  const mcpPending = new Map()
  mcpChild.stdout.on('data', (chunk) => {
    mcpBuf += String(chunk)
    let idx
    while ((idx = mcpBuf.indexOf('\n')) >= 0) {
      const line = mcpBuf.slice(0, idx).trim()
      mcpBuf = mcpBuf.slice(idx + 1)
      if (!line) continue
      const msg = JSON.parse(line)
      const waiter = mcpPending.get(msg.id)
      if (waiter) {
        mcpPending.delete(msg.id)
        waiter.resolve(msg)
      }
    }
  })

  let nextRpcId = 1
  const mcpRpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextRpcId++
      const timer = setTimeout(() => {
        mcpPending.delete(id)
        reject(new Error(`MCP RPC timeout on ${method}`))
      }, 15_000)
      mcpPending.set(id, {
        resolve: (msg) => {
          clearTimeout(timer)
          resolve(msg)
        },
      })
      mcpChild.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
    })

  const callMcpTool = async (name, args = {}) => {
    const res = await mcpRpc('tools/call', { name, arguments: args })
    assert.equal(res.result?.isError, false, `MCP tool ${name} failed: ${res.result?.content?.[0]?.text || JSON.stringify(res)}`)
    return JSON.parse(res.result.content[0].text)
  }

  const initRes = await mcpRpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'verify', version: '1.0' } })
  assert.equal(initRes.result?.serverInfo?.name, 'ecom-workflows')
  assert.ok(initRes.result?.capabilities?.tools)
  assert.ok(initRes.result?.capabilities?.resources)
  assert.ok(initRes.result?.instructions?.includes('workflow_step_complete'))

  const toolsList = await mcpRpc('tools/list', {})
  const toolNames = (toolsList.result?.tools || []).map((t) => t.name)
  for (const expectedTool of ['workflows_list', 'workflows_get', 'workflow_run_start', 'workflow_step_complete', 'workflow_run_resume_session', 'workflow_run_inspect', 'workflow_validate_step', 'evolve_log_outcome', 'evolve_digest', 'evolve_snapshot', 'evolve_verify', 'evolve_rollback']) {
    assert.ok(toolNames.includes(expectedTool), `MCP server missing tool: ${expectedTool}`)
  }

  const resList = await mcpRpc('resources/list', {})
  assert.ok((resList.result?.resources || []).some((r) => r.uri === 'workflow://gemini-web-deep-research/blueprint'))
  const bpRead = await mcpRpc('resources/read', { uri: 'workflow://gemini-web-deep-research/blueprint' })
  assert.ok(bpRead.result?.contents?.[0]?.text?.includes('Gemini Web Deep Research'))

  // Full uninterrupted Gemini Deep Research session from an isolated cwd (no local workflows/ folder)
  const grDateMcp = '2026-12-30'
  const grSlugMcp = 'mcp-test'
  const grDirMcp = path.join(mcpOutTmp, 'outputs', 'gemini-deep-research', `${grDateMcp}-${grSlugMcp}`)
  const startGr = await callMcpTool('workflow_run_start', {
    workflowId: 'gemini-web-deep-research',
    task: 'MCP autonomous test',
    vars: { date: grDateMcp, slug: grSlugMcp },
    cwd: mcpOutTmp,
  })
  assert.equal(startGr.status, 'running')
  assert.equal(startGr.activeSteps[0].nodeId, 'research-brief')

  const s1 = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'research-brief', summary: 'Prompt saved', cwd: mcpOutTmp })
  assert.equal(s1.activeSteps[0].nodeId, 'open-gemini-tab')
  const s2 = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'open-gemini-tab', summary: 'Gemini tab open', cwd: mcpOutTmp })
  assert.equal(s2.activeSteps[0].nodeId, 'run-deep-research')
  const s3 = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'run-deep-research', summary: 'Deep research complete', cwd: mcpOutTmp })
  assert.equal(s3.activeSteps[0].nodeId, 'extract-and-package')

  // First extract attempt writes short/bad data -> real validate-research.mjs fails -> retry_required on extract-and-package ONLY
  await fsp.mkdir(grDirMcp, { recursive: true })
  await fsp.writeFile(path.join(grDirMcp, 'raw-report.md'), '# Short\n\nToo short.\n', 'utf8')
  await fsp.writeFile(path.join(grDirMcp, 'sources.json'), JSON.stringify({ topic: 'Test', date: grDateMcp, geminiChatUrl: 'https://gemini.google.com/app/test', wordCount: 3, sources: [] }), 'utf8')
  await fsp.writeFile(path.join(grDirMcp, 'summary.md'), '# Brief\n\nToo short.\n', 'utf8')
  const s4Bad = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'extract-and-package', summary: 'Initial extract', cwd: mcpOutTmp })
  assert.equal(s4Bad.status, 'retry_required', 'MCP must return retry_required when validate-research.mjs fails')
  assert.equal(s4Bad.activeSteps[0].nodeId, 'extract-and-package', 'Retry must target extract-and-package only')

  // Second extract attempt writes valid data -> real validate-research.mjs passes -> advances to deliver-and-learn
  await fsp.writeFile(path.join(grDirMcp, 'raw-report.md'), validRawMd, 'utf8')
  await fsp.writeFile(path.join(grDirMcp, 'sources.json'), validSourcesJson, 'utf8')
  await fsp.writeFile(path.join(grDirMcp, 'summary.md'), validSummaryMd, 'utf8')
  const s4Ok = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'extract-and-package', summary: 'Repaired extract', cwd: mcpOutTmp })
  assert.equal(s4Ok.status, 'running')
  assert.equal(s4Ok.activeSteps[0].nodeId, 'deliver-and-learn')

  const s6 = await callMcpTool('workflow_step_complete', { workflowId: 'gemini-web-deep-research', runId: startGr.runId, nodeId: 'deliver-and-learn', summary: 'Delivered verified brief', cwd: mcpOutTmp })
  assert.equal(s6.status, 'completed')

  // Check daily-meta-shopify-ops approvalMode: report_only vs default waiting_approval
  const opsDateMcp = '2026-12-29'
  const opsReportPath = path.join(mcpOutTmp, 'outputs', 'daily-ops', opsDateMcp, 'report.json')
  await fsp.mkdir(path.dirname(opsReportPath), { recursive: true })
  await fsp.writeFile(
    opsReportPath,
    JSON.stringify({
      store: 'demo',
      dateWindow: 'yesterday',
      timezone: 'America/Chicago',
      currency: 'USD',
      generatedAt: '2026-12-30T14:00:00Z',
      shopify: { dateRange: { start: opsDateMcp, end: opsDateMcp }, netSales: 1200, orders: 20, aov: 60 },
      metaAds: { dateRange: { start: opsDateMcp, end: opsDateMcp }, totalSpend: 400, purchases: 10, purchaseValue: 1000, reportedRoas: 2.5, cpa: 40 },
      blended: { mer: 3.0 },
      campaigns: [{ id: 'c1', name: 'Broad', status: 'ACTIVE', spend: 400 }],
      proposedActions: [{ targetType: 'campaign', targetId: 'c1', targetName: 'Broad', action: 'increase_budget', currentValue: 400, proposedValue: 480, reason: 'Winner', requiresApproval: true }],
    }),
    'utf8',
  )
  const opsReportOnly = await callMcpTool('workflow_run_start', {
    workflowId: 'daily-meta-shopify-ops',
    task: 'Report only check',
    vars: { date: opsDateMcp },
    approvalMode: 'report_only',
    cwd: mcpOutTmp,
  })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsReportOnly.runId, nodeId: 'ops-scope', summary: 'Locked scope', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsReportOnly.runId, nodeId: 'pull-shopify', summary: 'Pulled Shopify', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsReportOnly.runId, nodeId: 'pull-meta-ads', summary: 'Pulled Meta', cwd: mcpOutTmp })
  const roAfterDiag = await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsReportOnly.runId, nodeId: 'neon-diagnosis', summary: 'Report ready', cwd: mcpOutTmp })
  assert.equal(roAfterDiag.status, 'running', 'report_only must skip approval pause and live write')
  assert.equal(roAfterDiag.activeSteps[0].nodeId, 'deliver-ops-brief')
  const roDone = await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsReportOnly.runId, nodeId: 'deliver-ops-brief', summary: 'Delivered report', cwd: mcpOutTmp })
  assert.equal(roDone.status, 'completed')

  const opsDefault = await callMcpTool('workflow_run_start', {
    workflowId: 'daily-meta-shopify-ops',
    task: 'Default pause check',
    vars: { date: opsDateMcp },
    approvalMode: 'default',
    cwd: mcpOutTmp,
  })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsDefault.runId, nodeId: 'ops-scope', summary: 'Locked scope', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsDefault.runId, nodeId: 'pull-shopify', summary: 'Pulled Shopify', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsDefault.runId, nodeId: 'pull-meta-ads', summary: 'Pulled Meta', cwd: mcpOutTmp })
  const defPaused = await callMcpTool('workflow_step_complete', { workflowId: 'daily-meta-shopify-ops', runId: opsDefault.runId, nodeId: 'neon-diagnosis', summary: 'Report ready', cwd: mcpOutTmp })
  assert.equal(defPaused.status, 'waiting_approval', 'Default mode must pause at approval gate')
  assert.equal(defPaused.pausedAtNodeId, 'approve-ad-edits')

  const mcpInfoRpc = await wfMod.handleWorkflowsRpc('mcpInfo', {}, ROOT_DIR)
  assert.equal(mcpInfoRpc.ok, true)
  assert.equal(mcpInfoRpc.value.serverName, 'ecom-workflows')
  assert.equal(mcpInfoRpc.value.tools.length, 12)

  // Test evolve.js unit & MCP tools (isolated temp stateDir)
  const evolveMod = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'evolve.js')).href
  )
  const unitEvoDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-evo-unit-'))
  try {
    assert.throws(() => evolveMod.logOutcome({ kind: 'owner', verdict: 'fail', note: 'leaked shpat_1234567890abcdef', stateDir: unitEvoDir }), /secret/i)
    assert.throws(() => evolveMod.createEvolutionSnapshot({ filePath: path.join(os.homedir(), '.dsh', '.credentials.yaml'), reason: 'blocked', rootHint: mcpRootTmp, stateDir: unitEvoDir }), /Refusing/i)

    // Retries with the same caseId collapse to 1; a 2nd independent caseId flags reviewItems!
    const f1 = evolveMod.logOutcome({ kind: 'validator', verdict: 'fail', workflowId: 'meta-ads-evaluate', skill: 'validate-meta-eval', issue: 'missing-last3d-window', caseId: 'run-a', note: 'first fail', stateDir: unitEvoDir })
    evolveMod.logOutcome({ kind: 'validator', verdict: 'fail', workflowId: 'meta-ads-evaluate', skill: 'validate-meta-eval', issue: 'missing-last3d-window', caseId: 'run-a', note: 'retry same run', stateDir: unitEvoDir })
    assert.equal(evolveMod.computeOutcomeDigest({ workflowId: 'meta-ads-evaluate', stateDir: unitEvoDir }).reviewItems.length, 0, 'Same caseId retry must not double count')
    const f2 = evolveMod.logOutcome({ kind: 'validator', verdict: 'fail', workflowId: 'meta-ads-evaluate', skill: 'validate-meta-eval', issue: 'missing-last3d-window', caseId: 'run-b', note: 'second independent fail', stateDir: unitEvoDir })
    const dig = evolveMod.computeOutcomeDigest({ workflowId: 'meta-ads-evaluate', stateDir: unitEvoDir })
    assert.equal(dig.reviewItems.length, 1)
    assert.equal(dig.reviewItems[0].count, 2)

    const targetScript = path.join(mcpRootTmp, 'workflows', 'meta-ads-evaluate', 'validate-meta-eval.mjs')
    const origContent = await fsp.readFile(targetScript, 'utf8')
    const snap = evolveMod.createEvolutionSnapshot({
      filePath: targetScript,
      reason: 'Add clarifying comment',
      workflowId: 'meta-ads-evaluate',
      skill: 'validate-meta-eval',
      outcomeIds: [f1.id, f2.id],
      rootHint: mcpRootTmp,
      stateDir: unitEvoDir,
    })
    assert.equal(snap.status, 'pending')
    await fsp.writeFile(targetScript, origContent + '\n// evolved check\n', 'utf8')
    const ver = evolveMod.verifyEvolution({ evoId: snap.id, evidence: 'node --check passed', rootHint: mcpRootTmp, stateDir: unitEvoDir })
    assert.equal(ver.evolution.status, 'verified')
    assert.equal(ver.absorbedCount, 2)
    assert.equal(evolveMod.computeOutcomeDigest({ workflowId: 'meta-ads-evaluate', stateDir: unitEvoDir }).reviewItems.length, 0, 'Verified linked outcomes must clear reviewItems')

    const rb = evolveMod.rollbackEvolution({ evoId: snap.id, reason: 'restore original', rootHint: mcpRootTmp, stateDir: unitEvoDir })
    assert.equal(rb.evolution.status, 'rolled_back')
    assert.equal(await fsp.readFile(targetScript, 'utf8'), origContent, 'Rollback must restore exact original bytes')

    const assetsInfo = evolveMod.inspectWorkflowAssets(ROOT_DIR, 'meta-ads-evaluate')
    assert.ok(assetsInfo.assets.some((a) => a.label === 'workflow.json'))
    assert.ok(assetsInfo.assets.some((a) => a.label === 'BLUEPRINT.md'))
    assert.ok(assetsInfo.assets.some((a) => a.label === 'evaluate-meta.mjs'))
    assert.ok(assetsInfo.assets.some((a) => a.label === 'validate-meta-eval.mjs'))
    assert.ok(assetsInfo.assets.some((a) => a.label === 'meta-ads-evaluate/SKILL.md'))
  } finally {
    await fsp.rm(unitEvoDir, { recursive: true, force: true })
  }

  // Test evolve_log_outcome + evolve_digest over real stdio MCP
  await callMcpTool('evolve_log_outcome', { kind: 'ad', verdict: 'win', workflowId: 'meta-ads-evaluate', skill: 'meta-ads-evaluate', issue: 'strong-hook', caseId: 'ad-1', note: '3.2x ROAS over 3d' })
  const mcpDig = await callMcpTool('evolve_digest', { workflowId: 'meta-ads-evaluate' })
  assert.ok(mcpDig.totalOutcomes >= 1)

  const ovRpc = await wfMod.handleWorkflowsRpc('evolve.overview', { workflowId: 'meta-ads-evaluate' }, ROOT_DIR)
  assert.equal(ovRpc.ok, true)
  assert.ok(ovRpc.value.assets.length >= 4)

  // Uninterrupted MCP session on meta-ads-evaluate running real evaluate-meta.mjs + validate-meta-eval.mjs
  const meDate = '2026-12-30'
  const meSlug = 'mcp-meta'
  const meDir = path.join(mcpOutTmp, 'outputs', 'meta-eval', `${meDate}-${meSlug}`)
  await fsp.mkdir(meDir, { recursive: true })
  await fsp.writeFile(path.join(meDir, 'scope.json'), JSON.stringify({ accountName: 'Demo', date: meDate, holdRoas: 2.0, scaleRoas: 2.5, targetCpa: 40 }), 'utf8')
  await fsp.writeFile(path.join(meDir, 'today.json'), JSON.stringify(sampleTodayPayload), 'utf8')
  await fsp.writeFile(path.join(meDir, 'last-3d.json'), JSON.stringify(sampleLast3dPayload), 'utf8')
  const meStart = await callMcpTool('workflow_run_start', {
    workflowId: 'meta-ads-evaluate',
    task: 'Query and evaluate Demo Meta account',
    vars: { date: meDate, slug: meSlug },
    cwd: mcpOutTmp,
  })
  await callMcpTool('workflow_step_complete', { workflowId: 'meta-ads-evaluate', runId: meStart.runId, nodeId: 'meta-scope', summary: 'Locked scope', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'meta-ads-evaluate', runId: meStart.runId, nodeId: 'pull-meta-today', summary: 'Pulled today', cwd: mcpOutTmp })
  await callMcpTool('workflow_step_complete', { workflowId: 'meta-ads-evaluate', runId: meStart.runId, nodeId: 'pull-meta-3d', summary: 'Pulled last_3d', cwd: mcpOutTmp })
  runNodeScriptOrExit(path.join(mcpRootTmp, 'workflows', 'meta-ads-evaluate', 'evaluate-meta.mjs'), ['--dir', meDir], { stdio: 'ignore' })
  const meAfterEval = await callMcpTool('workflow_step_complete', { workflowId: 'meta-ads-evaluate', runId: meStart.runId, nodeId: 'run-meta-evaluator', summary: 'Evaluated 14 metrics', cwd: mcpOutTmp })
  assert.equal(meAfterEval.status, 'running')
  assert.equal(meAfterEval.activeSteps[0].nodeId, 'deliver-meta-calls')
  const meDone = await callMcpTool('workflow_step_complete', { workflowId: 'meta-ads-evaluate', runId: meStart.runId, nodeId: 'deliver-meta-calls', summary: 'Delivered scorecard', cwd: mcpOutTmp })
  assert.equal(meDone.status, 'completed')

  // Section 4c (inside MCP): deep-research-learning-doc 2-pass iterative Gemini Deep Research + validator retry isolation
  const ldDateMcp = '2026-12-30'
  const ldSlugMcp = 'mcp-ld'
  const ldDirMcp = path.join(mcpOutTmp, 'outputs', 'learning-docs', `${ldDateMcp}-${ldSlugMcp}`)
  await fsp.mkdir(path.join(ldDirMcp, 'round-1'), { recursive: true })
  await fsp.mkdir(path.join(ldDirMcp, 'round-2'), { recursive: true })
  const r2BodyWords = Array.from({ length: 440 }, (_, i) => `deepdive${i}`).join(' ')
  const validR2RawMd = `# Round 2 Deep-Dive Report\n\n## Mechanism Breakdown\n\n${r2BodyWords}\n\n## Verification Sources\n\nSee https://example.edu/deep-study-1 and https://example.gov/safety-2.\n`
  const validR2SourcesJson = JSON.stringify({
    topic: 'Sleep mask light-seal mechanism deep dive',
    date: ldDateMcp,
    geminiChatUrl: 'https://gemini.google.com/app/round2xyz789',
    wordCount: 455,
    sources: [
      { title: 'Deep Study 1', url: 'https://example.edu/deep-study-1' },
      { title: 'Safety Data 2', url: 'https://example.gov/safety-2' },
      { title: 'Overlap From R1', url: 'https://example.org/study-1' },
    ],
  })
  const analysisWords = Array.from({ length: 95 }, (_, i) => `analysis${i}`).join(' ')
  const validAnalysisMd = `# Round 1 Analysis & Deep-Dive Selection\n\n## High-Value Angles Chosen for Round 2\n\n${analysisWords}\n`

  await fsp.writeFile(path.join(ldDirMcp, 'round-1', 'raw-report.md'), validRawMd, 'utf8')
  await fsp.writeFile(path.join(ldDirMcp, 'round-1', 'sources.json'), validSourcesJson, 'utf8')
  await fsp.writeFile(path.join(ldDirMcp, 'analysis-round-1.md'), validAnalysisMd, 'utf8')
  await fsp.writeFile(path.join(ldDirMcp, 'round-2', 'raw-report.md'), validR2RawMd, 'utf8')
  await fsp.writeFile(path.join(ldDirMcp, 'round-2', 'sources.json'), validR2SourcesJson, 'utf8')
  runNodeScriptOrExit(path.join(mcpRootTmp, 'workflows', 'deep-research-learning-doc', 'build-learning-index.mjs'), ['--dir', ldDirMcp], { stdio: 'ignore' })

  const ldWords = (n) => Array.from({ length: n }, (_, i) => `verifiedword${i}`).join(' ')
  const validLearningDoc = [
    '# Agent Learning Document',
    '',
    `## Executive Brief\n\n${ldWords(105)} grounded in [R1-01] and [R2-01].`,
    '',
    `## Round 1 Landscape\n\n${ldWords(105)} citing [R1-01], [R1-02], and [R1-03].`,
    '',
    `## Deep-Dive Breakthroughs\n\n${ldWords(105)} proven by [R2-01] and [R2-02].`,
    '',
    `## Buyer Psychology & Objections\n\n${ldWords(105)} backed by [R1-02] and [R2-02].`,
    '',
    `## Actionable Angles\n\n${ldWords(105)} synthesizing [R1-03] and [R2-01].`,
    '',
    `## Agent Quick-Reference\n\n${ldWords(105)} with clean verified source mapping.`,
    '',
  ].join('\n')

  const ldStart = await callMcpTool('workflow_run_start', {
    workflowId: 'deep-research-learning-doc',
    task: 'Build 2-pass Gemini learning doc',
    vars: { date: ldDateMcp, slug: ldSlugMcp },
    cwd: mcpOutTmp,
  })
  assert.equal(ldStart.activeSteps[0].nodeId, 'craft-round1-prompt')
  const ldS2 = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'craft-round1-prompt', summary: 'Prompt written', cwd: mcpOutTmp })
  assert.equal(ldS2.activeSteps[0].nodeId, 'run-gemini-round1')
  const ldS3 = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'run-gemini-round1', summary: 'Round 1 saved', cwd: mcpOutTmp })
  assert.equal(ldS3.activeSteps[0].nodeId, 'analyze-and-pick-drills')
  const ldS4 = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'analyze-and-pick-drills', summary: 'Picked R2 drills', cwd: mcpOutTmp })
  assert.equal(ldS4.activeSteps[0].nodeId, 'run-gemini-round2')
  const ldS5 = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'run-gemini-round2', summary: 'Round 2 saved', cwd: mcpOutTmp })
  assert.equal(ldS5.activeSteps[0].nodeId, 'build-learning-index')
  const ldS6 = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'build-learning-index', summary: 'Source index built', cwd: mcpOutTmp })
  assert.equal(ldS6.activeSteps[0].nodeId, 'synthesize-learning-doc')

  await fsp.writeFile(path.join(ldDirMcp, 'LEARNING_DOC.md'), '# Incomplete\n\nCiting fake [R2-99].\n', 'utf8')
  const ldBad = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'synthesize-learning-doc', summary: 'Initial draft', cwd: mcpOutTmp })
  assert.equal(ldBad.status, 'retry_required', 'Validator must fail on hallucinated [R2-99] and missing sections')
  assert.equal(ldBad.activeSteps[0].nodeId, 'synthesize-learning-doc', 'Retry must target synthesize-learning-doc only')

  await fsp.writeFile(path.join(ldDirMcp, 'LEARNING_DOC.md'), validLearningDoc, 'utf8')
  const ldFixed = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'synthesize-learning-doc', summary: 'Fixed learning doc', cwd: mcpOutTmp })
  assert.equal(ldFixed.activeSteps[0].nodeId, 'deliver-learning-doc')
  const ldDone = await callMcpTool('workflow_step_complete', { workflowId: 'deep-research-learning-doc', runId: ldStart.runId, nodeId: 'deliver-learning-doc', summary: 'Delivered learning doc', cwd: mcpOutTmp })
  assert.equal(ldDone.status, 'completed')

  console.log('  OK: Stdio MCP server (12 tools, blueprint resources, cross-workspace discovery, validator retry, report_only & approval pause, 2-pass Gemini learning doc) passed')
} finally {
  if (mcpChild && mcpChild.exitCode === null && mcpChild.signalCode === null) {
    await new Promise((resolve) => {
      const t = setTimeout(resolve, 2000)
      mcpChild.once('exit', () => {
        clearTimeout(t)
        resolve()
      })
      try {
        mcpChild.kill()
      } catch {
        clearTimeout(t)
        resolve()
      }
    })
  }
  await fsp.rm(mcpOutTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  await fsp.rm(mcpRootTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  await fsp.rm(mcpEvolveTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

console.log('\n=== 4c. Deep Research Learning Doc (2-Pass Gemini Index + dual-round citation validator + dry-run) ===')
const { buildLearningIndex } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'deep-research-learning-doc', 'build-learning-index.mjs')).href
)
const { validateLearningDoc } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'deep-research-learning-doc', 'validate-learning-doc.mjs')).href
)
const r2SampleMd = `# Round 2 Deep Dive\n\n## Mechanism Proof\n\n${Array.from({ length: 420 }, (_, i) => `proof${i}`).join(' ')}\n`
const r2SampleSources = JSON.stringify({
  topic: 'Mechanism deep dive',
  date: '2026-12-30',
  geminiChatUrl: 'https://gemini.google.com/app/r2check',
  wordCount: 430,
  sources: [
    { title: 'Deep Study A', url: 'https://example.edu/deep-a' },
    { title: 'Deep Study B', url: 'https://example.gov/deep-b' },
    { title: 'Repeat R1', url: 'https://example.org/study-1' },
  ],
})
const analysisSampleMd = `# Round 1 Analysis\n\n## Chosen Drill-Downs\n\n${Array.from({ length: 90 }, (_, i) => `reason${i}`).join(' ')}\n`

const passIdx = buildLearningIndex({
  dirPath: 'outputs/learning-docs/demo-2pass',
  round1RawText: validRawMd,
  round1SourcesText: validSourcesJson,
  analysisText: analysisSampleMd,
  round2RawText: r2SampleMd,
  round2SourcesText: r2SampleSources,
})
assert.equal(passIdx.ok, true, `2-pass learning index should pass: ${passIdx.evidenceIndex.gateFailures.join('; ')}`)
assert.equal(passIdx.evidenceIndex.round2.newSourcesCount, 2, 'Must count 2 brand-new Round 2 sources after deduplicating Repeat R1')
assert.equal(passIdx.evidenceIndex.uniqueExternalSourceCount, 5)

const missingR2Idx = buildLearningIndex({
  dirPath: 'outputs/learning-docs/demo-missing-r2',
  round1RawText: validRawMd,
  round1SourcesText: validSourcesJson,
  analysisText: '',
  round2RawText: '',
  round2SourcesText: '',
})
assert.equal(missingR2Idx.ok, false, 'Missing Round 2 and analysis-round-1.md must fail index gate')
assert.ok(missingR2Idx.evidenceIndex.gateFailures.some((e) => e.includes('analysis-round-1.md')))
assert.ok(missingR2Idx.evidenceIndex.gateFailures.some((e) => e.includes('round-2/raw-report.md')))

const badLdRes = validateLearningDoc({
  dirPath: 'outputs/learning-docs/bad',
  evidenceIndexText: JSON.stringify(passIdx.evidenceIndex),
  sourceLedgerText: passIdx.sourceLedgerMarkdown,
  analysisText: analysisSampleMd,
  learningDocText: '# Bad \u2014 Doc\n\nFake [R1-99] and [R2-99] with token shpat_1234567890abcdef.\n',
})
assert.equal(badLdRes.ok, false)
assert.ok(badLdRes.errors.some((e) => e.includes('R1-99') && e.includes('R2-99')))
assert.ok(badLdRes.errors.some((e) => e.includes('at least 3 distinct verified Round 1')))
assert.ok(badLdRes.errors.some((e) => e.includes('at least 2 distinct verified Round 2')))
assert.ok(badLdRes.errors.some((e) => e.includes('em dash or en dash')))
assert.ok(badLdRes.errors.some((e) => e.includes('Shopify token')))
assert.ok(badLdRes.errors.some((e) => e.includes('missing required section heading')))

const ldDry = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'run-pipeline.mjs'),
  ['deep-research-learning-doc', '--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
assert.ok(ldDry.stdout.includes('run-gemini-round1') && ldDry.stdout.includes('run-gemini-round2'))
assert.ok(ldDry.stdout.includes('validate-learning-doc.mjs'))
console.log('  OK: Deep Research Learning Doc 2-pass Gemini index, dual-round citation gate, and dry-run passed')

console.log('\n=== 4d. TrendTrack Swipe Dissection & 1:1 Clone (Real FFmpeg + validator + Evolve .py) ===')
const { validateSwipeCloneDir, validateSwipeClonePayload } = await import(
  pathToFileURL(path.join(ROOT_DIR, 'workflows', 'trendtrack-swipe-clone-1to1', 'validate-swipe-clone.mjs')).href
)
const ttEvolveMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'evolve.js')).href
)
const ttAssets = ttEvolveMod.inspectWorkflowAssets(ROOT_DIR, 'trendtrack-swipe-clone-1to1')
for (const expectedAsset of ['dissect-swipe.py', 'validate-swipe-clone.mjs', 'workflow.json', 'BLUEPRINT.md', 'trendtrack-swipe-clone-1to1/SKILL.md']) {
  assert.ok(ttAssets.assets.some((a) => a.label === expectedAsset), `Missing Evolve asset: ${expectedAsset}`)
}

const ttTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-tt-'))
const ttEvoTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-tt-evo-'))
try {
  const synthMp4 = path.join(ttTmp, 'original.mp4')
  const ffProbeCheck = await new Promise((resolve) => {
    const p = spawn('ffmpeg', ['-version'], { stdio: 'ignore', windowsHide: true })
    p.on('error', () => resolve(false))
    p.on('close', (code) => resolve(code === 0))
  })
  if (ffProbeCheck) {
    // Build a real 4s 2-cut MP4: 2s blue + 440Hz tone, 2s red + 660Hz tone
    await new Promise((resolve, reject) => {
      const p = spawn(
        'ffmpeg',
        [
          '-y', '-v', 'error',
          '-f', 'lavfi', '-i', 'color=c=blue:s=360x640:r=24:d=2',
          '-f', 'lavfi', '-i', 'sine=f=440:d=2',
          '-f', 'lavfi', '-i', 'color=c=red:s=360x640:r=24:d=2',
          '-f', 'lavfi', '-i', 'sine=f=660:d=2',
          '-filter_complex', '[0:v][1:a][2:v][3:a]concat=n=2:v=1:a=1[v][a]',
          '-map', '[v]', '-map', '[a]',
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
          synthMp4,
        ],
        { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
      )
      let errBuf = ''
      p.stderr.on('data', (d) => { errBuf += String(d) })
      p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg synth failed (${code}): ${errBuf}`))))
    })
    const sourceMeta = {
      source: 'trendtrack',
      brand: 'Demo Scaling Brand',
      lane: 'evergreen',
      rank: 'Top 2%',
      reuse: 12,
      ageDays: 84,
      capturedAt: '2026-12-30',
      transferabilityPass: true,
    }
    const sourceJsonPath = path.join(ttTmp, 'source.json')
    await fsp.writeFile(sourceJsonPath, JSON.stringify(sourceMeta, null, 2), 'utf8')
    const dissectDir = path.join(ttTmp, 'dissection')
    await new Promise((resolve, reject) => {
      const p = spawn(
        'python',
        [
          path.join(ROOT_DIR, 'workflows', 'trendtrack-swipe-clone-1to1', 'dissect-swipe.py'),
          'dissect', synthMp4, '--source-json', sourceJsonPath, '--skip-whisper', '--out-dir', dissectDir,
        ],
        { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
      )
      let outBuf = ''
      let errBuf = ''
      p.stdout.on('data', (d) => { outBuf += String(d) })
      p.stderr.on('data', (d) => { errBuf += String(d) })
      p.on('close', (code) => (code === 0 ? resolve(outBuf) : reject(new Error(`dissect-swipe.py failed (${code}): ${errBuf}`))))
    })
    const bp = JSON.parse(await fsp.readFile(path.join(dissectDir, 'blueprint.json'), 'utf8'))
    assert.ok(bp.cuts.length >= 2, `Expected >= 2 detected cuts on blue->red synthetic video (got ${bp.cuts.length})`)
    const sheetBuf = await fsp.readFile(path.join(dissectDir, 'SHOT_MAP_SHEET.jpg'))
    assert.ok(sheetBuf.length >= 1024 && sheetBuf.subarray(0, 3).toString('hex') === 'ffd8ff', 'SHOT_MAP_SHEET.jpg must be a valid JPEG')
    for (const c of bp.cuts) {
      assert.ok(fs.existsSync(path.join(dissectDir, c.frame_mid)), `Missing cut mid frame: ${c.frame_mid}`)
      assert.ok(c.color_stats?.yavg !== null && c.color_stats?.hex, `Missing YAVG/RGB stats on cut ${c.id}`)
    }

    const planPath = path.join(ttTmp, 'CLONE_1TO1_PLAN.md')
    await new Promise((resolve, reject) => {
      const p = spawn(
        'python',
        [
          path.join(ROOT_DIR, 'workflows', 'trendtrack-swipe-clone-1to1', 'dissect-swipe.py'),
          'init-swap', path.join(dissectDir, 'blueprint.json'), '--out', planPath, '--slug', 'demo-swap',
        ],
        { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
      )
      let errBuf = ''
      p.stderr.on('data', (d) => { errBuf += String(d) })
      p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`init-swap failed (${code}): ${errBuf}`))))
    })
    assert.ok(fs.existsSync(path.join(ttTmp, 'SWIPE_SOURCE.json')))

    const filler = (n) => Array.from({ length: n }, (_, i) => `detail${i}`).join(' ')
    const fullDissectionMd = [
      '# Full 6-Layer Forensic Dissection',
      `## Layer 1: Script, Dialogue & Retention Loop\n\n${filler(45)}`,
      `## Layer 2: Shot-by-Shot Camera, Framing & Layout\n\n${filler(45)}`,
      `## Layer 3: Lighting, Color Palette & Contrast\n\n${filler(45)}`,
      `## Layer 4: Visual Metaphors, Scale Analogies & Proof\n\n${filler(45)}`,
      `## Layer 5: Audio, Voice, Silence & SFX\n\n${filler(45)}`,
      `## Layer 6: Captions & On-Screen Hierarchy\n\n${filler(45)}`,
    ].join('\n\n')
    await fsp.writeFile(path.join(ttTmp, 'FULL_DISSECTION.md'), fullDissectionMd, 'utf8')

    const cutRows = bp.cuts.map((c) => `| \`${c.id}\` | \`${c.beat_role}\` | \`${c.dur_s}s\` | \`~${c.word_count}w\` | silent ref | Natural spoken swap line for ${c.id} | Crisp matching camera move for ${c.id} |`).join('\n')
    const validPlanMd = [
      '# 1:1 Clone Plan - demo-swap',
      `## Goal Lock\n\n${filler(210)}`,
      '## Cut-by-Cut 1:1 Clone Table',
      '| Cut | Role | Dur | Word Budget | Original Line | Adapted Line | Visual / Shot Direction |',
      '| :--- | :--- | :---: | :---: | :--- | :--- | :--- |',
      cutRows,
    ].join('\n\n')
    await fsp.writeFile(planPath, validPlanMd, 'utf8')

    const validTtRes = validateSwipeCloneDir(ttTmp)
    assert.equal(validTtRes.ok, true, `Valid swipe clone failed: ${validTtRes.errors.join('; ')}`)

    const badTtRes = validateSwipeClonePayload({
      dirPath: ttTmp,
      sourceJsonText: JSON.stringify({ brand: 'Demo', capturedAt: '2026-12-30', transferabilityPass: false }),
      blueprintJsonText: await fsp.readFile(path.join(dissectDir, 'blueprint.json'), 'utf8'),
      shotMapHeaderHex: 'deadbeef',
      shotMapBytes: 2048,
      missingCutFrames: [],
      fullDissectionText: '# Incomplete\n\n[watch original + fill] \u2014 short.',
      clonePlanText: '# Plan\n\n## Goal Lock\n\nMissing cut rows.\n| `C01` | `HOOK` | `2.0s` | `~0w` | ref | line | shot |',
    })
    assert.equal(badTtRes.ok, false)
    assert.ok(badTtRes.errors.some((e) => e.includes('transferabilityPass')))
    assert.ok(badTtRes.errors.some((e) => e.includes('JPEG magic')))
    assert.ok(badTtRes.errors.some((e) => e.includes('watch original + fill')))
    assert.ok(badTtRes.errors.some((e) => e.includes('em dash or en dash')))
    assert.ok(badTtRes.errors.some((e) => e.includes('missing cut parity row')))
  }

  // Test Evolve .py syntax check (valid passes, broken syntax throws)
  const pyWfDir = path.join(ttTmp, 'workflows', 'py-evo-test')
  await fsp.mkdir(pyWfDir, { recursive: true })
  const pyCopy = path.join(pyWfDir, 'dissect-copy.py')
  const origPy = await fsp.readFile(path.join(ROOT_DIR, 'workflows', 'trendtrack-swipe-clone-1to1', 'dissect-swipe.py'), 'utf8')
  await fsp.writeFile(pyCopy, origPy, 'utf8')
  const pySnap = ttEvolveMod.createEvolutionSnapshot({
    filePath: pyCopy,
    reason: 'Verify python compile check',
    workflowId: 'trendtrack-swipe-clone-1to1',
    rootHint: ttTmp,
    stateDir: ttEvoTmp,
  })
  await fsp.writeFile(pyCopy, 'def broken(:\n  pass\n', 'utf8')
  assert.throws(
    () => ttEvolveMod.verifyEvolution({ evoId: pySnap.id, evidence: 'should fail', rootHint: ttTmp, stateDir: ttEvoTmp }),
    /Python syntax check failed/i,
  )
  await fsp.writeFile(pyCopy, origPy + '\n# verified comment\n', 'utf8')
  const pyVer = ttEvolveMod.verifyEvolution({ evoId: pySnap.id, evidence: 'py_compile passed', rootHint: ttTmp, stateDir: ttEvoTmp })
  assert.equal(pyVer.evolution.status, 'verified')

  const ttDry = runNodeScriptOrExit(
    path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'run-pipeline.mjs'),
    ['trendtrack-swipe-clone-1to1', '--dry-run'],
    { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
  )
  assert.ok(ttDry.stdout.includes('validate-swipe-clone.mjs'))
  console.log('  OK: Real FFmpeg 2-cut dissection, SHOT_MAP_SHEET.jpg, init-swap, validator, Evolve .py compile check, and dry-run passed')
} finally {
  await fsp.rm(ttTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  await fsp.rm(ttEvoTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

console.log('\n=== 5. ecom-dsh-antigravity verification (CLI + native ACP) ===')
const agyMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-antigravity', 'src', 'index.js')).href
)
assert.equal(agyMod.name, 'ecom-antigravity')
assert.equal(agyMod.resolveAgyModel('neon'), 'gemini-4-neon-high')
const agyClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-antigravity', 'src', 'client.js'),
  'utf8',
)
assert.ok(!agyClient.includes('#10b981'), 'Antigravity UI must not use green dots')

const agyTools = new Map()
const agySubagents = []
let agyRpcHandler = null
agyMod.apply({
  inject(deps, fn) {
    if (deps.includes('tools')) fn({ tools: { register: (t) => agyTools.set(t.name, t) }, effect: () => {} })
    if (deps.includes('subagents')) {
      fn({ subagents: { registerProvider: (p) => { agySubagents.push(p); return () => {} } }, effect: (s) => s() })
    }
    if (deps.includes('systemPrompt')) fn({ effect: (s) => s(), systemPrompt: { section: () => () => {} } })
    if (deps.includes('connection') && deps.includes('webServer')) {
      fn({ connection: { rpc: { handle: (ns, handler) => { if (ns === '/ecom-antigravity') agyRpcHandler = handler } } } })
    }
  },
})
for (const tn of ['antigravity_status', 'antigravity_models', 'antigravity_run', 'antigravity_acp_run']) {
  assert.ok(agyTools.has(tn), `Missing Antigravity tool: ${tn}`)
}
assert.equal(agySubagents[0]?.name, 'antigravity-acp')
assert.equal(typeof agyRpcHandler, 'function', 'Antigravity RPC handler must be registered')
const agyBogusRpc = await agyRpcHandler('bogus', {})
assert.equal(agyBogusRpc.ok, false, 'Antigravity RPC handler must dispatch endpoint arg (not fallback to status)')
const agyProbeRpc = await agyRpcHandler('probeAcp', {})
assert.equal(agyProbeRpc.ok, true, 'Antigravity probeAcp RPC must succeed')
assert.equal(Object.prototype.hasOwnProperty.call(agyProbeRpc.value, 'modelsCount'), false, 'probeAcp must return ACP probe shape, not CLI status')
assert.ok(Object.prototype.hasOwnProperty.call(agyProbeRpc.value, 'protocolVersion') || Object.prototype.hasOwnProperty.call(agyProbeRpc.value, 'error'))

// Mocked ACP JSON-RPC round-trip (initialize -> session/new -> permission reject in plan -> session/prompt)
const mockAcpClient = new agyMod.AcpClient({
  binary: 'mock-agy',
  mode: 'plan',
  spawnFn: () => {
    const ee = new EventEmitter()
    ee.stdout = new EventEmitter()
    ee.stderr = new EventEmitter()
    ee.killed = false
    const replies = []
    ee.stdin = {
      destroyed: false,
      end() {},
      write(chunk) {
        const msg = JSON.parse(String(chunk).trim())
        replies.push(msg)
        process.nextTick(() => {
          if (msg.method === 'initialize') {
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: 1, agentInfo: { name: 'Mock ACP', version: '1.0.0' }, agentCapabilities: {} } }) + '\n')
          } else if (msg.method === 'session/new') {
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { sessionId: 'sess-mock-1' } }) + '\n')
          } else if (msg.method === 'session/set_model') {
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: {} }) + '\n')
          } else if (msg.method === 'session/prompt') {
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', id: 999, method: 'session/request_permission', params: { options: [{ optionId: 'deny-1', kind: 'reject_once' }, { optionId: 'allow-1', kind: 'allow_once' }] } }) + '\n')
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'ACP ' } } } }) + '\n')
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: 'sess-mock-1', update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'OK' } } } }) + '\n')
            ee.stdout.emit('data', JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } }) + '\n')
          }
        })
      },
    }
    ee.kill = () => { ee.killed = true }
    ee._replies = replies
    return ee
  },
})
const initInfo = await mockAcpClient.initialize()
assert.equal(initInfo.agentInfo.name, 'Mock ACP')
const sess = await mockAcpClient.newSession()
assert.equal(sess.sessionId, 'sess-mock-1')
const acpReply = await mockAcpClient.prompt({ sessionId: sess.sessionId, text: 'hello' })
assert.equal(acpReply.response, 'ACP OK')
assert.equal(acpReply.stopReason, 'end_turn')
await mockAcpClient.close()

let capturedAgyArgs = []
const mockAgyRun = await agyMod.runAntigravityPrompt({
  prompt: 'full-cap-check',
  binary: process.execPath,
  spawnFn: (_cmd, args) => {
    capturedAgyArgs = args
    const ee = new EventEmitter()
    ee.stdout = new EventEmitter()
    ee.stderr = new EventEmitter()
    ee.kill = () => {}
    process.nextTick(() => {
      ee.stdout.emit('data', JSON.stringify({ conversation_id: 'c-1', status: 'SUCCESS', response: 'ok', duration_seconds: 0.1, num_turns: 1 }))
      ee.emit('close', 0)
    })
    return ee
  },
})
assert.equal(mockAgyRun.mode, 'auto', 'Antigravity must default to mode="auto"')
assert.ok(capturedAgyArgs.includes('--mode') && capturedAgyArgs[capturedAgyArgs.indexOf('--mode') + 1] === 'auto', 'Antigravity spawn args must pass --mode auto by default')

const liveAgy = agyMod.getAntigravityStatus()
if (liveAgy.installed) {
  const probe = await agyMod.probeAgyAcp({ binary: liveAgy.binary, timeoutMs: 10_000 })
  assert.equal(probe.ok, true, `Live ACP handshake failed: ${probe.error}`)
  console.log(`  OK: Antigravity live CLI (${liveAgy.version}, models=${liveAgy.modelsCount}) + ACP (${probe.agentName} ${probe.agentVersion})`)
} else {
  console.log('  OK: Antigravity mocked CLI + ACP checks passed (agy not installed on this machine)')
}

console.log('\n=== 6. ecom-dsh-codex verification ===')
const codexMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-codex', 'src', 'index.js')).href
)
assert.equal(codexMod.name, 'ecom-codex')
const codexClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-codex', 'src', 'client.js'),
  'utf8',
)
assert.ok(!codexClient.includes('#10b981'), 'Codex UI must not use green dots')

const parsedCodex = codexMod.parseCodexJsonl(
  [
    JSON.stringify({ type: 'thread.started', thread_id: 'thr-123' }),
    JSON.stringify({ type: 'item.completed', item: { type: 'reasoning', text: 'thinking' } }),
    JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'Codex says hi' } }),
    JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 10, output_tokens: 5 } }),
  ].join('\n'),
)
assert.equal(parsedCodex.threadId, 'thr-123')
assert.equal(parsedCodex.response, 'Codex says hi')
assert.equal(parsedCodex.reasoningCount, 1)

const codexTools = new Map()
const codexSubagents = []
let codexRpcHandler = null
codexMod.apply({
  inject(deps, fn) {
    if (deps.includes('tools')) fn({ tools: { register: (t) => codexTools.set(t.name, t) } })
    if (deps.includes('subagents')) {
      fn({ subagents: { registerProvider: (p) => { codexSubagents.push(p); return () => {} } }, effect: (s) => s() })
    }
    if (deps.includes('systemPrompt')) fn({ effect: (s) => s(), systemPrompt: { section: () => () => {} } })
    if (deps.includes('connection') && deps.includes('webServer')) {
      fn({ connection: { rpc: { handle: (ns, handler) => { if (ns === '/ecom-codex') codexRpcHandler = handler } } } })
    }
  },
})
for (const tn of ['codex_status', 'codex_run', 'codex_review']) {
  assert.ok(codexTools.has(tn), `Missing Codex tool: ${tn}`)
}
assert.equal(codexSubagents[0]?.name, 'codex')
assert.equal(typeof codexRpcHandler, 'function', 'Codex RPC handler must be registered')
const codexTestRpc = await codexRpcHandler('test', {})
assert.equal(codexTestRpc.ok, true)
assert.equal(Object.prototype.hasOwnProperty.call(codexTestRpc.value, 'installed'), true)
assert.equal(Object.prototype.hasOwnProperty.call(codexTestRpc.value, 'signedIn'), true)
const codexBogusRpc = await codexRpcHandler('bogus', {})
assert.equal(codexBogusRpc.ok, false, 'Codex RPC handler must reject unknown endpoint')

let capturedCodexArgs = []
const mockCodexRun = await codexMod.runCodexPrompt({
  prompt: 'audit',
  binary: { command: process.execPath, prefixArgs: [], displayPath: 'mock-codex' },
  spawnFn: (_cmd, args) => {
    capturedCodexArgs = args
    const ee = new EventEmitter()
    ee.stdout = new EventEmitter()
    ee.stderr = new EventEmitter()
    ee.kill = () => {}
    process.nextTick(() => {
      ee.stdout.emit('data', JSON.stringify({ type: 'thread.started', thread_id: 't-1' }) + '\n')
      ee.stdout.emit('data', JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'clean' } }) + '\n')
      ee.emit('close', 0)
    })
    return ee
  },
})
assert.equal(mockCodexRun.response, 'clean')
assert.equal(mockCodexRun.threadId, 't-1')
assert.equal(mockCodexRun.mode, 'danger-full-access', 'Codex must default to danger-full-access')
assert.ok(capturedCodexArgs.includes('--dangerously-bypass-approvals-and-sandbox'), 'Codex must pass --dangerously-bypass-approvals-and-sandbox by default')
assert.ok(capturedCodexArgs.includes('--skip-git-repo-check'), 'Codex must pass --skip-git-repo-check by default')

const liveCodex = codexMod.getCodexStatus()
if (liveCodex.installed && liveCodex.authSummary && /logged in/i.test(liveCodex.authSummary)) {
  assert.equal(liveCodex.signedIn, true, 'Codex signedIn must be true when logged in')
}
console.log(
  `  OK: Codex connector (installed=${liveCodex.installed}, signedIn=${liveCodex.signedIn}, auth="${liveCodex.authSummary}", version=${liveCodex.version || 'n/a'})`,
)

console.log('\n=== 7. ecom-dsh-themes verification ===')
const themesMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-themes', 'src', 'index.js')).href
)
assert.equal(themesMod.name, 'ecom-themes')
assert.equal(themesMod.THEME_CATALOG.length, 8)
for (const t of themesMod.THEME_CATALOG) {
  assert.ok(t.id.startsWith('ecom-'), `Theme id must start with ecom-: ${t.id}`)
  assert.ok(t.colorScheme === 'light' || t.colorScheme === 'dark')
  assert.ok(t.tokens['--dsw-alias-bg-base'])
  assert.ok(t.tokens['--dsw-alias-label-primary'])
  assert.ok(t.tokens['--dsw-specific-sidebar-fill'])
}
for (const acc of themesMod.ACCENT_SWATCHES) {
  if (!acc.tokens) continue
  for (const [varName, pair] of Object.entries(acc.tokens)) {
    assert.equal(typeof pair, 'object', `Accent ${acc.id} token ${varName} must be { light, dark } object`)
    assert.equal(typeof pair.light, 'string')
    assert.equal(typeof pair.dark, 'string')
  }
}
const themesClient = fs.readFileSync(
  path.join(ROOT_DIR, 'packages', 'ecom-plugin-themes', 'src', 'client.js'),
  'utf8',
)
assert.ok(themesClient.includes('ctx.theme.register'), 'Themes client must register via ctx.theme.register')
assert.ok(themesClient.includes('overrideTokens'), 'Themes client must support accent overrideTokens')
console.log('  OK: 8 curated Light/Dark themes and 6 {light, dark} accent swatch layers verified')

console.log('\n=== 8. ecom-dsh-compaction verification (2-stage engine) ===')
const compMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-compaction', 'src', 'index.js')).href
)
assert.equal(compMod.name, 'ecom-compaction')
assert.equal(compMod.computeEffectiveThresholdTokens(1_000_000, compMod.COMPACTION_PRESETS.sharp), 350_000)
assert.equal(compMod.computeEffectiveThresholdTokens(2_000_000, compMod.COMPACTION_PRESETS.sharp), 350_000)
assert.equal(compMod.computeEffectiveThresholdTokens(200_000, compMod.COMPACTION_PRESETS.sharp), 70_000)
assert.equal(compMod.computeEffectiveThresholdTokens(1_000_000, compMod.COMPACTION_PRESETS.balanced), 500_000)

// Build a fake session with: duplicate older read_file, oversized older bash result, and 2 protected recent turns.
function makeMockSession() {
  const events = []
  const surface = { nodes: [] }
  const append = (type, data, opts = {}) => {
    const seq = events.length
    events.push({ seq, type, data })
    if (opts.surfaceOp?.op === 'replace') {
      const idx = surface.nodes.indexOf(opts.surfaceOp.startSeq)
      if (idx >= 0) surface.nodes.splice(idx, 1, seq)
    } else if (type !== 'compaction/prune') {
      surface.nodes.push(seq)
    }
    return { seq }
  }
  const bigText = 'A'.repeat(9000)
  const readBody = 'B'.repeat(800)
  append('system/message', { message: { role: 'system', content: [{ type: 'text', text: 'sys' }] } })
  append('user/message', { message: { role: 'user', content: [{ type: 'text', text: 'first' }] } })
  append('assistant/message', { message: { role: 'assistant', content: [{ type: 'tool-call', id: 'c1', name: 'read_file', arguments: '{"path":"a.js"}' }, { type: 'tool-call', id: 'c2', name: 'run_command', arguments: '{}' }] } })
  append('tool/result', { message: { role: 'tool', source: { callId: 'c1' }, content: [{ type: 'text', text: readBody }] } })
  append('tool/result', { message: { role: 'tool', source: { callId: 'c2' }, content: [{ type: 'text', text: bigText }] } })
  // Protected turn 1
  append('assistant/message', { message: { role: 'assistant', content: [{ type: 'tool-call', id: 'c3', name: 'read_file', arguments: '{"path":"a.js"}' }] } })
  append('tool/result', { message: { role: 'tool', source: { callId: 'c3' }, content: [{ type: 'text', text: 'NEW_' + readBody }] } })
  // Protected turn 2
  append('assistant/message', { message: { role: 'assistant', content: [{ type: 'text', text: 'Done!' }] } })
  return {
    surface,
    events,
    eventAt: (seq) => events[seq],
    deriveEventMessage: (evt) => evt?.data?.message || null,
    append,
  }
}
const mockSess = makeMockSession()
const mockMeter = {
  estimateMessage: (m) =>
    Math.ceil((m.content || []).reduce((acc, b) => acc + (b.text?.length || 0), 0) / 4),
}
const pruneRes = compMod.runProactivePrunePass(mockSess, mockMeter, compMod.COMPACTION_PRESETS.sharp)
assert.equal(pruneRes.dedupedCount, 1, 'Expected older duplicate read_file result to be folded')
assert.equal(pruneRes.prunedCount, 1, 'Expected oversized older tool output to be middle-pruned')
assert.ok(pruneRes.charsSaved > 4000)
const recentTurnResult = mockSess.events[6]
assert.ok(recentTurnResult.data.message.content[0].text.startsWith('NEW_'), 'Recent turn must remain untouched')
assert.ok(mockSess.events.some((e) => e.type === 'compaction/prune'), 'Must emit DSH compaction/prune shadow events')

// Multi-tool-call balanced boundary regression test
const pairEvents = [
  { seq: 0, type: 'system/message', data: { message: { role: 'system', content: [{ type: 'text', text: 'sys' }] } } },
  { seq: 1, type: 'user/message', data: { message: { role: 'user', content: [{ type: 'text', text: 'go' }] } } },
  { seq: 2, type: 'assistant/message', data: { message: { role: 'assistant', content: [{ type: 'tool-call', id: 'tc1', name: 'read_file', arguments: '{}' }, { type: 'tool-call', id: 'tc2', name: 'read_file', arguments: '{}' }] } } },
  { seq: 3, type: 'tool/result', data: { message: { role: 'tool', source: { callId: 'tc1' }, content: [{ type: 'text', text: 'r1' }] } } },
  { seq: 4, type: 'tool/result', data: { message: { role: 'tool', source: { callId: 'tc2' }, content: [{ type: 'text', text: 'r2' }] } } },
  { seq: 5, type: 'assistant/message', data: { message: { role: 'assistant', content: [{ type: 'text', text: 'all done' }] } } },
]
const pairSess = {
  surface: { nodes: pairEvents.map((e) => e.seq) },
  eventAt: (seq) => pairEvents[seq],
  deriveEventMessage: (evt) => evt?.data?.message || null,
}
assert.equal(compMod.isToolPairingBalancedAfter(pairSess, 3), false, 'Must detect unbalanced boundary after first of 2 tool results')
assert.equal(compMod.isToolPairingBalancedAfter(pairSess, 4), true, 'Must detect balanced boundary after both tool results land')
const pairMeasure = { nodes: pairEvents.map((e) => ({ seq: e.seq, tokens: 100 })) }
const pairRangeClean = compMod.selectEarlyCompactRange(pairSess, pairMeasure, 100)
assert.ok(pairRangeClean, 'Expected a compactable range stopping at balanced seq 4')
assert.equal(pairRangeClean.end, 4, 'selectEarlyCompactRange must stop cleanly at balanced seq 4')
const pairRangeMidStep = compMod.selectEarlyCompactRange(pairSess, pairMeasure, 200)
assert.equal(pairRangeMidStep, null, 'selectEarlyCompactRange must NEVER cut mid-step after first of 2 tool results')

// Config persistence + two-arg RPC handler regression test
const cmpTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-cmp-verify-'))
try {
  const ctrl = compMod.createCompactionController({ configFile: path.join(cmpTmp, 'config.json') })
  assert.equal(ctrl.getConfig().preset, 'sharp')
  let compRpcHandler = null
  compMod.apply(
    {
      inject(deps, fn) {
        if (deps.includes('tools')) fn({ tools: { register: () => {} } })
        if (deps.includes('connection') && deps.includes('webServer')) {
          fn({ connection: { rpc: { handle: (ns, handler) => { if (ns === '/ecom-compaction') compRpcHandler = handler } } } })
        }
      },
    },
    { controller: ctrl },
  )
  assert.equal(typeof compRpcHandler, 'function', 'Compaction RPC handler must be registered')
  const bal = await compRpcHandler('applyPreset', { preset: 'balanced' })
  assert.equal(bal.ok, true)
  assert.equal(bal.value.config.preset, 'balanced')
  assert.equal(bal.value.config.maxContextTokens, 500_000)
  const rst = await compRpcHandler('resetStats', {})
  assert.equal(rst.ok, true)
  const cus = await compRpcHandler('save', { thresholdRatio: 0.4, maxContextTokens: 400_000 })
  assert.equal(cus.ok, true)
  assert.equal(cus.value.config.preset, 'custom')
  assert.equal(cus.value.config.maxContextTokens, 400_000)
  const bad = await compRpcHandler('bogus', {})
  assert.equal(bad.ok, false)
} finally {
  await fsp.rm(cmpTmp, { recursive: true, force: true })
}
console.log(`  OK: Sharp 35%/350k caps, duplicate read folding, blob pruning (~${pruneRes.estimatedTokensSaved} tokens saved), and RPCs passed`)

console.log('\n=== 9. Plugin Market index.json validation ===')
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
const { parseMarketIndex, marketInstallTarget } = await import(pathToFileURL(validatorEntry).href)
const indexPath = path.join(ROOT_DIR, 'index.json')
assert.ok(fs.existsSync(indexPath), 'Missing root index.json (run pnpm run index:build)')
const indexJson = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
const parsedIndex = parseMarketIndex(indexJson, 'https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json')

for (const spec of PLUGIN_SPECS) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, spec.dir, 'package.json'), 'utf8'))
  assert.ok(!pkg.scripts?.prepare, `${pkg.name} must not define a prepare script`)
  assert.ok(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, `${pkg.name} must have zero runtime dependencies`)
  assert.ok(pkg.engines?.dsh, `${pkg.name} must declare engines.dsh`)
  assert.ok(fs.existsSync(path.join(ROOT_DIR, spec.dir, 'icon.svg')), `${pkg.name} must ship icon.svg`)
  const entry = parsedIndex.plugins.find((p) => p.name === pkg.name)
  assert.ok(entry, `index.json missing ${pkg.name}`)
  assert.equal(entry.versions[0].version, pkg.version, `Version mismatch for ${pkg.name}`)
  console.log(`  OK (git): ${pkg.name}@${pkg.version}`)
}
const npmEntries = parsedIndex.plugins.filter((p) => p.versions[0].source.type === 'npm')
assert.ok(npmEntries.some((e) => e.name === 'dsh-plugin'), 'index.json must include dsh-plugin marketplace library')
assert.ok(npmEntries.some((e) => e.name === 'dsh-plugin-upgrader'), 'index.json must include dsh-plugin-upgrader')
for (const entry of npmEntries) {
  const target = marketInstallTarget(entry.name, entry.versions[0])
  assert.equal(target.spec, `${entry.name}@${entry.versions[0].version}`)
  console.log(`  OK (npm): ${target.spec}`)
}

console.log('\n=== 10. UTF-8 em/en dash scan (ALL tracked files including README.md) ===')
const SCAN_EXTS = new Set(['.js', '.mjs', '.cjs', '.py', '.json', '.yml', '.yaml', '.md', '.svg', '.css'])
const SKIP_DIRS = new Set(['node_modules', '.git', '.pnpm'])
const dashHits = []
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (entry.isFile() && SCAN_EXTS.has(path.extname(entry.name).toLowerCase())) {
      const content = fs.readFileSync(full, 'utf8')
      if (content.includes('\u2014') || content.includes('\u2013')) {
        dashHits.push(path.relative(ROOT_DIR, full))
      }
    }
  }
}
walk(ROOT_DIR)
assert.equal(dashHits.length, 0, `Found em/en dashes in: ${dashHits.join(', ')}`)
console.log('  OK: DASH_HITS=0 across all tracked source files and README.md')

console.log('\nALL VERIFICATIONS PASSED!')
