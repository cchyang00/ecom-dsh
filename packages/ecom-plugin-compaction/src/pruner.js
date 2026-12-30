export const PRUNE_MARKER = '\n\n[... tool result middle pruned ...]\n\n'

const READ_ONLY_TOOLS = new Set([
  'read_file',
  'fs_read',
  'view_file',
  'read',
  'glob',
  'grep',
  'list_dir',
  'fs_list',
  'find_files',
])

const MIN_FOLD_CHARS = 400

function measureTextChars(blocks) {
  if (!Array.isArray(blocks)) return 0
  let total = 0
  for (const b of blocks) {
    if (b && b.type === 'text' && typeof b.text === 'string') {
      total += Array.from(b.text).length
    }
  }
  return total
}

export function pruneTextMiddle(text, { thresholdChars, headChars, tailChars }) {
  const points = Array.from(String(text ?? ''))
  if (points.length <= thresholdChars) return null
  const safeHead = Math.max(0, Math.min(headChars, points.length))
  const safeTail = Math.max(0, Math.min(tailChars, Math.max(0, points.length - safeHead)))
  const markerLen = Array.from(PRUNE_MARKER).length
  if (safeHead + markerLen + safeTail >= points.length) return null
  return points.slice(0, safeHead).join('') + PRUNE_MARKER + points.slice(points.length - safeTail).join('')
}

function pruneContentBlocks(blocks, limits) {
  if (!Array.isArray(blocks)) return null
  const totalChars = measureTextChars(blocks)
  if (totalChars <= limits.thresholdChars) return null

  const removedStart = limits.headChars
  const removedEnd = totalChars - limits.tailChars
  const next = []
  let consumed = 0
  let inserted = false

  for (const block of blocks) {
    if (!block || block.type !== 'text' || typeof block.text !== 'string') {
      next.push(block)
      continue
    }
    const points = Array.from(block.text)
    const start = consumed
    const end = start + points.length
    const headEnd = Math.min(points.length, Math.max(0, removedStart - start))
    const tailStart = Math.min(points.length, Math.max(0, removedEnd - start))
    const marker = start < removedEnd && end > removedStart && !inserted ? PRUNE_MARKER : ''
    if (marker.length > 0) inserted = true
    const text = points.slice(0, headEnd).join('') + marker + points.slice(tailStart).join('')
    if (text.length > 0) {
      next.push({ ...block, text })
    }
    consumed = end
  }

  if (!inserted) return null
  const afterChars = measureTextChars(next)
  if (afterChars >= totalChars || afterChars > limits.thresholdChars) return null
  return next
}

function normalizeReadKey(toolName, rawArgs) {
  const lower = String(toolName || '').trim().toLowerCase()
  if (!READ_ONLY_TOOLS.has(lower)) return ''
  let argsObj = null
  if (typeof rawArgs === 'string') {
    try {
      argsObj = JSON.parse(rawArgs)
    } catch {
      argsObj = null
    }
  } else if (rawArgs && typeof rawArgs === 'object') {
    argsObj = rawArgs
  }
  if (!argsObj || typeof argsObj !== 'object') return ''
  const target =
    argsObj.path ||
    argsObj.Path ||
    argsObj.file_path ||
    argsObj.filePath ||
    argsObj.pattern ||
    argsObj.query ||
    argsObj.directory ||
    argsObj.dir ||
    ''
  if (!target || typeof target !== 'string') return ''
  const start = argsObj.StartLine ?? argsObj.startLine ?? argsObj.offset ?? ''
  const end = argsObj.EndLine ?? argsObj.endLine ?? argsObj.limit ?? ''
  return `${lower}::${target.trim()}::${String(start)}::${String(end)}`
}

export function computeProtectedStartIndex(session, keepRecentTurns = 2) {
  const nodes = session?.surface?.nodes
  if (!Array.isArray(nodes) || nodes.length === 0) return 0
  const targetTurns = Math.max(1, Math.round(Number(keepRecentTurns) || 2))
  let assistantSeen = 0
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const evt = session.eventAt(nodes[i])
    if (evt?.type === 'assistant/message') {
      assistantSeen += 1
      if (assistantSeen >= targetTurns) {
        return i
      }
    }
  }
  return 0
}

export function computeEffectiveThresholdTokens(contextWindow, config) {
  const windowTokens = Number(contextWindow)
  if (!Number.isFinite(windowTokens) || windowTokens <= 0) return null
  const ratioCap = Math.floor(windowTokens * (config.thresholdRatio || 0.35))
  const hardCap = config.maxContextTokens > 0 ? config.maxContextTokens : Infinity
  const headroomCap = Math.max(8_192, windowTokens - (config.headroomTokens || 32_768))
  const raw = Math.min(ratioCap, hardCap, headroomCap)
  const floor = Math.min(24_000, Math.floor(windowTokens * 0.5))
  return Math.max(floor, raw)
}

function estimateSavedTokens(tokenMeter, beforeMsg, afterMsg, charsSaved) {
  if (tokenMeter && typeof tokenMeter.estimateMessage === 'function') {
    const delta = tokenMeter.estimateMessage(beforeMsg) - tokenMeter.estimateMessage(afterMsg)
    if (Number.isFinite(delta) && delta > 0) return delta
  }
  return Math.max(1, Math.round(charsSaved / 4))
}

function replaceToolResultNode(session, tokenMeter, seq, event, original, nextContent) {
  const nextMessage = Object.freeze({ ...original, content: nextContent })
  const shadowedTokenCount =
    tokenMeter && typeof tokenMeter.estimateMessage === 'function'
      ? tokenMeter.estimateMessage(original)
      : Math.max(1, Math.round(measureTextChars(original.content) / 4))

  session.append('compaction/prune', {
    shadowedRange: { start: seq, end: seq },
    shadowedSeqs: [seq],
    shadowedTokenCount,
  })
  session.append(
    'tool/result',
    {
      ...event.data,
      message: nextMessage,
    },
    {
      surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq },
      sourceEventSeqs: [seq],
    },
  )
  return nextMessage
}

export function runProactivePrunePass(session, tokenMeter, config) {
  const result = {
    prunedCount: 0,
    dedupedCount: 0,
    charsSaved: 0,
    estimatedTokensSaved: 0,
  }
  if (!session?.surface?.nodes || (!config?.proactivePrune && !config?.dedupeStaleReads)) {
    return result
  }

  const protectedStartIdx = computeProtectedStartIndex(session, config.pruneKeepRecentTurns)
  if (protectedStartIdx <= 0) {
    return result
  }

  const nodes = [...session.surface.nodes]

  // Map tool callId -> { name, readKey } across the entire surface so duplicate reads are accurate.
  const callMeta = new Map()
  const latestResultSeqByKey = new Map()

  for (let i = 0; i < nodes.length; i += 1) {
    const seq = nodes[i]
    const evt = session.eventAt(seq)
    if (!evt) continue
    if (evt.type === 'assistant/message') {
      const msg = session.deriveEventMessage(evt)
      if (!msg || !Array.isArray(msg.content)) continue
      for (const block of msg.content) {
        if (block && block.type === 'tool-call' && block.id) {
          const readKey = normalizeReadKey(block.name, block.arguments)
          callMeta.set(block.id, { name: block.name || 'tool', readKey })
        }
      }
    } else if (evt.type === 'tool/result') {
      const callId = evt.data?.message?.source?.callId
      const meta = callId ? callMeta.get(callId) : null
      if (meta && meta.readKey && evt.data?.message?.isError !== true) {
        latestResultSeqByKey.set(meta.readKey, seq)
      }
    }
  }

  const limits = {
    thresholdChars: config.pruneThresholdChars || 6_144,
    headChars: config.pruneHeadChars || 3_072,
    tailChars: config.pruneTailChars || 1_024,
  }

  for (let i = 0; i < protectedStartIdx; i += 1) {
    const seq = nodes[i]
    const evt = session.eventAt(seq)
    if (evt?.type !== 'tool/result') continue

    const original = session.deriveEventMessage(evt)
    if (!original || !Array.isArray(original.content)) continue

    const charsBefore = measureTextChars(original.content)
    if (charsBefore <= 0) continue

    // 1. Fold older superseded read-only tool results first.
    if (config.dedupeStaleReads && charsBefore >= MIN_FOLD_CHARS && original.isError !== true) {
      const callId = evt.data?.message?.source?.callId
      const meta = callId ? callMeta.get(callId) : null
      if (meta && meta.readKey) {
        const newestSeq = latestResultSeqByKey.get(meta.readKey)
        if (newestSeq !== undefined && newestSeq !== seq) {
          const stub = `[Superseded by newer ${meta.name} result at seq #${newestSeq}]`
          const nextContent = [{ type: 'text', text: stub }]
          const charsAfter = Array.from(stub).length
          if (charsAfter < charsBefore) {
            const nextMessage = replaceToolResultNode(session, tokenMeter, seq, evt, original, nextContent)
            result.dedupedCount += 1
            result.charsSaved += charsBefore - charsAfter
            result.estimatedTokensSaved += estimateSavedTokens(tokenMeter, original, nextMessage, charsBefore - charsAfter)
            continue
          }
        }
      }
    }

    // 2. Micro-prune oversized older tool results (head + tail preserved).
    if (config.proactivePrune && charsBefore > limits.thresholdChars) {
      const nextContent = pruneContentBlocks(original.content, limits)
      if (!nextContent) continue
      const charsAfter = measureTextChars(nextContent)
      const nextMessage = replaceToolResultNode(session, tokenMeter, seq, evt, original, nextContent)
      result.prunedCount += 1
      result.charsSaved += charsBefore - charsAfter
      result.estimatedTokensSaved += estimateSavedTokens(tokenMeter, original, nextMessage, charsBefore - charsAfter)
    }
  }

  return result
}

export function isToolPairingBalancedAfter(session, targetSeq) {
  const nodes = session?.surface?.nodes
  if (!Array.isArray(nodes) || nodes.length === 0) return true
  const endIdx = nodes.indexOf(targetSeq)
  if (endIdx < 0) return false
  const openCallIds = new Set()
  for (let i = 0; i <= endIdx; i += 1) {
    const evt = session.eventAt(nodes[i])
    if (!evt) continue
    if (evt.type === 'assistant/message') {
      const msg = session.deriveEventMessage(evt)
      if (!msg || !Array.isArray(msg.content)) continue
      for (const block of msg.content) {
        if (block && block.type === 'tool-call' && block.id) {
          openCallIds.add(block.id)
        }
      }
    } else if (evt.type === 'tool/result') {
      const callId = evt.data?.message?.source?.callId || session.deriveEventMessage(evt)?.toolCallId
      if (callId) {
        openCallIds.delete(callId)
      }
    }
  }
  return openCallIds.size === 0
}

export function selectEarlyCompactRange(
  session,
  measurement,
  retainTokens,
  isBalancedAfter = isToolPairingBalancedAfter,
) {
  const nodes = session?.surface?.nodes
  const priced = measurement?.nodes
  if (!Array.isArray(nodes) || !Array.isArray(priced) || nodes.length === 0 || nodes.length !== priced.length) {
    return null
  }
  const head = session.eventAt(nodes[0])
  const firstIdx = head?.type === 'system/message' ? 1 : 0

  let keepFromIdx = nodes.length
  let retained = 0

  // Always protect the trailing unread assistant tool-call step (if any).
  const lastAssistantIdx = nodes.findLastIndex((seq) => session.eventAt(seq)?.type === 'assistant/message')
  const lastResultIdx = nodes.findLastIndex((seq) => session.eventAt(seq)?.type === 'tool/result')
  const unreadIdx =
    lastAssistantIdx >= 0 && lastResultIdx > lastAssistantIdx && (!isBalancedAfter || isBalancedAfter(session, nodes[lastResultIdx]))
      ? lastAssistantIdx
      : nodes.length

  while (keepFromIdx > firstIdx && (keepFromIdx > unreadIdx || retained < retainTokens)) {
    keepFromIdx -= 1
    retained += priced[keepFromIdx]?.tokens || 0
  }

  while (keepFromIdx > firstIdx) {
    const candidateSeq = nodes[keepFromIdx - 1]
    const evt = session.eventAt(candidateSeq)
    const isGoodEnd = evt?.type === 'assistant/message' || evt?.type === 'tool/result'
    const balanced = typeof isBalancedAfter === 'function' ? isBalancedAfter(session, candidateSeq) : true
    if (isGoodEnd && balanced) break
    keepFromIdx -= 1
  }

  if (keepFromIdx <= firstIdx) return null
  const rangeTokens = priced.slice(firstIdx, keepFromIdx).reduce((sum, n) => sum + (n?.tokens || 0), 0)
  return {
    start: nodes[firstIdx],
    end: nodes[keepFromIdx - 1],
    tokens: rangeTokens,
    nodeCount: keepFromIdx - firstIdx,
  }
}
