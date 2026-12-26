import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'ecom-composio'

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKILLS_DIR = path.join(PLUGIN_ROOT, 'skills')
const DASHBOARD_URL = 'https://dashboard.composio.dev'
const MCP_URL = 'https://connect.composio.dev/mcp'
const ENV_KEY = 'COMPOSIO_API_KEY'

function getDshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function unquote(val) {
  const s = String(val ?? '').trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

function parseDotEnvHasKey(filePath, keyName) {
  if (!filePath || !fs.existsSync(filePath)) return false
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const k = line.slice(0, eq).trim()
    const v = unquote(line.slice(eq + 1))
    if (k === keyName && v.length > 0) return true
  }
  return false
}

function parseCredsYamlHasKey(filePath, keyName) {
  if (!filePath || !fs.existsSync(filePath)) return false
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  let inRefs = false
  for (const raw of lines) {
    if (/^\s*#/.test(raw) || !raw.trim()) continue
    if (/^refs:\s*$/.test(raw)) {
      inRefs = true
      continue
    }
    if (/^[a-zA-Z0-9_-]+:/.test(raw)) {
      inRefs = false
      continue
    }
    if (inRefs) {
      const m = raw.match(/^\s+([A-Z0-9_]+):\s*(.+?)\s*$/)
      if (m && m[1] === keyName && unquote(m[2]).length > 0) return true
    }
  }
  return false
}

export function detectComposioKeySource(rootDir = process.cwd()) {
  const dshHome = getDshHome()
  const credsYaml = path.join(dshHome, '.credentials.yaml')
  const projectEnv = path.join(rootDir, '.env')
  const homeEnv = path.join(dshHome, '.env')

  if (parseCredsYamlHasKey(credsYaml, ENV_KEY)) {
    return { configured: true, source: 'credentials.yaml' }
  }
  if (typeof process.env[ENV_KEY] === 'string' && process.env[ENV_KEY].trim().length > 0) {
    return { configured: true, source: 'shell-env' }
  }
  if (parseDotEnvHasKey(projectEnv, ENV_KEY)) {
    return { configured: true, source: '.env' }
  }
  if (parseDotEnvHasKey(homeEnv, ENV_KEY)) {
    return { configured: true, source: '~/.dsh/.env' }
  }
  return { configured: false, source: null }
}

function updateEnvFileValue(envPath, keyName, nextValue) {
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : ''
  const lineBreak = existing.includes('\r\n') ? '\r\n' : '\n'
  const lines = existing.length > 0 ? existing.split(/\r?\n/) : []
  const formatted = `${keyName}=${nextValue}`
  let replaced = false

  const updated = lines.map((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return line
    const eq = trimmed.indexOf('=')
    if (eq <= 0) return line
    const k = trimmed.slice(0, eq).trim()
    if (k === keyName) {
      replaced = true
      return formatted
    }
    return line
  })

  if (!replaced) {
    if (updated.length > 0 && updated[updated.length - 1] !== '') {
      updated.push('')
    }
    updated.push(formatted)
  }

  const out = updated.join(lineBreak).replace(/(?:\r?\n)*$/, lineBreak)
  fs.mkdirSync(path.dirname(envPath), { recursive: true })
  fs.writeFileSync(envPath, out, 'utf8')
  if (process.platform !== 'win32') {
    fs.chmodSync(envPath, 0o600)
  }
}

export function saveComposioKey(rootDir, rawKey) {
  const key = String(rawKey ?? '').trim()
  if (/[\r\n]/.test(key)) {
    throw new Error('API key cannot contain newlines.')
  }
  if (key.length < 8) {
    throw new Error('Please paste a valid Composio API key (at least 8 characters).')
  }
  const envPath = path.join(rootDir || process.cwd(), '.env')
  updateEnvFileValue(envPath, ENV_KEY, key)
  process.env[ENV_KEY] = key
  return { saved: true, source: '.env' }
}

export function clearComposioKey(rootDir) {
  const envPath = path.join(rootDir || process.cwd(), '.env')
  if (fs.existsSync(envPath)) {
    updateEnvFileValue(envPath, ENV_KEY, '')
  }
  delete process.env[ENV_KEY]
  return { cleared: true }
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

function getSafeMcpView(ctx) {
  const mcpManager = ctx?.get?.('mcpManager')
  if (!mcpManager || typeof mcpManager.list !== 'function') {
    return {
      available: false,
      state: 'unavailable',
      status: 'unavailable',
      toolCount: 0,
      error: null,
      url: MCP_URL,
      transport: 'streamable-http',
    }
  }
  try {
    const views = mcpManager.list() || []
    const row = views.find(
      (v) => v?.serverName === 'composio' || v?.name === 'composio',
    )
    if (!row) {
      return {
        available: true,
        state: 'missing',
        status: 'not-registered',
        toolCount: 0,
        error: null,
        url: MCP_URL,
        transport: 'streamable-http',
      }
    }
    const rawStatus = row.status
    const statusStr =
      typeof rawStatus === 'string'
        ? rawStatus
        : typeof rawStatus?.state === 'string'
          ? rawStatus.state
          : typeof row.state === 'string'
            ? row.state
            : 'unknown'
    const rawError =
      (typeof rawStatus === 'object' && rawStatus?.error) ||
      row.error ||
      row.lastError ||
      null
    const errorMsg = rawError
      ? String(typeof rawError === 'string' ? rawError : rawError.message || 'Connection error')
          .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
          .replace(/x-consumer-api-key[^\s,}]*/gi, 'x-consumer-api-key=[redacted]')
      : null
    const toolCount =
      typeof row.toolCount === 'number'
        ? row.toolCount
        : Array.isArray(row.tools)
          ? row.tools.length
          : 0
    return {
      available: true,
      state: statusStr,
      status: statusStr,
      toolCount,
      error: errorMsg,
      url: MCP_URL,
      transport: 'streamable-http',
    }
  } catch (err) {
    return {
      available: true,
      state: 'error',
      status: 'error',
      toolCount: 0,
      error: err instanceof Error ? err.message : String(err),
      url: MCP_URL,
      transport: 'streamable-http',
    }
  }
}

export function getComposioStatus(ctx, rootDir = process.cwd()) {
  const keyInfo = detectComposioKeySource(rootDir)
  return {
    configured: keyInfo.configured,
    keySource: keyInfo.source,
    mcp: getSafeMcpView(ctx),
    skills: listBundledSkills(),
    dashboardUrl: DASHBOARD_URL,
  }
}

function summarizeProbeResult(probe) {
  if (!probe || typeof probe !== 'object') return null
  return {
    ok: Boolean(probe.ok),
    stage: probe.stage || null,
    toolCount:
      typeof probe.toolCount === 'number'
        ? probe.toolCount
        : Array.isArray(probe.tools)
          ? probe.tools.length
          : null,
    message: probe.error
      ? String(typeof probe.error === 'string' ? probe.error : probe.error.message || 'Probe failed')
      : probe.message || null,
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

export async function handleComposioRpc(endpoint, payload, { ctx = null, rootDir = process.cwd() } = {}) {
  try {
    const body = payload && typeof payload === 'object' ? payload : {}
    if (endpoint === 'status') {
      return { ok: true, value: getComposioStatus(ctx, rootDir) }
    }
    if (endpoint === 'saveKey') {
      saveComposioKey(rootDir, body.apiKey)
      let reconnectError = null
      try {
        await restartAndMaybeProbe(ctx, { doRestart: true, doProbe: false })
      } catch (err) {
        reconnectError = err instanceof Error ? err.message : String(err)
      }
      return {
        ok: true,
        value: {
          ...getComposioStatus(ctx, rootDir),
          reconnectError,
        },
      }
    }
    if (endpoint === 'clearKey') {
      clearComposioKey(rootDir)
      try {
        await restartAndMaybeProbe(ctx, { doRestart: true, doProbe: false })
      } catch {
        // Ignore disconnect error after key removal.
      }
      return { ok: true, value: getComposioStatus(ctx, rootDir) }
    }
    if (endpoint === 'reconnect') {
      const probe = await restartAndMaybeProbe(ctx, { doRestart: true, doProbe: Boolean(body.probe) })
      return {
        ok: true,
        value: {
          ...getComposioStatus(ctx, rootDir),
          probe,
        },
      }
    }
    if (endpoint === 'probe') {
      const probe = await restartAndMaybeProbe(ctx, { doRestart: false, doProbe: true })
      return {
        ok: true,
        value: {
          ...getComposioStatus(ctx, rootDir),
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
        'Check whether COMPOSIO_API_KEY is configured, view Composio MCP connection health, and list bundled Composio skills. Never returns secrets.',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            configured: { type: 'boolean', required: true },
            keySource: { type: 'string' },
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
              `Composio key: ${value.configured ? `SET (${value.keySource})` : 'NOT SET'}`,
              `MCP state: ${value.mcp.status}${value.mcp.toolCount ? ` (${value.mcp.toolCount} tools)` : ''}`,
              value.mcp.error ? `Error: ${value.mcp.error}` : '',
              `Skills: ${value.skills.map((s) => s.name).join(', ') || 'none'}`,
              `Dashboard: ${value.dashboardUrl}`,
            ]
              .filter(Boolean)
              .join('\n'),
          },
        ],
      },
      async execute(_args, exec) {
        const status = getComposioStatus(rootCtx, exec?.cwd || process.cwd())
        return {
          configured: status.configured,
          ...(status.keySource ? { keySource: status.keySource } : {}),
          mcp: status.mcp,
          skills: status.skills,
          dashboardUrl: status.dashboardUrl,
        }
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'composio_reconnect',
      description:
        'Restart the Composio MCP connection (and optionally probe it) after credentials or network state change.',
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
            text: `Composio reconnected. Key: ${value.configured ? `SET (${value.keySource})` : 'NOT SET'}. MCP state: ${value.mcp.status}.${value.probe ? ` Probe ok: ${value.probe.ok}.` : ''}`,
          },
        ],
      },
      async execute(args, exec) {
        const probe = await restartAndMaybeProbe(rootCtx, {
          doRestart: true,
          doProbe: Boolean(args.probe),
        })
        return {
          ...getComposioStatus(rootCtx, exec?.cwd || process.cwd()),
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
                'Use Composio for external apps and custom saved organization skills:',
                '- Check `COMPOSIO_SEARCH_SKILLS` first for recurring or domain workflows, and load matches with `COMPOSIO_USE_SKILL`.',
                '- Discover app tools with `COMPOSIO_SEARCH_TOOLS` (`session: { generate_id: true }`). Never invent slugs; fetch `schemaRef` via `COMPOSIO_GET_TOOL_SCHEMAS` before calling `COMPOSIO_MULTI_EXECUTE_TOOL`.',
                '- When OAuth is needed, call `COMPOSIO_MANAGE_CONNECTIONS`, share the `redirect_url` as a clickable Markdown link in your final reply, and verify `ACTIVE` status before running app actions.',
                '- Ask for confirmation before irreversible writes, outbound sends, refunds, deletes, or bulk paid runs.',
              ].join('\n'),
          }),
        'ecom-composio: system-prompt guidance',
      )
    })

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-composio', (endpoint, payload) =>
        handleComposioRpc(endpoint, payload, { ctx: scope, rootDir: process.cwd() }),
      )
    })
  } else if (ctx.tools) {
    registerComposioTools(ctx, ctx)
  }
}
