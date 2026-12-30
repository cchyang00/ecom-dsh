# Workflow Blueprint: Meta Ads Query & Evaluate

- **Workflow ID:** `meta-ads-evaluate`
- **Purpose:** Pull BOTH Today and Last 3 Days paginated active Meta Ads data in parallel, run the deterministic 14-metric CPA-First evaluator (evaluate-meta.mjs), validate math/parity/secrets (validate-meta-eval.mjs), and deliver crisp YES/NO scale, kill, and bottleneck calls with zero live writes.
- **Graph:** 6 steps, 6 connections, 5 stages (1 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-composio`, `dsh-mnemon` |
| **Skills** | `composio`, `meta-ads-evaluate` |
| **Exact Tools** | `composio_status`, `write_file`, `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, `evaluate-meta.mjs`, `validate-meta-eval.mjs`, `read_file` |
| **Models / Brains** | None declared |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | `node workflows/meta-ads-evaluate/validate-meta-eval.mjs outputs/meta-eval/<date>-<slug>` |
| **Parallel Subagent Stages** | Stage 2 (Pull Meta: Today + Pull Meta: Last 3 Days) |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Fan out Today (Stage 2A) and Last 3 Days (Stage 2B) read-only paginated Meta Ads pulls in parallel onto disjoint JSON files before running the deterministic Node evaluator.
- ALWAYS query BOTH Today AND Last 3 Days; never judge or recommend pauses from Today alone.
- Paginate ALL active campaigns, ad sets, and ads (effective_status=ACTIVE) so older active sets are never dropped.
- Run evaluate-meta.mjs for all 14 metrics, buckets, and bottleneck tags; zero LLM arithmetic guesses.
- Run validate-meta-eval.mjs until exit code 0 before presenting any scorecard or recommendation.
- Read-only end-to-end: zero live pauses, budget edits, or renames without explicit owner YES.
- Zero em dashes, en dashes, placeholders, or leaked tokens in saved reports.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Account & Targets (`meta-scope`)
- **Summary:** Profile, ROAS/CPA targets, scope.json
- **Plugins:** `dsh-mnemon`, `ecom-dsh-composio`
- **Skills:** `meta-ads-evaluate` (load before executing this step)
- **Exact Tools:** `composio_status`, `write_file`
- **Memory:** `dsh-mnemon`
- **Subagent / Disjoint Lane:** Lane: `outputs/meta-eval/<date>-<slug>/scope.json`
- **Exact Steps:** Recall saved store/account targets from dsh-mnemon. Lock accountName, profile, date (YYYY-MM-DD), holdRoas (default 2.0), scaleRoas (default 2.5), optional targetCpa/aov, and confirm Meta Ads access via Composio (or local meta-ads CLI when installed). Save outputs/meta-eval/<date>-<slug>/scope.json.
- **Step Hard Rules:**
  - Lock target account/profile, date, holdRoas, scaleRoas, and optional targetCpa before pulling ads.
- **Expected Output:** Saved scope.json with locked account, date, and ROAS/CPA targets.
- **Hands off to:** Pull Meta: Today, Pull Meta: Last 3 Days

### Stage 2 (Parallel Fan-Out: 2 Subagent Lanes)

#### [Composio App] Pull Meta: Today (`pull-meta-today`)
- **Summary:** All active campaigns, ad sets, ads
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio`, `meta-ads-evaluate` (load before executing this step)
- **Exact Tools:** `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`
- **Subagent / Disjoint Lane:** Role: Meta Today Pull Worker | Lane: `outputs/meta-eval/<date>-<slug>/today.json`
- **Connected App:** `meta-ads` (via Composio OAuth; verify ACTIVE connection first).
- **Exact Steps:** Pull ALL paginated active campaigns, ad sets, and ads for date_preset=today (spend, impressions, reach, frequency, clicks, outbound_clicks, cpm, actions, action_values, video_thruplay_watched_actions, video_avg_time_watched_actions). Save normalized JSON ({ campaigns, adsets, ads, totals?, truncated? }) to outputs/meta-eval/<date>-<slug>/today.json.
- **Step Hard Rules:**
  - Filter effective_status=ACTIVE and follow ALL pagination pages.
  - Read-only pull only; zero live edits.
- **Expected Output:** Complete today.json with zero credentials.
- **Inputs from:** Account & Targets
- **Hands off to:** Run 14-Metric Evaluator

#### [Composio App] Pull Meta: Last 3 Days (`pull-meta-3d`)
- **Summary:** All active objects (+ optional Shopify)
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio`, `meta-ads-evaluate` (load before executing this step)
- **Exact Tools:** `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`
- **Subagent / Disjoint Lane:** Role: Meta 3-Day Pull Worker | Lane: `outputs/meta-eval/<date>-<slug>/last-3d.json`
- **Connected App:** `meta-ads` (via Composio OAuth; verify ACTIVE connection first).
- **Exact Steps:** Pull ALL paginated active campaigns, ad sets, and ads for date_preset=last_3d (and optional last-7d.json trend plus matching Shopify netSales/orders in shopify.json). Save normalized JSON ({ campaigns, adsets, ads, totals?, truncated? }) to outputs/meta-eval/<date>-<slug>/last-3d.json.
- **Step Hard Rules:**
  - Filter effective_status=ACTIVE and follow ALL pagination pages.
  - Read-only pull only; zero live edits.
- **Expected Output:** Complete last-3d.json (plus optional last-7d.json and shopify.json) with zero credentials.
- **Inputs from:** Account & Targets
- **Hands off to:** Run 14-Metric Evaluator

### Stage 3

#### [Skill] Run 14-Metric Evaluator (`run-meta-evaluator`)
- **Summary:** evaluate-meta.mjs -> scorecard.md
- **Skills:** `meta-ads-evaluate` (load before executing this step)
- **Exact Tools:** `evaluate-meta.mjs`
- **Subagent / Disjoint Lane:** Lane: `outputs/meta-eval/<date>-<slug>/scorecard.md`
- **Exact Steps:** Execute: node workflows/meta-ads-evaluate/evaluate-meta.mjs --dir outputs/meta-eval/<date>-<slug>. This computes all 14 CPA-First metrics, classifies winners/kills/fatigue/dead-slots, tags Traffic Cost vs Buyer Intent vs AOV/Offer bottlenecks, and writes evaluation.json and scorecard.md.
- **Step Hard Rules:**
  - Do NOT hand-compute ROAS, CPA, or bottleneck tags in prose; run evaluate-meta.mjs directly.
- **Expected Output:** Deterministic evaluation.json and scorecard.md written to disk.
- **Inputs from:** Pull Meta: Today, Pull Meta: Last 3 Days
- **Hands off to:** Validate Meta Scorecard

### Stage 4

#### [Validator Gate] Validate Meta Scorecard (`validate-meta-eval`)
- **Summary:** Math, 2 windows, 14 cols, secrets
- **Exact Tools:** `validate-meta-eval.mjs`
- **Exact Steps:** Run validate-meta-eval.mjs on outputs/meta-eval/<date>-<slug>. Confirms BOTH Today and Last 3 Days exist, recomputes ROAS/CPA/AOV/oCPC/CVR/MER math, checks campaign spend sum parity, verifies all 14 scorecard columns, checks requiresApproval: true on every live write action, and blocks leaked tokens or em/en dashes.
- **Step Hard Rules:**
  - Must exit 0 before presenting results or recommendations.
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/meta-ads-evaluate/validate-meta-eval.mjs outputs/meta-eval/<date>-<slug>`. Fix any failure before moving forward.
- **Expected Output:** JSON validation receipt with ok: true and exit code 0.
- **Inputs from:** Run 14-Metric Evaluator
- **Hands off to:** Deliver Scorecard & Calls [Pass]

### Stage 5

#### [Output] Deliver Scorecard & Calls (`deliver-meta-calls`)
- **Summary:** 14-metric tables + YES/NO calls
- **Plugins:** `dsh-mnemon`
- **Exact Tools:** `read_file`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Read scorecard.md and present crisp Today vs Last 3 Days 14-metric tables, CPA bottleneck tags, and short YES/NO calls (Winners to Scale, Kills & Red Flags, Tight Watch, Dead-Space Purge). Make zero live edits until the owner explicitly replies YES for specific items. Save durable angle and bottleneck findings to dsh-mnemon.
- **Expected Output:** Plain-English executive summary with clickable evaluation.json and scorecard.md links.
- **Inputs from:** Validate Meta Scorecard [Pass]
