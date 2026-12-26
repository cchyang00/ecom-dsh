#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_EXAMPLE="$ROOT_DIR/.env.example"
ENV_FILE="$ROOT_DIR/.env"
DSH_HOME_DIR="${DSH_HOME:-$HOME/.dsh}"

cmd="${1:-check}"

case "$cmd" in
  init)
    if [[ ! -f "$ENV_FILE" ]]; then
      cp "$ENV_EXAMPLE" "$ENV_FILE"
      chmod 600 "$ENV_FILE"
      echo "Created $ENV_FILE (chmod 600). Edit it to add your API keys."
    else
      chmod 600 "$ENV_FILE"
      echo "Already exists: $ENV_FILE (ensured chmod 600)."
    fi
    ;;
  check)
    node --input-type=module - "$ENV_FILE" "$DSH_HOME_DIR" <<'EOF'
import fs from 'node:fs'
import path from 'node:path'

const envFile = process.argv[2]
const dshHome = process.argv[3]
const homeEnvFile = path.join(dshHome, '.env')
const credsYaml = path.join(dshHome, '.credentials.yaml')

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
    if (/^refs:\s*$/.test(raw)) { inRefs = true; continue }
    if (/^[a-zA-Z0-9_-]+:/.test(raw)) { inRefs = false; continue }
    if (inRefs) {
      const m = raw.match(/^\s+([A-Z0-9_]+):\s*(.+?)\s*$/)
      if (m && m[2] && m[2] !== '""' && m[2] !== "''") keys.add(m[1])
    }
  }
  return keys
}

const yamlRefs = parseCredsYamlRefs(credsYaml)
const projectEnv = parseDotEnv(envFile)
const homeEnv = parseDotEnv(homeEnvFile)

const expected = [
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

console.log(`Credential sources checked (values never printed):`)
console.log(`  1. ${credsYaml}: ${fs.existsSync(credsYaml) ? 'present' : 'not created yet'}`)
console.log(`  2. Shell env`)
console.log(`  3. ${envFile}: ${fs.existsSync(envFile) ? 'present' : 'missing'}`)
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
EOF
    ;;
  *)
    echo "Usage: $0 {init|check}" >&2
    exit 1
    ;;
esac
