import { mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'ecom-native-tools'
export const inject = ['tools']

/**
 * Sanitize a campaign slug so it is safe as a single directory name.
 * Rejects empty results and traversal characters.
 */
function sanitizeSlug(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error(`Invalid campaign slug: ${JSON.stringify(raw)}`)
  }
  return cleaned
}

/**
 * Ensure `target` stays strictly inside `root` after path resolution.
 */
function resolveInside(root, ...segments) {
  const resolvedRoot = path.resolve(root)
  const resolvedTarget = path.resolve(resolvedRoot, ...segments)
  const rel = path.relative(resolvedRoot, resolvedTarget)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path escapes workspace root: ${resolvedTarget}`)
  }
  return resolvedTarget
}

async function fileExists(filePath) {
  try {
    await stat(filePath)
    return true
  } catch {
    return false
  }
}

function buildTemplates({ slug, productName, offer, channel }) {
  const safeOffer = offer?.trim() || '[Insert primary offer, price point, guarantee, and CTA]'
  const safeChannel = channel?.trim() || 'native'
  const date = new Date().toISOString().slice(0, 10)

  return {
    'brief.md': `# Campaign Brief: ${productName}

- **Slug:** \`${slug}\`
- **Channel:** ${safeChannel}
- **Date:** ${date}
- **Offer:** ${safeOffer}

## Target Audience & Awareness Stage
- Primary persona:
- Core pain point / symptom:
- Failed alternatives already tried:
- Awareness level: (Unaware / Problem-aware / Solution-aware / Product-aware)

## Positioning & Big Idea
- Single-sentence hook / thesis:
- Unique mechanism:
- Proof points / social proof / clinical or data references:
- Compliance notes / claims to avoid:

## Research Inputs
- Competitor advertorial URLs:
- Ad library references:
- Customer review / objection snippets:
`,
    'hooks.md': `# Hooks & Headline Matrix: ${productName}

Channel: **${safeChannel}** | Slug: \`${slug}\`

## Curiosity / Editorial Angles
1.
2.
3.

## Problem / Agitation Angles
1.
2.
3.

## Story / Discovery Angles
1.
2.
3.

## Mechanism / Contrarian Angles
1.
2.
3.

## Headline Variations (Test Batch)
| # | Angle | Headline (<= 65-80 chars) | Target Placement | Status |
|---|---|---|---|---|
| 1 | | | | draft |
| 2 | | | | draft |
| 3 | | | | draft |
| 4 | | | | draft |
| 5 | | | | draft |
`,
    'advertorial.md': `# Advertorial Draft: ${productName}

> Editorial Label: Advertorial / Sponsored Content | Channel: ${safeChannel}

## Headline
[Primary curiosity/benefit-driven editorial headline]

## Subheadline
[One-sentence tension + mechanism promise]

## Byline & Lead
*By [Author / Editorial Desk] | Updated ${date}*

[Opening hook: relatable scenario, surprising fact, or visceral symptom — 2 to 3 short paragraphs.]

## The Hidden Problem / Why Usual Fixes Fail
[Explain the root cause without naming the product too early.]

## The Discovery / Unique Mechanism
[Introduce how the solution works differently.]

## Proof & Specificity
- [Specific result, test, or story — avoid unsubstantiated medical/financial claims]
- [Customer quote / review highlight]
- [Comparison vs. common alternatives]

## The Offer
${safeOffer}

## CTA
[Clear low-friction call to action + guarantee reminder]

## Compliance & Fact-Check Notes
- [ ] Claims verified and properly qualified
- [ ] Required disclosures visible above the fold
- [ ] No before/after or prohibited policy triggers for ${safeChannel}
`,
    'creatives.md': `# Creative Briefs & Thumbnails: ${productName}

Channel: **${safeChannel}** | Slug: \`${slug}\`

## Thumbnail Concepts (Native Style — Raw, Authentic, Editorial)
| ID | Visual Concept | Text Overlay (if any) | Aspect Ratios | Paired Headline # | Status |
|---|---|---|---|---|---|
| C1 | | none | 16:9, 1.91:1, 1:1 | 1 | draft |
| C2 | | none | 16:9, 1.91:1, 1:1 | 2 | draft |
| C3 | | none | 16:9, 1.91:1, 1:1 | 3 | draft |

## Generation / Shooting Prompts
### C1
- Subject & framing:
- Lighting & camera feel: (authentic phone / editorial photo, avoid glossy stock look)
- Emotion / curiosity gap:
- Negative prompt / avoid:

### C2
- Subject & framing:
- Lighting & camera feel:
- Emotion / curiosity gap:
- Negative prompt / avoid:

## Asset File Locations
- Store exported images under \`campaigns/${slug}/assets/\`
`,
    'launch-checklist.md': `# Launch Checklist: ${productName}

Slug: \`${slug}\` | Channel: **${safeChannel}**

## Pre-Launch QA
- [ ] Campaign brief approved (\`brief.md\`)
- [ ] Headline matrix finalized (\`hooks.md\`)
- [ ] Advertorial edited & compliance-checked (\`advertorial.md\`)
- [ ] Thumbnail specs / generated assets ready (\`creatives.md\`)
- [ ] Tracking UTMs, pixel/CAPI, and checkout flow verified in browser

## Platform & Composio Checks (Read First, Confirm Before Mutating)
- [ ] Destination URL returns HTTP 200 on desktop & mobile
- [ ] Inventory / product variant status confirmed (e.g. Shopify)
- [ ] Post-click retention / welcome flow active (e.g. Klaviyo)
- [ ] Budget, bids, geo, and placement caps confirmed before publishing ads
- [ ] Human approval recorded before live spend or publishing

## Post-Launch Review Log
| Date | Spend | CTR | CPC | CVR | CPA / ROAS | Next Action |
|---|---|---|---|---|---|---|
`,
  }
}

export function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'ecom_campaign_scaffold',
    description:
      'Create a structured campaign workspace under campaigns/<slug>/ with markdown templates for brief, hooks, advertorial, creatives, and launch checklist. Never overwrites existing files.',
    parameters: {
      slug: {
        type: 'string',
        required: true,
        description: 'Campaign folder slug (lowercase letters, digits, hyphens).',
      },
      productName: {
        type: 'string',
        required: true,
        description: 'Human-readable product or offer name.',
      },
      offer: {
        type: 'string',
        description: 'Optional primary offer, price point, discount, or guarantee.',
      },
      channel: {
        type: 'string',
        description: 'Primary acquisition channel (default: native). E.g. taboola, outbrain, newsbreak, meta-native.',
      },
      baseDir: {
        type: 'string',
        description: 'Optional relative folder inside the workspace root (default: campaigns).',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          campaignDir: { type: 'string', required: true },
          created: { type: 'array', items: { type: 'string' }, required: true },
          skipped: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) => {
        const lines = [
          `Campaign scaffold ready: ${value.campaignDir}`,
          value.created.length ? `Created (${value.created.length}):\n${value.created.map(f => `- ${f}`).join('\n')}` : 'Created: none',
          value.skipped.length ? `Kept existing (${value.skipped.length}):\n${value.skipped.map(f => `- ${f}`).join('\n')}` : 'Kept existing: none',
        ]
        return [{ type: 'text', text: lines.join('\n') }]
      },
    },
    async execute(args) {
      const workspaceRoot = process.cwd()
      const slug = sanitizeSlug(args.slug)
      const baseRel = (args.baseDir ?? 'campaigns').trim() || 'campaigns'
      if (path.isAbsolute(baseRel)) {
        throw new Error(`baseDir must be relative to the workspace root: ${JSON.stringify(baseRel)}`)
      }
      const baseDir = resolveInside(workspaceRoot, baseRel)
      const campaignDir = resolveInside(baseDir, slug)
      await mkdir(campaignDir, { recursive: true })

      const templates = buildTemplates({
        slug,
        productName: String(args.productName ?? '').trim() || slug,
        offer: args.offer,
        channel: args.channel,
      })

      const created = []
      const skipped = []
      for (const [filename, content] of Object.entries(templates)) {
        const filePath = resolveInside(campaignDir, filename)
        if (await fileExists(filePath)) {
          skipped.push(path.relative(workspaceRoot, filePath))
          continue
        }
        await writeFile(filePath, content, 'utf8')
        created.push(path.relative(workspaceRoot, filePath))
      }

      return {
        campaignDir: path.relative(workspaceRoot, campaignDir),
        created,
        skipped,
      }
    },
  }))
}
