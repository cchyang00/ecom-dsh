import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'ecom-computer-use'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILL_PATH = path.join(PLUGIN_ROOT, 'skills', 'skydive-computer-use', 'SKILL.md')

export function getComputerUseStatus(ctx) {
  const platform = process.platform
  const supportedPlatform = platform === 'win32' || platform === 'darwin'
  const cuaEnabled = Boolean(ctx?.get?.('cuaEnabled'))
  const cuaReady = Boolean(ctx?.get?.('cua'))
  return {
    supportedPlatform,
    platform,
    cuaEnabled,
    cuaReady,
    howToEnable:
      'Open Plugins -> Computer use, toggle Computer Use ON, and enable Show live previews.',
    skillName: 'skydive-computer-use',
  }
}

export async function handleComputerUseRpc(endpoint, _payload, { ctx = null } = {}) {
  try {
    if (endpoint === 'status') {
      return { ok: true, value: getComputerUseStatus(ctx) }
    }
    if (endpoint === 'skill') {
      if (!fs.existsSync(SKILL_PATH)) {
        throw new Error('skydive-computer-use SKILL.md not found.')
      }
      return {
        ok: true,
        value: {
          name: 'skydive-computer-use',
          content: fs.readFileSync(SKILL_PATH, 'utf8'),
        },
      }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-computer-use/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-computer-use/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerComputerUseTools(tCtx, rootCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'computer_use_status',
      description:
        'Check whether native DSH Computer Use (cua_run_code and live app-cast previews) is supported and enabled on this machine.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            supportedPlatform: { type: 'boolean', required: true },
            platform: { type: 'string', required: true },
            cuaEnabled: { type: 'boolean', required: true },
            cuaReady: { type: 'boolean', required: true },
            howToEnable: { type: 'string', required: true },
            skillName: { type: 'string', required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: [
              `Platform: ${value.platform} (supported: ${value.supportedPlatform ? 'yes' : 'no'})`,
              `Computer Use enabled: ${value.cuaEnabled ? 'yes' : 'no'}`,
              `CUA runtime ready: ${value.cuaReady ? 'yes' : 'no'}`,
              !value.cuaEnabled ? `Enable: ${value.howToEnable}` : 'Ready for Skydive-style background control via cua_run_code.',
              `Skill: ${value.skillName}`,
            ].join('\n'),
          },
        ],
      },
      async execute() {
        return getComputerUseStatus(rootCtx)
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerComputerUseTools(tCtx, ctx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-computer-use',
            order: 47,
            text: () =>
              [
                '## Computer Use (`computer_use_status`, `cua_run_code`)',
                '- Use Composio/APIs first, Persistent Agent Browser (port 9355) second, and native `cua_run_code` for desktop apps or visual workflows.',
                '- Read the `skydive-computer-use` skill and DSH built-in `computer-use` skill before calling `cua_run_code`. If `cua_run_code` is unavailable, call `computer_use_status`.',
                '- Prefer background Level 4 control while live previews run, re-inspect when the user steers a window, and pause for confirmation before spend, sends, deletes, logins, 2FA, or CAPTCHAs.',
              ].join('\n'),
          }),
        'ecom-computer-use: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-computer-use', (endpoint, payload) =>
        handleComputerUseRpc(endpoint, payload, { ctx: scope }),
      )
    })
  } else if (ctx.tools) {
    registerComputerUseTools(ctx, ctx)
  }
}
