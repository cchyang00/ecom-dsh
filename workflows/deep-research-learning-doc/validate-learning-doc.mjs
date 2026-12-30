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
const CITATION_ID_REGEX = /\[((?:R1|R2)-\d+)\]/g

const REQUIRED_SECTIONS = [
  { label: 'Executive Brief', pattern: /^##\s+.*(?:executive\s+brief|executive\s+summary|core\s+truths)/im },
  { label: 'Round 1 Landscape', pattern: /^##\s+.*(?:round\s*1|broad\s+findings|initial\s+research|landscape)/im },
  { label: 'Deep-Dive Breakthroughs', pattern: /^##\s+.*(?:deep[- ]dive|pass\s*2|round\s*2|breakthroughs)/im },
  { label: 'Buyer Psychology & Objections', pattern: /^##\s+.*(?:buyer\s+psychology|objections|proof\s+mechanisms)/im },
  { label: 'Actionable Angles', pattern: /^##\s+.*(?:actionable\s+angles|creative\s+angles|opportunities)/im },
  { label: 'Agent Quick-Reference', pattern: /^##\s+.*(?:agent\s+quick[- ]reference|unverified\s+gaps)/im },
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
  sourceLedgerText = '',
  analysisText = '',
  minWords = 600,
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

  const validR1 = new Set()
  const validR2 = new Set()
  if (evidenceIndex && typeof evidenceIndex === 'object') {
    if (evidenceIndex.ok !== true) {
      errors.push(`evidence-index.json reported failing learning index gate (${evidenceIndex.verdict || 'FAIL'}).`)
    }
    for (const id of evidenceIndex.validIds?.r1 || []) validR1.add(String(id).trim())
    for (const id of evidenceIndex.validIds?.r2 || []) validR2.add(String(id).trim())
  }

  if (!String(sourceLedgerText || '').trim()) {
    errors.push('SOURCE_LEDGER.md is missing or empty.')
  } else {
    scanSafety(sourceLedgerText, 'SOURCE_LEDGER.md', errors)
  }

  const analysisWords = countWords(analysisText)
  if (!String(analysisText || '').trim()) {
    errors.push('analysis-round-1.md is missing or empty.')
  } else {
    scanSafety(analysisText, 'analysis-round-1.md', errors)
    if (analysisWords < 80) {
      errors.push(`analysis-round-1.md word count is too low (${analysisWords}; minimum 80).`)
    }
  }

  const doc = String(learningDocText ?? '')
  const wordCount = countWords(doc)
  const citedR1 = new Set()
  const citedR2 = new Set()
  const unknownIds = new Set()

  if (!doc.trim()) {
    errors.push('LEARNING_DOC.md is missing or empty.')
  } else {
    scanSafety(doc, 'LEARNING_DOC.md', errors)
    if (wordCount < minWords) {
      errors.push(`LEARNING_DOC.md word count is too low (${wordCount}; minimum ${minWords}).`)
    }
    for (const sec of REQUIRED_SECTIONS) {
      if (!sec.pattern.test(doc)) {
        errors.push(`LEARNING_DOC.md missing required section heading: "${sec.label}".`)
      }
    }

    let m
    CITATION_ID_REGEX.lastIndex = 0
    while ((m = CITATION_ID_REGEX.exec(doc)) !== null) {
      const id = m[1]
      if (id.startsWith('R1-')) {
        if (validR1.has(id)) citedR1.add(id)
        else unknownIds.add(id)
      } else if (id.startsWith('R2-')) {
        if (validR2.has(id)) citedR2.add(id)
        else unknownIds.add(id)
      }
    }

    if (unknownIds.size > 0) {
      errors.push(
        `LEARNING_DOC.md cites unknown receipt ID(s) not present in evidence-index.json: ${[...unknownIds].sort().join(', ')}.`,
      )
    }
    if (citedR1.size < 3) {
      errors.push(`LEARNING_DOC.md must cite at least 3 distinct verified Round 1 [R1-XX] source IDs (found ${citedR1.size}).`)
    }
    if (citedR2.size < 2) {
      errors.push(`LEARNING_DOC.md must cite at least 2 distinct verified Round 2 [R2-XX] deep-dive source IDs (found ${citedR2.size}).`)
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      dir: dirPath || null,
      wordCount,
      analysisWords,
      citedR1Count: citedR1.size,
      citedR2Count: citedR2.size,
      unknownCitedCount: unknownIds.size,
      availableR1Count: validR1.size,
      availableR2Count: validR2.size,
    },
  }
}

function parseCliArgs(argv) {
  let target = ''
  let minWords = 600
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--min-words' && argv[i + 1]) minWords = Number(argv[++i])
    else if (!target && !a.startsWith('--')) target = a
  }
  return { target, minWords }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.target) {
    console.error('Usage: node workflows/deep-research-learning-doc/validate-learning-doc.mjs <output-dir> [--min-words 600]')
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
    sourceLedgerText: readOpt('SOURCE_LEDGER.md'),
    analysisText: readOpt('analysis-round-1.md'),
    minWords: Number.isFinite(opts.minWords) && opts.minWords > 0 ? opts.minWords : 600,
  })
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
