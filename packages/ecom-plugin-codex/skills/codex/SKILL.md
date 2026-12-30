---
name: codex
description: Delegate coding tasks, deep second-opinion analysis, and git diff reviews to your official signed-in OpenAI Codex CLI with zero token scraping.
---

# Official OpenAI Codex Connector (`codex` CLI)

Use the built-in Codex tools to delegate tasks directly through your signed-in official `codex` CLI (`shell: false`, zero OAuth proxies or credential scraping).

## Tools

- `codex_status`: Check whether `codex` is installed, its CLI version, and whether you are signed in (ChatGPT or API key).
- `codex_run`: Run a prompt via `codex exec --json`. Supports `continueSession: true` to resume the previous Codex thread from this chat.
- `codex_review`: Run a focused repository review via `codex exec review --json` against uncommitted changes, a base branch, or a specific commit SHA.

## Native Subagent Provider

This plugin also registers the `codex` subagent provider on `ctx.subagents` so DSH can delegate read-only jobs to Codex natively.

## Safe Usage Rules

1. **Default is `sandbox: "danger-full-access"`** (`--dangerously-bypass-approvals-and-sandbox`) for full capabilities with zero permission prompts.
2. **Pass `sandbox: "workspace-write"`** for auto-reviewed workspace edits (`--approve-for-me`).
3. **Pass `sandbox: "read-only"`** when you want analysis, reviews, or second opinions with zero edits.
4. **New computers:** Install the official Codex CLI (`npm i -g @openai/codex`) and run `codex login` once in a terminal.
