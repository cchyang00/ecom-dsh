// Zero-dependency Store & Product workspace organizer and Single Source of Truth (SSOT).

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const MEDIA_EXT_RE = /\.(png|jpe?g|webp|gif|mp4|webm|mov|mp3|wav|m4a|ogg|flac)$/i
const MAX_PROMPT_CHARS = 2400

export function getOpsStateFile(override = null) {
  if (override) return path.resolve(String(override))
  if (process.env.ECOM_OPS_STATE_FILE) {
    return path.resolve(process.env.ECOM_OPS_STATE_FILE)
  }
  return path.join(os.homedir(), '.dsh', 'ecom-ops', 'state.json')
}

export function slugify(raw, fallback = 'item') {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return s || fallback
}

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  fs.renameSync(tmp, filePath)
}

export function loadOpsState({ stateFile = null } = {}) {
  const file = getOpsStateFile(stateFile)
  const raw = readJsonSafe(file, {})
  return {
    active:
      raw.active && typeof raw.active.store === 'string' && typeof raw.active.product === 'string'
        ? { store: slugify(raw.active.store), product: slugify(raw.active.product) }
        : null,
    onboarding: {
      completed: raw.onboarding?.completed === true,
      dismissed: raw.onboarding?.dismissed === true,
      completedAt: typeof raw.onboarding?.completedAt === 'string' ? raw.onboarding.completedAt : null,
    },
  }
}

export function saveOpsState(state, { stateFile = null } = {}) {
  const file = getOpsStateFile(stateFile)
  writeJsonAtomic(file, state)
  return state
}

function assertInsideRoot(rootDir, targetPath) {
  const root = path.resolve(rootDir)
  const target = path.resolve(targetPath)
  const rKey = process.platform === 'win32' ? root.toLowerCase() : root
  const tKey = process.platform === 'win32' ? target.toLowerCase() : target
  const prefix = rKey.endsWith(path.sep) ? rKey : rKey + path.sep
  if (tKey !== rKey && !tKey.startsWith(prefix)) {
    throw new Error(`Path escapes workspace root: ${targetPath}`)
  }
  return target
}

function countMediaFiles(dir) {
  if (!fs.existsSync(dir)) return 0
  let count = 0
  try {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.isFile() && MEDIA_EXT_RE.test(ent.name)) count += 1
    }
  } catch {
    return 0
  }
  return count
}

function getProductDir(workspaceRoot, storeSlug, productSlug) {
  const root = path.resolve(workspaceRoot || process.cwd())
  const store = slugify(storeSlug, '')
  const product = slugify(productSlug, '')
  if (!store || !product) throw new Error('Both store and product names are required.')
  return assertInsideRoot(root, path.join(root, 'stores', store, 'products', product))
}

export function listStoresAndProducts({ workspaceRoot = process.cwd(), stateFile = null } = {}) {
  const root = path.resolve(workspaceRoot)
  const state = loadOpsState({ stateFile })
  const storesDir = path.join(root, 'stores')
  const stores = []

  if (fs.existsSync(storesDir)) {
    for (const storeEnt of fs.readdirSync(storesDir, { withFileTypes: true })) {
      if (!storeEnt.isDirectory() || storeEnt.name.startsWith('.')) continue
      const productsDir = path.join(storesDir, storeEnt.name, 'products')
      const products = []
      if (fs.existsSync(productsDir)) {
        for (const prodEnt of fs.readdirSync(productsDir, { withFileTypes: true })) {
          if (!prodEnt.isDirectory() || prodEnt.name.startsWith('.')) continue
          const prodPath = path.join(productsDir, prodEnt.name)
          const cr = path.join(prodPath, 'creatives')
          const rerollCount = countMediaFiles(path.join(cr, 'drafts', '_reroll'))
          products.push({
            slug: prodEnt.name,
            relDir: path.relative(root, prodPath).replaceAll('\\', '/'),
            hasSsot: fs.existsSync(path.join(prodPath, 'SSOT.md')),
            hasStatus: fs.existsSync(path.join(prodPath, 'STATUS.md')),
            counts: {
              drafts: countMediaFiles(path.join(cr, 'drafts')),
              reroll: rerollCount,
              ready: countMediaFiles(path.join(cr, 'ready')),
              launched: countMediaFiles(path.join(cr, 'launched')),
            },
          })
        }
      }
      products.sort((a, b) => a.slug.localeCompare(b.slug))
      stores.push({ slug: storeEnt.name, products })
    }
  }
  stores.sort((a, b) => a.slug.localeCompare(b.slug))

  let active = state.active
  if (active) {
    const foundStore = stores.find((s) => s.slug === active.store)
    const foundProd = foundStore && foundStore.products.find((p) => p.slug === active.product)
    if (!foundProd) {
      active = null
    }
  }

  return {
    workspaceRoot: root,
    active,
    stores,
  }
}

export function buildDefaultSsot({
  store,
  product,
  price = '',
  cogs = '',
  targetRoas = '',
  targetCpa = '',
  offer = '',
  brandVoice = '',
}) {
  return [
    `# ${product} - Single Source of Truth`,
    '',
    `- **Store:** ${store}`,
    `- **Product:** ${product}`,
    `- **Retail Price:** ${price || 'TBD'}`,
    `- **Landed Cost (COGS):** ${cogs || 'TBD'}`,
    `- **Target CPA:** ${targetCpa || 'TBD'}`,
    `- **Target ROAS:** ${targetRoas || 'TBD'}`,
    `- **Core Offer:** ${offer || 'TBD'}`,
    '',
    '## Brand Voice & Style',
    brandVoice || 'Clear, grounded, plain English. Show real proof and avoid hype or fake scarcity.',
    '',
    '## Winning Angles & Hooks',
    '- Add proven buyer pain points and opening hooks here.',
    '',
    '## Offer & Compliance Rules',
    '- Confirm pricing, claims, and shipping promise before publishing.',
    '- Never publish live store edits or turn ads on without explicit approval.',
    '',
  ].join('\n')
}

export function buildDefaultStatus({ store, product }) {
  return [
    `# Status: ${store} / ${product}`,
    '',
    '- **Work:** Workspace created and ready for research and creatives.',
    '- **Last:** Scaffolded folders (`research/`, `storefront/`, `creatives/drafts/`, `creatives/ready/`, `creatives/launched/`).',
    '- **Next:** Fill in `SSOT.md` pricing/margins and kick off first creative or research brief.',
    '',
  ].join('\n')
}

export function createStoreProduct({
  workspaceRoot = process.cwd(),
  store,
  product,
  price = '',
  cogs = '',
  targetRoas = '',
  targetCpa = '',
  offer = '',
  brandVoice = '',
  setActive = true,
  stateFile = null,
} = {}) {
  const root = path.resolve(workspaceRoot)
  const storeSlug = slugify(store, '')
  const productSlug = slugify(product, '')
  if (!storeSlug || !productSlug) {
    throw new Error('Provide both a store name and a product name.')
  }
  const prodDir = getProductDir(root, storeSlug, productSlug)
  const subdirs = [
    'research',
    'storefront',
    path.join('creatives', 'drafts'),
    path.join('creatives', 'drafts', '_reroll'),
    path.join('creatives', 'ready'),
    path.join('creatives', 'launched'),
  ]
  for (const rel of subdirs) {
    fs.mkdirSync(path.join(prodDir, rel), { recursive: true })
  }

  const ssotPath = path.join(prodDir, 'SSOT.md')
  const statusPath = path.join(prodDir, 'STATUS.md')
  if (!fs.existsSync(ssotPath)) {
    fs.writeFileSync(
      ssotPath,
      buildDefaultSsot({
        store: String(store).trim(),
        product: String(product).trim(),
        price: String(price || '').trim(),
        cogs: String(cogs || '').trim(),
        targetRoas: String(targetRoas || '').trim(),
        targetCpa: String(targetCpa || '').trim(),
        offer: String(offer || '').trim(),
        brandVoice: String(brandVoice || '').trim(),
      }),
      'utf8',
    )
  }
  if (!fs.existsSync(statusPath)) {
    fs.writeFileSync(
      statusPath,
      buildDefaultStatus({ store: storeSlug, product: productSlug }),
      'utf8',
    )
  }

  if (setActive) {
    const state = loadOpsState({ stateFile })
    state.active = { store: storeSlug, product: productSlug }
    saveOpsState(state, { stateFile })
  }

  const relDir = path.relative(root, prodDir).replaceAll('\\', '/')
  return {
    ok: true,
    store: storeSlug,
    product: productSlug,
    relDir,
    ssotPath: `${relDir}/SSOT.md`,
    statusPath: `${relDir}/STATUS.md`,
    creativesDir: `${relDir}/creatives`,
    active: setActive,
  }
}

export function switchActiveProduct({
  workspaceRoot = process.cwd(),
  store,
  product,
  stateFile = null,
} = {}) {
  const root = path.resolve(workspaceRoot)
  if (!store || !product) {
    const state = loadOpsState({ stateFile })
    state.active = null
    saveOpsState(state, { stateFile })
    return { ok: true, active: null }
  }
  const storeSlug = slugify(store, '')
  const productSlug = slugify(product, '')
  const prodDir = getProductDir(root, storeSlug, productSlug)
  if (!fs.existsSync(prodDir)) {
    throw new Error(`Product folder not found: stores/${storeSlug}/products/${productSlug}`)
  }
  const state = loadOpsState({ stateFile })
  state.active = { store: storeSlug, product: productSlug }
  saveOpsState(state, { stateFile })
  return {
    ok: true,
    active: state.active,
    relDir: path.relative(root, prodDir).replaceAll('\\', '/'),
  }
}

export function resolveTargetProduct({ workspaceRoot = process.cwd(), store, product, stateFile = null } = {}) {
  const state = loadOpsState({ stateFile })
  const storeSlug = store ? slugify(store, '') : state.active?.store || ''
  const productSlug = product ? slugify(product, '') : state.active?.product || ''
  if (!storeSlug || !productSlug) return null
  const prodDir = getProductDir(workspaceRoot, storeSlug, productSlug)
  if (!fs.existsSync(prodDir)) return null
  return {
    store: storeSlug,
    product: productSlug,
    absDir: prodDir,
    relDir: path.relative(path.resolve(workspaceRoot), prodDir).replaceAll('\\', '/'),
  }
}

export function readProductSsot({ workspaceRoot = process.cwd(), store, product, stateFile = null } = {}) {
  const target = resolveTargetProduct({ workspaceRoot, store, product, stateFile })
  if (!target) {
    return {
      ok: false,
      error: 'No active store/product selected. Pick or create one first.',
    }
  }
  const ssotFile = path.join(target.absDir, 'SSOT.md')
  const statusFile = path.join(target.absDir, 'STATUS.md')
  return {
    ok: true,
    store: target.store,
    product: target.product,
    relDir: target.relDir,
    ssotContent: fs.existsSync(ssotFile) ? fs.readFileSync(ssotFile, 'utf8') : '',
    statusContent: fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8') : '',
  }
}

export function updateProductSsot({
  workspaceRoot = process.cwd(),
  store,
  product,
  ssotContent,
  statusContent,
  stateFile = null,
} = {}) {
  const target = resolveTargetProduct({ workspaceRoot, store, product, stateFile })
  if (!target) {
    throw new Error('No active store/product selected. Pick or create one first.')
  }
  if (typeof ssotContent === 'string') {
    fs.writeFileSync(path.join(target.absDir, 'SSOT.md'), ssotContent, 'utf8')
  }
  if (typeof statusContent === 'string') {
    fs.writeFileSync(path.join(target.absDir, 'STATUS.md'), statusContent, 'utf8')
  }
  return {
    ok: true,
    store: target.store,
    product: target.product,
    relDir: target.relDir,
  }
}

export function buildActiveWorkspacePrompt({ workspaceRoot = process.cwd(), stateFile = null } = {}) {
  const target = resolveTargetProduct({ workspaceRoot, stateFile })
  if (!target) return ''
  const ssotFile = path.join(target.absDir, 'SSOT.md')
  const statusFile = path.join(target.absDir, 'STATUS.md')
  const ssotText = fs.existsSync(ssotFile) ? fs.readFileSync(ssotFile, 'utf8').trim() : ''
  const statusText = fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8').trim() : ''

  const lines = [
    `## Active Store & Product: \`${target.store}/${target.product}\``,
    `- Root folder: \`${target.relDir}/\``,
    `- Save drafts in \`${target.relDir}/creatives/drafts/\`, approved keepers in \`${target.relDir}/creatives/ready/\`, launched ads in \`${target.relDir}/creatives/launched/\`.`,
    `- Save research briefs in \`${target.relDir}/research/\` and storefront drafts in \`${target.relDir}/storefront/\`.`,
  ]
  if (ssotText) {
    lines.push('', '### Active SSOT.md', ssotText.slice(0, 1400))
  }
  if (statusText) {
    lines.push('', '### Active STATUS.md', statusText.slice(0, 400))
  }
  return lines.join('\n').slice(0, MAX_PROMPT_CHARS)
}
