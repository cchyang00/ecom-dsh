# Subagent Teamwork Playbook

Concrete patterns for coordinating parallel subagents and specialist bots cleanly without stepping on each other's work.

## Recipe 1: Parallel Research & Synthesis
- **Best for:** Comparing competitors, auditing multiple docs/URLs, or gathering sourced proof fast.
- **How to split:** Spawn 2 to 4 read-only workers in one turn, one per topic or source group.
- **Finish:** Merge verified findings in plain English, separate facts from assumptions, and cite every source link.

## Recipe 2: Build + Independent Verifier Pipeline
- **Best for:** Multi-file feature work, new bots/skills, or refactors.
- **How to split:** Assign disjoint file sets to 1 to 3 builders. Once builders finish, run a separate verifier track (or real CLI test suite) to inspect diffs, syntax, and live behavior.
- **Rule:** If a verifier finds a defect, fix the exact root cause and re-verify before reporting done.

## Recipe 3: Multi-Bot Ops Run (`bot_team_run`)
- **Best for:** Recurring ecom, content, or operations sprints spanning multiple tools (Composio apps, Persistent Web Browser, Computer Use, Workspace Files).
- **How to run:** Call `bot_list`, verify each teammate bot's permission level (`read-only` vs `workspace-write`), and launch up to 8 assignments in one `bot_team_run` call.
- **Safety:** Always pause for explicit user approval before spending money, sending messages, deleting files, or publishing live.

## Disjoint Ownership & Recovery Rules
1. **Zero overlapping writes:** Every editable file belongs to exactly one worker at a time.
2. **Fail loudly, never guess:** If a worker hits a missing login, blocked site, or broken test twice, stop that track, report the exact blocker, and ask before improvising.
3. **Keep final output short:** Summarize team results in crisp bullets (what shipped, what passed verification, what needs the user's call).
