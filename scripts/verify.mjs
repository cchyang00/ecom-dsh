import assert from 'node:assert/strict'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import { register } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT_DIR, runNodeScriptOrExit, runPnpmOrExit } from './_lib.mjs'

console.log('=== 1. env:check ===')
runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'env.mjs'), ['check'])

console.log('\n=== 2. plugins:list ===')
const listRes = runNodeScriptOrExit(path.join(ROOT_DIR, 'scripts', 'plugins.mjs'), ['list'], {
  stdio: ['ignore', 'pipe', 'inherit'],
  encoding: 'utf8',
})
const listLines = listRes.stdout.split(/\r?\n/).slice(0, 40)
console.log(listLines.join('\n'))

console.log('\n=== 3. dump-config assertions ===')
const dumpRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'dsh.mjs'),
  ['--profile', 'web', '--dump-config'],
  {
    stdio: ['ignore', 'pipe', 'inherit'],
    encoding: 'utf8',
  },
)
const dumpOut = dumpRes.stdout
const needles = [
  'llm-pi-ai-kimi-code',
  'llm-pi-ai-kimi',
  'llm-pi-ai-alibaba-studio',
  'llm-pi-ai-alibaba-coding',
  'llm-pi-ai-glm-coding',
  'mcp-server-composio',
  'mcp-server-playwright',
  'toolLoading: on-demand',
  'ecom-native-tools',
  'ecom-skills',
  'preset-ecommerce',
  'client-ui-connectors',
  'ecom-bots',
]
for (const needle of needles) {
  if (dumpOut.includes(needle)) {
    console.log(`  OK: ${needle}`)
  } else {
    console.error(`  MISSING: ${needle}`)
    process.exit(1)
  }
}

console.log('\n=== 4. agent-browser version ===')
runPnpmOrExit(['exec', 'agent-browser', '--version'])

console.log('\n=== 5. native tool smoke test ===')
const pnpmDir = path.join(ROOT_DIR, 'node_modules', '.pnpm')
const hit = fs.readdirSync(pnpmDir).find((d) => d.startsWith('@deepseek-ai+dsh-tools@'))
if (!hit) {
  console.error('Error: could not locate @deepseek-ai+dsh-tools@* in node_modules/.pnpm')
  process.exit(1)
}
const toolsEntry = path.resolve(
  pnpmDir,
  hit,
  'node_modules',
  '@deepseek-ai',
  'dsh-tools',
  'lib',
  'index.js',
)
const toolsUrl = pathToFileURL(toolsEntry).href
const loaderSrc = `export async function resolve(specifier, ctx, next) { if (specifier === '@deepseek-ai/dsh-tools') return { url: ${JSON.stringify(toolsUrl)}, shortCircuit: true }; return next(specifier, ctx); }`
register(`data:text/javascript,${encodeURIComponent(loaderSrc)}`)

const bundleEntry = path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'src', 'index.js')
const mod = await import(pathToFileURL(bundleEntry).href)
assert.equal(mod.name, 'ecom-native-tools')

let registeredTool = null
mod.apply({
  tools: {
    register(tool) {
      registeredTool = tool
    },
  },
})

assert.ok(registeredTool, 'expected ecom_campaign_scaffold to register')
assert.equal(registeredTool.name, 'ecom_campaign_scaffold')

const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-dsh-test-'))
const prev = process.cwd()
try {
  process.chdir(tmp)
  const result = await registeredTool.execute({
    slug: 'Test Campaign 01!',
    productName: 'Sleep Patch',
    offer: 'Buy 2 Get 1 Free',
    channel: 'taboola',
  })
  assert.equal(result.created.length, 5)
  assert.equal(result.skipped.length, 0)

  const rerun = await registeredTool.execute({
    slug: 'test-campaign-01',
    productName: 'Sleep Patch',
  })
  assert.equal(rerun.created.length, 0)
  assert.equal(rerun.skipped.length, 5)

  await assert.rejects(
    () => registeredTool.execute({ slug: 'ok', productName: 'X', baseDir: '../escape' }),
    /escapes workspace root/i,
  )
  console.log(
    '  OK: ecom_campaign_scaffold registered via real defineTool(), created 5 files, skipped existing, rejected traversal',
  )
} finally {
  process.chdir(prev)
  await fsp.rm(tmp, { recursive: true, force: true })
}

console.log('\n=== 6. Bot Hub & RPC smoke test ===')
const botsStore = await import(pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-bots', 'src', 'store.js')).href)
const starterBots = botsStore.listBots(ROOT_DIR)
const builder = starterBots.find((b) => b.id === 'harness-builder')
assert.ok(builder, 'expected harness-builder starter bot under bots/')
assert.ok(builder.skills.some((s) => s.name === 'bot-architect' && s.found), 'expected bot-architect skill resolved')
assert.ok(builder.skills.some((s) => s.name === 'dsh-plugin-author' && s.found), 'expected dsh-plugin-author skill resolved')
assert.ok(builder.toolkits.length >= 2, 'expected harness-builder toolkits')

const botsMod = await import(pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-bots', 'src', 'index.js')).href)
assert.equal(botsMod.name, 'ecom-bots')

const botTools = new Map()
const activationCalls = []
let rpcHandler = null
let promptSection = null

const mockCtx = {
  tools: {
    register(tool) {
      botTools.set(tool.name, tool)
    },
  },
  get(serviceName) {
    if (serviceName === 'subagents') {
      return {
        async startActivation(spec) {
          activationCalls.push(spec)
          return { name: spec.name || 'agent-1' }
        },
      }
    }
    return undefined
  },
  inject(deps, fn) {
    if (deps.includes('tools')) {
      fn({
        tools: {
          register(tool) {
            botTools.set(tool.name, tool)
          },
        },
        get(serviceName) {
          return mockCtx.get(serviceName)
        },
      })
    }
    if (deps.includes('systemPrompt')) {
      fn({
        effect(setup) {
          setup()
        },
        systemPrompt: {
          section(def) {
            promptSection = def
            return () => {}
          },
        },
      })
    }
    if (deps.includes('connection') && deps.includes('webServer')) {
      fn({
        effect(setup) {
          setup()
        },
        connection: {
          rpc: {
            handle(channel, handler) {
              assert.equal(channel, '/ecom-bots')
              rpcHandler = handler
              return async () => {}
            },
          },
        },
      })
    }
  },
}

botsMod.apply(mockCtx)
for (const toolName of ['bot_list', 'bot_inspect', 'bot_run', 'bot_create']) {
  assert.ok(botTools.has(toolName), `expected tool ${toolName} to register`)
}
assert.ok(promptSection && promptSection.name === 'ecom-bots', 'expected systemPrompt section')
assert.ok(rpcHandler, 'expected /ecom-bots rpc handler')
assert.ok(promptSection.text().includes('harness-builder'), 'expected roster to list harness-builder')

const botTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-bots-test-'))
const prevCwd = process.cwd()
try {
  process.chdir(botTmp)
  const created = await botTools.get('bot_create').execute({
    name: 'Test Copy Bot',
    tagline: 'Writes test headlines',
    skills: [],
    starterSkillName: 'headline-test',
    starterSkillDescription: 'Test headline rules',
    starterSkillBody: '# Headline Test\nAlways lead with curiosity.',
    toolkits: [{ id: 'notes', label: 'Notes', kind: 'tool', tools: ['write'] }],
  })
  assert.equal(created.id, 'test-copy-bot')
  assert.ok(created.skills.some((s) => s.name === 'headline-test' && s.found))

  assert.throws(
    () => botsStore.getBot(botTmp, '../escape'),
    /escapes workspace root|invalid slug/i,
  )

  const runRes = await botTools.get('bot_run').execute(
    { botId: 'test-copy-bot', task: 'Write 3 sample hooks' },
    { agent: { id: 'parent-1' }, signal: new AbortController().signal },
  )
  assert.equal(runRes.kind, 'activation')
  assert.equal(runRes.botId, 'test-copy-bot')
  assert.equal(activationCalls.length, 1)
  assert.equal(activationCalls[0].provider, 'spawn')
  assert.equal(activationCalls[0].agentPreset, 'ecommerce')
  assert.ok(activationCalls[0].prompt.includes('Always lead with curiosity.'))

  const rpcList = await botsMod.handleBotsRpc('list', {}, botTmp)
  assert.equal(rpcList.ok, true)
  assert.ok(rpcList.value.bots.some((b) => b.id === 'test-copy-bot'))

  const rpcGet = await botsMod.handleBotsRpc('get', { botId: 'test-copy-bot' }, botTmp)
  assert.equal(rpcGet.ok, true)
  assert.equal(rpcGet.value.id, 'test-copy-bot')

  const rpcSkill = await botsMod.handleBotsRpc('skill', { botId: 'test-copy-bot', skillName: 'headline-test' }, botTmp)
  assert.equal(rpcSkill.ok, true)
  assert.ok(rpcSkill.value.content.includes('Always lead with curiosity.'))

  const rpcCreate = await botsMod.handleBotsRpc(
    'create',
    { name: 'RPC Bot', tagline: 'Via RPC', skills: ['headline-test'] },
    botTmp,
  )
  assert.equal(rpcCreate.ok, true)
  assert.equal(rpcCreate.value.id, 'rpc-bot')
  assert.ok(
    rpcCreate.value.skills.some((s) => s.name === 'headline-test' && s.found && s.source === 'shared-bot'),
    'expected shared-bot skill from another bot to resolve',
  )

  const rpcDel = await botsMod.handleBotsRpc('delete', { botId: 'rpc-bot' }, botTmp)
  assert.equal(rpcDel.ok, true)
  assert.equal(rpcDel.value.deleted, true)

  console.log(
    '  OK: harness-builder resolved, 4 bot tools + systemPrompt + /ecom-bots RPC passed (list/get/skill/create/run/delete)',
  )
} finally {
  process.chdir(prevCwd)
  await fsp.rm(botTmp, { recursive: true, force: true })
}

console.log('\n=== 7. Remote launcher dry-run check ===')
const remoteRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'remote.mjs'),
  ['--mode', 'lan', '--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
const remoteInfo = JSON.parse(remoteRes.stdout)
assert.equal(remoteInfo.resolvedMode, 'lan')
assert.ok(remoteInfo.lanIp && /^\d+\.\d+\.\d+\.\d+$/.test(remoteInfo.lanIp))
console.log(`  OK: remote.mjs --mode lan --dry-run -> ${remoteInfo.url}`)

console.log('\n=== 8. Desktop app launcher dry-run check ===')
const appRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'app.mjs'),
  ['--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
const appInfo = JSON.parse(appRes.stdout)
assert.equal(appInfo.port, 3080)
assert.equal(appInfo.url, 'http://127.0.0.1:3080')
assert.ok(appInfo.appProfileDir, 'expected appProfileDir')
console.log(`  OK: app.mjs --dry-run -> browser=${appInfo.browser}`)

console.log('\n=== 9. Updater & shortcut installer dry-run check ===')
const updRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'update.mjs'),
  ['--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
const updInfo = JSON.parse(updRes.stdout)
assert.ok(Array.isArray(updInfo.bundles) && updInfo.bundles.includes('./packages/ecom-bots'))
assert.ok(updInfo.bundles.includes('./packages/ecom-harness-bundle'))

const scRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'install-shortcuts.mjs'),
  ['--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
const scInfo = JSON.parse(scRes.stdout)
assert.ok(scInfo.iconPath.endsWith('ecom-harness.ico'))
console.log(`  OK: update.mjs (${updInfo.bundles.length} bundles) + install-shortcuts.mjs dry-run passed`)

console.log('\nAll verification checks passed.')
