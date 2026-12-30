# Workflow Blueprint: Google Flow Image & Video

- **Workflow ID:** `google-flow-media`
- **Purpose:** Generate images and 360p draft videos in Google Flow through the single attached Main Browser (Google chrome-devtools-mcp) with cooldown spacing, safe temp uploads, dsh-video-lens QA, and verified Downloads ingest.
- **Graph:** 7 steps, 7 connections, 6 stages (1 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-browser`, `dsh-video-lens`, `dsh-mnemon` |
| **Skills** | `persistent-browser` |
| **Exact Tools** | `browser_ensure`, `navigate_page`, `take_snapshot`, `browser_pacing_cooldown`, `browser_transfer_media`, `click`, `fill`, `wait_for`, `video_probe`, `video_analyze` |
| **Models / Brains** | None declared |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | None declared |
| **Parallel Subagent Stages** | Stage 2 (Open Google Flow + Pacing & Upload Prep) |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Open Google Flow tab (Stage 2A) and run cooldown/temp-upload prep (Stage 2B) in parallel, then keep strictly 1 active Google Flow tab during generation.
- NEVER attach to or modify reserved Chrome CDP port 9344.
- Keep ONLY 1 Google Flow tab open and respect pacing cooldowns between submits.
- Draft videos at 360p first; pause for explicit owner approval before 720p upscales.
- Stop immediately if login, 2FA, passkey, CAPTCHA, or unusual-activity prompts appear.
- Always clean temporary staged reference images immediately after upload.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Media Brief (`media-brief`)
- **Summary:** Image or video, ratio, prompt
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Collect media type (image or video), aspect ratio (9:16, 4:5, 1:1, or 16:9), visual prompt, optional reference image path, and output folder (default outputs/google-flow).
- **Step Hard Rules:**
  - Lock exact mode (image or video_draft), aspect ratio, and output folder first.
- **Expected Output:** Short locked brief with mode, ratio, prompt, and output folder.
- **Hands off to:** Open Google Flow, Pacing & Upload Prep

### Stage 2 (Parallel Fan-Out: 2 Subagent Lanes)

#### [Browser] Open Google Flow (`browser-flow-ready`)
- **Summary:** Chrome DevTools Main Browser
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser` (load before executing this step)
- **Exact Tools:** `browser_ensure`, `navigate_page`, `take_snapshot`
- **Subagent / Disjoint Lane:** Role: Flow Tab Prep | Lane: `outputs/google-flow/tab-state.json`
- **Target URL:** https://labs.google/fx/tools/flow (via attached Main Browser).
- **Exact Steps:** Call browser_ensure with https://labs.google/fx/tools/flow, then inspect via Google chrome-devtools-mcp (take_snapshot). If sign-in, 2FA, passkey, or CAPTCHA appears, stop immediately and ask the user.
- **Step Hard Rules:**
  - Use attached Main Browser (default CDP 9355); never use --autoConnect or port 9344.
- **Expected Output:** Signed-in Google Flow tab active in the attached Main Browser.
- **Inputs from:** Media Brief
- **Hands off to:** Generate in Google Flow

#### [Skill] Pacing & Upload Prep (`cooldown-prep`)
- **Summary:** Cooldown check + temp ref
- **Plugins:** `ecom-dsh-browser`
- **Skills:** `persistent-browser` (load before executing this step)
- **Exact Tools:** `browser_pacing_cooldown`, `browser_transfer_media`
- **Subagent / Disjoint Lane:** Role: Cooldown & Upload Prep | Lane: `outputs/google-flow/prep.json`
- **Exact Steps:** Call browser_pacing_cooldown (action: check, targetAction: image or video_draft) and wait if cooldown applies. Save current ISO timestamp before downloading. Stage any local reference image via browser_transfer_media (mode: stage_upload).
- **Step Hard Rules:**
  - Never bypass an active cooldown window.
- **Expected Output:** Cooldown green light and optional staged tempPath.
- **Inputs from:** Media Brief
- **Hands off to:** Generate in Google Flow

### Stage 3

#### [Browser] Generate in Google Flow (`flow-generate`)
- **Summary:** Human-paced DevTools clicks
- **Plugins:** `ecom-dsh-browser`
- **Exact Tools:** `click`, `fill`, `wait_for`, `take_snapshot`, `browser_pacing_cooldown`, `browser_transfer_media`
- **Target URL:** https://labs.google/fx/tools/flow (via attached Main Browser).
- **Exact Steps:** Drive Google Flow via official chrome-devtools-mcp actions with short randomized pauses between UI steps. Upload any staged reference image then clean temp immediately. Record each submit via browser_pacing_cooldown (action: record), wait for render, download, and ingest via browser_transfer_media (mode: ingest_downloads).
- **Step Hard Rules:**
  - Keep only 1 Google Flow tab open.
  - Draft videos at 360p first before any 720p upscale.
- **Expected Output:** Downloaded image or video saved into workspace output folder.
- **Inputs from:** Open Google Flow, Pacing & Upload Prep
- **Hands off to:** Verify Media File

### Stage 4

#### [Validator Gate] Verify Media File (`media-verify`)
- **Summary:** Real bytes + Video Lens QA
- **Plugins:** `ecom-dsh-browser`, `dsh-video-lens`
- **Exact Tools:** `browser_transfer_media`, `video_probe`, `video_analyze`
- **Exact Steps:** Verify the ingested media file exists on disk with real image/video magic bytes and non-zero size, inspect videos with video_probe and video_analyze, and confirm no staged reference files remain in temp.
- **Step Hard Rules:**
  - Confirm real non-zero magic bytes and zero leftover temp uploads.
- **HARD VALIDATION GATE:** Verify every deliverable on disk (inspect real files, run checks, and confirm zero placeholders). Fix any failure before moving forward.
- **Expected Output:** Verified file path, media kind, byte size, and QA notes.
- **Inputs from:** Generate in Google Flow
- **Hands off to:** Review & Upscale Gate [Pass]

### Stage 5

#### [Human Approval] Review & Upscale Gate (`upscale-approval`)
- **Summary:** Approve before 720p or batch
- **Exact Steps:** Show the generated media path and summary to the user. Pause for explicit yes before running 720p upscales or additional batch variations.
- **Step Hard Rules:**
  - Do NOT trigger 720p upscales or batch variations without owner yes.
- **HUMAN APPROVAL PAUSE:** Stop and ask the user for explicit confirmation before running downstream steps.
- **Expected Output:** Explicit user decision.
- **Inputs from:** Verify Media File [Pass]
- **Hands off to:** Deliver Assets [Approved]

### Stage 6

#### [Output] Deliver Assets (`deliver-media`)
- **Summary:** Verified paths + pacing status
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Deliver clickable local file paths, remaining cooldown status, and winning prompt notes saved to dsh-mnemon.
- **Expected Output:** Plain-English summary with clickable local file paths and remaining cooldown status.
- **Inputs from:** Review & Upscale Gate [Approved]
