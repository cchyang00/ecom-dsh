---
name: skydive-computer-use
description: Fast Skydive-style desktop Computer Use playbook on top of DSH native CUA (cua_run_code, app-cast live previews, background window control, vision loop, and real-time human steering).
---

# Skydive Computer Use

This playbook layers a fast, human-friendly Skydive-style visual loop on top of DSH's built-in native Computer Use runtime (`cua_run_code`, `dsh-cua-windows` / `dsh-cua-macos`, and floating 15fps `app-cast` live previews).

## 1. Tool Hierarchy

Always pick the lightest route that gets the job done:
1. **Composio or direct API/CLI** first for apps with APIs.
2. **Persistent Agent Browser (CDP 9355)** second for signed-in web workflows.
3. **Native Computer Use (`cua_run_code`)** for desktop applications, creative suites, or visual tasks that have no API or browser route.

## 2. Check Readiness and Read Built-In Guide

- If `cua_run_code` is missing or fails, call `computer_use_status`. If `cuaEnabled` is false, guide the user: **Open Settings -> Computer Use, toggle Computer Use ON, and enable Show live previews.**
- Before calling any `cua` method for the first time in a session, read DSH's built-in `computer-use` skill in full so consent and safety rules are active.

## 3. Background-First Control (Level 4)

Keep the user's mouse and keyboard free whenever possible while they watch the floating `app-cast` live preview:
- Prefer `getAccessibilityTree()`, `invoke(elementId)`, `setValue(elementId, value)`, and window-directed input (`click`, `typeText`, `pressKey`).
- Do not call `app.activate()` (Level 2 focus steal) unless background actions genuinely fail for that control. Say in one short line before taking focus.
- Treat `window.show()` (Level 3 restore) as a fallback when a minimized window must be visible.

## 4. Fast Skydive Visual Loop

Instead of clicking one pixel per turn, run tight, safe multi-step sequences inside a single persistent `cua_run_code` call:
1. Capture the target app and window object once and reuse it.
2. Batch predictable read + act + verify steps in memory inside the same REPL call.
3. Pair `getAccessibilityTree()` with targeted `getScreenshot()` + `inspect()` whenever visual layout, charts, or canvas state matters.
4. Keep visual observations concise and targeted to the active window so vision models (such as Kimi K3.2 Flash, Qwen4, or GLM-5.4) respond quickly.

## 5. Real-Time Human Steering

- When a `<system-reminder>` reports that the user interacted with a window, treat it as live steering.
- Stop relying on cached state for that window, re-read its accessibility tree or screenshot, briefly note what changed, and continue cleanly from the new state.

## 6. Hard Human Confirmation Gate

Always pause and ask for explicit confirmation before:
- Spending money, checking out, subscribing, or changing billing/budgets.
- Sending outbound emails, DMs, posts, or customer replies.
- Deleting, emptying, or overwriting existing user files.
- Changing OS, account, security, or privacy settings.
- Interacting with logins, passwords, 2FA prompts, passkeys, or CAPTCHAs (never solve or bypass them).
