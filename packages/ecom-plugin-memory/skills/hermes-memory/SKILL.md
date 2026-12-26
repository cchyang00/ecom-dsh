---
name: hermes-memory
description: Store durable user preferences and harness facts in bounded USER.md and MEMORY.md files, and search past sessions with local SQLite FTS5.
---

# Hermes-Style Memory (`memory_read`, `memory_write`, `memory_search`, `memory_sync_sessions`)

Your memory has two fast layers designed to stay lean, accurate, and cache-friendly:

1. **Bounded Hot Memory (`USER.md` 1,500 chars, `MEMORY.md` 2,600 chars)**
   - Frozen at session start so prompt KV caching stays fast across turns.
   - `USER.md`: who the user is, communication style, formatting rules, standing preferences.
   - `MEMORY.md`: environment facts, repo conventions, verified lessons, tool gotchas.
   - When near the character cap, **replace or condense** older entries instead of piling on noise.
2. **Local SQLite FTS5 Archive (`state.db`)**
   - `facts`: structured durable facts with `scope` and `key` (supersedes old values cleanly).
   - `session_chunks`: indexed text from past DSH chats so `memory_search` finds earlier decisions in milliseconds without bloating context.

## Exact Rules

1. **Zero secrets:** Never save API keys, tokens, passwords, cookies, or private keys. `memory_write` mechanically rejects them.
2. **Verify before saving:** Record confirmed facts and real preferences, not guesses or one-off chatter.
3. **Search before asking again:** Call `memory_search` if the user references an earlier chat, decision, or setup detail.
4. **Stay compact:** Keep bullets to 1 short sentence. Replace outdated lines rather than appending duplicates.
5. **Respect `/learn`:** When running `/learn`, use `memory_write` for personal preferences (`user`) or durable harness facts (`memory`), and use Bots/Skills/Composio for full multi-step workflows.
