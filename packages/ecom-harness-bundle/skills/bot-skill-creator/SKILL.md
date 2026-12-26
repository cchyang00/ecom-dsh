---
name: bot-skill-creator
description: Build complete specialist bots via a fast 5-question Grill Me interview, pull selected Composio skills once to bake them locally, and configure workflow, communication style, and permission rules.
---

# Bot & Skill Creator (5-Question Grill Me)

Every bot in this harness is a **dedicated, self-contained bot chat** (`bot-<slug>`) with:
- Baked-in skills (including Composio skills **pulled once** at build time, zero runtime polling)
- Clear **How It Works** workflow and toolkits
- Exact **How It Talks** communication style
- Explicit **Permission Rules** and confirmation gates
- Smart **350k token auto-compaction**

## 1. Run the Fast 5-Question Grill Me

When the user asks to create a bot, keep it fast and friendly (use `ask_user_question` or 5 crisp numbered questions, grouped together when helpful):

1. **Role & Name:** What should we call this bot, and what single job does it own?
2. **Skills (Pull Once from Composio):** Run `COMPOSIO_SEARCH_SKILLS` **once** (when Composio is connected) to show matching saved skills. Let the user pick which Composio skills (or local skills) to bake in.
3. **How It Works & Toolkits:** What are its core steps, and which toolkits does it need (`composio`, `persistent-browser`, `computer-use`, `filesystem`, `shell`)?
4. **How It Talks:** Short and direct, step-by-step coach, creative partner, or detailed analyst? Any formatting rules (for example, no fluff or no em dashes)?
5. **Permission Rules:** Default mode (`read-only`, `workspace-write`, or `full-with-confirm`), plus what it must **always ask before doing** (spending money, sending messages, deleting files, publishing live).

## 2. Pull Selected Composio Skills ONCE and Bake Them In

1. For each Composio skill the user picked, call `COMPOSIO_USE_SKILL` **once** to fetch its full Markdown.
2. Pass each fetched skill directly inside `bot_create`'s `bakedSkills` array:
   ```json
   {
     "name": "short-skill-slug",
     "title": "Human Title",
     "description": "One-line description",
     "content": "<full SKILL.md content>",
     "composioSlug": "<exact-composio-slug>"
   }
   ```
3. `bot_create` writes each skill locally to `bots/<slug>/skills/<skill>/SKILL.md`, saves `composioSources` metadata in `bot.json`, and immediately registers the bot's live dedicated chat preset (`bot-<slug>`).
4. After build, the bot needs **zero** runtime Composio skill fetching. When the user explicitly wants to refresh a skill later, pull it once again via `COMPOSIO_USE_SKILL` and call `bot_update` with `bakedSkills`.

## 3. Writing Sharp, Lean Skills (`SKILL.md`)

- Always start with YAML frontmatter (`name`, `description`).
- Lead with concrete steps, exact tool names, and clear safety gates. Aim for 30 to 90 lines.
- Zero API keys, tokens, passwords, or machine-specific local paths (`C:\Users\...`).
- When improving a skill later with `/learn`, replace weak lines surgically instead of piling on bloat.

## 4. Verify and Hand Off

1. Call `bot_inspect` to confirm every skill resolves (`found: true`), plus workflow, tone, and permissions look clean.
2. Run `pnpm run verify` if you touched core packages or starter bots.
3. Tell the user in 2 short lines that their bot is ready under **Bots -> Chat** (and that **Edit** lets them adjust it anytime).
