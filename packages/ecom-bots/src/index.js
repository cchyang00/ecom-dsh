import { spawn } from 'node:child_process'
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
  buildPortraitPrompt,
  createBot,
  deleteBot,
  findLatestDownloadedImage,
  getBot,
  listAvailableSkills,
  listBots,
  listPresetAvatars,
  readBotSkill,
  resizeImageFileToAvatarDataUrl,
  setBotAvatarFromFile,
  updateBot,
} from './store.js'

const FLOW_STUDIO_URL = 'https://labs.google/fx/tools/flow'

function openExternalUrl(url) {
  if (typeof url !== 'string' || !/^https:\/\//i.test(url)) return false
  try {
    if (process.platform === 'win32') {
      const child = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      })
      child.unref()
      return true
    }
    const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open'
    const child = spawn(cmd, [url], { detached: true, stdio: 'ignore' })
    child.unref()
    return true
  } catch {
    return false
  }
}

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

async function loadCompiledWorkflowsForBot(root, bot) {
  if (!Array.isArray(bot?.workflows) || bot.workflows.length === 0) return []
  const mod = await loadWorkflowCompiler()
  if (typeof mod?.compileWorkflowBlueprint !== 'function') return []
  const out = []
  for (const slug of bot.workflows) {
    const wfPath = path.resolve(root, 'workflows', slug, 'workflow.json')
    if (!fs.existsSync(wfPath)) continue
    try {
      const wf = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
      const compiled = mod.compileWorkflowBlueprint(wf)
      if (compiled?.markdown) out.push(compiled.markdown)
    } catch {
      // Ignore malformed workflow JSON here; bot_validate reports it explicitly.
    }
  }
  return out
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
      modelReady = /^(KIMI_CODE_API_KEY|MOONSHOT_API_KEY|ALIBABA_CODING_API_KEY|ALIBABA_MODEL_STUDIO_API_KEY|GLM_CODING_API_KEY|DEEPSEEK_API_KEY)=.+$/m.test(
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
      const botSkillsDir = path.resolve(root, bot.botDir, 'skills')
      const skillDirs = fs.existsSync(botSkillsDir) ? [botSkillsDir] : []
      const presetId = bot.presetId || `bot-${bot.id}`
      const compiledWorkflows = await loadCompiledWorkflowsForBot(root, bot)
      const disposer = await agentPresets.register({
        id: presetId,
        name: bot.name,
        description: bot.tagline || bot.description || `Dedicated bot chat (${bot.id})`,
        order: 100 + i,
        plugins: buildPresetPlugins({
          personaPrefix: buildBotPersonaPrefix(bot, { compiledWorkflows }),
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

export async function handleBotsRpc(endpoint, payload, rootOverride, { ctx = null } = {}) {
  try {
    const root = rootOverride || findBotsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'list') {
      return {
        ok: true,
        value: {
          bots: listBots(root),
          availableSkills: listAvailableSkills(root),
          presetAvatars: listPresetAvatars(),
        },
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
    if (endpoint === 'openPortraitStudio') {
      const prompt = buildPortraitPrompt({
        name: body.name,
        tagline: body.tagline,
        accent: body.accent,
        customIdea: body.customIdea,
      })
      const opened = body.openBrowser === false ? false : openExternalUrl(FLOW_STUDIO_URL)
      return {
        ok: true,
        value: { opened, url: FLOW_STUDIO_URL, prompt },
      }
    }
    if (endpoint === 'importLatestDownload') {
      const found = findLatestDownloadedImage({
        downloadsDir: body.downloadsDir || null,
        maxAgeMinutes: body.maxAgeMinutes || 60,
      })
      const resized = resizeImageFileToAvatarDataUrl(found.filePath, 256)
      return {
        ok: true,
        value: {
          dataUrl: resized.dataUrl,
          filename: found.filename,
          mtimeMs: found.mtimeMs,
          bytes: resized.bytes,
        },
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
        'Attach a custom character portrait or preset mascot avatar to a bot. Can apply a preset (builder, researcher, strategist, writer, operator, assistant), a local image path, or the newest downloaded image from ~/Downloads (after generating in Google Flow Nano Banana 3).',
      parameters: {
        botId: {
          type: 'string',
          required: true,
          description: 'Target bot slug id (e.g. harness-builder).',
        },
        preset: {
          type: 'string',
          description: 'Optional preset avatar slug: builder, researcher, strategist, writer, operator, or assistant.',
        },
        sourcePath: {
          type: 'string',
          description: 'Optional local image path (PNG, JPEG, or WebP) to resize to 256x256 and save as bots/<id>/avatar.png.',
        },
        importLatestDownload: {
          type: 'boolean',
          description: 'When true, grabs the newest image downloaded in ~/Downloads and sets it as the bot portrait.',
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
        if (args.preset) {
          const slug = String(args.preset).trim().toLowerCase().replace(/^preset:/, '')
          return updateBot(root, args.botId, { avatar: `preset:${slug}` })
        }
        let imgPath = args.sourcePath ? String(args.sourcePath).trim() : ''
        if (!imgPath && args.importLatestDownload) {
          const latest = findLatestDownloadedImage({ maxAgeMinutes: 60 })
          imgPath = latest.filePath
        }
        if (!imgPath) {
          throw new Error('Provide preset, sourcePath, or importLatestDownload: true.')
        }
        return setBotAvatarFromFile(root, args.botId, imgPath)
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
          additionalProperties: false,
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
            text: `Started bot ${value.botName} (\`${value.botId}\`) as subagent \`${value.name}\` with skills: ${value.skillsLoaded.join(', ') || 'none'}.`,
          },
        ],
      },
      async execute(args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const bot = getBot(root, args.botId, { includeSkillBodies: true })
        const subagents = rootCtx.get?.('subagents') ?? tCtx.get?.('subagents')
        if (!subagents) {
          throw new Error('subagents service is unavailable in this runtime')
        }
        const parent = exec?.agent
        if (!parent) {
          throw new Error('bot_run requires a calling agent context (exec.agent was undefined)')
        }

        const compiledWorkflows = await loadCompiledWorkflowsForBot(root, bot)
        const prompt = buildBotSubagentPrompt(bot, args.task, { compiledWorkflows })
        const overrideProvider = args.provider || bot.defaultModel?.provider
        const overrideModel = args.model || bot.defaultModel?.model
        const agentOptions =
          overrideProvider || overrideModel
            ? {
                ...(overrideProvider ? { provider: overrideProvider } : {}),
                ...(overrideModel ? { model: overrideModel } : {}),
              }
            : undefined

        const started = await subagents.startActivation({
          provider: 'spawn',
          label: `[${bot.name}] ${String(args.task).slice(0, 72)}`,
          ...(args.name ? { name: args.name } : {}),
          prompt,
          parent,
          agentPreset: bot.agentPreset || 'standard',
          ...(agentOptions ? { agentOptions } : {}),
          signal: exec?.signal,
          delivery: 'parent',
        })

        return {
          kind: 'activation',
          name: started.name,
          botId: bot.id,
          botName: bot.name,
          skillsLoaded: bot.skills.filter((s) => s.found).map((s) => s.name),
        }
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
                '## Specialist Bots (`bot_list`, `bot_inspect`, `bot_run`, `bot_create`, `bot_update`, `bot_validate`)',
                'Every bot has its own dedicated chat preset (`bot-<id>`), baked-in skills, hard-enforced rules/validators, communication style, permissions, and 350k smart auto-compaction. Available bots:',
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
