import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  decideApproval,
  evaluateSafetyGuard,
  getSafetyStatus,
  updateSafetySettings,
} from './approvals.js'
import { createCheckpoint, listCheckpoints, undoCheckpoint } from './checkpoints.js'
import {
  getOnboardingStatus,
  getRemoteAccessInfo,
  markOnboarding,
  saveModelApiKey,
} from './onboarding.js'
import {
  buildRoutinePrompt,
  deleteRoutine,
  deliverWebhookNotification,
  extractLastAssistantText,
  isRoutineDue,
  listRoutines,
  recordRoutineRun,
  saveRoutine,
  toggleRoutine,
} from './routines.js'
import { applyUpdates, checkForUpdates, getInstallShareInfo } from './updater.js'
import {
  buildActiveWorkspacePrompt,
  createStoreProduct,
  listStoresAndProducts,
  readProductSsot,
  switchActiveProduct,
  updateProductSsot,
} from './workspace-store.js'

export const name = 'ecom-ops'

const FILE_MUTATE_TOOLS = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'multi_edit',
  'patch',
  'apply_patch',
])

function extractFilePathsFromArgs(args) {
  if (!args || typeof args !== 'object') return []
  const out = []
  for (const key of ['path', 'Path', 'file_path', 'filePath', 'target']) {
    if (typeof args[key] === 'string' && args[key].trim()) out.push(args[key].trim())
  }
  if (Array.isArray(args.files)) {
    for (const f of args.files) {
      if (typeof f === 'string' && f.trim()) out.push(f.trim())
    }
  }
  return out
}

function getWorkspaceRoot(override = null, exec = null) {
  return override || exec?.cwd || process.cwd()
}

export async function runRoutineById({
  id,
  workspaceRoot = process.cwd(),
  routinesFile = null,
  stateFile = null,
  ctx = null,
  waitForCompletion = false,
  fetchImpl = fetch,
} = {}) {
  const { routines } = listRoutines({ routinesFile })
  const routine = routines.find((r) => r.id === id)
  if (!routine) throw new Error(`Routine not found: ${id}`)

  const ssotPrompt = buildActiveWorkspacePrompt({ workspaceRoot, stateFile })
  const fullPrompt = buildRoutinePrompt({ routine, ssotPrompt })

  // Path A: True hands-free execution via DSH sessionController + live agent completion watcher.
  const sc = ctx?.get?.('sessionController')
  const agents = ctx?.get?.('agents')
  if (sc && typeof sc.create === 'function' && typeof sc.prompt === 'function') {
    let created
    try {
      created = await sc.create({
        cwd: workspaceRoot,
        agentPreset: `bot-${routine.botId}`,
      })
    } catch {
      created = await sc.create({ cwd: workspaceRoot })
    }
    const sessionId = created?.sessionId || created?.id
    if (sessionId) {
      if (typeof sc.rename === 'function') {
        await sc.rename({ sessionId, title: `[Routine] ${routine.name}` }).catch(() => {})
      }
      recordRoutineRun({
        id: routine.id,
        status: 'running',
        summary: `Running hands-free in session ${String(sessionId).slice(0, 8)}...`,
        routinesFile,
      })

      await sc.prompt(
        {
          sessionId,
          requestId: `routine-${routine.id}-${Date.now()}`,
          mode: 'queue',
          content: [{ type: 'text', text: fullPrompt }],
        },
        { kind: 'user' },
      )

      const finishWatcher = (async () => {
        let finalReply = ''
        let status = 'ok'
        try {
          const liveAgent = agents?.get?.(sessionId)
          if (liveAgent && typeof liveAgent.whenIdle === 'function') {
            let timeoutId = null
            try {
              await Promise.race([
                liveAgent.whenIdle(),
                new Promise((_, reject) => {
                  timeoutId = setTimeout(
                    () => reject(new Error('Routine timed out after 5 minutes.')),
                    300_000,
                  )
                  timeoutId.unref?.()
                }),
              ])
            } finally {
              if (timeoutId) clearTimeout(timeoutId)
            }
            finalReply = extractLastAssistantText(liveAgent.session)
          }
        } catch (err) {
          status = 'warn'
          finalReply = err instanceof Error ? err.message : String(err)
        }
        const summary = finalReply || `Completed "${routine.name}" in session ${String(sessionId).slice(0, 8)}.`
        const doneRec = recordRoutineRun({
          id: routine.id,
          status,
          summary,
          routinesFile,
        })
        let webhookResult = null
        if (routine.webhookUrl) {
          webhookResult = await deliverWebhookNotification(
            routine.webhookUrl,
            {
              title: routine.name,
              routineId: routine.id,
              botId: routine.botId,
              channel: routine.channel,
              sessionId,
              summary,
              status,
              timestamp: new Date().toISOString(),
            },
            { fetchImpl },
          )
        }
        return { routine: doneRec.routine, sessionId, summary, webhook: webhookResult }
      })()

      if (waitForCompletion) {
        const done = await finishWatcher
        return { ok: true, dispatched: true, ...done }
      }
      void finishWatcher.catch(() => {})
      const current = listRoutines({ routinesFile }).routines.find((r) => r.id === routine.id)
      return {
        ok: true,
        dispatched: true,
        sessionId,
        routine: current,
      }
    }
  }

  // Path B: Headless fallback when sessionController is unavailable.
  const fullSummary = `Queued routine "${routine.name}" for ${routine.botId} (${routine.channel}).`
  let webhookResult = null
  if (routine.webhookUrl) {
    webhookResult = await deliverWebhookNotification(
      routine.webhookUrl,
      {
        title: routine.name,
        routineId: routine.id,
        botId: routine.botId,
        channel: routine.channel,
        summary: fullSummary,
        prompt: fullPrompt,
        hasActiveSsot: Boolean(ssotPrompt),
        timestamp: new Date().toISOString(),
      },
      { fetchImpl },
    )
  }

  const status = webhookResult && webhookResult.ok === false && !webhookResult.skipped ? 'warn' : 'ok'
  const note =
    webhookResult && webhookResult.ok
      ? `Alert sent for "${routine.name}" via webhook.`
      : `Routine "${routine.name}" logged and ready to run in ${routine.botId}.`
  const rec = recordRoutineRun({
    id: routine.id,
    status,
    summary: note,
    routinesFile,
  })
  return {
    ok: true,
    dispatched: false,
    routine: rec.routine,
    sessionId: null,
    webhook: webhookResult,
  }
}

export async function handleOpsRpc(endpoint, payload, opts = {}) {
  try {
    const body = payload && typeof payload === 'object' ? payload : {}
    const workspaceRoot = getWorkspaceRoot(opts.workspaceRoot)
    const stateFile = opts.stateFile || null
    const checkpointDir = opts.checkpointDir || null
    const safetyFile = opts.safetyFile || null
    const routinesFile = opts.routinesFile || null

    switch (endpoint) {
      case 'workspace.list':
        return { ok: true, value: listStoresAndProducts({ workspaceRoot, stateFile }) }
      case 'workspace.create':
        return {
          ok: true,
          value: createStoreProduct({
            workspaceRoot,
            store: body.store,
            product: body.product,
            price: body.price,
            cogs: body.cogs,
            targetRoas: body.targetRoas,
            targetCpa: body.targetCpa,
            offer: body.offer,
            brandVoice: body.brandVoice,
            setActive: body.setActive !== false,
            stateFile,
          }),
        }
      case 'workspace.switch':
        return {
          ok: true,
          value: switchActiveProduct({
            workspaceRoot,
            store: body.store,
            product: body.product,
            stateFile,
          }),
        }
      case 'workspace.readSsot':
        return {
          ok: true,
          value: readProductSsot({
            workspaceRoot,
            store: body.store,
            product: body.product,
            stateFile,
          }),
        }
      case 'workspace.updateSsot':
        return {
          ok: true,
          value: updateProductSsot({
            workspaceRoot,
            store: body.store,
            product: body.product,
            ssotContent: body.ssotContent,
            statusContent: body.statusContent,
            stateFile,
          }),
        }
      case 'checkpoints.list':
        return { ok: true, value: listCheckpoints({ checkpointDir, limit: body.limit || 25 }) }
      case 'checkpoints.undo':
        return {
          ok: true,
          value: undoCheckpoint({
            workspaceRoot,
            checkpointId: body.checkpointId,
            checkpointDir,
          }),
        }
      case 'approvals.status':
        return { ok: true, value: getSafetyStatus({ safetyFile }) }
      case 'approvals.decide':
        return {
          ok: true,
          value: decideApproval({
            approvalId: body.approvalId,
            decision: body.decision,
            safetyFile,
          }),
        }
      case 'approvals.updateSettings':
        return {
          ok: true,
          value: updateSafetySettings({
            maxDailySpendChangeUsd: body.maxDailySpendChangeUsd,
            removeRuleId: body.removeRuleId,
            resetDailySpend: body.resetDailySpend === true,
            safetyFile,
          }),
        }
      case 'routines.list':
        return { ok: true, value: listRoutines({ routinesFile }) }
      case 'routines.save':
        return { ok: true, value: saveRoutine(body, { routinesFile }) }
      case 'routines.toggle':
        return { ok: true, value: toggleRoutine(body.id, body.enabled, { routinesFile }) }
      case 'routines.delete':
        return { ok: true, value: deleteRoutine(body.id, { routinesFile }) }
      case 'routines.runNow':
        return {
          ok: true,
          value: await runRoutineById({
            id: body.id,
            workspaceRoot,
            routinesFile,
            stateFile,
            ctx: opts.ctx || null,
          }),
        }
      case 'onboarding.status':
        return {
          ok: true,
          value: getOnboardingStatus({ workspaceRoot, ctx: opts.ctx || null, stateFile }),
        }
      case 'onboarding.saveKey':
        return {
          ok: true,
          value: saveModelApiKey({
            workspaceRoot,
            provider: body.provider,
            apiKey: body.apiKey,
          }),
        }
      case 'onboarding.complete':
        return { ok: true, value: markOnboarding({ completed: true, stateFile }) }
      case 'onboarding.dismiss':
        return { ok: true, value: markOnboarding({ dismissed: true, stateFile }) }
      case 'remote.info':
        return { ok: true, value: getRemoteAccessInfo({ workspaceRoot, port: body.port || 3080 }) }
      case 'updater.installInfo':
        return {
          ok: true,
          value: getInstallShareInfo({ workspaceRoot }),
        }
      case 'updater.check':
        return {
          ok: true,
          value: checkForUpdates({
            workspaceRoot,
            fetchRemote: body.fetchRemote !== false,
          }),
        }
      case 'updater.apply':
        return {
          ok: true,
          value: applyUpdates({ workspaceRoot }),
        }
      default:
        return {
          ok: false,
          error: {
            code: 'ecom-ops/unknown-endpoint',
            message: `Unknown endpoint: ${endpoint}`,
            details: {},
          },
        }
    }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'ecom-ops/error',
        message: err instanceof Error ? err.message : String(err),
        details: {},
      },
    }
  }
}

function registerOpsTools(tCtx, ctx = null) {
  tCtx.tools.register(
    defineTool({
      name: 'ecom_workspace_list',
      description: 'List all stores and products in the workspace plus which store/product is currently active.',
      parameters: {},
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: v.active
              ? `Active: ${v.active.store}/${v.active.product} (${v.stores.length} store(s))`
              : `No active product selected (${v.stores.length} store(s)).`,
          },
        ],
      },
      async execute(_args, exec) {
        return listStoresAndProducts({ workspaceRoot: exec?.cwd || process.cwd() })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'ecom_workspace_create',
      description: 'Create a new store/product folder with SSOT.md, STATUS.md, research/, storefront/, and creatives/{drafts,ready,launched}/.',
      parameters: {
        store: { type: 'string', required: true },
        product: { type: 'string', required: true },
        price: { type: 'string' },
        cogs: { type: 'string' },
        targetRoas: { type: 'string' },
        targetCpa: { type: 'string' },
        offer: { type: 'string' },
        brandVoice: { type: 'string' },
        setActive: { type: 'boolean' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [{ type: 'text', text: `Created ${v.store}/${v.product} at ${v.relDir}.` }],
      },
      async execute(args, exec) {
        return createStoreProduct({ ...args, workspaceRoot: exec?.cwd || process.cwd() })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'ecom_workspace_switch',
      description: 'Switch the active store/product so all bots share the exact SSOT.md and creative folders.',
      parameters: {
        store: { type: 'string', required: true },
        product: { type: 'string', required: true },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          { type: 'text', text: v.active ? `Switched active product to ${v.active.store}/${v.active.product}.` : 'Cleared active product.' },
        ],
      },
      async execute(args, exec) {
        return switchActiveProduct({ ...args, workspaceRoot: exec?.cwd || process.cwd() })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'ecom_ssot_read',
      description: 'Read SSOT.md and STATUS.md for the active (or specified) store/product.',
      parameters: {
        store: { type: 'string' },
        product: { type: 'string' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          { type: 'text', text: v.ok ? `${v.store}/${v.product} SSOT:\n${v.ssotContent}` : v.error },
        ],
      },
      async execute(args, exec) {
        return readProductSsot({ ...args, workspaceRoot: exec?.cwd || process.cwd() })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'ecom_ssot_update',
      description: 'Update SSOT.md and/or STATUS.md for the active (or specified) store/product.',
      parameters: {
        store: { type: 'string' },
        product: { type: 'string' },
        ssotContent: { type: 'string' },
        statusContent: { type: 'string' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [{ type: 'text', text: `Updated SSOT/Status for ${v.store}/${v.product}.` }],
      },
      async execute(args, exec) {
        return updateProductSsot({ ...args, workspaceRoot: exec?.cwd || process.cwd() })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'checkpoint_list',
      description: 'List recent automatic file checkpoints available for 1-click Undo / Rewind.',
      parameters: { limit: { type: 'number' } },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text:
              v.checkpoints.length === 0
                ? 'No checkpoints saved yet.'
                : v.checkpoints.map((c) => `- ${c.id}: ${c.label} (${c.files.length} file(s))`).join('\n'),
          },
        ],
      },
      async execute(args) {
        return listCheckpoints({ limit: args.limit || 20 })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'checkpoint_create',
      description: 'Create a manual safety snapshot of one or more workspace files before making edits.',
      parameters: {
        files: { type: 'array', items: { type: 'string' }, required: true },
        label: { type: 'string' },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          { type: 'text', text: v.ok ? `Saved checkpoint ${v.checkpoint.id}: ${v.checkpoint.label}` : v.reason },
        ],
      },
      async execute(args, exec) {
        return createCheckpoint({
          workspaceRoot: exec?.cwd || process.cwd(),
          files: args.files,
          label: args.label || 'Manual checkpoint',
          toolName: 'checkpoint_create',
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'checkpoint_undo',
      description: 'Undo a previous checkpoint and restore files back to their exact saved state.',
      parameters: {
        checkpointId: { type: 'string', required: true },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: `Rewound ${v.checkpointId}. Restored ${v.restored.length} file(s), removed ${v.deleted.length} new file(s).`,
          },
        ],
      },
      async execute(args, exec) {
        return undoCheckpoint({
          workspaceRoot: exec?.cwd || process.cwd(),
          checkpointId: args.checkpointId,
        })
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'safety_guard_status',
      description: 'Check pending safety approvals, daily spend cap usage, and active Always-Allow rules.',
      parameters: {},
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: `Spend cap: $${v.dailySpendChangedUsd.toFixed(2)} / $${v.maxDailySpendChangeUsd.toFixed(2)} today | Pending approvals: ${v.pendingCount} | Always-Allow rules: ${v.alwaysAllowRules.length}`,
          },
        ],
      },
      async execute() {
        return getSafetyStatus()
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'routine_list',
      description: 'List scheduled bot routines and their last run status.',
      parameters: {},
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          {
            type: 'text',
            text: v.routines
              .map((r) => `- ${r.id} (${r.enabled ? 'ON' : 'OFF'}): ${r.name} [${r.scheduleType} ${r.time}] -> ${r.botId}`)
              .join('\n'),
          },
        ],
      },
      async execute() {
        return listRoutines()
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'routine_save',
      description: 'Create or update a scheduled bot routine (daily or weekly) with alert channel settings.',
      parameters: {
        id: { type: 'string' },
        name: { type: 'string', required: true },
        botId: { type: 'string', required: true },
        enabled: { type: 'boolean' },
        scheduleType: { type: 'string' },
        time: { type: 'string' },
        weekday: { type: 'number' },
        channel: { type: 'string' },
        webhookUrl: { type: 'string' },
        prompt: { type: 'string', required: true },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [{ type: 'text', text: `Saved routine "${v.routine.name}" (${v.routine.id}).` }],
      },
      async execute(args) {
        return saveRoutine(args)
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'routine_toggle',
      description: 'Turn a scheduled bot routine ON or OFF.',
      parameters: {
        id: { type: 'string', required: true },
        enabled: { type: 'boolean', required: true },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [
          { type: 'text', text: `Routine "${v.routine.name}" is now ${v.routine.enabled ? 'ON' : 'OFF'}.` },
        ],
      },
      async execute(args) {
        return toggleRoutine(args.id, args.enabled)
      },
    }),
  )

  tCtx.tools.register(
    defineTool({
      name: 'routine_run_now',
      description: 'Trigger a scheduled bot routine immediately and deliver any configured webhook alert.',
      parameters: {
        id: { type: 'string', required: true },
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (_args, v) => [{ type: 'text', text: v.routine.lastSummary || `Triggered ${v.routine.name}.` }],
      },
      async execute(args, exec) {
        return runRoutineById({ id: args.id, workspaceRoot: exec?.cwd || process.cwd(), ctx })
      },
    }),
  )
}

export function apply(ctx) {
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (tCtx) => registerOpsTools(tCtx, ctx))

    if (typeof ctx.on === 'function') {
      ctx.on('tools/pre-execute', async (exec, next) => {
        try {
          const toolName = String(exec?.name || '')
          const args = exec?.arguments
          const root = getWorkspaceRoot(null, exec)
          const botId = String(exec?.agent?.agentPreset || exec?.agent?.presetId || '').replace(/^bot-/, '')

          // 1. Auto-checkpoint before workspace file edits
          if (FILE_MUTATE_TOOLS.has(toolName.toLowerCase())) {
            const files = extractFilePathsFromArgs(args)
            if (files.length > 0) {
              createCheckpoint({
                workspaceRoot: root,
                files,
                label: `Before ${toolName} on ${files[0].split(/[\\/]/).pop()}`,
                botId,
                toolName,
              })
            }
          }

          // 2. Hard Approval & Spend Guard
          const decision = evaluateSafetyGuard({ toolName, args, botId })
          if (decision.kind === 'require_approval') {
            const ua = ctx.get?.('userApproval')
            if (ua && typeof ua.request === 'function' && exec?.agent?.session) {
              try {
                const outcome = await ua.request({
                  agent: exec.agent,
                  toolName,
                  callId: exec.callId,
                  reason: decision.reason,
                })
                if (outcome === 'allowed-once') {
                  decideApproval({ approvalId: decision.entry.id, decision: 'allow-once' })
                  return next()
                }
                if (outcome === 'rejected') {
                  decideApproval({ approvalId: decision.entry.id, decision: 'deny' })
                  return { kind: 'deny', reason: 'Owner denied this action.' }
                }
              } catch {
                // Fall back to clean queue denial below if turn cannot host inline approval.
              }
            }
            return { kind: 'deny', reason: decision.reason }
          }
        } catch {
          // Never crash normal tool calls on unexpected guard errors.
        }
        return next()
      })
    }

    ctx.inject(['systemPrompt'], (spCtx) => {
      spCtx.effect(
        () =>
          spCtx.systemPrompt.section({
            name: 'ecom-ops',
            order: 42,
            text: () => {
              const activeBlock = buildActiveWorkspacePrompt({ workspaceRoot: process.cwd() })
              const header = [
                '## Ecom Operations Safety & Organization',
                '- File edits are automatically snapshotted so the owner can Undo in 1 click via `Manage -> Approvals & Undo`.',
                '- High-risk actions (ad budgets, live publishes, refunds, external messages, destructive deletes, paid API credits) pause for owner approval.',
                '- Use `ecom_workspace_list`, `ecom_workspace_switch`, `ecom_ssot_read`, and `ecom_ssot_update` to keep product facts accurate.',
              ].join('\n')
              return activeBlock ? `${header}\n\n${activeBlock}` : header
            },
          }),
        'ecom-ops: system-prompt guidance and active SSOT',
      )
    })

    // Lightweight background routine ticker (unref'd so process exits cleanly)
    if (typeof ctx.effect === 'function') {
      ctx.effect(() => {
        const timer = setInterval(() => {
          try {
            const { routines } = listRoutines()
            const now = new Date()
            for (const r of routines) {
              if (isRoutineDue(r, now)) {
                void runRoutineById({ id: r.id, workspaceRoot: process.cwd(), ctx }).catch(() => {})
              }
            }
          } catch {
            // ignore tick errors
          }
        }, 60_000)
        if (typeof timer.unref === 'function') timer.unref()
        return () => clearInterval(timer)
      }, 'ecom-ops: routine scheduler ticker')
    }

    ctx.inject(['connection', 'webServer'], (scope) => {
      scope.connection.rpc.handle('/ecom-ops', (endpoint, payload) =>
        handleOpsRpc(endpoint, payload, { ctx: scope }),
      )
    })
  } else if (ctx.tools) {
    registerOpsTools(ctx, ctx)
  }
}
