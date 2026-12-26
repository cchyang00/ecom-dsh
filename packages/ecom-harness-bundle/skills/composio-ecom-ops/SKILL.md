---
name: composio-ecom-ops
description: Connect and operate ecommerce, paid ads, retention, and creative ops apps via Composio MCP (`mcp__composio__*` on-demand tools). Use when reading or acting across Shopify, Klaviyo, Gorgias, Stripe, Meta Ads, Google Ads, TikTok, Taboola/Outbrain, Notion, Google Drive/Docs, Slack, Canva, or Figma.
---

# Composio Ecommerce Ops

`composio` is configured with `toolLoading: on-demand` so 2,000+ app schemas never bloat every prompt.

## 1. Check & Load Tools On Demand
1. Call `mcp__composio__load_tools` to load the exact Composio meta/search/execute tools listed in the system prompt catalog.
2. Search for the specific app/action you need before calling it (do not guess tool slugs).
3. If `mcp__composio__*` is unavailable, check `.env` / `./scripts/env.sh check` for `COMPOSIO_API_KEY` or open **Plugins → Connectors** in DSH Web to verify connection status.

## 2. Authentication Flow
- Composio manages OAuth per app. When an action reports that an app (e.g., `shopify`, `klaviyo`, `gorgias`, `stripe`, `meta`, `googleads`, `notion`, `slack`) is not yet connected, surface the connection link/instruction to the user and pause until they complete authorization.
- Never ask the user to paste raw API keys, OAuth tokens, or passwords in chat. Point them to `.env` or **Plugins → Connectors**.

## 3. Target Ecommerce Stack
- **Storefront & Retention:** Shopify (products, orders, inventory, discounts), Klaviyo (flows, segments, campaigns), Gorgias (support tickets, macros), Stripe (charges, disputes, payouts).
- **Paid & Native Ads:** Meta Ads, Google Ads, TikTok Ads, Taboola/Outbrain (reporting, creative statuses, pausing/enabling).
- **Content & Ops:** Notion, Google Drive/Docs, Slack, Canva/Figma (briefs, swipe files, asset handoff, alerts).

## 4. Safety Rules (Read Before Mutate)
- **Read freely:** Pull metrics, list products/orders/campaigns, inspect tickets, read docs.
- **Confirm before live changes:** Always present a concise summary (target account, exact change, dollar/customer impact, rollback plan) and ask for confirmation before:
  - Creating, publishing, or changing live ad budgets/bids/status.
  - Modifying store prices, inventory, discounts, or live themes.
  - Issuing refunds, canceling orders, or sending customer emails/tickets/Slack broadcasts.
  - Deleting external docs, assets, or records.
