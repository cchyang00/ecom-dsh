---
name: workflow-creator
description: Design, install, and validate n8n-style visual workflows connecting triggers, bots, Composio-pulled skills, connected apps, persistent browser, parallel subagents, computer use, validator gates, and human approval pauses.
---

# Visual Workflow Creator

Workflows live as portable JSON under `workflows/<id>/workflow.json` and render directly on the live n8n-style **Workflows** dot-grid canvas (`Auto-Layout`, `Blueprint`, `Export`, `Install`, `Save`, and `Run in Chat`).

## Step 1: Read the Workflow Blueprint Reference First (Enforced)

Before calling `workflow_save`, `workflow_install`, `workflow_delete`, or `bot_update`, read `references/workflow-blueprint.md`.
The runtime pre-tool guard blocks mutating calls until that reference is read in this session.

## Step 2: Check Existing Bots, Skills & Workflows

1. Call `bot_list` to see every available bot (including `harness-builder` and `workflow-builder`).
2. Call `workflow_list` to avoid duplicating an existing workflow.
3. Note any missing specialist bot that `Bot Builder` (`harness-builder`) should build later.

## Step 3: Run the Fast 4-Question Interview

Ask in plain English with crisp numbered or clickable choices (zero jargon, zero walls of text):
1. **Outcome & Trigger:** What kicks off this workflow, and what finished result should it hand back?
2. **Bots & Parallel Team:** Which bots should team up on it, and which steps can run simultaneously (`bot_team_run` or parallel `subagent` nodes) vs step by step?
3. **Skills & Tools Needed:** Which Composio apps, pulled Composio skills (`skillRef`), Persistent Web Browser URLs, Computer Use steps, or Workspace Files should each node use?
4. **Checks & Pause Points:** What must pass verification before finishing, and where must it pause and ask for a quick yes (spending money, sending messages, publishing live)?

## Step 4: Save or Install, Auto-Layout & Validate

1. Build an acyclic DAG following `references/workflow-blueprint.md` and save it via `workflow_save` with `autoLayout: true` (or import portable JSON / `https://` URL via `workflow_install`).
2. Confirm every `bot` node points to a real bot slug in `config.botId`, and every `skill` node sets `config.skillRef`.
3. Run `workflow_compile` to verify zero cycles, valid links, and clean execution stages.
4. Run `bot_validate` on `workflow-builder` to execute `validators/validate-workflows.mjs` across all saved workflows.

## Step 5: Report in 2 Plain-English Lines

Tell the user:
1. Which bots, skills, and tools connect together (and which steps run in parallel).
2. That it is ready on the **Workflows** canvas to inspect, **Export**, or hit **Run in Chat**.
