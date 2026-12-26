---
name: dsh-plugin-author
description: Create, install, and verify lean native DeepSeek Harness (dsh) infrastructure plugins under packages/ or plugins/local/.
---

# Native DSH Plugin Guide

Keep the local harness lean: **Composio handles external app integrations and custom domain skills via 1-click OAuth.** Build native DSH plugins only for core harness infrastructure (UI panels, Settings sections, slash commands, local browser/OS bridges, or Bot tooling).

## Directory Map

- `packages/ecom-harness-bundle/` : Core models, `/learn` command, and universal skills (`bot-skill-creator`, `learn`, `dsh-plugin-author`).
- `packages/ecom-bots/` : Bot Hub UI, `bot_*` tools, and `/ecom-bots` Host RPC.
- `packages/ecom-plugin-composio/` : Official 1-click OAuth Composio plugin (Settings + Plugins).
- `packages/ecom-plugin-browser/` : Official Persistent Agent Browser plugin on CDP port 9355 (Settings + Plugins).
- `packages/ecom-plugin-computer-use/` : Official Skydive-style Computer Use plugin on native DSH CUA (Settings + Plugins).
- `plugins/local/` : Extra local scratch plugins (template in `plugins/local/_template/`).

## Authoring Rules (DSH `0.3.0-rc.5`)

- Export `name` and `apply(ctx)` from `src/index.js`.
- Use independent `ctx.inject(...)` blocks so services never block each other:
  - Tools: `ctx.inject(['tools'], ...)` with `defineTool()` from `@deepseek-ai/dsh-tools` (set explicit `additionalProperties: true` or `false` on every object schema).
  - Slash commands: `ctx.inject(['commands'], ...)` with `commands.register({ name, description, input, handler })`.
  - System prompt: `ctx.inject(['systemPrompt'], ...)` with `systemPrompt.section({ name, order, text })`.
  - Authenticated Host RPC: `ctx.inject(['connection', 'webServer'], ...)` with `connection.rpc.handle('/<channel>', (endpoint, payload) => ...)`. Never register a second `/api` interceptor.
- Keep the left sidebar lean: put plugin config UI inside bottom-left **Settings** and **Plugins** by registering `settings.section` + `settings.section.icon` in `src/client.js` (using `window.__ModuleLoader__.load({ id: '<package-name>', ... })` and `--dsw-alias-*` CSS tokens).
- For OAuth MCP servers, configure `oauth: { credentialKey: 'mcp-client/<name>' }` on `@deepseek-ai/dsh-mcp-manager/server` so users connect in 1 click without copying keys.
- Declare `"dsh": { "bundle": { "patch": "./cordis.patch.yml" } }` in `package.json`.

## Link and Verify

```bash
pnpm run setup          # links all packages/* bundles into the web profile
pnpm run verify         # runs config, tool, RPC, and bundle checks
pnpm run update         # pulls GitHub updates and auto-relinks all packages/*
```
