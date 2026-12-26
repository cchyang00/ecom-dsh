---
name: composio-skills
description: Discover, load, create, update, or delete custom organization skills uploaded to Composio using COMPOSIO_SEARCH_SKILLS, COMPOSIO_USE_SKILL, and COMPOSIO_MANAGE_SKILL.
---

# Composio Saved Organization Skills

Custom domain and team skills live in Composio so any authorized user or machine can load them on demand without bloating the local repo.

## 1. Search and Load Saved Skills

Before any multi-step or recurring task:

1. Call `COMPOSIO_SEARCH_SKILLS` with a short query and `limit` (1 to 10, default 5).
2. Inspect returned `id`, `slug`, `title`, and `summary`.
3. Load the full skill instructions with `COMPOSIO_USE_SKILL` using the exact `slug`.
4. Follow those instructions using the standard `COMPOSIO_SEARCH_TOOLS` -> `COMPOSIO_GET_TOOL_SCHEMAS` -> `COMPOSIO_MULTI_EXECUTE_TOOL` flow.

## 2. Create, Update, or Delete Skills (`COMPOSIO_MANAGE_SKILL`)

**Strict opt-in rule:** Never create, update, or delete a saved Composio skill unless the user explicitly asks you to.

Pass exactly one top-level key:
- `create`: `{ title, skill_markdown }` where `skill_markdown` begins with YAML frontmatter (`name` and `description`) followed by clear Markdown steps.
- `update`: `{ id, title, skill_markdown }`. Always load the current skill with `COMPOSIO_USE_SKILL` first. Use the exact `id` (`sk_...`) returned by search/use, never a slug.
- `delete`: `{ id }`. Only on explicit user request; ask if the target is ambiguous.

## 3. Pre-Save Checklist

Before saving any skill to Composio:
- YAML frontmatter has both `name` and `description`.
- Zero secrets, API keys, passwords, or tokens.
- Zero machine-specific local paths (such as `C:\Users\...` or `/Users/...`).
- Clear, reusable steps that work for any teammate.
