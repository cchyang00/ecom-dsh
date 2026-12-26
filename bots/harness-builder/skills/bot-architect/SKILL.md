---
name: bot-architect
description: Design, create, and verify specialist bots with clear skills, toolkits, and store-agnostic SKILL.md playbooks in ecom-dsh.
---

# Bot Architect Playbook

Specialist bots live under `bots/<slug>/` and act as upgraded subagents whose exact skills and toolkits are visible in the **Bots** sidebar page and automatically injected when delegated via `bot_run`.

## Folder Layout

```text
bots/<slug>/
  bot.json                      # Identity, preset, skills list, toolkits, instructions
  INSTRUCTIONS.md               # Optional long-form instructions (used when bot.json omits instructions)
  skills/<skill-slug>/SKILL.md  # Optional bot-owned playbooks (highest resolution priority)
```

## Designing a Clean Bot

1. **Single clear role:** Give the bot a crisp `name`, 1-line `tagline`, and focused `description`.
2. **Scoped skills:** Reuse shared skills (`packages/ecom-harness-bundle/skills/`, `.agents/skills/`, `skills/`) when appropriate, or create bot-owned playbooks under `bots/<slug>/skills/<skill-slug>/SKILL.md` with YAML frontmatter (`name`, `description`).
3. **Explicit toolkits:** Declare every toolkit the bot relies on so the Bot Hub UI displays exactly what it can do:
   - `kind: "tool"` for native harness tools (e.g., `bot_list`, `ecom_campaign_scaffold`, `read`, `write`).
   - `kind: "mcp"` for on-demand MCP servers (set `mcpServer`, e.g. `composio`, `playwright`).
   - `kind: "cli"` for terminal/CLI workflows (e.g., `agent-browser`, `pnpm run verify`).
4. **Store-agnostic rule:** Never hardcode brand names, store slugs, product SKUs, offers, or private credentials inside any bot or `SKILL.md`. Keep store/product specifics strictly inside campaign folders, workspace docs, or runtime prompts.

## General Base vs. Composio Skills

- Keep local repo skills focused on clean, general-use harness craft (creating bots, writing `SKILL.md` playbooks, building native DSH plugins, and configuring MCPs) so anyone in your family can install and use this base out of the box.
- Keep custom, domain-specific, or personal workflow skills uploaded to **Composio**, and connect them on demand via `mcp__composio__load_tools`.

## Tools & Verification

- `bot_list` — list all bots and their resolved skills/toolkits.
- `bot_inspect` — read a bot's instructions, toolkits, and full `SKILL.md` contents.
- `bot_create` — create a new bot under `bots/<slug>/` (plus optional starter bot-owned skill).
- `bot_run` — delegate a task to a bot as an isolated spawned subagent with its full skills and toolkit instructions loaded.

After creating or editing any bot, skill, or plugin:
1. Run `bot_inspect` to confirm every declared skill resolves (`found: true`).
2. Run `pnpm run verify` to confirm config, tools, RPC, and remote launcher checks pass.
