import fs from 'node:fs'
import path from 'node:path'
import { DSH_HOME, ROOT_DIR } from './_lib.mjs'

const ENV_EXAMPLE = path.join(ROOT_DIR, '.env.example')
const ENV_FILE = path.join(ROOT_DIR, '.env')
const cmd = process.argv[2] || 'check'

function parseDotEnv(filePath) {
  const keys = new Set()
  if (!fs.existsSync(filePath)) return keys
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    const val = line.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (key && val.length > 0) keys.add(key)
  }
  return keys
}

function parseCredsYamlRefs(filePath) {
  const keys = new Set()
  if (!fs.existsSync(filePath)) return keys
  let inRefs = false
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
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
      if (m && m[2] && m[2] !== '""' && m[2] !== "''") keys.add(m[1])
    }
  }
  return keys
}

if (cmd === 'init') {
  if (!fs.existsSync(ENV_FILE)) {
    fs.copyFileSync(ENV_EXAMPLE, ENV_FILE)
    if (process.platform !== 'win32') {
      fs.chmodSync(ENV_FILE, 0o600)
    }
    console.log(
      process.platform !== 'win32'
        ? `Created ${ENV_FILE} (chmod 600). Edit it to add your API keys.`
        : `Created ${ENV_FILE}. Edit it to add your API keys.`,
    )
  } else {
    if (process.platform !== 'win32') {
      fs.chmodSync(ENV_FILE, 0o600)
      console.log(`Already exists: ${ENV_FILE} (ensured chmod 600).`)
    } else {
      console.log(`Already exists: ${ENV_FILE}.`)
    }
  }
} else if (cmd === 'check') {
  const homeEnvFile = path.join(DSH_HOME, '.env')
  const credsYaml = path.join(DSH_HOME, '.credentials.yaml')
  const yamlRefs = parseCredsYamlRefs(credsYaml)
  const projectEnv = parseDotEnv(ENV_FILE)
  const homeEnv = parseDotEnv(homeEnvFile)

  const expected = [
    { key: 'OPENROUTER_API_KEY', group: 'Model' },
    { key: 'KIMI_CODE_API_KEY', group: 'Model' },
    { key: 'MOONSHOT_API_KEY', group: 'Model' },
    { key: 'DASHSCOPE_API_KEY', group: 'Model' },
    { key: 'ALIBABA_CODING_API_KEY', group: 'Model' },
    { key: 'GLM_CODING_API_KEY', group: 'Model' },
    { key: 'DEEPSEEK_API_KEY', group: 'Model (optional)' },
    { key: 'COMPOSIO_API_KEY', group: 'MCP' },
    { key: 'TREG_TOKEN', group: 'Plugin (optional)' },
    { key: 'FIRECRAWL_API_KEY', group: 'Plugin (optional)' },
    { key: 'TAVILY_API_KEY', group: 'Plugin (optional)' },
    { key: 'OPENAI_API_KEY', group: 'Plugin (optional)' },
  ]

  console.log('Credential sources checked (values never printed):')
  console.log(`  1. ${credsYaml}: ${fs.existsSync(credsYaml) ? 'present' : 'not created yet'}`)
  console.log('  2. Shell env')
  console.log(`  3. ${ENV_FILE}: ${fs.existsSync(ENV_FILE) ? 'present' : 'missing'}`)
  console.log(`  4. ${homeEnvFile}: ${fs.existsSync(homeEnvFile) ? 'present' : 'not created yet'}`)
  console.log('')

  for (const { key, group } of expected) {
    let source = null
    if (yamlRefs.has(key)) source = 'credentials.yaml'
    else if (process.env[key] && process.env[key].length > 0) source = 'shell-env'
    else if (projectEnv.has(key)) source = '.env'
    else if (homeEnv.has(key)) source = '~/.dsh/.env'

    const status = source ? `SET (${source})` : 'NOT SET'
    console.log(`  ${key.padEnd(24)} ${group.padEnd(18)} ${status}`)
  }
} else {
  console.error('Usage: node ./scripts/env.mjs {init|check}')
  process.exit(1)
}
