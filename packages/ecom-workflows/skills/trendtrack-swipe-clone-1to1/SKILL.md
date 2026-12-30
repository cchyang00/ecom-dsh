---
name: trendtrack-swipe-clone-1to1
description: Hunt winning US ads in TrendTrack (or Meta Ad Library / local MP4), run local FFmpeg + Faster-Whisper forensic dissection (cuts, word budgets, YAVG luma, labeled SHOT_MAP_SHEET.jpg), inspect multimodally across 6 layers, and write a verified 1:1 clone plan grounded in your learning document.
---

# TrendTrack Top Swipes -> FFmpeg Dissection -> 1:1 Clone

Use real top-performing ads as **format and pacing blueprints**, never to steal brands, footage, or unverified claims. Every source ad gets forensically dissected frame-by-frame before writing a single word of the 1:1 clone plan.

## Hard Guardrails

- **Zero-credit read-only TrendTrack browsing:** Open `https://app.trendtrack.io/` inside the single attached Main Browser (default CDP `9355`, NEVER reserved port `9344`) using a dedicated `new_page` tab and explicit `pageId`. **ZERO `evaluate_script` scraping**, and NEVER click paid `Look up` or `Add Brandtracker` quota buttons without explicit owner YES.
- **US-only winner signals:** TrendTrack Spend and Reach estimates cover EU/UK markets only. Judge US winners strictly by **Creative Reuse count**, **Ad Rank Percentile (Top 1% to 10%)**, **Days Running**, **Active Ads**, and **Shop Traffic**.
- **Anti-flood filter:** Set max ads shown per brand to `1` or `2` during discovery so one giant advertiser does not bury the feed.
- **5-Second Transferability Gate:** Watch the opening and central demo **muted**. Download ONLY if our target product can visibly and honestly repeat the central physical proof (pull/open, side-by-side comparison, pack count, before/after).
- **Never dissect from a transcript alone:** Always inspect `dissection/SHOT_MAP_SHEET.jpg`, `dissection/cuts/C*_mid.jpg`, and video frames/audio (via `dsh-video-lens` or direct read) before filling `FULL_DISSECTION.md`.
- **Never publish source footage:** Downloaded `original.mp4` files are strictly for private study and measurement.
- **Zero dashes or secrets:** Zero em dashes, en dashes, placeholders, or leaked tokens in saved Markdown or JSON.

## Two High-Signal TrendTrack Hunt Lanes

1. **Lane A (Evergreen Scaling Winners):** US, English, Shopify ON, Active, Video, Days `>= 60`, Reuse `>= 5`, Ad Rank Top `1-5%`, Runtime `45-240s`, Traffic `>= 50K`, Products `<= 25`, Max `1-2` ads/brand.
2. **Lane B (Fresh Breakout Swipes):** Same US/Shopify/Traffic/SKU/Max-per-brand filters, Days `3-21`, sorted by Creative Launch Date, Top `10%` Ad Rank OR Reuse `>= 3`.
3. **Meta Ad Library Fallback / Local MP4:** When TrendTrack is unavailable or the owner shares a direct file/URL, use `https://www.facebook.com/ads/library` (US, Active, 30+ days) or download `<= 720p` MP4 with `yt-dlp`:
   ```powershell
   yt-dlp --no-playlist -f "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/b" --merge-output-format mp4 -o "outputs/swipes/<date>-<slug>/original.mp4" "<url>"
   ```

Save `outputs/swipes/<date>-<slug>/source.json`:
```json
{
  "source": "trendtrack",
  "brand": "Example Scaling Brand",
  "lane": "evergreen",
  "rank": "Top 2%",
  "reuse": 14,
  "ageDays": 92,
  "capturedAt": "2026-12-30",
  "sourceUrl": "https://app.trendtrack.io/...",
  "transferabilityPass": true,
  "transferabilityNote": "Our product visibly repeats the side-by-side comparison demo honestly."
}
```

## Step 2: Run FFmpeg + Faster-Whisper Forensic Dissector

```powershell
# Standard hard-cut live-action / UGC ads:
python workflows/trendtrack-swipe-clone-1to1/dissect-swipe.py dissect outputs/swipes/<date>-<slug>/original.mp4 --source-json outputs/swipes/<date>-<slug>/source.json --out-dir outputs/swipes/<date>-<slug>/dissection

# Smooth 3D / continuous-glide animations (subdivide long holds every 4.0s):
python workflows/trendtrack-swipe-clone-1to1/dissect-swipe.py dissect outputs/swipes/<date>-<slug>/original.mp4 --source-json outputs/swipes/<date>-<slug>/source.json --interval 4.0 --out-dir outputs/swipes/<date>-<slug>/dissection

# Scaffold the cut-by-cut 1:1 clone plan with exact word budgets:
python workflows/trendtrack-swipe-clone-1to1/dissect-swipe.py init-swap outputs/swipes/<date>-<slug>/dissection/blueprint.json --out outputs/swipes/<date>-<slug>/CLONE_1TO1_PLAN.md --learning-doc outputs/learning-docs/<date>-<slug>/LEARNING_DOC.md --slug <slug>
```

Use `--skip-whisper` if testing silent videos or when `faster-whisper` is unavailable. Run `python workflows/trendtrack-swipe-clone-1to1/dissect-swipe.py catalog --dir outputs/swipes --lane evergreen` to rank multiple saved swipes cleanly.

## Step 3: Write 6-Layer `FULL_DISSECTION.md`

After inspecting `SHOT_MAP_SHEET.jpg`, cut frames, and video/audio, write `outputs/swipes/<date>-<slug>/FULL_DISSECTION.md` (250+ words, ZERO `[watch original + fill]` markers) containing all 6 headings:
- `## Layer 1: Script, Dialogue & Retention Loop`
- `## Layer 2: Shot-by-Shot Camera, Framing & Layout`
- `## Layer 3: Lighting, Color Palette & Contrast` (cite `YAVG` luma + RGB hex from `blueprint.json`)
- `## Layer 4: Visual Metaphors, Scale Analogies & Proof`
- `## Layer 5: Audio, Voice, Silence & SFX`
- `## Layer 6: Captions & On-Screen Hierarchy`

## Step 4: Fill `CLONE_1TO1_PLAN.md` (True 1:1 Cut Parity)

Complete every Goal Lock item grounded in `LEARNING_DOC.md` (zero invented claims, natural friend-to-friend spoken tone, real everyday human framing if UGC), then fill **every single cut row `C01..CN`** from `blueprint.json` with its exact adapted spoken line (matching word budget) and visual/shot direction. Never leave a cut blank or remove rows.

## Step 5: Validate Until Exit Code 0

```powershell
node workflows/trendtrack-swipe-clone-1to1/validate-swipe-clone.mjs outputs/swipes/<date>-<slug>
```
Pass `ok: true` before handing off to `google-flow-media` or `pure-code-video-opuscar`. Save reusable store-agnostic format shell patterns into `dsh-mnemon`.
