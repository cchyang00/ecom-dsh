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
                '## Core Harness Skills (`bot-skill-creator`, `workflow-creator`, `subagent-teamwork`, `bot-self-improve`, `learn`, `dsh-plugin-author`)',
                '- Keep the local harness lean: external apps and custom domain skills belong in Composio (`mcp__composio__load_tools`).',
                '- Use the `bot-skill-creator` skill when creating or improving bots (`bots/<slug>/`) or writing new local/Composio skills.',
                '- Use the `workflow-creator` skill when tying multiple bots (running in parallel via `bot_team_run`), Composio apps, browser, and computer use into a repeatable workflow.',
                '- Use the `subagent-teamwork` skill (or `/teamwork`) when tackling large multi-part tasks across parallel subagents or specialist bots with independent verification.',
                '- Use the `bot-self-improve` skill (attached to every bot) to recursively refine a bot\'s skills, workflow, and checks from real work and corrections.',
                '- Use the `learn` skill (or `/learn`) whenever the user corrects you or asks to persist a workflow, preference, or fix.',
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
