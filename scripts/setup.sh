#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DSH_HOME_DIR="${DSH_HOME:-$HOME/.dsh}"
PROFILE="web"
PROFILE_PKG="$DSH_HOME_DIR/profiles/$PROFILE/package.json"

cd "$ROOT_DIR"

echo "=== 1. Check Node.js and pnpm ==="
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed. Install Node.js 24 LTS (https://nodejs.org/) and retry." >&2
  exit 1
fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: pnpm is not installed. Install it (e.g. 'corepack enable && corepack prepare pnpm@latest --activate' or 'npm i -g pnpm') and retry." >&2
  exit 1
fi

NODE_VER="$(node --version)"
NODE_MAJOR="$(echo "$NODE_VER" | sed -E 's/^v([0-9]+).*/\1/')"
echo "  Node: $NODE_VER"
echo "  pnpm: $(pnpm --version)"
if [[ "$NODE_MAJOR" -lt 24 ]]; then
  echo "  Note: @deepseek-ai/dsh@0.3.0-rc.5 prefers Node >=24.22.3 (Node 24 LTS). Continuing on $NODE_VER."
fi

echo ""
echo "=== 2. Install workspace dependencies ==="
pnpm install

echo ""
echo "=== 3. Initialize DSH '$PROFILE' profile ==="
pnpm exec dsh --profile "$PROFILE" --dump-config > /dev/null

if [[ ! -f "$PROFILE_PKG" ]]; then
  echo "Error: expected profile manifest at $PROFILE_PKG" >&2
  exit 1
fi

echo ""
echo "=== 4. Enable official Connectors UI bundle ==="
node --input-type=module - "$PROFILE_PKG" <<'EOF'
import fs from 'node:fs'

const profilePkgPath = process.argv[2]
const pkg = JSON.parse(fs.readFileSync(profilePkgPath, 'utf8'))
pkg.dsh ??= {}
pkg.dsh.profile ??= {}
pkg.dsh.profile.bundles ??= []

for (const bundle of ['@deepseek-ai/dsh-client-ui-connectors']) {
  if (!pkg.dsh.profile.bundles.includes(bundle)) {
    pkg.dsh.profile.bundles.push(bundle)
    console.log(`  Added bundle: ${bundle}`)
  } else {
    console.log(`  Already enabled: ${bundle}`)
  }
}

fs.writeFileSync(profilePkgPath, JSON.stringify(pkg, null, 2) + '\n')
EOF

echo ""
echo "=== 5. Link custom ecommerce harness bundles ==="
pnpm exec dsh plugin --profile "$PROFILE" add ./packages/ecom-harness-bundle ./packages/ecom-bots

echo ""
echo "=== 6. Initialize .env ==="
bash ./scripts/env.sh init

echo ""
echo "=== 7. Verify setup ==="
bash ./scripts/verify.sh

echo ""
echo "Setup complete! Next steps:"
echo "  1. Edit .env and add your keys (ALIBABA_CODING_API_KEY, GLM_CODING_API_KEY, COMPOSIO_API_KEY)"
echo "  2. Run ./scripts/env.sh check"
echo "  3. Start the Web UI with: pnpm run web"
echo "  4. (Optional) Install community plugins: ./scripts/plugins.sh install market"
