import { createRequire } from 'node:module'
import path from 'node:path'

const require = createRequire(import.meta.url)

function resolveDefaultPresetSkillsDir() {
  try {
    const pkgPath = require.resolve('@deepseek-ai/dsh-agent-preset/package.json')
    return path.join(path.dirname(pkgPath), 'skills')
  } catch {
    return null
  }
}

export const COMPACTION_350K_POLICIES = [
  // OpenRouter unified gateway (1M-context routes -> ~350k trigger, ~80k tail)
  { provider: 'openrouter', model: 'deepseek/deepseek-v4-flash', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~deepseek/deepseek-flash-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~deepseek/deepseek-pro-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~moonshotai/kimi-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~z-ai/glm-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~google/gemini-pro-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~google/gemini-flash-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~anthropic/claude-sonnet-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'openrouter', model: '~anthropic/claude-opus-latest', thresholdRatio: 0.35, retainRatio: 0.08 },
  // Kimi Code Plan (1,048,576 window -> ~350k trigger, ~80k tail)
  { provider: 'kimi-code', model: 'k3.2-flash', thresholdRatio: 0.334, retainRatio: 0.08 },
  { provider: 'kimi-code', model: 'k3.1-pro', thresholdRatio: 0.334, retainRatio: 0.08 },
  { provider: 'kimi-code', model: 'kimi-for-coding', thresholdRatio: 0.334, retainRatio: 0.08 },
  // Moonshot AI / Kimi (1,048,576 window -> ~350k trigger, ~80k tail)
  { provider: 'moonshot-kimi', model: 'kimi-k3.2-flash', thresholdRatio: 0.334, retainRatio: 0.08 },
  { provider: 'moonshot-kimi', model: 'kimi-k3.1-pro', thresholdRatio: 0.334, retainRatio: 0.08 },
  { provider: 'moonshot-kimi', model: 'kimi-k3.1-pro-highspeed', thresholdRatio: 0.334, retainRatio: 0.08 },
  // Alibaba Model Studio (1,000,000 window -> 350k trigger, 80k tail)
  { provider: 'alibaba-model-studio', model: 'qwen4-max', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-model-studio', model: 'qwen3.8-max', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-model-studio', model: 'qwen3.8-flash', thresholdRatio: 0.35, retainRatio: 0.08 },
  // Alibaba Coding Plan (1,000,000 window -> 350k trigger, 80k tail)
  { provider: 'alibaba-coding-plan', model: 'qwen4-max', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-coding-plan', model: 'qwen3.8-max', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-coding-plan', model: 'qwen3.7-plus', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-coding-plan', model: 'qwen3.6-plus', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'alibaba-coding-plan', model: 'qwen3.5-plus', thresholdRatio: 0.35, retainRatio: 0.08 },
  // Z.AI GLM Coding Plan (1,000,000 window -> 350k trigger, 80k tail)
  { provider: 'glm-coding-plan', model: 'glm-5.4', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'glm-coding-plan', model: 'glm-5.3', thresholdRatio: 0.35, retainRatio: 0.08 },
  { provider: 'glm-coding-plan', model: 'glm-5.3-flash', thresholdRatio: 0.35, retainRatio: 0.08 },
]

export const COMPACTION_350K_CONFIG = {
  auto: true,
  modelPolicies: COMPACTION_350K_POLICIES,
}

const PLAN_MODE_SECTION = [
  'You are in plan mode. Stay in plan mode until the user approves your plan through exit_plan_mode or switches the session mode. Imperative language to implement changes means plan the implementation, not execute it.',
  '',
  'Explore first. Use non-mutating reads, searches, and checks to ground the plan in the actual repository. Do not edit or write files or change configuration while in plan mode.',
  '',
  'When ready, call exit_plan_mode with the complete plan markdown starting with a # title.',
].join('\n')

export function buildPresetPlugins({
  personaPrefix,
  skillDirs = [],
  compactionConfig = COMPACTION_350K_CONFIG,
  includePluginManager = true,
  isWin32 = process.platform === 'win32',
} = {}) {
  const defaultSkills = resolveDefaultPresetSkillsDir()
  const customSkillDirs = [
    ...(defaultSkills ? [defaultSkills] : []),
    ...(Array.isArray(skillDirs) ? skillDirs.filter(Boolean) : []),
  ]

  return [
    {
      id: 'persona',
      name: '@deepseek-ai/dsh-persona',
      config: {
        prefix: personaPrefix || 'You are a helpful specialist bot powered by the {{model}} model.',
      },
    },
    {
      id: 'agent-instructions',
      name: '@deepseek-ai/dsh-agent-instructions',
      config: { maxBytes: 65536 },
    },
    {
      id: 'time-context',
      name: '@deepseek-ai/dsh-time-context',
    },
    {
      id: 'tool-bash',
      name: '@deepseek-ai/dsh-tool-bash',
      disabled: isWin32,
    },
    {
      id: 'tool-pwsh',
      name: '@deepseek-ai/dsh-tool-pwsh',
      disabled: !isWin32,
    },
    {
      id: 'tool-fs',
      name: '@deepseek-ai/dsh-tool-fs',
    },
    {
      id: 'tool-fs-search',
      name: '@deepseek-ai/dsh-tool-fs-search',
      config: { sampleOverCapGlobResults: false },
    },
    {
      id: 'tool-jobs',
      name: '@deepseek-ai/dsh-tool-jobs',
    },
    {
      id: 'tool-schedule',
      name: '@deepseek-ai/dsh-tool-schedule',
    },
    {
      id: 'skill-filesystem',
      name: '@deepseek-ai/dsh-skill-filesystem',
      config: { customSkillDirs },
    },
    {
      id: 'tool-skill',
      name: '@deepseek-ai/dsh-tool-skill',
    },
    {
      id: 'command-goal',
      name: '@deepseek-ai/dsh-command-goal',
    },
    {
      id: 'tool-goal',
      name: '@deepseek-ai/dsh-tool-goal',
    },
    {
      id: 'planning',
      name: 'cordis:group',
      group: true,
      isolate: { planMode: true },
      config: [
        {
          id: 'plan-mode',
          name: '@deepseek-ai/dsh-plan-mode',
          config: { section: PLAN_MODE_SECTION },
        },
      ],
    },
    {
      id: 'compaction',
      name: 'cordis:group',
      group: true,
      isolate: { compaction: true, toolResultPruner: true },
      config: [
        {
          id: 'compaction-basic',
          name: '@deepseek-ai/dsh-compaction-basic',
          config: compactionConfig,
        },
        {
          id: 'command-compact',
          name: '@deepseek-ai/dsh-command-compact',
        },
        {
          id: 'tool-result-pruner',
          name: '@deepseek-ai/dsh-compaction-tool-result-pruner',
          config: { thresholdChars: 8192, headChars: 4096, tailChars: 1024 },
        },
      ],
    },
    {
      id: 'delegation',
      name: 'cordis:group',
      group: true,
      isolate: { workflowEngine: true },
      config: [
        {
          id: 'tool-subagent-control',
          name: '@deepseek-ai/dsh-tool-subagent-control',
          config: { interrupt: false },
        },
        {
          id: 'tool-subagent',
          name: '@deepseek-ai/dsh-tool-subagent',
          config: {
            provider: 'spawn',
            toolName: 'subagent',
            modelSelection: true,
            modelDiscovery: true,
          },
        },
        {
          id: 'tool-subagent-fork',
          name: '@deepseek-ai/dsh-tool-subagent',
          config: {
            provider: 'fork',
            toolName: 'subagent_fork',
          },
        },
        {
          id: 'workflow-ptc',
          name: '@deepseek-ai/dsh-workflow-ptc',
          config: { provider: 'spawn' },
        },
        {
          id: 'tool-workflow',
          name: '@deepseek-ai/dsh-tool-workflow',
        },
      ],
    },
    {
      id: 'tool-ask-user',
      name: '@deepseek-ai/dsh-tool-ask-user',
    },
    {
      id: 'tool-todo',
      name: '@deepseek-ai/dsh-tool-todo',
      config: { allowParallelInProgress: true },
    },
    {
      id: 'tool-web',
      name: '@deepseek-ai/dsh-tool-web',
      config: { fetch: true, searchTimeoutMs: 60000 },
    },
    {
      id: 'tool-cordis',
      name: '@deepseek-ai/dsh-tool-cordis',
    },
    {
      id: 'present',
      name: '@deepseek-ai/dsh-tool-present',
    },
    {
      id: 'tool-document',
      name: '@deepseek-ai/dsh-tool-document',
    },
    ...(includePluginManager
      ? [
          {
            id: 'tool-plugin-manager',
            name: '@deepseek-ai/dsh-plugin-manager/tools',
          },
        ]
      : []),
  ]
}
