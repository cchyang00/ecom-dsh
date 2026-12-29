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
  'llm-pi-ai-openrouter',
  'llm-pi-ai-kimi-code',
  'llm-pi-ai-kimi',
  'llm-pi-ai-alibaba-studio',
  'llm-pi-ai-alibaba-coding',
  'llm-pi-ai-glm-coding',
  'mcp-server-composio',
  'mcp-server-playwright',
  'toolLoading: on-demand',
  'ecom-core',
  'ecom-skills',
  'client-ui-connectors',
  'ecom-bots',
  'ecom-composio',
  'ecom-composio-skills',
  'credentialKey: mcp-client/composio',
  'ecom-browser',
  'ecom-browser-skills',
  'ecom-computer-use',
  'ecom-computer-use-skills',
  'ecom-memory',
  'ecom-memory-skills',
  'ecom-workflows',
  'thresholdRatio: 0.334',
  'thresholdRatio: 0.35',
]
for (const needle of needles) {
  if (dumpOut.includes(needle)) {
    console.log(`  OK: ${needle}`)
  } else {
    console.error(`  MISSING: ${needle}`)
    process.exit(1)
  }
}
for (const disabledNeedle of ['ecom-creative']) {
  if (dumpOut.includes(disabledNeedle)) {
    console.error(`  SHOULD BE DISABLED: ${disabledNeedle}`)
    process.exit(1)
  }
  console.log(`  OK (disabled): ${disabledNeedle}`)
}

// Verify Antigravity-simple UI patch (extra modes & recommendation clutter disabled, CUA uses standard)
for (const rowId of [
  'preset-chat',
  'preset-ptc',
  'preset-minimal',
  'preset-cordis',
  'action-cards',
  'client-ui-action-cards',
  'creation-recommendations',
  'client-ui-creation-recommendations',
  'plugin-recommendations',
  'client-ui-plugin-recommendations',
  'deepseek-chat-import',
  'ui-agent-preset',
  'ui-permission',
]) {
  const re = new RegExp(`- id: ${rowId}\\b[\\s\\S]*?(?=\\n- id: |\\n# ==|$)`)
  const m = dumpOut.match(re)
  if (!m || !/\n  disabled: true\b/.test(m[0])) {
    console.error(`  EXPECTED disabled: true for ${rowId}`)
    process.exit(1)
  }
  console.log(`  OK (simple-ui disabled): ${rowId}`)
}
const cuaMatch = dumpOut.match(/- id: cua-windows\b[\s\S]*?(?=\n    - id: |\n- id: |$)/)
assert.ok(cuaMatch && cuaMatch[0].includes('agentPreset: standard'), 'expected cua-windows to use agentPreset: standard')
console.log('  OK (simple-ui): cua-windows -> agentPreset: standard')

console.log('\n=== 4. agent-browser version ===')
runPnpmOrExit(['exec', 'agent-browser', '--version'])

console.log('\n=== 5. Core bundle (/learn command & universal skills) smoke test ===')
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
assert.equal(mod.name, 'ecom-core')

const registeredCmds = new Map()
let corePrompt = null
mod.apply({
  inject(deps, fn) {
    if (deps.includes('commands')) {
      fn({
        commands: {
          register(cmd) {
            registeredCmds.set(cmd.name, cmd)
          },
        },
      })
    }
    if (deps.includes('systemPrompt')) {
      fn({
        effect: (s) => s(),
        systemPrompt: {
          section(def) {
            corePrompt = def
            return () => {}
          },
        },
      })
    }
  },
})

const learnCmd = registeredCmds.get('learn')
const teamworkCmd = registeredCmds.get('teamwork')
const grillMeCmd = registeredCmds.get('grill-me')
const scheduleCmd = registeredCmds.get('schedule')
assert.ok(learnCmd && learnCmd.name === 'learn', 'expected /learn command to register')
assert.ok(teamworkCmd && teamworkCmd.name === 'teamwork', 'expected /teamwork command to register')
assert.ok(grillMeCmd && grillMeCmd.name === 'grill-me', 'expected /grill-me command to register')
assert.ok(scheduleCmd && scheduleCmd.name === 'schedule', 'expected /schedule command to register')
assert.ok(corePrompt && corePrompt.name === 'ecom-core', 'expected ecom-core systemPrompt section')

const followups = []
const cmdRes = learnCmd.handler({
  rawInput: 'save our OAuth convention',
  attachments: [],
  agent: {
    followup(msg) {
      followups.push(msg)
    },
  },
})
assert.equal(cmdRes.kind, 'success')
assert.equal(followups.length, 1)
assert.equal(followups[0].role, 'user')
assert.ok(followups[0].content[0].text.includes('save our OAuth convention'))

const twFollowups = []
const twRes = teamworkCmd.handler({
  rawInput: 'audit 3 competitors in parallel',
  attachments: [],
  agent: {
    followup(msg) {
      twFollowups.push(msg)
    },
  },
})
assert.equal(twRes.kind, 'success')
assert.equal(twFollowups.length, 1)
assert.ok(twFollowups[0].content[0].text.includes('subagent-teamwork'))

for (const coreSkill of ['bot-skill-creator', 'workflow-creator', 'subagent-teamwork', 'bot-self-improve', 'learn', 'dsh-plugin-author', 'grill-me', 'automation', 'visual-brief']) {
  const skPath = path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', coreSkill, 'SKILL.md')
  assert.ok(fs.existsSync(skPath), `expected core skill ${coreSkill}`)
}
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'workflow-creator', 'rules.json')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'workflow-creator', 'references', 'workflow-blueprint.md')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'subagent-teamwork', 'rules.json')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'subagent-teamwork', 'references', 'teamwork-playbook.md')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'bot-self-improve', 'rules.json')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'skills', 'bot-self-improve', 'references', 'recursive-loop.md')))
assert.ok(mod.buildTeamworkPrompt('audit competitors').includes('subagent-teamwork'))
assert.ok(mod.buildGrillMePrompt('launch plan').includes('grill-me'))
assert.ok(mod.buildSchedulePrompt('daily check').includes('automation'))
const gmFollowups = []
const gmRes = grillMeCmd.handler({ rawInput: 'launch plan', attachments: [], agent: { followup: (m) => gmFollowups.push(m) } })
assert.equal(gmRes.kind, 'success')
assert.equal(gmFollowups.length, 1)
const schFollowups = []
const schRes = scheduleCmd.handler({ rawInput: 'daily check', attachments: [], agent: { followup: (m) => schFollowups.push(m) } })
assert.equal(schRes.kind, 'success')
assert.equal(schFollowups.length, 1)

// Verify Adaptive Auto Intelligence classifier, clamping, mid-turn escalation, and RPC persistence
const autoIntelMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-harness-bundle', 'src', 'auto-intelligence.js')).href
)
assert.equal(autoIntelMod.classifyTaskDifficulty({ text: 'hi thanks' }).tier, 'low')
assert.equal(autoIntelMod.classifyTaskDifficulty({ text: 'Draft a short welcome email for new subscribers' }).tier, 'medium')
assert.equal(
  autoIntelMod.classifyTaskDifficulty({
    text: 'Debug this AssertionError stack trace and design a multi-agent workflow architecture with security audit checks',
  }).tier,
  'high',
)
assert.ok(
  ['medium', 'high', 'xhigh'].includes(
    autoIntelMod.classifyTaskDifficulty({ text: 'check status', step: 5, hadToolError: true }).tier,
  ),
)
assert.equal(autoIntelMod.pickEffortForModel('low', ['low', 'medium', 'high']), 'low')
assert.equal(autoIntelMod.pickEffortForModel('xhigh', ['low', 'medium', 'high']), 'high')
assert.equal(autoIntelMod.pickEffortForModel('xhigh', ['off', 'low', 'medium', 'high', 'xhigh']), 'xhigh')
assert.equal(autoIntelMod.pickEffortForModel('high', []), undefined)

const aiTmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-dsh-ai-'))
try {
  const aiCfgFile = path.join(aiTmpDir, 'auto-intel.json')
  const aiListeners = new Map()
  const aiSelected = []
  let mockSel = { provider: 'kimi-code', model: 'k3.2-flash', reasoningEffort: 'medium' }
  const mockAiCtx = {
    on(evt, fn) {
      if (!aiListeners.has(evt)) aiListeners.set(evt, [])
      aiListeners.get(evt).push(fn)
    },
    get(key) {
      if (key === 'agents') {
        return {
          get(id) {
            if (id !== 'sess-1') return undefined
            return {
              model: {
                current: () => ({ ...mockSel }),
                select: (next) => {
                  mockSel = { ...next }
                  aiSelected.push({ ...next })
                },
              },
            }
          },
        }
      }
      return undefined
    },
  }
  const emitAi = (evt, a, b) => {
    for (const fn of aiListeners.get(evt) || []) fn(a, b)
  }
  const aiInst = autoIntelMod.installAutoIntelligence(mockAiCtx, { configFile: aiCfgFile })
  const sess = { id: 'sess-1' }

  // Simple chat -> low
  emitAi('session/event', sess, { type: 'agent/inbox/spliced', data: { inserted: [{ role: 'user', content: [{ type: 'text', text: 'thanks' }] }] } })
  emitAi('session/event', sess, { type: 'turn/start', data: { turn: 1 } })
  assert.equal(mockSel.reasoningEffort, 'low')

  // Tool error + step/end escalates upward
  emitAi('session/event', sess, { type: 'tool/result', data: { isError: true } })
  emitAi('session/event', sess, { type: 'step/end', data: { step: 1 } })
  assert.equal(mockSel.reasoningEffort, 'medium')

  // Hard architecture prompt -> high
  emitAi('session/event', sess, {
    type: 'user/message',
    data: { role: 'user', content: [{ type: 'text', text: 'Debug this AssertionError stack trace and design a multi-agent workflow architecture with security audit' }] },
  })
  emitAi('session/event', sess, { type: 'turn/start', data: { turn: 2 } })
  assert.equal(mockSel.reasoningEffort, 'high')
  assert.ok(aiSelected.length >= 3)

  // RPC toggle persistence
  const offRes = await aiInst.handleRpc('setEnabled', { enabled: false })
  assert.equal(offRes.ok, true)
  assert.equal(offRes.value.enabled, false)
  const stOff = await aiInst.handleRpc('status', {})
  assert.equal(stOff.value.enabled, false)
  const onRes = await aiInst.handleRpc('setEnabled', { enabled: true })
  assert.equal(onRes.value.enabled, true)
} finally {
  await fsp.rm(aiTmpDir, { recursive: true, force: true })
}
console.log('  OK: /learn + /teamwork commands + Auto Intelligence + core skills passed')

console.log('\n=== 6. Bot Hub & RPC smoke test ===')
const botsStore = await import(pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-bots', 'src', 'store.js')).href)
const starterBots = botsStore.listBots(ROOT_DIR)
const builder = starterBots.find((b) => b.id === 'harness-builder')
assert.ok(builder, 'expected Bot Builder (harness-builder) under bots/')
assert.equal(builder.name, 'Bot Builder', 'expected starter bot renamed to Bot Builder')
assert.ok(builder.skills.some((s) => s.name === 'bot-skill-creator' && s.found), 'expected bot-skill-creator skill resolved')
assert.ok(builder.skills.some((s) => s.name === 'subagent-teamwork' && s.found && s.hardEnforced), 'expected subagent-teamwork skill resolved and hard-enforced')
assert.ok(builder.skills.some((s) => s.name === 'bot-self-improve' && s.found), 'expected bot-self-improve on Bot Builder')
assert.ok(builder.skills.some((s) => s.name === 'learn' && s.found), 'expected learn skill resolved')
assert.ok(builder.toolkits.length >= 2, 'expected harness-builder toolkits')
assert.ok(builder.avatarDataUrl && builder.avatarDataUrl.startsWith('data:image/png;base64,'), 'expected harness-builder avatarDataUrl')

const wfBuilder = starterBots.find((b) => b.id === 'workflow-builder')
assert.ok(wfBuilder, 'expected Workflow Builder (workflow-builder) under bots/')
assert.equal(wfBuilder.name, 'Workflow Builder')
assert.ok(wfBuilder.skills.some((s) => s.name === 'workflow-creator' && s.found && s.hardEnforced), 'expected workflow-creator skill resolved and hard-enforced on Workflow Builder')
assert.ok(wfBuilder.skills.some((s) => s.name === 'subagent-teamwork' && s.found && s.hardEnforced), 'expected subagent-teamwork on Workflow Builder')
assert.ok(wfBuilder.skills.some((s) => s.name === 'bot-self-improve' && s.found), 'expected bot-self-improve on Workflow Builder')
assert.ok(wfBuilder.skills.some((s) => s.name === 'learn' && s.found), 'expected learn skill on Workflow Builder')
assert.ok(wfBuilder.avatarDataUrl && wfBuilder.avatarDataUrl.startsWith('data:image/png;base64,'), 'expected workflow-builder avatarDataUrl')
const presetAvatars = botsStore.listPresetAvatars({ refresh: true })
assert.ok(presetAvatars.length === 12, `expected 12 preset avatars, got ${presetAvatars.length}`)
for (const slug of ['builder', 'researcher', 'strategist', 'writer', 'operator', 'assistant', 'cocoa', 'astro', 'pixel', 'pebble', 'clover', 'cloud']) {
  assert.ok(presetAvatars.some((a) => a.slug === slug && a.dataUrl.startsWith('data:image/png;base64,')), `expected preset avatar ${slug}`)
}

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
for (const toolName of ['bot_list', 'bot_inspect', 'bot_run', 'bot_team_run', 'bot_create', 'bot_update', 'bot_validate', 'bot_set_avatar', 'bot_attach_project', 'bot_team_playbook']) {
  assert.ok(botTools.has(toolName), `expected tool ${toolName} to register`)
}
assert.ok(promptSection && promptSection.name === 'ecom-bots', 'expected systemPrompt section')
assert.ok(rpcHandler, 'expected /ecom-bots rpc handler')
assert.ok(promptSection.text().includes('harness-builder'), 'expected roster to list harness-builder')

const registeredPresets = []
let disposedPresets = 0
const mockAgentPresets = {
  async register(def) {
    registeredPresets.push(def)
    return async () => {
      disposedPresets += 1
    }
  },
}
const syncedIds = await botsMod.syncBotPresets(mockAgentPresets, ROOT_DIR)
assert.ok(syncedIds.includes('bot-harness-builder'), 'expected bot-harness-builder preset synced')
const builderPreset = registeredPresets.find((p) => p.id === 'bot-harness-builder')
assert.ok(builderPreset && builderPreset.name === 'Bot Builder')
const builderCompaction = builderPreset.plugins
  .find((p) => p.id === 'compaction')
  .config.find((p) => p.id === 'compaction-basic')
assert.ok(builderCompaction.config.modelPolicies.some((mp) => mp.thresholdRatio === 0.334))
await botsMod.syncBotPresets(mockAgentPresets, ROOT_DIR)
assert.ok(disposedPresets >= 1, 'expected previous preset disposed on resync')
await botsMod.disposeAllBotPresets()

const botTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-bots-test-'))
const botUserTmp = path.join(botTmp, 'user-bots')
const botLinksTmp = path.join(botUserTmp, 'projects.json')
const prevUserBotsEnv = process.env.ECOM_USER_BOTS_DIR
const prevLinksEnv = process.env.ECOM_PROJECT_BOTS_FILE
process.env.ECOM_USER_BOTS_DIR = botUserTmp
process.env.ECOM_PROJECT_BOTS_FILE = botLinksTmp
const prevCwd = process.cwd()
try {
  process.chdir(botTmp)
  const created = await botTools.get('bot_create').execute({
    name: 'Test Copy Bot',
    tagline: 'Writes test headlines',
    workflow: '1. Pull facts. 2. Draft 3 options.',
    communicationStyle: 'Crisp bullet points only.',
    permissions: {
      mode: 'read-only',
      requireConfirmFor: ['sending emails'],
      rules: 'Never overwrite drafts.',
    },
    skills: [],
    bakedSkills: [
      {
        name: 'composio-baked-demo',
        title: 'Demo Composio Skill',
        description: 'Baked once from Composio',
        content: '# Demo Baked\nUse direct proof lines.',
        composioSlug: 'demo-composio-skill-1234',
      },
    ],
    starterSkillName: 'headline-test',
    starterSkillDescription: 'Test headline rules',
    starterSkillBody: '# Headline Test\nAlways lead with curiosity.',
    toolkits: [{ id: 'notes', label: 'Notes', kind: 'tool', tools: ['write'] }],
  })
  assert.equal(created.id, 'test-copy-bot')
  assert.equal(created.presetId, 'bot-test-copy-bot')
  assert.equal(created.permissions.mode, 'read-only')
  assert.ok(created.composioSources.some((s) => s.slug === 'demo-composio-skill-1234'))
  assert.ok(created.skills.some((s) => s.name === 'composio-baked-demo' && s.found && s.fromComposio))
  assert.ok(created.skills.some((s) => s.name === 'headline-test' && s.found))

  const persona = botsStore.buildBotPersonaPrefix(created)
  assert.ok(persona.includes('## How You Work'))
  assert.ok(persona.includes('## How You Communicate'))
  assert.ok(persona.includes('Crisp bullet points only.'))
  assert.ok(persona.includes('## Permission Rules & Boundaries'))
  assert.ok(persona.includes('read-only'))
  assert.ok(persona.includes('Use direct proof lines.'))

  const updated = await botTools.get('bot_update').execute({
    botId: 'test-copy-bot',
    communicationStyle: 'Super brief plain English.',
  })
  assert.equal(updated.communicationStyle, 'Super brief plain English.')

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
  assert.equal(activationCalls[0].agentPreset, 'standard')
  assert.ok(activationCalls[0].prompt.includes('Always lead with curiosity.'))

  const teamRes = await botTools.get('bot_team_run').execute(
    {
      assignments: [
        { botId: 'test-copy-bot', task: 'Draft 3 hooks' },
        { botId: 'test-copy-bot', task: 'Verify proof points' },
      ],
    },
    { agent: { id: 'parent-1' }, signal: new AbortController().signal },
  )
  assert.equal(teamRes.kind, 'team-activation')
  assert.equal(teamRes.count, 2)
  assert.equal(teamRes.teammates.length, 2)
  assert.equal(activationCalls.length, 3)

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

  // Simple preset portrait auto-picking, uniqueness & switching checks
  assert.equal(created.avatar, 'preset:writer', 'expected Test Copy Bot to auto-pick preset:writer')
  assert.ok(created.skills.some((s) => s.name === 'bot-self-improve'), 'expected new bots to auto-attach bot-self-improve')
  const secondWriterAvatar = botsStore.pickPresetAvatar({
    name: 'Ad Copy Bot Two',
    tagline: 'Writes scripts',
    existingAvatars: ['preset:writer'],
  })
  assert.notEqual(secondWriterAvatar, 'preset:writer', 'must assign a unique unused avatar when role default is already taken')
  assert.ok(secondWriterAvatar.startsWith('preset:'), 'expected valid preset avatar slug')
  assert.equal(botsStore.pickPresetAvatar({ name: 'Competitor Scout', tagline: 'Finds trends' }), 'preset:researcher')
  assert.equal(botsStore.pickPresetAvatar({ name: 'Media Buyer', tagline: 'Scales ads' }), 'preset:strategist')
  assert.equal(botsStore.pickPresetAvatar({ name: 'Support Agent', tagline: 'Handles tickets' }), 'preset:operator')
  assert.equal(botsStore.pickPresetAvatar({ name: 'Plugin Dev', tagline: 'Builds harness tools' }), 'preset:builder')
  assert.equal(botsStore.pickPresetAvatar({ name: 'Helper', tagline: 'General Q&A' }), 'preset:assistant')
  const switchedAvatar = await botTools.get('bot_set_avatar').execute({ botId: 'test-copy-bot', preset: 'researcher' })
  assert.equal(switchedAvatar.avatar, 'preset:researcher')
  assert.ok(switchedAvatar.avatarDataUrl.startsWith('data:image/png;base64,'))

  console.log(
    '  OK: Bot Builder resolved, 10 bot tools + preset portrait picker + systemPrompt + /ecom-bots RPC passed',
  )
} finally {
  process.chdir(prevCwd)
  if (prevUserBotsEnv === undefined) delete process.env.ECOM_USER_BOTS_DIR
  else process.env.ECOM_USER_BOTS_DIR = prevUserBotsEnv
  if (prevLinksEnv === undefined) delete process.env.ECOM_PROJECT_BOTS_FILE
  else process.env.ECOM_PROJECT_BOTS_FILE = prevLinksEnv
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
for (const expectedBundle of [
  './packages/ecom-harness-bundle',
  './packages/ecom-bots',
  './packages/ecom-plugin-composio',
  './packages/ecom-plugin-browser',
  './packages/ecom-plugin-computer-use',
  './packages/ecom-plugin-memory',
  './packages/ecom-plugin-ops',
  './packages/ecom-workflows',
]) {
  assert.ok(Array.isArray(updInfo.bundles) && updInfo.bundles.includes(expectedBundle), `expected ${expectedBundle}`)
}
for (const offBundle of ['./packages/ecom-plugin-creative']) {
  assert.ok(!updInfo.bundles.includes(offBundle), `expected ${offBundle} disabled`)
}
assert.ok(Array.isArray(updInfo.disabledBundles) && updInfo.disabledBundles.includes('ecom-dsh-creative'))

const scRes = runNodeScriptOrExit(
  path.join(ROOT_DIR, 'scripts', 'install-shortcuts.mjs'),
  ['--dry-run'],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
)
const scInfo = JSON.parse(scRes.stdout)
assert.ok(scInfo.iconPath.endsWith('ecom-harness.ico'))
console.log(`  OK: update.mjs (${updInfo.bundles.length} bundles) + install-shortcuts.mjs dry-run passed`)

console.log('\n=== 10. Official Plugins smoke tests (Composio, Browser, Computer Use) ===')
// 10a. Composio plugin
const composioMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-composio', 'src', 'index.js')).href
)
assert.equal(composioMod.name, 'ecom-composio')
const composioTools = new Map()
let composioRpc = null
let composioPrompt = null
composioMod.apply({
  get() {
    return undefined
  },
  inject(deps, fn) {
    if (deps.includes('tools')) {
      fn({
        tools: { register: (t) => composioTools.set(t.name, t) },
        get: () => undefined,
      })
    }
    if (deps.includes('systemPrompt')) {
      fn({
        effect: (s) => s(),
        systemPrompt: {
          section: (def) => {
            composioPrompt = def
            return () => {}
          },
        },
      })
    }
    if (deps.includes('connection') && deps.includes('webServer')) {
      fn({
        connection: {
          rpc: {
            handle: (ch, h) => {
              assert.equal(ch, '/ecom-composio')
              composioRpc = h
            },
          },
        },
      })
    }
  },
})
assert.ok(composioTools.has('composio_status'))
assert.ok(composioTools.has('composio_reconnect'))
assert.ok(composioPrompt && composioPrompt.name === 'ecom-composio')
assert.ok(composioRpc)

const composioMockState = {
  state: 'waiting-authorization',
  authorization: null,
  cancelledId: null,
  signedOut: false,
}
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
const mockComposioCtx = {
  get(svc) {
    return svc === 'mcpManager' ? mockMcpManager : undefined
  },
}

const statusRes = await composioMod.handleComposioRpc('status', {}, { ctx: mockComposioCtx })
assert.equal(statusRes.ok, true)
assert.equal(statusRes.value.authMode, 'oauth')
assert.equal(statusRes.value.connected, false)

const startRes = await composioMod.handleComposioRpc(
  'startAuth',
  { openBrowser: false },
  { ctx: mockComposioCtx },
)
assert.equal(startRes.ok, true)
assert.equal(startRes.value.authorization.phase, 'waiting-browser')
assert.ok(startRes.value.authorization.authorizationUrl.startsWith('https://connect.composio.dev/'))

const cancelRes = await composioMod.handleComposioRpc('cancelAuth', { id: 'att-1' }, { ctx: mockComposioCtx })
assert.equal(cancelRes.ok, true)
assert.equal(composioMockState.cancelledId, 'att-1')

const signOutRes = await composioMod.handleComposioRpc('signOut', {}, { ctx: mockComposioCtx })
assert.equal(signOutRes.ok, true)
assert.equal(composioMockState.signedOut, true)

const skillRes = await composioMod.handleComposioRpc('skill', { slug: 'composio' }, { ctx: mockComposioCtx })
assert.equal(skillRes.ok, true)
assert.ok(skillRes.value.content.includes('COMPOSIO_SEARCH_SKILLS'))

// Mock Composio MCP skill search & pull (no live network call)
const mockCallMcp = async (toolName, args) => {
  if (toolName === 'COMPOSIO_SEARCH_SKILLS') {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            skills: [
              { slug: 'ad-audit-flow', title: 'Ad Audit Flow', summary: 'Checks ad metrics and flags waste.' },
            ],
          }),
        },
      ],
    }
  }
  if (toolName === 'COMPOSIO_USE_SKILL') {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            slug: args.slug,
            title: 'Ad Audit Flow',
            summary: 'Checks ad metrics and flags waste.',
            markdown: '# Ad Audit Flow\n\n1. Pull campaigns.\n2. Flag bleeders.',
          }),
        },
      ],
    }
  }
  throw new Error(`Unexpected mock tool: ${toolName}`)
}
const compSearchRes = await composioMod.handleComposioRpc(
  'skills.search',
  { query: 'audit', limit: 5 },
  { ctx: mockComposioCtx, callMcpTool: mockCallMcp },
)
assert.equal(compSearchRes.ok, true)
assert.equal(compSearchRes.value.skills.length, 1)
assert.equal(compSearchRes.value.skills[0].slug, 'ad-audit-flow')
const compPullRes = await composioMod.handleComposioRpc(
  'skills.pull',
  { slug: 'ad-audit-flow' },
  { ctx: mockComposioCtx, callMcpTool: mockCallMcp },
)
assert.equal(compPullRes.ok, true)
assert.ok(compPullRes.value.content.includes('Flag bleeders'))
console.log('  OK: ecom-plugin-composio OAuth tools, RPC (startAuth/cancelAuth/signOut/skills.search/skills.pull), and skill loader passed')

// 10b. Persistent Browser plugin
const browserMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'index.js')).href
)
assert.equal(browserMod.name, 'ecom-browser')
const savedBrowserPort = process.env.ECOM_BROWSER_PORT
delete process.env.ECOM_BROWSER_PORT
assert.equal(browserMod.getBrowserPort(), 9355, 'default browser port must be 9355')
assert.notEqual(browserMod.getBrowserPort(), 9344, 'must never collide with port 9344')
process.env.ECOM_BROWSER_PORT = '9344'
assert.equal(browserMod.getBrowserPort(), 9355, 'reserved port 9344 must be rejected')
if (savedBrowserPort === undefined) delete process.env.ECOM_BROWSER_PORT
else process.env.ECOM_BROWSER_PORT = savedBrowserPort
assert.ok(browserMod.getBrowserProfileDir().includes('agent-browser-profile'))

const browserTools = new Map()
let browserRpc = null
browserMod.apply({
  inject(deps, fn) {
    if (deps.includes('tools')) {
      fn({ tools: { register: (t) => browserTools.set(t.name, t) } })
    }
    if (deps.includes('systemPrompt')) {
      fn({ effect: (s) => s(), systemPrompt: { section: () => () => {} } })
    }
    if (deps.includes('connection') && deps.includes('webServer')) {
      fn({
        connection: {
          rpc: {
            handle: (ch, h) => {
              assert.equal(ch, '/ecom-browser')
              browserRpc = h
            },
          },
        },
      })
    }
  },
})
for (const tn of [
  'browser_status',
  'browser_ensure',
  'browser_open_setup',
  'browser_paced_action',
  'browser_pacing_cooldown',
  'browser_transfer_media',
]) {
  assert.ok(browserTools.has(tn), `expected ${tn}`)
}
assert.ok(browserRpc)
const brSkill = await browserMod.handleBrowserRpc('skill', {})
assert.equal(brSkill.ok, true)
assert.ok(brSkill.value.content.includes('9355'))
assert.ok(Array.isArray(browserMod.STARTER_SETUP_URLS))
assert.ok(!browserMod.STARTER_SETUP_URLS.some((u) => u.includes('admin.shopify.com') || u.includes('business.facebook.com')))
const brStatus = await browserMod.handleBrowserRpc('status', {})
assert.equal(brStatus.ok, true)
assert.equal(brStatus.value.port, 9355)
const brTest = await browserMod.handleBrowserRpc('test', { ensure: false, runCli: false })
assert.equal(brTest.ok, true)
assert.equal(brTest.value.port, 9355)
assert.equal(typeof brTest.value.profilePersisted, 'boolean')

// 10b-ii. Human-paced browser actions, cooldowns, human-gate detection, and media transfer
const pacingMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-browser', 'src', 'pacing.js')).href
)
const pauseVal = pacingMod.pickHumanPauseMs({ minMs: 900, maxMs: 2400, rng: () => 0.5 })
assert.ok(pauseVal >= 900 && pauseVal <= 2400, `expected pause in [900,2400], got ${pauseVal}`)
assert.equal(pacingMod.detectHumanGate('Google Flow workspace ready').blocked, false)
assert.equal(pacingMod.detectHumanGate('https://accounts.google.com/v3/signin/identifier').kind, 'login')
assert.equal(pacingMod.detectHumanGate('2-Step Verification required').kind, '2fa')
assert.equal(pacingMod.detectHumanGate('Please verify you are human (CAPTCHA)').kind, 'captcha')
assert.equal(pacingMod.detectHumanGate('PUBLIC_ERROR_UNUSUAL_ACTIVITY').kind, 'rate_limit')

const brTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-br-pacing-'))
const brStateFile = path.join(brTmp, 'pacing.json')
const brWs = path.join(brTmp, 'ws')
const brTempDir = path.join(brTmp, 'temp-upload')
const brDlDir = path.join(brTmp, 'downloads')
fs.mkdirSync(brWs, { recursive: true })
fs.mkdirSync(brTempDir, { recursive: true })
fs.mkdirSync(brDlDir, { recursive: true })
try {
  const t0 = 1_700_100_000_000
  assert.equal(pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 }).allowed, true)
  pacingMod.recordPacingEvent({ event: 'image', stateFile: brStateFile, now: t0 })
  assert.equal(pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 + 5_000 }).allowed, false)
  assert.equal(pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 + 13_000 }).allowed, true)

  for (let i = 0; i < 6; i += 1) {
    pacingMod.recordPacingEvent({ event: 'video_draft', stateFile: brStateFile, now: t0 + 20_000 + i * 35_000 })
  }
  const vidSpaced = pacingMod.checkPacingCooldown({ action: 'video_draft', stateFile: brStateFile, now: t0 + 20_000 + 5 * 35_000 + 10_000 })
  assert.equal(vidSpaced.allowed, false)
  const vidCapped = pacingMod.checkPacingCooldown({ action: 'video_draft', stateFile: brStateFile, now: t0 + 260_000 })
  assert.equal(vidCapped.allowed, false)
  assert.equal(vidCapped.batchClipsUsed, 6)

  pacingMod.recordPacingEvent({ event: 'unusual_activity', note: 'test', stateFile: brStateFile, now: t0 + 300_000 })
  const brLocked = pacingMod.checkPacingCooldown({ action: 'image', stateFile: brStateFile, now: t0 + 305_000 })
  assert.equal(brLocked.lockoutActive, true)
  pacingMod.resetPacingCooldown({ stateFile: brStateFile })
  assert.equal(pacingMod.checkPacingCooldown({ action: 'video_draft', stateFile: brStateFile, now: t0 + 305_000 }).allowed, true)

  // Mocked paced click (hover -> pause -> click)
  const clickCalls = []
  const clickSleeps = []
  const clickRes = await pacingMod.runPacedBrowserAction({
    port: 9355,
    action: 'click',
    target: '@e12',
    hoverFirst: true,
    rng: () => 0.25,
    sleepFn: async (ms) => clickSleeps.push(ms),
    execFn: ({ args }) => {
      clickCalls.push(args)
      return { status: 0, stdout: 'clicked', stderr: '' }
    },
  })
  assert.equal(clickRes.ok, true)
  assert.equal(clickRes.pausedForHuman, false)
  assert.deepEqual(clickCalls, [['hover', '@e12'], ['click', '@e12']])
  assert.equal(clickSleeps.length, 2)

  // Mocked human-paced typing (focus -> chunked keyboard type with pauses)
  const typeCalls = []
  const typeSleeps = []
  const typeRes = await pacingMod.runPacedBrowserAction({
    port: 9355,
    action: 'type',
    target: '@e5',
    value: 'Warm morning sunlight across a minimal ceramic coffee mug on wood table',
    humanTyping: true,
    rng: () => 0.5,
    sleepFn: async (ms) => typeSleeps.push(ms),
    execFn: ({ args }) => {
      typeCalls.push(args)
      return { status: 0, stdout: 'ok', stderr: '' }
    },
  })
  assert.equal(typeRes.ok, true)
  assert.deepEqual(typeCalls[0], ['focus', '@e5'])
  const kbCalls = typeCalls.filter((c) => c[0] === 'keyboard' && c[1] === 'type')
  assert.ok(kbCalls.length >= 2, 'expected multi-chunk human typing')
  assert.ok(typeSleeps.length >= 2, 'expected pauses between typing chunks')

  // Human-gate stop check on snapshot
  const gateRes = await pacingMod.runPacedBrowserAction({
    port: 9355,
    action: 'snapshot',
    sleepFn: async () => {},
    execFn: () => ({ status: 0, stdout: 'Sign in to continue - https://accounts.google.com/v3/signin', stderr: '' }),
  })
  assert.equal(gateRes.ok, true)
  assert.equal(gateRes.pausedForHuman, true)
  assert.equal(gateRes.gate.kind, 'login')

  // Media transfer bridge (PNG/MP4 magic-byte check, fake reject, traversal block)
  const validPngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])
  const validMp4Bytes = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00])
  const goodSrc = path.join(brWs, 'ref.png')
  const fakeSrc = path.join(brWs, 'fake.png')
  fs.writeFileSync(goodSrc, validPngBytes)
  fs.writeFileSync(fakeSrc, 'not an image at all', 'utf8')
  const brStaged = pacingMod.stageUploadToTemp({ sourcePath: goodSrc, workspaceRoot: brWs, tempDir: brTempDir })
  assert.equal(brStaged.ok, true)
  assert.equal(brStaged.kind, 'image')
  assert.throws(() => pacingMod.stageUploadToTemp({ sourcePath: fakeSrc, workspaceRoot: brWs, tempDir: brTempDir }), /not a valid image/i)
  const brCleaned = pacingMod.cleanupTempUploads({ tempPath: brStaged.tempPath, tempDir: brTempDir })
  assert.equal(brCleaned.removedCount, 1)

  const brDlMp4 = path.join(brDlDir, 'clip.mp4')
  fs.writeFileSync(brDlMp4, validMp4Bytes)
  await assert.rejects(
    () => pacingMod.ingestDownloads({ workspaceRoot: brWs, downloadsDir: brDlDir, folder: '../outside', waitForActiveDownloads: false }),
    /escapes workspace/i,
  )
  const brIngested = await pacingMod.ingestDownloads({
    workspaceRoot: brWs,
    downloadsDir: brDlDir,
    folder: 'outputs/google-flow',
    kind: 'video',
    prefix: 'flow-demo',
    move: true,
    waitForActiveDownloads: false,
  })
  assert.equal(brIngested.ingestedCount, 1)
  assert.ok(brIngested.ingested[0].relPath.endsWith('flow-demo.mp4'))
  assert.ok(!fs.existsSync(brDlMp4))
} finally {
  await fsp.rm(brTmp, { recursive: true, force: true })
}
console.log('  OK: ecom-plugin-browser tools, port 9355 isolation, human pacing, cooldowns, gate stop, and media transfer passed')

// 10c. Computer Use plugin
const cuaMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-computer-use', 'src', 'index.js')).href
)
assert.equal(cuaMod.name, 'ecom-computer-use')
const cuaTools = new Map()
let cuaPrompt = null
cuaMod.apply({
  get(svc) {
    if (svc === 'cuaEnabled') return false
    return undefined
  },
  inject(deps, fn) {
    if (deps.includes('tools')) {
      fn({ tools: { register: (t) => cuaTools.set(t.name, t) } })
    }
    if (deps.includes('systemPrompt')) {
      fn({
        effect: (s) => s(),
        systemPrompt: {
          section: (def) => {
            cuaPrompt = def
            return () => {}
          },
        },
      })
    }
  },
})
assert.ok(cuaTools.has('computer_use_status'))
assert.ok(cuaPrompt && cuaPrompt.name === 'ecom-computer-use')
const cuaStatus = await cuaTools.get('computer_use_status').execute({})
assert.equal(cuaStatus.skillName, 'skydive-computer-use')
assert.equal(typeof cuaStatus.supportedPlatform, 'boolean')
assert.equal(cuaStatus.cuaEnabled, false)
const cuaSkillRpc = await cuaMod.handleComputerUseRpc('skill', {})
assert.equal(cuaSkillRpc.ok, true)
assert.ok(cuaSkillRpc.value.content.includes('cua_run_code'))
console.log('  OK: ecom-plugin-computer-use tool, RPC, and systemPrompt passed')

console.log('\n=== 11. Hermes-style memory plugin tests ===')
const memStore = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-memory', 'src', 'store.js')).href
)
const memMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-memory', 'src', 'index.js')).href
)
assert.equal(memMod.name, 'ecom-memory')

const memTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-mem-test-'))
const sessTmp = path.join(memTmp, 'sessions')
fs.mkdirSync(sessTmp, { recursive: true })
try {
  // Budget enforcement
  const addedUser = memStore.mutateCuratedEntry(memTmp, {
    target: 'user',
    action: 'add',
    content: 'Prefers short plain English replies.',
  })
  assert.ok(addedUser.chars > 0 && addedUser.limit === memStore.USER_CHAR_LIMIT)
  assert.throws(
    () => memStore.writeCuratedMemory(memTmp, 'user', 'x'.repeat(memStore.USER_CHAR_LIMIT + 10)),
    /limit exceeded/i,
  )
  assert.throws(
    () => memStore.writeCuratedMemory(memTmp, 'memory', 'x'.repeat(memStore.MEMORY_CHAR_LIMIT + 10)),
    /limit exceeded/i,
  )

  // Secret blocker (construct token dynamically so secret scanners never flag verify.mjs)
  const fakeSecret = ['s', 'k', '-', 'testfake1234567890abcdef'].join('')
  assert.throws(
    () => memStore.mutateCuratedEntry(memTmp, { target: 'memory', action: 'add', content: `key=${fakeSecret}` }),
    /Blocked secret/i,
  )

  // Frozen per-session snapshot stays stable mid-session, refreshes on invalidate
  const snap1 = memMod.getFrozenMemorySnapshot('sess-a', memTmp, path.join(memTmp, 'proj-alpha'))
  memStore.mutateCuratedEntry(memTmp, {
    target: 'memory',
    action: 'add',
    content: 'Composio uses 1-click OAuth.',
  })
  const snap2 = memMod.getFrozenMemorySnapshot('sess-a', memTmp, path.join(memTmp, 'proj-alpha'))
  assert.equal(snap1, snap2, 'snapshot must remain frozen during session for KV cache')
  memMod.invalidateMemorySnapshot('sess-a')
  const snap3 = memMod.getFrozenMemorySnapshot('sess-a', memTmp, path.join(memTmp, 'proj-alpha'))
  assert.ok(snap3.includes('Composio uses 1-click OAuth.'), 'invalidated snapshot must refresh')
  assert.ok(snap3.includes('Natural Memory Capture'), 'expected Hermes natural memory directive')

  // Project-specific memory isolation by workspace cwd
  const projA = path.join(memTmp, 'proj-alpha')
  const projB = path.join(memTmp, 'proj-beta')
  memStore.mutateProjectEntry(memTmp, projA, { action: 'add', content: 'Alpha uses Postgres.' })
  memStore.mutateProjectEntry(memTmp, projB, { action: 'add', content: 'Beta uses SQLite.' })
  const blockA = memStore.buildMemoryPromptBlock(memTmp, { cwd: projA })
  const blockB = memStore.buildMemoryPromptBlock(memTmp, { cwd: projB })
  assert.ok(blockA.includes('Alpha uses Postgres.') && !blockA.includes('Beta uses SQLite.'), 'project A must stay isolated')
  assert.ok(blockB.includes('Beta uses SQLite.') && !blockB.includes('Alpha uses Postgres.'), 'project B must stay isolated')
  assert.ok(blockA.includes('Composio uses 1-click OAuth.'), 'global basic memory must appear in every project')
  assert.equal(memStore.listProjects(memTmp).length, 2)

  // Auto-memory settings + natural nudge triggers
  const savedSettings = memStore.writeMemorySettings(memTmp, { autoMemory: false, reviewEveryTurns: 4 })
  assert.equal(savedSettings.autoMemory, false)
  assert.equal(savedSettings.reviewEveryTurns, 4)
  assert.equal(memStore.shouldNudgeAutoMemory({ lastUserText: 'Always keep my summaries under 3 bullets.' }).shouldNudge, true)
  assert.equal(memStore.shouldNudgeAutoMemory({ userTurnsSinceReview: 4, reviewEveryTurns: 4 }).shouldNudge, true)
  assert.equal(memStore.shouldNudgeAutoMemory({ userTurnsSinceReview: 4, wroteMemoryThisTurn: true }).shouldNudge, false)
  assert.equal(memStore.shouldNudgeAutoMemory({ userTurnsSinceReview: 1, lastUserText: 'Thanks!' }).shouldNudge, false)

  // Fact ledger + supersede + FTS5 search
  memStore.recordFact(memTmp, { scope: 'global', key: 'compaction-target', value: '500k' })
  memStore.recordFact(memTmp, { scope: 'global', key: 'compaction-target', value: '350k' })
  const activeFacts = memStore.listFacts(memTmp)
  assert.equal(activeFacts.length, 1)
  assert.equal(activeFacts[0].value, '350k')

  // Session JSONL indexing & FTS5 search (plain .jsonl test fixture)
  const fixtureLines = [
    JSON.stringify({ type: 'session', id: 's-demo-1', createdAt: '2026-12-26T00:00:00Z', cwd: memTmp, agentPreset: 'bot-harness-builder' }),
    JSON.stringify({ type: 'session/title', data: { title: 'OAuth Wiring Chat' } }),
    JSON.stringify({ type: 'user/message', seq: 1, data: { content: [{ type: 'text', text: 'How do we link Composio with zero keys?' }] } }),
    JSON.stringify({ type: 'assistant/message', seq: 2, data: { message: { content: [{ type: 'text', text: 'Use native DSH MCP OAuth on connect.composio.dev.' }] } } }),
  ]
  fs.writeFileSync(path.join(sessTmp, 'session.v4.jsonl'), fixtureLines.join('\n') + '\n', 'utf8')
  const syncRes = memStore.syncDshSessions(memTmp, sessTmp)
  assert.equal(syncRes.indexed, 1)
  assert.equal(syncRes.totalMessages, 2)

  const searchRes = memStore.searchMemory(memTmp, { query: 'Composio OAuth', scope: 'all' })
  assert.ok(searchRes.sessions.length >= 1, 'expected FTS5 session match')
  assert.ok(searchRes.sessions[0].title.includes('OAuth Wiring Chat'))

  const rpcMem = await memMod.handleMemoryRpc('search', { query: '350k', scope: 'facts' }, { memoryDir: memTmp, sessionsRoot: sessTmp })
  assert.equal(rpcMem.ok, true)
  assert.equal(rpcMem.value.facts.length, 1)
  const rpcMemSkill = await memMod.handleMemoryRpc('skill', { slug: 'hermes-memory' }, { memoryDir: memTmp, sessionsRoot: sessTmp })
  assert.equal(rpcMemSkill.ok, true)
  assert.ok(rpcMemSkill.value.content.includes('USER.md'))

  // Deep Bot Memory (BOT.md budget, secret block, isolation, bot:<id> lessons, compaction checkpoints)
  const botMemA = memStore.mutateBotEntry(memTmp, 'google-flow-creator', { action: 'add', content: 'Always use 4:5 vertical framing for static ads.' }, 'Google Flow Creator')
  assert.ok(botMemA.chars > 0 && botMemA.limit === memStore.BOT_CHAR_LIMIT)
  assert.throws(
    () => memStore.writeBotMemory(memTmp, 'google-flow-creator', 'x'.repeat(memStore.BOT_CHAR_LIMIT + 10)),
    /limit exceeded/i,
  )
  assert.throws(
    () => memStore.mutateBotEntry(memTmp, 'google-flow-creator', { action: 'add', content: `key=${fakeSecret}` }),
    /Blocked secret/i,
  )
  memStore.mutateBotEntry(memTmp, 'harness-builder', { action: 'add', content: 'Keep starter bots minimal.' }, 'Bot Builder')
  assert.equal(memStore.listBotMemories(memTmp).length, 2)

  const botLesson1 = memStore.recordFact(memTmp, { scope: 'bot:google-flow-creator', key: 'aspect-ratio', value: '1:1', kind: 'lesson' })
  assert.equal(botLesson1.kind, 'lesson')
  const botLesson2 = memStore.recordFact(memTmp, { scope: 'bot:google-flow-creator', key: 'aspect-ratio', value: '4:5 vertical', kind: 'lesson' })
  assert.equal(botLesson2.kind, 'lesson')
  const flowFacts = memStore.listFacts(memTmp, { scope: 'bot:google-flow-creator' })
  assert.equal(flowFacts.length, 1)
  assert.equal(flowFacts[0].value, '4:5 vertical')

  const cp1 = memStore.recordCompactionCheckpoint(memTmp, {
    botId: 'google-flow-creator',
    sessionId: 'sess-flow-1',
    compactionId: 'cmp-001',
    summary: `<compacted-summary>Finished 3 hero ads. Never leak ${fakeSecret}.</compacted-summary>`,
    tokenCount: 350000,
  })
  assert.ok(cp1 && !cp1.summary.includes(fakeSecret) && cp1.summary.includes('[redacted]'), 'checkpoint must redact secrets')
  const cpDup = memStore.recordCompactionCheckpoint(memTmp, {
    botId: 'google-flow-creator',
    sessionId: 'sess-flow-1',
    compactionId: 'cmp-001',
    summary: 'Duplicate summary should not insert again.',
  })
  assert.equal(cpDup.id, cp1.id, 'checkpoint compactionId must deduplicate')
  assert.equal(memStore.listBotCheckpoints(memTmp, { botId: 'google-flow-creator' }).length, 1)

  const cpSearch = memStore.searchMemory(memTmp, { query: 'hero ads', scope: 'checkpoints', botId: 'google-flow-creator' })
  assert.equal(cpSearch.checkpoints.length, 1)
  const flowBlock = memStore.buildMemoryPromptBlock(memTmp, { cwd: projA, botId: 'google-flow-creator' })
  const builderBlock = memStore.buildMemoryPromptBlock(memTmp, { cwd: projA, botId: 'harness-builder' })
  assert.ok(flowBlock.includes('Always use 4:5 vertical framing') && flowBlock.includes('Forever-Chat Compaction Trail'), 'expected bot brain + checkpoint trail')
  assert.ok(!builderBlock.includes('Always use 4:5 vertical framing') && !builderBlock.includes('Finished 3 hero ads'), 'bot memory must stay isolated')

  // Live automatic memory hooks: compaction/summary checkpoint + turn-stopping steer + already-wrote skip + auto-off suppress
  memStore.writeMemorySettings(memTmp, { autoMemory: true, reviewEveryTurns: 6 })
  const memListeners = new Map()
  const steered = []
  memMod.apply(
    {
      inject() {},
      on(evt, fn) {
        if (!memListeners.has(evt)) memListeners.set(evt, [])
        memListeners.get(evt).push(fn)
      },
    },
    { memoryDir: memTmp, sessionsRoot: sessTmp },
  )
  const emitMem = async (evt, ...args) => {
    for (const fn of memListeners.get(evt) || []) await fn(...args)
  }
  const flowSess = { id: 'sess-auto-1', header: { agentPreset: 'bot-google-flow-creator' } }
  const flowAgent = { id: 'sess-auto-1', session: flowSess, steer: (m) => steered.push(m) }

  // 1) compaction/summary records checkpoint and triggers post-compaction steer
  await emitMem('session/event', flowSess, { type: 'turn/start' })
  await emitMem('session/event', flowSess, {
    type: 'compaction/summary',
    data: { compactionId: 'cmp-live-1', summary: [{ type: 'text', text: 'Completed pacing test on Google Flow tab.' }], shadowedTokenCount: 352000 },
  })
  assert.ok(memStore.listBotCheckpoints(memTmp, { botId: 'google-flow-creator' }).some((c) => c.compactionId === 'cmp-live-1'))
  await emitMem('agent/turn-stopping', { agent: flowAgent })
  assert.equal(steered.length, 1, 'expected automatic post-compaction memory steer')
  assert.ok(steered[0].content[0].text.includes('google-flow-creator'))

  // 2) writing memory during turn skips redundant steer
  await emitMem('session/event', flowSess, { type: 'turn/start' })
  await emitMem('session/event', flowSess, { type: 'user/message', data: { content: [{ type: 'text', text: 'Always use 4:5 vertical framing for static ads' }] } })
  await emitMem('tools/result', { name: 'memory_write', agent: flowAgent }, { ok: true })
  await emitMem('agent/turn-stopping', { agent: flowAgent })
  assert.equal(steered.length, 1, 'must skip steer when memory_write already succeeded')

  // 3) preference cue triggers steer; short thanks does not
  await emitMem('session/event', flowSess, { type: 'turn/start' })
  await emitMem('session/event', flowSess, { type: 'user/message', data: { content: [{ type: 'text', text: 'Always use 4:5 vertical framing for static ads' }] } })
  await emitMem('agent/turn-stopping', { agent: flowAgent })
  assert.equal(steered.length, 2, 'expected preference cue steer')

  await emitMem('session/event', flowSess, { type: 'turn/start' })
  await emitMem('session/event', flowSess, { type: 'user/message', data: { content: [{ type: 'text', text: 'ok thanks' }] } })
  await emitMem('agent/turn-stopping', { agent: flowAgent })
  assert.equal(steered.length, 2, 'short thanks must not trigger steer')

  // 4) autoMemory: false suppresses steers
  memStore.writeMemorySettings(memTmp, { autoMemory: false })
  await emitMem('session/event', flowSess, { type: 'turn/start' })
  await emitMem('session/event', flowSess, { type: 'user/message', data: { content: [{ type: 'text', text: 'Always remember this new preference forever.' }] } })
  await emitMem('agent/turn-stopping', { agent: flowAgent })
  assert.equal(steered.length, 2, 'autoMemory off must suppress steers')

  // RPC tests for deep bot memory
  const rpcBotSave = await memMod.handleMemoryRpc('saveFile', { target: 'bot', botId: 'google-flow-creator', content: '- Wait 1-2s between clicks.' }, { memoryDir: memTmp, sessionsRoot: sessTmp })
  assert.equal(rpcBotSave.ok, true)
  const rpcBotStatus = await memMod.handleMemoryRpc('status', { botId: 'google-flow-creator' }, { memoryDir: memTmp, sessionsRoot: sessTmp })
  assert.equal(rpcBotStatus.ok, true)
  assert.ok(rpcBotStatus.value.activeBot.content.includes('Wait 1-2s'))
  const rpcCps = await memMod.handleMemoryRpc('checkpoints', { botId: 'google-flow-creator' }, { memoryDir: memTmp, sessionsRoot: sessTmp })
  assert.equal(rpcCps.ok, true)
  assert.ok(rpcCps.value.length >= 2)

  // Verify ops client hides duplicate remote-connection row and offers Copy URL
  const opsClientSrc = fs.readFileSync(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'client.js'), 'utf8')
  assert.ok(opsClientSrc.includes("data-ecom-hide-settings-row"), 'expected hidden remote-connection marker')
  assert.ok(opsClientSrc.includes("id: 'remote-connection'"), 'expected remote-connection icon override')
  assert.ok(opsClientSrc.includes("'Copy URL'"), 'expected Copy URL button inside Setup & Updates')

  console.log('  OK: Hermes memory + deep bot memory + compaction checkpoints + auto-steer + unified Settings passed')
} finally {
  memMod.invalidateMemorySnapshot()
  await fsp.rm(memTmp, { recursive: true, force: true })
}

console.log('\n=== 12. Mind-map workflows plugin tests ===')
const wfCompiler = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'compiler.js')).href
)
const wfStore = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'store.js')).href
)
const wfMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-workflows', 'src', 'index.js')).href
)
assert.equal(wfMod.name, 'ecom-workflows')

const starterWfs = wfStore.listWorkflows(ROOT_DIR)
const researchWf = starterWfs.find((w) => w.id === 'research-to-action')
assert.ok(researchWf && researchWf.valid, 'expected valid starter workflow research-to-action')
const flowWf = starterWfs.find((w) => w.id === 'google-flow-media')
assert.ok(flowWf && flowWf.valid, 'expected valid workflow google-flow-media')
const fullFlowWf = wfStore.getWorkflow(ROOT_DIR, 'google-flow-media')
assert.ok(!fullFlowWf.nodes.some((n) => Boolean(n.config?.botId)), 'universal workflow google-flow-media must have zero hardcoded botId nodes')
assert.ok(fullFlowWf.compiled.markdown.includes('https://labs.google/fx/tools/flow'))
assert.ok(fullFlowWf.compiled.markdown.includes('browser_paced_action'))
assert.ok(fullFlowWf.compiled.markdown.includes('HARD VALIDATION GATE'))
assert.ok(fullFlowWf.compiled.markdown.includes('HUMAN APPROVAL PAUSE'))
const fullWf = wfStore.getWorkflow(ROOT_DIR, 'research-to-action')
assert.ok(fullWf.nodes.some((n) => n.type === 'bot' && n.config?.botId === 'harness-builder'))
const selfCompiled = wfCompiler.compileWorkflowBlueprint(fullWf, { currentBotId: 'harness-builder' })
assert.ok(selfCompiled.markdown.includes('this is you'), 'must guard against recursive self bot_run')
const subWfCompiled = wfCompiler.compileWorkflowBlueprint({
  id: 'parent-sub-test',
  name: 'Parent Sub Test',
  nodes: [
    { id: 't1', type: 'trigger', title: 'Start' },
    { id: 's1', type: 'subagent', title: 'Run Flow Sub', config: { workflowId: 'google-flow-media', outputLane: 'outputs/clip-1' } },
  ],
  edges: [{ id: 'e1', from: 't1', to: 's1' }],
})
assert.equal(subWfCompiled.ok, true)
assert.ok(subWfCompiled.markdown.includes('workflow_run'))
assert.ok(subWfCompiled.markdown.includes('google-flow-media'))
assert.ok(subWfCompiled.markdown.includes('outputs/clip-1'))

// Test universal workflow_run activation standalone & with optional botId
const wfActivations = []
const mockWfSubagents = {
  startActivation: async (req) => {
    wfActivations.push(req)
    return { name: `wf-run-${wfActivations.length}` }
  },
}
const wfRunStandalone = await wfMod.startWorkflowActivation({
  root: ROOT_DIR,
  workflowId: 'google-flow-media',
  task: 'Generate 1 product hero image in 4:5',
  outputLane: 'outputs/hero-1',
  parent: { id: 'p-wf' },
  signal: new AbortController().signal,
  subagents: mockWfSubagents,
})
assert.equal(wfRunStandalone.kind, 'workflow-activation')
assert.equal(wfActivations[0].agentPreset, 'standard')
assert.ok(wfActivations[0].prompt.includes('Google Flow Image & Video'))
assert.ok(wfActivations[0].prompt.includes('outputs/hero-1'))

const wfRunWithBot = await wfMod.startWorkflowActivation({
  root: ROOT_DIR,
  workflowId: 'google-flow-media',
  task: 'Generate draft clip',
  botId: 'harness-builder',
  parent: { id: 'p-wf' },
  signal: new AbortController().signal,
  subagents: mockWfSubagents,
})
assert.equal(wfRunWithBot.botId, 'harness-builder')
assert.equal(wfActivations[1].agentPreset, 'bot-harness-builder')
assert.ok(fullWf.compiled.markdown.includes('HARD VALIDATION GATE'))
assert.ok(fullWf.compiled.markdown.includes('HUMAN APPROVAL PAUSE'))
assert.ok(fullWf.compiled.markdown.includes('bot_run'))

const cyclicCompiled = wfCompiler.compileWorkflowBlueprint({
  id: 'cycle-test',
  name: 'Cycle Test',
  nodes: [
    { id: 'a', type: 'trigger', title: 'A' },
    { id: 'b', type: 'skill', title: 'B', config: { skillRef: 'winning-statics' } },
  ],
  edges: [
    { id: 'e1', from: 'a', to: 'b' },
    { id: 'e2', from: 'b', to: 'a' },
  ],
})
assert.equal(cyclicCompiled.ok, false, 'expected cycle detection to fail compile')
assert.ok(cyclicCompiled.errors.some((e) => /cycle/i.test(e)))

const wfTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-wf-test-'))
try {
  const starter = wfStore.createStarterWorkflowSpec('Demo Flow')
  assert.ok(starter.nodes.some((n) => n.type === 'skill'), 'expected starter workflow to use skill node')
  const savedWf = wfStore.saveWorkflow(wfTmp, starter, { applyAutoLayout: true })
  assert.equal(savedWf.id, 'demo-flow')
  assert.equal(savedWf.compiled.ok, true)
  const rpcWfList = await wfMod.handleWorkflowsRpc('list', {}, wfTmp)
  assert.equal(rpcWfList.ok, true)
  assert.equal(rpcWfList.value.workflows.length, 1)

  const rpcWfExp = await wfMod.handleWorkflowsRpc('export', { workflowId: 'demo-flow' }, wfTmp)
  assert.equal(rpcWfExp.ok, true)
  assert.equal(rpcWfExp.value.schemaVersion, 1)
  const importedSpec = {
    ...rpcWfExp.value,
    id: 'imported-flow',
    name: 'Imported Flow',
    nodes: rpcWfExp.value.nodes.map((n) =>
      n.type === 'skill' ? { ...n, config: { ...n.config, skillRef: 'winning-statics' } } : n,
    ),
  }
  const rpcWfImp = await wfMod.handleWorkflowsRpc('import', { json: JSON.stringify(importedSpec) }, wfTmp)
  assert.equal(rpcWfImp.ok, true)
  assert.equal(rpcWfImp.value.id, 'imported-flow')
  assert.ok(rpcWfImp.value.compiled.markdown.includes('winning-statics'))

  const rpcWfDel = await wfMod.handleWorkflowsRpc('delete', { workflowId: 'demo-flow' }, wfTmp)
  assert.equal(rpcWfDel.ok, true)
  console.log('  OK: n8n Workflows starter, skill nodes, compiler, export/import RPC, cycle detection, and CRUD passed')
} finally {
  await fsp.rm(wfTmp, { recursive: true, force: true })
}

console.log('\n=== 13. Hard-enforced skills & no-hallucination revalidation tests ===')
const guardMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-bots', 'src', 'guard.js')).href
)
const builderFull = botsStore.getBot(ROOT_DIR, 'harness-builder', { includeSkillBodies: true })
const bsc = builderFull.skills.find((s) => s.name === 'bot-skill-creator')
assert.ok(bsc && bsc.hardEnforced && bsc.hasRules, 'expected bot-skill-creator to be hard-enforced')
assert.ok(bsc.references.includes('references/hard-skill-blueprint.md'))
assert.ok(bsc.validators.includes('validators/validate-bot.mjs'))

const gTracker = new guardMod.SessionGuardTracker()
const gState = gTracker.get('sess-guard-1')

// Must DENY mutating call before reading required reference
const denyUnread = guardMod.evaluatePreToolGuard({
  bot: builderFull,
  toolName: 'write_file',
  args: { Path: 'bots/demo/bot.json', Content: '{"ok":true}' },
  state: gState,
})
assert.equal(denyUnread.kind, 'deny', 'must block mutation before reading required reference')
assert.ok(denyUnread.reason.includes('hard-skill-blueprint.md'))

// Reading required reference unlocks mutations
guardMod.observeToolResult({
  toolName: 'read_file',
  args: { Path: bsc.skillDir + '/references/hard-skill-blueprint.md' },
  result: { ok: true },
  state: gState,
})
const wfBuilderFull = botsStore.getBot(ROOT_DIR, 'workflow-builder', { includeSkillBodies: true })
const wfc = wfBuilderFull.skills.find((s) => s.name === 'workflow-creator')
assert.ok(wfc && wfc.hardEnforced && wfc.hasRules, 'expected workflow-creator to be hard-enforced')
assert.ok(Array.isArray(wfc.validators) && wfc.validators.some((v) => v.includes('validate-workflows.mjs')), 'expected validate-workflows.mjs validator')
guardMod.observeToolResult({
  toolName: 'read_file',
  args: { Path: wfc.skillDir + '/references/workflow-blueprint.md' },
  result: { ok: true },
  state: gState,
})
const stw = builderFull.skills.find((s) => s.name === 'subagent-teamwork')
assert.ok(stw && stw.hardEnforced && stw.hasRules, 'expected subagent-teamwork to be hard-enforced')
guardMod.observeToolResult({
  toolName: 'read_file',
  args: { Path: stw.skillDir + '/references/teamwork-playbook.md' },
  result: { ok: true },
  state: gState,
})

// Must DENY banned placeholder and em dash patterns
const denyTodo = guardMod.evaluatePreToolGuard({
  bot: builderFull,
  toolName: 'write_file',
  args: { Path: 'bots/demo/SKILL.md', Content: 'Step 1: [TODO] fill this in' },
  state: gState,
})
assert.equal(denyTodo.kind, 'deny', 'must block [TODO] placeholder')

const denyEmDash = guardMod.evaluatePreToolGuard({
  bot: builderFull,
  toolName: 'write_file',
  args: { Path: 'bots/demo/SKILL.md', Content: 'Clean text\u2014without slop' },
  state: gState,
})
assert.equal(denyEmDash.kind, 'deny', 'must block em dash')

// Clean write passes
const allowClean = guardMod.evaluatePreToolGuard({
  bot: builderFull,
  toolName: 'write_file',
  args: { Path: 'bots/demo/SKILL.md', Content: 'Clean verified text: zero placeholders.' },
  state: gState,
})
assert.equal(allowClean.kind, 'allow')

// Observe successful mutation -> turn-stopping MUST steer until bot_validate passes (capped at 2)
guardMod.observeToolResult({
  toolName: 'write_file',
  args: { Path: 'bots/demo/SKILL.md' },
  result: { ok: true },
  state: gState,
})
const steer1 = guardMod.evaluateTurnStoppingGuard({ bot: builderFull, state: gState })
assert.equal(steer1.shouldSteer, true)
const steer2 = guardMod.evaluateTurnStoppingGuard({ bot: builderFull, state: gState })
assert.equal(steer2.shouldSteer, true)
const steer3 = guardMod.evaluateTurnStoppingGuard({ bot: builderFull, state: gState })
assert.equal(steer3.shouldSteer, false, 'must respect max 2 steer cap')

// Reset turn and confirm passing bot_validate clears stop guard
gTracker.onTurnStart('sess-guard-1')
guardMod.observeToolResult({
  toolName: 'write_file',
  args: { Path: 'bots/demo/SKILL.md' },
  result: { ok: true },
  state: gState,
})
guardMod.observeToolResult({
  toolName: 'bot_validate',
  args: { botId: 'harness-builder' },
  result: { value: { ok: true } },
  state: gState,
})
const afterVal = guardMod.evaluateTurnStoppingGuard({ bot: builderFull, state: gState })
assert.equal(afterVal.shouldSteer, false, 'must allow stopping after bot_validate passes')

// Run real validator script end-to-end against harness-builder
const realVal = guardMod.runBotValidation(ROOT_DIR, { botId: 'harness-builder' })
assert.equal(realVal.ok, true, `expected harness-builder validation pass, got: ${JSON.stringify(realVal.checks.filter((c) => !c.ok))}`)
assert.ok(realVal.ranScripts.length >= 1, 'expected validate-bot.mjs to execute')
console.log(`  OK: Hard skill guard, turn-stopping revalidation, and real validate-bot.mjs passed (${realVal.passed}/${realVal.total} checks)`)

console.log('\n=== 14. Google Flow Creative Engine plugin tests ===')
const creativeStore = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'src', 'store.js')).href
)
const creativeMod = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'src', 'index.js')).href
)
assert.equal(creativeMod.name, 'ecom-creative')
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'skills', 'google-flow-creative', 'SKILL.md')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'skills', 'google-flow-creative', 'references', 'flow-browser-playbook.md')))
assert.ok(fs.existsSync(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'skills', 'google-flow-creative', 'rules.json')))

const crTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-creative-test-'))
const crWs = path.join(crTmp, 'ws')
const crDl = path.join(crTmp, 'downloads')
const crTemp = path.join(crTmp, 'temp-upload')
const crState = path.join(crTmp, 'state.json')
fs.mkdirSync(crWs, { recursive: true })
fs.mkdirSync(crDl, { recursive: true })
fs.mkdirSync(crTemp, { recursive: true })

try {
  // Real PNG header + minimal bytes (magic-byte sniff passes) and fake text file (rejected)
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])
  const validMp4 = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00])
  const srcImg = path.join(crWs, 'ref-product.png')
  const srcBad = path.join(crWs, 'not-media.png')
  fs.writeFileSync(srcImg, validPng)
  fs.writeFileSync(srcBad, 'hello not an image', 'utf8')

  const staged = creativeStore.stageUploadToTemp({ sourcePath: srcImg, workspaceRoot: crWs, tempDir: crTemp })
  assert.equal(staged.ok, true)
  assert.equal(staged.kind, 'image')
  assert.ok(fs.existsSync(staged.tempPath))
  assert.throws(() => creativeStore.stageUploadToTemp({ sourcePath: srcBad, workspaceRoot: crWs, tempDir: crTemp }), /not a valid image/i)

  const cleaned = creativeStore.cleanupTempUploads({ tempPath: staged.tempPath, tempDir: crTemp })
  assert.equal(cleaned.removedCount, 1)
  assert.ok(!fs.existsSync(staged.tempPath))

  // Downloads ingest test (PNG + MP4)
  const dlImg = path.join(crDl, 'flow-still.png')
  const dlVid = path.join(crDl, 'flow-clip.mp4')
  fs.writeFileSync(dlImg, validPng)
  fs.writeFileSync(dlVid, validMp4)
  const ingImg = await creativeStore.ingestDownloads({
    workspaceRoot: crWs,
    folder: 'creatives/images',
    kind: 'image',
    downloadsDir: crDl,
    move: true,
    waitForActiveDownloads: false,
  })
  assert.equal(ingImg.ingestedCount, 1)
  assert.ok(!fs.existsSync(dlImg), 'expected move=true to remove PNG from Downloads')
  const ingVid = await creativeStore.ingestDownloads({
    workspaceRoot: crWs,
    folder: 'creatives/videos',
    kind: 'video',
    prefix: 'hook-01',
    downloadsDir: crDl,
    move: true,
    waitForActiveDownloads: false,
  })
  assert.equal(ingVid.ingestedCount, 1)
  assert.ok(ingVid.ingested[0].relPath.endsWith('hook-01.mp4'))
  assert.ok(!fs.existsSync(dlVid), 'expected move=true to remove MP4 from Downloads')

  // Cooldown governor tests (spacing, batch cap, unusual_activity lockout, clear)
  const t0 = 1_700_000_000_000
  assert.equal(creativeStore.checkCooldown({ stateFile: crState, now: t0 }).allowed, true)
  creativeStore.logCooldownEvent({ stateFile: crState, event: 'video_draft', now: t0 })
  const spaced = creativeStore.checkCooldown({ stateFile: crState, now: t0 + 10_000 })
  assert.equal(spaced.allowed, false)
  assert.equal(spaced.waitSeconds, 20)
  for (let i = 1; i < 6; i += 1) {
    creativeStore.logCooldownEvent({ stateFile: crState, event: 'video_draft', now: t0 + i * 40_000 })
  }
  const capped = creativeStore.checkCooldown({ stateFile: crState, now: t0 + 300_000 })
  assert.equal(capped.allowed, false)
  assert.equal(capped.batchClipsUsed, 6)
  creativeStore.logCooldownEvent({ stateFile: crState, event: 'unusual_activity', note: 'test-lock', now: t0 + 400_000 })
  const locked = creativeStore.checkCooldown({ stateFile: crState, now: t0 + 410_000 })
  assert.equal(locked.lockoutActive, true)
  creativeStore.logCooldownEvent({ stateFile: crState, event: 'clear_lockout', now: t0 + 420_000 })
  creativeStore.logCooldownEvent({ stateFile: crState, event: 'batch_reset', now: t0 + 420_000 })
  assert.equal(creativeStore.checkCooldown({ stateFile: crState, now: t0 + 421_000 }).allowed, true)

  // Tool registration + systemPrompt + RPC checks
  const crTools = new Map()
  let crPrompt = null
  creativeMod.apply({
    inject(deps, fn) {
      if (deps.includes('tools')) fn({ tools: { register: (t) => crTools.set(t.name, t) } })
      if (deps.includes('systemPrompt')) {
        fn({
          effect: (s) => s(),
          systemPrompt: {
            section: (def) => {
              crPrompt = def
              return () => {}
            },
          },
        })
      }
    },
  })
  for (const tn of [
    'creative_flow_status',
    'creative_flow_open',
    'creative_stage_upload',
    'creative_cleanup_temp',
    'creative_ingest_downloads',
    'creative_flow_cooldown',
  ]) {
    assert.ok(crTools.has(tn), `expected creative tool ${tn}`)
  }
  assert.ok(crPrompt && crPrompt.name === 'ecom-creative')
  const crSkillRpc = await creativeMod.handleCreativeRpc('skill', {}, { stateFile: crState, tempDir: crTemp, downloadsDir: crDl })
  assert.equal(crSkillRpc.ok, true)
  assert.ok(crSkillRpc.value.content.includes('creative_stage_upload'))
  console.log('  OK: Google Flow Creative Engine (temp upload, Downloads ingest, cooldowns, 6 tools, RPC) passed')
} finally {
  await fsp.rm(crTmp, { recursive: true, force: true })
}

console.log('\n=== 15. Store & Product Workspace + SSOT tests ===')
const opsWs = await import(
  pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'workspace-store.js')).href
)
const opsTmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'ecom-ops-test-'))
const opsWsRoot = path.join(opsTmp, 'ws')
const opsStateFile = path.join(opsTmp, 'state.json')
const opsCpDir = path.join(opsTmp, 'checkpoints')
const opsSafetyFile = path.join(opsTmp, 'safety.json')
const opsRoutinesFile = path.join(opsTmp, 'routines.json')
fs.mkdirSync(opsWsRoot, { recursive: true })

try {
  const created1 = opsWs.createStoreProduct({
    workspaceRoot: opsWsRoot,
    store: 'Glow Co',
    product: 'Mini Lamp',
    price: '$49.99',
    cogs: '$11.50',
    targetRoas: '2.5x',
    targetCpa: '$18',
    offer: 'Single unit + free shipping',
    stateFile: opsStateFile,
  })
  assert.equal(created1.ok, true)
  assert.equal(created1.store, 'glow-co')
  assert.equal(created1.product, 'mini-lamp')
  assert.ok(fs.existsSync(path.join(opsWsRoot, created1.ssotPath)))
  assert.ok(fs.existsSync(path.join(opsWsRoot, created1.creativesDir, 'drafts')))
  assert.ok(fs.existsSync(path.join(opsWsRoot, created1.creativesDir, 'ready')))
  assert.ok(fs.existsSync(path.join(opsWsRoot, created1.creativesDir, 'launched')))

  const listedWs = opsWs.listStoresAndProducts({ workspaceRoot: opsWsRoot, stateFile: opsStateFile })
  assert.equal(listedWs.active.store, 'glow-co')
  assert.equal(listedWs.active.product, 'mini-lamp')
  const promptBlock = opsWs.buildActiveWorkspacePrompt({ workspaceRoot: opsWsRoot, stateFile: opsStateFile })
  assert.ok(promptBlock.includes('glow-co/mini-lamp'))
  assert.ok(promptBlock.includes('$49.99'))

  opsWs.updateProductSsot({
    workspaceRoot: opsWsRoot,
    ssotContent: '# Updated SSOT\nRetail Price: $54.99\n',
    stateFile: opsStateFile,
  })
  const ssotRead = opsWs.readProductSsot({ workspaceRoot: opsWsRoot, stateFile: opsStateFile })
  assert.ok(ssotRead.ssotContent.includes('$54.99'))
  console.log('  OK: Store/Product workspace scaffold, switch, SSOT read/update, and prompt injection passed')

  console.log('\n=== 16. Automatic Checkpoints & 1-Click Undo tests ===')
  const opsCp = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'checkpoints.js')).href
  )
  const existingFile = path.join(opsWsRoot, 'note.txt')
  const newFile = path.join(opsWsRoot, 'created-later.txt')
  fs.writeFileSync(existingFile, 'original text', 'utf8')
  const cp = opsCp.createCheckpoint({
    workspaceRoot: opsWsRoot,
    files: ['note.txt', 'created-later.txt'],
    label: 'Edit note and add file',
    checkpointDir: opsCpDir,
  })
  assert.equal(cp.ok, true)
  fs.writeFileSync(existingFile, 'changed text', 'utf8')
  fs.writeFileSync(newFile, 'should be removed on undo', 'utf8')
  const undoRes = opsCp.undoCheckpoint({
    workspaceRoot: opsWsRoot,
    checkpointId: cp.checkpoint.id,
    checkpointDir: opsCpDir,
  })
  assert.equal(undoRes.ok, true)
  assert.equal(fs.readFileSync(existingFile, 'utf8'), 'original text')
  assert.ok(!fs.existsSync(newFile), 'expected newly created file to be deleted on undo')
  console.log('  OK: Checkpoints and 1-click Undo restored edited file and removed newly created file')

  console.log('\n=== 17. Approval Queue & Hard Spend Guard tests ===')
  const opsAp = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'approvals.js')).href
  )
  const safeRead = opsAp.evaluateSafetyGuard({
    toolName: 'read_file',
    args: { path: 'SSOT.md' },
    safetyFile: opsSafetyFile,
  })
  assert.equal(safeRead.kind, 'allow')

  const blockedSpend = opsAp.evaluateSafetyGuard({
    toolName: 'meta_set_budget',
    args: { campaign_id: '123', daily_budget: 75 },
    botId: 'media-buyer-auditor',
    safetyFile: opsSafetyFile,
  })
  assert.equal(blockedSpend.kind, 'require_approval')
  assert.equal(blockedSpend.overCap, false)

  // Allow once -> single-use grant consumes and tallies daily spend ($75 / $100)
  opsAp.decideApproval({
    approvalId: blockedSpend.entry.id,
    decision: 'allow-once',
    safetyFile: opsSafetyFile,
  })
  const retryAllowed = opsAp.evaluateSafetyGuard({
    toolName: 'meta_set_budget',
    args: { campaign_id: '123', daily_budget: 75 },
    safetyFile: opsSafetyFile,
  })
  assert.equal(retryAllowed.kind, 'allow')
  assert.equal(retryAllowed.via, 'one-time-grant')

  // Next $50 budget change pushes total to $125 > $100 cap -> overCap!
  const overCapReq = opsAp.evaluateSafetyGuard({
    toolName: 'meta_set_budget',
    args: { campaign_id: '456', daily_budget: 50 },
    safetyFile: opsSafetyFile,
  })
  assert.equal(overCapReq.kind, 'require_approval')
  assert.equal(overCapReq.overCap, true)

  // Deny works cleanly
  opsAp.decideApproval({ approvalId: overCapReq.entry.id, decision: 'deny', safetyFile: opsSafetyFile })
  const apStatus = opsAp.getSafetyStatus({ safetyFile: opsSafetyFile })
  assert.equal(apStatus.dailySpendChangedUsd, 75)
  assert.equal(apStatus.pendingCount, 0)
  console.log('  OK: Approval Queue, daily spend cap ($75/$100), over-cap alert, allow-once, and deny passed')

  console.log('\n=== 18. Bot Routines, Local SVG QR & Onboarding tests ===')
  const opsRt = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'routines.js')).href
  )
  const opsQr = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'qr.js')).href
  )
  const opsOb = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'onboarding.js')).href
  )
  const rList = opsRt.listRoutines({ routinesFile: opsRoutinesFile })
  assert.equal(rList.routines.length, 3, 'expected 3 default routine templates')
  const tOn = opsRt.toggleRoutine('morning-ads-check', true, { routinesFile: opsRoutinesFile })
  assert.equal(tOn.routine.enabled, true)
  const dueAt8 = new Date(2026, 11, 27, 8, 0, 0)
  assert.equal(opsRt.isRoutineDue(tOn.routine, dueAt8), true)
  const ran = opsRt.recordRoutineRun({
    id: 'morning-ads-check',
    status: 'ok',
    summary: 'Checked 4 active campaigns.',
    routinesFile: opsRoutinesFile,
    now: dueAt8,
  })
  assert.equal(opsRt.isRoutineDue(ran.routine, dueAt8), false, 'must not re-run in same minute')

  // Local SVG QR code encoder (zero network calls)
  const svg = opsQr.renderQrSvg('http://192.168.1.42:3080', { size: 180 })
  assert.ok(svg.startsWith('<svg') && svg.includes('<path d='))

  // Onboarding status + safe .env key writer (strictly in temp dir)
  assert.equal(opsOb.PROVIDER_ENV_KEYS.openrouter, 'OPENROUTER_API_KEY')
  const fakeOrKey = 'test_openrouter_placeholder_123456'
  const savedOrKey = opsOb.saveModelApiKey({
    workspaceRoot: opsWsRoot,
    provider: 'openrouter',
    apiKey: fakeOrKey,
  })
  assert.equal(savedOrKey.envVar, 'OPENROUTER_API_KEY')
  assert.ok(!('apiKey' in savedOrKey), 'saveModelApiKey must never return raw key')
  delete process.env.OPENROUTER_API_KEY

  const fakeKey = 'test_placeholder_1234567890'
  const savedKey = opsOb.saveModelApiKey({
    workspaceRoot: opsWsRoot,
    provider: 'kimi-code',
    apiKey: fakeKey,
  })
  assert.equal(savedKey.envVar, 'KIMI_CODE_API_KEY')
  assert.ok(!('apiKey' in savedKey), 'saveModelApiKey must never return raw key')
  delete process.env.KIMI_CODE_API_KEY
  const obStatus = opsOb.getOnboardingStatus({ workspaceRoot: opsWsRoot, stateFile: opsStateFile })
  assert.equal(obStatus.configuredProvider, 'openrouter')
  assert.equal(obStatus.total, 3)
  assert.deepEqual(obStatus.steps.map((s) => s.id), ['model', 'composio', 'browser'])
  assert.equal(obStatus.readyCount >= 1, true)
  assert.ok(!JSON.stringify(obStatus).includes(fakeOrKey), 'onboarding status must never leak keys')
  assert.ok(!JSON.stringify(obStatus).includes(fakeKey), 'onboarding status must never leak keys')
  console.log('  OK: Routines (3 templates, due check, history), offline SVG QR, and safe onboarding passed')

  console.log('\n=== 19. Creative Studio Gallery, HTTP Range, FFmpeg 9:16, API Provider & 5 Starter Bots ===')
  const crFinisher = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'src', 'finisher.js')).href
  )
  const crApi = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'src', 'api-provider.js')).href
  )

  // Gallery list + Approve + Reroll + Traversal block
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])
  const draftImgRel = 'stores/glow-co/products/mini-lamp/creatives/drafts/hero-01.png'
  fs.writeFileSync(path.join(opsWsRoot, draftImgRel), validPng)
  const gal1 = creativeStore.listCreativeGallery({
    workspaceRoot: opsWsRoot,
    store: 'glow-co',
    product: 'mini-lamp',
  })
  assert.equal(gal1.counts.drafts, 1)

  const approved = creativeStore.reviewCreativeAsset({
    workspaceRoot: opsWsRoot,
    relPath: draftImgRel,
    decision: 'approve',
    note: 'Clean hero framing',
  })
  assert.equal(approved.stage, 'ready')

  // HTTP Range 206 streaming + path traversal block
  const okRes = await creativeMod.handleMediaHttpRequest(
    new Request(`http://127.0.0.1/ecom-media?path=${encodeURIComponent(approved.relPath)}`, {
      headers: { range: 'bytes=0-7' },
    }),
    opsWsRoot,
  )
  assert.equal(okRes.status, 206)
  assert.equal(okRes.headers.get('content-range'), `bytes 0-7/${validPng.length}`)

  const travRes = await creativeMod.handleMediaHttpRequest(
    new Request('http://127.0.0.1/ecom-media?path=../../.env'),
    opsWsRoot,
  )
  assert.equal(travRes.status, 403)

  // Mocked API-credit creative generation test
  process.env.OPENAI_API_KEY = 'test_mock_openai_key_123456'
  try {
    const apiGen = await crApi.generateWithApiCredits({
      prompt: 'Minimal studio product photo',
      aspectRatio: '4:5',
      folder: 'stores/glow-co/products/mini-lamp/creatives/drafts',
      prefix: 'api-test',
      provider: 'openai',
      workspaceRoot: opsWsRoot,
      stateFile: path.join(opsTmp, 'cr-state.json'),
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ data: [{ b64_json: validPng.toString('base64') }] }),
      }),
    })
    assert.equal(apiGen.ok, true)
    assert.equal(apiGen.kind, 'image')
  } finally {
    delete process.env.OPENAI_API_KEY
  }

  // Real FFmpeg 9:16 mastering test (only when ffmpeg is installed)
  const ffInfo = crFinisher.checkFfmpegAvailable()
  if (ffInfo.available && ffInfo.ffmpegPath) {
    const { execFileSync } = await import('node:child_process')
    const rawClip = path.join(opsWsRoot, 'stores/glow-co/products/mini-lamp/creatives/drafts/raw-test.mp4')
    execFileSync(
      ffInfo.ffmpegPath,
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=blue:s=320x240:d=1',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=44100:cl=stereo',
        '-t',
        '1',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        rawClip,
      ],
      { stdio: 'ignore' },
    )
    const mastered = crFinisher.finishVideoForMeta({
      workspaceRoot: opsWsRoot,
      inputPaths: [rawClip],
      aspect: '9:16',
    })
    assert.equal(mastered.ok, true)
    assert.equal(mastered.width, 1080)
    assert.equal(mastered.height, 1920)
  }

  // Verify the two lean built-in tool bots (Bot Builder + Workflow Builder) pass validation cleanly
  const repoBotDirs = fs.readdirSync(path.join(ROOT_DIR, 'bots'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
  assert.deepEqual(repoBotDirs, ['harness-builder', 'workflow-builder'], 'main branch must ship Bot Builder and Workflow Builder in bots/')
  const bv = guardMod.runBotValidation(ROOT_DIR, { botId: 'harness-builder' })
  assert.equal(bv.ok, true, `expected Bot Builder to validate, got: ${JSON.stringify(bv.checks.filter((c) => !c.ok))}`)
  const wv = guardMod.runBotValidation(ROOT_DIR, { botId: 'workflow-builder' })
  assert.equal(wv.ok, true, `expected Workflow Builder to validate, got: ${JSON.stringify(wv.checks.filter((c) => !c.ok))}`)
  console.log(`  OK: Creative Studio Gallery, HTTP Range 206, API provider, FFmpeg 9:16 (${ffInfo.available ? 'verified' : 'skipped'}), Bot Builder, and Workflow Builder passed`)

  console.log('\n=== 20. Hands-free Routine Execution tests ===')
  const opsIndex = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'index.js')).href
  )
  opsRt.saveRoutine(
    {
      id: 'test-hands-free',
      name: 'Hands-Free Test Check',
      botId: 'media-buyer-auditor',
      enabled: true,
      scheduleType: 'daily',
      time: '09:00',
      channel: 'webhook',
      webhookUrl: 'https://example.com/hook',
      prompt: 'Summarize today\'s test status in 1 line.',
    },
    { routinesFile: opsRoutinesFile },
  )
  let capturedPrompt = ''
  let capturedWebhookBody = null
  const mockSession = {
    events: [
      { type: 'message', message: { role: 'user', content: [{ type: 'text', text: 'hi' }] } },
      {
        type: 'message',
        message: {
          role: 'assistant',
          content: [{ type: 'text', text: 'All campaigns healthy. ROAS 2.9x, zero bleeders.' }],
        },
      },
    ],
  }
  const mockCtx = {
    get(svc) {
      if (svc === 'sessionController') {
        return {
          create: async () => ({ sessionId: 'sess-routine-1234' }),
          rename: async () => ({ title: 'renamed' }),
          prompt: async (req) => {
            capturedPrompt = req.content[0].text
            return { accepted: true }
          },
        }
      }
      if (svc === 'agents') {
        return {
          get: (sid) =>
            sid === 'sess-routine-1234'
              ? { session: mockSession, whenIdle: async () => {} }
              : undefined,
        }
      }
      return undefined
    },
  }
  const dispatchedRes = await opsIndex.runRoutineById({
    id: 'test-hands-free',
    workspaceRoot: opsWsRoot,
    routinesFile: opsRoutinesFile,
    stateFile: opsStateFile,
    ctx: mockCtx,
    waitForCompletion: true,
    fetchImpl: async (_url, init) => {
      capturedWebhookBody = JSON.parse(init.body)
      return { ok: true, status: 200 }
    },
  })
  assert.equal(dispatchedRes.dispatched, true)
  assert.ok(capturedPrompt.includes('Hands-Free Test Check'))
  assert.ok(dispatchedRes.summary.includes('ROAS 2.9x'))
  assert.ok(capturedWebhookBody && capturedWebhookBody.summary.includes('ROAS 2.9x'))
  console.log('  OK: Hands-free routine dispatched prompt, captured finished reply, and delivered webhook')

  console.log('\n=== 21. Built-in Voiceover TTS & Safety Guard tests ===')
  const crTts = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-creative', 'src', 'tts.js')).href
  )
  const localTtsGuard = opsAp.evaluateSafetyGuard({
    toolName: 'creative_tts',
    args: { text: 'Hello world', provider: 'local' },
    safetyFile: opsSafetyFile,
  })
  assert.equal(localTtsGuard.kind, 'allow', 'free local TTS must not require spend approval')
  const paidTtsGuard = opsAp.evaluateSafetyGuard({
    toolName: 'creative_tts',
    args: { text: 'Hello world', provider: 'openai' },
    safetyFile: opsSafetyFile,
  })
  assert.equal(paidTtsGuard.kind, 'require_approval', 'paid OpenAI TTS must require approval')

  if (process.platform === 'win32' || process.platform === 'darwin') {
    const localAudio = await crTts.generateVoiceover({
      text: 'Quick voiceover check.',
      provider: 'local',
      folder: 'stores/glow-co/products/mini-lamp/creatives/drafts',
      prefix: 'vo-local-test',
      workspaceRoot: opsWsRoot,
    })
    assert.equal(localAudio.ok, true)
    assert.equal(localAudio.kind, 'audio')
    assert.ok(localAudio.bytes > 100)
  }

  // Mocked OpenAI TTS check
  process.env.OPENAI_API_KEY = 'test_mock_openai_tts_123456'
  try {
    const fakeMp3 = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])
    const apiVo = await crTts.generateVoiceover({
      text: 'Studio voiceover test.',
      provider: 'openai',
      voice: 'nova',
      folder: 'stores/glow-co/products/mini-lamp/creatives/drafts',
      prefix: 'vo-api-test',
      workspaceRoot: opsWsRoot,
      fetchImpl: async () => ({ ok: true, arrayBuffer: async () => fakeMp3 }),
    })
    assert.equal(apiVo.ok, true)
    assert.equal(apiVo.kind, 'audio')
  } finally {
    delete process.env.OPENAI_API_KEY
  }
  console.log('  OK: Built-in local TTS, mocked OpenAI TTS, and approval gating passed')

  console.log('\n=== 22. In-App GitHub Updater & Quick Installers ===')
  const opsUp = await import(
    pathToFileURL(path.join(ROOT_DIR, 'packages', 'ecom-plugin-ops', 'src', 'updater.js')).href
  )
  const upCheck = opsUp.checkForUpdates({ workspaceRoot: ROOT_DIR, fetchRemote: false })
  assert.equal(upCheck.ok, true)
  assert.ok(upCheck.branch && upCheck.localCommit)
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'install.bat')))
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'install.command')))

  const shareInfo = opsUp.getInstallShareInfo({ workspaceRoot: ROOT_DIR })
  assert.equal(shareInfo.ok, true)
  assert.ok(shareInfo.repoUrl.includes('github.com/cchyang00/ecom-dsh'))
  assert.ok(shareInfo.windowsCommand.includes('scripts/quick-install.ps1'))
  assert.ok(shareInfo.macCommand.includes('scripts/quick-install.sh'))

  const rpcInstall = await opsIndex.handleOpsRpc('updater.installInfo', {}, { workspaceRoot: ROOT_DIR })
  assert.equal(rpcInstall.ok, true)
  assert.ok(rpcInstall.value.windowsCommand.includes('quick-install.ps1'))
  assert.ok(rpcInstall.value.macCommand.includes('quick-install.sh'))

  const psInstallerPath = path.join(ROOT_DIR, 'scripts', 'quick-install.ps1')
  const shInstallerPath = path.join(ROOT_DIR, 'scripts', 'quick-install.sh')
  assert.ok(fs.existsSync(psInstallerPath), 'expected scripts/quick-install.ps1')
  assert.ok(fs.existsSync(shInstallerPath), 'expected scripts/quick-install.sh')
  const psContent = fs.readFileSync(psInstallerPath, 'utf8')
  const shContent = fs.readFileSync(shInstallerPath, 'utf8')
  assert.ok(psContent.includes('https://github.com/cchyang00/ecom-dsh.git'))
  assert.ok(shContent.includes('https://github.com/cchyang00/ecom-dsh.git'))
  assert.ok(!/[\u2013\u2014]/.test(psContent), 'quick-install.ps1 must have zero em/en dashes')
  assert.ok(!/[\u2013\u2014]/.test(shContent), 'quick-install.sh must have zero em/en dashes')
  assert.ok(!shContent.includes('\r\n'), 'quick-install.sh must use LF line endings')

  if (process.platform === 'win32') {
    const { spawnSync: spawnPs } = await import('node:child_process')
    const psCheck = spawnPs(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `$t=$null;$e=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('${psInstallerPath.replaceAll("'", "''")}',[ref]$t,[ref]$e);if($e.Count -gt 0){$e|ForEach-Object{Write-Error $_.Message};exit 1}`,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    )
    assert.equal(psCheck.status, 0, `quick-install.ps1 syntax error: ${psCheck.stderr || psCheck.stdout}`)
  }
  console.log(`  OK: Updater (${upCheck.branch}@${upCheck.localCommit}), quick-install scripts, and install share RPC passed`)

  console.log('\n=== 23. Private Multi-Layer Bots, Project Attachment & bot_team_run v2 ===')
  const layerTmp = path.join(opsTmp, 'layers')
  const userBotsDir = path.join(layerTmp, 'user-bots')
  const linksFile = path.join(userBotsDir, 'projects.json')
  const projA = path.join(layerTmp, 'proj-a')
  const projB = path.join(layerTmp, 'proj-b')
  fs.mkdirSync(projA, { recursive: true })
  fs.mkdirSync(projB, { recursive: true })
  fs.writeFileSync(path.join(projA, 'SSOT.md'), '# Project A SSOT\nRetail Price: $39.99\n', 'utf8')

  const prevUb = process.env.ECOM_USER_BOTS_DIR
  const prevLf = process.env.ECOM_PROJECT_BOTS_FILE
  process.env.ECOM_USER_BOTS_DIR = userBotsDir
  process.env.ECOM_PROJECT_BOTS_FILE = linksFile
  try {
    // 1. Private Global bot lives outside repo bots/
    const gBot = botsStore.createBot(
      ROOT_DIR,
      { name: 'My Global Scout', tagline: 'Private global researcher', scope: 'global' },
      { userBotsDir, linksFile },
    )
    assert.equal(gBot.scope, 'global')
    assert.ok(gBot.storageDir.startsWith(userBotsDir))
    assert.ok(!fs.existsSync(path.join(ROOT_DIR, 'bots', 'my-global-scout')), 'must NOT write global user bot into repo bots/')

    // 2. Project-only bot lives strictly in projA/.ecom-bots/ and auto-attaches to projA only
    const pBot = botsStore.createBot(
      ROOT_DIR,
      { name: 'Store A Writer', tagline: 'Only for Project A', scope: 'project', projectPath: projA },
      { userBotsDir, linksFile },
    )
    assert.equal(pBot.scope, 'project')
    assert.ok(fs.existsSync(path.join(projA, '.ecom-bots', 'store-a-writer', 'bot.json')))
    const projATeam1 = botsStore.listBotsForProject({ workspaceRoot: ROOT_DIR, projectPath: projA, userBotsDir, linksFile })
    const projBTeam = botsStore.listBotsForProject({ workspaceRoot: ROOT_DIR, projectPath: projB, userBotsDir, linksFile })
    assert.ok(projATeam1.some((b) => b.id === 'store-a-writer'))
    assert.ok(!projBTeam.some((b) => b.id === 'store-a-writer'), 'project A bot must not leak into project B')

    // 3. Attach / detach global bot onto Project A
    botsStore.setProjectBotAttachment({ projectPath: projA, botId: 'my-global-scout', attached: true, linksFile })
    const projATeam2 = botsStore.listBotsForProject({ workspaceRoot: ROOT_DIR, projectPath: projA, userBotsDir, linksFile })
    assert.ok(projATeam2.some((b) => b.id === 'my-global-scout'))
    botsStore.setProjectBotAttachment({ projectPath: projA, botId: 'my-global-scout', attached: false, linksFile })
    const projATeam3 = botsStore.listBotsForProject({ workspaceRoot: ROOT_DIR, projectPath: projA, userBotsDir, linksFile })
    assert.ok(!projATeam3.some((b) => b.id === 'my-global-scout'))

    // 4. Both built-in tool bots cannot be deleted; custom bots delete cleanly
    assert.throws(() => botsStore.deleteBot(ROOT_DIR, 'harness-builder', { userBotsDir, linksFile }), /cannot be deleted/i)
    assert.throws(() => botsStore.deleteBot(ROOT_DIR, 'workflow-builder', { userBotsDir, linksFile }), /cannot be deleted/i)

    // 4b. Verify /ecom-bots composio.search & composio.bake (pull + refresh) offline
    const bakeMock = async (toolName, args) => {
      if (toolName === 'COMPOSIO_SEARCH_SKILLS') {
        return { content: [{ type: 'text', text: JSON.stringify({ skills: [{ slug: 'sync-skill', title: 'Sync Skill', summary: 'One-click bake.' }] }) }] }
      }
      if (toolName === 'COMPOSIO_USE_SKILL') {
        return { content: [{ type: 'text', text: JSON.stringify({ slug: args.slug, title: 'Sync Skill', summary: 'One-click bake.', markdown: '# Sync Skill\n\nStep 1: Verify.' }) }] }
      }
      throw new Error(`Unexpected tool ${toolName}`)
    }
    const prevUB = process.env.ECOM_USER_BOTS_DIR
    const prevLF = process.env.ECOM_PROJECT_BOTS_FILE
    process.env.ECOM_USER_BOTS_DIR = userBotsDir
    process.env.ECOM_PROJECT_BOTS_FILE = linksFile
    try {
      const bSearch = await botsMod.handleBotsRpc('composio.search', { query: 'sync' }, ROOT_DIR, { callMcpTool: bakeMock })
      assert.equal(bSearch.ok, true)
      assert.equal(bSearch.value.connected, true)
      assert.equal(bSearch.value.skills[0].slug, 'sync-skill')

      const bBake = await botsMod.handleBotsRpc('composio.bake', { botId: 'my-global-scout', slug: 'sync-skill' }, ROOT_DIR, { callMcpTool: bakeMock })
      assert.equal(bBake.ok, true)
      assert.ok(bBake.value.bot.skills.some((s) => s.name === 'sync-skill' && s.fromComposio))
      const availAfterBake = botsStore.listAvailableSkills(ROOT_DIR)
      assert.ok(availAfterBake.some((s) => s.name === 'sync-skill' && s.fromComposio), 'baked user Composio skill must appear in listAvailableSkills')
    } finally {
      if (prevUB === undefined) delete process.env.ECOM_USER_BOTS_DIR
      else process.env.ECOM_USER_BOTS_DIR = prevUB
      if (prevLF === undefined) delete process.env.ECOM_PROJECT_BOTS_FILE
      else process.env.ECOM_PROJECT_BOTS_FILE = prevLF
    }

    // 5. Team playbooks round-trip
    const savedPb = botsStore.saveTeamPlaybook({
      projectPath: projA,
      name: 'Launch Squad',
      description: 'Research + Copy + QA',
      assignments: [
        { botId: 'my-global-scout', task: 'Find proof', outputPath: 'research/proof.md' },
        { botId: 'store-a-writer', task: 'Write hooks', outputPath: 'drafts/hooks.md' },
      ],
      reviewBy: 'harness-builder',
      linksFile,
    })
    assert.equal(savedPb.ok, true)
    const pbList = botsStore.listTeamPlaybooks({ projectPath: projA, linksFile })
    assert.ok(pbList.playbooks.some((p) => p.id === 'launch-squad' && p.reviewBy === 'harness-builder'))

    // 6. bot_team_run v2: disjoint outputPath guard + shared SSOT injection + Stage 2 verifier
    activationCalls.length = 0
    await assert.rejects(
      () =>
        botTools.get('bot_team_run').execute(
          {
            assignments: [
              { botId: 'my-global-scout', task: 'Task 1', outputPath: 'shared/out.md' },
              { botId: 'store-a-writer', task: 'Task 2', outputPath: 'shared/out.md' },
            ],
          },
          { cwd: projA, agent: { id: 'p-1' }, signal: new AbortController().signal },
        ),
      /Duplicate outputPath lane/i,
    )
    const teamV2 = await botTools.get('bot_team_run').execute(
      {
        goal: 'Ship Project A launch angle',
        projectPath: projA,
        reviewBy: 'harness-builder',
        assignments: [
          { botId: 'my-global-scout', task: 'Check proof', outputPath: 'research/proof.md' },
          { botId: 'store-a-writer', task: 'Write hooks', outputPath: 'drafts/hooks.md' },
        ],
      },
      { cwd: projA, agent: { id: 'p-1' }, signal: new AbortController().signal },
    )
    assert.equal(teamV2.sharedSsotIncluded, true)
    assert.equal(teamV2.verifier.botId, 'harness-builder')
    assert.ok(activationCalls[0].prompt.includes('$39.99'), 'teammate prompt must include shared SSOT.md')
    assert.ok(activationCalls[0].prompt.includes('research/proof.md'), 'teammate prompt must include disjoint output lane')

    // 7. Ad-hoc universal workflow injection via bot_run & bot_team_run
    activationCalls.length = 0
    const adHocBotRun = await botTools.get('bot_run').execute(
      {
        botId: 'my-global-scout',
        task: 'Create a quick product photo',
        workflowId: 'google-flow-media',
      },
      { cwd: projA, agent: { id: 'p-1' }, signal: new AbortController().signal },
    )
    assert.ok(adHocBotRun.workflowsLoaded.includes('google-flow-media'))
    assert.ok(activationCalls[0].prompt.includes('Google Flow Image & Video'))

    activationCalls.length = 0
    await botTools.get('bot_team_run').execute(
      {
        assignments: [
          { botId: 'my-global-scout', task: 'Run Flow step', workflowId: 'google-flow-media', outputPath: 'outputs/flow-a' },
          { botId: 'store-a-writer', task: 'Write captions', outputPath: 'drafts/cap-a.md' },
        ],
      },
      { cwd: projA, agent: { id: 'p-1' }, signal: new AbortController().signal },
    )
    const flowCall = activationCalls.find((c) => c.prompt.includes('Run Flow step'))
    const capCall = activationCalls.find((c) => c.prompt.includes('Write captions'))
    assert.ok(flowCall && flowCall.prompt.includes('Google Flow Image & Video'))
    assert.ok(capCall && !capCall.prompt.includes('Google Flow Image & Video'))

    // Cleanup custom bots
    botsStore.deleteBot(ROOT_DIR, 'store-a-writer', { userBotsDir, linksFile })
    botsStore.deleteBot(ROOT_DIR, 'my-global-scout', { userBotsDir, linksFile })
  } finally {
    if (prevUb === undefined) delete process.env.ECOM_USER_BOTS_DIR
    else process.env.ECOM_USER_BOTS_DIR = prevUb
    if (prevLf === undefined) delete process.env.ECOM_PROJECT_BOTS_FILE
    else process.env.ECOM_PROJECT_BOTS_FILE = prevLf
  }
  console.log('  OK: Private global/project bots, attachment, delete guard, playbooks, and bot_team_run v2 passed')
} finally {
  await fsp.rm(opsTmp, { recursive: true, force: true })
}

console.log('\nAll verification checks passed.')
