import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { getBot, resolveInside } from './store.js'

const MUTATING_TOOLS = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'multi_edit',
  'patch',
  'bash',
  'pwsh',
  'bot_create',
  'bot_update',
  'workflow_save',
])

const CONTENT_WRITE_TOOLS = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'multi_edit',
  'patch',
  'bot_create',
  'bot_update',
])

const READ_TOOLS = new Set(['read', 'read_file', 'view_file'])

const SECRET_PATTERNS = [
  { label: 'API key (sk-...)', re: /\bsk-[a-zA-Z0-9_-]{16,}/ },
  { label: 'API key (ck_...)', re: /\bck_[a-zA-Z0-9_-]{12,}/ },
  { label: 'Shopify token (shpat_...)', re: /\bshpat_[a-zA-Z0-9_-]{12,}/ },
  { label: 'GitHub token (ghp_...)', re: /\bghp_[a-zA-Z0-9]{16,}/ },
  { label: 'Meta token (EAA...)', re: /\bEAA[a-zA-Z0-9]{20,}/ },
  { label: 'Bearer token', re: /Bearer\s+[a-zA-Z0-9._-]{16,}/i },
  { label: 'Private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
]

function normalizePosix(p) {
  return String(p ?? '').replaceAll('\\', '/').replace(/\/+/g, '/').toLowerCase()
}

function extractTargetPath(args) {
  if (!args || typeof args !== 'object') return ''
  return String(args.path ?? args.Path ?? args.file_path ?? args.filePath ?? args.target ?? '').trim()
}

function extractContentFields(args) {
  if (!args || typeof args !== 'object') return []
  const fields = []
  for (const key of [
    'content',
    'Content',
    'new_string',
    'replacement',
    'Replacement',
    'starterSkillBody',
    'workflow',
    'instructions',
    'communicationStyle',
  ]) {
    if (typeof args[key] === 'string' && args[key].length > 0) {
      fields.push({ key, text: args[key] })
    }
  }
  if (Array.isArray(args.Edits)) {
    for (const e of args.Edits) {
      if (e && typeof e.Replacement === 'string') fields.push({ key: 'Edits.Replacement', text: e.Replacement })
    }
  }
  if (Array.isArray(args.bakedSkills)) {
    for (const sk of args.bakedSkills) {
      if (sk && typeof sk.content === 'string') fields.push({ key: 'bakedSkills.content', text: sk.content })
    }
  }
  return fields
}

function isRuleOrValidatorPath(targetPath) {
  const norm = normalizePosix(targetPath)
  return (
    norm.endsWith('/rules.json') ||
    norm === 'rules.json' ||
    norm.includes('/validators/') ||
    norm.startsWith('validators/')
  )
}

export class SessionGuardTracker {
  constructor() {
    this.sessions = new Map()
  }

  get(sessionId) {
    const key = sessionId || '__default__'
    if (!this.sessions.has(key)) {
      this.sessions.set(key, {
        readPaths: new Set(),
        mutatedThisTurn: false,
        validatedAfterMutation: false,
        steerCountThisTurn: 0,
        lastValidatedResult: null,
      })
    }
    return this.sessions.get(key)
  }

  onCompaction(sessionId) {
    const st = this.get(sessionId)
    st.readPaths.clear()
  }

  onTurnStart(sessionId) {
    const st = this.get(sessionId)
    st.mutatedThisTurn = false
    st.validatedAfterMutation = false
    st.steerCountThisTurn = 0
  }

  delete(sessionId) {
    this.sessions.delete(sessionId || '__default__')
  }
}

export function resolveBotForAgent(rootDir, agent, agentPresets) {
  let presetId = null
  try {
    if (agentPresets && typeof agentPresets.presetForSession === 'function' && agent?.session) {
      presetId = agentPresets.presetForSession(agent.session)
    }
  } catch {
    presetId = null
  }
  if (!presetId) {
    presetId = agent?.agentPreset || agent?.presetId || null
  }
  if (typeof presetId !== 'string' || !presetId.startsWith('bot-')) {
    return null
  }
  const botId = presetId.slice(4)
  if (!botId) return null
  try {
    return getBot(rootDir, botId, { includeSkillBodies: false })
  } catch {
    return null
  }
}

function hasReadReference(readPaths, skillDirRel, refRel) {
  const cleanRef = normalizePosix(refRel).replace(/^\.\//, '')
  const cleanFull = normalizePosix(path.posix.join(skillDirRel || '', cleanRef))
  for (const rawRead of readPaths) {
    const norm = normalizePosix(rawRead)
    if (norm === cleanFull || norm.endsWith('/' + cleanFull) || norm.endsWith('/' + cleanRef) || norm === cleanRef) {
      return true
    }
  }
  return false
}

export function evaluatePreToolGuard({ bot, toolName, args, state }) {
  if (!bot || !Array.isArray(bot.skills) || !state) {
    return { kind: 'allow' }
  }
  const tool = String(toolName || '').trim().toLowerCase()

  // Gate 1: Required reference files must be read before mutating actions.
  if (MUTATING_TOOLS.has(tool)) {
    const missing = []
    for (const sk of bot.skills) {
      const reqRefs = sk?.rules?.requireReadReferences
      if (!Array.isArray(reqRefs) || reqRefs.length === 0) continue
      for (const ref of reqRefs) {
        if (!hasReadReference(state.readPaths, sk.skillDir, ref)) {
          const displayPath = sk.skillDir ? `${sk.skillDir}/${ref}`.replaceAll('\\', '/') : ref
          missing.push(`${sk.name}: ${displayPath}`)
        }
      }
    }
    if (missing.length > 0) {
      return {
        kind: 'deny',
        reason: `Hard Skill Gate: Read required reference file(s) before making edits or running commands:\n- ${missing.join('\n- ')}`,
      }
    }
  }

  // Gate 2: Banned patterns on write/edit contents (skip rules.json and validators/ scripts).
  if (CONTENT_WRITE_TOOLS.has(tool)) {
    const targetPath = extractTargetPath(args)
    if (!isRuleOrValidatorPath(targetPath)) {
      const contents = extractContentFields(args)
      for (const sk of bot.skills) {
        const patterns = sk?.rules?.bannedPatterns
        if (!Array.isArray(patterns) || patterns.length === 0) continue
        for (const bp of patterns) {
          if (!bp || !bp.pattern) continue
          let regex
          try {
            regex = new RegExp(bp.pattern, bp.flags || '')
          } catch {
            continue
          }
          for (const field of contents) {
            if (regex.test(field.text)) {
              return {
                kind: 'deny',
                reason: `Hard Skill Gate (${sk.name}): Blocked banned pattern in ${field.key} (${bp.reason || bp.pattern}).`,
              }
            }
          }
        }
      }
    }
  }

  return { kind: 'allow' }
}

export function observeToolResult({ toolName, args, result, state }) {
  if (!state) return
  const tool = String(toolName || '').trim().toLowerCase()

  if (READ_TOOLS.has(tool)) {
    const p = extractTargetPath(args)
    if (p) state.readPaths.add(normalizePosix(p))
    return
  }

  if (tool === 'bot_validate') {
    const val = result?.value ?? result
    const passed = val && typeof val === 'object' ? val.ok === true : false
    if (passed) {
      state.validatedAfterMutation = true
      state.lastValidatedResult = val
    }
    return
  }

  if (MUTATING_TOOLS.has(tool)) {
    const isErr = Boolean(result?.isError || result?.error || result?.ok === false)
    if (!isErr) {
      state.mutatedThisTurn = true
      state.validatedAfterMutation = false
    }
  }
}

export function evaluateTurnStoppingGuard({ bot, state, maxSteers = 2 }) {
  if (!bot || !Array.isArray(bot.skills) || !state) {
    return { shouldSteer: false }
  }
  const requiresValidation = bot.skills.some(
    (sk) => sk?.rules?.requireValidatorPassBeforeDone === true,
  )
  if (!requiresValidation) return { shouldSteer: false }
  if (!state.mutatedThisTurn || state.validatedAfterMutation) {
    return { shouldSteer: false }
  }
  if (state.steerCountThisTurn >= maxSteers) {
    return { shouldSteer: false }
  }
  state.steerCountThisTurn += 1
  return {
    shouldSteer: true,
    message:
      `Hard Revalidation Gate: You made changes during this turn and bot "${bot.id}" requires passing validation before finishing. ` +
      `Call \`bot_validate\` (botId: "${bot.id}"), confirm every referenced file exists on disk with zero placeholders or unverified claims, fix any failing check, and then report back.`,
  }
}

function collectTextFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectTextFiles(full, out)
    } else if (/\.(md|json|txt|yml|yaml|mjs|js)$/i.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

export function runBotValidation(rootDir, { botId, targetPath = '' } = {}) {
  const bot = getBot(rootDir, botId, { includeSkillBodies: true })
  const checks = []
  const ranScripts = []

  // 1. Verify declared skills resolve.
  for (const sk of bot.skills || []) {
    checks.push({
      name: `skill:${sk.name}`,
      ok: Boolean(sk.found),
      detail: sk.found ? `Resolved at ${sk.path}` : `Missing SKILL.md for "${sk.name}"`,
      source: 'integrity',
    })
    if (sk.rulesError) {
      checks.push({
        name: `rules:${sk.name}`,
        ok: false,
        detail: `Invalid rules.json: ${sk.rulesError}`,
        source: 'integrity',
      })
    } else if (sk.hasRules) {
      checks.push({
        name: `rules:${sk.name}`,
        ok: true,
        detail: 'rules.json parsed cleanly',
        source: 'integrity',
      })
    }
    if (sk.rules && sk.skillDir) {
      for (const ref of sk.rules.requireReadReferences || []) {
        const absRef = path.resolve(rootDir, sk.skillDir, ref)
        const exists = fs.existsSync(absRef) && fs.statSync(absRef).isFile()
        checks.push({
          name: `ref:${sk.name}/${ref}`,
          ok: exists,
          detail: exists ? 'Reference file exists' : `Missing required reference: ${absRef}`,
          source: 'no-hallucination',
        })
      }
      for (const valScript of sk.rules.validators || []) {
        const absVal = path.resolve(rootDir, sk.skillDir, valScript)
        const exists = fs.existsSync(absVal) && fs.statSync(absVal).isFile()
        checks.push({
          name: `validator-file:${sk.name}/${valScript}`,
          ok: exists,
          detail: exists ? 'Validator script exists' : `Missing validator script: ${absVal}`,
          source: 'no-hallucination',
        })
      }
    }
  }

  // 2. Verify attached workflows exist on disk.
  for (const wfSlug of bot.workflows || []) {
    const wfPath = path.resolve(rootDir, 'workflows', wfSlug, 'workflow.json')
    let wfOk = false
    let wfDetail = `Missing workflows/${wfSlug}/workflow.json`
    if (fs.existsSync(wfPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(wfPath, 'utf8'))
        wfOk = Array.isArray(parsed.nodes) && parsed.nodes.length > 0
        wfDetail = wfOk ? `Workflow valid (${parsed.nodes.length} nodes)` : 'Workflow has no nodes'
      } catch (err) {
        wfDetail = `Malformed workflow.json: ${err instanceof Error ? err.message : String(err)}`
      }
    }
    checks.push({
      name: `workflow:${wfSlug}`,
      ok: wfOk,
      detail: wfDetail,
      source: 'no-hallucination',
    })
  }

  // 3. Scan bot directory files for secrets and banned patterns.
  const botAbsDir = bot.storageDir ? path.resolve(bot.storageDir) : resolveInside(path.join(rootDir, 'bots'), bot.id)
  const files = collectTextFiles(botAbsDir)
  const bannedList = []
  for (const sk of bot.skills || []) {
    for (const bp of sk?.rules?.bannedPatterns || []) {
      if (bp?.pattern) {
        try {
          bannedList.push({ skill: sk.name, reason: bp.reason || bp.pattern, re: new RegExp(bp.pattern, bp.flags || '') })
        } catch {
          // Skip invalid regexes (already surfaced if needed).
        }
      }
    }
  }

  let secretHits = 0
  let bannedHits = 0
  for (const f of files) {
    const rel = path.relative(rootDir, f).replaceAll(path.sep, '/')
    const text = fs.readFileSync(f, 'utf8')
    for (const sp of SECRET_PATTERNS) {
      if (sp.re.test(text)) {
        secretHits += 1
        checks.push({
          name: `secret:${rel}`,
          ok: false,
          detail: `Detected potential secret (${sp.label})`,
          source: 'security',
        })
      }
    }
    if (!isRuleOrValidatorPath(rel)) {
      for (const bp of bannedList) {
        if (bp.re.test(text)) {
          bannedHits += 1
          checks.push({
            name: `banned:${rel}`,
            ok: false,
            detail: `[${bp.skill}] ${bp.reason}`,
            source: 'rules',
          })
        }
      }
    }
  }
  if (secretHits === 0) {
    checks.push({
      name: 'security:no-secrets',
      ok: true,
      detail: `Scanned ${files.length} bot file(s); zero secret patterns found`,
      source: 'security',
    })
  }
  if (bannedHits === 0 && bannedList.length > 0) {
    checks.push({
      name: 'rules:banned-patterns',
      ok: true,
      detail: `Scanned ${files.length} bot file(s); zero banned pattern hits`,
      source: 'rules',
    })
  }

  // 4. Execute every declared validator script.
  const seenScripts = new Set()
  for (const sk of bot.skills || []) {
    if (!sk.skillDir) continue
    const list = [
      ...((sk.rules && Array.isArray(sk.rules.validators) ? sk.rules.validators : [])),
      ...((Array.isArray(sk.validators) ? sk.validators : [])),
    ]
    for (const relScript of list) {
      const absScript = path.resolve(rootDir, sk.skillDir, relScript)
      if (!fs.existsSync(absScript) || seenScripts.has(absScript)) continue
      seenScripts.add(absScript)
      const args = [absScript, '--root', rootDir, '--bot', bot.id]
      if (targetPath) args.push('--target', String(targetPath))
      try {
        const stdout = execFileSync(process.execPath, args, {
          encoding: 'utf8',
          timeout: 15000,
          stdio: ['ignore', 'pipe', 'pipe'],
        })
        let parsed = null
        try {
          parsed = JSON.parse(stdout.trim())
        } catch {
          parsed = null
        }
        if (parsed && Array.isArray(parsed.checks)) {
          for (const c of parsed.checks) {
            checks.push({
              name: c.name || path.basename(absScript),
              ok: Boolean(c.ok),
              detail: String(c.detail || ''),
              source: `validator:${sk.name}`,
            })
          }
        } else {
          checks.push({
            name: `script:${path.basename(absScript)}`,
            ok: true,
            detail: stdout.trim().slice(0, 240) || 'Passed (exit 0)',
            source: `validator:${sk.name}`,
          })
        }
        ranScripts.push({ script: path.relative(rootDir, absScript).replaceAll(path.sep, '/'), ok: true })
      } catch (err) {
        const out = String(err?.stdout || err?.stderr || err?.message || 'Validator failed').trim()
        let parsed = null
        try {
          parsed = JSON.parse(out)
        } catch {
          parsed = null
        }
        if (parsed && Array.isArray(parsed.checks)) {
          for (const c of parsed.checks) {
            checks.push({
              name: c.name || path.basename(absScript),
              ok: Boolean(c.ok),
              detail: String(c.detail || ''),
              source: `validator:${sk.name}`,
            })
          }
        } else {
          checks.push({
            name: `script:${path.basename(absScript)}`,
            ok: false,
            detail: out.slice(0, 320),
            source: `validator:${sk.name}`,
          })
        }
        ranScripts.push({ script: path.relative(rootDir, absScript).replaceAll(path.sep, '/'), ok: false })
      }
    }
  }

  const passed = checks.filter((c) => c.ok).length
  const failed = checks.length - passed
  return {
    ok: failed === 0,
    botId: bot.id,
    botName: bot.name,
    passed,
    failed,
    total: checks.length,
    summary: failed === 0 ? `All ${passed} checks passed` : `${failed} of ${checks.length} checks failed`,
    checks,
    ranScripts,
  }
}
