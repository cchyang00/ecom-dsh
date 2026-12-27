// Automatic file checkpoints and 1-click Undo / Rewind (Claude Code-style safety net).

import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const MAX_CHECKPOINTS = 50
const MAX_SNAPSHOT_BYTES = 5 * 1024 * 1024

export function getCheckpointDir(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_OPS_CHECKPOINTS_DIR) {
    return path.resolve(process.env.ECOM_OPS_CHECKPOINTS_DIR)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-ops', 'checkpoints')
}

function getIndexPath(baseDir) {
  return path.join(baseDir, 'index.json')
}

function loadIndex(baseDir) {
  const file = getIndexPath(baseDir)
  try {
    if (!fs.existsSync(file)) return []
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveIndex(baseDir, items) {
  fs.mkdirSync(baseDir, { recursive: true })
  const file = getIndexPath(baseDir)
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, file)
}

function assertInsideWorkspace(workspaceRoot, targetPath) {
  const root = path.resolve(workspaceRoot)
  const target = path.resolve(root, targetPath)
  const rKey = process.platform === 'win32' ? root.toLowerCase() : root
  const tKey = process.platform === 'win32' ? target.toLowerCase() : target
  const prefix = rKey.endsWith(path.sep) ? rKey : rKey + path.sep
  if (tKey !== rKey && !tKey.startsWith(prefix)) {
    throw new Error(`Refused to checkpoint path outside workspace: ${targetPath}`)
  }
  return { root, target, relPath: path.relative(root, target).replaceAll('\\', '/') }
}

function pruneOld(baseDir, items) {
  while (items.length > MAX_CHECKPOINTS) {
    const dropped = items.pop()
    if (dropped && dropped.id) {
      const snapDir = path.join(baseDir, 'snaps', dropped.id)
      try {
        fs.rmSync(snapDir, { recursive: true, force: true })
      } catch {
        // ignore cleanup error
      }
    }
  }
}

export function createCheckpoint({
  workspaceRoot = process.cwd(),
  files = [],
  label = 'File change',
  botId = '',
  toolName = '',
  checkpointDir = null,
} = {}) {
  const baseDir = getCheckpointDir(checkpointDir)
  const list = Array.isArray(files) ? files.filter(Boolean) : []
  if (list.length === 0) {
    return { ok: false, skipped: true, reason: 'No files provided.' }
  }

  const id = `cp-${Date.now()}-${randomUUID().slice(0, 8)}`
  const snapRoot = path.join(baseDir, 'snaps', id)
  const entries = []
  const seen = new Set()

  for (const rawFile of list) {
    let checked
    try {
      checked = assertInsideWorkspace(workspaceRoot, rawFile)
    } catch {
      continue
    }
    if (!checked.relPath || seen.has(checked.relPath)) continue
    seen.add(checked.relPath)

    const exists = fs.existsSync(checked.target)
    if (exists) {
      let stat
      try {
        stat = fs.statSync(checked.target)
      } catch {
        continue
      }
      if (!stat.isFile()) continue
      if (stat.size > MAX_SNAPSHOT_BYTES) {
        entries.push({
          relPath: checked.relPath,
          existedBefore: true,
          skippedLarge: true,
          bytes: stat.size,
        })
        continue
      }
      const blobName = `${entries.length}.bak`
      fs.mkdirSync(snapRoot, { recursive: true })
      fs.copyFileSync(checked.target, path.join(snapRoot, blobName))
      entries.push({
        relPath: checked.relPath,
        existedBefore: true,
        blobName,
        bytes: stat.size,
      })
    } else {
      entries.push({
        relPath: checked.relPath,
        existedBefore: false,
        blobName: null,
        bytes: 0,
      })
    }
  }

  if (entries.length === 0) {
    return { ok: false, skipped: true, reason: 'No eligible workspace files found.' }
  }

  const record = {
    id,
    createdAt: new Date().toISOString(),
    label: String(label || 'File change').slice(0, 140),
    botId: String(botId || '').slice(0, 64),
    toolName: String(toolName || '').slice(0, 64),
    files: entries,
    undoneAt: null,
  }

  const index = loadIndex(baseDir)
  index.unshift(record)
  pruneOld(baseDir, index)
  saveIndex(baseDir, index)

  return {
    ok: true,
    checkpoint: record,
  }
}

export function listCheckpoints({ checkpointDir = null, limit = 25 } = {}) {
  const baseDir = getCheckpointDir(checkpointDir)
  const cap = Math.max(1, Math.min(50, Number(limit) || 25))
  const items = loadIndex(baseDir).slice(0, cap)
  return {
    ok: true,
    checkpointDir: baseDir,
    total: items.length,
    checkpoints: items,
  }
}

export function undoCheckpoint({
  workspaceRoot = process.cwd(),
  checkpointId,
  checkpointDir = null,
} = {}) {
  const baseDir = getCheckpointDir(checkpointDir)
  const index = loadIndex(baseDir)
  const target = index.find((c) => c.id === checkpointId)
  if (!target) {
    throw new Error(`Checkpoint not found: ${checkpointId}`)
  }

  // Always snapshot current state before undoing so an undo itself can be undone.
  const currentPaths = target.files.map((f) => f.relPath)
  const safety = createCheckpoint({
    workspaceRoot,
    files: currentPaths,
    label: `Before undo: ${target.label}`,
    toolName: 'checkpoint_undo',
    checkpointDir: baseDir,
  })

  const restored = []
  const deleted = []
  const skipped = []

  for (const f of target.files) {
    const checked = assertInsideWorkspace(workspaceRoot, f.relPath)
    if (f.skippedLarge) {
      skipped.push(f.relPath)
      continue
    }
    if (f.existedBefore && f.blobName) {
      const srcBlob = path.join(baseDir, 'snaps', target.id, f.blobName)
      if (!fs.existsSync(srcBlob)) {
        skipped.push(f.relPath)
        continue
      }
      fs.mkdirSync(path.dirname(checked.target), { recursive: true })
      fs.copyFileSync(srcBlob, checked.target)
      restored.push(f.relPath)
    } else if (!f.existedBefore) {
      if (fs.existsSync(checked.target)) {
        fs.unlinkSync(checked.target)
        deleted.push(f.relPath)
      }
    }
  }

  const updatedIndex = loadIndex(baseDir)
  const rec = updatedIndex.find((c) => c.id === checkpointId)
  if (rec) {
    rec.undoneAt = new Date().toISOString()
    saveIndex(baseDir, updatedIndex)
  }

  return {
    ok: true,
    checkpointId,
    restored,
    deleted,
    skipped,
    safetyCheckpointId: safety?.checkpoint?.id || null,
  }
}
