import fs from 'node:fs'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'
import {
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

export function findBotsRoot(hintCwd) {
  if (hintCwd && fs.existsSync(path.join(hintCwd, 'bots'))) {
    return path.resolve(hintCwd)
  }
  return process.cwd()
}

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
      return {
        ok: true,
        value: createBot(root, body),
      }
    }
    if (endpoint === 'update') {
      return {
        ok: true,
        value: updateBot(root, body.botId, body.patch ?? body),
      }
    }
    if (endpoint === 'delete') {
      return {
        ok: true,
        value: deleteBot(root, body.botId),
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

function registerBotTools(tCtx, rootCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'bot_list',
      description:
        'List all specialist bots configured under bots/<id>/ with their resolved skills, toolkits, and model defaults.',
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
            return `- ${b.name} (\`${b.id}\`): ${b.tagline || b.description}\n  Skills: ${sk}\n  Toolkits: ${tk}`
          })
          return [{ type: 'text', text: lines.join('\n') }]
        },
      },
      async execute(_args, exec) {
        const root = findBotsRoot(exec?.cwd)
        const bots = listBots(root).map((b) => ({
          id: b.id,
          name: b.name,
          tagline: b.tagline,
          description: b.description,
          agentPreset: b.agentPreset,
          defaultModel: b.defaultModel,
          skills: b.skills.map((s) => ({
            name: s.name,
            description: s.description,
            source: s.source,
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
        'Inspect a specialist bot by id, returning its full instructions, toolkits, and resolved SKILL.md contents.',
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
            .map((s) => `- ${s.name} (${s.source}${s.found ? '' : ', missing'})`)
            .join('\n')
          const tkList = (value.toolkits || [])
            .map((t) => `- [${String(t.kind).toUpperCase()}] ${t.label}: ${(t.tools || []).join(', ')}`)
            .join('\n')
          return [
            {
              type: 'text',
              text: [
                `# ${value.name} (\`${value.id}\`)`,
                value.tagline,
                '',
                '## Skills',
                skList || '- none',
                '',
                '## Toolkits',
                tkList || '- none',
                '',
                '## Instructions',
                value.instructions || '(none)',
              ].join('\n'),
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
        'Delegate a task to a specialist bot as an isolated spawned subagent with its full SKILL.md playbooks and toolkit instructions loaded automatically.',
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
          ...(bot.agentPreset ? { agentPreset: bot.agentPreset } : {}),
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
        'Create a new specialist bot under bots/<slug>/ with optional skills, toolkits, instructions, and starter bot-owned SKILL.md.',
      parameters: {
        id: {
          type: 'string',
          description: 'Optional bot slug id (derived from name when omitted).',
        },
        name: {
          type: 'string',
          required: true,
          description: 'Human-readable bot name.',
        },
        tagline: {
          type: 'string',
          required: true,
          description: 'Short 1-line role summary.',
        },
        description: {
          type: 'string',
          description: 'Longer description of what this bot owns.',
        },
        instructions: {
          type: 'string',
          description: 'Core system instructions injected when this bot runs.',
        },
        skills: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of skill names to attach to this bot.',
        },
        toolkits: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
          description: 'List of toolkit objects ({ id, label, kind: tool|mcp|cli, tools, mcpServer?, description? }).',
        },
        agentPreset: {
          type: 'string',
          description: 'Agent preset to run this bot with (default: standard).',
        },
        starterSkillName: {
          type: 'string',
          description: 'Optional slug for a new bot-owned SKILL.md to create inside bots/<id>/skills/.',
        },
        starterSkillDescription: {
          type: 'string',
          description: '1-line description for the starter SKILL.md frontmatter.',
        },
        starterSkillBody: {
          type: 'string',
          description: 'Markdown body for the starter SKILL.md.',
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
            text: `Created bot ${value.name} (\`${value.id}\`) at ${value.botDir} with ${value.skills.length} skill(s) and ${value.toolkits.length} toolkit(s).`,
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
        return createBot(root, {
          id: args.id,
          name: args.name,
          tagline: args.tagline,
          description: args.description,
          instructions: args.instructions,
          skills: args.skills,
          toolkits: args.toolkits,
          agentPreset: args.agentPreset,
          starterSkill,
        })
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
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
                return `- **${b.name}** (\`${b.id}\`): ${b.tagline} | Skills: ${skillNames} | Toolkits: ${tkNames}`
              })
              return [
                '## Specialist Bots (`bot_list`, `bot_inspect`, `bot_run`, `bot_create`)',
                "You have upgraded specialist bots with pre-wired skills and toolkits. Use `bot_run` to delegate tasks to a bot as an isolated subagent, `bot_inspect` to read a bot's full skills, or `bot_create` to build a new bot:",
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
