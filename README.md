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
| **Persistent Agent Browser** (`ecom-dsh-browser`) | `0.4.0` | BlueStacks-style Multi-Instance Browser Manager (default Main on CDP `9355`, new isolated Chrome profiles auto-assigned `9356+`, ports `9344-9350` reserved), dynamic zero-restart `chrome-devtools-<id>` MCP servers, per-chat browser picker pill in every composer, independent cooldowns, and `gemini-web-deep-research` skill. |
| **Visual Workflows** (`ecom-dsh-workflows`) | `0.7.1` | Universal Workflows MCP server (`ecom-workflows`, 12 tools), **Evolve** tab with built-in Skill/Script viewer (JS/MJS/Python) and 1-click Rollback, auto-logged validator catches, uninterrupted autonomous subagent execution, `Promise.all` pipeline engine, and auto-generated `BLUEPRINT.md` docs. |
| **Antigravity Connector** (`ecom-dsh-antigravity`) | `0.3.2` | Official signed-in `agy` CLI + persistent native ACP (`agy acp --stdio`) sessions + `antigravity-acp` subagent provider. Defaults to `auto` mode (zero permission prompts). |
| **Codex Connector** (`ecom-dsh-codex`) | `0.1.2` | Official signed-in OpenAI Codex CLI (`codex_status`, `codex_run`, `codex_review`, thread resume) + native `codex` subagent provider. Defaults to full-access mode (zero prompts). |
| **Designer Themes** (`ecom-dsh-themes`) | `0.1.0` | 8 high-contrast Light and Dark themes (Warm Paper, Cool Slate, Nord Frost, Midnight Obsidian, Tokyo Night, Catppuccin Mocha, Espresso Dark, Forest Sage) plus 6 accent swatches using native `--dsw-alias-*` tokens. |
| **Smart Auto-Compaction** (`ecom-dsh-compaction`) | `0.1.1` | 2-stage context engine: zero-LLM proactive tool-result pruning and stale duplicate read folding, plus early smart compaction (default **Sharp: 35% / 350k cap**) with tunable presets in Settings. |

## In-App Plugin Library & Node 22 Auto Pack (Installed by Default via `setup.mjs`)

- **DSH Plugin Library** (`dsh-plugin@2.6.0`): Official `dsh-plugin.org` marketplace inside DSH to browse, search, and install 6,000+ verified npm plugins out of 23,000+ indexed without leaving the app.
- **Plugin Upgrader & Rollback** (`dsh-plugin-upgrader@1.13.1`): 1-click plugin upgrades, version history, rollback, live pnpm progress, and confirmed multi-select uninstall.
- **Node 22 Auto Pack (13 set-and-forget plugins):**
  - `dsh-mnemon@1.0.11`: Layered memory (runtime, project docs, switchable spaces) and self-evolving skills.
  - `dsh-deja@0.26.3`: Local zero-cloud session recall across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.
  - `@liustack/modlens@3.28.1`: Auto paste-to-vision for text-only models powered by your free Antigravity CLI.
  - `@liustack/modsearch@5.10.19`: Keyless free web search, X (Twitter) search, and page fetch with auto-failover.
  - `dsh-video-lens@0.3.2`: Local video metadata, scene-aware frame sampling, and audio transcript support.
  - `dsh-rewind-plugin@0.30.2`: Claude Code style `/rewind` to roll back messages and edited files in-window.
  - `dsh-client-auto-continue@0.24.3`: Auto-resumes long runs after 429 rate limits, timeouts, 5xx errors, or restarts.
  - `@changfenhuang/dsh-genui@0.23.0`: Inline interactive charts, tables, forms, calculators, and Mermaid diagrams.
  - `dsh-context@0.101.3`: Live context usage dashboard, token trends, and `/context` command.
  - `dsh-cost-meter@1.9.143`: Real-time per-session and daily token spend, budgets, and quotas.
  - `dsh-pocket@2.16.4`: Scan a QR code on your phone to control your PC DSH remotely.
  - `dsh-config-manager@0.20.0`: 1-click backup, restore, export, import, and cross-PC migration.
  - `@nanmicoder/dsh-agent-teams@0.1.34`: Captain-led multi-agent teams with task dependencies and live progress tree (1 click on Approve & Run).

## Curated Community Picks (31 Verified on DSH 0.4.0-rc.2)

Every community plugin below is live-verified on stock `@deepseek-ai/dsh@0.4.0-rc.2` and listed inside [index.json](index.json):

- **Thinking, Vision & Search:**
  - `@liustack/modlens@3.28.1`: Auto paste-to-vision for text-only models via free Antigravity CLI.
  - `@liustack/modsearch@5.10.19`: Keyless free web and X search with auto-failover.
  - `dsh-video-lens@0.3.2`: Local video frame and audio understanding.
  - `dsh-thinking-levels@4.17.27`: Per-turn reasoning effort control with auto-adjustment across tool rounds.
  - `dsh-vision-router@3.8.2`: Free vision chain and pixel-level image tools for text-only models (requires Node 24+).
  - `dsh-free-search@1.7.6`: Keyless multi-engine web search across 39 engines (21 require no API key).
- **Memory, Self-Evolution & Safety:**
  - `dsh-mnemon@1.0.11`: Composable layered memory and self-evolving skills.
  - `dsh-memory-evolve@0.1.0`: Layered global, user, project, branch, and daily memory with skill self-evolution.
  - `dsh-deja@0.26.3`: Zero-cloud local session recall across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.
  - `dsh-rewind-plugin@0.30.2`: In-window `/rewind` conversation and workspace file rollback.
  - `@goodandready/dsh-time-machine@0.1.39`: Smart checkpoints, safety guards, and instant rollback.
- **Context, UI & Skills:**
  - `dsh-context@0.101.3`: Live context usage dashboard, token trends, and `/context` command.
  - `dsh-cost-meter@1.9.143`: Real-time session/daily spend, budgets, and quotas.
  - `dsh-plugin-context-mode@1.0.2`: SQLite FTS5 indexing and context window protection.
  - `dsh-better-sidebar@0.37.0`: Editable file, terminal, Git, and subagent right sidebar workbench (requires Node 24+).
  - `@changfenhuang/dsh-genui@0.23.0`: Interactive charts, forms, calculators, Mermaid diagrams, and dashboards inline in replies.
  - `dsh-tidy-display@0.9.104`: Clean reading view and message rail for effortless scanning.
  - `dsh-claude-style@0.25.0`: Claude Code Desktop visual theme overhaul.
  - `dsh-plugin-message-history@1.0.6`: Arrow-key persistent prompt history navigation.
  - `@michengai/dsh-skills-manager@1.5.30`: Unified local Agent Skills manager inside DSH.
- **Remote, Alerts, Automation & Speed:**
  - `dsh-pocket@2.16.4`: Scan a QR code on your phone to control your PC DSH remotely.
  - `dsh-config-manager@0.20.0`: 1-click backup, restore, and cross-PC config migration.
  - `dsh-client-auto-continue@0.24.3`: Auto-resumes interrupted long runs on 429, timeout, or restart.
  - `@xmanrui/dsh-im@5.16.2`: Connect Telegram, WhatsApp, Slack, Discord, WeChat, Lark, and more.
  - `@goodandready/dsh-plugin-notify@0.4.19`: Audio chimes, toasts, desktop push, and webhooks on completion.
  - `@michengai/dsh-automation@1.2.6`: Scheduled recurring tasks in isolated DSH sessions.
  - `@aiwayds/dsh-subagent-registry@0.31.0`: Register `~/.dsh/agents/*.md` custom specialist subagents.
  - `@nanmicoder/dsh-agent-teams@0.1.34`: Multi-agent captain, members, task dependencies, and live tree monitor.
  - `dsh-ops@0.5.13`: Fast native file and PTC runtime tools for Windows, macOS, and Linux (requires Node 24+).

## Built-In Visual Workflows & Script-Driven Pipeline Engine (`workflows/`)

Workflows are NOT just prompt timelines. `ecom-dsh-workflows@0.7.1` exposes every workflow to **all agents and subagents from any workspace** via an eager zero-dependency stdio MCP server ([mcp-server.mjs](packages/ecom-workflows/src/mcp-server.mjs)) plus a real Node state machine ([engine.js](packages/ecom-workflows/src/engine.js)), autonomous run-session runner ([session.js](packages/ecom-workflows/src/session.js)), and reversible self-improvement engine ([evolve.js](packages/ecom-workflows/src/evolve.js)):
- **One control center (`Canvas | Blueprint Doc | Evolve`):** Inspect every attached `SKILL.md` and `*.mjs` script right inside DSH, view repeat failures flagged automatically from validator catches (`2+` independent cases), log outcomes, and roll back any upgrade in 1 click.
- **Universal MCP visibility (12 tools):** Workflow discovery and execution (`workflows_list`, `workflows_get`, `workflow_run_start`, `workflow_step_complete`, `workflow_run_resume_session`, `workflow_run_inspect`, `workflow_validate_step`), recursive self-improvement (`evolve_log_outcome`, `evolve_digest`, `evolve_snapshot`, `evolve_verify`, `evolve_rollback`), and resources (`workflow://<id>/blueprint`, `workflow://<id>/spec`). Click **MCP** in the Workflows toolbar to copy the JSON snippet for Antigravity, Codex, Claude Code, or Cursor.
- **Uninterrupted subagent runs:** Calling `workflow_run` starts a tracked `runId`, hands the subagent every stage's rules and tools, runs Node validator scripts automatically on each gate, retries only failed upstream steps, and keeps going straight to `completed` (pausing only on `waiting_approval` or real login/CAPTCHA gates).
- **Real parallel fan-out** (`Promise.all` across independent Stage lanes).
- **Real mechanical validator scripts** (Node runs `validate-*.mjs`, blocks downstream steps on non-zero exit, and auto-retries the upstream step with exact failure errors).
- **Code-locked approval pauses** (stops at `waiting_approval` until you approve, pick report-only, or reject).
- **Standalone CLI execution** (or **Run Pipeline** inside DSH):
  ```powershell
  node packages/ecom-workflows/src/run-pipeline.mjs deep-research-learning-doc --dry-run
  node packages/ecom-workflows/src/run-pipeline.mjs trendtrack-swipe-clone-1to1 --dry-run
  node packages/ecom-workflows/src/run-pipeline.mjs meta-ads-evaluate --dry-run
  node packages/ecom-workflows/src/run-pipeline.mjs gemini-web-deep-research --dry-run
  node packages/ecom-workflows/src/run-pipeline.mjs daily-meta-shopify-ops --dry-run
  node packages/ecom-workflows/src/run-pipeline.mjs daily-meta-shopify-ops --var date=2026-12-29
  ```

Every workflow saves both `workflow.json` and an auto-generated, human-readable `BLUEPRINT.md` documenting its plugins, skills, exact tools, models, memory, parallel subagent lanes, validators, and hard rules:

- **Deep Research Learning Doc** (`deep-research-learning-doc`, [BLUEPRINT.md](workflows/deep-research-learning-doc/BLUEPRINT.md)): 2-pass iterative Gemini Deep Research (zero Amazon/Reddit scraping). Craft a detailed Round 1 prompt on `gemini.google.com/app`, analyze the full report and sources to pick the highest-value aspects (`analysis-round-1.md`), run a targeted Round 2 deep-dive, compile a deduplicated source ledger (`build-learning-index.mjs`), and validate a 6-section agent learning doc citing verified `[R1-XX]` and `[R2-XX]` sources (`validate-learning-doc.mjs`).
- **TrendTrack Swipe Clone 1:1** (`trendtrack-swipe-clone-1to1`, [BLUEPRINT.md](workflows/trendtrack-swipe-clone-1to1/BLUEPRINT.md)): Read-only TrendTrack US winner hunt with 5-second transferability gate, local FFmpeg + Faster-Whisper forensic dissection (`dissect-swipe.py` generating labeled `SHOT_MAP_SHEET.jpg`, `blueprint.json`, YAVG luma/RGB hex, and `init-swap` cut budgets), multimodal 6-layer analysis, and cut-for-cut parity validation (`validate-swipe-clone.mjs`).
- **Meta Ads Query & Evaluate** (`meta-ads-evaluate`, [BLUEPRINT.md](workflows/meta-ads-evaluate/BLUEPRINT.md)): Parallel paginated read-only pulls for BOTH Today and Last 3 Days, deterministic 14-metric CPA-First evaluation (`evaluate-meta.mjs`), math/parity/secret validation (`validate-meta-eval.mjs`), bottleneck tags, and crisp YES/NO scale and kill calls with zero live writes.
- **Gemini Web Deep Research** (`gemini-web-deep-research`, [BLUEPRINT.md](workflows/gemini-web-deep-research/BLUEPRINT.md)): Run full Gemini Deep Research on `gemini.google.com/app` through the attached Main Browser (`chrome-devtools-mcp`), confirm the research plan, extract the full verbatim report and cited external URLs, verify mechanically (`validate-research.mjs`), and save durable notes to memory.

- **Daily Meta Ads & Shopify Ops** (`daily-meta-shopify-ops`, [BLUEPRINT.md](workflows/daily-meta-shopify-ops/BLUEPRINT.md)): Pull matching Shopify sales and ALL paginated active Meta Ads metrics in parallel via Composio, diagnose blended MER and winners/bleeders with Gemini 4 Neon, run hard math validation (`validate-ops-report.mjs`), pause for explicit owner approval before any live ad edits, then verify after applying.
- **Pure-Code Animated Video (Lemo-Opuscar)** (`pure-code-video-opuscar`, [BLUEPRINT.md](workflows/pure-code-video-opuscar/BLUEPRINT.md)): Produce animated ads and explainer films entirely in code at $0 video credits using the 99 styles from `lemomo-ai/lemo-opuscar`, Gemini 4 Neon direction, `dsh-video-lens` frame/audio QA, and mechanical MP4 validation (`validate-render.mjs`).
- **Google Flow Image & Video** (`google-flow-media`, [BLUEPRINT.md](workflows/google-flow-media/BLUEPRINT.md)): Human-paced image and 360p draft video generation inside the single attached Main Browser (`chrome-devtools-mcp`) with cooldown checks, temp upload safety, and `dsh-video-lens` QA.
- **Research to Action** (`research-to-action`, [BLUEPRINT.md](workflows/research-to-action/BLUEPRINT.md)): Parallel ModSearch/browser research and Composio context pull, Gemini 4 Neon synthesis, hard validation, and human approval gate.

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
