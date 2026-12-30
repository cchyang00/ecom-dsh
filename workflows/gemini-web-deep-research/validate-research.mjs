import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SECRET_PATTERNS = [
  { label: 'Shopify token', regex: /shpat_[A-Za-z0-9_]{10,}/ },
  { label: 'Meta token', regex: /EAA[A-Za-z0-9]{20,}/ },
  { label: 'API key', regex: /sk-[A-Za-z0-9_-]{16,}/ },
  { label: 'Google API key', regex: /AIza[0-9A-Za-z_-]{20,}/ },
  { label: 'Bearer token', regex: /Bearer\s+[A-Za-z0-9._-]{16,}/ },
  { label: 'Session token query', regex: /\?token=/i },
]

const PLACEHOLDER_REGEX = /\b(?:TBD|TODO|PLACEHOLDER|FIXME)\b|\{\{|\}\}/
const GEMINI_ERROR_REGEX = /Something went wrong|You['\u2019]ve reached your limit|Sign in to continue|Verify it['\u2019]s you|Enter your password/i
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const HEADING_REGEX = /^#{1,4}\s+\S/gm
const RAW_HTML_REGEX = /<(?:div|script|style|span|iframe)\b/i
const DASH_REGEX = /[\u2013\u2014]/
const BLOCKED_SOURCE_HOSTS = new Set(['gemini.google.com', 'accounts.google.com', 'localhost', '127.0.0.1'])

function countWords(text) {
  const cleaned = String(text ?? '').trim()
  if (!cleaned) return 0
  return cleaned.split(/\s+/).filter(Boolean).length
}

function countHeadings(text) {
  const matches = String(text ?? '').match(HEADING_REGEX)
  return matches ? matches.length : 0
}

function scanTextSafety(text, label, errors) {
  const str = String(text ?? '')
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(str)) {
      errors.push(`Possible leaked secret in ${label} (${pat.label}). Remove credentials before saving or sharing.`)
    }
  }
  const ph = str.match(PLACEHOLDER_REGEX)
  if (ph) {
    errors.push(`Placeholder text found in ${label}: ${ph[0]}`)
  }
  const errHit = str.match(GEMINI_ERROR_REGEX)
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
  return parsed.toString()
}

export function validateResearchOutput({
  dirPath = '',
  rawMarkdown = '',
  sourcesJsonText = '',
  summaryMarkdown = '',
  minWords = 600,
  minSources = 3,
  requireSummary = true,
} = {}) {
  const errors = []
  const warnings = []

  const rawText = String(rawMarkdown ?? '')
  const sourcesText = String(sourcesJsonText ?? '')
  const summaryText = String(summaryMarkdown ?? '')

  const rawWordCount = countWords(rawText)
  const headingCount = countHeadings(rawText)
  const summaryWordCount = countWords(summaryText)

  if (!rawText.trim()) {
    errors.push('raw-report.md is missing or empty.')
  } else {
    scanTextSafety(rawText, 'raw-report.md', errors)
    if (rawWordCount < minWords) {
      errors.push(`raw-report.md word count is too low (${rawWordCount}; minimum ${minWords}).`)
    }
    if (headingCount < 2) {
      errors.push(`raw-report.md needs at least 2 Markdown headings (found ${headingCount}).`)
    }
    if (RAW_HTML_REGEX.test(rawText)) {
      warnings.push('raw-report.md appears to contain raw HTML tags; prefer clean Markdown text.')
    }
  }

  let topic = null
  let date = null
  let geminiChatUrl = null
  const uniqueExternalUrls = new Set()

  if (!sourcesText.trim()) {
    errors.push('sources.json is missing or empty.')
  } else {
    scanTextSafety(sourcesText, 'sources.json', errors)
    let parsed = null
    try {
      parsed = JSON.parse(sourcesText)
    } catch (err) {
      errors.push(`sources.json is invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
    }

    if (parsed && (typeof parsed !== 'object' || Array.isArray(parsed))) {
      errors.push('sources.json root must be a JSON object.')
    } else if (parsed) {
      topic = typeof parsed.topic === 'string' && parsed.topic.trim() ? parsed.topic.trim() : null
      if (!topic) errors.push('sources.json must include a non-empty string "topic".')

      date = typeof parsed.date === 'string' && parsed.date.trim() ? parsed.date.trim() : null
      if (!date || !ISO_DATE_REGEX.test(date)) {
        errors.push(`sources.json "date" must be a YYYY-MM-DD string (got ${JSON.stringify(parsed.date)}).`)
      }

      geminiChatUrl =
        typeof parsed.geminiChatUrl === 'string' && parsed.geminiChatUrl.trim() ? parsed.geminiChatUrl.trim() : null
      if (!geminiChatUrl || !/^https:\/\/gemini\.google\.com\//i.test(geminiChatUrl)) {
        errors.push(
          `sources.json "geminiChatUrl" must start with https://gemini.google.com/ (got ${JSON.stringify(parsed.geminiChatUrl)}).`,
        )
      }

      if (typeof parsed.wordCount !== 'number' || !Number.isFinite(parsed.wordCount) || parsed.wordCount <= 0) {
        errors.push(`sources.json "wordCount" must be a finite positive number (got ${JSON.stringify(parsed.wordCount)}).`)
      }

      if (!Array.isArray(parsed.sources)) {
        errors.push('sources.json "sources" must be an array.')
      } else {
        for (const entry of parsed.sources) {
          const urlRaw = typeof entry === 'string' ? entry : entry && typeof entry === 'object' ? entry.url : ''
          const normalized = normalizeExternalUrl(urlRaw)
          if (normalized) {
            uniqueExternalUrls.add(normalized)
          }
        }
        if (uniqueExternalUrls.size < minSources) {
          errors.push(
            `sources.json needs at least ${minSources} unique external http(s) source URLs (found ${uniqueExternalUrls.size}, excluding gemini.google.com/accounts.google.com/localhost).`,
          )
        }
      }
    }
  }

  if (requireSummary) {
    if (!summaryText.trim()) {
      errors.push('summary.md is missing or empty.')
    } else {
      scanTextSafety(summaryText, 'summary.md', errors)
      if (summaryWordCount < 80) {
        errors.push(`summary.md word count is too low (${summaryWordCount}; minimum 80).`)
      }
      const sumHeadings = countHeadings(summaryText)
      if (sumHeadings < 2) {
        errors.push(`summary.md needs at least 2 Markdown headings (found ${sumHeadings}).`)
      }
      if (DASH_REGEX.test(summaryText)) {
        errors.push('summary.md contains forbidden em dash or en dash characters.')
      }
      const citedKnownUrl = [...uniqueExternalUrls].some((u) => summaryText.includes(u))
      const rawUrlMatch = summaryText.match(/https?:\/\/[^\s)>"']+/g) || []
      const citesExternalInRaw =
        !citedKnownUrl &&
        rawUrlMatch.some((u) => {
          const norm = normalizeExternalUrl(u.replace(/[.,;]+$/, ''))
          return Boolean(norm && rawText.includes(norm))
        })
      if (!citedKnownUrl && !citesExternalInRaw) {
        errors.push('summary.md must cite at least one verified external URL from sources.json or raw-report.md.')
      }
    }
  } else if (summaryText.trim()) {
    scanTextSafety(summaryText, 'summary.md', errors)
    if (DASH_REGEX.test(summaryText)) {
      errors.push('summary.md contains forbidden em dash or en dash characters.')
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    summary: {
      dir: dirPath || null,
      topic,
      date,
      geminiChatUrl,
      rawWordCount,
      headingCount,
      uniqueSourceCount: uniqueExternalUrls.size,
      summaryWordCount,
    },
  }
}

function parseCliArgs(argv) {
  let target = ''
  let minWords = 600
  let minSources = 3
  let requireSummary = true
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--min-words' && argv[i + 1]) minWords = Number(argv[++i])
    else if (a === '--min-sources' && argv[i + 1]) minSources = Number(argv[++i])
    else if (a === '--no-require-summary') requireSummary = false
    else if (!target && !a.startsWith('--')) target = a
  }
  return { target, minWords, minSources, requireSummary }
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2))
  if (!opts.target) {
    console.error(
      'Usage: node workflows/gemini-web-deep-research/validate-research.mjs <output-dir-or-raw-report.md> [--min-words 600] [--min-sources 3] [--no-require-summary]',
    )
    process.exit(1)
  }
  const absTarget = path.resolve(opts.target)
  if (!fs.existsSync(absTarget)) {
    console.error(`FAIL: Target not found: ${absTarget}`)
    process.exit(1)
  }
  const st = fs.statSync(absTarget)
  const dirPath = st.isDirectory() ? absTarget : path.dirname(absTarget)
  const rawPath = st.isDirectory() ? path.join(dirPath, 'raw-report.md') : absTarget
  const sourcesPath = path.join(dirPath, 'sources.json')
  const summaryPath = path.join(dirPath, 'summary.md')

  const rawMarkdown = fs.existsSync(rawPath) ? fs.readFileSync(rawPath, 'utf8') : ''
  const sourcesJsonText = fs.existsSync(sourcesPath) ? fs.readFileSync(sourcesPath, 'utf8') : ''
  const summaryMarkdown = fs.existsSync(summaryPath) ? fs.readFileSync(summaryPath, 'utf8') : ''

  const result = validateResearchOutput({
    dirPath,
    rawMarkdown,
    sourcesJsonText,
    summaryMarkdown,
    minWords: Number.isFinite(opts.minWords) && opts.minWords >= 0 ? opts.minWords : 600,
    minSources: Number.isFinite(opts.minSources) && opts.minSources >= 0 ? opts.minSources : 3,
    requireSummary: opts.requireSummary,
  })
  console.log(JSON.stringify(result, null, 2))
  process.exit(result.ok ? 0 : 1)
}
