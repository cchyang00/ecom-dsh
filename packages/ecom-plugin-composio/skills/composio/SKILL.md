---
name: composio
description: Master playbook for Composio MCP across 500+ connected apps, tool discovery, schema checks, OAuth links, saved org skills, and remote workbench execution.
---

# Composio Master Playbook

Composio is the primary integration hub for external apps (email, calendar, docs, spreadsheets, project trackers, git hosts, chat apps, ads, and custom org workflows). It loads tools on demand through `mcp__composio__load_tools` to keep context fast and small.

## Core Flow

1. **Check status first if unsure:** Call `composio_status` to confirm `COMPOSIO_API_KEY` is configured and the MCP server is connected. If disconnected after adding a key, call `composio_reconnect`.
2. **Search saved org skills first:** For any multi-step or recurring workflow, load and call `COMPOSIO_SEARCH_SKILLS` before inventing steps. If a saved skill matches, call `COMPOSIO_USE_SKILL` with its exact `slug` and follow it.
3. **Discover app tools:** Call `COMPOSIO_SEARCH_TOOLS` with `session: { generate_id: true }` (regenerate the session when switching to a completely new task). Reuse the returned `session_id` on every follow-up Composio meta-tool call.
4. **Never guess schemas or slugs:** Only call tool slugs returned by `COMPOSIO_SEARCH_TOOLS`. Whenever a result returns a `schemaRef`, fetch the full schema with `COMPOSIO_GET_TOOL_SCHEMAS` before executing.
5. **Execute cleanly:** Call `COMPOSIO_MULTI_EXECUTE_TOOL` with exact arguments matching the schema. Keep read-only lookups parallel and mutations careful.
6. **Verify active connection:** Never run an app tool unless the toolkit connection is `ACTIVE` (or `instant_account` lists that exact slug in `allowed_tool_slugs`). See the `composio-connections` skill for OAuth links.

## Safety and Clarity Rules

- **Read before mutate:** Inspect existing state first. Always ask the user for explicit confirmation before sending emails/messages, deleting records, modifying live campaigns/budgets, issuing refunds, or running bulk paid (`instant_account`) tasks.
- **No secret leakage:** Never print, echo, save, or pass API keys, bearer tokens, or credentials in tool arguments or replies.
- **Clickable links:** Render returned URLs (docs, threads, PRs, issues, OAuth links) as clickable Markdown links instead of raw IDs.
- **Large outputs:** When a response is too big or requires pagination/loops, switch to the `composio-workbench` skill instead of trying to stuff everything into chat.
