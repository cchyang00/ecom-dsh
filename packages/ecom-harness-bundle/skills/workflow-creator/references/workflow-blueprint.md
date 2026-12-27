# Workflow Blueprint Reference

Workflows are stored under `workflows/<slug>/workflow.json` and compiled by `workflow_compile` into deterministic step-by-step instructions that bots follow.

## Allowed Node Types

- `trigger`: Starting goal, inputs, constraints, and expected output.
- `bot`: A specialist bot step (`config.botId` points to a real slug from `bot_list`).
- `composio`: External app lookup or action via Composio (`config.tools` lists desired actions or skills).
- `browser`: Live web research or signed-in site step via the Persistent Browser (CDP 9355).
- `computer-use`: Desktop window interaction via Computer Use when no API or browser view exists.
- `validate`: Mechanical verification gate (check real saved files, sources, zero placeholders, or run `bot_validate`).
- `approval`: Hard pause asking the user for a clear yes before spending money, sending external messages, deleting files, or publishing live.
- `output`: Final clean deliverable handed back in plain English.

## Parallel Fan-Out Rules

- Connect the same upstream node (for example `trigger`) to 2 or more independent `bot`, `browser`, or `composio` nodes so they run simultaneously.
- When executing parallel `bot` nodes, call `bot_team_run` with all sibling assignments in one call (instead of waiting one by one).
- Fan all parallel nodes back into a single synthesis `bot` node and a `validate` gate before `output`.
- Never create cycles (every edge must move forward toward `output`).

## Hygiene Rules

- Keep blueprints store-agnostic and free of API keys, passwords, or secrets.
- Never use em dashes or en dashes.
- Never leave unfinished placeholder words (`TODO`, `FIXME`, `TBD`, `PLACEHOLDER`).
- Use short, plain-English titles and subtitles so non-technical users can read compiled summaries effortlessly.
