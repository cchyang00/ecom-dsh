---
name: visual-brief
description: Build clean, self-contained interactive HTML dashboards, comparison boards, calculators, charts, and visual walkthroughs whenever a visual beats a wall of text.
---

# Visual Brief (Interactive HTML Deliverables)

Use this skill whenever a visual layout communicates faster than plain text: multi-metric dashboards, side-by-side comparisons, margin/pricing calculators, funnel breakdowns, or step-by-step diagrams.

## Exact Steps

1. **Pick a clean workspace output path:**
   - Save one self-contained HTML file under `previews/<slug>.html` (or the user's requested folder).
2. **Build with zero external dependencies:**
   - Use inline CSS, clean system typography, responsive grid/table layout, inline SVG charts or progress bars, and lightweight vanilla JavaScript for filters, tabs, or calculator inputs.
   - Keep contrast high and whitespace generous so it looks crisp on both desktop and phone screens.
3. **Present it cleanly:**
   - Call the built-in `present` tool with the saved HTML path so the user can view and interact with it immediately.
   - Include a short 2-line plain-English summary alongside the link.

## Guardrails
- Never embed API keys, OAuth tokens, passwords, or private `.env` values.
- Never invent numbers or labels; mark missing values clearly as `Unverified`.
- Never use em dashes or en dashes.
