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
    })

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-core',
            order: 44,
            text: () =>
              [
                '## Core Harness Skills (`bot-skill-creator`, `workflow-creator`, `learn`, `dsh-plugin-author`)',
                '- Keep the local harness lean: external apps and custom domain skills belong in Composio (`mcp__composio__load_tools`).',
                '- Use the `bot-skill-creator` skill when creating or improving bots (`bots/<slug>/`) or writing new local/Composio skills.',
                '- Use the `workflow-creator` skill when tying multiple bots (running in parallel via `bot_team_run`), Composio apps, browser, and computer use into a repeatable workflow.',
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
  }
}
