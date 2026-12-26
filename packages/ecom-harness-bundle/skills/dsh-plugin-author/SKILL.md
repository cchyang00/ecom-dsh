---
name: dsh-plugin-author
description: Create, install, and configure native DeepSeek Harness (dsh) plugins, community plugins, MCP servers, and environment tokens in this ecom-dsh workspace.
---

# DSH Plugin & Config Guide (`ecom-dsh`)

## Directory Map
- `packages/ecom-harness-bundle/` — Core standalone bundle (Alibaba/GLM models, Composio + Playwright MCPs, `ecom_campaign_scaffold`, bundled skills, `ecommerce` preset).
- `plugins/local/` — Your own custom native plugins (copy from `plugins/local/_template/`).
- `plugins/catalog.json` — Verified `0.3.0-rc.5`-compatible community plugins (`market`, `vision`, `memory`, `research`, `teams`).
- `config/mcps.patch.yml` — Extra MCP servers (loaded automatically by `./scripts/dsh.sh` when it contains active entries).
- `.env` — Local gitignored secrets file for model and MCP tokens (template in `.env.example`).

## Create a New Native Plugin
```bash
./scripts/plugins.sh new my-tool
# Edit plugins/local/my-tool/src/index.js and plugins/local/my-tool/cordis.patch.yml
./scripts/plugins.sh install ./plugins/local/my-tool
```
Follow DSH's Cordis conventions:
- Export `name`, `inject` (e.g., `['tools']`), and `apply(ctx)`.
- Register tools with `defineTool` from `@deepseek-ai/dsh-tools`.
- Declare `@deepseek-ai/cordis` and `@deepseek-ai/dsh-tools` under `peerDependencies` matching the installed host version (`~4.2.1` and `0.3.0-rc.5`).
- Register cleanup with `ctx.effect(() => () => ...)` for timers, sockets, or watchers.
- Always declare `"dsh": { "bundle": { "patch": "./cordis.patch.yml" } }` in `package.json`.

## Install Curated Community Plugins
```bash
./scripts/plugins.sh list
./scripts/plugins.sh install market     # dshmarket, dsh-tool-explorer
./scripts/plugins.sh install vision     # dsh-vision-router, @lr611/visionforge, @dickpy/dsh-imagegen, @liustack/modlens
./scripts/plugins.sh install memory     # dsh-mnemon
./scripts/plugins.sh install research   # treg-dsh, @liustack/modsearch
./scripts/plugins.sh install teams      # dsh-context, @nanmicoder/dsh-agent-teams, @michengai/dsh-agency-agents
```

## Add Another MCP Server
Add a `@deepseek-ai/dsh-mcp-manager/server` row under `- insert:` in `config/mcps.patch.yml`:
- Use `${credential:MY_TOKEN}` in `headers` or `env` and put `MY_TOKEN=...` in `.env`.
- Do NOT set `enabled` or `expandTemplates` on server rows (use `disabled: true` to turn a row off).
- Prefer `toolLoading: on-demand` for servers with large tool catalogs.

## Verify Changes
```bash
./scripts/env.sh check
./scripts/plugins.sh dump | head -n 40
./scripts/verify.sh
```
