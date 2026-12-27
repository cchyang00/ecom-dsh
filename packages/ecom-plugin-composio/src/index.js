import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'ecom-composio'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = path.join(PLUGIN_ROOT, 'skills')
const DASHBOARD_URL = 'https://dashboard.composio.dev'
const MCP_URL = 'https://connect.composio.dev/mcp'

function unquote(val) {
  const s = String(val ?? '').trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

function parseSkillFrontmatter(markdown) {
  const text = String(markdown ?? '')
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { name: '', description: '', body: text.trim() }
  const lines = match[1].split(/\r?\n/)
  const fields = {}
  for (let i = 0; i < lines.length; i += 1) {
    const kv = lines[i].match(/^([a-zA-Z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    const k = kv[1].trim()
    const v = kv[2].trim()
    if (v === '>' || v === '>-' || v === '|' || v === '|-') {
      const block = []
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) {
        i += 1
        block.push(lines[i].trim())
      }
      fields[k] = v.startsWith('|') ? block.join('\n') : block.join(' ')
    } else {
      fields[k] = unquote(v)
    }
  }
  return {
    name: fields.name || '',
    description: fields.description || '',
    body: match[2].trim(),
  }
}

export function listBundledSkills() {
  if (!fs.existsSync(SKILLS_DIR) || !fs.statSync(SKILLS_DIR).isDirectory()) return []
  const items = []
  for (const entry of fs.readdirSync(SKILLS_DIR).sort()) {
    const skillFile = path.join(SKILLS_DIR, entry, 'SKILL.md')
    if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) continue
    const content = fs.readFileSync(skillFile, 'utf8')
    const parsed = parseSkillFrontmatter(content)
    items.push({
      name: parsed.name || entry,
      description: parsed.description || '',
      slug: entry,
    })
  }
  return items
}

export function readBundledSkill(slug) {
  const cleaned = String(slug ?? '').trim().toLowerCase()
  if (!cleaned || !/^[a-z0-9-]+$/.test(cleaned)) {
    throw new Error(`Invalid skill slug: ${JSON.stringify(slug)}`)
  }
  const skillFile = path.resolve(SKILLS_DIR, cleaned, 'SKILL.md')
  const rel = path.relative(SKILLS_DIR, skillFile)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Skill path escapes plugin directory: ${cleaned}`)
  }
  if (!fs.existsSync(skillFile) || !fs.statSync(skillFile).isFile()) {
    throw new Error(`Skill not found: ${cleaned}`)
  }
  const content = fs.readFileSync(skillFile, 'utf8')
  const parsed = parseSkillFrontmatter(content)
  return {
    name: parsed.name || cleaned,
    slug: cleaned,
    description: parsed.description || '',
    content,
  }
}

function redactError(rawError) {
  if (!rawError) return null
  const text = typeof rawError === 'string' ? rawError : rawError.message || 'Connection error'
  return String(text)
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/x-consumer-api-key[^\s,}]*/gi, 'x-consumer-api-key=[redacted]')
}

function getSafeAuthView(rawAuth) {
  if (!rawAuth || typeof rawAuth !== 'object') return null
  return {
    id: rawAuth.id || null,
    phase: rawAuth.phase || null,
    authorizationUrl:
      typeof rawAuth.authorizationUrl === 'string' && /^https:\/\//i.test(rawAuth.authorizationUrl)
        ? rawAuth.authorizationUrl
        : null,
    lastError: redactError(rawAuth.lastError),
  }
}

function getSafeMcpView(ctx) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager || typeof mcpManager.list !== 'function') {
    return {
      available: false,
      state: 'unavailable',
      status: 'unavailable',
      reason: null,
      toolCount: 0,
      connectedAt: null,
      error: null,
      authorization: null,
      url: MCP_URL,
      transport: 'streamable-http',
      authMode: 'oauth',
    }
  }
  try {
    const views = mcpManager.list() || []
    const row = views.find((v) => v?.name === 'composio' || v?.serverName === 'composio')
    if (!row) {
      return {
        available: true,
        state: 'not-registered',
        status: 'not-registered',
        reason: null,
        toolCount: 0,
        connectedAt: null,
        error: null,
        authorization: null,
        url: MCP_URL,
        transport: 'streamable-http',
        authMode: 'oauth',
      }
    }
    const st = row.status && typeof row.status === 'object' ? row.status : { state: String(row.status || 'unknown') }
    const state = typeof st.state === 'string' ? st.state : 'unknown'
    const toolCount = typeof st.toolCount === 'number' ? st.toolCount : 0
    const connectedAt = typeof st.connectedAt === 'number' ? st.connectedAt : null
    const reason = typeof st.reason === 'string' ? st.reason : null
    const error = redactError(st.lastError || st.error)
    return {
      available: true,
      state,
      status: state,
      reason,
      toolCount,
      connectedAt,
      error,
      authorization: getSafeAuthView(row.authorization),
      url: MCP_URL,
      transport: 'streamable-http',
      authMode: 'oauth',
    }
  } catch (err) {
    return {
      available: true,
      state: 'error',
      status: 'error',
      reason: null,
      toolCount: 0,
      connectedAt: null,
      error: err instanceof Error ? err.message : String(err),
      authorization: null,
      url: MCP_URL,
      transport: 'streamable-http',
      authMode: 'oauth',
    }
  }
}

export function getComposioStatus(ctx) {
  const mcp = getSafeMcpView(ctx)
  return {
    connected: mcp.state === 'connected',
    authMode: 'oauth',
    mcp,
    skills: listBundledSkills(),
    dashboardUrl: DASHBOARD_URL,
  }
}

function openUrlInSystemBrowser(url) {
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
    if (process.platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' })
      child.unref()
      return true
    }
    const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' })
    child.unref()
    return true
  } catch {
    return false
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function startComposioAuth(ctx, { openBrowser = true, waitMs = 10000 } = {}) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager || typeof mcpManager.startAuthorization !== 'function') {
    throw new Error('MCP OAuth manager is unavailable in this runtime.')
  }
  const initial = await mcpManager.startAuthorization('composio')
  let authView = getSafeAuthView(initial)

  const deadline = Date.now() + Math.max(1000, Number(waitMs) || 10000)
  while (authView && authView.phase === 'starting' && Date.now() < deadline) {
    await sleep(150)
    const current = getSafeMcpView(ctx)
    if (current.authorization) {
      authView = current.authorization
    }
  }

  let openedBrowser = false
  if (openBrowser && authView && authView.authorizationUrl) {
    openedBrowser = openUrlInSystemBrowser(authView.authorizationUrl)
  }

  return {
    ...getComposioStatus(ctx),
    authorization: authView,
    openedBrowser,
  }
}

export async function cancelComposioAuth(ctx, attemptId) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager || typeof mcpManager.cancelAuthorization !== 'function') {
    throw new Error('MCP OAuth manager is unavailable in this runtime.')
  }
  const id = attemptId || getSafeMcpView(ctx).authorization?.id
  if (id) {
    await mcpManager.cancelAuthorization('composio', id)
  }
  return getComposioStatus(ctx)
}

export async function signOutComposio(ctx) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager || typeof mcpManager.signOut !== 'function') {
    throw new Error('MCP OAuth manager is unavailable in this runtime.')
  }
  await mcpManager.signOut('composio')
  return getComposioStatus(ctx)
}

function summarizeProbeResult(probe) {
  if (!probe || typeof probe !== 'object') return null
  return {
    ok: Boolean(probe.ok),
    stage: probe.stage || null,
    toolCount: Array.isArray(probe.toolNames) ? probe.toolNames.length : null,
    toolNames: Array.isArray(probe.toolNames) ? probe.toolNames.slice(0, 20) : [],
    message: probe.ok ? null : redactError(probe.message || 'Probe failed'),
  }
}

async function restartAndMaybeProbe(ctx, { doRestart = true, doProbe = false } = {}) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager) {
    throw new Error('MCP Manager service is not available yet.')
  }
  if (doRestart && typeof mcpManager.restart === 'function') {
    await mcpManager.restart('composio')
  }
  let probe = null
  if (doProbe && typeof mcpManager.probe === 'function') {
    const rawProbe = await mcpManager.probe('composio')
    probe = summarizeProbeResult(rawProbe)
  }
  return probe
}

export async function handleComposioRpc(endpoint, payload, { ctx = null } = {}) {
  try {
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'status') {
      return { ok: true, value: getComposioStatus(ctx) }
    }
    if (endpoint === 'startAuth') {
      return {
        ok: true,
        value: await startComposioAuth(ctx, {
          openBrowser: body.openBrowser !== false,
          waitMs: body.waitMs,
        }),
      }
    }
    if (endpoint === 'cancelAuth') {
      return { ok: true, value: await cancelComposioAuth(ctx, body.id) }
    }
    if (endpoint === 'signOut') {
      return { ok: true, value: await signOutComposio(ctx) }
    }
    if (endpoint === 'reconnect') {
      const probe = await restartAndMaybeProbe(ctx, {
        doRestart: true,
        doProbe: Boolean(body.probe),
      })
      return {
        ok: true,
        value: {
          ...getComposioStatus(ctx),
          probe,
        },
      }
    }
    if (endpoint === 'probe') {
      const probe = await restartAndMaybeProbe(ctx, { doRestart: false, doProbe: true })
      return {
        ok: true,
        value: {
          ...getComposioStatus(ctx),
          probe,
        },
      }
    }
    if (endpoint === 'skill') {
      return { ok: true, value: readBundledSkill(body.slug) }
    }
    return {
      ok: false,
      error: {
        code: 'ecom-composio/unknown-endpoint',
        message: `Unknown endpoint: ${endpoint}`,
        details: {},
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-composio/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerComposioTools(tCtx, rootCtx) {
  tCtx.tools.register(
    defineTool({
      name: 'composio_status',
      description:
        'Check Composio OAuth connection health, loaded MCP tool count, and bundled Composio skills. Never returns tokens or secrets.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            connected: { type: 'boolean', required: true },
            authMode: { type: 'string', required: true },
            mcp: { type: 'object', additionalProperties: true, required: true },
            skills: {
              type: 'array',
              items: { type: 'object', additionalProperties: true },
              required: true,
            },
            dashboardUrl: { type: 'string', required: true },
          },
        },
        render: (_args, value) => [
          {
            type: 'text',
            text: [
              `Composio status: ${value.mcp.status}${value.mcp.toolCount ? ` (${value.mcp.toolCount} tools)` : ''}`,
              value.mcp.state === 'waiting-authorization'
                ? 'Action needed: Open ... More -> Settings -> Composio and click "Connect with Composio".'
                : '',
              value.mcp.error ? `Detail: ${value.mcp.error}` : '',
              `Skills: ${value.skills.map((s) => s.name).join(', ') || 'none'}`,
              `Dashboard: ${value.dashboardUrl}`,
            ]
              .filter(Boolean)
              .join('\n'),
          },
        ],
      },
      async execute() {
        return getComposioStatus(rootCtx)
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'composio_reconnect',
      description:
        'Restart the Composio MCP connection (and optionally probe it) after OAuth sign-in or network changes.',
      parameters: {
        probe: {
          type: 'boolean',
          description: 'When true, run a health probe after reconnecting.',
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
            text: `Composio reconnected. MCP state: ${value.mcp.status}.${value.probe ? ` Probe ok: ${value.probe.ok}.` : ''}`,
          },
        ],
      },
      async execute(args) {
        const probe = await restartAndMaybeProbe(rootCtx, {
          doRestart: true,
          doProbe: Boolean(args.probe),
        })
        return {
          ...getComposioStatus(rootCtx),
          probe,
        }
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerComposioTools(tCtx, ctx))

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-composio',
            order: 45,
            text: () =>
              [
                '## Composio (`mcp__composio__load_tools`, `composio_status`, `composio_reconnect`)',
                'Use Composio as the primary bridge for **Meta Ads** (campaigns, ad sets, ads, insights, budgets) and **Shopify** (stores, products, orders, customers, pages), plus Gmail, Drive, Slack, and custom saved skills (connected via 1-click OAuth in ... More -> Settings -> Composio):',
                '- Check `COMPOSIO_SEARCH_SKILLS` first for recurring or domain workflows, and load matches with `COMPOSIO_USE_SKILL`.',
                '- Discover app tools with `COMPOSIO_SEARCH_TOOLS` (`session: { generate_id: true }`). Never invent slugs; fetch `schemaRef` via `COMPOSIO_GET_TOOL_SCHEMAS` before calling `COMPOSIO_MULTI_EXECUTE_TOOL`.',
                '- When Meta Ads, Shopify, or another app needs OAuth, call `COMPOSIO_MANAGE_CONNECTIONS`, share the `redirect_url` as a clickable Markdown link in your final reply, and verify `ACTIVE` status before running actions.',
                '- Ask for explicit confirmation before live publishes, spend changes, outbound sends, refunds, deletes, or bulk paid runs.',
              ].join('\n'),
          }),
        'ecom-composio: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-composio', (endpoint, payload) =>
        handleComposioRpc(endpoint, payload, { ctx: scope }),
      )
    })
  } else if (ctx.tools) {
    registerComposioTools(ctx, ctx)
  }
}
