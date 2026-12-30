---
name: meta-ads-evaluate
description: Query live Meta Ads across BOTH Today and Last 3 Days (full pagination, active objects only), run deterministic 14-metric CPA-First evaluation (evaluate-meta.mjs), validate math/parity/secrets (validate-meta-eval.mjs), and deliver crisp YES/NO scale/kill/bottleneck calls with zero live writes.
---

# Meta Ads Query & Evaluate (14-Metric CPA-First Scorecard)

Store-agnostic, read-only Meta Ads evaluation workflow modeled after the Hustle Dojo Meta Ads scorecard. Works via **Composio Meta Ads OAuth** (preferred portable path) or a local `meta-ads` Graph API CLI when installed.

## Hard Guardrails

- **Always pull BOTH windows:** `today` AND `last_3d` (never judge or suggest pauses from `today` alone).
- **Paginate ALL active objects:** Filter `effective_status=ACTIVE` and follow every pagination page so older active campaigns, ad sets, or ads are never dropped.
- **Zero LLM math guesses:** Always pass raw pulls through `workflows/meta-ads-evaluate/evaluate-meta.mjs`, then validate via `workflows/meta-ads-evaluate/validate-meta-eval.mjs` until exit code `0`.
- **Read-only by default:** Never pause, enable, rename, or change budgets during this workflow. Every suggested change carries `requiresApproval: true` and waits for explicit owner YES.
- **Zero secrets or dashes:** Never print tokens, API keys, or `?token=` URLs, and keep zero em or en dashes in `scorecard.md`.

## Exact 5-Stage Loop

### Stage 1: Account & Targets (`scope.json`)
Lock the target account / profile, date (`YYYY-MM-DD`), `holdRoas` (default `2.0`), `scaleRoas` (default `2.5`), and optional `targetCpa` / `aov`. Recall any saved targets from `dsh-mnemon`. Save `outputs/meta-eval/<date>-<slug>/scope.json`.

### Stage 2 (Parallel): Pull Today + Pull Last 3 Days
- **Lane 2A (`today.json`):** Pull active campaigns, ad sets, and ads for `date_preset=today` (with spend, impressions, reach, frequency, clicks, outbound_clicks, cpm, actions, action_values, video_thruplay_watched_actions, video_avg_time_watched_actions).
- **Lane 2B (`last-3d.json`):** Pull the exact same active objects for `date_preset=last_3d` (plus optional `last-7d.json` and matching `shopify.json` with `{ netSales, orders }`).
- Normalize each file as `{ campaigns: [...], adsets: [...], ads: [...], totals?: {...}, truncated?: false }`.

### Stage 3: Run 14-Metric Evaluator
```bash
node workflows/meta-ads-evaluate/evaluate-meta.mjs --dir outputs/meta-eval/<date>-<slug>
```
Writes `evaluation.json` and `scorecard.md` with all 14 metrics (`Spend`, `Sales`, `ROAS`, `CPA`, `CPM`, `oCTR`, `oCPC`, `Hook`, `Hold`, `Watch`, `ATC%`, `CVR`, `AOV`, `Freq`), bucket calls (`WINNER_SCALE`, `FATIGUE_GUARD`, `HARD_KILL_BLEEDER`, `FAST_KILL_RED_FLAG`, `DEAD_SPACE_PURGE`, `TIGHT_WATCH`, `HOLD_WATCH`, `NEW_LEARNING`), and CPA bottleneck tags (`Traffic Cost`, `Buyer Intent`, `AOV / Offer`, `Trash Early Signal`, `Non-Learning`).

### Stage 4: Hard Validator Gate
```bash
node workflows/meta-ads-evaluate/validate-meta-eval.mjs outputs/meta-eval/<date>-<slug>
```
Verifies dual windows, recomputes ROAS/CPA/AOV/oCPC/CVR/MER math, checks campaign spend sum pagination parity, confirms all 14 columns in `scorecard.md`, checks `requiresApproval: true` on every live write action, and blocks leaked secrets, placeholders, or em/en dashes.

### Stage 5: Deliver Scorecard & Short YES/NO Calls
Share the clean Today vs Last 3 Days account summary, YES/NO action list, full 14-metric tables, and bottleneck diagnosis with clickable links to `evaluation.json` and `scorecard.md`. Save durable angle/bottleneck lessons into `dsh-mnemon`.
