#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export PATH="$ROOT_DIR/node_modules/.bin:$PATH"

if [[ -z "${BROWSER_EXECUTABLE_PATH:-}" && -x /usr/bin/google-chrome ]]; then
  export BROWSER_EXECUTABLE_PATH=/usr/bin/google-chrome
fi

EXTRA_ARGS=()
MCPS_PATCH="$ROOT_DIR/config/mcps.patch.yml"
if [[ -f "$MCPS_PATCH" ]] && grep -Eq '^[[:space:]]*-[[:space:]]' "$MCPS_PATCH"; then
  # Only insert --patch for commands that accept it (not `plugin`).
  if [[ "${1:-}" != "plugin" ]]; then
    EXTRA_ARGS+=(--patch "$MCPS_PATCH")
  fi
fi

# Forward `--patch ./config/mcps.patch.yml` right after the subcommand/profile when present.
if [[ ${#EXTRA_ARGS[@]} -gt 0 && $# -gt 0 ]]; then
  if [[ "${1}" == "--profile" && $# -ge 2 ]]; then
    exec pnpm exec dsh "$1" "$2" "${EXTRA_ARGS[@]}" "${@:3}"
  else
    exec pnpm exec dsh "$1" "${EXTRA_ARGS[@]}" "${@:2}"
  fi
fi

exec pnpm exec dsh "$@"
