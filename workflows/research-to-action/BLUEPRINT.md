# Workflow Blueprint: Research to Action

- **Workflow ID:** `research-to-action`
- **Purpose:** Gather verified web sources and connected Composio context in parallel, synthesize with Google Antigravity (Gemini 4 Neon), verify mechanically, pause for human approval, and deliver.
- **Graph:** 7 steps, 7 connections, 6 stages (1 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-browser`, `@liustack/modsearch`, `ecom-dsh-composio`, `ecom-dsh-antigravity`, `dsh-mnemon` |
| **Skills** | `composio`, `persistent-browser` |
| **Exact Tools** | `browser_ensure`, `navigate_page`, `take_snapshot`, `COMPOSIO_SEARCH_SKILLS`, `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_MULTI_EXECUTE_TOOL`, `antigravity_acp_run`, `antigravity_run`, `read_file` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon`, `dsh-deja` |
| **Hard Validators** | None declared |
| **Parallel Subagent Stages** | Stage 2 (Live Web Research + Pull App Context) |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Fan out live web/browser research (Stage 2A) and Composio app context pull (Stage 2B) in parallel onto separate note lanes before Neon synthesis.
- Never invent URLs, stats, prices, or citations; mark unknown items Unverified.
- Check saved Composio skills first before inventing custom app steps.
- Verify every referenced local path exists on disk with zero leaked secrets.
- Pause for explicit owner approval before sending, posting, or publishing.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Goal & Inputs (`goal-inputs`)
- **Summary:** Scope, constraints, target format
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`, `dsh-deja`
- **Exact Steps:** Collect the user goal, audience, constraints, and target output format before starting. Recall any prior matching research from dsh-mnemon or dsh-deja.
- **Expected Output:** Crisp 3-bullet brief.
- **Hands off to:** Live Web Research, Pull App Context

### Stage 2 (Parallel Fan-Out: 2 Subagent Lanes)

#### [Browser] Live Web Research (`browser-research`)
- **Summary:** ModSearch + Main Browser
- **Plugins:** `@liustack/modsearch`, `ecom-dsh-browser`
- **Skills:** `persistent-browser` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `navigate_page`, `take_snapshot`
- **Subagent / Disjoint Lane:** Role: Web Research Worker | Lane: `outputs/research/web-sources.md`
- **Exact Steps:** Gather verified primary sources using ModSearch (keyless web + X search) and the attached Main Browser for JS-rendered pages. Save exact URLs and quoted facts to outputs/research/web-sources.md.
- **Step Hard Rules:**
  - Record exact primary source URLs; zero unverified claims.
- **Expected Output:** Sourced research notes with zero guesses.
- **Inputs from:** Goal & Inputs
- **Hands off to:** Antigravity Synthesis

#### [Composio App] Pull App Context (`composio-context`)
- **Summary:** Connected Composio apps
- **Plugins:** `ecom-dsh-composio`
- **Skills:** `composio` (load before executing this step)
- **Exact Tools:** `COMPOSIO_SEARCH_SKILLS`, `COMPOSIO_SEARCH_TOOLS`, `COMPOSIO_MULTI_EXECUTE_TOOL`
- **Subagent / Disjoint Lane:** Role: App Context Worker | Lane: `outputs/research/app-context.md`
- **Exact Steps:** Check relevant saved Composio skills and pull active workspace context once. Save findings to outputs/research/app-context.md.
- **Step Hard Rules:**
  - Read-only lookup; check ACTIVE connection first.
- **Expected Output:** Relevant workspace context.
- **Inputs from:** Goal & Inputs
- **Hands off to:** Antigravity Synthesis

### Stage 3

#### [Antigravity] Antigravity Synthesis (`antigravity-synthesis`)
- **Summary:** Draft deliverable with Gemini 4 Neon
- **Plugins:** `ecom-dsh-antigravity`
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Combine verified research and app context using Gemini 4 Neon into the requested deliverable with zero placeholders.
- **Step Hard Rules:**
  - Zero placeholders or TODOs; cite only verified sources from Stage 2.
- **Expected Output:** Complete draft ready for validation.
- **Inputs from:** Live Web Research, Pull App Context
- **Hands off to:** Hard Validator Gate

### Stage 4

#### [Validator Gate] Hard Validator Gate (`validator-gate`)
- **Summary:** Mechanical proof check
- **Exact Tools:** `read_file`
- **Exact Steps:** Confirm every cited path exists on disk, zero secrets leaked, and no placeholder text remains.
- **Step Hard Rules:**
  - Fail loudly on missing files, broken links, placeholders, or leaked secrets.
- **HARD VALIDATION GATE:** Verify every deliverable on disk (inspect real files, run checks, and confirm zero placeholders). Fix any failure before moving forward.
- **Expected Output:** PASS validation summary.
- **Inputs from:** Antigravity Synthesis
- **Hands off to:** Human Approval [Pass]

### Stage 5

#### [Human Approval] Human Approval (`human-approval`)
- **Summary:** Quick yes before live action
- **Exact Steps:** Show the validated draft and ask the user for explicit approval before sending or publishing.
- **Step Hard Rules:**
  - Stop until user explicitly approves any external send or live publish.
- **HUMAN APPROVAL PAUSE:** Stop and ask the user for explicit confirmation before running downstream steps.
- **Expected Output:** User approval.
- **Inputs from:** Hard Validator Gate [Pass]
- **Hands off to:** Deliver Output [Approved]

### Stage 6

#### [Output] Deliver Output (`final-output`)
- **Summary:** Verified summary and links
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Deliver a short plain-English summary with verified links and clickable file paths. Record durable insights in dsh-mnemon.
- **Expected Output:** Short plain-English summary with verified links and file paths.
- **Inputs from:** Human Approval [Approved]
