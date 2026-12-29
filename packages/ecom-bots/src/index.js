import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  evaluatePreToolGuard,
  evaluateTurnStoppingGuard,
  observeToolResult,
  resolveBotForAgent,
  runBotValidation,
  SessionGuardTracker,
} from './guard.js'
import {
  buildBotPersonaPrefix,
  buildBotSubagentPrompt,
  createBot,
  deleteBot,
  getBot,
  listAllProjectAttachments,
  listAvailableSkills,
  listBots,
  listBotsForProject,
  listPresetAvatars,
  listTeamPlaybooks,
  readBotSkill,
  saveTeamPlaybook,
  setProjectBotAttachment,
  updateBot,
} from './store.js'

export const name = 'ecom-bots'

let cachedCompactionMod = null
async function loadCompactionConfig() {
  if (cachedCompactionMod) return cachedCompactionMod
  try {
    cachedCompactionMod = await import('ecom-dsh-bundle/compaction')
  } catch {
    const fallbackPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '..',
      '..',
      'ecom-harness-bundle',
      'src',
      'compaction-config.js',
    )
    cachedCompactionMod = await import(new URL(`file:///${fallbackPath.replaceAll('\\', '/')}`).href)
  }
  return cachedCompactionMod
}

let cachedWorkflowCompiler = null
let cachedComposioMod = null
let cachedMemoryStore = null
async function loadMemoryStore() {
  if (cachedMemoryStore) return cachedMemoryStore
  try {
    cachedMemoryStore = await import('ecom-dsh-memory/store')
  } catch {
    const fallbackPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '..',
      '..',
      'ecom-plugin-memory',
      'src',
      'store.js',
    )
    if (fs.existsSync(fallbackPath)) {
      cachedMemoryStore = await import(new URL(`file:///${fallbackPath.replaceAll('\\', '/')}`).href)
    } else {
      cachedMemoryStore = null
    }
  }
  return cachedMemoryStore
}
async function loadBotMemorySection(bot) {
  if (!bot?.id) return ''
  try {
    const memStore = await loadMemoryStore()
    if (!memStore) return ''
    const memDir = memStore.getDefaultMemoryDir()
    const botMem = memStore.readBotMemory(memDir, bot.id, bot.name)
    const botFacts = memStore.listFacts(memDir, { scope: `bot:${botMem.botId}`, status: 'active', limit: 8 })
    const checkpoints = memStore.listBotCheckpoints(memDir, { botId: botMem.botId, limit: 2 })
    const lines = []
    if (botMem.content.trim()) {
      lines.push(`### Saved Bot Brain (${botMem.chars}/${botMem.limit} chars)`, botMem.content.trim())
    }
    if (botFacts.length > 0) {
      lines.push('### Active Bot Lessons & Rules')
      for (const f of botFacts) {
        lines.push(`- [${f.kind || 'fact'}] ${f.key}: ${f.value}`)
      }
    }
    if (checkpoints.length > 0) {
      lines.push('### Recent Forever-Chat Checkpoints')
      for (const cp of checkpoints) {
        const dt = String(cp.createdAt || '').slice(0, 10) || 'chapter'
        const excerpt = String(cp.summary || '').replace(/\s+/g, ' ').trim().slice(0, 320)
        lines.push(`- [${dt}] ${excerpt}${String(cp.summary || '').length > 320 ? '...' : ''}`)
      }
    }
    if (!lines.length) return ''
    return ['## Your Persistent Bot Memory', ...lines].join('\n')
  } catch {
    return ''
  }
}
async function loadComposioMod() {
  if (cachedComposioMod) return cachedComposioMod
  try {
    cachedComposioMod = await import('ecom-dsh-composio')
  } catch {
    const fallbackPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '..',
      '..',
      'ecom-plugin-composio',
      'src',
      'index.js',
    )
    if (fs.existsSync(fallbackPath)) {
      cachedComposioMod = await import(new URL(`file:///${fallbackPath.replaceAll('\\', '/')}`).href)
    } else {
      cachedComposioMod = { searchComposioSkills: null, pullComposioSkill: null }
    }
  }
  return cachedComposioMod
}
async function loadWorkflowCompiler() {
  if (cachedWorkflowCompiler) return cachedWorkflowCompiler
  try {
    cachedWorkflowCompiler = await import('ecom-dsh-workflows/compiler')
  } catch {
    const fallbackPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '..',
      '..',
      'ecom-workflows',
      'src',
      'compiler.js',
    )
    if (fs.existsSync(fallbackPath)) {
      cachedWorkflowCompiler = await import(new URL(`file:///${fallbackPath.replaceAll('\\', '/')}`).href)
    } else {
      cachedWorkflowCompiler = { compileWorkflowBlueprint: null }
    }
  }
  return cachedWorkflowCompiler
}

async function loadCompiledWorkflowsForBot(root, bot, extraWorkflowIds = []) {
  const merged = []
  const seen = new Set()
  for (const raw of [
    ...(Array.isArray(bot?.workflows) ? bot.workflows : []),
    ...(Array.isArray(extraWorkflowIds) ? extraWorkflowIds : []),
  ]) {
    const slug = String(raw || '').trim().toLowerCase()
    if (!slug || seen.has(slug)) continue
    seen.add(slug)
    merged.push(slug)
  }
  if (merged.length === 0) return { ids: [], markdowns: [] }
  const mod = await loadWorkflowCompiler()
  if (typeof mod?.compileWorkflowBlueprint !== 'function') return { ids: [], markdowns: [] }
  const loadedIds = []
  const markdowns = []
  for (const slug of merged) {
    const wfPath = path.resolve(root, 'workflows', slug, 'workflow.json')
    if (!fs.existsSync(wfPath)) continue
    try {
      const wf = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
      const compiled = mod.compileWorkflowBlueprint(wf, { currentBotId: bot.id })
      if (compiled?.markdown) {
        loadedIds.push(slug)
        markdowns.push(compiled.markdown)
      }
    } catch {
      // Ignore malformed workflow JSON here; bot_validate reports it explicitly.
    }
  }
  return { ids: loadedIds, markdowns }
}

export function findBotsRoot(hintCwd) {
  if (hintCwd && fs.existsSync(path.join(hintCwd, 'bots'))) {
    return path.resolve(hintCwd)
  }
  return process.cwd()
}

export function computeReadiness(rootDir, ctx = null) {
  const root = rootDir || findBotsRoot()
  let modelReady = Boolean(
    process.env.OPENROUTER_API_KEY ||
      process.env.KIMI_CODE_API_KEY ||
      process.env.MOONSHOT_API_KEY ||
      process.env.ALIBABA_CODING_API_KEY ||
      process.env.ALIBABA_MODEL_STUDIO_API_KEY ||
      process.env.GLM_CODING_API_KEY ||
      process.env.DEEPSEEK_API_KEY,
  )
  if (!modelReady) {
    const envPath = path.join(root, '.env')
    if (fs.existsSync(envPath)) {
      const envText = fs.readFileSync(envPath, 'utf8')
      modelReady = /^(OPENROUTER_API_KEY|KIMI_CODE_API_KEY|MOONSHOT_API_KEY|ALIBABA_CODING_API_KEY|ALIBABA_MODEL_STUDIO_API_KEY|GLM_CODING_API_KEY|DEEPSEEK_API_KEY)=.+$/m.test(
        envText,
      )
    }
  }

  let composioReady = false
  try {
    const mcpManager = ctx?.get?.('mcpManager')
    if (mcpManager && typeof mcpManager.list === 'function') {
      const row = (mcpManager.list() || []).find((v) => v?.name === 'composio' || v?.serverName === 'composio')
      composioReady = row?.status?.state === 'connected'
    }
  } catch {
    composioReady = false
  }

  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share')
  const browserProfileDir = path.join(localAppData, 'ecom-dsh', 'agent-browser-profile')
  const browserReady = fs.existsSync(browserProfileDir)

  const memoryDir = process.env.ECOM_MEMORY_DIR || path.join(os.homedir(), '.dsh', 'ecom-memory')
  const memoryReady = fs.existsSync(path.join(memoryDir, 'USER.md')) || fs.existsSync(path.join(memoryDir, 'MEMORY.md'))

  const items = [
    { id: 'model', label: 'Model Ready', ready: modelReady, hint: 'Add a key in .env or Settings -> Models' },
    { id: 'composio', label: 'Composio OAuth', ready: composioReady, hint: 'Sign in via Settings -> Composio' },
    { id: 'browser', label: 'Persistent Browser', ready: browserReady, hint: 'Launch once in Settings -> Browser' },
    { id: 'memory', label: 'Hermes Memory', ready: memoryReady, hint: 'Manage in Settings -> Memory' },
  ]
  const readyCount = items.filter((i) => i.ready).length
  return { items, readyCount, total: items.length }
}

const activePresetDisposers = new Map()
let presetSyncTail = Promise.resolve()

export async function disposeAllBotPresets() {
  for (const [, dispose] of activePresetDisposers) {
    try {
      await dispose()
    } catch {
      // ignore teardown errors
    }
  }
  activePresetDisposers.clear()
}

export async function syncBotPresets(agentPresets, rootDir, { includePluginManager = false } = {}) {
  if (!agentPresets || typeof agentPresets.register !== 'function') return []
  const run = async () => {
    const { COMPACTION_350K_CONFIG, buildPresetPlugins } = await loadCompactionConfig()
    const root = rootDir || findBotsRoot()
    const summaries = listBots(root)
    const fullBots = summaries.map((b) => getBot(root, b.id, { includeSkillBodies: true }))

    await disposeAllBotPresets()

    const registered = []
    for (let i = 0; i < fullBots.length; i += 1) {
      const bot = fullBots[i]
      const botBaseDir = bot.storageDir ? path.resolve(bot.storageDir) : path.resolve(root, bot.botDir)
      const botSkillsDir = path.join(botBaseDir, 'skills')
      const skillDirs = fs.existsSync(botSkillsDir) ? [botSkillsDir] : []
      const presetId = bot.presetId || `bot-${bot.id}`
      const compiledInfo = await loadCompiledWorkflowsForBot(root, bot)
      const disposer = await agentPresets.register({
        id: presetId,
        name: bot.name,
        description: bot.tagline || bot.description || `Dedicated bot chat (${bot.id})`,
        order: 100 + i,
        plugins: buildPresetPlugins({
          personaPrefix: buildBotPersonaPrefix(bot, { compiledWorkflows: compiledInfo.markdowns }),
          skillDirs,
          compactionConfig: COMPACTION_350K_CONFIG,
          includePluginManager,
        }),
      })
      if (typeof disposer === 'function') {
        activePresetDisposers.set(presetId, disposer)
      }
      registered.push(presetId)
    }
    return registered
  }

  presetSyncTail = presetSyncTail.then(run, run)
  return presetSyncTail
}

let livePresetSync = null

export async function handleBotsRpc(endpoint, payload, rootOverride, { ctx = null, callMcpTool = null } = {}) {
  try {
    const root = rootOverride || findBotsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'composio.search') {
      const mod = await loadComposioMod()
      if (typeof mod?.searchComposioSkills !== 'function') {
        return { ok: true, value: { connected: false, skills: [], error: 'Composio plugin is unavailable.' } }
      }
      try {
        const res = await mod.searchComposioSkills(ctx, {
          query: body.query,
          limit: body.limit,
          callMcpTool,
        })
        return { ok: true, value: res }
      } catch (err) {
        return {
          ok: true,
          value: {
            connected: false,
            skills: [],
            error: err instanceof Error ? err.message : String(err),
          },
        }
      }
    }
    if (endpoint === 'composio.bake') {
      const botId = body.botId
      if (!botId) throw new Error('botId is required to bake a Composio skill.')
      let pulled = null
      if (body.content && body.slug) {
        pulled = {
          slug: String(body.slug).trim().toLowerCase(),
          title: String(body.title || body.slug).trim(),
          description: String(body.description || `Baked from Composio (${body.slug})`).trim(),
          content: String(body.content),
        }
      } else {
        const mod = await loadComposioMod()
        if (typeof mod?.pullComposioSkill !== 'function') {
          throw new Error('Composio plugin is unavailable.')
        }
        pulled = await mod.pullComposioSkill(ctx, {
          slug: body.slug,
          callMcpTool,
        })
      }
      const updated = updateBot(root, botId, {
        bakedSkills: [
          {
            name: pulled.slug,
            composioSlug: pulled.slug,
            title: pulled.title,
            description: pulled.description,
            content: pulled.content,
          },
        ],
      })
      if (!rootOverride && livePresetSync) {
        await livePresetSync(root)
      }
      return {
        ok: true,
        value: {
          bot: updated,
          pulled,
        },
      }
    }
    if (endpoint === 'list') {
      return {
        ok: true,
        value: {
          bots: listBots(root),
          projects: listAllProjectAttachments(),
          playbooks: listTeamPlaybooks({ projectPath: body.projectPath || '' }).playbooks,
          availableSkills: listAvailableSkills(root),
          presetAvatars: listPresetAvatars(),
        },
      }
    }
    if (endpoint === 'project.list') {
      return {
        ok: true,
        value: {
          projects: listAllProjectAttachments(),
          bots: body.projectPath ? listBotsForProject({ workspaceRoot: root, projectPath: body.projectPath }) : listBots(root),
        },
      }
    }
    if (endpoint === 'project.attach') {
      return {
        ok: true,
        value: setProjectBotAttachment({
          projectPath: body.projectPath,
          botId: body.botId,
          attached: body.attached !== false,
        }),
      }
    }
    if (endpoint === 'playbook.list') {
      return {
        ok: true,
        value: listTeamPlaybooks({ projectPath: body.projectPath || '' }),
      }
    }
    if (endpoint === 'playbook.save') {
      return {
        ok: true,
        value: saveTeamPlaybook(body),
      }
    }
    if (endpoint === 'readiness') {
      return {
        ok: true,
        value: computeReadiness(root, ctx),
      }
    }
    if (endpoint === 'get') {
      return {
        ok: true,
        value: getBot(root, body.botId, { includeSkillBodies: true }),
      }
    }
    if (endpoint === 'skill') {
      return {
        ok: true,
        value: readBotSkill(root, body.botId, body.skillName),
      }
    }
    if (endpoint === 'skillsCatalog') {
      return {
        ok: true,
        value: listAvailableSkills(root),
      }
    }
    if (endpoint === 'validate') {
      return {
        ok: true,
        value: runBotValidation(root, { botId: body.botId, targetPath: body.targetPath || '' }),
      }
    }
    if (endpoint === 'create') {
      const created = createBot(root, body)
      if (!rootOverride && livePresetSync) {
        await livePresetSync(root)
      }
      return {
        ok: true,
        value: created,
      }
    }
    if (endpoint === 'update') {
      const updated = updateBot(root, body.botId, body.patch ?? body)
      if (!rootOverride && livePresetSync) {
        await livePresetSync(root)
      }
      return {
        ok: true,
        value: updated,
      }
    }
    if (endpoint === 'delete') {
      const deleted = deleteBot(root, body.botId)
      if (!rootOverride && livePresetSync) {
        await livePresetSync(root)
      }
      return {
        ok: true,
        value: deleted,
      }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-bots/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-bots/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

const BAKED_SKILL_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    additionalProperties: true,
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      content: { type: 'string' },
      composioSlug: { type: 'string' },
      title: { type: 'string' },
      rules: { type: 'object', additionalProperties: true },
      references: { type: 'array', items: { type: 'object', additionalProperties: true } },
      validators: { type: 'array', items: { type: 'object', additionalProperties: true } },
    },
  },
  description:
    'Full SKILL.md entries pulled once (plus optional rules.json, references/, and validators/) baked locally into bots/<id>/skills/.',
}

const PERMISSIONS_SCHEMA = {
  type: 'object',
  additionalProperties: true,
  properties: {
    mode: { type: 'string' },
    requireConfirmFor: { type: 'array', items: { type: 'string' } },
    rules: { type: 'string' },
  },
  description:
    'Permission rules ({ mode: read-only|workspace-write|full-with-confirm, requireConfirmFor: string[], rules: string }).',
}

async function startBotActivation({ root, botId, task, outputPath, sharedSsot, workflowIds, name, provider, model, parent, signal, subagents }) {
  const bot = getBot(root, botId, { includeSkillBodies: true })
  if (!subagents) {
    throw new Error('subagents service is unavailable in this runtime')
  }
  if (!parent) {
    throw new Error('bot activation requires a calling agent context (exec.agent was undefined)')
  }

  const extra = []
  if (sharedSsot) {
    extra.push('## Shared Project Ground Truth (SSOT.md)', sharedSsot)
  }
  if (outputPath) {
    extra.push(
      '## Disjoint File Lane (Do Not Collide)',
      `Write your deliverable strictly to \`${outputPath}\` and do not modify other teammates' files.`,
    )
  }
  const fullTask = extra.length > 0 ? `${String(task).trim()}\n\n${extra.join('\n')}` : task

  const compiledInfo = await loadCompiledWorkflowsForBot(root, bot, workflowIds)
  const botMemoryPrompt = await loadBotMemorySection(bot)
  const prompt = buildBotSubagentPrompt(bot, fullTask, {
    compiledWorkflows: compiledInfo.markdowns,
    botMemoryPrompt,
  })
  const overrideProvider = provider || bot.defaultModel?.provider
  const overrideModel = model || bot.defaultModel?.model
  const agentOptions =
    overrideProvider || overrideModel
      ? {
          ...(overrideProvider ? { provider: overrideProvider } : {}),
          ...(overrideModel ? { model: overrideModel } : {}),
        }
      : undefined
  const childPreset = activePresetDisposers.has(bot.presetId)
    ? bot.presetId
    : bot.agentPreset || 'standard'

  const started = await subagents.startActivation({
    provider: 'spawn',
    label: `[${bot.name}] ${String(task).slice(0, 72)}`,
    ...(name ? { name } : {}),
    prompt,
    parent,
    agentPreset: childPreset,
    ...(agentOptions ? { agentOptions } : {}),
    signal,
    delivery: 'parent',
  })

  return {
    kind: 'activation',
    name: started.name,
    botId: bot.id,
    botName: bot.name,
    avatar: bot.avatar || '',
    outputPath: outputPath ? String(outputPath).trim() : '',
    taskSummary: String(task).slice(0, 120),
    skillsLoaded: bot.skills.filter((s) => s.found).map((s) => s.name),
    workflowsLoaded: compiledInfo.ids,
  }
}

function readSharedSsotSnippet(projectPath, fallbackCwd) {
  const base = projectPath || fallbackCwd || ''
  if (!base) return ''
  const candidate = path.resolve(String(base), 'SSOT.md')
  try {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return fs.readFileSync(candidate, 'utf8').trim().slice(0, 1400)
    }
  } catch {
    return ''
  }
  return ''
}

function normalizeLanePath(raw) {
  return String(raw || '')
    .trim()
    .replaceAll('\\', '/')
    .replace(/^\.\//, '')
    .toLowerCase()
}

function registerBotTools(tCtx, rootCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'bot_list',
      description:
        'List all specialist bots configured under bots/<id>/ with their skills, hard-enforcement status, workflows, toolkits, communication style, permissions, and presetId.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            bots: { type: 'array', items: { type: 'object', additionalProperties: true }, required: true },
          },
        },
        render: (_args, value) => {
          if (!value.bots.length) {
            return [{ type: 'text', text: 'No bots found under bots/.' }]
          }
          const lines = value.bots.map((b) => {
            const sk = b.skills.map((s) => `${s.name}${s.hardEnforced ? ' [hard]' : ''}${s.found ? '' : ' (missing)'}`).join(', ') || 'none'
            const tk = b.toolkits.map((t) => `${t.label} [${t.kind}]`).join(', ') || 'none'
            return `- ${b.name} (\`${b.id}\`, preset \`${b.presetId}\`): ${b.tagline || b.description}\n  Skills: ${sk}\n  Toolkits: ${tk}\n  Permissions: ${b.permissions?.mode || 'workspace-write'}`
          })
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(_args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const bots = listBots(root).map((b) => ({
          id: b.id,
          presetId: b.presetId,
          name: b.name,
          tagline: b.tagline,
          description: b.description,
          workflow: b.workflow,
          workflows: b.workflows,
          communicationStyle: b.communicationStyle,
          permissions: b.permissions,
          composioSources: b.composioSources,
          agentPreset: b.agentPreset,
          defaultModel: b.defaultModel,
          skills: b.skills.map((s) => ({
            name: s.name,
            description: s.description,
            source: s.source,
            fromComposio: s.fromComposio,
            hardEnforced: s.hardEnforced,
            hasRules: s.hasRules,
            found: s.found,
          })),
          toolkits: b.toolkits,
        }))
        return { bots }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_inspect',
      description:
        'Inspect a specialist bot by id, returning its workflow, workflows, communication style, permissions, toolkits, Composio sources, hard rules, and resolved SKILL.md contents.',
      parameters: {
        botId: {
          type: 'string',
          required: true,
          description: 'Bot slug id (e.g. harness-builder).',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          const skList = (value.skills || [])
            .map((s) => `- ${s.name} (${s.fromComposio ? 'baked from Composio' : s.source}${s.hardEnforced ? ', hard rules' : ''}${s.found ? '' : ', missing'})`)
            .join('\n')
          const tkList = (value.toolkits || [])
            .map((t) => `- [${String(t.kind).toUpperCase()}] ${t.label}: ${(t.tools || []).join(', ')}`)
            .join('\n')
          return [
            {
              type: 'text',
              text: [
                `# ${value.name} (\`${value.id}\`, preset \`${value.presetId}\`)`,
                value.tagline,
                '',
                '## How It Works',
                value.workflow || '(not set)',
                '',
                '## How It Talks',
                value.communicationStyle || '(not set)',
                '',
                '## Permissions',
                `Mode: ${value.permissions?.mode || 'workspace-write'}`,
                value.permissions?.requireConfirmFor?.length
                  ? `Confirm before: ${value.permissions.requireConfirmFor.join(', ')}`
                  : '',
                value.permissions?.rules || '',
                '',
                '## Skills',
                skList || '- none',
                '',
                '## Toolkits',
                tkList || '- none',
              ]
                .filter((line) => line !== undefined)
                .join('\n'),
            },
          ]
        },
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        return getBot(root, args.botId, { includeSkillBodies: true })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_validate',
      description:
        'Run mechanical validation and zero-hallucination checks on a bot: resolves skills, parses rules.json, verifies references and validators exist on disk, checks workflows, scans for secrets and banned patterns, and executes validator scripts.',
      parameters: {
        botId: {
          type: 'string',
          required: true,
          description: 'Bot slug id to validate (e.g. harness-builder).',
        },
        targetPath: {
          type: 'string',
          description: 'Optional target file or folder path to pass to validator scripts.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => {
          const header = `${value.ok ? 'PASS' : 'FAIL'}: ${value.botName} (${value.summary})`
          const lines = (value.checks || []).map((c) => `- [${c.ok ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`)
          return [{ type: 'text', text: [header, ...lines].join('\n') }]
        },
      },
      async execute(args, exec) {
        return runBotValidation(findBotsRoot(exec?.cwd), {
          botId: args.botId,
          targetPath: args.targetPath || '',
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_set_avatar',
      description:
        'Pick one of the built-in preset portraits for a bot (builder, researcher, strategist, writer, operator, or assistant).',
      parameters: {
        botId: {
          type: 'string',
          required: true,
          description: 'Target bot slug id (e.g. harness-builder).',
        },
        preset: {
          type: 'string',
          required: true,
          description: 'Preset avatar slug: builder, researcher, strategist, writer, operator, or assistant.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Updated portrait for ${value.name} (\`${value.id}\`): ${value.avatar || 'preset'}.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const slug = String(args.preset || '').trim().toLowerCase().replace(/^preset:/, '')
        if (!slug) {
          throw new Error('Provide a preset avatar slug: builder, researcher, strategist, writer, operator, or assistant.')
        }
        return updateBot(root, args.botId, { avatar: `preset:${slug}` })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_run',
      description:
        'Delegate a task to a specialist bot as an isolated spawned subagent with its workflow, tone, permissions, baked-in skills, and toolkits loaded.',
      parameters: {
        botId: {
          type: 'string',
          required: true,
          description: 'Bot slug id to run (e.g. harness-builder).',
        },
        task: {
          type: 'string',
          required: true,
          description: 'Self-contained task prompt for the bot to execute.',
        },
        workflowId: {
          type: 'string',
          description: 'Optional universal workflow slug id to inject for this run (even if not pre-attached to the bot).',
        },
        workflowIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of universal workflow slug ids to inject for this run.',
        },
        name: {
          type: 'string',
          description: 'Optional child agent name (lowercase letters, digits, hyphens).',
        },
        provider: {
          type: 'string',
          description: 'Optional model provider override for this bot run.',
        },
        model: {
          type: 'string',
          description: 'Optional model id override for this bot run.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
          properties: {
            kind: { type: 'string', required: true },
            name: { type: 'string', required: true },
            botId: { type: 'string', required: true },
            botName: { type: 'string', required: true },
            skillsLoaded: { type: 'array', items: { type: 'string' }, required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Teamed up with ${value.botName} on this task.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const subagents = rootCtx.get?.('subagents') ?? tCtx.get?.('subagents')
        const extraWfs = [
          ...(args.workflowId ? [args.workflowId] : []),
          ...(Array.isArray(args.workflowIds) ? args.workflowIds : []),
        ]
        return startBotActivation({
          root,
          botId: args.botId,
          task: args.task,
          workflowIds: extraWfs,
          name: args.name,
          provider: args.provider,
          model: args.model,
          parent: exec?.agent,
          signal: exec?.signal,
          subagents,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_team_run',
      description:
        'Call multiple specialist bots to work simultaneously in parallel on separate parts of a task. Automatically shares project SSOT.md, enforces disjoint outputPath lanes, and supports an optional Stage 2 verifier bot (reviewBy).',
      parameters: {
        goal: { type: 'string', description: 'Optional plain-English overall team goal.' },
        projectPath: { type: 'string', description: 'Optional project folder path containing SSOT.md.' },
        reviewBy: { type: 'string', description: 'Optional verifier bot slug id for Stage 2 independent QA review.' },
        assignments: {
          type: 'array',
          required: true,
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              botId: { type: 'string', required: true, description: 'Bot slug id to summon.' },
              task: { type: 'string', required: true, description: 'Clear task prompt for this bot.' },
              outputPath: { type: 'string', description: 'Optional disjoint output file path owned by this bot.' },
              workflowId: { type: 'string', description: 'Optional universal workflow slug id to attach for this teammate run.' },
              workflowIds: { type: 'array', items: { type: 'string' }, description: 'Optional universal workflow slug ids for this teammate run.' },
              name: { type: 'string', description: 'Optional child agent name.' },
              provider: { type: 'string', description: 'Optional model provider override.' },
              model: { type: 'string', description: 'Optional model id override.' },
            },
          },
          description: 'List of 1 to 8 teammate bot assignments to launch in parallel.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
          properties: {
            kind: { type: 'string', required: true },
            count: { type: 'number', required: true },
            teammates: { type: 'array', items: { type: 'object', additionalProperties: true }, required: true },
          },
        },
        render: (_args, value) => {
          const summary = (value.teammates || [])
            .map((t) => `${t.botName}: ${t.taskSummary || 'working on assigned part'}`)
            .join('; ')
          const verLine = value.verifier
            ? ` Next Stage 2 verifier: ${value.verifier.botName}.`
            : ''
          return [
            {
              type: 'text',
              text: `Started ${value.count} teammate bot${value.count === 1 ? '' : 's'} working in parallel (${summary}).${verLine}`,
            },
          ]
        },
      },
      async execute(args, exec) {
        const list = Array.isArray(args?.assignments) ? args.assignments : []
        if (list.length < 1 || list.length > 8) {
          throw new Error('Provide between 1 and 8 bot assignments for parallel teamwork.')
        }
        // Disjoint Ownership Guard: prevent two teammates from writing the same outputPath.
        const usedPaths = new Set()
        for (const a of list) {
          if (a && a.outputPath) {
            const norm = normalizeLanePath(a.outputPath)
            if (usedPaths.has(norm)) {
              throw new Error(`Duplicate outputPath lane detected: "${a.outputPath}". Assign each teammate a separate file.`)
            }
            usedPaths.add(norm)
          }
        }
        const root = findBotsRoot(exec?.cwd)
        let verifier = null
        if (args.reviewBy) {
          const vb = getBot(root, args.reviewBy, { includeSkillBodies: false })
          verifier = {
            botId: vb.id,
            botName: vb.name,
            instruction: `After all ${list.length} teammates finish, call bot_run with botId "${vb.id}" to independently audit every output against SSOT.md and hard rules before reporting done.`,
          }
        }
        const sharedSsot = readSharedSsotSnippet(args.projectPath, exec?.cwd)
        const subagents = rootCtx.get?.('subagents') ?? tCtx.get?.('subagents')
        const teammates = await Promise.all(
          list.map((a) =>
            startBotActivation({
              root,
              botId: a.botId,
              task: a.task,
              outputPath: a.outputPath || '',
              sharedSsot,
              workflowIds: [
                ...(a.workflowId ? [a.workflowId] : []),
                ...(Array.isArray(a.workflowIds) ? a.workflowIds : []),
              ],
              name: a.name,
              provider: a.provider,
              model: a.model,
              parent: exec?.agent,
              signal: exec?.signal,
              subagents,
            }),
          ),
        )
        return {
          kind: 'team-activation',
          goal: String(args.goal || '').trim(),
          sharedSsotIncluded: Boolean(sharedSsot),
          count: teammates.length,
          teammates,
          verifier,
        }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_attach_project',
      description: 'Attach or detach a bot on a specific project/workspace folder so each project only shows its own team.',
      parameters: {
        botId: { type: 'string', required: true },
        projectPath: { type: 'string', required: true },
        attached: { type: 'boolean', description: 'true to attach (default), false to detach.' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: `${v.attached ? 'Attached' : 'Detached'} bot "${v.botId}" on project ${path.basename(v.projectPath)}.`,
          },
        ],
      },
      async execute(args) {
        return setProjectBotAttachment({
          projectPath: args.projectPath,
          botId: args.botId,
          attached: args.attached !== false,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_team_playbook',
      description: 'List or save reusable multi-bot team playbooks (assignments + optional Stage 2 verifier bot).',
      parameters: {
        action: { type: 'string', description: '"list" or "save" (default: "list").' },
        projectPath: { type: 'string', description: 'Optional project folder path (omit for global playbook).' },
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string' },
        reviewBy: { type: 'string' },
        assignments: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
        },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: v.playbook
              ? `Saved team playbook "${v.playbook.name}" (${v.playbook.assignments.length} bots).`
              : `${(v.playbooks || []).length} team playbook(s) available.`,
          },
        ],
      },
      async execute(args) {
        if (String(args.action || 'list').toLowerCase() === 'save') {
          return saveTeamPlaybook(args)
        }
        return listTeamPlaybooks({ projectPath: args.projectPath || '' })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_create',
      description:
        'Create a new dedicated specialist bot under bots/<slug>/ with its workflow, attached mind-map workflows, communication style, permissions, toolkits, and baked-in hard-enforced skills (SKILL.md + rules.json + references/ + validators/). Registers its live dedicated bot chat preset immediately.',
      parameters: {
        id: { type: 'string', description: 'Optional bot slug id (derived from name when omitted).' },
        name: { type: 'string', required: true, description: 'Human-readable bot name.' },
        tagline: { type: 'string', required: true, description: 'Short 1-line role summary.' },
        description: { type: 'string', description: 'Longer description of what this bot owns.' },
        accent: { type: 'string', description: 'Optional hex accent color (e.g. #6366f1).' },
        avatar: { type: 'string', description: 'Preset avatar id (preset:builder|researcher|strategist|writer|operator|assistant) or relative avatar filename.' },
        workflow: { type: 'string', description: 'Step-by-step description of how this bot works.' },
        workflows: { type: 'array', items: { type: 'string' }, description: 'Attached mind-map workflow slug ids.' },
        communicationStyle: {
          type: 'string',
          description: 'How this bot talks (tone, brevity, formatting preferences).',
        },
        permissions: PERMISSIONS_SCHEMA,
        instructions: { type: 'string', description: 'Extra system instructions.' },
        skills: { type: 'array', items: { type: 'string' }, description: 'Existing skill names to attach.' },
        bakedSkills: BAKED_SKILL_SCHEMA,
        toolkits: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
          description: 'List of toolkit objects ({ id, label, kind: tool|mcp|cli, tools, mcpServer?, description? }).',
        },
        agentPreset: { type: 'string', description: 'Base preset for subagent runs (default: standard).' },
        scope: { type: 'string', description: 'Storage scope: "global" (private ~/.dsh/ecom-bots/, default) or "project" (lives inside projectPath/.ecom-bots/).' },
        projectPath: { type: 'string', description: 'Required when scope is "project". Auto-attaches the new bot to that project.' },
        attachProjectPath: { type: 'string', description: 'Optional project path to also attach a global bot to.' },
        starterSkillName: { type: 'string', description: 'Optional slug for a new bot-owned SKILL.md.' },
        starterSkillDescription: { type: 'string', description: '1-line description for the starter SKILL.md.' },
        starterSkillBody: { type: 'string', description: 'Markdown body for the starter SKILL.md.' },
        starterSkillRules: { type: 'object', additionalProperties: true, description: 'Optional rules.json for the starter skill.' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Created bot ${value.name} (\`${value.id}\`, chat preset \`${value.presetId}\`) with ${value.skills.length} skill(s) and ${value.toolkits.length} toolkit(s).`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const starterSkill = args.starterSkillName
          ? {
              name: args.starterSkillName,
              description: args.starterSkillDescription,
              body: args.starterSkillBody,
              rules: args.starterSkillRules,
            }
          : undefined
        const created = createBot(root, {
          id: args.id,
          name: args.name,
          tagline: args.tagline,
          description: args.description,
          accent: args.accent,
          avatar: args.avatar,
          workflow: args.workflow,
          workflows: args.workflows,
          communicationStyle: args.communicationStyle,
          permissions: args.permissions,
          instructions: args.instructions,
          skills: args.skills,
          bakedSkills: args.bakedSkills,
          toolkits: args.toolkits,
          agentPreset: args.agentPreset,
          scope: args.scope,
          projectPath: args.projectPath,
          attachProjectPath: args.attachProjectPath,
          starterSkill,
        })
        if (livePresetSync) {
          await livePresetSync(root)
        }
        return created
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'bot_update',
      description:
        'Update an existing bot manifest (workflow, workflows, communication style, permissions, toolkits, instructions) or refresh its baked-in skills. Updates its live chat preset immediately.',
      parameters: {
        botId: { type: 'string', required: true, description: 'Existing bot slug id.' },
        name: { type: 'string' },
        tagline: { type: 'string' },
        description: { type: 'string' },
        accent: { type: 'string' },
        avatar: { type: 'string', description: 'Preset avatar id (preset:builder|researcher|strategist|writer|operator|assistant) or relative filename.' },
        workflow: { type: 'string' },
        workflows: { type: 'array', items: { type: 'string' } },
        communicationStyle: { type: 'string' },
        permissions: PERMISSIONS_SCHEMA,
        instructions: { type: 'string' },
        skills: { type: 'array', items: { type: 'string' } },
        bakedSkills: BAKED_SKILL_SCHEMA,
        toolkits: { type: 'array', items: { type: 'object', additionalProperties: true } },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: true,
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: `Updated bot ${value.name} (\`${value.id}\`). Preset \`${value.presetId}\` refreshed.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const { botId, ...patch } = args
        const updated = updateBot(root, botId, patch)
        if (livePresetSync) {
          await livePresetSync(root)
        }
        return updated
      },
    }),
  )
}

function makeSteerMessage(text) {
  return {
    id: randomUUID(),
    role: 'user',
    timestamp: Date.now(),
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }
}

export function apply(ctx) {
  const tracker = new SessionGuardTracker()

  if (typeof ctx.inject === 'function') {
    ctx.inject(['agentPresets'], (apCtx) => {
      const includePluginManager = Boolean(ctx.get?.('profileContext'))
      const sync = (rootDir) =>
        syncBotPresets(apCtx.agentPresets, rootDir || findBotsRoot(), { includePluginManager })
      livePresetSync = sync
      apCtx.effect(
        () => {
          void sync().catch((err) => {
            ctx.logger?.warn?.(`ecom-bots: failed to register bot presets: ${err?.message || err}`)
          })
          return () => {
            if (livePresetSync === sync) livePresetSync = null
            void disposeAllBotPresets()
          }
        },
        'ecom-bots: dynamic bot presets',
      )
    })

    ctx.inject(['tools'], (tCtx) => registerBotTools(tCtx, ctx))

    if (typeof ctx.on === 'function') {
      ctx.on('tools/pre-execute', async (exec, next) => {
        try {
          const root = findBotsRoot(exec?.cwd)
          const agentPresets = ctx.get?.('agentPresets')
          const bot = resolveBotForAgent(root, exec?.agent, agentPresets)
          if (bot) {
            const sid = exec?.agent?.id || exec?.agent?.session?.id
            const decision = evaluatePreToolGuard({
              bot,
              toolName: exec?.name,
              args: exec?.arguments,
              state: tracker.get(sid),
            })
            if (decision.kind === 'deny') {
              return decision
            }
          }
        } catch {
          // Fail open on unexpected guard errors so normal work never crashes.
        }
        return next()
      })

      ctx.on('tools/result', (exec, result) => {
        try {
          const sid = exec?.agent?.id || exec?.agent?.session?.id
          observeToolResult({
            toolName: exec?.name,
            args: exec?.arguments,
            result,
            state: tracker.get(sid),
          })
        } catch {
          // Observer errors are non-fatal.
        }
      })

      ctx.on('agent/turn-stopping', async ({ agent }) => {
        try {
          const root = findBotsRoot()
          const agentPresets = ctx.get?.('agentPresets')
          const bot = resolveBotForAgent(root, agent, agentPresets)
          if (!bot) return
          const sid = agent?.id || agent?.session?.id
          const res = evaluateTurnStoppingGuard({ bot, state: tracker.get(sid) })
          if (res.shouldSteer && typeof agent?.steer === 'function') {
            agent.steer(makeSteerMessage(res.message))
          }
        } catch {
          // Never block turn shutdown on unexpected hook error.
        }
      })

      ctx.on('session/event', (session, event) => {
        const sid = session?.id
        if (!sid || !event?.type) return
        if (event.type.startsWith('compaction/')) {
          tracker.onCompaction(sid)
        } else if (event.type === 'turn/start') {
          tracker.onTurnStart(sid)
        }
      })

      ctx.on('ecom-workflows/changed', () => {
        if (livePresetSync) {
          void livePresetSync(findBotsRoot()).catch(() => {})
        }
      })
    }

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-bots',
            order: 55,
            text: () => {
              const bots = listBots(findBotsRoot())
              if (!bots.length) return undefined
              const lines = bots.map((b) => {
                const skillNames = b.skills.map((s) => `${s.name}${s.hardEnforced ? ' [hard]' : ''}`).join(', ') || 'none'
                const tkNames = b.toolkits.map((t) => t.label).join(', ') || 'none'
                return `- **${b.name}** (\`${b.id}\`, preset \`${b.presetId}\`): ${b.tagline} | Skills: ${skillNames} | Toolkits: ${tkNames} | Mode: ${b.permissions?.mode || 'workspace-write'}`
              })
              return [
                '## Specialist Bots (`bot_list`, `bot_inspect`, `bot_run`, `bot_team_run`, `bot_create`, `bot_update`, `bot_validate`)',
                'Every bot has its own dedicated chat preset (`bot-<id>`), baked-in skills, hard-enforced rules/validators, communication style, permissions, and 350k smart auto-compaction.',
                'When a task spans multiple jobs (for example research + writing + planning), call `bot_team_run` (or multiple `bot_run` calls in the same turn) so teammate bots work simultaneously in parallel, then combine their results into one clear plain-English update.',
                'Keep user-facing replies friendly, concise, and non-technical (avoid raw file paths, JSON dumps, or code jargon unless asked). Available bots:',
                ...lines,
              ].join('\n')
            },
          }),
        'ecom-bots: system-prompt roster',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-bots', (endpoint, payload) =>
        handleBotsRpc(endpoint, payload, undefined, { ctx: scope }),
      )
    })
  } else if (ctx.tools) {
    registerBotTools(ctx, ctx)
  }
}
