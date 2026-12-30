# Workflow Blueprint: Deep Research Learning Doc

- **Workflow ID:** `deep-research-learning-doc`
- **Purpose:** 2-pass iterative Gemini Deep Research: send a richly detailed Round 1 prompt on gemini.google.com, analyze the full report and cited sources to pick the highest-value aspects, dig deeper in Round 2, and compile a citation-verified 6-section LEARNING_DOC.md for agents.
- **Graph:** 8 steps, 7 connections, 8 stages (0 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-browser`, `ecom-dsh-antigravity`, `dsh-mnemon` |
| **Skills** | `persistent-browser`, `gemini-web-deep-research`, `deep-research-learning-doc` |
| **Exact Tools** | `write_file`, `browser_ensure`, `browser_pacing_cooldown`, `list_pages`, `new_page`, `select_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`, `evaluate_script`, `antigravity_acp_run`, `antigravity_run`, `read_file`, `build-learning-index.mjs`, `validate-learning-doc.mjs` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | `node workflows/deep-research-learning-doc/validate-learning-doc.mjs outputs/learning-docs/<date>-<slug>` |
| **Parallel Subagent Stages** | Sequential only |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Sequential 2-pass Gemini Deep Research inside 1 stable Gemini tab with polite cooldown checks; validator retries re-run Stage 6 synthesis only, never re-submitting Deep Research.
- Use strictly 1 tab inside the single attached Main Browser (default CDP 9355); NEVER attach to reserved port 9344.
- ZERO Amazon or Reddit scraping; let Gemini Deep Research crawl and return cited web/forum/study sources cleanly.
- MUST toggle Tools -> Deep Research ON and verify the active Deep Research chip before submitting BOTH Round 1 and Round 2.
- STOP immediately on Google sign-in, 2FA, passkey, CAPTCHA, or Deep Research quota limits.
- Every [R1-XX] and [R2-XX] citation in LEARNING_DOC.md must exist in evidence-index.json (min 3 distinct R1 and 2 distinct R2).
- Zero em dashes, en dashes, placeholders, or leaked tokens.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Craft Round 1 Prompt (`craft-round1-prompt`)
- **Summary:** Rich multi-angle research prompt
- **Plugins:** `dsh-mnemon`
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `write_file`
- **Memory:** `dsh-mnemon`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/round-1/prompt.md`
- **Exact Steps:** Recall prior learning docs from dsh-mnemon so we do not duplicate work. Lock topic, audience, date (YYYY-MM-DD), and slug into outputs/learning-docs/<date>-<slug>/scope.json. Write a richly detailed, structured Round 1 Deep Research prompt asking for primary-source stats, lived buyer pain and failed mainstream fixes, technical/safety mechanisms, buyer objections, competitor blind spots, and direct URLs to outputs/learning-docs/<date>-<slug>/round-1/prompt.md.
- **Step Hard Rules:**
  - Recall prior research from dsh-mnemon and write an exhaustive, specific Round 1 prompt before opening Gemini.
- **Expected Output:** Saved scope.json and thorough multi-angle round-1/prompt.md.
- **Hands off to:** Gemini Deep Research (R1)

### Stage 2

#### [Browser] Gemini Deep Research (R1) (`run-gemini-round1`)
- **Summary:** Submit -> Plan -> Raw report + sources
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `gemini-web-deep-research` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `browser_pacing_cooldown`, `list_pages`, `new_page`, `select_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`, `evaluate_script`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/round-1/raw-report.md`
- **Target URL:** https://gemini.google.com/app (via attached Main Browser).
- **Exact Steps:** Follow gemini-web-deep-research SKILL.md on the single attached Main Browser. Open New chat, toggle Tools -> Deep Research ON, submit round-1/prompt.md, confirm Start research, wait patiently until completion, capture round-1/gemini-complete.png, and save verbatim round-1/raw-report.md plus round-1/sources.json ({ topic, date, geminiChatUrl, wordCount, sources: [{ title, url }] }).
- **Step Hard Rules:**
  - Confirm active Deep Research chip before submitting; keep strictly 1 Gemini tab.
  - STOP immediately if Google sign-in, 2FA, CAPTCHA, or quota warning appears.
- **Expected Output:** Complete round-1/raw-report.md, round-1/sources.json, and round-1/gemini-complete.png.
- **Inputs from:** Craft Round 1 Prompt
- **Hands off to:** Analyze R1 & Pick Drills

### Stage 3

#### [Antigravity] Analyze R1 & Pick Drills (`analyze-and-pick-drills`)
- **Summary:** Select highest-value aspects for R2
- **Plugins:** `ecom-dsh-antigravity`
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`, `read_file`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/analysis-round-1.md`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Analyze the full round-1/raw-report.md and round-1/sources.json. Separate standout verified insights from surface filler, choose the 1 to 3 most beneficial aspects worth going much deeper on, write outputs/learning-docs/<date>-<slug>/analysis-round-1.md (80+ words, zero em/en dashes), and craft a surgical follow-up prompt in outputs/learning-docs/<date>-<slug>/round-2/prompt.md (plus round-2/deep-dive-plan.json).
- **Step Hard Rules:**
  - Read the ENTIRE round-1/raw-report.md and sources before picking drills.
  - Pick 1 to 3 concrete high-value aspects that deserve deeper primary-source digging.
- **Expected Output:** Saved analysis-round-1.md, round-2/prompt.md, and round-2/deep-dive-plan.json.
- **Inputs from:** Gemini Deep Research (R1)
- **Hands off to:** Gemini Deep-Dive (R2)

### Stage 4

#### [Browser] Gemini Deep-Dive (R2) (`run-gemini-round2`)
- **Summary:** Targeted drill-down on best angles
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `gemini-web-deep-research` (load before executing this step)
- **Exact Tools:** `browser_pacing_cooldown`, `select_page`, `take_snapshot`, `click`, `fill`, `take_screenshot`, `evaluate_script`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/round-2/raw-report.md`
- **Target URL:** https://gemini.google.com/app (via attached Main Browser).
- **Exact Steps:** Check browser_pacing_cooldown (site: gemini-web, targetAction: submit). In the same single Gemini tab, click New chat, toggle Tools -> Deep Research ON, submit round-2/prompt.md, confirm Start research, wait patiently, capture round-2/gemini-complete.png, and save verbatim round-2/raw-report.md plus round-2/sources.json.
- **Step Hard Rules:**
  - Check browser_pacing_cooldown before submitting Round 2.
  - Start a New chat and confirm active Deep Research chip before submitting round-2/prompt.md.
- **Expected Output:** Complete round-2/raw-report.md, round-2/sources.json, and round-2/gemini-complete.png.
- **Inputs from:** Analyze R1 & Pick Drills
- **Hands off to:** Index R1 + R2 Sources

### Stage 5

#### [Skill] Index R1 + R2 Sources (`build-learning-index`)
- **Summary:** build-learning-index.mjs
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `build-learning-index.mjs`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/evidence-index.json`
- **Exact Steps:** Run: node workflows/deep-research-learning-doc/build-learning-index.mjs --dir outputs/learning-docs/<date>-<slug>. Deduplicates external URLs across Round 1 and Round 2, assigns [R1-01]..[R1-N] and [R2-01]..[R2-N] IDs, verifies word depth and Gemini URLs, and writes evidence-index.json and SOURCE_LEDGER.md.
- **Step Hard Rules:**
  - Must pass depth, source count, and safety checks for both Round 1 and Round 2 before synthesis.
- **Expected Output:** Passing evidence-index.json (ok: true) and SOURCE_LEDGER.md.
- **Inputs from:** Gemini Deep-Dive (R2)
- **Hands off to:** Synthesize Learning Doc

### Stage 6

#### [Antigravity] Synthesize Learning Doc (`synthesize-learning-doc`)
- **Summary:** 6 sections citing [R1-XX] & [R2-XX]
- **Plugins:** `ecom-dsh-antigravity`
- **Skills:** `deep-research-learning-doc` (load before executing this step)
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`, `read_file`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/learning-docs/<date>-<slug>/LEARNING_DOC.md`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Read round-1/raw-report.md, analysis-round-1.md, round-2/raw-report.md, and SOURCE_LEDGER.md. Write outputs/learning-docs/<date>-<slug>/LEARNING_DOC.md (600+ words, zero em/en dashes, zero placeholders) covering all 6 required H2 sections so downstream agents have one sharp, verifiable knowledge document. Retries fix ONLY LEARNING_DOC.md here.
- **Step Hard Rules:**
  - Include all 6 required H2 sections and cite at least 3 distinct [R1-XX] and 2 distinct [R2-XX] IDs.
  - Cite ONLY real IDs from evidence-index.json; label unverified claims Unverified.
- **Expected Output:** Complete 6-section LEARNING_DOC.md ready for mechanical validation.
- **Inputs from:** Index R1 + R2 Sources
- **Hands off to:** Validate Citations & Doc

### Stage 7

#### [Validator Gate] Validate Citations & Doc (`validate-learning-doc`)
- **Summary:** validate-learning-doc.mjs
- **Exact Tools:** `validate-learning-doc.mjs`
- **Exact Steps:** Run validate-learning-doc.mjs to verify evidence-index.json ok status, SOURCE_LEDGER.md, analysis-round-1.md, all 6 required H2 sections, 600+ words, zero hallucinated IDs, >= 3 distinct [R1-XX] and >= 2 distinct [R2-XX] citations, zero em/en dashes, and zero leaked secrets.
- **Step Hard Rules:**
  - Must exit 0 before delivering or handing off to swipe cloning or copywriting.
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/deep-research-learning-doc/validate-learning-doc.mjs outputs/learning-docs/<date>-<slug>`. Fix any failure before moving forward.
- **Expected Output:** JSON receipt with ok: true and exit code 0.
- **Inputs from:** Synthesize Learning Doc
- **Hands off to:** Deliver Learning Doc [Pass]

### Stage 8

#### [Output] Deliver Learning Doc (`deliver-learning-doc`)
- **Summary:** Links + R2 breakthroughs + memory
- **Plugins:** `dsh-mnemon`
- **Exact Tools:** `read_file`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Present a concise plain-English summary highlighting Round 1 takeaways, what Round 2 deep-dives unlocked, and clickable paths to LEARNING_DOC.md, analysis-round-1.md, SOURCE_LEDGER.md, and both raw reports. Save the learning doc path and top verified findings into dsh-mnemon for all downstream agents.
- **Expected Output:** Plain-English brief with verified local paths and saved memory note.
- **Inputs from:** Validate Citations & Doc [Pass]
