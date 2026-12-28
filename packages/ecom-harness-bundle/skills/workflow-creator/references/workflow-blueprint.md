# Workflow Blueprint Reference

Workflows are stored under `workflows/<slug>/workflow.json`, edited on the live n8n-style dot-grid canvas under **Workflows**, and compiled by `workflow_compile` into deterministic step-by-step instructions.

## Canvas Actions
- **+ New**: Create a clean starter workflow.
- **Install**: Import a portable workflow JSON (paste JSON, `https://` URL, or **Build in Chat** with **Workflow Builder**).
- **+ Add Node**: Add any node type onto the dot-grid canvas and drag ports to wire edges.
- **Auto-Layout**: Align all nodes left to right with clean parallel columns.
- **Blueprint**: Preview the compiled deterministic stage-by-stage checklist.
- **Export**: Copy or download `<id>.workflow.json` for sharing across computers.
- **Save** & **Run in Chat**: Persist changes and dispatch the compiled blueprint directly into chat.

## Allowed Node Types (10)
- `trigger`: Starting goal, inputs, constraints, and expected output.
- `bot`: A specialist bot step (`config.botId` points to a real slug from `bot_list`).
- `skill`: A local or Composio-pulled skill step (`config.skillRef` holds the skill slug).
- `composio`: External app lookup or action via Composio (`config.composioToolkit` and/or `config.tools`).
- `browser`: Live web research or signed-in site step via Persistent Browser (CDP 9355, `config.targetUrl`).
- `subagent`: Parallel helper lane with a disjoint output file (`config.outputLane`).
- `computer-use`: Desktop window interaction via Computer Use when no API or browser view exists.
- `validate`: Mechanical verification gate (`config.validatorScript` or check description).
- `approval`: Hard pause asking the user for a clear yes before spending money, sending external messages, deleting files, or publishing live.
- `output`: Final clean deliverable handed back in plain English.

## Parallel Fan-Out Rules
- Connect the same upstream node (for example `trigger`) to 2 or more independent `bot`, `skill`, `browser`, `subagent`, or `composio` nodes so they run simultaneously.
- When executing parallel `bot` nodes, call `bot_team_run` with all sibling assignments in one call.
- Fan parallel nodes back into a synthesis `bot` node and a `validate` gate before `output`.
- Never create cycles (every edge must move forward toward `output`).

## Hygiene Rules
- Keep blueprints portable, store-agnostic, and free of API keys, passwords, or secrets.
- Never use em dashes or en dashes.
- Never leave unfinished placeholder words (`TODO`, `FIXME`, `TBD`, `PLACEHOLDER`).
- Keep node titles and subtitles short and readable on the visual canvas.
