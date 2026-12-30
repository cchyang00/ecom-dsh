# ecom-dsh

A lean, zero-build **4-plugin pack** for the official stock [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) Desktop app.

No custom harness fork, no PowerShell installer scripts, no repo clone required, and no baked-in folder architecture. Install and update directly inside official DeepSeek Harness.

## Included Plugins (`v0.2.1`)

| Plugin | What It Does |
|---|---|
| **Composio** (`ecom-dsh-composio`) | Official Composio logo + 1-click OAuth for Meta Ads, Shopify, Gmail, Drive, 500+ apps, and saved Composio skills. |
| **Persistent Agent Browser** (`ecom-dsh-browser`) | Single attached **Main Browser** (`Settings -> Browser`). Sign in once and reuse that exact window across every agent, workflow, `agent-browser` call, and Playwright MCP tool. Never spawns a second window; port `9344` is reserved. |
| **Visual Workflows** (`ecom-dsh-workflows`) | Clean n8n-style visual workflow builder on stock DSH's native sidebar (`Workflows`) with Composio, Browser, Computer Use, and Antigravity nodes. |
| **Antigravity Connector** (`ecom-dsh-antigravity`) | Official `agy` CLI bridge (`antigravity_status`, `antigravity_models`, `antigravity_run`) for Gemini 4 Neon, Carbon, and Orchestrator with zero OAuth proxies. |

**Model routing** and **Computer Use** come straight from official stock DeepSeek Harness.

---

## Install on Any PC (No Repo Clone Needed)

1. Install official stock **DeepSeek Harness**:
   - **Option A (Official CLI / Web UI, works on Windows, macOS, and Linux with Node.js):**
     ```bash
     npm install -g @deepseek-ai/dsh@latest
     dsh web
     ```
     *(Or run without installing globally: `npx @deepseek-ai/dsh@latest web`.)*
   - **Option B (Official DeepSeek Harness Desktop app):** Install from [deepseek.com/harness](https://www.deepseek.com/harness) if using the packaged Electron Desktop app.
   - Requirements: **Git** (used by DSH to fetch GitHub plugins), **Chrome or Edge** (for Persistent Agent Browser), and the official **`agy` CLI** with `agy login` (only if you use Antigravity Connector).
2. Open **Plugins** -> switch on **Custom plugin indexes** under **Experimental plugins**.
3. Open **Discover** -> **Add index source** -> paste this URL:

```text
https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json
```

4. Click **Install** on whichever plugins you want.

---

## Pull Updates Anytime (1 Click)

Whenever a new plugin version is pushed to this repository:

1. Inside official **DeepSeek Harness Desktop**, open **Plugins -> Discover** (or **Installed**).
2. Click **Update** on any plugin showing **Update available**.
3. Reload when prompted.

No `git pull` or reinstall scripts needed.

---

## First-Time Setup Inside DSH (1 Minute)

- **Settings -> Models**: Add your OpenRouter, Kimi, GLM, or DeepSeek API keys using stock DSH's built-in provider picker. Keys stay local in `~/.dsh/.credentials.yaml` and are never stored in Git.
- **Settings -> Composio**: Click **Connect with Composio** once to authorize OAuth.
- **Settings -> Browser**: Click **Launch & Attach Main Browser** (or enter an existing CDP port like `9222` and click **Attach Existing Port**) and sign in once.
- **Computer Use**: Built into official DeepSeek Harness Desktop under **Plugins -> Computer use**.

---

## For Maintainers (Publishing a New Version)

```bash
# 1. Edit a plugin and bump "version" in its package.json (for example 0.2.0 -> 0.2.1)
# 2. Commit the plugin changes
git add packages/ workflows/
git commit -m "feat: describe your plugin update"

# 3. Rebuild and validate index.json against that exact commit SHA
pnpm run index:build
git add index.json
git commit -m "chore: publish DSH plugin index.json"

# 4. Run full verification and push
pnpm run verify
git push origin main
```

For local plugin testing on the isolated `web` profile (never touches your `desktop` profile):

```bash
pnpm run setup
pnpm run web
```

Starter workflow templates live under `workflows/google-flow-media/` and `workflows/research-to-action/`.
