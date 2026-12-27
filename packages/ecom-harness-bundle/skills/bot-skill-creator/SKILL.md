---
name: bot-skill-creator
description: Build hard-enforced specialist bots and skill packages (SKILL.md + rules.json + references/ + validators/) with pull-once Composio baking, optional mind-map workflows, and mandatory revalidation.
---

# Bot Builder: Hard-Enforced Bot & Skill Creator

Great skills are not passive `.md` notes. Every skill package you create combines:
1. `SKILL.md`: crisp step-by-step operating procedure
2. `rules.json`: machine-enforced gates (`requireReadReferences`, `bannedPatterns`, `requireValidatorPassBeforeDone`)
3. `references/`: concrete templates, schemas, and checklists the bot MUST read before editing
4. `validators/*.mjs`: executable Node checks verifying real files on disk with zero hallucination

## Step 1: Read the Blueprint Reference First (Enforced)

Before editing or calling `bot_create` / `bot_update`, read `references/hard-skill-blueprint.md`.
The runtime pre-tool guard blocks mutating calls until that reference is read in this session.

## Step 2: Run the Fast 5-Question Grill Me

Keep it friendly and crisp (use `ask_user_question` or 5 numbered choices):
1. **Role, Name & Scope:** What is this bot called, what single job does it own, and should it be **Global** (private in `~/.dsh/ecom-bots/` for all your projects) or **Project-Only** (lives strictly inside the current project folder)?
2. **Skills (Pull Once from Composio):** Run `COMPOSIO_SEARCH_SKILLS` once (if connected) and let the user pick which skills to bake in locally.
3. **Exact Step-by-Step Process & Workflow:** What are its ordered steps, toolkits (`composio`, `persistent-browser`, `computer-use`, `filesystem`, `shell`), and should we wire a mind-map workflow (`workflow_save`)?
4. **How It Talks:** Tone, brevity, formatting rules (for example, plain English, zero fluff, zero em dashes).
5. **Hard Rules & Revalidation Checks:** Permission mode (`read-only`, `workspace-write`, `full-with-confirm`), banned slop/placeholders, confirmation gates, and what `bot_validate` must mechanically check before finishing.

## Step 3: Pull Selected Composio Skills ONCE

1. Call `COMPOSIO_USE_SKILL` once per selected Composio skill.
2. Bake the full content into `bot_create` / `bot_update` under `bakedSkills` with `composioSlug` so there is zero runtime polling.

## Step 4: Create the Bot + Hard-Enforced Skill Package

1. Call `bot_create` (or `bot_update`) including:
   - `scope`: `"global"` (private personal bot outside Git) or `"project"` with `projectPath` (auto-attaches to that project only)
   - `avatar` (pick one from the built-in portrait library; if omitted, `bot_create` auto-picks an unused unique match)
   - `workflow`, `communicationStyle`, `permissions`, `toolkits`, `workflows` (optional)
   - `bakedSkills` or `starterSkill` with `rules` (`rules.json`), `references` (`references/*.md`), and `validators` (`validators/*.mjs`)
2. If you want to attach an existing global bot to a project, call `bot_attach_project`. To save a repeatable multi-bot lineup (with an optional verifier bot), call `bot_team_playbook`.
3. If the job spans multiple tools (e.g. Browser -> Bot -> Validator -> Approval -> Composio), also save a mind-map workflow via `workflow_save` and attach its slug in `workflows`.

## Step 5: Mandatory Revalidation (`bot_validate`)

1. Run `bot_validate` with the bot's `botId`. The runtime `agent/turn-stopping` hook blocks finishing without a passing validation run after edits.
2. Fix any failing check until `bot_validate` reports `PASS` with zero missing files, zero secrets, and zero banned patterns.
3. Report in 2 short lines that the bot is ready under **Bots -> Chat**, with its exact verified check count.
