---
name: antigravity
description: Delegate planning, coding, analysis, or persistent ACP multi-turn sessions to Google Antigravity through the official signed-in agy CLI with zero OAuth proxies or ban risk.
---

# Official Google Antigravity Bridge (`agy` CLI + ACP)

Use the built-in Antigravity tools to work with your signed-in Google Antigravity account directly inside DeepSeek Harness. Everything runs through Google's official `agy` binary (`shell: false`). Never extract, copy, or proxy OAuth tokens.

## Tools

- `antigravity_status`: Check whether `agy` is installed, ACP readiness, sign-in status, model count, and live 5-hour/weekly quota usage.
- `antigravity_models`: List all available models and short aliases.
- `antigravity_run`: Send a one-shot prompt to Antigravity in JSON print mode (`agy -p`).
- `antigravity_acp_run`: Keep a warm persistent Agent Client Protocol (`agy acp --stdio`) session per chat for fast multi-turn collaboration. Pass `action: "close"` when finished or `resetSession: true` to start fresh.

## Native Subagent Provider

This plugin registers the `antigravity-acp` subagent provider on `ctx.subagents` so DSH can delegate read-only jobs over ACP natively.

## Model Aliases

- `neon` -> `gemini-4-neon-high` (default flagship reasoning model)
- `neon-xhigh` -> `gemini-4-neon-xhigh`
- `carbon` -> `gemini-4-carbon-high`
- `helium` -> `gemini-helium-high`
- `hydrogen` -> `gemini-4-hydrogen-medium` (fast and lightweight)
- `orchestrator` -> `gemini-pro-orchestrator-neon`
- `opus` -> `claude-opus-5-5-high`
- `sonnet` -> `claude-sonnet-5-5-high`

## Safe Usage Rules

1. **Default to `mode: "plan"`** for read-only questions, strategy, reviews, and second opinions.
2. **Use `mode: "accept-edits"` or `mode: "auto"`** only when the user explicitly asks Antigravity to edit files in the workspace.
3. **Prefer `antigravity_acp_run`** for iterative back-and-forth sessions in the same chat; use `antigravity_run` for clean one-shot tasks.
4. **New computers:** Install the official `agy` CLI and run `agy login` once in a terminal.
