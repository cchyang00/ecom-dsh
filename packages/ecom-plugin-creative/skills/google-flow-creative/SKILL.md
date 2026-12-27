---
name: google-flow-creative
description: Generate images and videos using Google Flow and Google Vids through the Persistent Browser (CDP 9355) with safe temp upload staging, verified Downloads ingest, cooldown pacing, FFmpeg 9:16 mastering, Creative Studio review, and API-credit fallback.
---

# Google Flow Creative Engine (Browser Mode + Studio)

Use this skill whenever creating product photos, ad statics, storyboards, or video clips through your Google Gemini / Google Flow subscription. When a user prefers paid API-credit generators, use `creative_generate_api` (always pauses for owner approval first) or route through Composio.

## Step 1: Check Status & Save Checkpoint

1. Call `creative_flow_status` first. Save the returned `checkpointIso` timestamp.
2. Check `cooldowns` before starting any video drafts or upscales.
3. If Flow or Vids is not open yet, call `creative_flow_open({ surface: "flow" })` (or `"vids"`, `"music"`, `"gemini"`).
4. If a Google login screen appears, pause calmly and ask the user to sign in once inside the Persistent Browser window.

## Step 2: Upload Reference Files Safely via Temp

Browser upload tools often block direct workspace paths. Always use the temp bridge:
1. Call `creative_stage_upload({ sourcePath: "<local file>" })`.
2. Upload the returned `tempPath` into Google Flow using `agent-browser --cdp 9355`.
3. Immediately call `creative_cleanup_temp({ tempPath })` once the upload finishes so temp storage stays spotless.

## Step 3: Respect Generation Defaults & Pacing

- **Images (0 Flow credits):** Use Nano Banana 3 for stills, reference shots, and keyframe edits.
- **Videos:** Draft at `360p` first, review the clip carefully, then upscale only approved keepers to `720p`.
- **Separate quota lane:** Use Google Vids (`surface: "vids"`) for non-talking-head cutaways or animated explainers to save Flow credits.
- **Cooldown pacing:** Before each video draft or upscale, call `creative_flow_cooldown({ action: "check" })`. After submitting, call `creative_flow_cooldown({ action: "log", event: "video_draft" | "upscale_720p" })`. On any unusual-activity warning, log `event: "unusual_activity"`, stop retries immediately, and switch to Google Vids or pause.

## Step 4: Download, Master & Review in Creative Studio

1. Click Download in Google Flow or Google Vids inside the Persistent Browser.
2. Call `creative_ingest_downloads({ sinceIso: checkpointIso, kind: "image" | "video", folder: "creatives/drafts" })`.
3. Generate voiceover audio with `creative_tts` (`provider: "local"` is free with zero keys; `"openai"` and `"elevenlabs"` pause for owner approval).
4. Master approved video clips + voiceover into upload-ready 9:16 (or 4:5 / 1:1) Meta MP4s with `creative_finish_video` (optional music mix and captions).
5. Use `creative_gallery_list` and `creative_review_decision` (or let the owner click Approve / Reroll in **Manage -> Creative Studio**) to keep `drafts/`, `ready/`, and `launched/` clean.
