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
| **Antigravity Connector** (`ecom-dsh-antigravity`) | `0.3.2` | Official signed-in `agy` CLI + persistent native ACP (`agy acp --stdio`) sessions + `antigravity-acp` subagent provider. Defaults to `auto` mode (zero permission prompts). |
| **Codex Connector** (`ecom-dsh-codex`) | `0.1.2` | Official signed-in OpenAI Codex CLI (`codex_status`, `codex_run`, `codex_review`, thread resume) + native `codex` subagent provider. Defaults to full-access mode (zero prompts). |
| **Designer Themes** (`ecom-dsh-themes`) | `0.1.0` | 8 high-contrast Light and Dark themes (Warm Paper, Cool Slate, Nord Frost, Midnight Obsidian, Tokyo Night, Catppuccin Mocha, Espresso Dark, Forest Sage) plus 6 accent swatches using native `--dsw-alias-*` tokens. |
| **Smart Auto-Compaction** (`ecom-dsh-compaction`) | `0.1.1` | 2-stage context engine: zero-LLM proactive tool-result pruning and stale duplicate read folding, plus early smart compaction (default **Sharp: 35% / 350k cap**) with tunable presets in Settings. |

## In-App Plugin Library (Installed by Default via `setup.mjs`)

- **DSH Plugin Library** (`dsh-plugin@2.6.0`): Official `dsh-plugin.org` marketplace inside DSH to browse, search, and install 6,000+ verified npm plugins out of 23,000+ indexed without leaving the app.
- **Plugin Upgrader & Rollback** (`dsh-plugin-upgrader@1.13.1`): 1-click plugin upgrades, version history, rollback, live pnpm progress, and confirmed multi-select uninstall.

## Curated Community Picks (24 Verified on DSH 0.4.0-rc.2)

Every community plugin below is live-verified on stock `@deepseek-ai/dsh@0.4.0-rc.2` and listed inside [index.json](index.json):

- **Thinking, Vision & Search:**
  - `dsh-thinking-levels@4.17.27`: Per-turn reasoning effort control with auto-adjustment across tool rounds.
  - `dsh-vision-router@3.8.2`: Free vision chain and pixel-level image tools for text-only models.
  - `dsh-free-search@1.7.6`: Keyless multi-engine web search across 39 engines (21 require no API key).
- **Memory, Self-Evolution & Safety:**
  - `dsh-mnemon@1.0.10`: Composable layered memory (runtime, project docs, switchable spaces).
  - `dsh-memory-evolve@0.1.0`: Layered global, user, project, branch, and daily memory with skill self-evolution.
  - `dsh-deja@0.26.3`: Zero-cloud local session recall across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.
  - `@goodandready/dsh-time-machine@0.1.39`: Smart checkpoints, safety guards, and instant rollback.
- **Context, UI & Skills:**
  - `dsh-context@0.101.3`: Live context usage dashboard, token trends, and `/context` command.
  - `dsh-plugin-context-mode@1.0.2`: SQLite FTS5 indexing and context window protection.
  - `dsh-better-sidebar@0.37.0`: Editable file, terminal, Git, and subagent right sidebar workbench.
  - `dsh-genui@0.3.7`: Interactive charts, forms, calculators, and dashboards inline in replies.
  - `dsh-tidy-display@0.9.104`: Clean reading view and message rail for effortless scanning.
  - `dsh-claude-style@0.25.0`: Claude Code Desktop visual theme overhaul.
  - `dsh-plugin-message-history@1.0.6`: Arrow-key persistent prompt history navigation.
  - `@michengai/dsh-skills-manager@1.5.30`: Unified local Agent Skills manager inside DSH.
- **Remote, Alerts, Automation & Speed:**
  - `dsh-pocket@2.16.3`: Scan a QR code on your phone to control your PC DSH remotely.
  - `@xmanrui/dsh-im@5.16.2`: Connect Telegram, WhatsApp, Slack, Discord, WeChat, Lark, and more.
  - `@goodandready/dsh-plugin-notify@0.4.19`: Audio chimes, toasts, desktop push, and webhooks on completion.
  - `@michengai/dsh-automation@1.2.6`: Scheduled recurring tasks in isolated DSH sessions.
  - `@aiwayds/dsh-subagent-registry@0.31.0`: Register `~/.dsh/agents/*.md` custom specialist subagents.
  - `@nanmicoder/dsh-agent-teams@0.1.34`: Multi-agent captain, members, task dependencies, and live tree monitor.
  - `dsh-ops@0.5.13`: Fast native file and PTC runtime tools for Windows, macOS, and Linux.

## Full Capabilities (No Permission Prompts)

`scripts/dsh.mjs` sets `DSH_PERMISSION_MODE=danger-full-access` automatically so stock DSH starts in **Full Access** (`approval: never`). To run the global `dsh` command with full access from any terminal:

```powershell
$env:DSH_PERMISSION_MODE = "danger-full-access"
dsh web
```

Both `ecom-dsh-antigravity` (`mode: "auto"`) and `ecom-dsh-codex` (`sandbox: "danger-full-access"`) now default to full capabilities as well. Pass `mode: "plan"` or `sandbox: "read-only"` anytime you want read-only runs.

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
