# Workflow Blueprint: Pure-Code Animated Video (Lemo-Opuscar)

- **Workflow ID:** `pure-code-video-opuscar`
- **Purpose:** Produce animated ads and explainer films entirely in code at $0 video credits using the 99 visual styles from lemomo-ai/lemo-opuscar, Gemini 4 Neon direction, dsh-video-lens frame/audio QA, and mechanical MP4 validation.
- **Graph:** 7 steps, 6 connections, 7 stages (0 parallel fan-out)

## Blueprint Stack & Capabilities

| Layer | Attached Stack |
| :--- | :--- |
| **Plugins** | `ecom-dsh-antigravity`, `dsh-video-lens`, `dsh-mnemon` |
| **Skills** | `lemo-opuscar` |
| **Exact Tools** | `read_file`, `antigravity_acp_run`, `antigravity_run`, `video_probe`, `video_analyze`, `validate-render.mjs` |
| **Models / Brains** | `gemini-4-neon-high (auto)` |
| **Memory** | `dsh-mnemon` |
| **Hard Validators** | `node workflows/pure-code-video-opuscar/validate-render.mjs outputs/opuscar/<slug>/final.mp4 --ratio 9:16 --min-seconds 3` |
| **Parallel Subagent Stages** | Sequential only |
| **Nested Sub-Workflows** | None declared |

## Non-Negotiable Hard Rules

- **Parallel Strategy:** Keep the Lemo-Opuscar library read-only; after owner approval, optionally fan out multiple hook variants onto separate outputs/opuscar/<variant>/ lanes in parallel.
- Never modify $LIB/core/ or $LIB/styles/ inside the Lemo-Opuscar library.
- Pure-code rendering runs at $0 video credits; never use built-in image-generator for ad visuals.
- Preserve local voiceover pacing at natural 1.000x (zero forced speedup/atempo).
- Pass both dsh-video-lens visual QA and validate-render.mjs (exit code 0) before delivery.
- Always save editable source code alongside final.mp4.

## Execution Graph (Stage by Stage)

### Stage 1

#### [Trigger] Creative Brief & Style (`creative-brief`)
- **Summary:** Hook, style slug, ratio, voiceover
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Lock the story hook, product focus, chosen Lemo-Opuscar style slug from the 99 styles (for example printed-long-take, hd-2d, vintage-collage, teardown, dark-documentary, or blueprint), aspect ratio (9:16 at 720x1280 or 1080x1920 for Meta Ads, or 16:9), optional local voiceover .wav path, and output folder outputs/opuscar/<slug>/.
- **Step Hard Rules:**
  - Lock style slug, aspect ratio, and disjoint output folder before coding.
- **Expected Output:** Locked brief with style slug, aspect ratio, duration goal, optional voiceover path, and output folder.
- **Hands off to:** Load Style Recipe

### Stage 2

#### [Skill] Load Style Recipe (`load-style-recipe`)
- **Summary:** Lemo-Opuscar locked invariants
- **Skills:** `lemo-opuscar` (load before executing this step)
- **Exact Tools:** `read_file`
- **Exact Steps:** Locate the local lemo-opuscar library (C:/Users/Cha Yang/Documents/HustleDojo/.agents/skills/lemo-opuscar/ or a local clone of https://github.com/lemomo-ai/lemo-opuscar). Read AGENTS.md and styles/<slug>/STYLE.md to lock color palette, typography, camera grammar, texture, and motion rules.
- **Step Hard Rules:**
  - Read AGENTS.md and styles/<slug>/STYLE.md before writing any scene code.
- **Expected Output:** Locked visual style rules and render command parameters.
- **Inputs from:** Creative Brief & Style
- **Hands off to:** Code & Render Film

### Stage 3

#### [Antigravity] Code & Render Film (`direct-and-code`)
- **Summary:** Canvas/WebGL/Three.js via Neon
- **Plugins:** `ecom-dsh-antigravity`
- **Skills:** `lemo-opuscar` (load before executing this step)
- **Exact Tools:** `antigravity_acp_run`, `antigravity_run`
- **Subagent / Disjoint Lane:** Lane: `outputs/opuscar/<slug>/`
- **Google Antigravity Step:** Call `antigravity_acp_run` or `antigravity_run` (model: `gemini-4-neon-high`, mode: `auto`) with upstream context and verify output before handing off.
- **Exact Steps:** Build editable animation source code inside outputs/opuscar/<slug>/ matching the locked style invariants. Render via node core/render/video.mjs <projectDir> --fps 24 --workers 3 --size 720x1280 --out outputs/opuscar/<slug>/final.mp4 (or 1080x1920 when requested).
- **Step Hard Rules:**
  - Keep local voiceover at natural 1.000x pacing.
  - Never write into $LIB/core/ or $LIB/styles/.
- **Expected Output:** Editable code project plus rendered MP4 saved at outputs/opuscar/<slug>/final.mp4.
- **Inputs from:** Load Style Recipe
- **Hands off to:** Video Lens QA

### Stage 4

#### [Skill] Video Lens QA (`video-lens-qa`)
- **Summary:** Frame sampling + audio check
- **Plugins:** `dsh-video-lens`
- **Exact Tools:** `video_probe`, `video_analyze`
- **Exact Steps:** Run dsh-video-lens (video_probe and video_analyze) on final.mp4 to inspect scene-sampled frames, text legibility, pacing, motion smoothness, visual glitches, and audio sync. If any defect appears, fix the animation source code and re-render.
- **Step Hard Rules:**
  - Inspect sampled frames visually and fix glitches or unreadable text before passing.
- **Expected Output:** QA notes confirming clean frames, legible text, smooth motion, and synced audio.
- **Inputs from:** Code & Render Film
- **Hands off to:** Validate Rendered MP4

### Stage 5

#### [Validator Gate] Validate Rendered MP4 (`validate-mp4`)
- **Summary:** Magic bytes, ratio, duration
- **Exact Tools:** `validate-render.mjs`
- **Exact Steps:** Run validate-render.mjs on final.mp4 matching the requested aspect ratio (add --require-audio when a voiceover or music bed was requested). Confirm exit code 0.
- **Step Hard Rules:**
  - Must pass MP4 ftyp header, aspect ratio, and min duration check (exit code 0).
- **HARD VALIDATION GATE:** Verify every deliverable on disk by running `node workflows/pure-code-video-opuscar/validate-render.mjs outputs/opuscar/<slug>/final.mp4 --ratio 9:16 --min-seconds 3`. Fix any failure before moving forward.
- **Expected Output:** JSON validation receipt with ok: true and real stream metadata.
- **Inputs from:** Video Lens QA
- **Hands off to:** Owner Review Gate [Pass]

### Stage 6

#### [Human Approval] Owner Review Gate (`review-render`)
- **Summary:** Approve before publish or batch
- **Exact Steps:** Present the rendered MP4 path, editable code folder, and Video Lens QA notes to the owner. Pause for explicit yes before uploading, publishing, or generating hook variations.
- **Step Hard Rules:**
  - Pause for owner yes before uploading, publishing, or batching variations.
- **HUMAN APPROVAL PAUSE:** Stop and ask the user for explicit confirmation before running downstream steps.
- **Expected Output:** Explicit owner review decision.
- **Inputs from:** Validate Rendered MP4 [Pass]
- **Hands off to:** Deliver Film & Code [Approved]

### Stage 7

#### [Output] Deliver Film & Code (`deliver-film`)
- **Summary:** MP4 path, source, style memory
- **Plugins:** `dsh-mnemon`
- **Memory:** `dsh-mnemon`
- **Exact Steps:** Deliver clickable paths to final.mp4 and the editable animation code folder. Record winning style choices and hook pacing notes into dsh-mnemon memory.
- **Expected Output:** Plain-English delivery summary with verified local paths.
- **Inputs from:** Owner Review Gate [Approved]
