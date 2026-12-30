---
name: self-improve
description: Reversible recursive self-improvement loop for workflows, skills, and validator scripts (evolve_digest, evolve_log_outcome, evolve_snapshot, evolve_verify, evolve_rollback). Snapshot first, edit surgically, re-test, verify with evidence, and roll back cleanly on regression.
---

# Self-Improve Workflows, Skills, and Scripts

Use this loop whenever a real validator failure repeats across runs, a script breaks, or the owner points out a concrete mistake. Keep personal facts, preferences, and store targets in `dsh-mnemon`; keep **tested workflow, skill, and script upgrades** here in **`Workflows -> Evolve`**.

## Allowed Boundaries

Automated edits are strictly restricted to:
- `workflows/**` (`workflow.json`, `BLUEPRINT.md`, `*.mjs`, `*.js`, `*.md`)
- `packages/ecom-*/skills/**` (`SKILL.md`)
- `.agents/skills/**`

Never modify credentials, tokens, browser profiles, live Meta/Shopify settings, or unrelated system files through this loop.

## Exact 5-Step Upgrade Loop

1. **Check Open Repeat Issues (`evolve_digest`):**
   - Call `evolve_digest({ workflowId })` (or check the **Evolve** tab inside **Workflows**).
   - Retries of the same `caseId` collapse to one case; only **2+ independent failed cases** flag a repeat review item.
2. **Log Observed Evidence (`evolve_log_outcome`):**
   - Validator failures inside pipelines are logged automatically.
   - For real ad wins/kills, QA catches, or owner corrections, call `evolve_log_outcome({ kind, verdict, workflowId, skill, issue, caseId, note })`. Never log secrets or tokens.
3. **Snapshot Before Editing (`evolve_snapshot`):**
   - Call `evolve_snapshot({ filePath, reason, workflowId, skill, outcomeIds })` BEFORE modifying any workflow, skill, or script.
   - Keep the returned `evoId` for verification or rollback.
4. **Apply One Surgical Fix & Re-Test:**
   - Replace only the faulty rule or logic (never bloat files).
   - Re-run the affected validator script, dry-run, or test suite until it passes cleanly.
5. **Verify (`evolve_verify`) or Roll Back (`evolve_rollback`):**
   - Once tests pass, call `evolve_verify({ evoId, evidence: "<exact test & observed result>" })`. For `.js`/`.mjs` files, `evolve_verify` runs `node --check` automatically and closes only the linked `outcomeIds`.
   - If a regression appears, call `evolve_rollback({ evoId, reason })` to restore the exact original bytes immediately.
