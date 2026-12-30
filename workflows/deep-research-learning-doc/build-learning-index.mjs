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

const GEMINI_ERROR_REGEX =
  /Something went wrong|You['\u2019]ve reached your limit|Sign in to continue|Verify it['\u2019]s you|Enter your password/i
const HEADING_REGEX = /^#{1,4}\s+\S/gm
const BLOCKED_SOURCE_HOSTS = new Set([
  'gemini.google.com',
  'accounts.google.com',
  'localhost',
  '127.0.0.1',
])

function countWords(text) {
  const clean = String(text ?? '').trim()
  if (!clean) return 0
  return clean.split(/\s+/).filter(Boolean).length
}

function countHeadings(text) {
  const m = String(text ?? '').match(HEADING_REGEX)
  return m ? m.length : 0
}

function scanSafety(text, label, errors) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) {
      errors.push(`Possible leaked secret in ${label} (${pat.label}).`)
    }
  }
  const errHit = s.match(GEMINI_ERROR_REGEX)
  if (errHit) {
    errors.push(`Gemini error or auth prompt text found in ${label}: ${errHit[0]}`)
  }
}

function normalizeExternalUrl(raw) {
  const str = String(raw ?? '').trim()
  if (!str) return null
  let parsed
  try {
    parsed = new URL(str)
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  const host = parsed.hostname.toLowerCase()
  if (BLOCKED_SOURCE_HOSTS.has(host)) return null
  return { url: parsed.toString(), domain: host.replace(/^www\./, '') }
}

function sanitizeCell(text) {
  return String(text ?? '').replace(/\|/g, '/').replace(/[\u2013\u2014]/g, '-').trim()
}

export function parseRoundSources(sourcesJsonText, prefix, roundLabel) {
  const raw = String(sourcesJsonText ?? '').trim()
  const errors = []
  if (!raw) {
    return {
      topic: null,
      date: null,
      geminiChatUrl: null,
      sources: [],
      errors: [`${roundLabel}/sources.json is missing or empty.`],
    }
  }
  scanSafety(raw, `${roundLabel}/sources.json`, errors)
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    return {
      topic: null,
      date: null,
      geminiChatUrl: null,
      sources: [],
      errors: [`${roundLabel}/sources.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`],
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      topic: null,
      date: null,
      geminiChatUrl: null,
      sources: [],
      errors: [`${roundLabel}/sources.json root must be a JSON object.`],
    }
  }
  const geminiChatUrl =
    typeof parsed.geminiChatUrl === 'string' && parsed.geminiChatUrl.trim() ? parsed.geminiChatUrl.trim() : null
  if (!geminiChatUrl || !/^https:\/\/gemini\.google\.com\//i.test(geminiChatUrl)) {
    errors.push(
      `${roundLabel}/sources.json "geminiChatUrl" must start with https://gemini.google.com/ (got ${JSON.stringify(parsed.geminiChatUrl)}).`,
    )
  }

  const seenUrls = new Set()
  const sources = []
  if (!Array.isArray(parsed.sources)) {
    errors.push(`${roundLabel}/sources.json "sources" must be an array.`)
  } else {
    for (const entry of parsed.sources) {
      const rawUrl = typeof entry === 'string' ? entry : entry && typeof entry === 'object' ? entry.url : ''
      const title = typeof entry === 'object' && entry?.title ? String(entry.title).trim() : ''
      const norm = normalizeExternalUrl(rawUrl)
      if (!norm || seenUrls.has(norm.url)) continue
      seenUrls.add(norm.url)
      sources.push({
        id: `${prefix}-${String(sources.length + 1).padStart(2, '0')}`,
        round: roundLabel,
        title: sanitizeCell(title || norm.domain),
        domain: norm.domain,
        url: norm.url,
      })
    }
  }

  return {
    topic: typeof parsed.topic === 'string' ? parsed.topic.trim() : null,
    date: typeof parsed.date === 'string' ? parsed.date.trim() : null,
    geminiChatUrl,
    sources,
    errors,
  }
}

export function buildLearningIndex({
  dirPath = '',
  round1RawText = '',
  round1SourcesText = '',
  analysisText = '',
  round2RawText = '',
  round2SourcesText = '',
  minR1Words = 600,
  minR2Words = 400,
  minR1Sources = 3,
  minR2Sources = 2,
} = {}) {
  const errors = []
  const gateFailures = []

  const r1Text = String(round1RawText ?? '')
  const r2Text = String(round2RawText ?? '')
  const anText = String(analysisText ?? '')

  const r1Words = countWords(r1Text)
  const r1Headings = countHeadings(r1Text)
  const r2Words = countWords(r2Text)
  const r2Headings = countHeadings(r2Text)
  const analysisWords = countWords(anText)

  if (!r1Text.trim()) {
    gateFailures.push('round-1/raw-report.md is missing or empty.')
  } else {
    scanSafety(r1Text, 'round-1/raw-report.md', errors)
    if (r1Words < minR1Words) {
      gateFailures.push(`round-1/raw-report.md word count is too low (${r1Words}; minimum ${minR1Words}).`)
    }
    if (r1Headings < 2) {
      gateFailures.push(`round-1/raw-report.md needs at least 2 Markdown headings (found ${r1Headings}).`)
    }
  }

  if (!anText.trim()) {
    gateFailures.push('analysis-round-1.md is missing or empty (must analyze Round 1 before Round 2).')
  } else {
    scanSafety(anText, 'analysis-round-1.md', errors)
    if (analysisWords < 80) {
      gateFailures.push(`analysis-round-1.md word count is too low (${analysisWords}; minimum 80).`)
    }
  }

  if (!r2Text.trim()) {
    gateFailures.push('round-2/raw-report.md is missing or empty (targeted deep-dive pass required).')
  } else {
    scanSafety(r2Text, 'round-2/raw-report.md', errors)
    if (r2Words < minR2Words) {
      gateFailures.push(`round-2/raw-report.md word count is too low (${r2Words}; minimum ${minR2Words}).`)
    }
    if (r2Headings < 2) {
      gateFailures.push(`round-2/raw-report.md needs at least 2 Markdown headings (found ${r2Headings}).`)
    }
  }

  const r1Src = parseRoundSources(round1SourcesText, 'R1', 'round-1')
  const r2Src = parseRoundSources(round2SourcesText, 'R2', 'round-2')
  errors.push(...r1Src.errors, ...r2Src.errors)

  if (r1Src.sources.length < minR1Sources) {
    gateFailures.push(`round-1/sources.json needs at least ${minR1Sources} unique external sources (found ${r1Src.sources.length}).`)
  }
  if (r2Src.sources.length < minR2Sources) {
    gateFailures.push(`round-2/sources.json needs at least ${minR2Sources} unique external sources (found ${r2Src.sources.length}).`)
  }

  const r1UrlSet = new Set(r1Src.sources.map((s) => s.url))
  const r2Annotated = r2Src.sources.map((s) => ({
    ...s,
    newInRound2: !r1UrlSet.has(s.url),
  }))
  const newRound2SourcesCount = r2Annotated.filter((s) => s.newInRound2).length
  const allUniqueUrls = new Set([...r1UrlSet, ...r2Annotated.map((s) => s.url)])

  const ok = errors.length === 0 && gateFailures.length === 0
  const evidenceIndex = {
    schemaVersion: '2.0',
    generatedAt: new Date().toISOString(),
    dir: dirPath || null,
    mode: 'iterative-gemini-2pass',
    ok,
    verdict: ok ? 'PASS' : 'FAIL_INCOMPLETE_RESEARCH',
    topic: r1Src.topic || r2Src.topic || null,
    date: r1Src.date || r2Src.date || null,
    round1: {
      geminiChatUrl: r1Src.geminiChatUrl,
      wordCount: r1Words,
      headingCount: r1Headings,
      sourceCount: r1Src.sources.length,
    },
    analysisWordCount: analysisWords,
    round2: {
      geminiChatUrl: r2Src.geminiChatUrl,
      wordCount: r2Words,
      headingCount: r2Headings,
      sourceCount: r2Annotated.length,
      newSourcesCount: newRound2SourcesCount,
    },
    totalRawWords: r1Words + r2Words,
    uniqueExternalSourceCount: allUniqueUrls.size,
    validIds: {
      r1: r1Src.sources.map((s) => s.id),
      r2: r2Annotated.map((s) => s.id),
    },
    sources: [...r1Src.sources, ...r2Annotated],
    gateFailures,
    errors,
  }

  const lines = [
    '# Verified Source Ledger (2-Pass Gemini Deep Research)',
    '',
    `- **Verdict:** \`${evidenceIndex.verdict}\``,
    `- **Topic:** ${sanitizeCell(evidenceIndex.topic || 'Unspecified')} | **Date:** \`${evidenceIndex.date || 'Unspecified'}\``,
    `- **Round 1:** ${r1Words} words, ${r1Src.sources.length} external sources (${r1Src.geminiChatUrl || 'Unverified'})`,
    `- **Mid-Run Analysis:** ${analysisWords} words (\`analysis-round-1.md\`)`,
    `- **Round 2 Deep-Dive:** ${r2Words} words, ${r2Annotated.length} external sources (${newRound2SourcesCount} brand new; ${r2Src.geminiChatUrl || 'Unverified'})`,
    `- **Total Unique External Sources:** ${allUniqueUrls.size}`,
    '',
  ]

  if (gateFailures.length > 0 || errors.length > 0) {
    lines.push('## Gate Failures & Errors', '')
    for (const f of gateFailures) lines.push(`- [GATE] ${sanitizeCell(f)}`)
    for (const e of errors) lines.push(`- [ERROR] ${sanitizeCell(e)}`)
    lines.push('')
  }

  lines.push('## Round 1 Sources (`[R1-XX]`)', '')
  if (r1Src.sources.length === 0) {
    lines.push('No valid Round 1 external sources found.', '')
  } else {
    lines.push('| ID | Domain | Title | URL |')
    lines.push('| :--- | :--- | :--- | :--- |')
    for (const s of r1Src.sources) {
      lines.push(`| \`[${s.id}]\` | ${sanitizeCell(s.domain)} | ${sanitizeCell(s.title)} | ${s.url} |`)
    }
    lines.push('')
  }

  lines.push('## Round 2 Deep-Dive Sources (`[R2-XX]`)', '')
  if (r2Annotated.length === 0) {
    lines.push('No valid Round 2 external sources found.', '')
  } else {
    lines.push('| ID | New? | Domain | Title | URL |')
    lines.push('| :--- | :---: | :--- | :--- | :--- |')
    for (const s of r2Annotated) {
      lines.push(`| \`[${s.id}]\` | ${s.newInRound2 ? 'Yes' : 'Repeat'} | ${sanitizeCell(s.domain)} | ${sanitizeCell(s.title)} | ${s.url} |`)
    }
    lines.push('')
  }

  return {
    ok,
    evidenceIndex,
    sourceLedgerMarkdown: lines.join('\n'),
  }
}

function parseCliArgs(argv) {
  const opts = {
    dir: '',
    minR1Words: 600,
    minR2Words: 400,
    minR1Sources: 3,
    minR2Sources: 2,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--dir' && argv[i + 1]) opts.dir = argv[++i]
    else if (a === '--min-r1-words' && argv[i + 1]) opts.minR1Words = Number(argv[++i])
    else if (a === '--min-r2-words' && argv[i + 1]) opts.minR2Words = Number(argv[++i])
    else if (a === '--min-r1-sources' && argv[i + 1]) opts.minR1Sources = Number(argv[++i])
    else if (a === '--min-r2-sources' && argv[i + 1]) opts.minR2Sources = Number(argv[++i])
    else if (!opts.dir && !a.startsWith('--')) opts.dir = a
  }
  return opts
}

function readRound2Reports(r2Dir) {
  if (!fs.existsSync(r2Dir) || !fs.statSync(r2Dir).isDirectory()) return ''
  const parts = []
  const mainReport = path.join(r2Dir, 'raw-report.md')
  if (fs.existsSync(mainReport)) parts.push(fs.readFileSync(mainReport, 'utf8'))
  for (const name of fs.readdirSync(r2Dir).sort()) {
    if (/^drill-\d+-raw\.md$/i.test(name)) {
      parts.push(fs.readFileSync(path.join(r2Dir, name), 'utf8'))
    }
  }
  return parts.join('\n\n')
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.dir) {
    console.error(
      'Usage: node workflows/deep-research-learning-doc/build-learning-index.mjs --dir <outputs/learning-docs/date-slug>',
    )
    process.exit(1)
  }
  const absDir = path.resolve(opts.dir)
  fs.mkdirSync(absDir, { recursive: true })
  const readOpt = (...segs) => {
    const fp = path.join(absDir, ...segs)
    return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : ''
  }

  const { ok, evidenceIndex, sourceLedgerMarkdown } = buildLearningIndex({
    dirPath: absDir,
    round1RawText: readOpt('round-1', 'raw-report.md'),
    round1SourcesText: readOpt('round-1', 'sources.json'),
    analysisText: readOpt('analysis-round-1.md'),
    round2RawText: readRound2Reports(path.join(absDir, 'round-2')),
    round2SourcesText: readOpt('round-2', 'sources.json'),
    minR1Words: Number.isFinite(opts.minR1Words) ? opts.minR1Words : 600,
    minR2Words: Number.isFinite(opts.minR2Words) ? opts.minR2Words : 400,
    minR1Sources: Number.isFinite(opts.minR1Sources) ? opts.minR1Sources : 3,
    minR2Sources: Number.isFinite(opts.minR2Sources) ? opts.minR2Sources : 2,
  })

  fs.writeFileSync(path.join(absDir, 'evidence-index.json'), JSON.stringify(evidenceIndex, null, 2) + '\n', 'utf8')
  fs.writeFileSync(path.join(absDir, 'SOURCE_LEDGER.md'), sourceLedgerMarkdown, 'utf8')

  console.log(JSON.stringify(evidenceIndex, null, 2))
  process.exit(ok ? 0 : 1)
}
