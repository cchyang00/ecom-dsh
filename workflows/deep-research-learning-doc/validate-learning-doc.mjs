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
const RECEIPT_ID_REGEX = /\[((?:REV|QA|RED|SRC)-\d+)\]/g

const REQUIRED_SECTION_GROUPS = [
  { label: 'Executive Brief', pattern: /^##\s+.*(?:executive\s+brief|executive\s+summary|core\s+truths)/im },
  { label: 'Verified Buyer Voice', pattern: /^##\s+.*(?:verified\s+buyer\s+voice|buyer\s+voice)/im },
  { label: 'Buyer Avatars', pattern: /^##\s+.*(?:buyer\s+avatars|avatars)/im },
  { label: 'Objections', pattern: /^##\s+.*objections/im },
  { label: 'Creative Angles', pattern: /^##\s+.*(?:creative\s+angles|angles|market\s+gaps)/im },
  { label: 'Agent Quick-Reference', pattern: /^##\s+.*(?:agent\s+quick[- ]reference|pruned\s+assumptions)/im },
]

function countWords(text) {
  const clean = String(text ?? '').trim()
  if (!clean) return 0
  return clean.split(/\s+/).filter(Boolean).length
}

function scanSafety(text, label, errors) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) {
      errors.push(`Possible leaked secret in ${label} (${pat.label}).`)
    }
  }
  const ph = s.match(PLACEHOLDER_REGEX)
  if (ph) {
    errors.push(`Placeholder text found in ${label}: ${ph[0]}`)
  }
  if (DASH_REGEX.test(s)) {
    errors.push(`${label} contains forbidden em dash or en dash characters.`)
  }
}

export function validateLearningDoc({
  dirPath = '',
  learningDocText = '',
  evidenceIndexText = '',
  vocReportText = '',
  mode = '',
  minWords = 500,
} = {}) {
  const errors = []
  const warnings = []

  let evidenceIndex = null
  if (!String(evidenceIndexText || '').trim()) {
    errors.push('evidence-index.json is missing or empty.')
  } else {
    try {
      evidenceIndex = JSON.parse(evidenceIndexText)
    } catch (err) {
      errors.push(`evidence-index.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const effectiveMode =
    String(mode || evidenceIndex?.mode || 'full').trim().toLowerCase() === 'research-only'
      ? 'research-only'
      : 'full'

  const validIdSet = new Set()
  if (evidenceIndex && typeof evidenceIndex === 'object') {
    if (evidenceIndex.ok !== true) {
      errors.push(`evidence-index.json reported failing VoC receipt gate (${evidenceIndex.verdict || 'FAIL'}).`)
    }
    const groups = evidenceIndex.validIds || {}
    for (const key of ['rev', 'qa', 'red', 'src']) {
      if (Array.isArray(groups[key])) {
        for (const id of groups[key]) validIdSet.add(String(id).trim())
      }
    }
  }

  if (!String(vocReportText || '').trim()) {
    errors.push('VOC_FREQUENCY_REPORT.md is missing or empty.')
  } else {
    scanSafety(vocReportText, 'VOC_FREQUENCY_REPORT.md', errors)
  }

  const doc = String(learningDocText ?? '')
  const wordCount = countWords(doc)
  const citedIds = []
  const uniqueCited = new Set()
  const unknownCited = new Set()

  if (!doc.trim()) {
    errors.push('LEARNING_DOC.md is missing or empty.')
  } else {
    scanSafety(doc, 'LEARNING_DOC.md', errors)
    if (wordCount < minWords) {
      errors.push(`LEARNING_DOC.md word count is too low (${wordCount}; minimum ${minWords}).`)
    }
    for (const sec of REQUIRED_SECTION_GROUPS) {
      if (!sec.pattern.test(doc)) {
        errors.push(`LEARNING_DOC.md missing required section heading: "${sec.label}".`)
      }
    }

    let match
    RECEIPT_ID_REGEX.lastIndex = 0
    while ((match = RECEIPT_ID_REGEX.exec(doc)) !== null) {
      const id = match[1]
      citedIds.push(id)
      uniqueCited.add(id)
      if (validIdSet.size > 0 && !validIdSet.has(id)) {
        unknownCited.add(id)
      } else if (evidenceIndex && validIdSet.size === 0) {
        unknownCited.add(id)
      }
    }

    if (unknownCited.size > 0) {
      errors.push(
        `LEARNING_DOC.md cites unknown receipt ID(s) not present in evidence-index.json: ${[...unknownCited].sort().join(', ')}.`,
      )
    }

    const validCitedCount = [...uniqueCited].filter((id) => validIdSet.has(id)).length
    const minCitations = effectiveMode === 'research-only' ? 3 : 5
    if (validCitedCount < minCitations) {
      errors.push(
        `LEARNING_DOC.md must cite at least ${minCitations} distinct verified receipt IDs in ${effectiveMode} mode (found ${validCitedCount}).`,
      )
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      dir: dirPath || null,
      mode: effectiveMode,
      wordCount,
      uniqueCitedCount: uniqueCited.size,
      unknownCitedCount: unknownCited.size,
      availableReceiptsCount: validIdSet.size,
    },
  }
}

function parseCliArgs(argv) {
  let target = ''
  let mode = ''
  let minWords = 500
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--mode' && argv[i + 1]) mode = argv[++i]
    else if (a === '--min-words' && argv[i + 1]) minWords = Number(argv[++i])
    else if (!target && !a.startsWith('--')) target = a
  }
  return { target, mode, minWords }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.target) {
    console.error(
      'Usage: node workflows/deep-research-learning-doc/validate-learning-doc.mjs <output-dir> [--mode full|research-only] [--min-words 500]',
    )
    process.exit(1)
  }
  const absDir = path.resolve(opts.target)
  if (!fs.existsSync(absDir) || !fs.statSync(absDir).isDirectory()) {
    console.error(`FAIL: Directory not found: ${absDir}`)
    process.exit(1)
  }
  const readOpt = (name) => {
    const fp = path.join(absDir, name)
    return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : ''
  }
  const result = validateLearningDoc({
    dirPath: absDir,
    learningDocText: readOpt('LEARNING_DOC.md'),
    evidenceIndexText: readOpt('evidence-index.json'),
    vocReportText: readOpt('VOC_FREQUENCY_REPORT.md'),
    mode: opts.mode,
    minWords: Number.isFinite(opts.minWords) && opts.minWords > 0 ? opts.minWords : 500,
  })
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
