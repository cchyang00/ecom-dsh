import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SECRET_PATTERNS = [
  { label: 'Meta token', regex: /EAA[A-Za-z0-9]{20,}/ },
  { label: 'Shopify token', regex: /shpat_[A-Za-z0-9_]{10,}/ },
  { label: 'API key', regex: /sk-[A-Za-z0-9_-]{16,}/ },
  { label: 'Google API key', regex: /AIza[0-9A-Za-z_-]{20,}/ },
  { label: 'Bearer token', regex: /Bearer\s+[A-Za-z0-9._-]{16,}/ },
  { label: 'Session token query', regex: /\?token=/i },
]

const PLACEHOLDER_REGEX = /\b(?:TBD|TODO|PLACEHOLDER|FIXME|NaN)\b|\{\{|\}\}/
const DASH_REGEX = /[\u2013\u2014]/
const WRITE_ACTIONS = new Set(['pause', 'enable', 'increase_budget', 'decrease_budget'])
const REQUIRED_COLUMNS = [
  'Spend',
  'Sales',
  'ROAS',
  'CPA',
  'CPM',
  'oCTR',
  'oCPC',
  'Hook',
  'Hold',
  'Watch',
  'ATC%',
  'CVR',
  'AOV',
  'Freq',
]

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function scanSecrets(text, label, errors) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) {
      errors.push(`Possible leaked secret in ${label} (${pat.label}).`)
    }
  }
}

function scanStringValues(value, fieldPath, errors) {
  if (typeof value === 'string') {
    const ph = value.match(PLACEHOLDER_REGEX)
    if (ph) {
      errors.push(`Placeholder or NaN found in evaluation.json (${fieldPath}): ${ph[0]}`)
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanStringValues(item, `${fieldPath}[${idx}]`, errors))
    return
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      scanStringValues(v, fieldPath ? `${fieldPath}.${k}` : k, errors)
    }
  }
}

function scanText(text, label, errors, checkDashes = false) {
  const s = String(text ?? '')
  scanSecrets(s, label, errors)
  const ph = s.match(PLACEHOLDER_REGEX)
  if (ph) {
    errors.push(`Placeholder or NaN found in ${label}: ${ph[0]}`)
  }
  if (checkDashes && DASH_REGEX.test(s)) {
    errors.push(`${label} contains forbidden em dash or en dash characters.`)
  }
}

function verifyWindowMath(winName, win, errors, warnings) {
  if (!win || typeof win !== 'object' || !win.totals || typeof win.totals !== 'object') {
    errors.push(`Missing windows.${winName}.totals in evaluation.json.`)
    return
  }
  const t = win.totals
  const tol = 0.03
  if (isFiniteNum(t.spend) && t.spend > 0) {
    const expRoas = t.purchaseValue / t.spend
    if (!isFiniteNum(t.roas) || Math.abs(t.roas - expRoas) > tol) {
      errors.push(`windows.${winName}.totals.roas mismatch: got ${t.roas}, expected ${expRoas.toFixed(4)}`)
    }
  }
  if (isFiniteNum(t.purchases) && t.purchases > 0) {
    const expCpa = t.spend / t.purchases
    if (!isFiniteNum(t.cpa) || Math.abs(t.cpa - expCpa) > tol) {
      errors.push(`windows.${winName}.totals.cpa mismatch: got ${t.cpa}, expected ${expCpa.toFixed(4)}`)
    }
    const expAov = t.purchaseValue / t.purchases
    if (!isFiniteNum(t.aov) || Math.abs(t.aov - expAov) > tol) {
      errors.push(`windows.${winName}.totals.aov mismatch: got ${t.aov}, expected ${expAov.toFixed(4)}`)
    }
  }
  if (isFiniteNum(t.outboundClicks) && t.outboundClicks > 0) {
    const expOcpc = t.spend / t.outboundClicks
    if (!isFiniteNum(t.outboundCpc) || Math.abs(t.outboundCpc - expOcpc) > tol) {
      errors.push(`windows.${winName}.totals.outboundCpc mismatch: got ${t.outboundCpc}, expected ${expOcpc.toFixed(4)}`)
    }
    const expCvr = (t.purchases / t.outboundClicks) * 100
    if (!isFiniteNum(t.cvr) || Math.abs(t.cvr - expCvr) > tol) {
      errors.push(`windows.${winName}.totals.cvr mismatch: got ${t.cvr}, expected ${expCvr.toFixed(4)}`)
    }
  }
  if (Number(win.campaignsCount || 0) > 0 && isFiniteNum(t.spend) && t.spend > 0 && isFiniteNum(win.campaignSpendSum)) {
    const diff = Math.abs(win.campaignSpendSum - t.spend)
    const limit = Math.max(1.0, t.spend * 0.05)
    if (diff > limit) {
      errors.push(
        `windows.${winName} campaign spend sum (${win.campaignSpendSum.toFixed(2)}) differs from totals.spend (${t.spend.toFixed(2)}) by ${diff.toFixed(2)} (possible dropped pagination page).`,
      )
    }
  } else if (Number(win.campaignsCount || 0) === 0 && isFiniteNum(t.spend) && t.spend > 0) {
    warnings.push(`windows.${winName} has spend > 0 but campaignsCount is 0.`)
  }
}

export function validateMetaEval({
  dirPath = '',
  evaluationJsonText = '',
  scorecardMarkdown = '',
} = {}) {
  const errors = []
  const warnings = []

  const evalText = String(evaluationJsonText ?? '')
  const mdText = String(scorecardMarkdown ?? '')

  if (!evalText.trim()) {
    errors.push('evaluation.json is missing or empty.')
  } else {
    scanSecrets(evalText, 'evaluation.json', errors)
  }

  if (!mdText.trim()) {
    errors.push('scorecard.md is missing or empty.')
  } else {
    scanText(mdText, 'scorecard.md', errors, true)
    for (const col of REQUIRED_COLUMNS) {
      if (!mdText.includes(col)) {
        errors.push(`scorecard.md is missing required 14-metric column label: ${col}`)
      }
    }
  }

  let data = null
  if (evalText.trim()) {
    try {
      data = JSON.parse(evalText)
    } catch (err) {
      errors.push(`evaluation.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (data && (typeof data !== 'object' || Array.isArray(data))) {
    errors.push('evaluation.json root must be an object.')
  } else if (data) {
    scanStringValues(data, '', errors)
    if (data.integrity?.hasTodayWindow !== true) {
      errors.push('Mandatory Today window is missing (integrity.hasTodayWindow must be true).')
    }
    if (data.integrity?.hasLast3dWindow !== true) {
      errors.push('Mandatory Last 3 Days window is missing (integrity.hasLast3dWindow must be true).')
    }
    verifyWindowMath('today', data.windows?.today, errors, warnings)
    verifyWindowMath('last3d', data.windows?.last3d, errors, warnings)

    if (data.blended && isFiniteNum(data.blended.netSales) && isFiniteNum(data.blended.metaSpendLast3d) && data.blended.metaSpendLast3d > 0) {
      const expMer = data.blended.netSales / data.blended.metaSpendLast3d
      if (!isFiniteNum(data.blended.mer) || Math.abs(data.blended.mer - expMer) > 0.03) {
        errors.push(`blended.mer mismatch: got ${data.blended.mer}, expected ${expMer.toFixed(4)}`)
      }
    }

    if (data.integrity?.todayTruncated || data.integrity?.last3dTruncated) {
      warnings.push('One or more Meta API pulls reported truncated=true; verify pagination limits.')
    }

    const actions = Array.isArray(data.proposedActions) ? data.proposedActions : []
    actions.forEach((act, idx) => {
      if (!act || typeof act !== 'object') {
        errors.push(`proposedActions[${idx}] must be an object.`)
        return
      }
      if (WRITE_ACTIONS.has(act.action) && act.requiresApproval !== true) {
        errors.push(`proposedActions[${idx}] (${act.action}) performs a live write and must set requiresApproval: true.`)
      }
    })
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      dir: dirPath || null,
      accountName: data?.accountName ?? null,
      date: data?.date ?? null,
      campaignsCount: Array.isArray(data?.campaigns) ? data.campaigns.length : 0,
      adsCount: Array.isArray(data?.ads) ? data.ads.length : 0,
      proposedActionsCount: Array.isArray(data?.proposedActions) ? data.proposedActions.length : 0,
      spendLast3d: data?.windows?.last3d?.totals?.spend ?? null,
      spendToday: data?.windows?.today?.totals?.spend ?? null,
    },
  }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const target = process.argv[2]
  if (!target) {
    console.error('Usage: node workflows/meta-ads-evaluate/validate-meta-eval.mjs <outputs-dir>')
    process.exit(1)
  }
  const absDir = path.resolve(target)
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    console.error(`FAIL: Directory not found: ${absDir}`)
    process.exit(1)
  }
  const evalPath = path.join(absDir, 'evaluation.json')
  const mdPath = path.join(absDir, 'scorecard.md')
  const evaluationJsonText = fs.existsSync(evalPath) ? fs.readFileSync(evalPath, 'utf8') : ''
  const scorecardMarkdown = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : ''
  const result = validateMetaEval({ dirPath: absDir, evaluationJsonText, scorecardMarkdown })
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
