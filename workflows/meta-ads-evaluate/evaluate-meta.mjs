import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const PURCHASE_TYPES = ['omni_purchase', 'purchase', 'offsite_conversion.fb_pixel_purchase', 'onsite_web_purchase']
const ATC_TYPES = ['omni_add_to_cart', 'add_to_cart', 'offsite_conversion.fb_pixel_add_to_cart', 'onsite_web_add_to_cart']
const IC_TYPES = ['omni_initiated_checkout', 'initiate_checkout', 'offsite_conversion.fb_pixel_initiate_checkout', 'onsite_web_initiate_checkout']
const LPV_TYPES = ['landing_page_view', 'omni_landing_page_view']
const VIDEO_3S_TYPES = ['video_view']

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const round2 = (v) => Number(num(v).toFixed(2))
const ratio = (part, whole, scale = 1) => (num(whole) > 0 ? round2((num(part) / num(whole)) * scale) : 0)
const present = (v) => v !== undefined && v !== null && v !== ''

function actionValue(list, types) {
  const arr = Array.isArray(list) ? list : []
  for (const t of types) {
    const hit = arr.find((a) => a && a.action_type === t)
    if (hit) return num(hit.value)
  }
  return 0
}

function statValue(field, actionType) {
  if (Array.isArray(field)) {
    if (!field.length) return null
    const hit = field.find((a) => a && a.action_type === actionType) || field[0]
    return num(hit?.value)
  }
  return present(field) ? num(field) : null
}

function emptyMetrics() {
  return {
    spend: 0,
    impressions: 0,
    clicks: 0,
    outboundClicks: 0,
    lpv: 0,
    atc: 0,
    ic: 0,
    purchases: 0,
    purchaseValue: 0,
    reach: 0,
    frequency: 0,
    cpm: 0,
    outboundCtr: 0,
    outboundCpc: 0,
    video3s: 0,
    thruplays: 0,
    avgWatchSec: 0,
    hookRate: 0,
    holdRate: 0,
    atcRate: 0,
    cvr: 0,
    roas: 0,
    cpa: 0,
    aov: 0,
  }
}

export function parseMetaInsightRow(ins) {
  if (!ins || typeof ins !== 'object') return emptyMetrics()

  const row = Array.isArray(ins.data) ? ins.data[0] : ins
  if (!row || typeof row !== 'object') return emptyMetrics()

  // Support already-parsed metrics objects (from meta-ads CLI or normalized Composio pulls).
  const isParsed =
    !Array.isArray(row.actions) &&
    !Array.isArray(row.action_values) &&
    ('purchaseValue' in row || 'outboundClicks' in row || 'hookRate' in row || 'atcRate' in row)

  if (isParsed) {
    const spend = round2(row.spend)
    const impressions = num(row.impressions)
    const clicks = num(row.clicks)
    const outboundClicks = num(row.outboundClicks ?? row.outbound_clicks ?? 0)
    const lpv = num(row.lpv)
    const atc = num(row.atc)
    const ic = num(row.ic)
    const purchases = num(row.purchases)
    const purchaseValue = round2(row.purchaseValue ?? row.purchase_value ?? 0)
    const reach = num(row.reach)
    const video3s = num(row.video3s)
    const thruplays = num(row.thruplays)
    const avgWatchSec = round2(row.avgWatchSec ?? row.avg_watch_sec ?? 0)
    const frequency = present(row.frequency) && num(row.frequency) > 0 ? round2(row.frequency) : ratio(impressions, reach)
    const cpm = present(row.cpm) && num(row.cpm) > 0 ? round2(row.cpm) : ratio(spend, impressions, 1000)
    const outboundCtr =
      present(row.outboundCtr) && num(row.outboundCtr) > 0
        ? round2(row.outboundCtr)
        : ratio(outboundClicks, impressions, 100)
    const outboundCpc =
      present(row.outboundCpc) && num(row.outboundCpc) > 0
        ? round2(row.outboundCpc)
        : ratio(spend, outboundClicks)
    const hookRate =
      present(row.hookRate) && num(row.hookRate) > 0 ? round2(row.hookRate) : ratio(video3s, impressions, 100)
    const holdRate =
      present(row.holdRate) && num(row.holdRate) > 0 ? round2(row.holdRate) : ratio(thruplays, impressions, 100)
    const atcRate =
      present(row.atcRate) && num(row.atcRate) > 0 ? round2(row.atcRate) : ratio(atc, outboundClicks, 100)
    const cvr =
      present(row.cvr) && num(row.cvr) > 0 ? round2(row.cvr) : ratio(purchases, outboundClicks, 100)
    return {
      spend,
      impressions,
      clicks,
      outboundClicks,
      lpv,
      atc,
      ic,
      purchases,
      purchaseValue,
      reach,
      frequency,
      cpm,
      outboundCtr,
      outboundCpc,
      video3s,
      thruplays,
      avgWatchSec,
      hookRate,
      holdRate,
      atcRate,
      cvr,
      roas: ratio(purchaseValue, spend),
      cpa: ratio(spend, purchases),
      aov: ratio(purchaseValue, purchases),
    }
  }

  const actions = Array.isArray(row.actions) ? row.actions : []
  const actionValues = Array.isArray(row.action_values) ? row.action_values : []

  const spend = round2(row.spend)
  const impressions = num(row.impressions)
  const clicks = num(row.clicks)
  const atc = actionValue(actions, ATC_TYPES)
  const ic = actionValue(actions, IC_TYPES)
  const purchases = actionValue(actions, PURCHASE_TYPES)
  const purchaseValue = round2(actionValue(actionValues, PURCHASE_TYPES))
  const lpv = actionValue(actions, LPV_TYPES)

  const reach = num(row.reach)
  const frequencyApi = statValue(row.frequency)
  const frequency = frequencyApi !== null ? round2(frequencyApi) : ratio(impressions, reach)
  const cpmApi = statValue(row.cpm)
  const cpm = cpmApi !== null ? round2(cpmApi) : ratio(spend, impressions, 1000)

  const outboundClicks = statValue(row.outbound_clicks, 'outbound_click') ?? 0
  const outboundCtrApi = statValue(row.outbound_clicks_ctr, 'outbound_click')
  const outboundCtr = outboundCtrApi !== null ? round2(outboundCtrApi) : ratio(outboundClicks, impressions, 100)
  const outboundCpcApi = statValue(row.cost_per_outbound_click, 'outbound_click')
  const outboundCpc = outboundCpcApi !== null ? round2(outboundCpcApi) : ratio(spend, outboundClicks)

  const video3s = actionValue(actions, VIDEO_3S_TYPES)
  const thruplays = statValue(row.video_thruplay_watched_actions, 'video_view') ?? 0
  const avgWatchSec = round2(statValue(row.video_avg_time_watched_actions, 'video_view') ?? 0)

  return {
    spend,
    impressions,
    clicks,
    outboundClicks,
    lpv,
    atc,
    ic,
    purchases,
    purchaseValue,
    reach,
    frequency,
    cpm,
    outboundCtr,
    outboundCpc,
    video3s,
    thruplays,
    avgWatchSec,
    hookRate: ratio(video3s, impressions, 100),
    holdRate: ratio(thruplays, impressions, 100),
    atcRate: ratio(atc, outboundClicks, 100),
    cvr: ratio(purchases, outboundClicks, 100),
    roas: ratio(purchaseValue, spend),
    cpa: ratio(spend, purchases),
    aov: ratio(purchaseValue, purchases),
  }
}

function sumMetrics(rows) {
  const list = Array.isArray(rows) ? rows : []
  const s = (k) => list.reduce((acc, r) => acc + num(r?.metrics?.[k] ?? r?.[k]), 0)
  const spend = round2(s('spend'))
  const impressions = s('impressions')
  const clicks = s('clicks')
  const outboundClicks = s('outboundClicks')
  const lpv = s('lpv')
  const atc = s('atc')
  const ic = s('ic')
  const purchases = s('purchases')
  const purchaseValue = round2(s('purchaseValue'))
  const reach = s('reach')
  const video3s = s('video3s')
  const thruplays = s('thruplays')
  const weightedWatch =
    impressions > 0
      ? round2(
          list.reduce((acc, r) => {
            const m = r?.metrics || r || {}
            return acc + num(m.avgWatchSec) * num(m.impressions)
          }, 0) / impressions,
        )
      : 0
  return {
    spend,
    impressions,
    clicks,
    outboundClicks,
    lpv,
    atc,
    ic,
    purchases,
    purchaseValue,
    reach,
    frequency: ratio(impressions, reach),
    cpm: ratio(spend, impressions, 1000),
    outboundCtr: ratio(outboundClicks, impressions, 100),
    outboundCpc: ratio(spend, outboundClicks),
    video3s,
    thruplays,
    avgWatchSec: weightedWatch,
    hookRate: ratio(video3s, impressions, 100),
    holdRate: ratio(thruplays, impressions, 100),
    atcRate: ratio(atc, outboundClicks, 100),
    cvr: ratio(purchases, outboundClicks, 100),
    roas: ratio(purchaseValue, spend),
    cpa: ratio(spend, purchases),
    aov: ratio(purchaseValue, purchases),
  }
}

function extractEntityArray(payload, key) {
  if (!payload || typeof payload !== 'object') return []
  if (Array.isArray(payload[key])) return payload[key]
  if (payload[key] && Array.isArray(payload[key].data)) return payload[key].data
  if (key === 'campaigns' && Array.isArray(payload.data)) return payload.data
  return []
}

function normalizeEntities(payload, key) {
  return extractEntityArray(payload, key)
    .filter((row) => row && typeof row === 'object')
    .map((row) => {
      const mSource = row.metrics && typeof row.metrics === 'object' ? row.metrics : row.insights || row
      return {
        id: String(row.id ?? ''),
        name: String(row.name ?? row.id ?? 'Unnamed'),
        status: String(row.effectiveStatus ?? row.effective_status ?? row.status ?? 'UNKNOWN'),
        campaignId: row.campaignId ?? row.campaign_id ?? null,
        adSetId: row.adSetId ?? row.adset_id ?? null,
        dailyBudget:
          present(row.dailyBudget)
            ? num(row.dailyBudget)
            : present(row.daily_budget) && num(row.daily_budget) > 0
              ? num(row.daily_budget) / 100
              : null,
        metrics: parseMetaInsightRow(mSource),
      }
    })
}

export function classifyMetaEntity({
  today = emptyMetrics(),
  last3d = emptyMetrics(),
  targets = {},
  accountBenchmarkCpm = 150,
} = {}) {
  const holdRoas = num(targets.holdRoas) > 0 ? num(targets.holdRoas) : 2.0
  const scaleRoas = num(targets.scaleRoas) > 0 ? num(targets.scaleRoas) : 2.5
  const explicitCpa = num(targets.targetCpa)
  const inferredAov = num(targets.aov) > 0 ? num(targets.aov) : num(last3d.aov) > 0 ? num(last3d.aov) : num(today.aov)
  const targetCpa = explicitCpa > 0 ? explicitCpa : inferredAov > 0 ? round2(inferredAov / holdRoas) : 40
  const benchCpm = num(accountBenchmarkCpm) > 0 ? num(accountBenchmarkCpm) : 150

  let bucket = 'HOLD_WATCH'
  let call = 'HOLD'
  let action = 'keep'

  const collapsingToday = num(today.spend) >= targetCpa * 0.5 && num(today.roas) < holdRoas * 0.85

  if (
    num(last3d.purchases) >= 5 &&
    (num(last3d.roas) >= scaleRoas || (num(last3d.cpa) > 0 && num(last3d.cpa) <= targetCpa)) &&
    !collapsingToday
  ) {
    bucket = 'WINNER_SCALE'
    call = 'SCALE (+20% after YES)'
    action = 'increase_budget'
  } else if (
    num(last3d.purchases) >= 2 &&
    num(last3d.spend) >= targetCpa * 2 &&
    num(last3d.roas) < holdRoas * 0.92 &&
    num(today.spend) >= targetCpa * 0.5 &&
    num(today.roas) < holdRoas * 0.85
  ) {
    bucket = 'FATIGUE_GUARD'
    call = 'PAUSE AT NIGHT - FATIGUE (needs YES)'
    action = 'pause'
  } else if (
    (num(last3d.spend) >= targetCpa * 2.0 && num(last3d.purchases) <= 1) ||
    (num(last3d.spend) >= targetCpa * 3.0 && num(last3d.roas) < holdRoas * 0.75) ||
    (num(last3d.spend) >= targetCpa * 1.5 &&
      (num(last3d.cpm) >= 300 || num(last3d.outboundCpc) > 3.5 || (num(last3d.outboundClicks) >= 25 && num(last3d.cvr) < 2.5)))
  ) {
    bucket = 'HARD_KILL_BLEEDER'
    call = 'PAUSE AT NIGHT (needs YES)'
    action = 'pause'
  } else if (
    num(last3d.spend) >= targetCpa * 0.75 &&
    (num(last3d.cpm) >= Math.max(300, benchCpm * 2.0) ||
      (num(last3d.outboundCpc) > 3.5 &&
        ((num(last3d.hookRate) > 0 && num(last3d.hookRate) < 30) || num(last3d.outboundCtr) < 1.5) &&
        num(last3d.atc) === 0))
  ) {
    bucket = 'FAST_KILL_RED_FLAG'
    call = 'FAST KILL - RED FLAG (needs YES)'
    action = 'pause'
  } else if (num(last3d.spend) < targetCpa * 0.35 && num(last3d.purchases) === 0 && num(today.spend) < targetCpa * 0.15) {
    bucket = 'DEAD_SPACE_PURGE'
    call = 'PURGE DEAD SLOT (needs YES)'
    action = 'pause'
  } else if (num(last3d.spend) >= targetCpa * 1.5 && num(last3d.roas) >= holdRoas * 0.75 && num(last3d.roas) < holdRoas * 0.92) {
    bucket = 'TIGHT_WATCH'
    if (num(today.roas) >= holdRoas) {
      call = 'HOLD - REBOUNDING TODAY'
      action = 'keep'
    } else {
      call = 'TIGHT WATCH - CUT AT NIGHT IF NO REBOUND (needs YES)'
      action = 'pause'
    }
  } else if (num(last3d.spend) < targetCpa * 1.5 && num(last3d.spend) > 0) {
    bucket = 'NEW_LEARNING'
    call = 'LET LEARN'
    action = 'keep'
  }

  let bottleneck = 'None (Healthy)'
  if (bucket === 'FAST_KILL_RED_FLAG') {
    bottleneck = 'Trash Early Signal'
  } else if (bucket === 'DEAD_SPACE_PURGE') {
    bottleneck = 'Non-Learning'
  } else if (num(last3d.outboundCpc) > 2.2 || num(last3d.cpm) > 180) {
    bottleneck = 'Traffic Cost'
  } else if (num(last3d.outboundClicks) >= 10 && (num(last3d.atcRate) < 10 || num(last3d.cvr) < 4)) {
    bottleneck = 'Buyer Intent'
  } else if (num(last3d.cpa) > 0 && num(last3d.cpa) <= targetCpa && num(last3d.roas) < holdRoas) {
    bottleneck = 'AOV / Offer'
  }

  return {
    bucket,
    call,
    action,
    bottleneck,
    targetCpa,
    holdRoas,
    scaleRoas,
  }
}

function buildWindowSummary(payload, explicitTotals) {
  const campaigns = normalizeEntities(payload, 'campaigns')
  const adsets = normalizeEntities(payload, 'adsets')
  const ads = normalizeEntities(payload, 'ads')
  const derivedTotals =
    campaigns.length > 0
      ? sumMetrics(campaigns)
      : adsets.length > 0
        ? sumMetrics(adsets)
        : ads.length > 0
          ? sumMetrics(ads)
          : emptyMetrics()
  const rawTotals = explicitTotals || payload?.totals || null
  const totals = rawTotals ? parseMetaInsightRow(rawTotals) : derivedTotals

  const campaignSpendSum = round2(campaigns.reduce((acc, c) => acc + num(c.metrics.spend), 0))
  const truncated = Boolean(payload?.truncated)
  const spendDiff = campaigns.length > 0 ? round2(Math.abs(campaignSpendSum - totals.spend)) : 0
  const spendParityOk =
    campaigns.length === 0 || totals.spend <= 0 ? true : spendDiff <= Math.max(1.0, totals.spend * 0.05)

  return {
    campaigns,
    adsets,
    ads,
    totals,
    campaignSpendSum,
    spendParityOk,
    truncated,
  }
}

function aggregateDuplicateAdNames(ads) {
  const map = new Map()
  for (const ad of ads) {
    const key = String(ad.name || '').trim().toLowerCase()
    if (!key) continue
    if (!map.has(key)) map.set(key, { name: ad.name, count: 0, ids: [], rows: [] })
    const entry = map.get(key)
    entry.count += 1
    entry.ids.push(ad.id)
    entry.rows.push(ad)
  }
  return [...map.values()]
    .filter((entry) => entry.count > 1)
    .map((entry) => ({
      name: entry.name,
      count: entry.count,
      ids: entry.ids,
      metrics: sumMetrics(entry.rows),
    }))
}

function mergeRowsWithClassification(last3dRows, todayRows, targets, benchmarkCpm) {
  const todayById = new Map(todayRows.map((r) => [r.id || r.name, r]))
  const seen = new Set()
  const merged = []
  for (const row3 of last3dRows) {
    const key = row3.id || row3.name
    seen.add(key)
    const rowT = todayById.get(key)
    const verdict = classifyMetaEntity({
      today: rowT?.metrics || emptyMetrics(),
      last3d: row3.metrics,
      targets,
      accountBenchmarkCpm: benchmarkCpm,
    })
    merged.push({
      id: row3.id,
      name: row3.name,
      status: row3.status,
      dailyBudget: row3.dailyBudget,
      last3d: row3.metrics,
      today: rowT?.metrics || emptyMetrics(),
      ...verdict,
    })
  }
  for (const rowT of todayRows) {
    const key = rowT.id || rowT.name
    if (seen.has(key)) continue
    const verdict = classifyMetaEntity({
      today: rowT.metrics,
      last3d: emptyMetrics(),
      targets,
      accountBenchmarkCpm: benchmarkCpm,
    })
    merged.push({
      id: rowT.id,
      name: rowT.name,
      status: rowT.status,
      dailyBudget: rowT.dailyBudget,
      last3d: emptyMetrics(),
      today: rowT.metrics,
      ...verdict,
    })
  }
  return merged.sort((a, b) => b.last3d.spend - a.last3d.spend || b.today.spend - a.today.spend)
}

function fmtMoney(v) {
  return `$${round2(v).toFixed(2)}`
}
function fmtPct(v) {
  return `${round2(v).toFixed(2)}%`
}
function fmtNum(v) {
  return `${round2(v)}`
}
function cleanCell(s) {
  return String(s ?? '').replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').replace(/[\u2013\u2014]/g, '-').trim()
}

function renderMetricsTable(title, rows, metricKey = 'last3d') {
  const lines = [
    `### ${title}`,
    '',
    '| Name | Spend | Sales | ROAS | CPA | CPM | oCTR | oCPC | Hook | Hold | Watch | ATC% | CVR | AOV | Freq | Call | Bottleneck |',
    '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- |',
  ]
  if (!rows.length) {
    lines.push('| None | $0.00 | 0 | 0.00x | $0.00 | $0.00 | 0.00% | $0.00 | 0.00% | 0.00% | 0.0s | 0.00% | 0.00% | $0.00 | 0.00 | None | None |')
    lines.push('')
    return lines.join('\n')
  }
  for (const r of rows) {
    const m = metricKey === 'today' ? r.today : r.last3d
    lines.push(
      `| ${cleanCell(r.name)} | ${fmtMoney(m.spend)} | ${fmtNum(m.purchases)} | ${round2(m.roas).toFixed(2)}x | ${fmtMoney(m.cpa)} | ${fmtMoney(m.cpm)} | ${fmtPct(m.outboundCtr)} | ${fmtMoney(m.outboundCpc)} | ${fmtPct(m.hookRate)} | ${fmtPct(m.holdRate)} | ${round2(m.avgWatchSec).toFixed(1)}s | ${fmtPct(m.atcRate)} | ${fmtPct(m.cvr)} | ${fmtMoney(m.aov)} | ${round2(m.frequency).toFixed(2)} | ${cleanCell(r.call)} | ${cleanCell(r.bottleneck)} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

export function evaluateMetaDataset({
  todayPayload = null,
  last3dPayload = null,
  last7dPayload = null,
  shopifyPayload = null,
  targets = {},
  accountName = 'Meta Ad Account',
  profile = '',
  date = new Date().toISOString().slice(0, 10),
} = {}) {
  const hasTodayWindow = Boolean(todayPayload && typeof todayPayload === 'object')
  const hasLast3dWindow = Boolean(last3dPayload && typeof last3dPayload === 'object')
  const todayWin = buildWindowSummary(todayPayload)
  const last3dWin = buildWindowSummary(last3dPayload)
  const last7dWin = last7dPayload ? buildWindowSummary(last7dPayload) : null

  const benchmarkCpm = last3dWin.totals.cpm > 0 ? last3dWin.totals.cpm : 150
  const holdRoas = num(targets.holdRoas) > 0 ? num(targets.holdRoas) : 2.0
  const scaleRoas = num(targets.scaleRoas) > 0 ? num(targets.scaleRoas) : 2.5
  const effectiveTargetCpa =
    num(targets.targetCpa) > 0
      ? round2(targets.targetCpa)
      : last3dWin.totals.aov > 0
        ? round2(last3dWin.totals.aov / holdRoas)
        : 40
  const resolvedTargets = {
    holdRoas,
    scaleRoas,
    targetCpa: effectiveTargetCpa,
    aov: num(targets.aov) > 0 ? num(targets.aov) : last3dWin.totals.aov,
  }

  const evaluatedCampaigns = mergeRowsWithClassification(last3dWin.campaigns, todayWin.campaigns, resolvedTargets, benchmarkCpm)
  const evaluatedAdsets = mergeRowsWithClassification(last3dWin.adsets, todayWin.adsets, resolvedTargets, benchmarkCpm)
  const evaluatedAds = mergeRowsWithClassification(last3dWin.ads, todayWin.ads, resolvedTargets, benchmarkCpm)

  const duplicateAdNames = aggregateDuplicateAdNames(last3dWin.ads)

  let blended = null
  if (shopifyPayload && typeof shopifyPayload === 'object' && present(shopifyPayload.netSales)) {
    const netSales = round2(shopifyPayload.netSales)
    const orders = num(shopifyPayload.orders)
    blended = {
      netSales,
      orders,
      aov: ratio(netSales, orders),
      metaSpendLast3d: last3dWin.totals.spend,
      mer: ratio(netSales, last3dWin.totals.spend),
    }
  }

  const proposedActions = []
  for (const row of evaluatedCampaigns) {
    if (row.action === 'increase_budget' && row.dailyBudget > 0) {
      proposedActions.push({
        targetType: 'campaign',
        targetId: row.id,
        targetName: row.name,
        action: 'increase_budget',
        currentValue: round2(row.dailyBudget),
        proposedValue: round2(row.dailyBudget * 1.2),
        bucket: row.bucket,
        bottleneck: row.bottleneck,
        reason: `3d ${row.last3d.purchases} sales, ${row.last3d.roas.toFixed(2)}x ROAS, ${fmtMoney(row.last3d.cpa)} CPA.`,
        requiresApproval: true,
      })
    }
  }
  for (const row of evaluatedAds) {
    if (row.action === 'pause') {
      proposedActions.push({
        targetType: 'ad',
        targetId: row.id,
        targetName: row.name,
        action: 'pause',
        currentValue: row.status,
        proposedValue: 'PAUSED',
        bucket: row.bucket,
        bottleneck: row.bottleneck,
        reason: `3d spend ${fmtMoney(row.last3d.spend)}, ${row.last3d.purchases} sales, ${row.last3d.roas.toFixed(2)}x ROAS, CPM ${fmtMoney(row.last3d.cpm)}, oCPC ${fmtMoney(row.last3d.outboundCpc)} (${row.bottleneck}).`,
        requiresApproval: true,
      })
    }
  }

  const summaryBuckets = {
    winners: evaluatedAds.filter((r) => r.bucket === 'WINNER_SCALE').map((r) => r.name),
    kills: evaluatedAds.filter((r) => r.bucket === 'HARD_KILL_BLEEDER' || r.bucket === 'FAST_KILL_RED_FLAG' || r.bucket === 'FATIGUE_GUARD').map((r) => r.name),
    tightWatch: evaluatedAds.filter((r) => r.bucket === 'TIGHT_WATCH').map((r) => r.name),
    deadSlots: evaluatedAds.filter((r) => r.bucket === 'DEAD_SPACE_PURGE').map((r) => r.name),
  }

  const evaluation = {
    schemaVersion: 1,
    accountName: String(accountName || 'Meta Ad Account'),
    profile: String(profile || ''),
    date: String(date),
    generatedAt: new Date().toISOString(),
    targets: resolvedTargets,
    integrity: {
      hasTodayWindow,
      hasLast3dWindow,
      hasLast7dWindow: Boolean(last7dWin),
      todaySpendParityOk: todayWin.spendParityOk,
      last3dSpendParityOk: last3dWin.spendParityOk,
      todayTruncated: todayWin.truncated,
      last3dTruncated: last3dWin.truncated,
      duplicateAdNamesCount: duplicateAdNames.length,
    },
    windows: {
      today: {
        totals: todayWin.totals,
        campaignSpendSum: todayWin.campaignSpendSum,
        campaignsCount: todayWin.campaigns.length,
        adsetsCount: todayWin.adsets.length,
        adsCount: todayWin.ads.length,
      },
      last3d: {
        totals: last3dWin.totals,
        campaignSpendSum: last3dWin.campaignSpendSum,
        campaignsCount: last3dWin.campaigns.length,
        adsetsCount: last3dWin.adsets.length,
        adsCount: last3dWin.ads.length,
      },
      ...(last7dWin
        ? {
            last7d: {
              totals: last7dWin.totals,
              campaignSpendSum: last7dWin.campaignSpendSum,
              campaignsCount: last7dWin.campaigns.length,
            },
          }
        : {}),
    },
    ...(blended ? { blended } : {}),
    duplicateAdNames,
    summaryBuckets,
    campaigns: evaluatedCampaigns,
    adsets: evaluatedAdsets,
    ads: evaluatedAds,
    proposedActions,
  }

  const md = [
    `# Meta Ads Evaluation Scorecard (${date})`,
    '',
    `- **Account:** ${cleanCell(evaluation.accountName)}${profile ? ` (\`${cleanCell(profile)}\`)` : ''}`,
    `- **Targets:** Hold ROAS \`${holdRoas.toFixed(2)}x\` | Scale ROAS \`${scaleRoas.toFixed(2)}x\` | Target CPA \`${fmtMoney(effectiveTargetCpa)}\``,
    '- **Decision Rule:** Always judge kills and scaling from **Last 3 Days** alongside **Today** momentum. Never edit live budgets or statuses without explicit owner YES.',
    '',
    '## Account Totals (Last 3 Days vs Today)',
    '',
    '| Window | Spend | Sales | Revenue | ROAS | CPA | CPM | oCTR | oCPC | Hook | Hold | Watch | ATC% | CVR | AOV | Freq |',
    '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    `| Last 3 Days | ${fmtMoney(last3dWin.totals.spend)} | ${fmtNum(last3dWin.totals.purchases)} | ${fmtMoney(last3dWin.totals.purchaseValue)} | ${last3dWin.totals.roas.toFixed(2)}x | ${fmtMoney(last3dWin.totals.cpa)} | ${fmtMoney(last3dWin.totals.cpm)} | ${fmtPct(last3dWin.totals.outboundCtr)} | ${fmtMoney(last3dWin.totals.outboundCpc)} | ${fmtPct(last3dWin.totals.hookRate)} | ${fmtPct(last3dWin.totals.holdRate)} | ${round2(last3dWin.totals.avgWatchSec).toFixed(1)}s | ${fmtPct(last3dWin.totals.atcRate)} | ${fmtPct(last3dWin.totals.cvr)} | ${fmtMoney(last3dWin.totals.aov)} | ${round2(last3dWin.totals.frequency).toFixed(2)} |`,
    `| Today | ${fmtMoney(todayWin.totals.spend)} | ${fmtNum(todayWin.totals.purchases)} | ${fmtMoney(todayWin.totals.purchaseValue)} | ${todayWin.totals.roas.toFixed(2)}x | ${fmtMoney(todayWin.totals.cpa)} | ${fmtMoney(todayWin.totals.cpm)} | ${fmtPct(todayWin.totals.outboundCtr)} | ${fmtMoney(todayWin.totals.outboundCpc)} | ${fmtPct(todayWin.totals.hookRate)} | ${fmtPct(todayWin.totals.holdRate)} | ${round2(todayWin.totals.avgWatchSec).toFixed(1)}s | ${fmtPct(todayWin.totals.atcRate)} | ${fmtPct(todayWin.totals.cvr)} | ${fmtMoney(todayWin.totals.aov)} | ${round2(todayWin.totals.frequency).toFixed(2)} |`,
    ...(blended
      ? ['', `- **Shopify Blended Reconciliation (3d):** Net Sales \`${fmtMoney(blended.netSales)}\`, Orders \`${blended.orders}\`, Blended MER \`${blended.mer.toFixed(2)}x\`.`]
      : []),
    '',
    '## Short YES/NO Action Calls (No Live Writes Executed)',
    '',
    `- **Winners to Scale (+20% after YES):** ${summaryBuckets.winners.length ? summaryBuckets.winners.map(cleanCell).join(', ') : 'None right now'}`,
    `- **Kills & Red Flags (Pause at night after YES):** ${summaryBuckets.kills.length ? summaryBuckets.kills.map(cleanCell).join(', ') : 'None right now'}`,
    `- **Tight Watch:** ${summaryBuckets.tightWatch.length ? summaryBuckets.tightWatch.map(cleanCell).join(', ') : 'None right now'}`,
    `- **Dead-Space Slots to Purge:** ${summaryBuckets.deadSlots.length ? summaryBuckets.deadSlots.map(cleanCell).join(', ') : 'None right now'}`,
    '',
    renderMetricsTable('Campaigns (Last 3 Days)', evaluatedCampaigns, 'last3d'),
    renderMetricsTable('Campaigns (Today)', evaluatedCampaigns, 'today'),
    renderMetricsTable('Ad Sets (Last 3 Days)', evaluatedAdsets, 'last3d'),
    renderMetricsTable('Ads (Last 3 Days)', evaluatedAds, 'last3d'),
    renderMetricsTable('Ads (Today)', evaluatedAds, 'today'),
  ].join('\n')

  return { evaluation, scorecardMarkdown: md.trim() + '\n' }
}

function parseCliArgs(argv) {
  const opts = { dir: '', holdRoas: null, scaleRoas: null, targetCpa: null, account: '', profile: '', date: '' }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--dir' && argv[i + 1]) opts.dir = argv[++i]
    else if (a === '--hold-roas' && argv[i + 1]) opts.holdRoas = Number(argv[++i])
    else if (a === '--scale-roas' && argv[i + 1]) opts.scaleRoas = Number(argv[++i])
    else if (a === '--target-cpa' && argv[i + 1]) opts.targetCpa = Number(argv[++i])
    else if (a === '--account' && argv[i + 1]) opts.account = argv[++i]
    else if (a === '--profile' && argv[i + 1]) opts.profile = argv[++i]
    else if (a === '--date' && argv[i + 1]) opts.date = argv[++i]
  }
  return opts
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.dir) {
    console.error('Usage: node workflows/meta-ads-evaluate/evaluate-meta.mjs --dir <outputs-dir> [--hold-roas 2.0] [--scale-roas 2.5] [--target-cpa <n>] [--account "<name>"] [--date YYYY-MM-DD]')
    process.exit(1)
  }
  const absDir = path.resolve(opts.dir)
  if (!fs.existsSync(absDir)) {
    console.error(`FAIL: Output directory not found: ${absDir}`)
    process.exit(1)
  }
  const scope = readJsonIfExists(path.join(absDir, 'scope.json')) || {}
  const todayPayload = readJsonIfExists(path.join(absDir, 'today.json'))
  const last3dPayload = readJsonIfExists(path.join(absDir, 'last-3d.json'))
  const last7dPayload = readJsonIfExists(path.join(absDir, 'last-7d.json'))
  const shopifyPayload = readJsonIfExists(path.join(absDir, 'shopify.json'))

  const { evaluation, scorecardMarkdown } = evaluateMetaDataset({
    todayPayload,
    last3dPayload,
    last7dPayload,
    shopifyPayload,
    targets: {
      holdRoas: opts.holdRoas ?? scope.holdRoas ?? scope.targets?.holdRoas,
      scaleRoas: opts.scaleRoas ?? scope.scaleRoas ?? scope.targets?.scaleRoas,
      targetCpa: opts.targetCpa ?? scope.targetCpa ?? scope.targets?.targetCpa,
      aov: scope.aov ?? scope.targets?.aov,
    },
    accountName: opts.account || scope.accountName || scope.store || 'Meta Ad Account',
    profile: opts.profile || scope.profile || '',
    date: opts.date || scope.date || new Date().toISOString().slice(0, 10),
  })

  const evalPath = path.join(absDir, 'evaluation.json')
  const mdPath = path.join(absDir, 'scorecard.md')
  fs.writeFileSync(evalPath, JSON.stringify(evaluation, null, 2) + '\n', 'utf8')
  fs.writeFileSync(mdPath, scorecardMarkdown, 'utf8')
  console.log(
    JSON.stringify(
      {
        ok: true,
        evaluationPath: evalPath,
        scorecardPath: mdPath,
        campaignsCount: evaluation.campaigns.length,
        adsetsCount: evaluation.adsets.length,
        adsCount: evaluation.ads.length,
        proposedActionsCount: evaluation.proposedActions.length,
      },
      null,
      2,
    ),
  )
}
