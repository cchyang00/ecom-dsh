# Google Flow Browser Playbook

Quick reference for driving Google Flow and Google Vids cleanly via Persistent Browser port `9355`.

## Core Commands (`agent-browser --cdp 9355`)
```bash
agent-browser --cdp 9355 snapshot
agent-browser --cdp 9355 open https://labs.google/fx/tools/flow
agent-browser --cdp 9355 open https://docs.google.com/videos
```

## Safe Temp Upload Loop
1. `creative_stage_upload({ sourcePath: "refs/product.png" })` -> returns `tempPath` inside `%TEMP%/ecom-dsh-upload/`.
2. Attach `tempPath` to Flow's file input inside the Persistent Browser.
3. `creative_cleanup_temp({ tempPath })` immediately after upload succeeds.

## Verified Download Loop
1. Call `creative_flow_status` and save `checkpointIso`.
2. Click Download in Flow / Vids.
3. Call `creative_ingest_downloads({ sinceIso: checkpointIso, kind: "video", folder: "creatives/videos", prefix: "hook-01" })`.
   - Automatically waits up to 12s for `.crdownload` / `.part` files to finish.
   - Verifies real file magic bytes (never trusts extensions alone).
   - Moves files out of Downloads into the workspace cleanly.

## Anti-Ban Cooldown Rules
- Video draft spacing: at least `30s` between submits.
- 720p upscale spacing: at least `18s` between clicks.
- Batch cap: `6` video clips per batch, then a `20m` break with Flow tabs closed.
- Unusual activity warning: log `event: "unusual_activity"` for a `60m` hard lockout and stop retries immediately.

## Extensible API-Credit Engines
When you want API-credit generation instead of browser subscriptions, connect an API tool or plugin through Composio and route prompts there while keeping the same `creatives/` output folder.
