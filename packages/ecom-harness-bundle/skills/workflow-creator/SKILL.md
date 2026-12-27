---
name: workflow-creator
description: Design and wire multi-bot workflows via a quick 4-question chat, tying relevant specialist bots (running in parallel via bot_team_run), Composio apps, Persistent Browser, Computer Use, and verification/approval gates together.
---

# Multi-Bot Workflow Creator

Workflows live as simple, reliable blueprints behind the scenes (no visual canvas clutter). Every workflow ties the right bots, parallel steps, tools, browser/screen checks, and human pause points together so any bot can run it reliably.

## Step 1: Read the Workflow Blueprint Reference First (Enforced)

Before calling `workflow_save` or `bot_update`, read `references/workflow-blueprint.md`.
The runtime pre-tool guard blocks mutating calls until that reference is read in this session.

## Step 2: Check Existing Bots & Workflows

1. Call `bot_list` to see every specialist bot already available.
2. Call `workflow_list` to avoid duplicating an existing workflow.
3. Note any missing specialist bot that should be built later with `bot-skill-creator`.

## Step 3: Run the Fast 4-Question Interview

Ask in plain English with crisp numbered or clickable choices (zero jargon, zero walls of text):
1. **Outcome & Trigger:** What kicks off this workflow, and what finished result should it hand back?
2. **Bots & Parallel Team:** Which bots should team up on it, and which jobs can run simultaneously at the same time (`bot_team_run`) vs step by step?
3. **Tools Needed:** Which connections should each step use (Composio apps, Persistent Web Browser, Computer Use screen control, Workspace Files)?
4. **Checks & Pause Points:** What must be verified before finishing, and where must it pause and ask for a quick yes (spending money, sending messages, publishing live)?

## Step 4: Save, Attach & Verify

1. Build an acyclic blueprint following `references/workflow-blueprint.md` and save it via `workflow_save`.
2. Attach its slug in the lead bot's `workflows` list using `bot_update` (ask first before updating an existing bot unless the user already asked).
3. Run `workflow_compile` to confirm zero cycles, valid links, and clean execution order.
4. Run `bot_validate` on the lead bot if you updated it.

## Step 5: Report in 2 Plain-English Lines

Tell the user:
1. Which bots team up (and which run simultaneously in parallel).
2. How to kick off the workflow right from the bot's chat.
