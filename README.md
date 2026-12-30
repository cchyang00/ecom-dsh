# Ecom DSH Plugin Pack

Lean, zero-build plugin pack for official **DeepSeek Harness (`@deepseek-ai/dsh@0.4.x`)**.
No custom fork to maintain: install stock DSH once, add one Plugin Market index URL, and click **Install** or **Update** natively.

## 1-Click Install (Any Computer)

1. Install official stock DeepSeek Harness (Node 22+):
   ```powershell
   npm install -g @deepseek-ai/dsh@latest
   dsh web
   ```
2. Open **Plugins -> Custom plugin indexes -> Discover -> Add index source** and paste:
   ```text
   https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json
   ```
3. Install whichever plugins you want with one click.

## Included Plugins (7 Zero-Build Git Plugins)

| Plugin | Version | What It Adds |
| :--- | :--- | :--- |
| **Composio** (`ecom-dsh-composio`) | `0.2.1` | Official Composio MCP with 1-click OAuth for 500+ apps (Shopify, Meta Ads, Gmail, Drive) and saved skills. |
| **Persistent Agent Browser** (`ecom-dsh-browser`) | `0.3.0` | Single Attached Main Browser (default CDP `9355`, port `9344` reserved) powered by Google's official `chrome-devtools-mcp` attached via `--browserUrl` (zero `--autoConnect` popups), plus human-paced actions and Google Flow cooldowns. |
| **Visual Workflows** (`ecom-dsh-workflows`) | `0.2.2` | Native n8n-style workflow canvas with Trigger, Skill, Antigravity, Codex, Composio App, Browser, Validator Gate, and Human Approval nodes. |
| **Antigravity Connector** (`ecom-dsh-antigravity`) | `0.3.1` | Official signed-in `agy` CLI + persistent native ACP (`agy acp --stdio`) sessions + `antigravity-acp` subagent provider. Zero OAuth proxies. |
| **Codex Connector** (`ecom-dsh-codex`) | `0.1.1` | Official signed-in OpenAI Codex CLI (`codex_status`, `codex_run`, `codex_review`, thread resume) + native `codex` subagent provider. |
| **Designer Themes** (`ecom-dsh-themes`) | `0.1.0` | 8 high-contrast Light and Dark themes (Warm Paper, Cool Slate, Nord Frost, Midnight Obsidian, Tokyo Night, Catppuccin Mocha, Espresso Dark, Forest Sage) plus 6 accent swatches using native `--dsw-alias-*` tokens. |
| **Smart Auto-Compaction** (`ecom-dsh-compaction`) | `0.1.1` | 2-stage context engine: zero-LLM proactive tool-result pruning and stale duplicate read folding, plus early smart compaction (default **Sharp: 35% / 350k cap**) with tunable presets in Settings. |

## Curated Community Picks (dsh-plugin.org)

Verified live on stock `@deepseek-ai/dsh@0.4.0-rc.2` and listed directly inside the same `index.json`:

- **DSH Context Inspector** (`dsh-context@0.101.3`): Live context breakdown dashboard and `/context` command.
- **Better Sidebar Workbench** (`dsh-better-sidebar@0.37.0`): Editable file, terminal, Git, and subagent right sidebar with fallback to official tabs.
- **Deja-Vu Session Recall** (`dsh-deja@0.26.3`): Zero-cloud local memory search across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.
- **Agent Teams** (`@nanmicoder/dsh-agent-teams@0.1.34`): Multi-agent captain, members, task dependencies, and live tree monitor.

## Quick Account Setup

- **Antigravity:** Install the official `agy` CLI and run `agy login` once in a terminal. Test the ACP handshake in **Settings -> Antigravity -> Test ACP**.
- **Codex:** Install `@openai/codex` (`npm i -g @openai/codex`) and run `codex login` once in a terminal. Check status in **Settings -> Codex**.
- **Composio:** Click **Connect** in **Settings -> Composio** for 1-click OAuth.
- **Main Browser:** Open **Settings -> Browser**, launch the persistent profile (or attach your own Chrome/Edge CDP port), and sign in once.

## Local Development

```powershell
node scripts/setup.mjs
node scripts/generate-index.mjs
node scripts/verify.mjs
pnpm run web
```
