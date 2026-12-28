---
name: automation
description: Design, create, verify, and troubleshoot recurring scheduled tasks and one-shot timers in plain English using built-in scheduling tools and saved workflows.
---

# `/schedule` (Automations & Timers)

Use this skill when the user wants a recurring check, daily/weekly report, reminder, or timed follow-up.

## Exact Steps

1. **Confirm the 4 basics in plain English:**
   - What exact task should run
   - How often it runs (and confirm local timezone)
   - Which bot or universal workflow (`workflow_compile` / `workflow_run`) executes it
   - Where the finished summary should go
2. **Wire it with the right tool:**
   - Use the built-in `schedule` tool for one-shot timers or recurring cron schedules.
   - Use `routine_save`, `routine_toggle`, and `routine_run_now` when managing reusable recurring templates.
3. **Verify before trusting it:**
   - Run a quick dry run or first test check so broken tool names or missing logins show up right away.
   - Confirm the exact next run time in plain English.
4. **Troubleshoot cleanly:**
   - When an automation missed or failed, check whether the app/service was running, whether an OAuth session or browser login expired, and whether a safety pause blocked execution.

## Guardrails
- Always pause for explicit approval before spending money, changing ad budgets, issuing refunds, sending external messages, or publishing live.
- Never invent run history or fake success results.
- Never use em dashes or en dashes.
