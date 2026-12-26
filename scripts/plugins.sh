#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CATALOG="$ROOT_DIR/plugins/catalog.json"
LOCAL_DIR="$ROOT_DIR/plugins/local"
TEMPLATE_DIR="$LOCAL_DIR/_template"
DSH_HOME_DIR="${DSH_HOME:-$HOME/.dsh}"
PROFILE="${DSH_PROFILE:-web}"
PROFILE_PKG="$DSH_HOME_DIR/profiles/$PROFILE/package.json"

cd "$ROOT_DIR"

cmd="${1:-list}"
shift || true

case "$cmd" in
  list)
    node --input-type=module - "$PROFILE_PKG" "$CATALOG" "$LOCAL_DIR" "$PROFILE" <<'EOF'
import fs from 'node:fs'
import path from 'node:path'

const [profilePkgPath, catalogPath, localDir, profile] = process.argv.slice(2)
console.log(`Profile: ${profile}`)
if (fs.existsSync(profilePkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(profilePkgPath, 'utf8'))
  console.log('Installed bundles:')
  for (const b of pkg?.dsh?.profile?.bundles ?? []) {
    console.log(`  - ${b}`)
  }
} else {
  console.log('Installed bundles: (profile not initialized yet)')
}

console.log('\nLocal plugins (plugins/local/):')
if (fs.existsSync(localDir)) {
  for (const entry of fs.readdirSync(localDir).sort()) {
    const full = path.join(localDir, entry)
    if (fs.statSync(full).isDirectory()) {
      console.log(`  - ${entry}${entry === '_template' ? ' (copyable template)' : ''}`)
    }
  }
}

console.log('\nCurated community plugin groups (plugins/catalog.json):')
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
for (const [group, info] of Object.entries(catalog.groups)) {
  console.log(`  ${group}: ${info.description}`)
  for (const p of info.packages) {
    console.log(`    - ${p.name} (${p.repo}) — ${p.note}`)
  }
}
EOF
    ;;

  install)
    if [[ $# -lt 1 ]]; then
      echo "Usage: $0 install <group|package|./local/path> [more...]" >&2
      exit 1
    fi
    PKGS=()
    for arg in "$@"; do
      GROUP_PKGS="$(node --input-type=module - "$CATALOG" "$arg" <<'EOF'
import fs from 'node:fs'
const [catalogPath, key] = process.argv.slice(2)
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
if (catalog.groups[key]) {
  for (const p of catalog.groups[key].packages) console.log(p.name)
}
EOF
)"
      if [[ -n "$GROUP_PKGS" ]]; then
        while IFS= read -r p; do
          [[ -n "$p" ]] && PKGS+=("$p")
        done <<< "$GROUP_PKGS"
      else
        PKGS+=("$arg")
      fi
    done
    echo "Installing into profile '$PROFILE': ${PKGS[*]}"
    exec pnpm exec dsh plugin --profile "$PROFILE" add "${PKGS[@]}"
    ;;

  remove)
    if [[ $# -lt 1 ]]; then
      echo "Usage: $0 remove <package> [more...]" >&2
      exit 1
    fi
    exec pnpm exec dsh plugin --profile "$PROFILE" remove "$@"
    ;;

  new)
    if [[ $# -ne 1 ]]; then
      echo "Usage: $0 new <slug>" >&2
      exit 1
    fi
    raw="$1"
    slug="$(node -e '
      const s = process.argv[1].trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
      if (!s || s === "_template") process.exit(1);
      console.log(s);
    ' "$raw")" || { echo "Invalid plugin slug: $raw" >&2; exit 1; }
    target="$LOCAL_DIR/$slug"
    if [[ -e "$target" ]]; then
      echo "Plugin directory already exists: $target" >&2
      exit 1
    fi
    cp -r "$TEMPLATE_DIR" "$target"
    pkg_name="dsh-local-$slug"
    node --input-type=module - "$target" "$pkg_name" "$slug" <<'EOF'
import fs from 'node:fs'
import path from 'node:path'

const [dir, pkgName, slug] = process.argv.slice(2)
const pkgPath = path.join(dir, 'package.json')
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
pkg.name = pkgName
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')

const patchPath = path.join(dir, 'cordis.patch.yml')
fs.writeFileSync(patchPath, `- insert:\n    - id: ${pkgName}\n      name: ${pkgName}\n`)

const srcPath = path.join(dir, 'src', 'index.js')
const src = fs.readFileSync(srcPath, 'utf8')
  .replaceAll('dsh-local-plugin-template', pkgName)
  .replaceAll('example_echo', `local_${slug.replace(/-/g, '_')}`)
fs.writeFileSync(srcPath, src)
EOF
    echo "Scaffolded new local plugin: $target (package: $pkg_name)"
    echo "Install it with: ./scripts/plugins.sh install ./plugins/local/$slug"
    ;;

  dump)
    exec bash "$ROOT_DIR/scripts/dsh.sh" --profile "$PROFILE" --dump-config
    ;;

  *)
    echo "Usage: $0 {list|install <group|pkg|path>|remove <pkg>|new <slug>|dump}" >&2
    exit 1
    ;;
esac
