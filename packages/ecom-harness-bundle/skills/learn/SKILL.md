---
name: learn
description: Turn a user correction, solved problem, or repeatable preference into a lasting upgrade in a Composio skill, local bot/skill, or AGENTS.md without bloating the harness.
---

# `/learn` (Continuous Self-Improvement)

Use `/learn` whenever the user corrects you, finishes debugging a tricky setup, or wants a workflow or preference remembered for future sessions.

## 1. Extract the Real Lesson

Look at what actually happened in the current session:
- What went wrong, took extra back-and-forth, or worked especially well?
- Distill it to 1 to 3 concrete, actionable rules (skip one-off trivia and temporary details).
- Separate **general rules** (true every time) from **project/domain workflows** (belong in a specific skill).

## 2. Route to the Right Home (Never Bloat Locally)

Pick the single cleanest destination:

1. **Bounded Hot Memory (`memory_write`):**
   - Use `target: "user"` for standing personal preferences, tone, or formatting rules (`USER.md`, max 1,500 chars).
   - Use `target: "memory"` for durable environment facts, gotchas, and conventions (`MEMORY.md`, max 2,600 chars).
   - Use `target: "fact"` for structured scoped key/value facts searchable later with `memory_search`.
2. **Composio Saved Skill** (preferred for app, business, or domain workflows):
   - Call `COMPOSIO_SEARCH_SKILLS` first to see if an existing skill already owns this workflow.
   - If updating: always load the current version with `COMPOSIO_USE_SKILL` first, then surgically edit and save via `COMPOSIO_MANAGE_SKILL` (`update` with exact `sk_...` ID).
   - If creating: confirm the title and content, then save via `COMPOSIO_MANAGE_SKILL` (`create`).
3. **Local Bot or Hard-Enforced Core Skill** (`bots/<slug>/` or `packages/*/skills/*/`):
   - Only for reusable bot roles or harness-wide capabilities useful to every user (include `rules.json`, `references/`, and `validators/` when a rule must be mechanically enforced).
4. **Workspace Instructions** (`AGENTS.md` or `.dsh/AGENTS.md`):
   - For short, standing repo-level rules and safety boundaries.

## 3. Confirm, Edit Surgically, Verify

1. **Quick approval:** State the lesson and target destination in 2 to 3 lines and get a quick yes before writing (skip re-asking if the user already specified the exact target in `/learn ...`).
2. **Replace, do not pile on:** Update or tighten the exact outdated line instead of appending redundant paragraphs. Keep every skill crisp and readable.
3. **Privacy & portability gate:** Verify zero API keys, tokens, passwords, private customer data, or hardcoded user paths (`C:\Users\...`) are saved.
4. **Verify:**
   - Local file changes: re-read the edited file and run `pnpm run verify` if bots/packages changed.
   - Composio skill changes: confirm the save succeeded and note the skill slug/ID.
5. **Short handoff:** Report in 2 lines what was saved, where it lives, and how to revert if needed.
