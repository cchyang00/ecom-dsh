# Recursive Self-Improvement Checklist

Keep every bot sharper each week without piling up bloated instructions.

## The 6-Step Loop
1. **Evidence first:** Cite a real correction, failure, or proven win from work just done. Never invent hypothetical rules.
2. **Snapshot current state:** Read the bot manifest (`bot_inspect`) or target skill file before editing so you never overwrite unrelated rules.
3. **Surgical replace, never append bloat:** Update or tighten the outdated line directly. Delete obsolete notes instead of stacking contradicting rules.
4. **Tighten the check:** Whenever a mistake could repeat, add a short concrete verification step or `rules.json` banned pattern so it is caught automatically next time.
5. **Re-validate:** Run `bot_validate(botId)` (and `workflow_compile` if a workflow blueprint changed). Fix any reported issue before calling it done.
6. **Short log:** Summarize the exact lesson and upgrade in 1 to 2 plain-English lines.

## Anti-Bloat Rules
- Keep instructions concrete, short, and scannable.
- Never store secrets, tokens, API keys, or temporary debugging notes inside skills or memory.
- Leave working skills alone when nothing failed or improved.
