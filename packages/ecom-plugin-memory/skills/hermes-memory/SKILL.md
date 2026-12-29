---
name: hermes-memory
description: Automatically capture durable global preferences, global basic facts, workspace project memories, and deep compaction-proof bot memories with local SQLite FTS5 search.
---

# Hermes-Style Automatic Deep Memory (`USER.md` + `MEMORY.md` + `PROJECT.md` + `BOT.md`)

Memory happens automatically during normal conversations. You do not wait for the user to remember to save things. After every compaction, preference cue, correction, or tool failure, the runtime automatically captures a compaction checkpoint and nudges durable lessons to be saved.

## 4 Clean Scopes

1. **Global User Profile (`target: "user"`, `USER.md`, max 1,500 chars)**
   - Who the user is, communication tone, formatting rules, and standing personal preferences that apply everywhere.
2. **Global Basic Memory (`target: "memory"`, `MEMORY.md`, max 2,600 chars)**
   - Durable tool facts, cross-project habits, and harness conventions shared across all workspaces.
3. **Project-Specific Memory (`target: "project"`, `PROJECT.md`, max 2,600 chars)**
   - Automatically scoped to the active workspace folder (`cwd`).
   - Store architecture decisions, project goals, naming conventions, and repo-specific setup rules here so they never pollute other projects.
4. **Deep Bot Memory (`target: "bot"`, `BOT.md`, max 3,200 chars + `bot:<id>` ledger)**
   - Automatically scoped to the active specialist bot for forever-chat continuity across unlimited compactions.
   - Store proven steps, recurring mistakes to avoid, and active goals here.
   - Record structured bi-temporal rules with `memory_write(target: "fact", scope: "bot:<id>", kind: "lesson|playbook|mistake|decision|state")`.
   - Every time a chat compacts at 350k tokens, a searchable compaction checkpoint is saved automatically so nothing gets forgotten.

## Local SQLite FTS5 Archive (`state.db`)

- Past chats are automatically indexed in the background after turns end.
- Compaction summaries are automatically stored in `bot_checkpoints` (deduplicated and secret-redacted).
- Call `memory_search` with `scope: "all" | "sessions" | "facts" | "checkpoints" | "bot"` and optional `projectSlug` or `botId` to recall earlier chapters anytime.

## Exact Rules

1. **Capture automatically, skip noise:** Silently call `memory_write` when a lasting preference, fact, project decision, or bot lesson comes up. Skip temporary chatter and one-off guesses.
2. **Zero secrets:** Never store API keys, tokens, passwords, cookies, or private keys. `memory_write` mechanically rejects them and checkpoints redact them.
3. **Keep entries sharp:** Write 1 short sentence per bullet. Use `action: "replace"` to condense older lines when near a character limit.
4. **Frozen session snapshots:** Hot memory loads once per session for fast KV caching and automatically refreshes on new chats or compaction.
