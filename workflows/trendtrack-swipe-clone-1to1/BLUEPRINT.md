# Workflow Blueprint: TrendTrack Swipe Clone 1:1

- **Workflow ID:** `trendtrack-swipe-clone-1to1`
- **Purpose:** Hunt scaling US video winners on TrendTrack (read-only, zero quota clicks), run local FFmpeg + Faster-Whisper forensic dissection (cuts, word budgets, YAVG luma, SHOT_MAP_SHEET.jpg), inspect multimodally across 6 layers, and lock a verified cut-for-cut 1:1 clone plan.
- **Graph:** 6 steps, 5 connections, 6 stages (0 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-browser`, `dsh-video-lens`, `ecom-dsh-antigravity`, `dsh-mnemon` |
| **Skills** | `persistent-browser`, `trendtrack-swipe-clone-1to1` |
| **Exact Tools** | `write_file`, `browser_ensure`, `new_page`, `select_page`, `navigate_page`, `click`, `take_snapshot`, `dissect-swipe.py`, `ffmpeg`, `ffprobe`, `yt-dlp`, `antigravity_acp_run`, `antigravity_run`, `read_file`, `validate-swipe-clone.mjs` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | `node workflows/trendtrack-swipe-clone-1to1/validate-swipe-clone.mjs outputs/swipes/<date>-<slug>` |
| **Parallel Subagent Stages** | Sequential only |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Keep 1 focused swipe tab during TrendTrack discovery; run deterministic local FFmpeg dissection before multimodal 6-layer synthesis so validator retries only refine Markdown analysis without re-running FFmpeg or Whisper.
- Read-only TrendTrack browsing on single attached Main Browser (CDP 9355, NEVER 9344); ZERO paid Look up / Add Brandtracker clicks and ZERO JS injection.
- US-only winner signals: Creative Reuse, Ad Rank Top 1-10%, Days Running, Active Ads, Shop Traffic (ignore EU/UK spend/reach).
- Pass the 5-Second Transferability Gate muted before downloading any source video.
- Never dissect from a transcript alone: inspect SHOT_MAP_SHEET.jpg, cut frames, and video/audio directly.
- Never publish source footage; zero brand theft, zero [watch original + fill] leftovers, zero em/en dashes, zero leaked tokens.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Swipe Scope & Lane (`swipe-scope`)
- **Summary:** Offer, learning doc, hunt lane
- **Plugins:** `dsh-mnemon`
- **Skills:** `trendtrack-swipe-clone-1to1` (load before executing this step)
- **Exact Tools:** `write_file`
- **Memory:** `dsh-mnemon`
- **Subagent / Disjoint Lane:** Lane: `outputs/swipes/<date>-<slug>/scope.json`
- **Exact Steps:** Recall previously dissected swipe formats from dsh-mnemon. Lock target offer, optional LEARNING_DOC.md path, lane (evergreen, fresh, meta-ad-library, or local-mp4), date, and clean slug. Save outputs/swipes/<date>-<slug>/scope.json.
- **Step Hard Rules:**
  - Lock target product/offer, optional LEARNING_DOC.md path, and lane (evergreen, fresh, meta-ad-library, or local-mp4).
- **Expected Output:** Saved scope.json locking hunt lane and target offer.
- **Hands off to:** Hunt TrendTrack Swipes

### Stage 2

#### [Browser] Hunt TrendTrack Swipes (`hunt-trendtrack-swipes`)
- **Summary:** Read-only winner + transfer gate
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser`, `trendtrack-swipe-clone-1to1` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `new_page`, `select_page`, `navigate_page`, `click`, `take_snapshot`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/swipes/<date>-<slug>/source.json`
- **Target URL:** https://app.trendtrack.io/ (via attached Main Browser).
- **Exact Steps:** Open TrendTrack (or Meta Ad Library fallback / local MP4 / yt-dlp <= 720p). Apply US-only filters (Evergreen: Days >= 60, Reuse >= 5, Top 1-5%; Fresh: Days 3-21, Top 10% or Reuse >= 3; Max 1-2 ads/brand). Pass the 5-Second Transferability Gate muted, save original.mp4 and source.json (with transferabilityPass: true) inside outputs/swipes/<date>-<slug>/.
- **Step Hard Rules:**
  - ZERO paid quota button clicks and ZERO evaluate_script scraping on TrendTrack.
  - Verify transferabilityPass: true before downloading original.mp4.
- **Expected Output:** Verified original.mp4 and source.json passing 5-second transferability.
- **Inputs from:** Swipe Scope & Lane
- **Hands off to:** FFmpeg + Whisper Dissect

### Stage 3

#### [Skill] FFmpeg + Whisper Dissect (`dissect-swipe-ffmpeg`)
- **Summary:** dissect-swipe.py -> SHOT_MAP_SHEET
- **Skills:** `trendtrack-swipe-clone-1to1` (load before executing this step)
- **Exact Tools:** `dissect-swipe.py`, `ffmpeg`, `ffprobe`, `yt-dlp`
- **Subagent / Disjoint Lane:** Lane: `outputs/swipes/<date>-<slug>/dissection/blueprint.json`
- **Exact Steps:** Run: python workflows/trendtrack-swipe-clone-1to1/dissect-swipe.py dissect outputs/swipes/<date>-<slug>/original.mp4 --source-json outputs/swipes/<date>-<slug>/source.json --out-dir outputs/swipes/<date>-<slug>/dissection. Then scaffold CLONE_1TO1_PLAN.md with init-swap pointing to any active LEARNING_DOC.md.
- **Step Hard Rules:**
  - Use --interval 4.0 for smooth 3D glides; verify SHOT_MAP_SHEET.jpg and blueprint.json exist.
- **Expected Output:** Generated blueprint.json, SHOT_MAP_SHEET.jpg, cuts/C*_mid.jpg, DISSECTION_DRAFT.md, and CLONE_1TO1_PLAN.md scaffold.
- **Inputs from:** Hunt TrendTrack Swipes
- **Hands off to:** 6-Layer Dissect & 1:1 Plan

### Stage 4

#### [Antigravity] 6-Layer Dissect & 1:1 Plan (`build-1to1-clone-spec`)
- **Summary:** Multimodal watch + exact cut swap
- **Plugins:** `ecom-dsh-antigravity`, `dsh-video-lens`
- **Skills:** `trendtrack-swipe-clone-1to1` (load before executing this step)
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`, `read_file`, `write_file`
- **Subagent / Disjoint Lane:** Lane: `outputs/swipes/<date>-<slug>/CLONE_1TO1_PLAN.md`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Inspect dissection/SHOT_MAP_SHEET.jpg, dissection/cuts/C*_mid.jpg, and video/audio via dsh-video-lens plus any active LEARNING_DOC.md. Write outputs/swipes/<date>-<slug>/FULL_DISSECTION.md (all 6 layers, YAVG luma & RGB hex, audio/SFX, captions) and complete every Goal Lock item plus every C01..CN row in outputs/swipes/<date>-<slug>/CLONE_1TO1_PLAN.md. Retries fix only Markdown files here.
- **Step Hard Rules:**
  - Inspect SHOT_MAP_SHEET.jpg, cut frames, and video/audio before writing.
  - Fill ALL 6 Layer headings with zero [watch original + fill] markers.
  - Fill EVERY cut row C01..CN from blueprint.json with adapted line and visual direction.
- **Expected Output:** Completed 6-layer FULL_DISSECTION.md and full-parity CLONE_1TO1_PLAN.md.
- **Inputs from:** FFmpeg + Whisper Dissect
- **Hands off to:** Validate Swipe & Clone Parity

### Stage 5

#### [Validator Gate] Validate Swipe & Clone Parity (`validate-swipe-clone`)
- **Summary:** validate-swipe-clone.mjs
- **Exact Tools:** `validate-swipe-clone.mjs`
- **Exact Steps:** Run validate-swipe-clone.mjs to check source.json transferability, blueprint.json integrity, SHOT_MAP_SHEET.jpg JPEG magic bytes, every cut frame_mid on disk, all 6 Layer headings with zero [watch original + fill] leftovers, full C01..CN cut parity inside CLONE_1TO1_PLAN.md, zero em/en dashes, and zero leaked secrets.
- **Step Hard Rules:**
  - Must exit 0 before sending to video production.
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/trendtrack-swipe-clone-1to1/validate-swipe-clone.mjs outputs/swipes/<date>-<slug>`. Fix any failure before moving forward.
- **Expected Output:** JSON receipt with ok: true and exit code 0.
- **Inputs from:** 6-Layer Dissect & 1:1 Plan
- **Hands off to:** Deliver 1:1 Swipe Pack [Pass]

### Stage 6

#### [Output] Deliver 1:1 Swipe Pack (`deliver-swipe-clone`)
- **Summary:** Links + format memory + handoff
- **Plugins:** `dsh-mnemon`
- **Exact Tools:** `read_file`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Present clickable links to SHOT_MAP_SHEET.jpg, blueprint.json, FULL_DISSECTION.md, and CLONE_1TO1_PLAN.md. Save the store-agnostic reusable format shell into dsh-mnemon and note clean handoff to google-flow-media (live-action UGC) or pure-code-video-opuscar (animated code video).
- **Expected Output:** Verified plain-English brief with clickable swipe pack links and reusable format note.
- **Inputs from:** Validate Swipe & Clone Parity [Pass]
