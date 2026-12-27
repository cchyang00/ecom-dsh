---
name: subagent-teamwork
description: Split larger multi-part tasks across parallel subagents or specialist bots with clear ownership, independent verification, and clean plain-English wrap-up.
---

# Subagent Teamwork & Parallel Workflows

Use this workflow whenever a request is too big for one single pass (multiple files, multi-angle research, research + build + verify, or coordinating several specialist bots at once).

## Step 1: Read the Teamwork Playbook First (Enforced)

Before spawning parallel workers or calling `bot_team_run` or `bot_update`, read `references/teamwork-playbook.md`.
The runtime pre-tool guard blocks mutating steps until that reference is read in this session.

## Step 2: Split Into Disjoint Work Tracks

Break the goal into 2 to 6 focused tracks:
1. Give each worker a **single clear owner scope** (specific files, URLs, questions, or deliverables). Never assign two workers to edit the same file.
2. State a crisp **definition of done** (what exact output, file, or proof to hand back).
3. Keep small 1 to 2 step tasks solo so you never waste time spawning unnecessary helpers.

## Step 3: Pick the Right Parallel Engine

1. Call `bot_list` first to see which specialist bots already exist.
2. Use **`bot_team_run`** when matching specialist bots can run simultaneously in parallel (for example: Research Scout + Creative Writer + Ops Helper).
3. Use native **`subagent`** calls in one parallel turn when you need ad-hoc research, build, or QA helpers with no dedicated bot yet.

## Step 4: Verify Independently & Respect Safety Gates

1. Never let the worker that wrote a deliverable grade its own work. Run a real check command (`pnpm run verify`, `bot_validate`, or a quick script) or assign an independent QA reviewer track.
2. Pause and ask the user for an explicit **"yes"** before spending money, changing live budgets, sending external messages, deleting files, or publishing live changes.
3. Reconcile any conflicts cleanly before presenting the final result.

## Step 5: Deliver a Clean Team Wrap-Up

Give the user a short, scannable plain-English summary covering:
1. What each teammate completed (1 short bullet per track).
2. What independent verification proved (or any item still unverified).
3. The single clearest next move.
