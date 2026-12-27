// In-app GitHub updater: checks behind/ahead commits against origin and runs scripts/update.mjs cleanly.

import { spawnSync } from 'node:child_process'
import path from 'node:path'

function runGit(cwd, args, timeout = 10_000) {
  return spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    timeout,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

const DEFAULT_REPO_URL = 'https://github.com/cchyang00/ecom-dsh'
const DEFAULT_BRANCH = 'main'

function normalizeGitHubRepoUrl(rawUrl) {
  const s = String(rawUrl || '').trim()
  if (!s) return DEFAULT_REPO_URL
  const sshMatch = s.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/i)
  if (sshMatch) return `https://github.com/${sshMatch[1]}/${sshMatch[2]}`
  const httpsMatch = s.match(/^https?:\/\/github\.com\/([^/]+)\/(.+?)(?:\.git)?\/?$/i)
  if (httpsMatch) return `https://github.com/${httpsMatch[1]}/${httpsMatch[2]}`
  return s.replace(/\.git$/i, '').replace(/\/+$/, '') || DEFAULT_REPO_URL
}

export function getInstallShareInfo({ workspaceRoot = process.cwd() } = {}) {
  const cwd = path.resolve(workspaceRoot)
  const remoteRes = runGit(cwd, ['remote', 'get-url', 'origin'])
  const branchRes = runGit(cwd, ['rev-parse', '--abbrev-ref', 'HEAD'])

  const repoUrl = normalizeGitHubRepoUrl(remoteRes.status === 0 ? remoteRes.stdout : DEFAULT_REPO_URL)
  const rawBranch = branchRes.status === 0 ? (branchRes.stdout || '').trim() : ''
  const branch = rawBranch && rawBranch !== 'HEAD' ? rawBranch : DEFAULT_BRANCH

  const ghMatch = repoUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/i)
  const rawBase = ghMatch
    ? `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/${branch}`
    : `https://raw.githubusercontent.com/cchyang00/ecom-dsh/${branch}`

  return {
    ok: true,
    repoUrl,
    branch,
    windowsCommand: `irm ${rawBase}/scripts/quick-install.ps1 | iex`,
    macCommand: `curl -fsSL ${rawBase}/scripts/quick-install.sh | bash`,
    updateCommand: 'pnpm run update',
  }
}

export function checkForUpdates({ workspaceRoot = process.cwd(), fetchRemote = true } = {}) {
  const cwd = path.resolve(workspaceRoot)
  const branchRes = runGit(cwd, ['rev-parse', '--abbrev-ref', 'HEAD'])
  const headRes = runGit(cwd, ['rev-parse', '--short', 'HEAD'])
  const statusRes = runGit(cwd, ['status', '--porcelain'])

  if (branchRes.status !== 0 || headRes.status !== 0) {
    return {
      ok: false,
      error: 'This folder is not connected to a git repository.',
      checkedAt: new Date().toISOString(),
    }
  }

  const branch = (branchRes.stdout || '').trim() || 'main'
  const localCommit = (headRes.stdout || '').trim()
  const dirtyTrackedCount = (statusRes.stdout || '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.length > 0 && !line.startsWith('??')).length

  let offline = false
  if (fetchRemote) {
    const fetchRes = runGit(cwd, ['fetch', 'origin', '--quiet'], 12_000)
    if (fetchRes.status !== 0) {
      offline = true
    }
  }

  const remoteRef = `origin/${branch}`
  const remoteRes = runGit(cwd, ['rev-parse', '--short', remoteRef])
  const remoteCommit = remoteRes.status === 0 ? (remoteRes.stdout || '').trim() : ''

  let behindCount = 0
  let aheadCount = 0
  let incomingCommits = []
  if (remoteCommit) {
    const countRes = runGit(cwd, ['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`])
    if (countRes.status === 0) {
      const parts = (countRes.stdout || '').trim().split(/\s+/).map(Number)
      aheadCount = Number.isFinite(parts[0]) ? parts[0] : 0
      behindCount = Number.isFinite(parts[1]) ? parts[1] : 0
    }
    if (behindCount > 0) {
      const logRes = runGit(cwd, ['log', `HEAD..${remoteRef}`, '--oneline', '-n', '8'])
      if (logRes.status === 0) {
        incomingCommits = (logRes.stdout || '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      }
    }
  }

  return {
    ok: true,
    branch,
    localCommit,
    remoteCommit,
    behindCount,
    aheadCount,
    upToDate: behindCount === 0,
    dirtyTrackedCount,
    incomingCommits,
    offline,
    installInfo: getInstallShareInfo({ workspaceRoot: cwd }),
    checkedAt: new Date().toISOString(),
  }
}

export function applyUpdates({ workspaceRoot = process.cwd() } = {}) {
  const cwd = path.resolve(workspaceRoot)
  const check = checkForUpdates({ workspaceRoot: cwd, fetchRemote: true })
  if (!check.ok) {
    return check
  }
  if (check.dirtyTrackedCount > 0) {
    return {
      ok: false,
      error: `Update paused: ${check.dirtyTrackedCount} local file(s) have uncommitted edits. Save or revert them first, then try again.`,
      dirtyTrackedCount: check.dirtyTrackedCount,
    }
  }
  const scriptPath = path.join(cwd, 'scripts', 'update.mjs')
  const res = spawnSync(process.execPath, [scriptPath], {
    cwd,
    encoding: 'utf8',
    timeout: 180_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim()
  const outputTail = combined.split(/\r?\n/).slice(-12).join('\n')
  if (res.status !== 0) {
    return {
      ok: false,
      error: 'Update script hit an error.',
      outputTail,
    }
  }
  return {
    ok: true,
    restartRequired: true,
    summary: 'Update complete! Restart the desktop app to load the latest changes.',
    outputTail,
  }
}
