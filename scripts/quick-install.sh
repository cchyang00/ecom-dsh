#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/cchyang00/ecom-dsh.git"
INSTALL_DIR="${ECOM_DSH_DIR:-$HOME/ecom-dsh}"
OS_NAME="$(uname -s)"

echo "=============================================================="
echo "  Ecom Harness - Quick Installer (macOS / Linux)"
echo "=============================================================="
echo

if ! command -v git >/dev/null 2>&1; then
  if [ "$OS_NAME" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
    echo "Installing Git via Homebrew..."
    brew install git
  fi
fi
if ! command -v git >/dev/null 2>&1; then
  echo "[!] Git is required."
  if [ "$OS_NAME" = "Darwin" ]; then
    echo "    Run: xcode-select --install"
  else
    echo "    Install git with your package manager (e.g. sudo apt install git)."
  fi
  echo "    Then run this command again."
  exit 1
fi
echo "  Git:  $(git --version)"

if ! command -v node >/dev/null 2>&1; then
  if [ "$OS_NAME" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
    echo "Installing Node.js via Homebrew..."
    brew install node
  fi
fi
if ! command -v node >/dev/null 2>&1; then
  echo "[!] Node.js is required. Install Node.js LTS from: https://nodejs.org"
  echo "    Then run this command again."
  exit 1
fi
echo "  Node: $(node -v)"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Installing pnpm..."
  corepack enable >/dev/null 2>&1 || npm install -g pnpm
fi
echo "  pnpm: $(pnpm -v)"

echo
if [ -d "$INSTALL_DIR/.git" ]; then
  echo "Updating existing install at $INSTALL_DIR..."
  cd "$INSTALL_DIR"
  node ./scripts/update.mjs
else
  if [ -d "$INSTALL_DIR" ] && [ -n "$(ls -A "$INSTALL_DIR" 2>/dev/null || true)" ]; then
    echo "[!] Folder already exists and is not empty: $INSTALL_DIR"
    echo "    Set ECOM_DSH_DIR to a different path or remove that folder and retry."
    exit 1
  fi
  echo "Cloning Ecom Harness into $INSTALL_DIR..."
  git clone "$REPO_URL" "$INSTALL_DIR"
  cd "$INSTALL_DIR"
  echo
  echo "Running setup..."
  node ./scripts/setup.mjs
fi

if [ "$OS_NAME" = "Darwin" ] && [ -d "$HOME/Desktop" ]; then
  LAUNCHER="$HOME/Desktop/Ecom Harness.command"
  cat > "$LAUNCHER" <<EOF
#!/usr/bin/env bash
cd "$INSTALL_DIR"
exec node ./scripts/app.mjs
EOF
  chmod +x "$LAUNCHER"
  echo "Created Desktop launcher: $LAUNCHER"
fi

echo
echo "=============================================================="
echo "  Ecom Harness is installed!"
echo "  Folder: $INSTALL_DIR"
echo "=============================================================="

if [ "${ECOM_DSH_NO_LAUNCH:-0}" != "1" ]; then
  echo
  echo "Launching Ecom Harness..."
  node ./scripts/app.mjs
fi
