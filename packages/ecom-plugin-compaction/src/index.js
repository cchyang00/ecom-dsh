import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  COMPACTION_PRESETS,
  getCompactionConfigPath,
  loadCompactionConfig,
  normalizeCompactionConfig,
  saveCompactionConfig,
} from './config.js'
import {
  PRUNE_MARKER,
  computeEffectiveThresholdTokens,
  computeProtectedStartIndex,
  isToolPairingBalancedAfter,
  pruneTextMiddle,
  runProactivePrunePass,
  selectEarlyCompactRange,
} from './pruner.js'

export {
  COMPACTION_PRESETS,
  PRUNE_MARKER,
  computeEffectiveThresholdTokens,
  computeProtectedStartIndex,
  getCompactionConfigPath,
  isToolPairingBalancedAfter,
  loadCompactionConfig,
  normalizeCompactionConfig,
  pruneTextMiddle,
  runProactivePrunePass,
  saveCompactionConfig,
  selectEarlyCompactRange,
}

export const name = 'ecom-compaction'

const MAX_COMPACTION_FAILURES = 2

export function createCompactionController({ configFile, logger } = {}) {
  let config = loadCompactionConfig({ configFile })
  const stats = {
    prunePasses: 0,
    prunedResults: 0,
    dedupedReads: 0,
    charsSaved: 0,
    estimatedTokensSaved: 0,
    autoCompactions: 0,
    lastCompactionAt: null,
    lastCompactionShadowedTokens: 0,
  }
  const failures = new WeakMap()
  const activeStepGuard = new WeakMap()

  function getStatus() {
    return {
      ok: true,
      config,
      presets: Object.values(COMPACTION_PRESETS),
      stats: { ...stats },
      configPath: getCompactionConfigPath(configFile),
    }
  }

  function applyPreset(presetId) {
    const preset = COMPACTION_PRESETS[String(presetId || '').trim().toLowerCase()]
    if (!preset) {
      throw new Error(`Unknown compaction preset: ${String(presetId)}`)
    }
    config = saveCompactionConfig(preset, { configFile })
    return getStatus()
  }

  function saveCustom(patch) {
    const merged = { ...config, ...(patch && typeof patch === 'object' ? patch : {}), preset: 'custom' }
    config = saveCompactionConfig(merged, { configFile })
    return getStatus()
  }

  function resetStats() {
    stats.prunePasses = 0
    stats.prunedResults = 0
    stats.dedupedReads = 0
    stats.charsSaved = 0
    stats.estimatedTokensSaved = 0
    stats.autoCompactions = 0
    stats.lastCompactionAt = null
    stats.lastCompactionShadowedTokens = 0
    return getStatus()
  }

  async function onPreStep({ agent, step, signal, modelSelection }, fallbackCtx = null) {
    if (!config.enabled || !agent?.session || signal?.aborted) return

    // Deduplicate in case both root and per-agent listeners observe the same step.
    const stepKey = step ?? agent.session.seq
    if (activeStepGuard.get(agent) === stepKey) return
    activeStepGuard.set(agent, stepKey)

    const tokenMeter = agent.ctx?.get?.('tokenMeter') || fallbackCtx?.get?.('tokenMeter')
    const compactionEngine = agent.ctx?.get?.('compaction') || fallbackCtx?.get?.('compaction')
    const llm = agent.ctx?.get?.('llm') || fallbackCtx?.get?.('llm')

    // Stage 1: zero-LLM proactive pruning and stale duplicate read folding.
    if (config.proactivePrune || config.dedupeStaleReads) {
      try {
        const pruneRes = runProactivePrunePass(agent.session, tokenMeter, config)
        if (pruneRes.prunedCount > 0 || pruneRes.dedupedCount > 0) {
          stats.prunePasses += 1
          stats.prunedResults += pruneRes.prunedCount
          stats.dedupedReads += pruneRes.dedupedCount
          stats.charsSaved += pruneRes.charsSaved
          stats.estimatedTokensSaved += pruneRes.estimatedTokensSaved
          logger?.info?.(
            `ecom-compaction: trimmed ${pruneRes.prunedCount} blob(s), folded ${pruneRes.dedupedCount} duplicate read(s) (~${pruneRes.estimatedTokensSaved} tokens saved)`,
          )
        }
      } catch (err) {
        logger?.warn?.(
          `ecom-compaction: proactive prune skipped: ${err instanceof Error ? err.message : String(err)}`,
        )
      }
    }

    // Stage 2: early smart-threshold auto-compaction (uses native DSH CompactionEngine).
    if (!compactionEngine || typeof compactionEngine.compactRegion !== 'function' || !tokenMeter || !llm) {
      return
    }
    const header = agent.session.requestHeader?.()
    const target = modelSelection?.provider && modelSelection?.model ? modelSelection : header?.config
    if (!header || !target?.provider || !target?.model) {
      return
    }

    const targetKey = `${target.provider}/${target.model}`
    const prevFail = failures.get(agent)
    if (prevFail && prevFail.targetKey === targetKey && prevFail.count >= MAX_COMPACTION_FAILURES) {
      return
    }

    try {
      const info = await llm.resolveModelInfo(target.provider, target.model, signal)
      const contextWindow = info?.context?.contextWindow
      const thresholdTokens = computeEffectiveThresholdTokens(contextWindow, config)
      if (!thresholdTokens) return

      const measurement = tokenMeter.measure(agent.session, header)
      if (!measurement || measurement.totalTokens < thresholdTokens) return

      const retainTokens = config.retainTail
        ? Math.floor(Math.min(thresholdTokens * 0.45, contextWindow * config.retainRatio))
        : 0
      const range = selectEarlyCompactRange(agent.session, measurement, retainTokens)
      if (!range) return

      const res = await compactionEngine.compactRegion(range.start, range.end, agent, signal)
      if (res) {
        failures.delete(agent)
        stats.autoCompactions += 1
        stats.lastCompactionAt = new Date().toISOString()
        stats.lastCompactionShadowedTokens = res.shadowedTokenCount || range.tokens || 0
        logger?.info?.(
          `ecom-compaction: compacted ${res.shadowedSeqs?.length || range.nodeCount} nodes at ${measurement.totalTokens}/${thresholdTokens} tokens`,
        )
      }
    } catch (err) {
      if (signal?.aborted) return
      const nextCount = prevFail && prevFail.targetKey === targetKey ? prevFail.count + 1 : 1
      failures.set(agent, { targetKey, count: nextCount })
      logger?.warn?.(
        `ecom-compaction: early compaction skipped (${nextCount}/${MAX_COMPACTION_FAILURES}): ${err instanceof Error ? err.message : String(err)}`,
      )
    }
  }

  return {
    getConfig: () => config,
    getStatus,
    applyPreset,
    saveCustom,
    resetStats,
    onPreStep,
  }
}

export async function handleCompactionRpc(action, params = {}, controller) {
  try {
    if (action === 'status') {
      return { ok: true, value: controller.getStatus() }
    }
    if (action === 'applyPreset') {
      return { ok: true, value: controller.applyPreset(params?.preset) }
    }
    if (action === 'save') {
      return { ok: true, value: controller.saveCustom(params) }
    }
    if (action === 'resetStats') {
      return { ok: true, value: controller.resetStats() }
    }
    return { ok: false, error: { message: `Unknown compaction RPC action: ${String(action)}` } }
  } catch (err) {
    return { ok: false, error: { message: err instanceof Error ? err.message : String(err) } }
  }
}

export function apply(ctx, opts = {}) {
  const controller = opts.controller || createCompactionController({ logger: ctx.logger, configFile: opts.configFile })

  if (typeof ctx.on === 'function') {
    const offPreStep = ctx.on('agent/pre-step', async (payload, next) => {
      await controller.onPreStep(payload || {}, ctx)
      return next()
    })
    if (typeof ctx.effect === 'function' && typeof offPreStep === 'function') {
      ctx.effect(() => offPreStep, 'ecom-compaction: pre-step hook')
    }

    const offCreated = ctx.on('agent/created', ({ agent } = {}) => {
      if (agent?.ctx && agent.ctx !== ctx && typeof agent.ctx.on === 'function') {
        const offAgentPreStep = agent.ctx.on('agent/pre-step', async (payload, next) => {
          await controller.onPreStep(payload || { agent }, agent.ctx)
          return next()
        })
        if (typeof agent.ctx.effect === 'function' && typeof offAgentPreStep === 'function') {
          agent.ctx.effect(() => offAgentPreStep, 'ecom-compaction: agent pre-step hook')
        }
      }
    })
    if (typeof ctx.effect === 'function' && typeof offCreated === 'function') {
      ctx.effect(() => offCreated, 'ecom-compaction: agent created hook')
    }
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => {
      tCtx.tools.register(
        defineTool({
          name: 'compaction_status',
          description:
            'Inspect the active smart 2-stage auto-compaction preset, threshold ratio, token ceiling, proactive pruning budgets, and cumulative token savings.',
          parameters: {},
          output: {
            schema: { type: 'object', additionalProperties: true },
            render: (_args, value) => {
              const c = value.config || {}
              const s = value.stats || {}
              const lines = [
                `Smart Compaction: ${c.enabled ? `ACTIVE (${c.preset})` : 'OFF (stock DSH default)'}`,
                `Trigger: ${Math.round((c.thresholdRatio || 0.35) * 100)}% of window${c.maxContextTokens ? ` (cap: ${c.maxContextTokens.toLocaleString()} tokens)` : ''}`,
                `Stage 1 Pruning: ${c.proactivePrune ? `ON (>${c.pruneThresholdChars} chars, keep last ${c.pruneKeepRecentTurns} turns)` : 'OFF'} · Dedupe reads: ${c.dedupeStaleReads ? 'ON' : 'OFF'}`,
                `Savings: ${s.prunedResults || 0} blobs trimmed, ${s.dedupedReads || 0} duplicate reads folded, ~${(s.estimatedTokensSaved || 0).toLocaleString()} tokens saved, ${s.autoCompactions || 0} auto-compaction(s).`,
              ]
              return [{ type: 'text', text: lines.join('\n') }]
            },
          },
          async execute() {
            return controller.getStatus()
          },
        }),
      )
    })

    ctx.inject(['connection', 'webServer'], (wCtx) => {
      wCtx.connection.rpc.handle('/ecom-compaction', (endpoint, payload) =>
        handleCompactionRpc(endpoint, payload, controller),
      )
    })
  }
}
