---
name: bot-self-improve
description: Universal recursive self-improvement loop attached to every bot. Learn from doing, turn real corrections and proven wins into sharper skills, workflows, and memory without bloat, and verify every update.
---

# Bot Recursive Self-Improvement

Every bot improves over time by turning real work, user corrections, and verified wins into cleaner instructions, skills, and workflows.

## When to Trigger

Run this short loop after:
- A user corrects your tone, steps, facts, or output format.
- A task exposes a repeatable mistake, edge case, or missing step.
- You discover a noticeably better workflow, shortcut, or verification check.

## Step 1: Read the Loop Reference

Before updating any bot manifest, workflow, or skill file, read `references/recursive-loop.md`.

## Step 2: Capture the Evidence-Backed Lesson

Write down ONLY what actually happened in this session:
- **What went wrong or worked well** (exact example, never a vague guess).
- **Root cause** (missing rule, outdated step, unclear workflow, or weak check).
- **Single cleanest upgrade** (one small surgical improvement, zero speculative bloat).

## Step 3: Route to the Right Home

1. **User preference or durable fact:** save concisely via `memory_write` (`"user"`, `"memory"`, or `"project"`).
2. **Bot-specific workflow, rules, or baked skill:** call `bot_inspect` on the bot first, then surgically replace the outdated line or add the missing step via `bot_update` or a targeted edit inside `bots/<slug>/skills/`.
3. **Reusable external app workflow:** update the matching Composio skill instead of duplicating steps locally.

## Step 4: Respect Permissions & Ask First When Needed

- If your bot is **read-only**, propose the exact short change and ask the user for a quick yes (or hand off to `harness-builder` to apply it).
- Always ask for a quick yes before modifying shared skills or changing another bot's behavior unless the user already asked you to apply the update.

## Step 5: Re-Validate & Report in 2 Short Lines

1. Run `bot_validate(botId)` after any change to a bot manifest, workflow, or skill.
2. Tell the user in 1 to 2 plain-English lines what improved and confirm validation passed.
