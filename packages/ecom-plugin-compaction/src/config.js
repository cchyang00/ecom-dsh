import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const PRUNE_MARKER_CHARS = 39

export const COMPACTION_PRESETS = Object.freeze({
  sharp: Object.freeze({
    preset: 'sharp',
    label: 'Sharp',
    summary: '35% or 350k cap',
    description: 'Best intelligence on long tasks with tight pruning.',
    enabled: true,
    thresholdRatio: 0.35,
    maxContextTokens: 350_000,
    headroomTokens: 32_768,
    retainTail: true,
    retainRatio: 0.12,
    proactivePrune: true,
    pruneKeepRecentTurns: 2,
    pruneThresholdChars: 6_144,
    pruneHeadChars: 3_072,
    pruneTailChars: 1_024,
    dedupeStaleReads: true,
  }),
  balanced: Object.freeze({
    preset: 'balanced',
    label: 'Balanced',
    summary: '55% or 500k cap',
    description: 'Solid mix of raw history and crisp recall.',
    enabled: true,
    thresholdRatio: 0.55,
    maxContextTokens: 500_000,
    headroomTokens: 32_768,
    retainTail: true,
    retainRatio: 0.16,
    proactivePrune: true,
    pruneKeepRecentTurns: 3,
    pruneThresholdChars: 8_192,
    pruneHeadChars: 4_096,
    pruneTailChars: 1_024,
    dedupeStaleReads: true,
  }),
  long: Object.freeze({
    preset: 'long',
    label: 'Long Runway',
    summary: '75% or 750k cap',
    description: 'Keeps longer raw traces before compacting.',
    enabled: true,
    thresholdRatio: 0.75,
    maxContextTokens: 750_000,
    headroomTokens: 32_768,
    retainTail: true,
    retainRatio: 0.16,
    proactivePrune: true,
    pruneKeepRecentTurns: 4,
    pruneThresholdChars: 12_288,
    pruneHeadChars: 6_144,
    pruneTailChars: 2_048,
    dedupeStaleReads: true,
  }),
  stock: Object.freeze({
    preset: 'stock',
    label: 'Stock DSH',
    summary: '90% default',
    description: 'Turns off early compaction and proactive pruning.',
    enabled: false,
    thresholdRatio: 0.9,
    maxContextTokens: 0,
    headroomTokens: 32_768,
    retainTail: false,
    retainRatio: 0.16,
    proactivePrune: false,
    pruneKeepRecentTurns: 2,
    pruneThresholdChars: 8_192,
    pruneHeadChars: 4_096,
    pruneTailChars: 1_024,
    dedupeStaleReads: false,
  }),
})

export function getCompactionConfigPath(override) {
  if (override && String(override).trim()) return path.resolve(String(override).trim())
  const envPath = String(process.env.ECOM_COMPACTION_CONFIG_FILE || '').trim()
  if (envPath) return path.resolve(envPath)
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(dshHome, 'ecom-compaction', 'config.json')
}

export function normalizeCompactionConfig(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {}
  const presetKey =
    typeof input.preset === 'string' && Object.prototype.hasOwnProperty.call(COMPACTION_PRESETS, input.preset)
      ? input.preset
      : 'sharp'
  const base = COMPACTION_PRESETS[presetKey]

  const thresholdRatioRaw = Number(input.thresholdRatio ?? base.thresholdRatio)
  const thresholdRatio = Number.isFinite(thresholdRatioRaw)
    ? Math.max(0.15, Math.min(0.95, Number(thresholdRatioRaw.toFixed(2))))
    : base.thresholdRatio

  const maxContextRaw = Number(input.maxContextTokens ?? base.maxContextTokens)
  const maxContextTokens =
    Number.isFinite(maxContextRaw) && maxContextRaw > 0
      ? Math.max(32_000, Math.min(2_000_000, Math.round(maxContextRaw)))
      : 0

  const headroomRaw = Number(input.headroomTokens ?? base.headroomTokens)
  const headroomTokens = Number.isFinite(headroomRaw)
    ? Math.max(4_096, Math.min(256_000, Math.round(headroomRaw)))
    : base.headroomTokens

  const retainRatioRaw = Number(input.retainRatio ?? base.retainRatio)
  const maxRetain = Math.max(0.05, Number((thresholdRatio - 0.05).toFixed(2)))
  const retainRatio = Number.isFinite(retainRatioRaw)
    ? Math.max(0.05, Math.min(maxRetain, Number(retainRatioRaw.toFixed(2))))
    : Math.min(base.retainRatio, maxRetain)

  const keepTurnsRaw = Number(input.pruneKeepRecentTurns ?? base.pruneKeepRecentTurns)
  const pruneKeepRecentTurns = Number.isFinite(keepTurnsRaw)
    ? Math.max(1, Math.min(12, Math.round(keepTurnsRaw)))
    : base.pruneKeepRecentTurns

  const thresholdCharsRaw = Number(input.pruneThresholdChars ?? base.pruneThresholdChars)
  const pruneThresholdChars = Number.isFinite(thresholdCharsRaw)
    ? Math.max(1_024, Math.min(64_000, Math.round(thresholdCharsRaw)))
    : base.pruneThresholdChars

  let pruneHeadChars = Number(input.pruneHeadChars ?? base.pruneHeadChars)
  let pruneTailChars = Number(input.pruneTailChars ?? base.pruneTailChars)
  if (!Number.isFinite(pruneHeadChars) || pruneHeadChars < 256) pruneHeadChars = Math.floor(pruneThresholdChars * 0.5)
  if (!Number.isFinite(pruneTailChars) || pruneTailChars < 128) pruneTailChars = Math.floor(pruneThresholdChars * 0.16)
  pruneHeadChars = Math.round(pruneHeadChars)
  pruneTailChars = Math.round(pruneTailChars)

  const minGap = PRUNE_MARKER_CHARS + 16
  if (pruneHeadChars + pruneTailChars + minGap > pruneThresholdChars) {
    const budget = Math.max(256, pruneThresholdChars - minGap)
    pruneHeadChars = Math.floor(budget * 0.72)
    pruneTailChars = Math.max(0, budget - pruneHeadChars)
  }

  return {
    preset:
      input.preset === 'custom'
        ? 'custom'
        : presetKey,
    enabled: input.enabled === undefined ? base.enabled : Boolean(input.enabled),
    thresholdRatio,
    maxContextTokens,
    headroomTokens,
    retainTail: input.retainTail === undefined ? base.retainTail : Boolean(input.retainTail),
    retainRatio,
    proactivePrune: input.proactivePrune === undefined ? base.proactivePrune : Boolean(input.proactivePrune),
    pruneKeepRecentTurns,
    pruneThresholdChars,
    pruneHeadChars,
    pruneTailChars,
    dedupeStaleReads: input.dedupeStaleReads === undefined ? base.dedupeStaleReads : Boolean(input.dedupeStaleReads),
  }
}

export function loadCompactionConfig({ configFile } = {}) {
  const filePath = getCompactionConfigPath(configFile)
  try {
    if (!fs.existsSync(filePath)) {
      return normalizeCompactionConfig(COMPACTION_PRESETS.sharp)
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return normalizeCompactionConfig(parsed)
  } catch {
    return normalizeCompactionConfig(COMPACTION_PRESETS.sharp)
  }
}

export function saveCompactionConfig(nextConfig, { configFile } = {}) {
  const filePath = getCompactionConfigPath(configFile)
  const normalized = normalizeCompactionConfig(nextConfig)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(normalized, null, 2) + '\n', 'utf8')
  return normalized
}
