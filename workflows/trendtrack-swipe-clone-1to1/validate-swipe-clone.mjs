import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SECRET_PATTERNS = [
  { label: 'Shopify token', regex: /\bshp(?:at|ca|pa|ss)_[A-Za-z0-9_]{10,}/ },
  { label: 'Meta token', regex: /\bEAA[A-Za-z0-9]{20,}/ },
  { label: 'API key', regex: /\bsk-[A-Za-z0-9_-]{16,}/ },
  { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{20,}/ },
  { label: 'Bearer token', regex: /Bearer\s+[A-Za-z0-9._-]{16,}/ },
  { label: 'Session token query', regex: /\?token=/i },
]

const PLACEHOLDER_REGEX = /\b(?:TBD|TODO|PLACEHOLDER|FIXME)\b|\{\{|\}\}/
const DASH_REGEX = /[\u2013\u2014]/

function countWords(text) {
  const clean = String(text ?? '').trim()
  if (!clean) return 0
  return clean.split(/\s+/).filter(Boolean).length
}

function scanSafety(text, label, errors) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) errors.push(`Possible leaked secret in ${label} (${pat.label}).`)
  }
  const ph = s.match(PLACEHOLDER_REGEX)
  if (ph) errors.push(`Placeholder text found in ${label}: ${ph[0]}`)
  if (DASH_REGEX.test(s)) errors.push(`${label} contains forbidden em dash or en dash characters.`)
}

function parseCloneCutRows(markdown) {
  const rows = new Map()
  for (const line of String(markdown ?? '').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('|')) continue
    const cells = trimmed.split('|').slice(1, -1).map((c) => c.trim())
    if (cells.length < 7) continue
    const idMatch = cells[0].match(/\b(C\d{2,})\b/)
    if (!idMatch) continue
    rows.set(idMatch[1], {
      cutId: idMatch[1],
      adaptedLine: cells[5],
      visualShot: cells[6],
    })
  }
  return rows
}

export function validateSwipeClonePayload({
  dirPath = '',
  sourceJsonText = '',
  blueprintJsonText = '',
  shotMapHeaderHex = '',
  shotMapBytes = 0,
  missingCutFrames = [],
  fullDissectionText = '',
  clonePlanText = '',
} = {}) {
  const errors = []
  const warnings = []

  // 1. source.json
  let source = null
  if (!String(sourceJsonText || '').trim()) {
    errors.push('source.json is missing or empty.')
  } else {
    scanSafety(sourceJsonText, 'source.json', errors)
    try {
      source = JSON.parse(sourceJsonText)
    } catch (err) {
      errors.push(`source.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }
    if (source && (typeof source !== 'object' || Array.isArray(source))) {
      errors.push('source.json root must be a JSON object.')
      source = null
    } else if (source) {
      const label = String(source.brand || source.source || '').trim()
      if (!label) errors.push('source.json must include a non-empty "source" or "brand" field.')
      const dateStr = String(source.capturedAt || source.date || '').trim()
      if (!dateStr) errors.push('source.json must include "capturedAt" or "date".')
      const pass = source.transferabilityPass === true || source.transferability?.pass === true
      if (!pass) errors.push('source.json must confirm 5-second transferability (transferabilityPass: true).')
    }
  }

  // 2. dissection/blueprint.json
  let blueprint = null
  let cuts = []
  if (!String(blueprintJsonText || '').trim()) {
    errors.push('dissection/blueprint.json is missing or empty.')
  } else {
    try {
      blueprint = JSON.parse(blueprintJsonText)
    } catch (err) {
      errors.push(`dissection/blueprint.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }
    if (blueprint && typeof blueprint === 'object') {
      const med = blueprint.media || {}
      if (!(Number(med.duration_s) > 0)) errors.push('dissection/blueprint.json missing positive media.duration_s.')
      if (!(Number(med.width) > 0) || !(Number(med.height) > 0)) {
        errors.push('dissection/blueprint.json missing positive media.width/height.')
      }
      if (!String(blueprint.sha256 || '').trim()) {
        errors.push('dissection/blueprint.json missing sha256 hash.')
      }
      if (!Array.isArray(blueprint.cuts) || blueprint.cuts.length < 1) {
        errors.push('dissection/blueprint.json must contain at least 1 cut in cuts[].')
      } else {
        cuts = blueprint.cuts
      }
    }
  }

  // 3. dissection/SHOT_MAP_SHEET.jpg magic bytes + size
  if (!(Number(shotMapBytes) >= 1024)) {
    errors.push(`dissection/SHOT_MAP_SHEET.jpg missing or too small (${shotMapBytes} bytes; minimum 1024).`)
  } else if (!String(shotMapHeaderHex || '').toLowerCase().startsWith('ffd8ff')) {
    errors.push('dissection/SHOT_MAP_SHEET.jpg has invalid JPEG magic bytes (expected ffd8ff).')
  }

  // 4. Cut frame existence
  if (Array.isArray(missingCutFrames) && missingCutFrames.length > 0) {
    errors.push(`Missing cut frame_mid image(s) on disk: ${missingCutFrames.join(', ')}.`)
  }

  // 5. FULL_DISSECTION.md (all 6 layers, zero unfinished markers)
  const fullText = String(fullDissectionText ?? '')
  const fullWords = countWords(fullText)
  if (!fullText.trim()) {
    errors.push('FULL_DISSECTION.md is missing or empty.')
  } else {
    scanSafety(fullText, 'FULL_DISSECTION.md', errors)
    if (fullWords < 250) {
      errors.push(`FULL_DISSECTION.md word count is too low (${fullWords}; minimum 250).`)
    }
    if (/\[watch original \+ fill\]/i.test(fullText)) {
      errors.push('FULL_DISSECTION.md still contains unfinished "[watch original + fill]" placeholder markers.')
    }
    for (let layerNum = 1; layerNum <= 6; layerNum += 1) {
      const re = new RegExp(`^##\\s+.*\\bLayer\\s+${layerNum}\\b`, 'im')
      if (!re.test(fullText)) {
        errors.push(`FULL_DISSECTION.md missing required heading for Layer ${layerNum}.`)
      }
    }
  }

  // 6. CLONE_1TO1_PLAN.md (Goal Lock + 1:1 cut parity)
  const planText = String(clonePlanText ?? '')
  const planWords = countWords(planText)
  const parsedRows = parseCloneCutRows(planText)
  if (!planText.trim()) {
    errors.push('CLONE_1TO1_PLAN.md is missing or empty.')
  } else {
    scanSafety(planText, 'CLONE_1TO1_PLAN.md', errors)
    if (planWords < 200) {
      errors.push(`CLONE_1TO1_PLAN.md word count is too low (${planWords}; minimum 200).`)
    }
    if (!/^##\s+.*goal\s+lock/im.test(planText)) {
      errors.push('CLONE_1TO1_PLAN.md missing required "## Goal Lock" section.')
    }
    const missingCuts = []
    const emptySwapCuts = []
    for (const c of cuts) {
      const cid = String(c.id || '').trim()
      if (!cid) continue
      const row = parsedRows.get(cid)
      if (!row) {
        missingCuts.push(cid)
      } else if (!row.adaptedLine || !row.visualShot) {
        emptySwapCuts.push(cid)
      }
    }
    if (missingCuts.length > 0) {
      errors.push(`CLONE_1TO1_PLAN.md missing cut parity row(s) from blueprint.json: ${missingCuts.join(', ')}.`)
    }
    if (emptySwapCuts.length > 0) {
      errors.push(`CLONE_1TO1_PLAN.md has empty swap line or visual shot column on cut(s): ${emptySwapCuts.join(', ')}.`)
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      dir: dirPath || null,
      cutCount: cuts.length,
      mappedCutRows: parsedRows.size,
      fullDissectionWords: fullWords,
      clonePlanWords: planWords,
      shotMapBytes: Number(shotMapBytes) || 0,
    },
  }
}

export function validateSwipeCloneDir(dirPath) {
  const absDir = path.resolve(dirPath)
  const readOpt = (rel) => {
    const fp = path.join(absDir, rel)
    return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : ''
  }
  const sourceJsonText = readOpt('source.json')
  const blueprintJsonText = readOpt(path.join('dissection', 'blueprint.json'))
  const fullDissectionText = readOpt('FULL_DISSECTION.md')
  const clonePlanText = readOpt('CLONE_1TO1_PLAN.md')

  const sheetPath = path.join(absDir, 'dissection', 'SHOT_MAP_SHEET.jpg')
  let shotMapBytes = 0
  let shotMapHeaderHex = ''
  if (fs.existsSync(sheetPath) && fs.statSync(sheetPath).isFile()) {
    shotMapBytes = fs.statSync(sheetPath).size
    const fd = fs.openSync(sheetPath, 'r')
    try {
      const buf = Buffer.alloc(16)
      const n = fs.readSync(fd, buf, 0, 16, 0)
      shotMapHeaderHex = buf.subarray(0, n).toString('hex')
    } finally {
      fs.closeSync(fd)
    }
  }

  const missingCutFrames = []
  if (blueprintJsonText.trim()) {
    try {
      const bp = JSON.parse(blueprintJsonText)
      for (const c of Array.isArray(bp.cuts) ? bp.cuts : []) {
        if (!c.frame_mid) {
          missingCutFrames.push(String(c.id || 'cut'))
          continue
        }
        const fp = path.join(absDir, 'dissection', c.frame_mid)
        if (!fs.existsSync(fp) || !fs.statSync(fp).isFile()) {
          missingCutFrames.push(String(c.frame_mid))
        }
      }
    } catch {
      // Reported by payload validator
    }
  }

  return validateSwipeClonePayload({
    dirPath: absDir,
    sourceJsonText,
    blueprintJsonText,
    shotMapHeaderHex,
    shotMapBytes,
    missingCutFrames,
    fullDissectionText,
    clonePlanText,
  })
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const target = process.argv[2]
  if (!target) {
    console.error('Usage: node workflows/trendtrack-swipe-clone-1to1/validate-swipe-clone.mjs <outputs/swipes/date-slug>')
    process.exit(1)
  }
  const absDir = path.resolve(target)
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    console.error(`FAIL: Directory not found: ${absDir}`)
    process.exit(1)
  }
  const result = validateSwipeCloneDir(absDir)
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
