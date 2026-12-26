---
name: composio-workbench
description: Run Python scripts and shell commands in Composio's remote sandbox via COMPOSIO_REMOTE_WORKBENCH and COMPOSIO_REMOTE_BASH_TOOL for large outputs, pagination, bulk loops, and file uploads.
---

# Composio Remote Workbench

Use the remote workbench when data is too big for inline chat or requires multi-page loops, extraction, or bulk transforms. Do not use it for tiny single-call lookups.

## Sandbox Basics

- Working directory: `/home/user`.
- Persistent files: `/mnt/files/` (large tool outputs land in `/mnt/files/.composio/output/`).
- Execution limit: 180 seconds per Python cell or bash command. Batch large jobs with checkpoints.
- No top-level `return` in Python cells: finish with `print(output)` or an expression.
- Never call `COMPOSIO_*` meta-tools inside `run_composio_tool` (app tool slugs only).
- Never hardcode fake data or expose raw `/mnt/files/...` paths to the user.

## Preloaded Helpers

Each helper returns `(result, error)`. Always check `if error:` first.

- `run_composio_tool(tool_slug, arguments, *, account=None)`: calls an app tool (fetch `output_schema` first or test one sample call so you do not guess response keys).
- `invoke_llm(query, reasoning_effort=None)`: semantic extraction or classification up to 200k chars.
- `upload_local_file(*file_paths)`: uploads deliverables (CSV, JSON, ZIP, PDF) and returns a shareable URL.
- `proxy_execute(method, endpoint, toolkit, query_params=None, body=None, headers=None)`: raw API call for one toolkit per cell.
- `web_search(query)`: quick remote web search.
- `smart_file_extract(sandbox_file_path, show_preview=True)`: extracts text from PDFs or images in the sandbox.

## Quick Inspection with `COMPOSIO_REMOTE_BASH_TOOL`

```bash
ls -lh /mnt/files/.composio/output/
jq 'keys' /mnt/files/.composio/output/result.json | head -n 40
```

## Pagination Pattern

```python
items = []
cursor = None
while True:
    args = {"limit": 100}
    if cursor:
        args["cursor"] = cursor
    res, err = run_composio_tool("SOME_LIST_TOOL", args)
    if err:
        raise RuntimeError(err)
    data = res.get("data", {})
    items.extend(data.get("items", []))
    cursor = data.get("next_cursor")
    if not cursor:
        break
print({"total": len(items)})
```
