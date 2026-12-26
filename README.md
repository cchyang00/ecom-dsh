# ecom-dsh — Clean Ecommerce & Native Ads DeepSeek Harness

Plain-first [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`@deepseek-ai/dsh@0.3.0-rc.5`) workspace with:

- **Alibaba Cloud Coding Plan** and **Z.AI GLM Coding Plan** pre-wired as standalone `dsh-llm-pi-ai/provider` routes (stock `standard` preset stays the default).
- **Composio MCP** (`https://connect.composio.dev/mcp`) wired with `toolLoading: on-demand` + official **Connectors** UI (`@deepseek-ai/dsh-client-ui-connectors`).
- **Agent Browser Use**: Vercel `agent-browser` CLI (low-token primary) + `@playwright/mcp` (on-demand MCP fallback).
- **Custom Ecommerce Bundle** (`packages/ecom-harness-bundle/`): `ecom_campaign_scaffold` native Cordis tool, 4 bundled skills, and an optional `ecommerce` agent preset.
- **Easy Env & Plugin Storage**: single gitignored `.env`, `config/mcps.patch.yml`, `plugins/local/` (with `_template`), and curated `plugins/catalog.json`.

## Quick Start (Local Install)

```bash
# 1. Clone and run the turnkey setup script
git clone https://github.com/cchyang00/ecom-dsh.git
cd ecom-dsh
bash ./scripts/setup.sh

# 2. Add your API keys to .env (gitignored, chmod 600)
#    - ALIBABA_CODING_API_KEY
#    - GLM_CODING_API_KEY
#    - COMPOSIO_API_KEY
./scripts/env.sh check

# 3. Start the Web UI (opens http://127.0.0.1:3080 in your browser)
pnpm run web
```

*(Use `pnpm run web:no-open` if you don't want it to open a browser automatically, or `./scripts/dsh.sh web --port 3089` to pick a custom port. You can also save keys inside the Web UI under **Settings → Models**, which writes to `~/.dsh/.credentials.yaml` and takes highest priority.)*

### Pick your mode & model
- Default mode is plain **`standard`**; switch any session to **`Ecommerce & Natives`** to use the ecommerce persona.
- Select **Alibaba Coding Plan** (`qwen3.7-plus`, `qwen3.6-plus`, `qwen3.5-plus`, `kimi-k2.5`, `glm-5`, `MiniMax-M2.5`) or **GLM Coding Plan (Z.AI)** (`glm-5.4`, `glm-5.3`, `glm-5.2`, `glm-5.1`, `glm-5-turbo`, `glm-5`).
- Open **Plugins → Connectors** to inspect or test MCP servers.

## Where Everything Lives

| Path | Purpose |
|---|---|
| `.env` / `.env.example` | API keys for Alibaba/GLM subscriptions, Composio MCP, and optional plugins |
| `config/mcps.patch.yml` | Add extra MCP servers (auto-loaded by `./scripts/dsh.sh` once uncommented) |
| `packages/ecom-harness-bundle/` | Core bundle: model routes, Composio + Playwright MCP, native tool, skills, `ecommerce` preset |
| `plugins/local/` | Your own custom native plugins (`_template/` included) |
| `plugins/catalog.json` | Verified `0.3.0-rc.5`-compatible community plugins grouped by category |
| `campaigns/` | Gitignored campaign folders created by `ecom_campaign_scaffold` |

## Common Commands

```bash
# Env & verification
./scripts/env.sh check
./scripts/verify.sh

# Manage plugins
./scripts/plugins.sh list
./scripts/plugins.sh install market     # dshmarket, dsh-tool-explorer
./scripts/plugins.sh install vision     # dsh-vision-router, @lr611/visionforge, @dickpy/dsh-imagegen, @liustack/modlens
./scripts/plugins.sh install memory     # dsh-mnemon
./scripts/plugins.sh install research   # treg-dsh, @liustack/modsearch
./scripts/plugins.sh install teams      # dsh-context, @nanmicoder/dsh-agent-teams, @michengai/dsh-agency-agents
./scripts/plugins.sh remove <pkg>

# Scaffold & install a new native plugin
./scripts/plugins.sh new my-ecom-tool
./scripts/plugins.sh install ./plugins/local/my-ecom-tool

# Inspect composed DSH config
./scripts/plugins.sh dump
```

## Model Endpoint Notes

- **Alibaba Cloud Coding Plan**: defaults to international `https://coding-intl.dashscope.aliyuncs.com/v1` (expects `sk-sp-...` Coding Plan key). For Mainland China accounts, edit `baseURL` in `packages/ecom-harness-bundle/patches/models.patch.yml` to `https://coding.dashscope.aliyuncs.com/v1`.
- **Z.AI GLM Coding Plan**: defaults to OpenAI-compatible `https://api.z.ai/api/coding/paas/v4`. Alternatives documented in `models.patch.yml`: Anthropic-compatible `https://api.z.ai/api/anthropic` (`api: anthropic-messages`) or BigModel CN `https://open.bigmodel.cn/api/coding/paas/v4`.

## Composio MCP Setup

1. Grab your consumer API key (`ck_...`) from **Composio Dashboard → Connect → Settings → Sessions**.
2. Set `COMPOSIO_API_KEY=ck_...` in `.env` (keep `chmod 600 .env`).
3. Start `pnpm run web` and ask the agent to load Composio tools (`mcp__composio__load_tools`) for Shopify, Klaviyo, Gorgias, Stripe, Meta Ads, Google Ads, TikTok, Taboola/Outbrain, Notion, Google Drive/Docs, Slack, or Canva/Figma.
4. Both `composio` and `playwright` use `toolLoading: on-demand`, so their tool schemas stay out of your prompt until requested.

## Agent Browser Use

- **Primary (low-token):** `agent-browser` CLI (`./node_modules/.bin/agent-browser`, automatically on `PATH` inside `./scripts/dsh.sh` and uses `/usr/bin/google-chrome` when present).
- **Fallback (MCP):** `playwright` (`@playwright/mcp@latest --headless`, on-demand via `mcp__playwright__load_tools`).

> **Note:** `@deepseek-ai/dsh@0.3.0-rc.5` declares `engines.node: "^24.22.3 || >=26.13.1"`. On Node 22.23.5 it runs cleanly for CLI/web boot; upgrade to Node 24 LTS when deploying on your own machine if you want zero engine warnings.
