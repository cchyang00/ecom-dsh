---
name: native-ads-writer
description: Write native ads, advertorials, headline matrices, hooks, and thumbnail creative briefs for Taboola, Outbrain, NewsBreak, and Meta native placements. Use when planning, drafting, or auditing native ad campaigns and advertorial funnels.
---

# Native Ads & Advertorial Playbook

## 1. Scaffold the Campaign First
Call `ecom_campaign_scaffold` with a clean `slug`, `productName`, optional `offer`, and `channel` (`taboola`, `outbrain`, `newsbreak`, `meta-native`, or `native`). This creates:
- `campaigns/<slug>/brief.md`
- `campaigns/<slug>/hooks.md`
- `campaigns/<slug>/advertorial.md`
- `campaigns/<slug>/creatives.md`
- `campaigns/<slug>/launch-checklist.md`

Work inside those files instead of overwriting prior drafts blindly.

## 2. Angle & Headline Matrix (`hooks.md`)
Build headlines around clear reader curiosity rather than hard-sell claims:
- **Editorial / Discovery:** frame as a finding, comparison, or overlooked detail.
- **Problem / Symptom:** mirror the exact phrase customers use for the frustration.
- **Failed Alternative:** explain why the standard fix disappoints before introducing the mechanism.
- **Mechanism / Contrarian:** point to one concrete differentiator.

Rules:
- Keep native headlines punchy (typically 45–80 characters, natural sentence/title case).
- Pair every headline with a matching visual idea so image + headline form one cohesive curiosity gap.
- Generate at least 3 angles × 5 headline variations before picking the launch batch.

## 3. Advertorial Structure (`advertorial.md`)
1. **Disclosure & Byline:** Keep sponsored/advertorial labeling explicit above the fold.
2. **Headline + Subheadline:** Continue the exact promise from the winning ad click (high scent match).
3. **Short Lead (2–3 paragraphs):** Open with a relatable moment or unexpected observation, not a logo dump.
4. **Root Cause / Old Way vs. New Way:** Educate the reader on why common alternatives fall short.
5. **Unique Mechanism:** Introduce how the product solves the underlying issue concretely.
6. **Proof & Specificity:** Ground claims in verifiable specs, reviews, comparisons, or data.
7. **Offer & Risk Reversal:** Clearly restate price, bundle, guarantee, and CTA.

## 4. Creative Briefs (`creatives.md`)
Native CTR drops sharply with glossy studio banners. Favor:
- Authentic, slightly imperfect editorial/phone-camera framing.
- High-contrast focal point readable at small thumbnail sizes (`16:9`, `1.91:1`, `1:1`).
- Minimal or zero text overlay (most native networks restrict dense text).

## 5. Pre-Launch Compliance Check
- Remove guaranteed medical cures, unrealistic earnings claims, or deceptive UI elements (fake buttons/notifications).
- Verify disclosures match the target network (Taboola, Outbrain, NewsBreak, Meta).
- Save any competitor screenshots or reference links in `brief.md`.
