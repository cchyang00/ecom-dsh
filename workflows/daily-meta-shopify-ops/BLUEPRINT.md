# Workflow Blueprint: Daily Meta Ads & Shopify Ops

- **Workflow ID:** `daily-meta-shopify-ops`
- **Purpose:** Pull matching Shopify sales and ALL paginated active Meta Ads campaigns via Composio, diagnose blended MER and winners/bleeders with Gemini 4 Neon, run hard math validation, pause for explicit owner approval before any live ad edits, then verify after applying.
- **Graph:** 8 steps, 8 connections, 7 stages (1 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-composio`, `ecom-dsh-antigravity`, `dsh-mnemon`, `@changfenhuang/dsh-genui` |
| **Skills** | `composio`, `composio-connections`, `composio-workbench` |
| **Exact Tools** | `composio_status`, `COMPOSIO_SEARCH_SKILLS`, `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, `antigravity_acp_run`, `antigravity_run`, `validate-ops-report.mjs` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon`, `dsh-deja` |
| **Hard Validators** | `node workflows/daily-meta-shopify-ops/validate-ops-report.mjs outputs/daily-ops/<date>/report.json` |
| **Parallel Subagent Stages** | Stage 2 (Pull Shopify Sales + Pull Active Meta Ads) |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Fan out Shopify and Meta Ads read-only pulls in parallel (Stage 2) onto disjoint JSON lanes before fan-in Gemini 4 Neon synthesis.
- Date ranges for Shopify and Meta Ads MUST match exactly (YYYY-MM-DD start and end).
- Paginate ALL active campaigns, ad sets, and ads (effective_status=ACTIVE) so zero older active campaigns are dropped.
- Never invent spend, revenue, ROAS, CPA, or order counts. Missing data fails loudly.
- Run validate-ops-report.mjs until exit code 0 before presenting findings or proposing edits.
- HARD STOP for explicit owner YES before any live Meta Ads budget, status, or bid write.
- Never print, log, or save Shopify tokens, Meta access tokens, or API keys in reports.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Scope & Date Window (`ops-scope`)
- **Summary:** Store, dates, targets, skills check
- **Plugins:** `ecom-dsh-composio`, `dsh-mnemon`
- **Skills:** `composio` (load before executing this step)
- **Exact Tools:** `composio_status`, `COMPOSIO_SEARCH_SKILLS`
- **Memory:** `dsh-mnemon`, `dsh-deja`
- **Exact Steps:** Lock the target store, Meta ad account, exact date window (today, yesterday, last_3d, last_7d, or YYYY-MM-DD..YYYY-MM-DD), timezone, and currency. Read saved store break-even ROAS and MER targets from dsh-mnemon memory. Call composio_status and COMPOSIO_SEARCH_SKILLS once to follow any saved org skills.
- **Step Hard Rules:**
  - Lock exact YYYY-MM-DD start/end dates before querying any API.
- **Expected Output:** Locked ops brief with store, ad account, exact YYYY-MM-DD start/end dates, break-even target, and output folder outputs/daily-ops/<date>/.
- **Hands off to:** Pull Shopify Sales, Pull Active Meta Ads

### Stage 2 (Parallel Fan-Out: 2 Subagent Lanes)

#### [Composio App] Pull Shopify Sales (`pull-shopify`)
- **Summary:** Orders, net sales, refunds, AOV
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio`, `composio-connections` (load before executing this step)
- **Exact Tools:** `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`
- **Subagent / Disjoint Lane:** Role: Shopify Read Worker | Lane: `outputs/daily-ops/shopify.json`
- **Connected App:** `shopify` (via Composio OAuth; verify ACTIVE connection first).
- **Exact Steps:** Confirm Shopify is ACTIVE in Composio. Pull orders count, gross sales, discounts, refunds, net sales, AOV, and top products for the exact locked start/end dates. Save raw normalized totals to outputs/daily-ops/shopify.json.
- **Step Hard Rules:**
  - Read-only lookup only; never modify orders or issue refunds.
  - Stop and surface OAuth link if Shopify is not ACTIVE.
- **Expected Output:** Verified outputs/daily-ops/shopify.json with matching YYYY-MM-DD dateRange and zero credentials.
- **Inputs from:** Scope & Date Window
- **Hands off to:** Neon Diagnosis & Plan

#### [Composio App] Pull Active Meta Ads (`pull-meta-ads`)
- **Summary:** All paginated active campaigns
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio`, `composio-workbench` (load before executing this step)
- **Exact Tools:** `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_GET_TOOL_SCHEMAS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`
- **Subagent / Disjoint Lane:** Role: Meta Ads Read Worker | Lane: `outputs/daily-ops/meta-ads.json`
- **Connected App:** `meta-ads` (via Composio OAuth; verify ACTIVE connection first).
- **Exact Steps:** Confirm Meta Ads is ACTIVE in Composio. Run a read-only paginated pull of ALL active campaigns, ad sets, and ads for the exact same YYYY-MM-DD start/end dates (spend, impressions, clicks, CTR, CPC, CPM, purchases, purchaseValue, ROAS, CPA, frequency). Use COMPOSIO_REMOTE_WORKBENCH for large pagination.
- **Step Hard Rules:**
  - Filter effective_status=ACTIVE and follow ALL pagination pages.
  - Read-only pull only; zero writes in Stage 2.
- **Expected Output:** Complete outputs/daily-ops/meta-ads.json covering all active campaigns with matching YYYY-MM-DD dateRange.
- **Inputs from:** Scope & Date Window
- **Hands off to:** Neon Diagnosis & Plan

### Stage 3

#### [Antigravity] Neon Diagnosis & Plan (`neon-diagnosis`)
- **Summary:** Blended MER + Winners/Bleeders
- **Plugins:** `ecom-dsh-antigravity`, `dsh-mnemon`
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`
- **Memory:** `dsh-mnemon`
- **Subagent / Disjoint Lane:** Lane: `outputs/daily-ops/report.json`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Pass shopify.json, meta-ads.json, and store break-even targets to Gemini 4 Neon. Compute blended MER (netSales / totalSpend), Shopify-vs-Meta attribution gap, and sort active campaigns into Winner, Watch, Bleeder, and Fatigue buckets. Write outputs/daily-ops/<date>/report.json.
- **Step Hard Rules:**
  - Cap daily scale recommendations at +20% unless owner explicitly overrides.
  - Set requiresApproval: true on every live write action.
- **Expected Output:** Complete outputs/daily-ops/<date>/report.json with exact math, zero placeholders, and structured proposedActions.
- **Inputs from:** Pull Shopify Sales, Pull Active Meta Ads
- **Hands off to:** Validate Ops Report

### Stage 4

#### [Validator Gate] Validate Ops Report (`validate-ops-math`)
- **Summary:** Math, dates, pagination, secrets
- **Exact Tools:** `validate-ops-report.mjs`
- **Exact Steps:** Run validate-ops-report.mjs on report.json. Verify date-range parity, recomputed MER/ROAS/CPA/AOV math, campaign spend sum completeness, zero placeholders, zero leaked tokens, and requiresApproval: true on all write actions.
- **Step Hard Rules:**
  - Must exit 0 before showing recommendations or requesting approval.
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/daily-meta-shopify-ops/validate-ops-report.mjs outputs/daily-ops/<date>/report.json`. Fix any failure before moving forward.
- **Expected Output:** JSON validation receipt with ok: true and zero errors.
- **Inputs from:** Neon Diagnosis & Plan
- **Hands off to:** Owner Approval Gate [Pass]

### Stage 5

#### [Human Approval] Owner Approval Gate (`approve-ad-edits`)
- **Summary:** Hard pause before any live edit
- **Plugins:** `@changfenhuang/dsh-genui`
- **Exact Steps:** Show the validated report clearly (use a table or GenUI chart). List every proposed Meta Ads edit with targetId, targetName, action, currentValue, proposedValue, daily spend delta, and reason. Hard stop until the owner gives explicit yes, picks item numbers, or chooses report-only.
- **Step Hard Rules:**
  - Do NOT execute any Meta write without explicit owner approval naming the items.
- **HUMAN APPROVAL PAUSE:** Stop and ask the user for explicit confirmation before running downstream steps.
- **Expected Output:** Explicit owner approval list or report-only decision.
- **Inputs from:** Validate Ops Report [Pass]
- **Hands off to:** Apply & Verify Edits [Approved]

### Stage 6

#### [Composio App] Apply & Verify Edits (`apply-and-verify-edits`)
- **Summary:** Live Meta writes + readback
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio` (load before executing this step)
- **Exact Tools:** `COMPOSIO_MULTI_EXECUTE_TOOL`
- **Connected App:** `meta-ads` (via Composio OAuth; verify ACTIVE connection first).
- **Exact Steps:** If owner chose report-only, skip writes cleanly. Otherwise apply ONLY the exact approved edits, immediately read back each modified campaign, ad set, or ad from Meta to verify the new live budget/status matches.
- **Step Hard Rules:**
  - Apply ONLY approved items; abort immediately on API error.
  - Read back every modified object to confirm live state.
- **Expected Output:** Before/after live verification table (or skipped if report-only).
- **Inputs from:** Owner Approval Gate [Approved]
- **Hands off to:** Deliver Daily Brief

### Stage 7

#### [Output] Deliver Daily Brief (`deliver-ops-brief`)
- **Summary:** Summary, paths, memory update
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Present a concise plain-English daily ops brief with clickable paths to report.json and any applied before/after edits. Save durable store targets or key winner/bleeder findings to dsh-mnemon memory.
- **Expected Output:** Verified plain-English summary with clickable local paths.
- **Inputs from:** Apply & Verify Edits
