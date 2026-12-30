---
name: run-workflows
description: Discover and execute saved visual workflows end-to-end without interruption using the eager ecom-workflows MCP server (workflows_list, workflows_get, workflow_run_start, workflow_step_complete, workflow_run_resume_session, workflow_validate_step).
---

# Running Workflows Uninterrupted (MCP + Subagents)

Every saved workflow is visible to all agents and subagents from ANY workspace through the eager **`ecom-workflows` MCP server** (`mcp__ecom-workflows__*`).

## When Delegating From a Main Agent
- Call `workflow_run({ workflowId, task, vars, approvalMode })` to spawn a background subagent with a live tracked `runId`.
- The subagent receives the full autonomous mission prompt and completes every stage without disturbing you until `completed`, `failed`, or `waiting_approval`.

## When You Are Running a Workflow Directly (or Inside a Subagent)
1. **Discover (if needed):** Call `workflows_list` or `workflows_get({ workflowId })` (or read resource `workflow://<id>/blueprint`).
2. **Start a tracked run:** Call `workflow_run_start({ workflowId, task, vars, cwd, approvalMode })` (skip if you were already handed a `runId`).
3. **Run every stage uninterrupted:** Execute all returned `activeSteps` strictly according to their plugins, skills, tools, output lanes, and hard rules. Do NOT stop between stages to ask check-in questions.
4. **Report step completion:** After each step, call `workflow_step_complete({ workflowId, runId, nodeId, summary, outputFiles })`.
   - `status: "running"`: immediately execute the newly returned `activeSteps`.
   - `status: "retry_required"`: a real Node validator script failed. Fix the exact reported errors immediately and call `workflow_step_complete` again.
   - `status: "waiting_approval"`: pause cleanly and return `pendingApproval` so the owner can approve, pick report-only, or reject.
   - `status: "completed"` or `"failed"`: deliver your final summary with verified file paths and validator receipts.
5. **Never spawn nested subagents inside a depth-limited subagent:** Drive the workflow directly using `workflow_step_complete`.
