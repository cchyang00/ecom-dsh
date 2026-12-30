# Workflow Blueprint: Deep Research Learning Doc

- **Workflow ID:** `deep-research-learning-doc`
- **Purpose:** Run Gemini Deep Research, read-only Amazon 4-5 star / 1-3 star / Q&A mining, and 4-tier Reddit mining in parallel, build a deterministic VoC evidence index, and synthesize a citation-verified 6-section LEARNING_DOC.md for agents.
- **Graph:** 8 steps, 9 connections, 6 stages (1 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-browser`, `ecom-dsh-antigravity`, `dsh-mnemon` |
| **Skills** | `gemini-web-deep-research`, `deep-research-learning-doc`, `persistent-browser` |
| **Exact Tools** | `write_file`, `browser_ensure`, `browser_pacing_cooldown`, `new_page`, `select_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`, `navigate_page`, `build-voc-report.mjs`, `antigravity_acp_run`, `antigravity_run`, `validate-learning-doc.mjs`, `read_file` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | `node workflows/deep-research-learning-doc/validate-learning-doc.mjs outputs/learning-docs/<date>-<slug>` |
| **Parallel Subagent Stages** | Stage 2 (Gemini Deep Research + Amazon VoC Miner + Reddit VoC Miner) |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Fan out Gemini Web Deep Research (2A), read-only Amazon VoC mining (2B), and read-only Reddit thread mining (2C) concurrently into separate raw receipt files before running build-voc-report.mjs.
- Use the single attached Main Browser (default CDP 9355); NEVER attach to reserved port 9344.
- Strictly read-only on Amazon: ZERO evaluate_script, zero add-to-cart, zero voting; STOP on sign-in, 2FA, passkey, or CAPTCHA.
- No receipt = no claim: every non-trivial claim in LEARNING_DOC.md must cite a verified [REV-XX], [QA-XX], [RED-XX], or [SRC-XX] ID.
- Run build-voc-report.mjs and validate-learning-doc.mjs until exit code 0 before delivering.
- Zero em dashes, en dashes, placeholders, personal usernames, or leaked tokens.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Scope & Mode (`research-scope`)
- **Summary:** Topic, mode, slug, keywords
- **Plugins:** `dsh-mnemon`
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `write_file`
- **Memory:** `dsh-mnemon`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/scope.json`
- **Exact Steps:** Recall prior learning docs from dsh-mnemon so we avoid duplicate work. Lock topic/product, mode ("full" for Amazon+Reddit+Gemini or "research-only" for market/category docs), clean slug, date (YYYY-MM-DD), and optional keywords array to audit against zero-mention habits. Save outputs/learning-docs/<date>-<slug>/scope.json.
- **Step Hard Rules:**
  - Lock mode (full or research-only), clean slug, and optional hypothesis keywords before opening tabs.
- **Expected Output:** Saved scope.json with topic, mode, date, slug, and optional keywords.
- **Hands off to:** Gemini Deep Research, Amazon VoC Miner, Reddit VoC Miner

### Stage 2 (Parallel Fan-Out: 3 Subagent Lanes)

#### [Browser] Gemini Deep Research (`lane-gemini-deep`)
- **Summary:** Raw report + cited sources
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `gemini-web-deep-research` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `browser_pacing_cooldown`, `new_page`, `select_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`, `write_file`
- **Subagent / Disjoint Lane:** Role: Gemini Deep Research Worker | Lane: `outputs/learning-docs/<date>-<slug>/raw-gemini-report.md`
- **Target URL:** https://gemini.google.com/app (via attached Main Browser).
- **Exact Steps:** Run full Gemini Deep Research following gemini-web-deep-research SKILL.md on a dedicated pageId tab. Confirm the research plan, wait patiently for completion, capture gemini-complete.png, and save verbatim raw-gemini-report.md plus sources.json ({ topic, date, geminiChatUrl, wordCount, sources: [{ title, url }] }).
- **Step Hard Rules:**
  - Toggle Tools -> Deep Research ON before submitting; keep strictly 1 Gemini tab.
  - STOP immediately if sign-in, 2FA, CAPTCHA, or quota warning appears.
- **Expected Output:** raw-gemini-report.md, sources.json, and gemini-complete.png saved.
- **Inputs from:** Scope & Mode
- **Hands off to:** Build VoC & Evidence Index

#### [Browser] Amazon VoC Miner (`lane-amazon-voc`)
- **Summary:** 3+ ASINs: 4-5 star, 1-3 star, Q&A
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `new_page`, `select_page`, `navigate_page`, `click`, `take_snapshot`, `write_file`
- **Subagent / Disjoint Lane:** Role: Amazon VoC Miner | Lane: `outputs/learning-docs/<date>-<slug>/AMAZON_REVIEWS_RAW.md`
- **Target URL:** https://www.amazon.com/ (via attached Main Browser).
- **Exact Steps:** In full mode, open 3 to 5 live exact-match and category-leader ASINs in a dedicated read-only tab. Extract >= 15 verbatim 4-5 star reviews, >= 8 verbatim 1-3 star reviews, and >= 8 Q&A items using the [REV-XX] and [QA-XX] schemas in deep-research-learning-doc SKILL.md (no usernames). Save to outputs/learning-docs/<date>-<slug>/AMAZON_REVIEWS_RAW.md.
- **Step Hard Rules:**
  - Strictly read-only on Amazon; ZERO evaluate_script injection.
  - In research-only mode without a SKU, write a short marker note and skip Amazon browsing.
- **Expected Output:** AMAZON_REVIEWS_RAW.md with verbatim ASIN-backed [REV-XX] and [QA-XX] receipts.
- **Inputs from:** Scope & Mode
- **Hands off to:** Build VoC & Evidence Index

#### [Browser] Reddit VoC Miner (`lane-reddit-voc`)
- **Summary:** 4-tier lived problem threads
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `new_page`, `select_page`, `navigate_page`, `click`, `take_snapshot`, `write_file`
- **Subagent / Disjoint Lane:** Role: Reddit VoC Miner | Lane: `outputs/learning-docs/<date>-<slug>/REDDIT_THREADS_RAW.md`
- **Target URL:** https://www.reddit.com/ (via attached Main Browser).
- **Exact Steps:** Browse active subreddits across 4 tiers (niche, everyday lifestyle, gifting/family, trigger-event). Capture >= 10 verbatim comments in full mode (>= 5 if supplementing research-only) using the [RED-XX] schema with direct reddit.com URLs and dates. Save to outputs/learning-docs/<date>-<slug>/REDDIT_THREADS_RAW.md.
- **Step Hard Rules:**
  - Read full comment trees, never titles alone.
  - Strip personal usernames for privacy.
- **Expected Output:** REDDIT_THREADS_RAW.md with verbatim [RED-XX] receipts.
- **Inputs from:** Scope & Mode
- **Hands off to:** Build VoC & Evidence Index

### Stage 3

#### [Skill] Build VoC & Evidence Index (`build-voc-index`)
- **Summary:** build-voc-report.mjs
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `build-voc-report.mjs`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/evidence-index.json`
- **Exact Steps:** Run: node workflows/deep-research-learning-doc/build-voc-report.mjs --dir outputs/learning-docs/<date>-<slug>. Computes auto-extracted term frequencies, checks hypothesis keywords for zero-mention terms, assigns [SRC-01]..[SRC-N] IDs, and writes evidence-index.json and VOC_FREQUENCY_REPORT.md.
- **Step Hard Rules:**
  - Must pass receipt counts and formatting checks before synthesis.
- **Expected Output:** Passing evidence-index.json (ok: true) and VOC_FREQUENCY_REPORT.md.
- **Inputs from:** Gemini Deep Research, Amazon VoC Miner, Reddit VoC Miner
- **Hands off to:** Synthesize Learning Doc

### Stage 4

#### [Antigravity] Synthesize Learning Doc (`synthesize-learning-doc`)
- **Summary:** 6 sections with verified IDs
- **Plugins:** `ecom-dsh-antigravity`
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/LEARNING_DOC.md`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Read raw-gemini-report.md, AMAZON_REVIEWS_RAW.md, REDDIT_THREADS_RAW.md, VOC_FREQUENCY_REPORT.md, and evidence-index.json. Write outputs/learning-docs/<date>-<slug>/LEARNING_DOC.md (500+ words, zero em/en dashes, zero placeholders) covering all 6 required sections with bracketed receipt IDs on every claim. If retrying after validator failure, fix only LEARNING_DOC.md here.
- **Step Hard Rules:**
  - Include all 6 required H2 sections (Executive Brief, Verified Buyer Voice, Buyer Avatars, Objections, Creative Angles, Agent Quick-Reference).
  - Cite ONLY real IDs from evidence-index.json; zero invented stats or quotes.
- **Expected Output:** Complete 6-section LEARNING_DOC.md ready for mechanical citation validation.
- **Inputs from:** Build VoC & Evidence Index
- **Hands off to:** Validate Citations & Doc

### Stage 5

#### [Validator Gate] Validate Citations & Doc (`validate-learning-doc`)
- **Summary:** validate-learning-doc.mjs
- **Exact Tools:** `validate-learning-doc.mjs`
- **Exact Steps:** Run validate-learning-doc.mjs to verify evidence-index.json ok status, all 6 required H2 sections, minimum word count, zero hallucinated receipt IDs, minimum cited distinct receipts, zero placeholders, zero em/en dashes, and zero leaked secrets.
- **Step Hard Rules:**
  - Must exit 0 before delivering results or handing off to swipe cloning.
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/deep-research-learning-doc/validate-learning-doc.mjs outputs/learning-docs/<date>-<slug>`. Fix any failure before moving forward.
- **Expected Output:** JSON receipt with ok: true and exit code 0.
- **Inputs from:** Synthesize Learning Doc
- **Hands off to:** Deliver Learning Doc [Pass]

### Stage 6

#### [Output] Deliver Learning Doc (`deliver-learning-doc`)
- **Summary:** Verified links + memory
- **Plugins:** `dsh-mnemon`
- **Exact Tools:** `read_file`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Present a concise plain-English brief with clickable links to LEARNING_DOC.md, VOC_FREQUENCY_REPORT.md, evidence-index.json, and raw receipt files. Record the learning doc path, top buyer truths, and pruned zero-mention terms into dsh-mnemon for downstream agents and swipe cloning.
- **Expected Output:** Verified plain-English summary with clickable file paths and saved memory note.
- **Inputs from:** Validate Citations & Doc [Pass]
