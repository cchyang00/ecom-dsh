---
name: bot-skill-creator
description: Design, build, and continuously improve specialist bots (bots/<slug>/) and reusable skills (local harness skills or custom Composio skills) while keeping the harness lean.
---

# Bot & Skill Creator

Use this skill whenever you create, refine, or audit a specialist **Bot** or a reusable **Skill**.

## 1. Decide Where It Belongs First (Keep the Harness Lean)

Before creating anything, place it in the single right home:

- **Custom domain, app, or personal workflow skill -> Composio (`COMPOSIO_MANAGE_SKILL`)**
  Examples: ad engines, storefront builders, CRM/support playbooks, content pipelines, client-specific workflows. Any user signed into the same Composio org gets them automatically with zero local repo bloat.
- **Specialist Bot -> Local `bots/<slug>/`**
  An upgraded subagent with a clear role, attached skills, and declared toolkits (`composio`, `persistent-browser`, `computer-use`, `filesystem`, `shell`) visible in the **Bots** tab and runnable via `bot_run`.
- **Universal skill useful to 100% of users -> Local `packages/ecom-harness-bundle/skills/`**
  Only core craft everyone benefits from (like `bot-skill-creator`, `learn`, `dsh-plugin-author`).

## 2. Design a Great Skill (`SKILL.md`)

Every skill (local or Composio) should be short, sharp, and immediately executable:

1. **Clear YAML frontmatter:**
   ```yaml
   ---
   name: short-kebab-slug
   description: One clear sentence stating what this skill does and when to load it.
   ---
   ```
2. **Concrete workflow, zero filler:** Lead with the decision rules and exact step-by-step flow. Avoid long background essays or generic pep talks.
3. **Explicit tool names & boundaries:** Name exact tools (`COMPOSIO_SEARCH_TOOLS`, `browser_ensure`, `cua_run_code`, `bot_run`), safety gates (ask before spend, sends, deletes), and verification steps.
4. **Portable & secret-free:** Zero API keys, tokens, passwords, brand/store hardcoding, or machine-specific local paths (`C:\Users\...`, `/Users/...`).
5. **Tight length:** Aim for 30 to 90 lines. When improving a skill later, replace outdated or weak lines surgically instead of appending extra sections.

## 3. Design a Clean Bot (`bots/<slug>/`)

```text
bots/<slug>/
  bot.json                      # Identity, preset, skills, toolkits, instructions
  INSTRUCTIONS.md               # Optional long-form instructions
  skills/<skill-slug>/SKILL.md  # Optional bot-owned skill (highest priority)
```

Checklist before saving a bot via `bot_create`:
1. **Single focused job:** Crisp `name`, 1-line `tagline`, and clear `description`.
2. **Default preset:** Use `"agentPreset": "standard"`.
3. **Right toolkits declared** so the **Bots** card shows clearly what the bot can reach:
   - `composio` (`mcp`, `mcpServer: "composio"`) for connected apps and custom Composio skills.
   - `persistent-browser` (`cli`, `browser_ensure` + `agent-browser --cdp 9355`) for web-only workflows.
   - `computer-use` (`tool`, `cua_run_code` + `computer_use_status`) for desktop apps.
   - `filesystem` / `shell` / `ecom-bots` when local file or build work is needed.
4. **Point to Composio skills when domain-specific:** In the bot's `instructions`, tell the bot to search/load its custom Composio skills via `COMPOSIO_SEARCH_SKILLS` / `COMPOSIO_USE_SKILL` rather than duplicating domain playbooks locally.

## 4. Verify and Improve Over Time

After creating or editing any local bot or skill:
1. Run `bot_inspect` on the bot to confirm every declared skill resolves (`found: true`).
2. Run `pnpm run verify` to confirm config, tools, and RPC checks pass.
3. For a Composio skill, confirm it appears cleanly via `COMPOSIO_SEARCH_SKILLS`.
4. Whenever real usage uncovers a gap or user correction, run `/learn` to tighten the exact rule and re-test.
