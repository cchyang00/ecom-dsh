window.__ModuleLoader__.load({
  id: 'ecom-dsh-workflows',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'ecom-workflows'
    const STYLE_ID = 'ecom-dsh-workflows-styles'
    const NODE_W = 284
    const NODE_H = 156

    const NODE_TYPES = [
      { type: 'trigger', label: 'Trigger', category: 'Triggers', color: '#4d6bfe', short: 'T', hint: 'Starting goal, inputs, or schedule' },
      { type: 'skill', label: 'Skill', category: 'Skills & AI', color: '#7c3aed', short: 'S', hint: 'Composio saved skill or local SKILL.md' },
      { type: 'antigravity', label: 'Antigravity', category: 'Skills & AI', color: '#1f2937', short: 'G', hint: 'Delegate step to Google Antigravity (Neon / Carbon / Orchestrator)' },
      { type: 'codex', label: 'Codex', category: 'Skills & AI', color: '#0f172a', short: 'X', hint: 'Delegate step or review to official OpenAI Codex CLI' },
      { type: 'composio', label: 'Composio App', category: 'Apps & Browser', color: '#d97706', short: 'C', hint: 'Shopify, Meta Ads, Gmail, Drive, 500+ apps' },
      { type: 'browser', label: 'Browser', category: 'Apps & Browser', color: '#0284c7', short: 'W', hint: 'Attached Main Browser (default CDP 9355)' },
      { type: 'computer-use', label: 'Computer Use', category: 'Apps & Browser', color: '#0d9488', short: 'U', hint: 'Desktop window control' },
      { type: 'subagent', label: 'Parallel Subagent', category: 'Flow & Safety', color: '#0ea5e9', short: 'P', hint: 'Parallel helper on a disjoint lane' },
      { type: 'validate', label: 'Validator Gate', category: 'Flow & Safety', color: '#059669', short: 'V', hint: 'Hard mechanical verification check' },
      { type: 'approval', label: 'Human Approval', category: 'Flow & Safety', color: '#e11d48', short: 'A', hint: 'Pause for explicit owner confirmation' },
      { type: 'output', label: 'Output', category: 'Output', color: '#334155', short: 'O', hint: 'Final deliverable summary' },
    ]
    const TYPE_BY_ID = Object.fromEntries(NODE_TYPES.map((t) => [t.type, t]))
    const PALETTE_CATEGORIES = ['Triggers', 'Skills & AI', 'Apps & Browser', 'Flow & Safety', 'Output']

    function getNodeMeta(type) {
      return TYPE_BY_ID[type] || TYPE_BY_ID.skill
    }

    function splitList(raw, splitCommas) {
      const items = Array.isArray(raw)
        ? raw
        : typeof raw === 'string'
          ? raw.split(splitCommas ? /[\r\n,]+/ : /[\r\n]+/)
          : []
      const seen = new Set()
      const out = []
      for (const entry of items) {
        const cleaned = String(entry == null ? '' : entry).trim()
        if (!cleaned || seen.has(cleaned)) continue
        seen.add(cleaned)
        out.push(cleaned)
      }
      return out
    }

    function getNodeCaps(node) {
      const cfg = (node && node.config) || {}
      const plugins = splitList(cfg.plugins, true)
      const skills = splitList(
        [].concat(splitList(cfg.skills, true), cfg.skillRef ? [cfg.skillRef] : []),
        true,
      )
      const tools = splitList(
        Array.isArray(cfg.tools) && cfg.tools.length > 0
          ? cfg.tools
          : typeof cfg.tools === 'string' && cfg.tools.trim()
            ? cfg.tools
            : cfg.toolHint || '',
        true,
      )
      const memory = splitList(cfg.memory, true)
      const hardRules = splitList(cfg.hardRules, false)
      let modelLabel = ''
      if (node && (node.type === 'antigravity' || cfg.agyModel)) {
        modelLabel = (cfg.agyModel || 'gemini-4-neon-high') + ' (' + (cfg.agyMode || 'auto') + ')'
      } else if (node && (node.type === 'codex' || cfg.codexTaskType)) {
        modelLabel =
          (cfg.codexTaskType === 'review' ? 'Codex Review' : 'Codex') +
          (cfg.codexModel ? ': ' + cfg.codexModel : '') +
          ' (' +
          (cfg.codexSandbox || 'danger-full-access') +
          ')'
      }
      return {
        plugins,
        skills,
        tools,
        memory,
        hardRules,
        modelLabel,
        validatorScript: cfg.validatorScript ? String(cfg.validatorScript).trim() : '',
        outputLane: cfg.outputLane ? String(cfg.outputLane).trim() : '',
        workflowId: cfg.workflowId ? String(cfg.workflowId).trim() : '',
        subagentRole: cfg.subagentRole ? String(cfg.subagentRole).trim() : '',
        requireApproval: Boolean((node && node.type === 'approval') || cfg.requireApproval),
        isValidator: Boolean((node && node.type === 'validate') || cfg.validatorScript),
      }
    }

    function computeStagesAndInventory(wf) {
      const compiled = (wf && wf.compiled) || {}
      const nodes = (wf && Array.isArray(wf.nodes) && wf.nodes) || []
      const stageByNode = new Map()
      const stages = Array.isArray(compiled.stages) ? compiled.stages : []
      stages.forEach((st, idx) => {
        const isPar = (st.nodeIds || []).length > 1
        for (const id of st.nodeIds || []) {
          stageByNode.set(id, { stage: st.stage || idx + 1, parallel: isPar, count: (st.nodeIds || []).length })
        }
      })
      const pushUniq = (arr, item) => {
        if (item && !arr.includes(item)) arr.push(item)
      }
      const plugins = splitList(wf && wf.plugins, true)
      const skills = splitList(wf && wf.skills, true)
      const tools = []
      const memory = splitList(wf && wf.memory, true)
      const models = []
      const validators = []
      const subWorkflows = []
      const hardRules = splitList(wf && wf.hardRules, false).map((text) => ({ scope: 'workflow', text }))
      const parallelStages = []
      for (const st of stages) {
        if ((st.nodeIds || []).length > 1) {
          parallelStages.push(st)
        }
      }
      for (const n of nodes) {
        const cap = getNodeCaps(n)
        for (const p of cap.plugins) pushUniq(plugins, p)
        for (const s of cap.skills) pushUniq(skills, s)
        for (const t of cap.tools) pushUniq(tools, t)
        for (const m of cap.memory) pushUniq(memory, m)
        if (cap.modelLabel) pushUniq(models, cap.modelLabel)
        if (cap.validatorScript) pushUniq(validators, cap.validatorScript)
        if (cap.workflowId) pushUniq(subWorkflows, cap.workflowId)
        for (const r of cap.hardRules) hardRules.push({ scope: n.title || n.id, text: r })
      }
      return {
        stageByNode,
        stages,
        inventory: { plugins, skills, tools, memory, models, validators, subWorkflows, hardRules, parallelStages },
      }
    }

    function fmtChipSummary(label, items) {
      if (!items.length) return ''
      return label + ': ' + items[0] + (items.length > 1 ? ' +' + (items.length - 1) : '')
    }

    const CSS = `
.ew-shell {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  overflow: hidden;
  position: relative;
}
.ew-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  background: var(--dsw-alias-bg-base, #ffffff);
  z-index: 20;
  flex-shrink: 0;
}
.ew-stackbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  z-index: 19;
  flex-shrink: 0;
}
.ew-stack-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ew-sp {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1e293b);
  white-space: nowrap;
}
.ew-sp-muted {
  color: var(--dsw-alias-label-secondary, #64748b);
}
.ew-sp-accent {
  border-color: rgba(77, 107, 254, 0.35);
  background: rgba(77, 107, 254, 0.1);
  color: #4d6bfe;
}
.ew-sp-rule {
  border-color: rgba(217, 119, 6, 0.35);
  background: rgba(217, 119, 6, 0.1);
  color: #b45309;
}
.ew-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.ew-seg {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));
  background: var(--dsw-alias-bg-layer-1, #f3f4f6);
}
.ew-seg-btn {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #64748b);
  font-size: 11.5px;
  font-weight: 650;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
}
.ew-seg-btn-on {
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #0f172a);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.ew-select, .ew-input, .ew-textarea {
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.16));
  border-radius: 9px;
  padding: 6px 10px;
  font-size: 12px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  width: 100%;
}
.ew-select-inline {
  width: auto;
  min-width: 220px;
  font-weight: 600;
}
.ew-select:focus, .ew-input:focus, .ew-textarea:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: var(--dsw-alias-bg-base, #ffffff);
}
.ew-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 11.8px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.ew-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.06));
}
.ew-btn:disabled {
  opacity: 0.52;
  cursor: default;
}
.ew-btn-primary {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
}
.ew-btn-primary:hover:not(:disabled) {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  opacity: 0.92;
}
.ew-btn-danger {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.3);
  background: transparent;
}
.ew-btn-sm {
  padding: 3px 8px;
  font-size: 11px;
}
.ew-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 650;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
}
.ew-pill-ok {
  color: var(--dsw-alias-label-primary, #111827);
  border-color: var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
}
.ew-pill-err {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.32);
  background: rgba(220, 38, 38, 0.08);
}
.ew-toast {
  position: absolute;
  top: 98px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--dsw-alias-label-primary, #111827);
  color: var(--dsw-alias-bg-base, #ffffff);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
  pointer-events: none;
}
.ew-body {
  flex: 1;
  display: flex;
  min-height: 0;
  position: relative;
  overflow: hidden;
}
.ew-canvas-wrap {
  flex: 1;
  position: relative;
  overflow: hidden;
  background-color: var(--dsw-alias-bg-layer-1, #f4f6f9);
  background-image: radial-gradient(circle, rgba(128, 140, 160, 0.26) 1.1px, transparent 1.1px);
  background-size: 22px 22px;
  cursor: grab;
  user-select: none;
}
.ew-canvas-wrap-grab {
  cursor: grabbing;
}
.ew-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 3800px;
  height: 2200px;
  transform-origin: 0 0;
}
.ew-svg {
  position: absolute;
  inset: 0;
  width: 3800px;
  height: 2200px;
  overflow: visible;
  pointer-events: none;
}
.ew-edge-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 16;
  cursor: pointer;
  pointer-events: stroke;
}
.ew-edge-line {
  fill: none;
  stroke-width: 2.3;
  transition: stroke 0.14s ease, stroke-width 0.14s ease;
}
.ew-edge-label {
  font-size: 11px;
  font-weight: 700;
  fill: var(--dsw-alias-label-secondary, #475569);
}
.ew-node {
  position: absolute;
  width: ${NODE_W}px;
  height: ${NODE_H}px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1.5px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.14));
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
  padding: 10px 12px 8px;
  cursor: move;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.ew-node:hover {
  border-color: rgba(77, 107, 254, 0.55);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.12);
}
.ew-node-sel {
  border-color: #4d6bfe !important;
  box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.2), 0 12px 28px rgba(0, 0, 0, 0.15) !important;
}
.ew-node-top {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.ew-node-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 750;
  font-size: 13.5px;
  flex-shrink: 0;
}
.ew-node-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ew-node-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.ew-node-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--dsw-alias-label-primary, #0f172a);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ew-stage-tag {
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, #f1f5f9);
  color: var(--dsw-alias-label-secondary, #475569);
  white-space: nowrap;
  flex-shrink: 0;
}
.ew-stage-tag-par {
  background: rgba(14, 165, 233, 0.16);
  color: #0284c7;
}
.ew-node-sub {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary, #64748b);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ew-node-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  overflow: hidden;
  max-height: 44px;
}
.ew-nc {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 9.8px;
  font-weight: 650;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 1px solid transparent;
}
.ew-nc-plugin { background: rgba(217, 119, 6, 0.12); color: #d97706; border-color: rgba(217, 119, 6, 0.22); }
.ew-nc-skill { background: rgba(124, 58, 237, 0.12); color: #7c3aed; border-color: rgba(124, 58, 237, 0.22); }
.ew-nc-tool { background: rgba(2, 132, 199, 0.12); color: #0284c7; border-color: rgba(2, 132, 199, 0.22); }
.ew-nc-model { background: var(--dsw-alias-bg-layer-2, #f1f5f9); color: var(--dsw-alias-label-primary, #1e293b); border-color: var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12)); }
.ew-nc-lane { background: rgba(14, 165, 233, 0.14); color: #0369a1; border-color: rgba(14, 165, 233, 0.25); }
.ew-node-dock {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  padding-top: 6px;
  border-top: 1px dashed var(--dsw-alias-border-l2, rgba(100, 116, 139, 0.28));
  font-size: 9.8px;
  font-weight: 650;
  color: var(--dsw-alias-label-secondary, #64748b);
  min-height: 18px;
}
.ew-dock-badges {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: nowrap;
  overflow: hidden;
}
.ew-db {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 700;
  white-space: nowrap;
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12));
  color: var(--dsw-alias-label-secondary, #475569);
}
.ew-db-rule { color: #d97706; border-color: rgba(217, 119, 6, 0.28); background: rgba(217, 119, 6, 0.08); }
.ew-db-val { color: #059669; border-color: rgba(5, 150, 105, 0.28); background: rgba(5, 150, 105, 0.08); }
.ew-db-app { color: #e11d48; border-color: rgba(225, 29, 72, 0.28); background: rgba(225, 29, 72, 0.08); }
.ew-db-mem { color: #6366f1; border-color: rgba(99, 102, 241, 0.28); background: rgba(99, 102, 241, 0.08); }
.ew-port {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 13px;
  height: 13px;
  border-radius: 999px;
  border: 2px solid #94a3b8;
  background: var(--dsw-alias-bg-base, #ffffff);
  box-sizing: border-box;
  cursor: crosshair;
  z-index: 4;
}
.ew-port:hover {
  transform: translateY(-50%) scale(1.25);
  border-color: #4d6bfe;
  background: #4d6bfe;
}
.ew-port-in { left: -7px; }
.ew-port-out { right: -7px; }
.ew-node-add {
  position: absolute;
  top: 50%;
  right: -28px;
  transform: translateY(-50%);
  width: 19px;
  height: 19px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.2));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-secondary, #475569);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  z-index: 5;
  padding: 0;
}
.ew-node:hover .ew-node-add,
.ew-node-sel .ew-node-add {
  opacity: 1;
}
.ew-node-add:hover {
  background: #4d6bfe;
  border-color: #4d6bfe;
  color: #ffffff;
}
.ew-zoom-bar {
  position: absolute;
  left: 14px;
  bottom: 14px;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 4px;
  border-radius: 11px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.14));
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
}
.ew-zoom-val {
  min-width: 44px;
  text-align: center;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--dsw-alias-label-secondary, #475569);
}
.ew-palette {
  position: absolute;
  top: 102px;
  left: 14px;
  z-index: 35;
  width: 280px;
  max-height: calc(100% - 122px);
  overflow-y: auto;
  padding: 12px;
  border-radius: 15px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.14));
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ew-pal-cat {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--dsw-alias-label-secondary, #94a3b8);
  margin-bottom: 4px;
}
.ew-pal-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 8px;
  border-radius: 10px;
  border: none;
  background: transparent;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  color: var(--dsw-alias-label-primary, #0f172a);
}
.ew-pal-item:hover {
  background: var(--dsw-alias-bg-layer-2, #f1f5f9);
}
.ew-pal-dot {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ew-inspector {
  width: 348px;
  flex-shrink: 0;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  background: var(--dsw-alias-bg-base, #ffffff);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 18;
}
.ew-ins-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
}
.ew-ins-body {
  padding: 14px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.ew-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ew-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--dsw-alias-label-secondary, #64748b);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ew-link-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08));
  font-size: 11.5px;
}
.ew-doc-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 20px 26px 40px;
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
}
.ew-doc-inner {
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.ew-doc-card {
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1));
  background: var(--dsw-alias-bg-base, #ffffff);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ew-doc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.ew-doc-stage-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 12px;
}
.ew-doc-step {
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1));
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ew-doc-kv {
  font-size: 12px;
  line-height: 1.45;
  color: var(--dsw-alias-label-primary, #1e293b);
}
.ew-doc-kv strong {
  color: var(--dsw-alias-label-secondary, #475569);
  font-weight: 700;
}
.ew-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2, #e2e8f0);
  color: var(--dsw-alias-label-primary, #0f172a);
}
.ew-backdrop {
  position: fixed;
  inset: 0;
  z-index: 12500;
  background: rgba(15, 23, 42, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.ew-modal {
  width: min(640px, 100%);
  max-height: 84vh;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #0f172a);
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.14));
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ew-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08));
}
.ew-modal-body {
  padding: 16px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ew-pre {
  margin: 0;
  padding: 12px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  color: var(--dsw-alias-label-primary, #0f172a);
  border: 1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1));
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  white-space: pre-wrap;
  word-break: break-word;
}
.ew-runbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  border-bottom: 1px solid rgba(225, 29, 72, 0.25);
  background: rgba(225, 29, 72, 0.08);
  z-index: 19;
  flex-shrink: 0;
}
.ew-node-st-running { border-color: #2563eb !important; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18) !important; }
.ew-node-st-passed { border-color: #059669 !important; }
.ew-node-st-retrying { border-color: #d97706 !important; box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.18) !important; }
.ew-node-st-waiting_approval { border-color: #e11d48 !important; box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.2) !important; }
.ew-node-st-failed, .ew-node-st-rejected { border-color: #dc2626 !important; }
.ew-node-st-skipped, .ew-node-st-blocked { opacity: 0.62; }
.ew-st-pill {
  font-size: 9px;
  font-weight: 800;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: 999px;
  letter-spacing: 0.03em;
  white-space: nowrap;
}
.ew-st-running { background: rgba(37, 99, 235, 0.14); color: #2563eb; }
.ew-st-passed { background: rgba(5, 150, 105, 0.14); color: #059669; }
.ew-st-retrying { background: rgba(217, 119, 6, 0.16); color: #b45309; }
.ew-st-waiting_approval { background: rgba(225, 29, 72, 0.16); color: #e11d48; }
.ew-st-failed, .ew-st-rejected { background: rgba(220, 38, 38, 0.14); color: #dc2626; }
.ew-st-skipped, .ew-st-blocked, .ew-st-pending { background: var(--dsw-alias-bg-layer-2, #f1f5f9); color: var(--dsw-alias-label-secondary, #64748b); }
.ew-run-panel {
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.14));
  background: var(--dsw-alias-bg-layer-1, #f8fafc);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 4px;
}
`

    function ensureStyles() {
      if (typeof document === 'undefined') return () => {}
      let el = document.getElementById(STYLE_ID)
      if (!el) {
        el = document.createElement('style')
        el.id = STYLE_ID
        el.textContent = CSS
        document.head.appendChild(el)
      }
      return () => {
        const existing = document.getElementById(STYLE_ID)
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing)
      }
    }

    function WorkflowIcon(props) {
      const sz = (props && props.size) || 15
      return h(
        'svg',
        {
          width: sz,
          height: sz,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 3, y: 4, width: 6, height: 6, rx: 1.5 }),
        h('rect', { x: 15, y: 4, width: 6, height: 6, rx: 1.5 }),
        h('rect', { x: 15, y: 14, width: 6, height: 6, rx: 1.5 }),
        h('path', { d: 'M9 7h6' }),
        h('path', { d: 'M12 7v10h3' }),
      )
    }

    function bezierPath(x1, y1, x2, y2) {
      const dx = Math.max(58, Math.abs(x2 - x1) * 0.46)
      return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
    }

    function snap(val) {
      return Math.round(val / 10) * 10
    }

    function slugifyLocal(text) {
      return (
        String(text || 'step')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 32) || 'step'
      )
    }

    function renderTagChips(items, emptyText) {
      if (!items || !items.length) {
        return h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, emptyText || 'None attached')
      }
      return h(
        'div',
        { className: 'ew-stack-pills' },
        items.map((item) => h('span', { key: item, className: 'ew-sp' }, item)),
      )
    }

    function createWorkflowsPage(ctx) {
      return function WorkflowsPage() {
        const [workflows, setWorkflows] = React.useState([])
        const [availableSkills, setAvailableSkills] = React.useState([])
        const [showComposioSkills, setShowComposioSkills] = React.useState(false)
        const [composioQuery, setComposioQuery] = React.useState('')
        const [composioResults, setComposioResults] = React.useState([])
        const [composioMsg, setComposioMsg] = React.useState('')
        const [composioBusy, setComposioBusy] = React.useState(false)
        const [current, setCurrent] = React.useState(null)
        const [runs, setRuns] = React.useState([])
        const [activeRunId, setActiveRunId] = React.useState('')
        const [activeRun, setActiveRun] = React.useState(null)
        const [viewMode, setViewMode] = React.useState('canvas')
        const [showWfInspector, setShowWfInspector] = React.useState(false)
        const [showRawMd, setShowRawMd] = React.useState(false)
        const [selectedNodeId, setSelectedNodeId] = React.useState('')
        const [selectedEdgeId, setSelectedEdgeId] = React.useState('')
        const [showPalette, setShowPalette] = React.useState(false)
        const [appendFromId, setAppendFromId] = React.useState('')
        const [showInstall, setShowInstall] = React.useState(false)
        const [installTab, setInstallTab] = React.useState('paste')
        const [installUrl, setInstallUrl] = React.useState('')
        const [installJson, setInstallJson] = React.useState('')
        const [showNewModal, setShowNewModal] = React.useState(false)
        const [newName, setNewName] = React.useState('')
        const [showMcpModal, setShowMcpModal] = React.useState(false)
        const [mcpInfo, setMcpInfo] = React.useState(null)
        const [evolveData, setEvolveData] = React.useState(null)
        const [evolveBusy, setEvolveBusy] = React.useState(false)
        const [viewedAsset, setViewedAsset] = React.useState(null)
        const [logKind, setLogKind] = React.useState('owner')
        const [logVerdict, setLogVerdict] = React.useState('fail')
        const [logIssue, setLogIssue] = React.useState('')
        const [logNote, setLogNote] = React.useState('')
        const [showLogForm, setShowLogForm] = React.useState(false)
        const [toast, setToast] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [pan, setPan] = React.useState({ x: 36, y: 50 })
        const [zoom, setZoom] = React.useState(0.72)
        const [dragState, setDragState] = React.useState(null)
        const [connectState, setConnectState] = React.useState(null)
        const canvasRef = React.useRef(null)
        const toastTimerRef = React.useRef(null)

        const notify = React.useCallback((text) => {
          setToast(text)
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
          toastTimerRef.current = setTimeout(() => setToast(''), 2600)
        }, [])

        const fitWorkflowToCanvas = React.useCallback((wf) => {
          const nodes = wf && Array.isArray(wf.nodes) ? wf.nodes : []
          if (nodes.length === 0) {
            setPan({ x: 36, y: 50 })
            setZoom(0.78)
            return
          }
          let minX = Infinity
          let minY = Infinity
          let maxX = -Infinity
          let maxY = -Infinity
          for (const n of nodes) {
            if (!n) continue
            const x = Number.isFinite(Number(n.x)) ? Number(n.x) : 0
            const y = Number.isFinite(Number(n.y)) ? Number(n.y) : 0
            if (x < minX) minX = x
            if (y < minY) minY = y
            if (x + NODE_W > maxX) maxX = x + NODE_W
            if (y + NODE_H > maxY) maxY = y + NODE_H
          }
          const rect =
            canvasRef.current && typeof canvasRef.current.getBoundingClientRect === 'function'
              ? canvasRef.current.getBoundingClientRect()
              : null
          const availW = rect && rect.width > 200 ? rect.width : 1080
          const availH = rect && rect.height > 200 ? rect.height : 680
          const spanX = Math.max(NODE_W, maxX - minX)
          const spanY = Math.max(NODE_H, maxY - minY)
          const padX = 72
          const padY = 88
          const nextZoom = Math.max(
            0.36,
            Math.min(1, Math.min((availW - padX) / spanX, (availH - padY) / spanY)),
          )
          const roundedZoom = Math.round(nextZoom * 100) / 100
          const centerOffsetX = Math.round((availW - spanX * roundedZoom) / 2 - minX * roundedZoom)
          const centerOffsetY = Math.round((availH - spanY * roundedZoom) / 2 - minY * roundedZoom)
          setZoom(roundedZoom)
          setPan({ x: centerOffsetX, y: centerOffsetY })
        }, [])

        const loadRuns = React.useCallback(async (wfId, keepRunId) => {
          if (!wfId) {
            setRuns([])
            setActiveRunId('')
            setActiveRun(null)
            return
          }
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'runs.list', { workflowId: wfId })
            if (!res || !res.ok) return
            const list = Array.isArray(res.value.runs) ? res.value.runs : []
            setRuns(list)
            const targetRunId = keepRunId && list.some((r) => r.runId === keepRunId) ? keepRunId : ''
            if (targetRunId) {
              const g = await ctx.connection.rpc.call('/ecom-workflows', 'runs.get', { workflowId: wfId, runId: targetRunId })
              if (g && g.ok && g.value) {
                setActiveRunId(targetRunId)
                setActiveRun(g.value)
              }
            } else {
              setActiveRunId('')
              setActiveRun(null)
            }
          } catch {
            // ignore transient runs read error
          }
        }, [])

        const loadRunById = React.useCallback(async (wfId, runId) => {
          if (!wfId || !runId) {
            setActiveRunId('')
            setActiveRun(null)
            return
          }
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'runs.get', { workflowId: wfId, runId })
          if (res && res.ok && res.value) {
            setActiveRunId(runId)
            setActiveRun(res.value)
          }
        }, [])

        const loadWorkflowById = React.useCallback(async (id) => {
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'get', { workflowId: id })
          if (res && res.ok && res.value) {
            setCurrent(res.value)
            setSelectedNodeId('')
            setSelectedEdgeId('')
            setShowWfInspector(false)
            fitWorkflowToCanvas(res.value)
            void loadRuns(res.value.id, '')
          }
        }, [fitWorkflowToCanvas, loadRuns])

        const refreshList = React.useCallback(
          async (preferredId) => {
            try {
              const res = await ctx.connection.rpc.call('/ecom-workflows', 'list', {})
              if (!res || !res.ok) return
              const list = Array.isArray(res.value.workflows) ? res.value.workflows : []
              setWorkflows(list)
              const targetId =
                preferredId ||
                (current && list.some((w) => w.id === current.id) ? current.id : list[0] && list[0].id)
              if (targetId) {
                await loadWorkflowById(targetId)
              } else {
                setCurrent(null)
              }
            } catch {
              // ignore transient startup errors
            }
          },
          [current, loadWorkflowById],
        )

        React.useEffect(() => {
          void refreshList()
          return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
          }
        }, [])

        React.useEffect(() => {
          if (!dragState && !connectState) return undefined
          const onMove = (e) => {
            if (dragState && dragState.kind === 'pan') {
              setPan({
                x: dragState.origX + (e.clientX - dragState.startX),
                y: dragState.origY + (e.clientY - dragState.startY),
              })
            } else if (dragState && dragState.kind === 'node') {
              const dx = (e.clientX - dragState.startX) / zoom
              const dy = (e.clientY - dragState.startY) / zoom
              const nextX = snap(Math.max(20, dragState.origX + dx))
              const nextY = snap(Math.max(20, dragState.origY + dy))
              setCurrent((prev) => {
                if (!prev) return prev
                return {
                  ...prev,
                  nodes: prev.nodes.map((n) =>
                    n.id === dragState.nodeId ? { ...n, x: nextX, y: nextY } : n,
                  ),
                }
              })
            } else if (connectState && canvasRef.current) {
              const rect = canvasRef.current.getBoundingClientRect()
              setConnectState((prev) =>
                prev
                  ? {
                      ...prev,
                      curX: (e.clientX - rect.left - pan.x) / zoom,
                      curY: (e.clientY - rect.top - pan.y) / zoom,
                    }
                  : null,
              )
            }
          }
          const onUp = () => {
            setDragState(null)
            setConnectState(null)
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
          }
        }, [dragState, connectState, zoom, pan])

        const handleCreate = async () => {
          const title = newName.trim()
          if (!title) return
          setBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'starter', { name: title })
            if (res && res.ok && res.value) {
              setShowNewModal(false)
              setNewName('')
              setCurrent(res.value)
              await refreshList(res.value.id)
              notify('Created blueprint "' + res.value.name + '"')
            } else {
              notify((res && res.error && res.error.message) || 'Could not create workflow')
            }
          } finally {
            setBusy(false)
          }
        }

        const handleSave = async () => {
          if (!current) return
          setBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'save', { workflow: current })
            if (res && res.ok && res.value) {
              setCurrent(res.value)
              setWorkflows((prev) =>
                prev.map((w) =>
                  w.id === res.value.id
                    ? {
                        ...w,
                        name: res.value.name,
                        nodeCount: res.value.nodes.length,
                        edgeCount: res.value.edges.length,
                        valid: res.value.compiled.ok,
                        errorCount: res.value.compiled.errors.length,
                      }
                    : w,
                ),
              )
              notify('Saved workflow.json + BLUEPRINT.md')
            } else {
              notify((res && res.error && res.error.message) || 'Could not save workflow')
            }
          } finally {
            setBusy(false)
          }
        }

        const handleAutoLayout = async () => {
          if (!current) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'autoLayout', { workflow: current })
          if (res && res.ok && res.value) {
            setCurrent(res.value)
            fitWorkflowToCanvas(res.value)
            notify('Auto-aligned blueprint stages')
          }
        }

        const handleCopyMarkdown = async () => {
          const md = (current && current.compiled && current.compiled.markdown) || ''
          if (!md) return
          try {
            if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(md)
              notify('Copied BLUEPRINT.md to clipboard')
              return
            }
          } catch {
            // fallback below
          }
          notify('Copy failed; expand Raw Compiled Markdown below')
        }

        const handleExport = async () => {
          if (!current) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'export', { workflowId: current.id })
          if (!res || !res.ok || !res.value) {
            notify('Save first, then export')
            return
          }
          const jsonText = JSON.stringify(res.value, null, 2)
          try {
            if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(jsonText)
            }
          } catch {
            // ignore clipboard failure
          }
          try {
            const blob = new Blob([jsonText], { type: 'application/json' })
            const href = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = href
            a.download = current.id + '.workflow.json'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(href)
          } catch {
            // ignore download failure
          }
          notify('Exported ' + current.id + '.workflow.json')
        }

        const handleInstall = async () => {
          const payload = installTab === 'url' ? { url: installUrl.trim() } : { json: installJson.trim() }
          if (installTab === 'url' && !payload.url) {
            notify('Enter an https:// workflow JSON URL')
            return
          }
          if (installTab === 'paste' && !payload.json) {
            notify('Paste workflow JSON first')
            return
          }
          setBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'import', payload)
            if (res && res.ok && res.value) {
              setShowInstall(false)
              setInstallUrl('')
              setInstallJson('')
              setCurrent(res.value)
              await refreshList(res.value.id)
              notify('Installed "' + res.value.name + '"')
            } else {
              notify((res && res.error && res.error.message) || 'Install failed')
            }
          } finally {
            setBusy(false)
          }
        }

        const handleSearchComposioSkills = async () => {
          setComposioBusy(true)
          setComposioMsg('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'skills.search', { query: composioQuery, limit: 10 })
            if (!res || !res.ok || !res.value || res.value.connected === false) {
              setComposioResults([])
              setComposioMsg((res && res.error && res.error.message) || (res && res.value && res.value.error) || 'Connect Composio in Settings -> Composio.')
              return
            }
            const list = Array.isArray(res.value.skills) ? res.value.skills : []
            setComposioResults(list)
            setAvailableSkills((prev) => {
              const seen = new Set(prev.map((s) => s.name))
              const next = [...prev]
              for (const sk of list) {
                const nm = sk.slug || sk.name
                if (nm && !seen.has(nm)) {
                  seen.add(nm)
                  next.push({ name: nm, fromComposio: true })
                }
              }
              return next
            })
            if (list.length === 0) setComposioMsg('No matching Composio skills found.')
          } catch {
            setComposioResults([])
            setComposioMsg('Connect Composio in Settings -> Composio.')
          } finally {
            setComposioBusy(false)
          }
        }

        const handleBuildInChat = () => {
          setShowInstall(false)
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'standard',
            prompt:
              'Help me build and save a detailed n8n-style workflow blueprint using workflow_save with autoLayout: true, including plugins, skills, exact tools, memory, parallelStrategy, and hardRules.',
            whenDraftExists: 'replace',
          })
        }

        React.useEffect(() => {
          if (!current || !activeRunId || !activeRun || activeRun.status !== 'running') return undefined
          const timer = setInterval(() => {
            void loadRunById(current.id, activeRunId)
          }, 2500)
          return () => clearInterval(timer)
        }, [current, activeRunId, activeRun, loadRunById])

        const loadEvolveOverview = React.useCallback(async (wfId) => {
          if (!wfId) {
            setEvolveData(null)
            return
          }
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'evolve.overview', { workflowId: wfId })
            if (res && res.ok && res.value) {
              setEvolveData(res.value)
            }
          } catch {
            // keep last view quietly
          }
        }, [])

        React.useEffect(() => {
          if (!current || !current.id) return
          setViewedAsset(null)
          void loadEvolveOverview(current.id)
        }, [current && current.id, loadEvolveOverview])

        const handleViewAsset = async (asset) => {
          if (!asset || !asset.path) return
          if (viewedAsset && viewedAsset.path === asset.path) {
            setViewedAsset(null)
            return
          }
          setEvolveBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'evolve.readAsset', { filePath: asset.path })
            if (res && res.ok && res.value) {
              setViewedAsset({ ...res.value, label: asset.label, kind: asset.kind })
            } else {
              notify((res && res.error && res.error.message) || 'Could not open file')
            }
          } finally {
            setEvolveBusy(false)
          }
        }

        const handleQuickLogOutcome = async () => {
          if (!current || !logNote.trim()) return
          setEvolveBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'evolve.logOutcome', {
              kind: logKind,
              verdict: logVerdict,
              workflowId: current.id,
              skill: current.id,
              issue: logIssue.trim(),
              caseId: 'ui-' + Date.now(),
              note: logNote.trim(),
            })
            if (res && res.ok) {
              setLogIssue('')
              setLogNote('')
              setShowLogForm(false)
              await loadEvolveOverview(current.id)
              notify('Logged outcome to Evolve ledger')
            } else {
              notify((res && res.error && res.error.message) || 'Could not log outcome')
            }
          } finally {
            setEvolveBusy(false)
          }
        }

        const handleRollbackEvo = async (evoId) => {
          if (!current || !evoId) return
          setEvolveBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'evolve.rollback', {
              evoId,
              reason: 'Rolled back from Workflows Evolve tab.',
            })
            if (res && res.ok) {
              await loadEvolveOverview(current.id)
              await loadWorkflowById(current.id)
              notify('Rolled back ' + evoId)
            } else {
              notify((res && res.error && res.error.message) || 'Rollback failed')
            }
          } finally {
            setEvolveBusy(false)
          }
        }

        const handleFixIssueInChat = (item) => {
          if (!current || !item) return
          const prompt = [
            'Use the `self-improve` skill to fix repeat issue `' + item.issue + '` on workflow `' + current.id + '` (' + item.count + ' independent cases).',
            'Outcome IDs to close after verifying: ' + (item.outcomeIds || []).join(', '),
            'Latest failure note: ' + (item.latestNote || '(see evolve_digest)'),
            '1. Call `evolve_digest({ workflowId: "' + current.id + '" })`.',
            '2. Call `evolve_snapshot` on the target workflow, skill, or validator script BEFORE editing.',
            '3. Apply one surgical fix and re-run the affected validator script/test.',
            '4. Call `evolve_verify` with your exact test evidence (or `evolve_rollback` on regression).',
          ].join('\n')
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'standard',
            prompt,
            whenDraftExists: 'replace',
          })
        }

        const handleOpenMcp = async () => {
          setShowMcpModal(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'mcpInfo', {})
            if (res && res.ok && res.value) {
              setMcpInfo(res.value)
            }
          } catch {
            // keep modal open with fallback info
          }
        }

        const handleCopyMcp = async () => {
          const snippet = (mcpInfo && mcpInfo.externalConfigSnippet) || ''
          if (!snippet) return
          try {
            await navigator.clipboard.writeText(snippet)
            notify('Copied MCP config JSON')
          } catch {
            notify('Select and copy the snippet manually')
          }
        }

        const handleRunInChat = () => {
          if (!current) return
          const prompt = [
            'Run the saved workflow "' + current.name + '" (`' + current.id + '`) uninterrupted from start to finish.',
            'To delegate in the background so a subagent completes every stage without disturbing you, call `workflow_run({ workflowId: "' + current.id + '", task: "Run ' + current.name + '", vars: { date: "' + new Date().toISOString().slice(0, 10) + '" } })`.',
            'Or run directly through `workflow_execute` / `mcp__ecom-workflows__workflow_run_start` and report every stage, validator script receipt, and any `waiting_approval` pause.',
          ].join('\n')
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'standard',
            prompt,
            whenDraftExists: 'replace',
          })
        }

        const handleResumeInChat = (decision) => {
          if (!current || !activeRun) return
          const prompt = [
            'Resume paused workflow run `' + activeRun.runId + '` for `' + current.id + '` using `workflow_run_resume`.',
            'Use `workflowId: "' + current.id + '"`, `runId: "' + activeRun.runId + '"`, `decision: "' + decision + '"`.',
            decision === 'skip_writes'
              ? 'Skip all live mutations and deliver the final report.'
              : 'Execute the approved downstream steps and verify the final result.',
          ].join('\n')
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'standard',
            prompt,
            whenDraftExists: 'replace',
          })
        }

        const handleRejectRun = async () => {
          if (!current || !activeRun) return
          setBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'runs.reject', {
              workflowId: current.id,
              runId: activeRun.runId,
              note: 'Rejected from Workflows canvas.',
            })
            if (res && res.ok && res.value) {
              setActiveRun(res.value)
              void loadRuns(current.id, res.value.runId)
              notify('Run rejected and downstream steps blocked')
            } else {
              notify((res && res.error && res.error.message) || 'Could not reject run')
            }
          } finally {
            setBusy(false)
          }
        }

        const addNodeOfType = (type) => {
          if (!current) return
          const meta = getNodeMeta(type)
          const srcNode = appendFromId ? current.nodes.find((n) => n.id === appendFromId) : null
          const baseSlug = slugifyLocal(meta.label)
          let idx = 1
          let id = baseSlug + '-' + idx
          const used = new Set(current.nodes.map((n) => n.id))
          while (used.has(id)) {
            idx += 1
            id = baseSlug + '-' + idx
          }
          const x = srcNode ? srcNode.x + 340 : snap(100 + (current.nodes.length % 4) * 320)
          const y = srcNode ? srcNode.y : snap(120 + Math.floor(current.nodes.length / 4) * 190)
          const nextNode = {
            id,
            type,
            title: meta.label,
            subtitle: meta.hint,
            x,
            y,
            config: type === 'approval' ? { requireApproval: true } : {},
          }
          const nextEdges = [...current.edges]
          if (srcNode) {
            nextEdges.push({ id: 'e-' + srcNode.id + '-' + id + '-' + Date.now(), from: srcNode.id, to: id })
          }
          setCurrent({ ...current, nodes: [...current.nodes, nextNode], edges: nextEdges })
          setSelectedNodeId(id)
          setShowWfInspector(false)
          setShowPalette(false)
          setAppendFromId('')
        }

        const updateWorkflowMeta = (patch) => {
          if (!current) return
          setCurrent({ ...current, ...patch })
        }

        const updateSelectedNode = (patch) => {
          if (!current || !selectedNodeId) return
          setCurrent({
            ...current,
            nodes: current.nodes.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)),
          })
        }

        const updateSelectedConfig = (patch) => {
          if (!current || !selectedNodeId) return
          setCurrent({
            ...current,
            nodes: current.nodes.map((n) =>
              n.id === selectedNodeId ? { ...n, config: { ...(n.config || {}), ...patch } } : n,
            ),
          })
        }

        const deleteSelectedNode = () => {
          if (!current || !selectedNodeId) return
          setCurrent({
            ...current,
            nodes: current.nodes.filter((n) => n.id !== selectedNodeId),
            edges: current.edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
          })
          setSelectedNodeId('')
        }

        const deleteEdge = (edgeId) => {
          if (!current) return
          setCurrent({ ...current, edges: current.edges.filter((e) => e.id !== edgeId) })
          if (selectedEdgeId === edgeId) setSelectedEdgeId('')
        }

        const completeConnection = (targetNodeId) => {
          if (!connectState || !current || connectState.fromId === targetNodeId) {
            setConnectState(null)
            return
          }
          const exists = current.edges.some(
            (e) => e.from === connectState.fromId && e.to === targetNodeId,
          )
          if (!exists) {
            const newEdge = {
              id: 'e-' + connectState.fromId + '-' + targetNodeId + '-' + Date.now(),
              from: connectState.fromId,
              to: targetNodeId,
            }
            setCurrent({ ...current, edges: [...current.edges, newEdge] })
            notify('Connected nodes')
          }
          setConnectState(null)
        }

        const fitView = () => fitWorkflowToCanvas(current)

        const selectedNode = current ? current.nodes.find((n) => n.id === selectedNodeId) : null
        const compiled = (current && current.compiled) || { ok: true, errors: [], markdown: '', stages: [] }
        const nodeMap = new Map(((current && current.nodes) || []).map((n) => [n.id, n]))
        const { stageByNode, stages, inventory } = computeStagesAndInventory(current)

        return h(
          'div',
          { className: 'ew-shell' },
          h(
            'div',
            { className: 'ew-toolbar' },
            h(
              'div',
              { className: 'ew-row' },
              h(
                'select',
                {
                  className: 'ew-select ew-select-inline',
                  value: (current && current.id) || '',
                  onChange: (e) => e.target.value && loadWorkflowById(e.target.value),
                },
                workflows.length === 0
                  ? h('option', { value: '' }, 'No workflows yet')
                  : workflows.map((w) => h('option', { key: w.id, value: w.id }, w.name)),
              ),
              h(
                'div',
                { className: 'ew-seg' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ew-seg-btn' + (viewMode === 'canvas' ? ' ew-seg-btn-on' : ''),
                    onClick: () => setViewMode('canvas'),
                  },
                  'Canvas',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ew-seg-btn' + (viewMode === 'blueprint' ? ' ew-seg-btn-on' : ''),
                    onClick: () => setViewMode('blueprint'),
                  },
                  'Blueprint Doc',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ew-seg-btn' + (viewMode === 'evolve' ? ' ew-seg-btn-on' : ''),
                    onClick: () => {
                      setViewMode('evolve')
                      if (current && current.id) void loadEvolveOverview(current.id)
                    },
                  },
                  'Evolve' +
                    (evolveData && evolveData.digest && evolveData.digest.reviewItems && evolveData.digest.reviewItems.length > 0
                      ? ' (' + evolveData.digest.reviewItems.length + ')'
                      : ''),
                ),
              ),
              h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowNewModal(true) }, '+ New'),
              h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowInstall(true) }, 'Install'),
              h('button', { type: 'button', className: 'ew-btn', onClick: handleOpenMcp }, 'MCP'),
              viewMode === 'canvas'
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ew-btn',
                      disabled: !current,
                      onClick: () => {
                        setAppendFromId('')
                        setShowPalette(!showPalette)
                      },
                    },
                    '+ Add Node',
                  )
                : null,
            ),
            h(
              'div',
              { className: 'ew-row' },
              current
                ? h(
                    'span',
                    { className: 'ew-pill ' + (compiled.ok ? 'ew-pill-ok' : 'ew-pill-err') },
                    compiled.ok
                      ? 'Valid · ' + current.nodes.length + ' steps · ' + stages.length + ' stages'
                      : compiled.errors.length + ' error(s)',
                  )
                : null,
              selectedEdgeId && viewMode === 'canvas'
                ? h(
                    'button',
                    { type: 'button', className: 'ew-btn ew-btn-danger', onClick: () => deleteEdge(selectedEdgeId) },
                    'Delete Wire',
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'ew-btn',
                  disabled: !current,
                  onClick: () => {
                    setSelectedNodeId('')
                    setShowWfInspector(!showWfInspector)
                  },
                },
                'Workflow Rules',
              ),
              viewMode === 'canvas'
                ? h('button', { type: 'button', className: 'ew-btn', disabled: !current, onClick: handleAutoLayout }, 'Auto-Layout')
                : null,
              h('button', { type: 'button', className: 'ew-btn', disabled: !current, onClick: handleExport }, 'Export'),
              h('button', { type: 'button', className: 'ew-btn', disabled: !current || busy, onClick: handleSave }, busy ? 'Saving...' : 'Save'),
              current
                ? h(
                    'select',
                    {
                      className: 'ew-select',
                      style: { width: 'auto', minWidth: 140, fontSize: 11.5, padding: '5px 8px' },
                      value: activeRunId || '',
                      onChange: (e) => void loadRunById(current.id, e.target.value),
                    },
                    h('option', { value: '' }, 'Design Mode (' + runs.length + ' runs)'),
                    runs.map((r) =>
                      h('option', { key: r.runId, value: r.runId }, r.status.toUpperCase() + ' · ' + r.runId.slice(-11)),
                    ),
                  )
                : null,
              h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: !current, onClick: handleRunInChat }, 'Run Pipeline'),
            ),
          ),
          current
            ? h(
                'div',
                { className: 'ew-stackbar' },
                h(
                  'div',
                  { className: 'ew-stack-pills' },
                  h(
                    'span',
                    { className: 'ew-sp' },
                    'Plugins (' + inventory.plugins.length + ')',
                    inventory.plugins.length ? h('span', { className: 'ew-sp-muted' }, inventory.plugins.slice(0, 3).join(', ') + (inventory.plugins.length > 3 ? ' +' + (inventory.plugins.length - 3) : '')) : null,
                  ),
                  h(
                    'span',
                    { className: 'ew-sp' },
                    'Skills (' + inventory.skills.length + ')',
                    inventory.skills.length ? h('span', { className: 'ew-sp-muted' }, inventory.skills.slice(0, 3).join(', ') + (inventory.skills.length > 3 ? ' +' + (inventory.skills.length - 3) : '')) : null,
                  ),
                  h('span', { className: 'ew-sp' }, 'Tools (' + inventory.tools.length + ')'),
                  inventory.memory.length
                    ? h('span', { className: 'ew-sp ew-sp-accent' }, 'Memory: ' + inventory.memory.join(', '))
                    : null,
                  inventory.parallelStages.length
                    ? h('span', { className: 'ew-sp ew-sp-accent' }, inventory.parallelStages.length + ' Parallel Stage(s)')
                    : null,
                  h('span', { className: 'ew-sp ew-sp-rule' }, inventory.hardRules.length + ' Hard Rules'),
                  inventory.validators.length
                    ? h('span', { className: 'ew-sp' }, inventory.validators.length + ' Validator Script(s)')
                    : null,
                ),
                h(
                  'span',
                  { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #64748b)', fontFamily: 'ui-monospace, Menlo, Consolas, monospace' } },
                  'workflows/' + current.id + '/BLUEPRINT.md',
                ),
              )
            : null,
          current && activeRun && activeRun.status === 'waiting_approval'
            ? h(
                'div',
                { className: 'ew-runbar' },
                h(
                  'div',
                  { className: 'ew-row' },
                  h('span', { className: 'ew-st-pill ew-st-waiting_approval' }, 'Waiting Approval'),
                  h('strong', { style: { fontSize: 12.5 } }, (activeRun.pendingApproval && activeRun.pendingApproval.title) || activeRun.pausedAtNodeId),
                  h('span', { style: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, 'Downstream steps are code-locked until you decide.'),
                ),
                h(
                  'div',
                  { className: 'ew-row' },
                  h('button', { type: 'button', className: 'ew-btn ew-btn-primary ew-btn-sm', onClick: () => handleResumeInChat('approve') }, 'Approve & Resume'),
                  h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => handleResumeInChat('skip_writes') }, 'Report Only (Skip Writes)'),
                  h('button', { type: 'button', className: 'ew-btn ew-btn-danger ew-btn-sm', disabled: busy, onClick: handleRejectRun }, 'Reject'),
                ),
              )
            : null,
          toast ? h('div', { className: 'ew-toast' }, toast) : null,
          showPalette && current && viewMode === 'canvas'
            ? h(
                'div',
                { className: 'ew-palette' },
                h(
                  'div',
                  { className: 'ew-row', style: { justifyContent: 'space-between' } },
                  h('strong', { style: { fontSize: 13 } }, appendFromId ? 'Add & Connect Next Step' : 'Add Blueprint Node'),
                  h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => { setShowPalette(false); setAppendFromId('') } }, 'Close'),
                ),
                PALETTE_CATEGORIES.map((cat) =>
                  h(
                    'div',
                    { key: cat },
                    h('div', { className: 'ew-pal-cat' }, cat),
                    NODE_TYPES.filter((t) => t.category === cat).map((t) =>
                      h(
                        'button',
                        { key: t.type, type: 'button', className: 'ew-pal-item', onClick: () => addNodeOfType(t.type) },
                        h('span', { className: 'ew-pal-dot', style: { background: t.color } }, t.short),
                        h(
                          'div',
                          { style: { minWidth: 0 } },
                          h('div', { style: { fontSize: 12.2, fontWeight: 650 } }, t.label),
                          h('div', { style: { fontSize: 10.6, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, t.hint),
                        ),
                      ),
                    ),
                  ),
                ),
              )
            : null,
          h(
            'div',
            { className: 'ew-body' },
            viewMode === 'blueprint' && current
              ? h(
                  'div',
                  { className: 'ew-doc-wrap' },
                  h(
                    'div',
                    { className: 'ew-doc-inner' },
                    h(
                      'div',
                      { className: 'ew-doc-card' },
                      h(
                        'div',
                        { className: 'ew-row', style: { justifyContent: 'space-between' } },
                        h(
                          'div',
                          null,
                          h('div', { style: { fontSize: 20, fontWeight: 750 } }, current.name),
                          h('div', { style: { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 4 } }, current.description || 'No description yet.'),
                        ),
                        h(
                          'div',
                          { className: 'ew-row' },
                          h('button', { type: 'button', className: 'ew-btn', onClick: handleCopyMarkdown }, 'Copy Markdown'),
                          h('button', { type: 'button', className: 'ew-btn', onClick: handleSave }, 'Sync BLUEPRINT.md'),
                          h('button', { type: 'button', className: 'ew-btn ew-btn-primary', onClick: handleRunInChat }, 'Run in Chat'),
                        ),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'ew-doc-grid' },
                      h('div', { className: 'ew-doc-card' }, h('div', { className: 'ew-label' }, 'Required Plugins (' + inventory.plugins.length + ')'), renderTagChips(inventory.plugins, 'None declared')),
                      h('div', { className: 'ew-doc-card' }, h('div', { className: 'ew-label' }, 'Attached Skills (' + inventory.skills.length + ')'), renderTagChips(inventory.skills, 'None attached')),
                      h('div', { className: 'ew-doc-card' }, h('div', { className: 'ew-label' }, 'Exact Tools (' + inventory.tools.length + ')'), renderTagChips(inventory.tools, 'None listed')),
                      h('div', { className: 'ew-doc-card' }, h('div', { className: 'ew-label' }, 'Models & Memory'), renderTagChips([].concat(inventory.models, inventory.memory), 'Default runtime')),
                    ),
                    h(
                      'div',
                      { className: 'ew-doc-card' },
                      h('div', { className: 'ew-label' }, 'Non-Negotiable Hard Rules & Parallel Strategy'),
                      current.parallelStrategy
                        ? h('div', { className: 'ew-doc-kv' }, h('strong', null, 'Parallel Strategy: '), current.parallelStrategy)
                        : null,
                      h(
                        'ul',
                        { style: { margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 } },
                        (inventory.hardRules.length ? inventory.hardRules : [{ scope: 'workflow', text: 'Follow every stage strictly in order. Never invent metrics, URLs, or file paths.' }]).map((hr, idx) =>
                          h(
                            'li',
                            { key: idx },
                            hr.scope !== 'workflow' ? h('span', { className: 'ew-code', style: { marginRight: 6 } }, hr.scope) : null,
                            hr.text,
                          ),
                        ),
                      ),
                    ),
                    stages.map((st, sIdx) => {
                      const stNodes = (st.nodeIds || []).map((id) => nodeMap.get(id)).filter(Boolean)
                      const isPar = stNodes.length > 1
                      return h(
                        'div',
                        { key: sIdx, className: 'ew-doc-card' },
                        h(
                          'div',
                          { className: 'ew-row', style: { justifyContent: 'space-between' } },
                          h('strong', { style: { fontSize: 14.5 } }, 'Stage ' + (st.stage || sIdx + 1) + (isPar ? '  ·  Parallel Subagent Fan-Out (' + stNodes.length + ' Lanes)' : '')),
                          isPar ? h('span', { className: 'ew-sp ew-sp-accent' }, 'Runs Simultaneously') : null,
                        ),
                        h(
                          'div',
                          { className: 'ew-doc-stage-grid' },
                          stNodes.map((node) => {
                            const meta = getNodeMeta(node.type)
                            const cap = getNodeCaps(node)
                            const cfg = node.config || {}
                            return h(
                              'div',
                              { key: node.id, className: 'ew-doc-step' },
                              h(
                                'div',
                                { className: 'ew-row', style: { justifyContent: 'space-between', flexWrap: 'nowrap' } },
                                h(
                                  'div',
                                  { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                                  h('span', { className: 'ew-pal-dot', style: { background: meta.color, width: 24, height: 24, fontSize: 11 } }, meta.short),
                                  h(
                                    'div',
                                    { style: { minWidth: 0 } },
                                    h('div', { style: { fontWeight: 700, fontSize: 13 } }, node.title),
                                    h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, meta.label + ' · ' + (node.subtitle || node.id)),
                                  ),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'ew-btn ew-btn-sm',
                                    onClick: () => {
                                      setSelectedNodeId(node.id)
                                      setShowWfInspector(false)
                                    },
                                  },
                                  'Edit',
                                ),
                              ),
                              h(
                                'div',
                                { className: 'ew-node-chips', style: { maxHeight: 'none' } },
                                cap.modelLabel ? h('span', { className: 'ew-nc ew-nc-model' }, cap.modelLabel) : null,
                                cap.plugins.map((p) => h('span', { key: 'p-' + p, className: 'ew-nc ew-nc-plugin' }, 'Plugin: ' + p)),
                                cap.skills.map((s) => h('span', { key: 's-' + s, className: 'ew-nc ew-nc-skill' }, 'Skill: ' + s)),
                                cap.tools.map((t) => h('span', { key: 't-' + t, className: 'ew-nc ew-nc-tool' }, t)),
                                cap.outputLane ? h('span', { className: 'ew-nc ew-nc-lane' }, 'Lane: ' + cap.outputLane) : null,
                                cap.subagentRole ? h('span', { className: 'ew-nc ew-nc-lane' }, 'Role: ' + cap.subagentRole) : null,
                              ),
                              cfg.instructions ? h('div', { className: 'ew-doc-kv' }, h('strong', null, 'Steps: '), cfg.instructions) : null,
                              cap.hardRules.length
                                ? h(
                                    'div',
                                    { className: 'ew-doc-kv' },
                                    h('strong', null, 'Hard Rules: '),
                                    cap.hardRules.join(' | '),
                                  )
                                : null,
                              cap.validatorScript
                                ? h('div', { className: 'ew-doc-kv' }, h('strong', null, 'Validator: '), h('span', { className: 'ew-code' }, cap.validatorScript))
                                : null,
                              cap.requireApproval
                                ? h('span', { className: 'ew-db ew-db-app', style: { alignSelf: 'flex-start' } }, 'HUMAN APPROVAL PAUSE REQUIRED')
                                : null,
                              cfg.expectedOutput ? h('div', { className: 'ew-doc-kv' }, h('strong', null, 'Expected Output: '), cfg.expectedOutput) : null,
                            )
                          }),
                        ),
                      )
                    }),
                    h(
                      'div',
                      { className: 'ew-doc-card' },
                      h(
                        'div',
                        { className: 'ew-row', style: { justifyContent: 'space-between' } },
                        h('span', { className: 'ew-label' }, 'Raw Compiled BLUEPRINT.md'),
                        h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowRawMd(!showRawMd) }, showRawMd ? 'Hide Markdown' : 'Show Markdown'),
                      ),
                      showRawMd ? h('pre', { className: 'ew-pre' }, compiled.markdown || 'No steps yet.') : null,
                    ),
                  ),
                )
              : viewMode === 'evolve' && current
                ? h(
                    'div',
                    { className: 'ew-doc-wrap' },
                    h(
                      'div',
                      { className: 'ew-doc-inner' },
                      h(
                        'div',
                        { className: 'ew-doc-card' },
                        h(
                          'div',
                          { className: 'ew-row', style: { justifyContent: 'space-between' } },
                          h(
                            'div',
                            null,
                            h('div', { style: { fontSize: 19, fontWeight: 750 } }, 'Skills, Scripts & Recursive Evolve'),
                            h(
                              'div',
                              { style: { fontSize: 12.2, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 4 } },
                              'Inspect every SKILL.md and validator script for ' + current.name + ', track repeat failures automatically, and roll back any change in 1 click.',
                            ),
                          ),
                          h(
                            'div',
                            { className: 'ew-row' },
                            h('button', { type: 'button', className: 'ew-btn', disabled: evolveBusy, onClick: () => setShowLogForm(!showLogForm) }, showLogForm ? 'Hide Form' : 'Log Outcome'),
                            h('button', { type: 'button', className: 'ew-btn', disabled: evolveBusy, onClick: () => void loadEvolveOverview(current.id) }, 'Refresh'),
                          ),
                        ),
                        h(
                          'div',
                          { className: 'ew-row', style: { gap: 8, marginTop: 10 } },
                          h('span', { className: 'ew-sp' }, ((evolveData && evolveData.assets && evolveData.assets.length) || 0) + ' Attached File(s)'),
                          h(
                            'span',
                            { className: 'ew-sp ' + (evolveData && evolveData.digest && evolveData.digest.reviewItems && evolveData.digest.reviewItems.length > 0 ? 'ew-sp-rule' : '') },
                            ((evolveData && evolveData.digest && evolveData.digest.reviewItems && evolveData.digest.reviewItems.length) || 0) + ' Repeat Issue(s)',
                          ),
                          h('span', { className: 'ew-sp' }, ((evolveData && evolveData.digest && evolveData.digest.totalOutcomes) || 0) + ' Outcome(s)'),
                          h('span', { className: 'ew-sp ew-sp-accent' }, ((evolveData && evolveData.evolutions && evolveData.evolutions.length) || 0) + ' Evolution(s)'),
                        ),
                        showLogForm
                          ? h(
                              'div',
                              { style: { marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08))', display: 'flex', flexDirection: 'column', gap: 8 } },
                              h(
                                'div',
                                { className: 'ew-row' },
                                h(
                                  'select',
                                  { className: 'ew-select', style: { width: 'auto', minWidth: 130 }, value: logVerdict, onChange: (e) => setLogVerdict(e.target.value) },
                                  h('option', { value: 'fail' }, 'Verdict: Fail'),
                                  h('option', { value: 'win' }, 'Verdict: Win'),
                                  h('option', { value: 'fix' }, 'Verdict: Fix'),
                                ),
                                h(
                                  'select',
                                  { className: 'ew-select', style: { width: 'auto', minWidth: 140 }, value: logKind, onChange: (e) => setLogKind(e.target.value) },
                                  h('option', { value: 'owner' }, 'Kind: Owner'),
                                  h('option', { value: 'ad' }, 'Kind: Ad Result'),
                                  h('option', { value: 'validator' }, 'Kind: Validator'),
                                  h('option', { value: 'qa' }, 'Kind: QA'),
                                  h('option', { value: 'script' }, 'Kind: Script'),
                                  h('option', { value: 'research' }, 'Kind: Research'),
                                ),
                                h('input', {
                                  className: 'ew-input',
                                  style: { flex: 1, minWidth: 160 },
                                  placeholder: 'Issue slug (e.g. missing-last3d-window)',
                                  value: logIssue,
                                  onChange: (e) => setLogIssue(e.target.value),
                                }),
                              ),
                              h('textarea', {
                                className: 'ew-textarea',
                                rows: 2,
                                placeholder: 'Short evidence note (zero secrets or tokens)...',
                                value: logNote,
                                onChange: (e) => setLogNote(e.target.value),
                              }),
                              h(
                                'div',
                                { className: 'ew-row', style: { justifyContent: 'flex-end' } },
                                h('button', { type: 'button', className: 'ew-btn ew-btn-primary ew-btn-sm', disabled: evolveBusy || !logNote.trim(), onClick: handleQuickLogOutcome }, 'Save Outcome'),
                              ),
                            )
                          : null,
                      ),
                      h(
                        'div',
                        { className: 'ew-doc-card' },
                        h('div', { className: 'ew-label' }, 'Attached Skills, Scripts & Blueprints'),
                        h(
                          'div',
                          { style: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 } },
                          (evolveData && evolveData.assets && evolveData.assets.length > 0)
                            ? evolveData.assets.map((asset) =>
                                h(
                                  'div',
                                  { key: asset.path, className: 'ew-link-row', style: { justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px' } },
                                  h(
                                    'div',
                                    { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 } },
                                    h('span', { className: 'ew-sp' }, asset.kind.toUpperCase()),
                                    h('span', { style: { fontWeight: 650, fontSize: 12.2 } }, asset.label),
                                    h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, asset.relPath + ' · ' + Math.max(1, Math.round(asset.bytes / 1024)) + ' KB'),
                                  ),
                                  h(
                                    'button',
                                    { type: 'button', className: 'ew-btn ew-btn-sm' + (viewedAsset && viewedAsset.path === asset.path ? ' ew-btn-primary' : ''), disabled: evolveBusy, onClick: () => void handleViewAsset(asset) },
                                    viewedAsset && viewedAsset.path === asset.path ? 'Close' : 'View',
                                  ),
                                ),
                              )
                            : h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, 'Loading attached files...'),
                        ),
                        viewedAsset
                          ? h(
                              'div',
                              { style: { marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08))' } },
                              h(
                                'div',
                                { className: 'ew-row', style: { justifyContent: 'space-between', marginBottom: 6 } },
                                h('span', { className: 'ew-code' }, viewedAsset.relLabel || viewedAsset.label),
                                h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setViewedAsset(null) }, 'Close Viewer'),
                              ),
                              h('pre', { className: 'ew-pre', style: { maxHeight: 380, overflow: 'auto', fontSize: 11.2 } }, viewedAsset.content || ''),
                            )
                          : null,
                      ),
                      h(
                        'div',
                        { className: 'ew-doc-card' },
                        h('div', { className: 'ew-label' }, 'Open Repeat Issues (2+ Independent Cases)'),
                        (evolveData && evolveData.digest && evolveData.digest.reviewItems && evolveData.digest.reviewItems.length > 0)
                          ? h(
                              'div',
                              { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 } },
                              evolveData.digest.reviewItems.map((item) =>
                                h(
                                  'div',
                                  { key: item.workflowId + ':' + item.skill + ':' + item.issue, className: 'ew-doc-step' },
                                  h(
                                    'div',
                                    { className: 'ew-row', style: { justifyContent: 'space-between' } },
                                    h(
                                      'div',
                                      { className: 'ew-row', style: { gap: 6 } },
                                      h('span', { className: 'ew-sp ew-sp-rule' }, item.count + ' cases'),
                                      h('strong', { style: { fontSize: 12.8 } }, item.issue),
                                      item.skill ? h('span', { className: 'ew-code' }, item.skill) : null,
                                    ),
                                    h('button', { type: 'button', className: 'ew-btn ew-btn-primary ew-btn-sm', onClick: () => handleFixIssueInChat(item) }, 'Fix in Chat'),
                                  ),
                                  item.latestNote ? h('div', { style: { fontSize: 11.8, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 4 } }, item.latestNote) : null,
                                ),
                              ),
                            )
                          : h(
                              'div',
                              { style: { fontSize: 12.2, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 6 } },
                              'No repeat failures yet. Validator catches from pipeline runs and logged outcomes feed here automatically; when 2+ separate runs hit the same issue, it flags here for a verified upgrade.',
                            ),
                      ),
                      h(
                        'div',
                        { className: 'ew-doc-card' },
                        h('div', { className: 'ew-label' }, 'Evolution History & 1-Click Rollback'),
                        (evolveData && evolveData.evolutions && evolveData.evolutions.length > 0)
                          ? h(
                              'div',
                              { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 } },
                              evolveData.evolutions.map((evo) =>
                                h(
                                  'div',
                                  { key: evo.id, className: 'ew-doc-step' },
                                  h(
                                    'div',
                                    { className: 'ew-row', style: { justifyContent: 'space-between' } },
                                    h(
                                      'div',
                                      { className: 'ew-row', style: { gap: 6 } },
                                      h('span', { className: 'ew-sp ' + (evo.status === 'verified' ? 'ew-sp-accent' : evo.status === 'rolled_back' ? '' : 'ew-sp-rule') }, String(evo.status || 'pending').toUpperCase()),
                                      h('strong', { style: { fontSize: 12.4 } }, evo.relLabel || evo.filePath),
                                      h('span', { className: 'ew-code' }, evo.id),
                                    ),
                                    evo.status !== 'rolled_back'
                                      ? h('button', { type: 'button', className: 'ew-btn ew-btn-danger ew-btn-sm', disabled: evolveBusy, onClick: () => void handleRollbackEvo(evo.id) }, 'Rollback')
                                      : null,
                                  ),
                                  h('div', { style: { fontSize: 12, marginTop: 4 } }, evo.reason),
                                  evo.evidence ? h('div', { style: { fontSize: 11.4, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 3 } }, 'Proof: ' + evo.evidence) : null,
                                ),
                              ),
                            )
                          : h(
                              'div',
                              { style: { fontSize: 12.2, color: 'var(--dsw-alias-label-secondary, #64748b)', marginTop: 6 } },
                              'No evolution snapshots recorded yet. Agents snapshot workflows, skills, and scripts before editing so every upgrade can be verified or rolled back in 1 click.',
                            ),
                      ),
                    ),
                  )
              : h(
                  'div',
                  {
                    ref: canvasRef,
                    className: 'ew-canvas-wrap' + (dragState && dragState.kind === 'pan' ? ' ew-canvas-wrap-grab' : ''),
                    onPointerDown: (e) => {
                      if (e.target === e.currentTarget) {
                        setSelectedNodeId('')
                        setSelectedEdgeId('')
                        setShowPalette(false)
                        setDragState({ kind: 'pan', startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y })
                      }
                    },
                  },
                  current
                    ? h(
                        'div',
                        {
                          className: 'ew-stage',
                          style: { transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` },
                        },
                        h(
                          'svg',
                          { className: 'ew-svg' },
                          h(
                            'defs',
                            null,
                            h(
                              'marker',
                              { id: 'ew-arrow', markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: 'auto' },
                              h('path', { d: 'M 0 1 L 7 4.5 L 0 8 z', fill: '#94a3b8' }),
                            ),
                            h(
                              'marker',
                              { id: 'ew-arrow-sel', markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: 'auto' },
                              h('path', { d: 'M 0 1 L 7 4.5 L 0 8 z', fill: '#4d6bfe' }),
                            ),
                          ),
                          current.edges.map((edge) => {
                            const fromNode = nodeMap.get(edge.from)
                            const toNode = nodeMap.get(edge.to)
                            if (!fromNode || !toNode) return null
                            const x1 = fromNode.x + NODE_W
                            const y1 = fromNode.y + NODE_H / 2
                            const x2 = toNode.x
                            const y2 = toNode.y + NODE_H / 2
                            const d = bezierPath(x1, y1, x2, y2)
                            const sel = selectedEdgeId === edge.id
                            return h(
                              'g',
                              { key: edge.id },
                              h('path', {
                                d,
                                className: 'ew-edge-hit',
                                onClick: (e) => {
                                  e.stopPropagation()
                                  setSelectedEdgeId(edge.id)
                                  setSelectedNodeId('')
                                },
                              }),
                              h('path', {
                                d,
                                className: 'ew-edge-line',
                                stroke: sel ? '#4d6bfe' : '#94a3b8',
                                strokeWidth: sel ? 3 : 2.3,
                                markerEnd: sel ? 'url(#ew-arrow-sel)' : 'url(#ew-arrow)',
                              }),
                              edge.label
                                ? h(
                                    'text',
                                    { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 9, textAnchor: 'middle', className: 'ew-edge-label' },
                                    edge.label,
                                  )
                                : null,
                            )
                          }),
                          connectState
                            ? h('path', {
                                d: bezierPath(connectState.x1, connectState.y1, connectState.curX, connectState.curY),
                                fill: 'none',
                                stroke: '#4d6bfe',
                                strokeWidth: 2.5,
                                strokeDasharray: '6 4',
                              })
                            : null,
                        ),
                        current.nodes.map((node) => {
                          const meta = getNodeMeta(node.type)
                          const cap = getNodeCaps(node)
                          const stInfo = stageByNode.get(node.id)
                          const isSel = selectedNodeId === node.id
                          const runNode = activeRun && activeRun.nodes ? activeRun.nodes[node.id] : null
                          const runStatusClass = runNode && runNode.status ? ' ew-node-st-' + runNode.status : ''
                          return h(
                            'div',
                            {
                              key: node.id,
                              className: 'ew-node' + (isSel ? ' ew-node-sel' : '') + runStatusClass,
                              style: { left: node.x + 'px', top: node.y + 'px' },
                              onPointerDown: (e) => {
                                if (e.target && e.target.dataset && e.target.dataset.port) return
                                e.stopPropagation()
                                setSelectedNodeId(node.id)
                                setShowWfInspector(false)
                                setSelectedEdgeId('')
                                setDragState({
                                  kind: 'node',
                                  nodeId: node.id,
                                  startX: e.clientX,
                                  startY: e.clientY,
                                  origX: node.x,
                                  origY: node.y,
                                })
                              },
                            },
                            h('div', {
                              className: 'ew-port ew-port-in',
                              'data-port': 'in',
                              title: 'Drop wire here',
                              onPointerUp: (e) => {
                                e.stopPropagation()
                                completeConnection(node.id)
                              },
                            }),
                            h(
                              'div',
                              { className: 'ew-node-top' },
                              h('div', { className: 'ew-node-icon', style: { background: meta.color } }, meta.short),
                              h(
                                'div',
                                { className: 'ew-node-text' },
                                h(
                                  'div',
                                  { className: 'ew-node-title-row' },
                                  h('div', { className: 'ew-node-title' }, node.title),
                                  stInfo
                                    ? h(
                                        'span',
                                        { className: 'ew-stage-tag' + (stInfo.parallel ? ' ew-stage-tag-par' : '') },
                                        'S' + stInfo.stage + (stInfo.parallel ? ' · PAR' : ''),
                                      )
                                    : null,
                                ),
                                h('div', { className: 'ew-node-sub' }, node.subtitle || meta.label),
                              ),
                            ),
                            runNode
                              ? h(
                                  'div',
                                  { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                                  h('span', { className: 'ew-st-pill ew-st-' + runNode.status }, runNode.status.replace('_', ' ')),
                                  h('span', { style: { fontSize: 9.5, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, (runNode.durationMs ? (runNode.durationMs / 1000).toFixed(1) + 's' : '') + (runNode.attempts > 1 ? ' · try ' + runNode.attempts : '')),
                                )
                              : null,
                            h(
                              'div',
                              { className: 'ew-node-chips' },
                              cap.modelLabel ? h('span', { className: 'ew-nc ew-nc-model' }, cap.modelLabel) : null,
                              cap.plugins.length ? h('span', { className: 'ew-nc ew-nc-plugin' }, fmtChipSummary('Plugin', cap.plugins)) : null,
                              cap.skills.length ? h('span', { className: 'ew-nc ew-nc-skill' }, fmtChipSummary('Skill', cap.skills)) : null,
                              cap.tools.length ? h('span', { className: 'ew-nc ew-nc-tool' }, fmtChipSummary('Tool', cap.tools)) : null,
                              cap.workflowId
                                ? h('span', { className: 'ew-nc ew-nc-lane' }, 'Sub-flow: ' + cap.workflowId)
                                : cap.outputLane
                                  ? h('span', { className: 'ew-nc ew-nc-lane' }, 'Lane: ' + cap.outputLane.split('/').pop())
                                  : null,
                            ),
                            h(
                              'div',
                              { className: 'ew-node-dock' },
                              h(
                                'div',
                                { className: 'ew-dock-badges' },
                                cap.hardRules.length ? h('span', { className: 'ew-db ew-db-rule' }, cap.hardRules.length + (cap.hardRules.length === 1 ? ' Rule' : ' Rules')) : null,
                                cap.isValidator ? h('span', { className: 'ew-db ew-db-val' }, cap.validatorScript ? 'Script Gate' : 'Validator') : null,
                                cap.requireApproval ? h('span', { className: 'ew-db ew-db-app' }, 'Approval') : null,
                                cap.memory.length ? h('span', { className: 'ew-db ew-db-mem' }, 'Memory') : null,
                                !cap.hardRules.length && !cap.isValidator && !cap.requireApproval && !cap.memory.length
                                  ? h('span', null, meta.label)
                                  : null,
                              ),
                              cap.subagentRole ? h('span', { style: { fontSize: 9.2, opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 } }, cap.subagentRole) : null,
                            ),
                            h('div', {
                              className: 'ew-port ew-port-out',
                              'data-port': 'out',
                              title: 'Drag to connect another node',
                              onPointerDown: (e) => {
                                e.stopPropagation()
                                const x1 = node.x + NODE_W
                                const y1 = node.y + NODE_H / 2
                                setConnectState({ fromId: node.id, x1, y1, curX: x1 + 40, curY: y1 })
                              },
                            }),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'ew-node-add',
                                'data-port': 'add',
                                title: 'Add connected next node',
                                onClick: (e) => {
                                  e.stopPropagation()
                                  setAppendFromId(node.id)
                                  setShowPalette(true)
                                },
                              },
                              '+',
                            ),
                          )
                        }),
                      )
                    : h(
                        'div',
                        { style: { height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--dsw-alias-label-secondary, #64748b)' } },
                        h('strong', { style: { fontSize: 16, color: 'var(--dsw-alias-label-primary, #0f172a)' } }, 'Build Your First Workflow Blueprint'),
                        h('span', { style: { fontSize: 13 } }, 'Attach plugins, skills, exact tools, memory, parallel lanes, and hard rules like n8n.'),
                        h(
                          'div',
                          { className: 'ew-row', style: { marginTop: 4 } },
                          h('button', { type: 'button', className: 'ew-btn ew-btn-primary', onClick: () => setShowNewModal(true) }, '+ New Blueprint'),
                          h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowInstall(true) }, 'Install Workflow'),
                        ),
                      ),
                  h(
                    'div',
                    { className: 'ew-zoom-bar' },
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setZoom((z) => Math.max(0.36, Math.round((z - 0.1) * 100) / 100)) }, '-'),
                    h('span', { className: 'ew-zoom-val' }, Math.round(zoom * 100) + '%'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 100) / 100)) }, '+'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: fitView }, 'Fit'),
                  ),
                ),
            selectedNode
              ? h(
                  'div',
                  { className: 'ew-inspector' },
                  h(
                    'div',
                    { className: 'ew-ins-head' },
                    h('strong', { style: { fontSize: 13.5 } }, 'Edit Node Blueprint'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setSelectedNodeId('') }, 'Close'),
                  ),
                  h(
                    'div',
                    { className: 'ew-ins-body' },
                    activeRun && activeRun.nodes && activeRun.nodes[selectedNode.id]
                      ? h(
                          'div',
                          { className: 'ew-run-panel' },
                          h(
                            'div',
                            { className: 'ew-row', style: { justifyContent: 'space-between' } },
                            h('span', { className: 'ew-label' }, 'Run Status'),
                            h('span', { className: 'ew-st-pill ew-st-' + activeRun.nodes[selectedNode.id].status }, activeRun.nodes[selectedNode.id].status.replace('_', ' ')),
                          ),
                          activeRun.nodes[selectedNode.id].summary
                            ? h('div', { style: { fontSize: 11.5, lineHeight: 1.4 } }, activeRun.nodes[selectedNode.id].summary)
                            : null,
                          activeRun.nodes[selectedNode.id].error
                            ? h('pre', { className: 'ew-pre', style: { fontSize: 10.5, color: '#dc2626' } }, activeRun.nodes[selectedNode.id].error)
                            : null,
                          activeRun.nodes[selectedNode.id].receipt
                            ? h('pre', { className: 'ew-pre', style: { fontSize: 10.5 } }, JSON.stringify(activeRun.nodes[selectedNode.id].receipt.parsedJson || activeRun.nodes[selectedNode.id].receipt, null, 2))
                            : null,
                        )
                      : null,
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Node Type'), h('select', { className: 'ew-select', value: selectedNode.type, onChange: (e) => updateSelectedNode({ type: e.target.value }) }, NODE_TYPES.map((t) => h('option', { key: t.type, value: t.type }, t.label)))),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Title'), h('input', { className: 'ew-input', value: selectedNode.title || '', onChange: (e) => updateSelectedNode({ title: e.target.value }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Subtitle'), h('input', { className: 'ew-input', value: selectedNode.subtitle || '', onChange: (e) => updateSelectedNode({ subtitle: e.target.value }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Plugins (comma-separated)'), h('input', { className: 'ew-input', placeholder: 'e.g. ecom-dsh-composio, dsh-video-lens', value: splitList(selectedNode.config && selectedNode.config.plugins, true).join(', '), onChange: (e) => updateSelectedConfig({ plugins: splitList(e.target.value, true) }) })),
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Skills (comma-separated)'),
                      h('input', { className: 'ew-input', placeholder: 'e.g. composio, lemo-opuscar', value: splitList((selectedNode.config && selectedNode.config.skills) || (selectedNode.config && selectedNode.config.skillRef), true).join(', '), onChange: (e) => { const list = splitList(e.target.value, true); updateSelectedConfig({ skills: list, skillRef: list[0] || '' }) } }),
                      h('button', { type: 'button', className: 'ew-btn ew-btn-sm', style: { marginTop: 4, alignSelf: 'flex-start' }, onClick: () => setShowComposioSkills(!showComposioSkills) }, showComposioSkills ? 'Hide Composio Search' : 'Browse Composio Skills'),
                      showComposioSkills
                        ? h(
                            'div',
                            { style: { marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 } },
                            h(
                              'div',
                              { style: { display: 'flex', gap: 6 } },
                              h('input', { className: 'ew-input', placeholder: 'Search Composio skills...', value: composioQuery, onChange: (e) => setComposioQuery(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') void handleSearchComposioSkills() } }),
                              h('button', { type: 'button', className: 'ew-btn ew-btn-sm', disabled: composioBusy, onClick: handleSearchComposioSkills }, composioBusy ? '...' : 'Go'),
                            ),
                            composioMsg ? h('div', { style: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary, #64748b)' } }, composioMsg) : null,
                            composioResults.map((sk) =>
                              h(
                                'button',
                                {
                                  key: sk.slug,
                                  type: 'button',
                                  className: 'ew-link-row',
                                  style: { cursor: 'pointer', textAlign: 'left' },
                                  onClick: () => {
                                    const cur = splitList((selectedNode.config && selectedNode.config.skills) || (selectedNode.config && selectedNode.config.skillRef), true)
                                    const next = cur.includes(sk.slug) ? cur : cur.concat([sk.slug])
                                    updateSelectedConfig({ skills: next, skillRef: next[0] || sk.slug })
                                    setShowComposioSkills(false)
                                    notify('Attached skill "' + sk.slug + '"')
                                  },
                                },
                                h('span', { style: { fontWeight: 600, fontSize: 12 } }, sk.title || sk.slug),
                                h('span', { style: { fontSize: 11, color: '#4d6bfe' } }, 'Attach'),
                              ),
                            ),
                          )
                        : null,
                    ),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Exact Tools (comma-separated)'), h('input', { className: 'ew-input', placeholder: 'e.g. antigravity_acp_run, video_probe', value: splitList((selectedNode.config && selectedNode.config.tools) || (selectedNode.config && selectedNode.config.toolHint), true).join(', '), onChange: (e) => { const list = splitList(e.target.value, true); updateSelectedConfig({ tools: list, toolHint: list.join(', ') }) } })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Memory Layers (comma-separated)'), h('input', { className: 'ew-input', placeholder: 'e.g. dsh-mnemon, dsh-deja', value: splitList(selectedNode.config && selectedNode.config.memory, true).join(', '), onChange: (e) => updateSelectedConfig({ memory: splitList(e.target.value, true) }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Subagent Role (parallel lane)'), h('input', { className: 'ew-input', placeholder: 'e.g. Shopify Read Worker', value: (selectedNode.config && selectedNode.config.subagentRole) || '', onChange: (e) => updateSelectedConfig({ subagentRole: e.target.value }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Disjoint Output Lane'), h('input', { className: 'ew-input', placeholder: 'e.g. outputs/daily-ops/shopify.json', value: (selectedNode.config && selectedNode.config.outputLane) || '', onChange: (e) => updateSelectedConfig({ outputLane: e.target.value }) })),
                    selectedNode.type === 'antigravity'
                      ? h(
                          React.Fragment,
                          null,
                          h(
                            'div',
                            { className: 'ew-field' },
                            h('label', { className: 'ew-label' }, 'Antigravity Model'),
                            h('select', { className: 'ew-select', value: (selectedNode.config && selectedNode.config.agyModel) || 'gemini-4-neon-high', onChange: (e) => updateSelectedConfig({ agyModel: e.target.value }) }, h('option', { value: 'gemini-4-neon-high' }, 'Gemini Neon (High)'), h('option', { value: 'gemini-4-neon-xhigh' }, 'Gemini Neon (XHigh)'), h('option', { value: 'gemini-4-carbon-high' }, 'Gemini Carbon (High)'), h('option', { value: 'gemini-pro-orchestrator-neon' }, 'Orchestrator (Neon)'), h('option', { value: 'claude-opus-5-5-high' }, 'Claude Opus 5.5 (High)')),
                          ),
                          h(
                            'div',
                            { className: 'ew-field' },
                            h('label', { className: 'ew-label' }, 'Execution Mode'),
                            h('select', { className: 'ew-select', value: (selectedNode.config && selectedNode.config.agyMode) || 'auto', onChange: (e) => updateSelectedConfig({ agyMode: e.target.value }) }, h('option', { value: 'auto' }, 'Auto (Full Capabilities)'), h('option', { value: 'accept-edits' }, 'Accept Edits'), h('option', { value: 'plan' }, 'Plan / Read-Only')),
                          ),
                        )
                      : null,
                    selectedNode.type === 'codex'
                      ? h(
                          React.Fragment,
                          null,
                          h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Codex Task'), h('select', { className: 'ew-select', value: (selectedNode.config && selectedNode.config.codexTaskType) || 'run', onChange: (e) => updateSelectedConfig({ codexTaskType: e.target.value }) }, h('option', { value: 'run' }, 'Run Prompt (codex_run)'), h('option', { value: 'review' }, 'Code Review (codex_review)'))),
                          h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Sandbox Mode'), h('select', { className: 'ew-select', value: (selectedNode.config && selectedNode.config.codexSandbox) || 'danger-full-access', onChange: (e) => updateSelectedConfig({ codexSandbox: e.target.value }) }, h('option', { value: 'danger-full-access' }, 'Full Access (No Prompts)'), h('option', { value: 'workspace-write' }, 'Workspace Write'), h('option', { value: 'read-only' }, 'Read-Only'))),
                        )
                      : null,
                    selectedNode.type === 'validate' || (selectedNode.config && selectedNode.config.validatorScript)
                      ? h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Validator Script'), h('input', { className: 'ew-input', placeholder: 'node workflows/.../validate.mjs', value: (selectedNode.config && selectedNode.config.validatorScript) || '', onChange: (e) => updateSelectedConfig({ validatorScript: e.target.value }) }))
                      : null,
                    selectedNode.type === 'composio'
                      ? h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Connected App (Composio)'), h('input', { className: 'ew-input', value: (selectedNode.config && selectedNode.config.composioToolkit) || '', onChange: (e) => updateSelectedConfig({ composioToolkit: e.target.value }) }))
                      : null,
                    selectedNode.type === 'browser'
                      ? h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Target URL'), h('input', { className: 'ew-input', value: (selectedNode.config && selectedNode.config.targetUrl) || '', onChange: (e) => updateSelectedConfig({ targetUrl: e.target.value }) }))
                      : null,
                    selectedNode.type === 'subagent'
                      ? h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Nested Universal Workflow'), h('select', { className: 'ew-select', value: (selectedNode.config && selectedNode.config.workflowId) || '', onChange: (e) => updateSelectedConfig({ workflowId: e.target.value }) }, h('option', { value: '' }, '(Custom subagent task)'), workflows.map((wf) => h('option', { key: wf.id, value: wf.id }, wf.name))))
                      : null,
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Hard Rules (one per line)'), h('textarea', { className: 'ew-textarea', rows: 3, placeholder: 'NEVER invent numbers.\nMUST exit 0 on validator.', value: splitList(selectedNode.config && selectedNode.config.hardRules, false).join('\n'), onChange: (e) => updateSelectedConfig({ hardRules: splitList(e.target.value, false) }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Exact Steps / Instructions'), h('textarea', { className: 'ew-textarea', rows: 3, value: (selectedNode.config && selectedNode.config.instructions) || '', onChange: (e) => updateSelectedConfig({ instructions: e.target.value }) })),
                    h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Expected Output'), h('input', { className: 'ew-input', value: (selectedNode.config && selectedNode.config.expectedOutput) || '', onChange: (e) => updateSelectedConfig({ expectedOutput: e.target.value }) })),
                    h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600 } }, h('input', { type: 'checkbox', checked: Boolean(selectedNode.config && selectedNode.config.requireApproval), onChange: (e) => updateSelectedConfig({ requireApproval: e.target.checked }) }), 'Pause for Human Approval'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-danger', style: { marginTop: 4 }, onClick: deleteSelectedNode }, 'Delete Node'),
                  ),
                )
              : showWfInspector && current
                ? h(
                    'div',
                    { className: 'ew-inspector' },
                    h(
                      'div',
                      { className: 'ew-ins-head' },
                      h('strong', { style: { fontSize: 13.5 } }, 'Workflow Blueprint Rules'),
                      h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowWfInspector(false) }, 'Close'),
                    ),
                    h(
                      'div',
                      { className: 'ew-ins-body' },
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Blueprint Name'), h('input', { className: 'ew-input', value: current.name || '', onChange: (e) => updateWorkflowMeta({ name: e.target.value }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Description'), h('textarea', { className: 'ew-textarea', rows: 2, value: current.description || '', onChange: (e) => updateWorkflowMeta({ description: e.target.value }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Required Plugins (comma-separated)'), h('input', { className: 'ew-input', value: splitList(current.plugins, true).join(', '), onChange: (e) => updateWorkflowMeta({ plugins: splitList(e.target.value, true) }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Attached Skills (comma-separated)'), h('input', { className: 'ew-input', value: splitList(current.skills, true).join(', '), onChange: (e) => updateWorkflowMeta({ skills: splitList(e.target.value, true) }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Memory Layers (comma-separated)'), h('input', { className: 'ew-input', value: splitList(current.memory, true).join(', '), onChange: (e) => updateWorkflowMeta({ memory: splitList(e.target.value, true) }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Parallel Subagent Strategy'), h('textarea', { className: 'ew-textarea', rows: 3, value: current.parallelStrategy || '', onChange: (e) => updateWorkflowMeta({ parallelStrategy: e.target.value }) })),
                      h('div', { className: 'ew-field' }, h('label', { className: 'ew-label' }, 'Workflow-Wide Hard Rules (one per line)'), h('textarea', { className: 'ew-textarea', rows: 6, value: splitList(current.hardRules, false).join('\n'), onChange: (e) => updateWorkflowMeta({ hardRules: splitList(e.target.value, false) }) })),
                      h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: busy, onClick: handleSave }, busy ? 'Saving...' : 'Save workflow.json + BLUEPRINT.md'),
                    ),
                  )
                : null,
          ),
          showNewModal
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setShowNewModal(false) } },
                h(
                  'div',
                  { className: 'ew-modal', style: { maxWidth: 420 } },
                  h('div', { className: 'ew-modal-head' }, h('strong', { style: { fontSize: 15 } }, 'New Workflow Blueprint'), h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowNewModal(false) }, 'Cancel')),
                  h('div', { className: 'ew-modal-body' }, h('input', { className: 'ew-input', placeholder: 'e.g. Meta Ad Audit & Creative Brief', value: newName, onChange: (e) => setNewName(e.target.value) }), h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: busy || !newName.trim(), onClick: handleCreate }, 'Create Blueprint')),
                ),
              )
            : null,
          showMcpModal
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setShowMcpModal(false) } },
                h(
                  'div',
                  { className: 'ew-modal', style: { maxWidth: 620 } },
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'Workflows MCP Server (All Agents & Subagents)'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowMcpModal(false) }, 'Close'),
                  ),
                  h(
                    'div',
                    { className: 'ew-modal-body' },
                    h(
                      'div',
                      { className: 'ew-row', style: { gap: 8 } },
                      h('span', { className: 'ew-pill ew-pill-ok' }, 'Eager MCP Active: ecom-workflows'),
                      mcpInfo
                        ? h('span', { className: 'ew-sp' }, mcpInfo.workflowCount + ' workflow(s) across ' + mcpInfo.workflowRoots.length + ' root(s)')
                        : null,
                    ),
                    h(
                      'div',
                      { style: { fontSize: 12.2, color: 'var(--dsw-alias-label-secondary, #64748b)', lineHeight: 1.5 } },
                      'Every main agent and subagent can see and run saved workflows from any workspace without pausing between stages. Delegated subagents receive a live tracked runId and loop workflow_step_complete until completed, failed, or waiting_approval.',
                    ),
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Exposed MCP Tools'),
                      h(
                        'div',
                        { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                        ((mcpInfo && mcpInfo.tools) || [
                          'workflows_list',
                          'workflows_get',
                          'workflow_run_start',
                          'workflow_step_complete',
                          'workflow_run_resume_session',
                          'workflow_run_inspect',
                          'workflow_validate_step',
                        ]).map((toolName) => h('span', { key: toolName, className: 'ew-code' }, toolName)),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Exposed MCP Resources'),
                      h(
                        'div',
                        { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                        ((mcpInfo && mcpInfo.resources) || ['workflow://<id>/blueprint', 'workflow://<id>/spec']).map((resUri) =>
                          h('span', { key: resUri, className: 'ew-code' }, resUri),
                        ),
                      ),
                    ),
                    mcpInfo && mcpInfo.workflowRoots && mcpInfo.workflowRoots.length
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Active Workflow Roots'),
                          h(
                            'div',
                            { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                            mcpInfo.workflowRoots.map((r) => h('span', { key: r, className: 'ew-code', style: { wordBreak: 'break-all' } }, r)),
                          ),
                        )
                      : null,
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'External MCP Client Snippet (Antigravity, Codex, Claude Code, Cursor)'),
                      h('textarea', {
                        className: 'ew-textarea',
                        readOnly: true,
                        rows: 8,
                        value: (mcpInfo && mcpInfo.externalConfigSnippet) || 'Loading MCP config...',
                        style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 11.2 },
                      }),
                    ),
                    h(
                      'div',
                      { className: 'ew-row', style: { justifyContent: 'flex-end' } },
                      h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: !mcpInfo, onClick: handleCopyMcp }, 'Copy MCP Config'),
                    ),
                  ),
                ),
              )
            : null,
          showInstall
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setShowInstall(false) } },
                h(
                  'div',
                  { className: 'ew-modal' },
                  h('div', { className: 'ew-modal-head' }, h('strong', { style: { fontSize: 15 } }, 'Install Workflow Blueprint'), h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowInstall(false) }, 'Close')),
                  h(
                    'div',
                    { className: 'ew-modal-body' },
                    h(
                      'div',
                      { className: 'ew-row' },
                      h('button', { type: 'button', className: 'ew-btn' + (installTab === 'paste' ? ' ew-btn-primary' : ''), onClick: () => setInstallTab('paste') }, 'Paste JSON'),
                      h('button', { type: 'button', className: 'ew-btn' + (installTab === 'url' ? ' ew-btn-primary' : ''), onClick: () => setInstallTab('url') }, 'From URL (https://)'),
                      h('button', { type: 'button', className: 'ew-btn', onClick: handleBuildInChat }, 'Build in Chat'),
                    ),
                    installTab === 'paste'
                      ? h('textarea', { className: 'ew-textarea', rows: 9, placeholder: '{"name":"My Blueprint","plugins":[...],"skills":[...],"nodes":[...],"edges":[...]}', value: installJson, onChange: (e) => setInstallJson(e.target.value), style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 11.5 } })
                      : h('input', { className: 'ew-input', placeholder: 'https://raw.githubusercontent.com/.../workflow.json', value: installUrl, onChange: (e) => setInstallUrl(e.target.value) }),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: busy, onClick: handleInstall }, busy ? 'Installing...' : 'Install Blueprint'),
                  ),
                ),
              )
            : null,
        )
      }
    }

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-workflows: styles')
      } else {
        ensureStyles()
      }
      const WorkflowsPage = createWorkflowsPage(ctx)
      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, WorkflowsPage)),
        'ecom-workflows: main page',
      )
      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 25, label: () => 'Workflows' }, WorkflowIcon),
          ),
        'ecom-workflows: sidebar panel',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
