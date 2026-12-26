---
name: composio-connections
description: Manage Composio OAuth app authentication, multi-account aliases, instant_account wallet execution, custom MCP links, and COMPOSIO_PROXY_EXECUTE raw API calls.
---

# Composio Connections and Auth

Use this skill whenever an app needs to be connected, multiple accounts exist, or a toolkit has no dedicated action for an endpoint.

## 1. Connect a New App (OAuth Flow)

1. Get the exact `toolkit` slug from `COMPOSIO_SEARCH_TOOLS`.
2. Call `COMPOSIO_MANAGE_CONNECTIONS` with:
   ```json
   {
     "session_id": "<session_id>",
     "toolkits": [{ "name": "<toolkit_slug>", "action": "add", "alias": "work" }]
   }
   ```
   `alias` is optional and helps separate accounts (for example `work` vs `personal`).
3. **Share the link in your final reply:** Format the returned `redirect_url` as a clickable Markdown link, such as `[Connect App in Composio](https://...)`. Ask the user to complete sign-in and reply when done.
4. **Confirm active status:** After the user confirms, call `COMPOSIO_WAIT_FOR_CONNECTIONS` (or `COMPOSIO_MANAGE_CONNECTIONS` with `action: "list"`). Only execute toolkit actions once status is `ACTIVE`.

## 2. Multiple Accounts

Use `COMPOSIO_MANAGE_CONNECTIONS` with:
- `action: "list"` (read-only): lists `account_id`, `alias`, and `status`.
- `action: "rename"`: updates an account alias.
- `action: "remove"`: deletes a connected account (always ask the user first).

When executing a tool with multiple connected accounts, pass `"account": "<alias_or_account_id>"` in `COMPOSIO_MULTI_EXECUTE_TOOL`.

## 3. `instant_account` Wallet Tools

- Some public-data or utility tools include `instant_account` with `allowed_tool_slugs` that run immediately without OAuth.
- If the user has their own connected account for that service, prefer their account.
- Confirm with the user before expensive or bulk paid runs, and briefly report cost afterward.

## 4. Custom MCP Apps

- If a team wants a shared org connection: `https://dashboard.composio.dev/~/org/connect/apps/<toolkit-slug>?source=mcp`.
- If an app is missing from the catalog: `https://dashboard.composio.dev/~/org/connect/apps?add-custom-mcp=true`.

## 5. Raw API Calls (`COMPOSIO_PROXY_EXECUTE`)

Use `COMPOSIO_PROXY_EXECUTE` only after `COMPOSIO_SEARCH_TOOLS` confirms no built-in action covers the endpoint.
- Composio attaches auth automatically. Never put tokens, API keys, or Bearer headers in `parameters` or `body`.
- Pass `toolkit_slug`, `method` (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`), relative `endpoint`, and optional `parameters` / `body`.
- Non-2xx statuses reflect the target API's own response.
