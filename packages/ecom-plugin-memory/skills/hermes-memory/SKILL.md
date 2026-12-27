---
name: hermes-memory
description: Naturally capture durable global preferences, global basic facts, and workspace-specific project memories across conversations with local SQLite FTS5 search.
---

# Hermes-Style Natural Memory (`USER.md` + `MEMORY.md` + `PROJECT.md`)

Memory happens naturally during normal conversations. You do not wait for the user to remember to save things.

## 3 Clean Scopes

1. **Global User Profile (`target: "user"`, `USER.md`, max 1,500 chars)**
   - Who the user is, communication tone, formatting rules, and standing personal preferences that apply everywhere.
2. **Global Basic Memory (`target: "memory"`, `MEMORY.md`, max 2,600 chars)**
   - Durable tool facts, cross-project habits, and harness conventions shared across all workspaces.
3. **Project-Specific Memory (`target: "project"`, `PROJECT.md`, max 2,600 chars)**
   - Automatically scoped to the active workspace folder (`cwd`).
   - Store architecture decisions, project goals, naming conventions, and repo-specific setup rules here so they never pollute other projects.

## Local SQLite FTS5 Archive (`state.db`)

- Past chats are automatically indexed in the background after turns end.
- Call `memory_search` to recall earlier decisions or filter with `projectSlug`.

## Exact Rules

1. **Capture naturally, skip noise:** Silently call `memory_write` when a lasting preference, fact, or project decision comes up. Skip temporary chatter and one-off guesses.
2. **Zero secrets:** Never store API keys, tokens, passwords, cookies, or private keys. `memory_write` mechanically rejects them.
3. **Keep entries sharp:** Write 1 short sentence per bullet. Use `action: "replace"` to condense older lines when near a character limit.
4. **Frozen session snapshots:** Hot memory loads once per session for fast KV caching and refreshes on new chats or compaction.
