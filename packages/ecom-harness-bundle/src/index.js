import { randomUUID } from 'node:crypto'
import { installAutoIntelligence } from './auto-intelligence.js'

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
    '   - Core harness skill (`packages/*/skills/*/SKILL.md`) for reusable harness craft.',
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
    '1. Split the goal into 2 to 6 disjoint work tracks with zero overlapping file writes and a clear definition of done.',
    '2. Launch parallel native `subagent` workers on those disjoint tracks.',
    '3. Run an independent verification or QA pass after workers finish, and pause for a clear yes before spending money, sending messages, deleting files, or publishing live.',
    '4. Wrap up in short, plain-English bullets showing what each helper finished and what was verified.',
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

export function buildGrillMePrompt(rawInput = '') {
  const topic = String(rawInput ?? '').trim()
  const focusLine = topic
    ? `Topic for /grill-me: ${topic}`
    : 'Ask about the most recent goal in this chat (or ask what we are building).'

  return [
    'Run the `/grill-me` workflow right now (read the `grill-me` skill first).',
    focusLine,
    '',
    'Follow these exact steps:',
    '1. Ask 3 to 5 crisp, plain-English multiple-choice questions with a recommended default first.',
    '2. Lock goal, scope, format/style, safety gates, and done criteria.',
    '3. Present a tight 5-bullet brief and confirm before executing.',
  ].join('\n')
}

export function executeGrillMeCommand(invocation) {
  const prompt = buildGrillMePrompt(invocation?.rawInput)
  const msg = makeUserMessage(prompt, invocation?.attachments)
  if (invocation?.agent && typeof invocation.agent.followup === 'function') {
    invocation.agent.followup(msg)
  } else if (invocation?.agent && typeof invocation.agent.steer === 'function') {
    invocation.agent.steer(msg)
  } else {
    return {
      kind: 'error',
      text: 'Could not dispatch /grill-me to the active agent.',
    }
  }
  const topic = String(invocation?.rawInput ?? '').trim()
  return {
    kind: 'success',
    text: topic ? `Running /grill-me for: ${topic}` : 'Running /grill-me to lock your brief...',
  }
}

export function buildSchedulePrompt(rawInput = '') {
  const task = String(rawInput ?? '').trim()
  const focusLine = task
    ? `Schedule request: ${task}`
    : 'Ask the user what task they want scheduled, how often, and where results should go.'

  return [
    'Run the `/schedule` workflow right now (read the `automation` skill first).',
    focusLine,
    '',
    'Follow these exact steps:',
    '1. Confirm the task, timing (with local timezone), bot or universal workflow, and delivery target.',
    '2. Configure it using `schedule` (or `routine_save` / `routine_toggle` for saved templates).',
    '3. Verify with a dry run or test check and report the next run time in plain English.',
  ].join('\n')
}

export function executeScheduleCommand(invocation) {
  const prompt = buildSchedulePrompt(invocation?.rawInput)
  const msg = makeUserMessage(prompt, invocation?.attachments)
  if (invocation?.agent && typeof invocation.agent.followup === 'function') {
    invocation.agent.followup(msg)
  } else if (invocation?.agent && typeof invocation.agent.steer === 'function') {
    invocation.agent.steer(msg)
  } else {
    return {
      kind: 'error',
      text: 'Could not dispatch /schedule to the active agent.',
    }
  }
  const task = String(invocation?.rawInput ?? '').trim()
  return {
    kind: 'success',
    text: task ? `Running /schedule for: ${task}` : 'Running /schedule to set up your automation...',
  }
}

export function apply(ctx) {
  installAutoIntelligence(ctx)
  if (typeof ctx.inject === 'function') {
    ctx.inject(['commands'], (cCtx) => {
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-learn',
        name: 'learn',
        description: 'Capture a correction, preference, or workflow into memory, a skill, or Composio',
        input: { hint: '[optional note on what to save or fix]', attachments: true },
        handler: (invocation) => executeLearnCommand(invocation),
      })
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-teamwork',
        name: 'teamwork',
        description: 'Split a large task across parallel subagents with verification',
        input: { hint: '[describe the big task to split across parallel helpers]', attachments: true },
        handler: (invocation) => executeTeamworkCommand(invocation),
      })
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-grill-me',
        name: 'grill-me',
        description: 'Run a quick 3 to 5 question scoping interview before building',
        input: { hint: '[what you want to plan or build]', attachments: true },
        handler: (invocation) => executeGrillMeCommand(invocation),
      })
      cCtx.commands.register({
        definitionId: 'ecom-dsh-bundle:command-schedule',
        name: 'schedule',
        description: 'Create, verify, or troubleshoot a recurring task or timer',
        input: { hint: '[what should run and how often]', attachments: true },
        handler: (invocation) => executeScheduleCommand(invocation),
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
                '## Lean Harness MVP (4 Pillars)',
                '1. **Simple Workspace First:** Work cleanly inside the active workspace folder without extra store-slug or SSOT overhead unless asked.',
                '2. **Bots & Workflows:** Use dedicated Bots (`bot_list`, `bot_run`, `bot_team_run`, `bot_create`) and n8n-style Workflows (`workflow_list`, `workflow_compile`, `workflow_run`, `workflow_save`, `workflow_install`) to tie skills and tools into repeatable pipelines.',
                '3. **Composio-First:** Use Composio OAuth (`mcp__composio__load_tools`) for Meta Ads, Shopify, Gmail, Drive, 500+ apps, and saved skills.',
                '4. **Persistent Browser (CDP 9355), Memory & Safety:** Use `browser_ensure` + `agent-browser --cdp 9355` for web tasks, natural Hermes memory (`memory_write`), built-in commands (`/learn`, `/teamwork`, `/grill-me`, `/schedule`, and `visual-brief`), and always pause for explicit approval before spending money, live publishes, refunds, deletes, or external messages.',
              ].join('\n'),
          }),
        'ecom-core: system-prompt guidance',
      )
    })
  } else if (ctx.commands) {
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-learn',
      name: 'learn',
      description: 'Capture a correction, preference, or workflow into memory, a skill, or Composio',
      input: { hint: '[optional note on what to save or fix]', attachments: true },
      handler: (invocation) => executeLearnCommand(invocation),
    })
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-teamwork',
      name: 'teamwork',
      description: 'Split a large task across parallel subagents with verification',
      input: { hint: '[describe the big task to split across parallel helpers]', attachments: true },
      handler: (invocation) => executeTeamworkCommand(invocation),
    })
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-grill-me',
      name: 'grill-me',
      description: 'Run a quick 3 to 5 question scoping interview before building',
      input: { hint: '[what you want to plan or build]', attachments: true },
      handler: (invocation) => executeGrillMeCommand(invocation),
    })
    ctx.commands.register({
      definitionId: 'ecom-dsh-bundle:command-schedule',
      name: 'schedule',
      description: 'Create, verify, or troubleshoot a recurring task or timer',
      input: { hint: '[what should run and how often]', attachments: true },
      handler: (invocation) => executeScheduleCommand(invocation),
    })
  }
}
