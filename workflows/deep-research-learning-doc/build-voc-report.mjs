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

const BLOCKED_SOURCE_HOSTS = new Set([
  'gemini.google.com',
  'accounts.google.com',
  'localhost',
  '127.0.0.1',
])

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'have', 'from', 'they', 'been',
  'were', 'what', 'when', 'where', 'which', 'their', 'there', 'would', 'could',
  'should', 'about', 'after', 'before', 'other', 'more', 'some', 'into', 'than',
  'then', 'them', 'very', 'just', 'like', 'also', 'only', 'even', 'much', 'many',
  'most', 'make', 'made', 'over', 'back', 'down', 'good', 'great', 'well', 'will',
  'does', 'didn', 'doesn', 'don', 'isn', 'aren', 'wasn', 'weren', 'can', 'cant',
  'really', 'still', 'because', 'while', 'through', 'using', 'used', 'your',
  'ours', 'ourselves', 'yourself', 'myself', 'himself', 'herself', 'itself',
  'here', 'these', 'those', 'both', 'each', 'few', 'own', 'same', 'such', 'too',
  'got', 'get', 'getting', 'gets', 'had', 'has', 'one', 'two', 'three', 'four',
  'five', 'out', 'off', 'all', 'any', 'but', 'not', 'you', 'are', 'was', 'his',
  'her', 'its', 'our', 'who', 'how', 'why', 'now', 'way', 'time', 'day', 'days',
  'thing', 'things', 'want', 'wanted', 'need', 'needed', 'know', 'think', 'bought',
  'buy', 'item', 'product', 'amazon', 'review', 'stars', 'star', 'would', 'little',
])

function scanSecrets(text, label, errors) {
  const s = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(s)) {
      errors.push(`Possible leaked secret in ${label} (${pat.label}). Remove credentials immediately.`)
    }
  }
}

function countWords(text) {
  const clean = String(text ?? '').trim()
  if (!clean) return 0
  return clean.split(/\s+/).filter(Boolean).length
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
  if (BLOCKED_SOURCE_HOSTS.has(parsed.hostname.toLowerCase())) return null
  return parsed.toString()
}

export function parseAmazonRaw(content) {
  const text = String(content ?? '')
  const revBlocks = text
    .split(/(?=^###\s+\[REV-\d+\])/m)
    .filter((b) => /^###\s+\[REV-\d+\]/.test(b.trim()))
  const qaBlocks = text
    .split(/(?=^###\s+\[QA-\d+\])/m)
    .filter((b) => /^###\s+\[QA-\d+\]/.test(b.trim()))

  const reviews = []
  const qas = []
  const errors = []
  const seenIds = new Set()

  for (const block of revBlocks) {
    const header = block.split(/\r?\n/)[0] || ''
    const idMatch = header.match(/\[(REV-\d+)\]/)
    const id = idMatch ? idMatch[1] : 'UNKNOWN'
    const asinMatch = header.match(/ASIN:\s*([A-Z0-9]{10})/i)
    const starMatch = header.match(/([1-5])\s*(?:\u2605|star)/i)
    const dateMatch = header.match(/Date:\s*([A-Za-z0-9,\-\s]+?)(?:\s*\||$)/i)
    const urlMatch = block.match(/\*\*URL:\*\*\s*(https:\/\/(?:www\.)?amazon\.[a-z.]+\/\S+)/i)
    const titleMatch = block.match(/\*\*Title:\*\*\s*(.+)/i)
    const quoteLines = block
      .split(/\r?\n/)
      .filter((l) => l.trim().startsWith('>'))
      .map((l) => l.trim().replace(/^>\s?/, ''))
    const verbatim = quoteLines.join(' ').trim()

    const rowErrors = []
    if (seenIds.has(id)) rowErrors.push('duplicate receipt ID')
    seenIds.add(id)
    if (!asinMatch) rowErrors.push('missing valid 10-char ASIN')
    if (!starMatch) rowErrors.push('missing star rating (1-5)')
    if (!dateMatch || !dateMatch[1].trim()) rowErrors.push('missing review date')
    if (!urlMatch) rowErrors.push('missing direct https://www.amazon.../ URL')
    if (verbatim.length < 20) rowErrors.push('missing or too-short verbatim quote (> lines, min 20 chars)')

    if (rowErrors.length > 0) errors.push(`${id}: ${rowErrors.join('; ')}`)
    reviews.push({
      id,
      asin: asinMatch ? asinMatch[1].toUpperCase() : null,
      stars: starMatch ? Number(starMatch[1]) : null,
      date: dateMatch ? dateMatch[1].trim() : null,
      url: urlMatch ? urlMatch[1].trim() : null,
      title: titleMatch ? titleMatch[1].trim() : '',
      verbatim,
    })
  }

  for (const block of qaBlocks) {
    const header = block.split(/\r?\n/)[0] || ''
    const idMatch = header.match(/\[(QA-\d+)\]/)
    const id = idMatch ? idMatch[1] : 'UNKNOWN'
    const asinMatch = header.match(/ASIN:\s*([A-Z0-9]{10})/i)
    const dateMatch = header.match(/Date:\s*([A-Za-z0-9,\-\s]+?)(?:\s*\||$)/i)
    const urlMatch = block.match(/\*\*URL:\*\*\s*(https:\/\/(?:www\.)?amazon\.[a-z.]+\/\S+)/i)
    const questionMatch = block.match(/\*\*Question:\*\*\s*(.+)/i)
    const answerLines = block
      .split(/\r?\n/)
      .filter((l) => l.trim().startsWith('>'))
      .map((l) => l.trim().replace(/^>\s?/, ''))
    const answer = answerLines.join(' ').trim()

    const rowErrors = []
    if (seenIds.has(id)) rowErrors.push('duplicate receipt ID')
    seenIds.add(id)
    if (!asinMatch) rowErrors.push('missing valid 10-char ASIN')
    if (!urlMatch) rowErrors.push('missing direct https://www.amazon.../ URL')
    if (!questionMatch || questionMatch[1].trim().length < 8) rowErrors.push('missing **Question:** line')
    if (answer.length < 15) rowErrors.push('missing or too-short answer (> lines, min 15 chars)')

    if (rowErrors.length > 0) errors.push(`${id}: ${rowErrors.join('; ')}`)
    qas.push({
      id,
      asin: asinMatch ? asinMatch[1].toUpperCase() : null,
      date: dateMatch ? dateMatch[1].trim() : null,
      url: urlMatch ? urlMatch[1].trim() : null,
      question: questionMatch ? questionMatch[1].trim() : '',
      verbatim: answer,
    })
  }

  return { reviews, qas, errors }
}

export function parseRedditRaw(content) {
  const text = String(content ?? '')
  const blocks = text
    .split(/(?=^###\s+\[RED-\d+\])/m)
    .filter((b) => /^###\s+\[RED-\d+\]/.test(b.trim()))

  const entries = []
  const errors = []
  const seenIds = new Set()

  for (const block of blocks) {
    const header = block.split(/\r?\n/)[0] || ''
    const idMatch = header.match(/\[(RED-\d+)\]/)
    const id = idMatch ? idMatch[1] : 'UNKNOWN'
    const subMatch = header.match(/r\/([A-Za-z0-9_]+)/)
    const dateMatch = header.match(/Date:\s*([A-Za-z0-9,\-\s]+?)(?:\s*\||$)/i)
    const urlMatch = block.match(/\*\*URL:\*\*\s*(https:\/\/(?:old\.|www\.)?reddit\.com\/r\/\S+)/i)
    const quoteLines = block
      .split(/\r?\n/)
      .filter((l) => l.trim().startsWith('>'))
      .map((l) => l.trim().replace(/^>\s?/, ''))
    const verbatim = quoteLines.join(' ').trim()

    const rowErrors = []
    if (seenIds.has(id)) rowErrors.push('duplicate receipt ID')
    seenIds.add(id)
    if (!subMatch) rowErrors.push('missing subreddit (r/...)')
    if (!urlMatch) rowErrors.push('missing direct reddit.com URL')
    if (verbatim.length < 20) rowErrors.push('missing or too-short verbatim quote (> lines, min 20 chars)')

    if (rowErrors.length > 0) errors.push(`${id}: ${rowErrors.join('; ')}`)
    entries.push({
      id,
      subreddit: subMatch ? `r/${subMatch[1]}` : null,
      date: dateMatch ? dateMatch[1].trim() : null,
      url: urlMatch ? urlMatch[1].trim() : null,
      verbatim,
    })
  }
  return { entries, errors }
}

export function parseGeminiSources(sourcesJsonText) {
  const raw = String(sourcesJsonText ?? '').trim()
  if (!raw) return { sources: [], geminiChatUrl: null, topic: null, date: null, errors: [] }
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch (err) {
    return {
      sources: [],
      geminiChatUrl: null,
      topic: null,
      date: null,
      errors: [`sources.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`],
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      sources: [],
      geminiChatUrl: null,
      topic: null,
      date: null,
      errors: ['sources.json root must be a JSON object.'],
    }
  }
  const errors = []
  const geminiChatUrl = typeof parsed.geminiChatUrl === 'string' ? parsed.geminiChatUrl.trim() : null
  const seenUrls = new Set()
  const sources = []
  const rawList = Array.isArray(parsed.sources) ? parsed.sources : []
  for (const entry of rawList) {
    const rawUrl = typeof entry === 'string' ? entry : entry && typeof entry === 'object' ? entry.url : ''
    const title = typeof entry === 'object' && entry?.title ? String(entry.title).trim() : ''
    const norm = normalizeExternalUrl(rawUrl)
    if (!norm || seenUrls.has(norm)) continue
    seenUrls.add(norm)
    const idx = sources.length + 1
    sources.push({
      id: `SRC-${String(idx).padStart(2, '0')}`,
      title: title || norm,
      url: norm,
    })
  }
  return {
    sources,
    geminiChatUrl,
    topic: typeof parsed.topic === 'string' ? parsed.topic.trim() : null,
    date: typeof parsed.date === 'string' ? parsed.date.trim() : null,
    errors,
  }
}

function tokenizeWords(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ''))
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !STOPWORDS.has(w))
}

function extractAutoTerms(items, limit = 30) {
  const stats = new Map()
  const addHit = (term, item, isBigram) => {
    if (!stats.has(term)) {
      stats.set(term, {
        term,
        isBigram,
        total: 0,
        positive: 0,
        critical: 0,
        reddit: 0,
        sampleIds: [],
      })
    }
    const row = stats.get(term)
    row.total += 1
    if (item.sourceType === 'reddit') row.reddit += 1
    else if (item.stars >= 4) row.positive += 1
    else if (item.stars && item.stars <= 3) row.critical += 1
    if (row.sampleIds.length < 5 && !row.sampleIds.includes(item.id)) {
      row.sampleIds.push(item.id)
    }
  }

  for (const item of items) {
    const tokens = tokenizeWords(`${item.title || ''} ${item.question || ''} ${item.verbatim || ''}`)
    const seenUnigrams = new Set(tokens)
    for (const tok of seenUnigrams) {
      addHit(tok, item, false)
    }
    const seenBigrams = new Set()
    for (let i = 0; i < tokens.length - 1; i += 1) {
      seenBigrams.add(`${tokens[i]} ${tokens[i + 1]}`)
    }
    for (const bg of seenBigrams) {
      addHit(bg, item, true)
    }
  }

  const all = [...stats.values()].filter((r) => (r.isBigram ? r.total >= 2 : r.total >= 2))
  all.sort((a, b) => b.total - a.total || Number(b.isBigram) - Number(a.isBigram) || a.term.localeCompare(b.term))
  return all.slice(0, limit).map(({ isBigram: _b, ...rest }) => rest)
}

function computeCustomKeywordStats(items, keywords) {
  const out = []
  const zero = []
  for (const kwRaw of keywords) {
    const kw = String(kwRaw ?? '').trim()
    if (!kw) continue
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`\\b${escaped}\\b`, 'i')
    let total = 0
    let positive = 0
    let critical = 0
    let reddit = 0
    const sampleIds = []
    for (const item of items) {
      const hay = `${item.title || ''} ${item.question || ''} ${item.verbatim || ''}`
      if (!re.test(hay)) continue
      total += 1
      if (item.sourceType === 'reddit') reddit += 1
      else if (item.stars >= 4) positive += 1
      else if (item.stars && item.stars <= 3) critical += 1
      if (sampleIds.length < 5) sampleIds.push(item.id)
    }
    out.push({ keyword: kw, total, positive, critical, reddit, sampleIds })
    if (total === 0) zero.push(kw)
  }
  out.sort((a, b) => b.total - a.total || a.keyword.localeCompare(b.keyword))
  return { customKeywordStats: out, zeroMentionKeywords: zero }
}

function sanitizeMdCell(text) {
  return String(text ?? '').replace(/\|/g, '/').replace(/[\u2013\u2014]/g, '-')
}

export function buildVocAndEvidenceIndex({
  dirPath = '',
  mode = 'full',
  amazonRawText = '',
  redditRawText = '',
  sourcesJsonText = '',
  geminiReportText = '',
  keywords = [],
  thresholds = {},
} = {}) {
  const cleanMode = String(mode || 'full').trim().toLowerCase() === 'research-only' ? 'research-only' : 'full'
  const errors = []
  const gateFailures = []

  scanSecrets(amazonRawText, 'AMAZON_REVIEWS_RAW.md', errors)
  scanSecrets(redditRawText, 'REDDIT_THREADS_RAW.md', errors)
  scanSecrets(sourcesJsonText, 'sources.json', errors)
  scanSecrets(geminiReportText, 'raw-gemini-report.md', errors)

  const amazon = parseAmazonRaw(amazonRawText)
  const reddit = parseRedditRaw(redditRawText)
  const gemini = parseGeminiSources(sourcesJsonText)
  const rawGeminiWordCount = countWords(geminiReportText)

  errors.push(...amazon.errors, ...reddit.errors, ...gemini.errors)

  const uniqueAsins = [...new Set(amazon.reviews.map((r) => r.asin).filter(Boolean))]
  const posReviews = amazon.reviews.filter((r) => r.stars !== null && r.stars >= 4)
  const critReviews = amazon.reviews.filter((r) => r.stars !== null && r.stars <= 3)

  const minAsins = Number.isFinite(Number(thresholds.minAsins)) ? Number(thresholds.minAsins) : 3
  const minPos = Number.isFinite(Number(thresholds.minPos)) ? Number(thresholds.minPos) : 15
  const minCrit = Number.isFinite(Number(thresholds.minCrit)) ? Number(thresholds.minCrit) : 8
  const minQa = Number.isFinite(Number(thresholds.minQa)) ? Number(thresholds.minQa) : 8
  const minReddit = Number.isFinite(Number(thresholds.minReddit)) ? Number(thresholds.minReddit) : 10
  const minSources = Number.isFinite(Number(thresholds.minSources)) ? Number(thresholds.minSources) : 3

  if (cleanMode === 'full') {
    if (uniqueAsins.length < minAsins) {
      gateFailures.push(`Only ${uniqueAsins.length} unique Amazon ASINs found (minimum ${minAsins} required).`)
    }
    if (posReviews.length < minPos) {
      gateFailures.push(`Only ${posReviews.length} verified 4-5 star Amazon reviews (minimum ${minPos} required).`)
    }
    if (critReviews.length < minCrit) {
      gateFailures.push(`Only ${critReviews.length} verified 1-3 star Amazon reviews (minimum ${minCrit} required).`)
    }
    if (amazon.qas.length < minQa) {
      gateFailures.push(`Only ${amazon.qas.length} verified Amazon Q&A entries (minimum ${minQa} required).`)
    }
    if (reddit.entries.length < minReddit) {
      gateFailures.push(`Only ${reddit.entries.length} verified Reddit comments (minimum ${minReddit} required).`)
    }
    if (gemini.sources.length < minSources) {
      gateFailures.push(`Only ${gemini.sources.length} unique external Gemini sources (minimum ${minSources} required).`)
    }
  } else {
    if (gemini.sources.length < minSources) {
      gateFailures.push(`Only ${gemini.sources.length} unique external sources in sources.json (minimum ${minSources} required).`)
    }
    if (rawGeminiWordCount < 600 && reddit.entries.length < 5) {
      gateFailures.push(
        `research-only mode requires raw-gemini-report.md >= 600 words (got ${rawGeminiWordCount}) or >= 5 Reddit comments (got ${reddit.entries.length}).`,
      )
    }
  }

  const combinedItems = [
    ...amazon.reviews.map((r) => ({ ...r, sourceType: 'amazon-review' })),
    ...amazon.qas.map((q) => ({ ...q, sourceType: 'amazon-qa', stars: null })),
    ...reddit.entries.map((r) => ({ ...r, sourceType: 'reddit', stars: null })),
  ]
  const topTerms = extractAutoTerms(combinedItems, 30)
  const cleanKeywords = [...new Set((Array.isArray(keywords) ? keywords : []).map((k) => String(k).trim()).filter(Boolean))]
  const { customKeywordStats, zeroMentionKeywords } = computeCustomKeywordStats(combinedItems, cleanKeywords)

  const ok = errors.length === 0 && gateFailures.length === 0
  const evidenceIndex = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    dir: dirPath || null,
    mode: cleanMode,
    ok,
    verdict: ok ? 'PASS' : 'FAIL_INCOMPLETE_RECEIPTS',
    topic: gemini.topic || null,
    date: gemini.date || null,
    geminiChatUrl: gemini.geminiChatUrl || null,
    counts: {
      uniqueAsins: uniqueAsins.length,
      totalAmazonReviews: amazon.reviews.length,
      positive4to5Star: posReviews.length,
      critical1to3Star: critReviews.length,
      amazonQA: amazon.qas.length,
      redditComments: reddit.entries.length,
      geminiSources: gemini.sources.length,
      rawGeminiWordCount,
    },
    asins: uniqueAsins,
    validIds: {
      rev: amazon.reviews.map((r) => r.id),
      qa: amazon.qas.map((q) => q.id),
      red: reddit.entries.map((r) => r.id),
      src: gemini.sources.map((s) => s.id),
    },
    sources: gemini.sources,
    topTerms,
    customKeywordStats,
    zeroMentionKeywords,
    gateFailures,
    errors,
  }

  const lines = [
    '# Verified VoC Frequency & Evidence Report',
    '',
    `- **Verdict:** \`${evidenceIndex.verdict}\` (mode: \`${cleanMode}\`)`,
    `- **Unique Amazon ASINs:** ${uniqueAsins.length}${uniqueAsins.length ? ` (${uniqueAsins.join(', ')})` : ''}`,
    `- **Amazon 4-5 star:** ${posReviews.length} | **Amazon 1-3 star:** ${critReviews.length} | **Amazon Q&A:** ${amazon.qas.length}`,
    `- **Reddit comments:** ${reddit.entries.length} | **External Gemini sources:** ${gemini.sources.length} | **Gemini report words:** ${rawGeminiWordCount}`,
    '',
  ]

  if (gateFailures.length > 0 || errors.length > 0) {
    lines.push('## Gate Failures & Formatting Errors', '')
    for (const f of gateFailures) lines.push(`- [GATE] ${sanitizeMdCell(f)}`)
    for (const e of errors) lines.push(`- [FORMAT] ${sanitizeMdCell(e)}`)
    lines.push('')
  }

  lines.push('## Auto-Extracted Top Terms & Phrases (Zero Guessing)', '')
  if (topTerms.length === 0) {
    lines.push('No repeated terms found yet.', '')
  } else {
    lines.push('| Term / Phrase | Total | 4-5 star | 1-3 star | Reddit | Sample Receipts |')
    lines.push('| :--- | :---: | :---: | :---: | :---: | :--- |')
    for (const row of topTerms) {
      lines.push(
        `| ${sanitizeMdCell(row.term)} | ${row.total} | ${row.positive} | ${row.critical} | ${row.reddit} | ${row.sampleIds.map((id) => `[${id}]`).join(', ')} |`,
      )
    }
    lines.push('')
  }

  if (customKeywordStats.length > 0) {
    lines.push('## Checked Hypothesis Keywords', '')
    lines.push('| Keyword | Total | 4-5 star | 1-3 star | Reddit | Sample Receipts |')
    lines.push('| :--- | :---: | :---: | :---: | :---: | :--- |')
    for (const row of customKeywordStats) {
      lines.push(
        `| ${sanitizeMdCell(row.keyword)} | ${row.total} | ${row.positive} | ${row.critical} | ${row.reddit} | ${row.sampleIds.map((id) => `[${id}]`).join(', ') || 'None'} |`,
      )
    }
    lines.push('')
    lines.push('## Zero-Mention Terms (Do Not Assume Without Receipts)', '')
    lines.push(
      zeroMentionKeywords.length > 0
        ? zeroMentionKeywords.map((w) => `\`${sanitizeMdCell(w)}\``).join(', ')
        : 'All checked keywords appeared in raw receipts.',
    )
    lines.push('')
  }

  lines.push('## Verified External Source IDs', '')
  if (gemini.sources.length === 0) {
    lines.push('No external sources parsed from sources.json.', '')
  } else {
    for (const s of gemini.sources) {
      lines.push(`- **[${s.id}]** ${sanitizeMdCell(s.title)} (${s.url})`)
    }
    lines.push('')
  }

  return {
    ok,
    evidenceIndex,
    vocReportMarkdown: lines.join('\n'),
  }
}

function parseCliArgs(argv) {
  const opts = {
    dir: '',
    mode: '',
    keywords: [],
    thresholds: {},
  }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--dir' && argv[i + 1]) opts.dir = argv[++i]
    else if (a === '--mode' && argv[i + 1]) opts.mode = argv[++i]
    else if (a === '--keywords' && argv[i + 1]) {
      opts.keywords = String(argv[++i]).split(',').map((s) => s.trim()).filter(Boolean)
    } else if (a === '--min-asins' && argv[i + 1]) opts.thresholds.minAsins = Number(argv[++i])
    else if (a === '--min-pos' && argv[i + 1]) opts.thresholds.minPos = Number(argv[++i])
    else if (a === '--min-crit' && argv[i + 1]) opts.thresholds.minCrit = Number(argv[++i])
    else if (a === '--min-qa' && argv[i + 1]) opts.thresholds.minQa = Number(argv[++i])
    else if (a === '--min-reddit' && argv[i + 1]) opts.thresholds.minReddit = Number(argv[++i])
    else if (a === '--min-sources' && argv[i + 1]) opts.thresholds.minSources = Number(argv[++i])
    else if (!opts.dir && !a.startsWith('--')) opts.dir = a
  }
  return opts
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.dir) {
    console.error(
      'Usage: node workflows/deep-research-learning-doc/build-voc-report.mjs --dir <outputs/learning-docs/date-slug> [--mode full|research-only] [--keywords "a,b"]',
    )
    process.exit(1)
  }
  const absDir = path.resolve(opts.dir)
  fs.mkdirSync(absDir, { recursive: true })

  let scopeMode = ''
  let scopeKeywords = []
  const scopePath = path.join(absDir, 'scope.json')
  if (fs.existsSync(scopePath)) {
    try {
      const scope = JSON.parse(fs.readFileSync(scopePath, 'utf8'))
      if (scope?.mode) scopeMode = String(scope.mode)
      if (Array.isArray(scope?.keywords)) scopeKeywords = scope.keywords
    } catch {
      // Ignore unreadable scope.json here; validator reports missing artifacts loudly.
    }
  }

  const readOpt = (filename) => {
    const fp = path.join(absDir, filename)
    return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : ''
  }

  const geminiReportText = readOpt('raw-gemini-report.md') || readOpt('raw-report.md')
  const { ok, evidenceIndex, vocReportMarkdown } = buildVocAndEvidenceIndex({
    dirPath: absDir,
    mode: opts.mode || scopeMode || 'full',
    amazonRawText: readOpt('AMAZON_REVIEWS_RAW.md'),
    redditRawText: readOpt('REDDIT_THREADS_RAW.md'),
    sourcesJsonText: readOpt('sources.json'),
    geminiReportText,
    keywords: opts.keywords.length > 0 ? opts.keywords : scopeKeywords,
    thresholds: opts.thresholds,
  })

  fs.writeFileSync(path.join(absDir, 'evidence-index.json'), JSON.stringify(evidenceIndex, null, 2) + '\n', 'utf8')
  fs.writeFileSync(path.join(absDir, 'VOC_FREQUENCY_REPORT.md'), vocReportMarkdown, 'utf8')

  console.log(JSON.stringify(evidenceIndex, null, 2))
  process.exit(ok ? 0 : 1)
}
