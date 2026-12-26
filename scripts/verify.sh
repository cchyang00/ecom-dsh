#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=== 1. env:check ==="
bash ./scripts/env.sh check

echo ""
echo "=== 2. plugins:list ==="
bash ./scripts/plugins.sh list | head -n 40

echo ""
echo "=== 3. dump-config assertions ==="
DUMP_OUT="$(bash ./scripts/dsh.sh --profile web --dump-config)"
for needle in \
  "llm-pi-ai-kimi-code" \
  "llm-pi-ai-kimi" \
  "llm-pi-ai-alibaba-studio" \
  "llm-pi-ai-alibaba-coding" \
  "llm-pi-ai-glm-coding" \
  "mcp-server-composio" \
  "mcp-server-playwright" \
  "toolLoading: on-demand" \
  "ecom-native-tools" \
  "ecom-skills" \
  "preset-ecommerce" \
  "client-ui-connectors"
do
  if grep -q "$needle" <<< "$DUMP_OUT"; then
    echo "  OK: $needle"
  else
    echo "  MISSING: $needle" >&2
    exit 1
  fi
done

echo ""
echo "=== 4. agent-browser version ==="
./node_modules/.bin/agent-browser --version

echo ""
echo "=== 5. native tool smoke test ==="
TOOLS_ENTRY="$(node --input-type=module -e '
import fs from "node:fs"; import path from "node:path";
const hit = fs.readdirSync("node_modules/.pnpm").find(d => d.startsWith("@deepseek-ai+dsh-tools@"));
if (!hit) process.exit(1);
console.log(path.resolve("node_modules/.pnpm", hit, "node_modules/@deepseek-ai/dsh-tools/lib/index.js"));
')"
TOOLS_URL="$(node -e 'console.log(require("node:url").pathToFileURL(process.argv[1]).href)' "$TOOLS_ENTRY")"
HOOK_SRC="import { register } from 'node:module'; register('data:text/javascript,' + encodeURIComponent(\`export async function resolve(specifier, ctx, next) { if (specifier === '@deepseek-ai/dsh-tools') return { url: '${TOOLS_URL}', shortCircuit: true }; return next(specifier, ctx); }\`));"
node --input-type=module --import "data:text/javascript,$(node -e 'console.log(encodeURIComponent(process.argv[1]))' "$HOOK_SRC")" <<'EOF'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const mod = await import('./packages/ecom-harness-bundle/src/index.js')
assert.equal(mod.name, 'ecom-native-tools')

let registeredTool = null
mod.apply({
  tools: {
    register(tool) {
      registeredTool = tool
    },
  },
})

assert.ok(registeredTool, 'expected ecom_campaign_scaffold to register')
assert.equal(registeredTool.name, 'ecom_campaign_scaffold')

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ecom-dsh-test-'))
const prev = process.cwd()
try {
  process.chdir(tmp)
  const result = await registeredTool.execute({
    slug: 'Test Campaign 01!',
    productName: 'Sleep Patch',
    offer: 'Buy 2 Get 1 Free',
    channel: 'taboola',
  })
  assert.equal(result.created.length, 5)
  assert.equal(result.skipped.length, 0)

  const rerun = await registeredTool.execute({
    slug: 'test-campaign-01',
    productName: 'Sleep Patch',
  })
  assert.equal(rerun.created.length, 0)
  assert.equal(rerun.skipped.length, 5)

  await assert.rejects(
    () => registeredTool.execute({ slug: 'ok', productName: 'X', baseDir: '../escape' }),
    /escapes workspace root/i,
  )
  console.log('  OK: ecom_campaign_scaffold registered via real defineTool(), created 5 files, skipped existing, rejected traversal')
} finally {
  process.chdir(prev)
  await fs.rm(tmp, { recursive: true, force: true })
}
EOF

echo ""
echo "All verification checks passed."
