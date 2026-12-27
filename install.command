#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "=============================================================="
echo "  Ecom Harness - One-Click macOS Installer"
echo "=============================================================="
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[!] Node.js is not installed yet."
  echo "    Please install Node.js 22+ LTS from: https://nodejs.org"
  echo "    Then double-click install.command again."
  read -r -p "Press Enter to close..."
  exit 1
fi

echo "  Found Node.js $(node -v)"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "  Installing pnpm package manager..."
  corepack enable >/dev/null 2>&1 || npm install -g pnpm
fi

echo
echo "  Setting up workspace and plugins..."
node ./scripts/setup.mjs

echo
echo "=============================================================="
echo "  All done! Starting Ecom Harness..."
echo "=============================================================="
echo
node ./scripts/app.mjs
