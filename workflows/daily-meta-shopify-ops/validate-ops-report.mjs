import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SECRET_PATTERNS = [
  { label: 'Shopify token', regex: /shpat_[A-Za-z0-9_]{10,}/ },
  { label: 'Meta token', regex: /EAA[A-Za-z0-9]{20,}/ },
  { label: 'API key', regex: /sk-[A-Za-z0-9_-]{16,}/ },
  { label: 'Bearer token', regex: /Bearer\s+[A-Za-z0-9._-]{16,}/ },
]

const PLACEHOLDER_REGEX = /\b(?:TBD|TODO|PLACEHOLDER|FIXME|NaN)\b|\{\{|\}\}/
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const WRITE_ACTIONS = new Set(['pause', 'enable', 'increase_budget', 'decrease_budget'])
const ALLOWED_ACTIONS = new Set(['pause', 'enable', 'increase_budget', 'decrease_budget', 'keep', 'review_creative'])
const ALLOWED_TARGET_TYPES = new Set(['campaign', 'adset', 'ad'])

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function scanPlaceholders(value, fieldPath, errors) {
  if (typeof value === 'string') {
    if (PLACEHOLDER_REGEX.test(value)) {
      errors.push(`Placeholder or NaN text found in ${fieldPath}: ${value.slice(0, 80)}`)
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanPlaceholders(item, `${fieldPath}[${idx}]`, errors))
    return
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      scanPlaceholders(v, fieldPath ? `${fieldPath}.${k}` : k, errors)
    }
  }
}

export function validateOpsReport(rawText) {
  const errors = []
  const warnings = []
  const text = String(rawText ?? '')

  if (!text.trim()) {
    return { ok: false, errors: ['Report file is empty.'], warnings, summary: null }
  }

  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(text)) {
      errors.push(`Possible leaked secret detected (${pat.label}). Remove credentials before saving or sharing.`)
    }
  }

  let data
  try {
    data = JSON.parse(text)
  } catch (err) {
    return {
      ok: false,
      errors: [`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`],
      warnings,
      summary: null,
    }
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['Report root must be a JSON object.'], warnings, summary: null }
  }

  const requiredTop = [
    'store',
    'dateWindow',
    'timezone',
    'currency',
    'shopify',
    'metaAds',
    'blended',
    'campaigns',
    'proposedActions',
    'generatedAt',
  ]
  for (const key of requiredTop) {
    if (!(key in data) || data[key] === null || data[key] === undefined) {
      errors.push(`Missing required top-level field: ${key}`)
    }
  }

  scanPlaceholders(data, '', errors)

  const shopify = data.shopify && typeof data.shopify === 'object' ? data.shopify : {}
  const metaAds = data.metaAds && typeof data.metaAds === 'object' ? data.metaAds : {}
  const blended = data.blended && typeof data.blended === 'object' ? data.blended : {}
  const campaigns = Array.isArray(data.campaigns) ? data.campaigns : []
  const proposedActions = Array.isArray(data.proposedActions) ? data.proposedActions : []

  if (!Array.isArray(data.campaigns)) errors.push('campaigns must be an array.')
  if (!Array.isArray(data.proposedActions)) errors.push('proposedActions must be an array.')

  const sStart = shopify.dateRange?.start
  const sEnd = shopify.dateRange?.end
  const mStart = metaAds.dateRange?.start
  const mEnd = metaAds.dateRange?.end
  if (!ISO_DATE_REGEX.test(String(sStart ?? '')) || !ISO_DATE_REGEX.test(String(sEnd ?? ''))) {
    errors.push('shopify.dateRange.start and end must be YYYY-MM-DD strings.')
  }
  if (!ISO_DATE_REGEX.test(String(mStart ?? '')) || !ISO_DATE_REGEX.test(String(mEnd ?? ''))) {
    errors.push('metaAds.dateRange.start and end must be YYYY-MM-DD strings.')
  }
  if (sStart && mStart && sStart !== mStart) {
    errors.push(`Date range start mismatch: shopify=${sStart} vs metaAds=${mStart}`)
  }
  if (sEnd && mEnd && sEnd !== mEnd) {
    errors.push(`Date range end mismatch: shopify=${sEnd} vs metaAds=${mEnd}`)
  }

  const numericNonNeg = [
    ['shopify.netSales', shopify.netSales],
    ['shopify.orders', shopify.orders],
    ['metaAds.totalSpend', metaAds.totalSpend],
    ['metaAds.purchases', metaAds.purchases],
    ['metaAds.purchaseValue', metaAds.purchaseValue],
  ]
  for (const [label, val] of numericNonNeg) {
    if (!isFiniteNumber(val) || val < 0) {
      errors.push(`${label} must be a non-negative finite number (got ${JSON.stringify(val)}).`)
    }
  }

  const tol = 0.02
  if (isFiniteNumber(metaAds.totalSpend) && metaAds.totalSpend > 0) {
    if (isFiniteNumber(shopify.netSales)) {
      const expectedMer = shopify.netSales / metaAds.totalSpend
      if (!isFiniteNumber(blended.mer) || Math.abs(blended.mer - expectedMer) > tol) {
        errors.push(`blended.mer mismatch: reported=${blended.mer}, expected=${expectedMer.toFixed(4)}`)
      }
    }
    if (isFiniteNumber(metaAds.purchaseValue)) {
      const expectedRoas = metaAds.purchaseValue / metaAds.totalSpend
      if (!isFiniteNumber(metaAds.reportedRoas) || Math.abs(metaAds.reportedRoas - expectedRoas) > tol) {
        errors.push(`metaAds.reportedRoas mismatch: reported=${metaAds.reportedRoas}, expected=${expectedRoas.toFixed(4)}`)
      }
    }
  }

  if (isFiniteNumber(metaAds.purchases) && metaAds.purchases > 0 && isFiniteNumber(metaAds.totalSpend)) {
    const expectedCpa = metaAds.totalSpend / metaAds.purchases
    if (!isFiniteNumber(metaAds.cpa) || Math.abs(metaAds.cpa - expectedCpa) > tol) {
      errors.push(`metaAds.cpa mismatch: reported=${metaAds.cpa}, expected=${expectedCpa.toFixed(4)}`)
    }
  }

  if (isFiniteNumber(shopify.orders) && shopify.orders > 0 && isFiniteNumber(shopify.netSales)) {
    const expectedAov = shopify.netSales / shopify.orders
    if (!isFiniteNumber(shopify.aov) || Math.abs(shopify.aov - expectedAov) > tol) {
      errors.push(`shopify.aov mismatch: reported=${shopify.aov}, expected=${expectedAov.toFixed(4)}`)
    }
  }

  let campaignSpendSum = 0
  campaigns.forEach((c, idx) => {
    if (!c || typeof c !== 'object') {
      errors.push(`campaigns[${idx}] must be an object.`)
      return
    }
    for (const k of ['id', 'name', 'status']) {
      if (!c[k] || typeof c[k] !== 'string') {
        errors.push(`campaigns[${idx}].${k} must be a non-empty string.`)
      }
    }
    if (!isFiniteNumber(c.spend) || c.spend < 0) {
      errors.push(`campaigns[${idx}].spend must be a non-negative finite number.`)
    } else {
      campaignSpendSum += c.spend
    }
  })

  if (isFiniteNumber(metaAds.totalSpend) && metaAds.totalSpend > 0 && campaigns.length > 0) {
    const diff = Math.abs(campaignSpendSum - metaAds.totalSpend)
    const allowedDiff = Math.max(1.0, metaAds.totalSpend * 0.05)
    if (diff > allowedDiff) {
      errors.push(
        `Campaign spend sum (${campaignSpendSum.toFixed(2)}) differs from metaAds.totalSpend (${metaAds.totalSpend.toFixed(2)}) by ${diff.toFixed(2)} (possible dropped pagination page).`,
      )
    }
  } else if (isFiniteNumber(metaAds.totalSpend) && metaAds.totalSpend > 0 && campaigns.length === 0) {
    warnings.push('metaAds.totalSpend > 0 but campaigns array is empty.')
  }

  proposedActions.forEach((act, idx) => {
    if (!act || typeof act !== 'object') {
      errors.push(`proposedActions[${idx}] must be an object.`)
      return
    }
    if (!ALLOWED_TARGET_TYPES.has(act.targetType)) {
      errors.push(`proposedActions[${idx}].targetType must be campaign, adset, or ad.`)
    }
    for (const k of ['targetId', 'targetName', 'reason']) {
      if (!act[k] || typeof act[k] !== 'string') {
        errors.push(`proposedActions[${idx}].${k} must be a non-empty string.`)
      }
    }
    if (!ALLOWED_ACTIONS.has(act.action)) {
      errors.push(`proposedActions[${idx}].action is invalid: ${JSON.stringify(act.action)}`)
    }
    if (!('currentValue' in act) || !('proposedValue' in act)) {
      errors.push(`proposedActions[${idx}] must include currentValue and proposedValue.`)
    }
    if (WRITE_ACTIONS.has(act.action) && act.requiresApproval !== true) {
      errors.push(`proposedActions[${idx}] (${act.action}) performs a live write and must set requiresApproval: true.`)
    }
  })

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      store: data.store ?? null,
      dateWindow: data.dateWindow ?? null,
      netSales: shopify.netSales ?? null,
      totalSpend: metaAds.totalSpend ?? null,
      mer: blended.mer ?? null,
      campaignsCount: campaigns.length,
      proposedActionsCount: proposedActions.length,
    },
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const target = process.argv[2]
  if (!target) {
    console.error('Usage: node workflows/daily-meta-shopify-ops/validate-ops-report.mjs <path-to-report.json>')
    process.exit(1)
  }
  const absPath = path.resolve(target)
  if (!fs.existsSync(absPath)) {
    console.error(`FAIL: File not found: ${absPath}`)
    process.exit(1)
  }
  const result = validateOpsReport(fs.readFileSync(absPath, 'utf8'))
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
