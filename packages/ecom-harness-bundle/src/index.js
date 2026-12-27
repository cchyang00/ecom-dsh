import { randomUUID } from 'node:crypto'

export const name = 'ecom-core'

export function buildLearnPrompt(rawInput = '') {
  const note = String(rawInput ?? '').trim()
  const focusLine = note
    ? `User focus for /learn: ${note}`
    : 'Review our recent conversation to identify the key correction, recurring preference, or proven workflow worth saving.'

  return [
    'Run the `/learn` workflow right now (read the `learn` skill first).',
    focusLine,
    '',
    'Follow these exact steps:',
    '1. Summarize the 1-3 concrete, reusable lessons in plain English (zero fluff, zero secrets).',
    '2. Recommend the single cleanest destination for each lesson:',
    '   - Bounded hot memory (`memory_write` to `user` for personal preferences, `memory` for durable harness facts, or `fact` for scoped key/value knowledge).',
    '   - Composio saved skill (`COMPOSIO_SEARCH_SKILLS` -> `COMPOSIO_USE_SKILL` -> `COMPOSIO_MANAGE_SKILL`) for app or domain workflows.',
    '   - Local bot or core skill (`bots/<slug>/`, `packages/*/skills/*/SKILL.md` + `rules.json` + `validators/`) for reusable bot/harness craft.',
    '   - Workspace `AGENTS.md` for persistent repo-wide rules.',
    '3. Show the exact concise diff/update you plan to make and ask for a quick yes before writing (unless the user already explicitly told you where to save it).',
    '4. When editing an existing skill, replace outdated lines surgically instead of appending bloat, then verify cleanly.',
  ].join('\n')
}

function makeUserMessage(text, attachments = []) {
  return {
    id: randomUUID(),
    role: 'user',
    timestamp: Date.now(),
    content: [
      ...(Array.isArray(attachments) ? attachments : []),
      { type: 'text', text },
    ],
    source: { kind: 'user' },
  }
}

export function executeLearnCommand(invocation) {
  const prompt = buildLearnPrompt(invocation?.rawInput)
  const msg = makeUserMessage(prompt, invocation?.attachments)
  if (invocation?.agent && typeof invocation.agent.followup === 'function') {
    invocation.agent.followup(msg)
  } else if (invocation?.agent && typeof invocation.agent.steer === 'function') {
    invocation.agent.steer(msg)
  } else {
    return {
      kind: 'error',
      text: 'Could not dispatch /learn to the active agent.',
    }
  }
  const focus = String(invocation?.rawInput ?? '').trim()
  return {
    kind: 'success',
    text: focus
      ? `Running /learn for: ${focus}`
      : 'Running /learn to capture lessons from this session...',
  }
}

export function buildTeamworkPrompt(rawInput = '') {
  const goal = String(rawInput ?? '').trim()
  const focusLine = goal
    ? `Goal for /teamwork: ${goal}`
    : 'Ask the user for the big task they want tackled, or break down the most recent request in this chat.'

  return [
    'Run the `/teamwork` workflow right now (read the `subagent-teamwork` skill and `references/teamwork-playbook.md` first).',
    focusLine,
    '',
    'Follow these exact steps:',
    '1. Check existing specialist bots via `bot_list`.',
    '2. Split the goal into 2 to 6 disjoint work tracks with zero overlapping file writes and a clear definition of done.',
    '3. Launch specialist bots simultaneously via `bot_team_run` (or parallel native `subagent` workers for ad-hoc tracks).',
    '4. Run an independent verification or QA pass after workers finish, and pause for a clear yes before spending money, sending messages, deleting files, or publishing live.',
    '5. Wrap up in short, plain-English bullets showing what each teammate finished and what was verified.',
  ].join('\n')
}

export function executeTeamworkCommand(invocation) {
  const prompt = buildTeamworkPrompt(invocation?.rawInput)
  const msg = makeUserMessage(prompt, invocation?.attachments)
  if (invocation?.agent && typeof invocation.agent.followup === 'function') {
    invocation.agent.followup(msg)
  } else if (invocation?.agent && typeof invocation.agent.steer === 'function') {
    invocation.agent.steer(msg)
  } else {
    return {
      kind: 'error',
      text: 'Could not dispatch /teamwork to the active agent.',
    }
  }
  const goal = String(invocation?.rawInput ?? '').trim()
  return {
    kind: 'success',
    text: goal
      ? `Running /teamwork for: ${goal}`
      : 'Running /teamwork to split this task across parallel helpers...',
  }
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['commands'], (cCtx) => {
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-learn',
        name: 'learn',
        description: 'Capture a correction, preference, or workflow into a skill, bot, or Composio',
        input: { hint: '[optional note on what to save or fix]', attachments: true },
        handler: (invocation) => executeLearnCommand(invocation),
      })
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-teamwork',
        name: 'teamwork',
        description: 'Split a large task across parallel subagents and specialist bots with verification',
        input: { hint: '[describe the big task to split across a team]', attachments: true },
        handler: (invocation) => executeTeamworkCommand(invocation),
      })
    })

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-core',
            order: 44,
            text: () =>
              [
                '## Lean Hustle Dojo Core Workflow (Normal Chat Default)',
                '- **Lean & Lightweight Default:** Work directly from normal chat with all built-in ecom tools ready. Optional specialists under `bots/` stay out of the way unless the user explicitly chooses one.',
                '- **Store/Product + SSOT-First:** Anchor every ecommerce task to the active `stores/<store>/products/<product>/` workspace (`ecom_workspace_list`, `ecom_workspace_create`, `ecom_workspace_switch`, `ecom_ssot_read`, `ecom_ssot_update`). Keep `SSOT.md` and `STATUS.md` (`Work / Last / Next`) up to date and never cross-wire stores or products.',
                '- **Composio-First App & Skill Workflow:** Keep external apps and custom domain skills in Composio (`mcp__composio__load_tools`). Before multi-step app workflows, search and read the matching Composio skill (`COMPOSIO_SEARCH_SKILLS` -> `COMPOSIO_USE_SKILL`), then run connected tools (`COMPOSIO_SEARCH_TOOLS` -> `COMPOSIO_MULTI_EXECUTE_TOOL`).',
                '- **Modular Creative Engine:** Run creative generation, temp-upload staging, Downloads ingest, cooldown pacing, FFmpeg 9:16 mastering, TTS voiceovers, and review staging (`drafts` -> `ready` -> `launched`) via `creative_*` tools inside the active product\'s `creatives/` folder. Keep additional creative studios cleanly modular so they can be added one by one.',
                '- **Direct & Parallel Execution + Safety Gate:** Handle quick work directly. For large multi-part tasks, split into disjoint lanes with parallel subagents (or optional specialists via `/teamwork`) and run an independent verification pass. Always pause for explicit approval before spending money, live publishes, refunds, deletes, or external messages.',
                '',
                '## Core Harness Skills (`bot-skill-creator`, `workflow-creator`, `subagent-teamwork`, `bot-self-improve`, `learn`, `dsh-plugin-author`)',
                '- Use the `learn` skill (or `/learn`) and natural Hermes memory (`memory_write`) whenever the user corrects you or shares a lasting preference, fact, or workflow.',
                '- Use the `subagent-teamwork` skill (or `/teamwork`) for parallel multi-part execution with independent verification.',
                '- Use `bot-skill-creator`, `workflow-creator`, and `bot-self-improve` only when building or refining optional specialists or repeatable workflows.',
              ].join('\n'),
          }),
        'ecom-core: system-prompt guidance',
      )
    })
  } else if (ctx.commands) {
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-learn',
      name: 'learn',
      description: 'Capture a correction, preference, or workflow into a skill, bot, or Composio',
      input: { hint: '[optional note on what to save or fix]', attachments: true },
      handler: (invocation) => executeLearnCommand(invocation),
    })
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-teamwork',
      name: 'teamwork',
      description: 'Split a large task across parallel subagents and specialist bots with verification',
      input: { hint: '[describe the big task to split across a team]', attachments: true },
      handler: (invocation) => executeTeamworkCommand(invocation),
    })
  }
}
