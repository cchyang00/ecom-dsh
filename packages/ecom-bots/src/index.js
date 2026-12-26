import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  buildBotPersonaPrefix,
  buildBotSubagentPrompt,
  createBot,
  deleteBot,
  getBot,
  listAvailableSkills,
  listBots,
  readBotSkill,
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

export function findBotsRoot(hintCwd) {
  if (hintCwd && fs.existsSync(path.join(hintCwd, 'bots'))) {
    return path.resolve(hintCwd)
  }
  return process.cwd()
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
      const disposer = await agentPresets.register({
        id: presetId,
        name: bot.name,
        description: bot.tagline || bot.description || `Dedicated bot chat (${bot.id})`,
        order: 100 + i,
        plugins: buildPresetPlugins({
          personaPrefix: buildBotPersonaPrefix(bot),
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

export async function handleBotsRpc(endpoint, payload, rootOverride) {
  try {
    const root = rootOverride || findBotsRoot()
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'list') {
      return {
        ok: true,
        value: {
          bots: listBots(root),
          availableSkills: listAvailableSkills(root),
        },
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
    },
  },
  description:
    'Full SKILL.md entries pulled once (for example from COMPOSIO_USE_SKILL) and baked locally into bots/<id>/skills/.',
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
        'List all specialist bots configured under bots/<id>/ with their skills, toolkits, communication style, permissions, and presetId.',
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
            const sk = b.skills.map((s) => `${s.name}${s.found ? '' : ' (missing)'}`).join(', ') || 'none'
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
        'Inspect a specialist bot by id, returning its workflow, communication style, permissions, toolkits, Composio sources, and resolved SKILL.md contents.',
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
            .map((s) => `- ${s.name} (${s.fromComposio ? 'baked from Composio' : s.source}${s.found ? '' : ', missing'})`)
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

        const prompt = buildBotSubagentPrompt(bot, args.task)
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
        'Create a new dedicated specialist bot under bots/<slug>/ with its workflow, communication style, permissions, toolkits, and baked-in skills (including Composio skills pulled once). Registers its live dedicated bot chat preset immediately.',
      parameters: {
        id: { type: 'string', description: 'Optional bot slug id (derived from name when omitted).' },
        name: { type: 'string', required: true, description: 'Human-readable bot name.' },
        tagline: { type: 'string', required: true, description: 'Short 1-line role summary.' },
        description: { type: 'string', description: 'Longer description of what this bot owns.' },
        accent: { type: 'string', description: 'Optional hex accent color (e.g. #6366f1).' },
        workflow: { type: 'string', description: 'Step-by-step description of how this bot works.' },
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
            }
          : undefined
        const created = createBot(root, {
          id: args.id,
          name: args.name,
          tagline: args.tagline,
          description: args.description,
          accent: args.accent,
          workflow: args.workflow,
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
        'Update an existing bot manifest (workflow, communication style, permissions, toolkits, instructions) or refresh its baked-in skills from Composio. Updates its live chat preset immediately.',
      parameters: {
        botId: { type: 'string', required: true, description: 'Existing bot slug id.' },
        name: { type: 'string' },
        tagline: { type: 'string' },
        description: { type: 'string' },
        accent: { type: 'string' },
        workflow: { type: 'string' },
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

export function apply(ctx) {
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
                const skillNames = b.skills.map((s) => s.name).join(', ') || 'none'
                const tkNames = b.toolkits.map((t) => t.label).join(', ') || 'none'
                return `- **${b.name}** (\`${b.id}\`, preset \`${b.presetId}\`): ${b.tagline} | Skills: ${skillNames} | Toolkits: ${tkNames} | Mode: ${b.permissions?.mode || 'workspace-write'}`
              })
              return [
                '## Specialist Bots (`bot_list`, `bot_inspect`, `bot_run`, `bot_create`, `bot_update`)',
                'Every bot has its own dedicated chat preset (`bot-<id>`), baked-in skills, communication style, permissions, and 350k smart auto-compaction. Available bots:',
                ...lines,
              ].join('\n')
            },
          }),
        'ecom-bots: system-prompt roster',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-bots', (endpoint, payload) =>
        handleBotsRpc(endpoint, payload),
      )
    })
  } else if (ctx.tools) {
    registerBotTools(ctx, ctx)
  }
}
