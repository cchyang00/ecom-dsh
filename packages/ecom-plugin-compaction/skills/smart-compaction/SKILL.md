---
name: smart-compaction
description: Keep long DeepSeek Harness sessions sharp and token-efficient with 2-stage proactive tool-result pruning, stale read folding, and smart auto-compaction thresholds.
---

# Smart 2-Stage Auto-Compaction

This plugin improves long-session intelligence and lowers token waste automatically in two stages:

1. **Stage 1 (Zero-LLM Proactive Cleanup):** Before each step, older tool outputs outside your recent working turns are gently trimmed (head + tail kept intact) and older duplicate file reads are folded into short references pointing to the newer read. This costs zero extra model calls.
2. **Stage 2 (Early Smart Compaction):** When context hits your chosen trigger (default **Sharp: 35% of window or 350k tokens max**), older history is compacted into a clean summary while preserving your most recent dialogue turns verbatim.

## Presets (Settings -> Compaction)

- **Sharp (35% / 350k cap):** Default. Keeps reasoning quality crisp on long tasks.
- **Balanced (55% / 500k cap):** Good mix of recall and speed.
- **Long Runway (75% / 750k cap):** Keeps more raw history visible before summarizing.
- **Stock DSH (90%):** Disables proactive pruning and early compaction.

## Tool

- `compaction_status`: View your active compaction preset, effective threshold caps, and cumulative token savings in this server session.
