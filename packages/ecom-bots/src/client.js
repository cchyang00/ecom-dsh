window.__ModuleLoader__.load({
  id: 'ecom-dsh-bots',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    let primitives = {}
    try {
      primitives = require('@deepseek-ai/dsh-client-ui-primitives/client') || {}
    } catch (_err) {
      primitives = {}
    }

    const PANEL_ID = 'ecom-bots'
    const STYLE_ID = 'ecom-dsh-bots-styles'

    const PRESET_TOOLKITS = [
      {
        id: 'composio',
        label: 'Composio (Apps & Saved Skills)',
        kind: 'mcp',
        mcpServer: 'composio',
        tools: ['mcp__composio__load_tools', 'composio_status', 'composio_reconnect'],
        description: 'Connects 500+ apps and loads custom saved skills from Composio on demand',
      },
      {
        id: 'persistent-browser',
        label: 'Persistent Agent Browser (CDP 9355)',
        kind: 'cli',
        tools: ['browser_ensure', 'browser_status', 'browser_open_setup', 'agent-browser --cdp 9355'],
        description: 'Dedicated auto-healing Chrome profile for signed-in web workflows',
      },
      {
        id: 'computer-use',
        label: 'Computer Use (Skydive CUA)',
        kind: 'tool',
        tools: ['cua_run_code', 'computer_use_status'],
        description: 'Background window control with live previews and human steering',
      },
      {
        id: 'playwright',
        label: 'Playwright MCP',
        kind: 'mcp',
        mcpServer: 'playwright',
        tools: ['mcp__playwright__load_tools'],
        description: 'Interactive multi-step headless browser automation fallback',
      },
      {
        id: 'filesystem',
        label: 'Workspace Files',
        kind: 'tool',
        tools: ['read', 'write', 'edit', 'search'],
        description: 'Read and write files in the workspace',
      },
      {
        id: 'shell',
        label: 'Shell & Verify',
        kind: 'cli',
        tools: ['pnpm run verify', 'pnpm run plugins'],
        description: 'Run verification scripts and manage plugins',
      },
      {
        id: 'ecom-bots',
        label: 'Bot Manager',
        kind: 'tool',
        tools: ['bot_list', 'bot_inspect', 'bot_run', 'bot_create'],
        description: 'List, inspect, create, and run specialist bots',
      },
    ]

    const CSS = `
.eb-page {
  height: 100%;
  overflow-y: auto;
  padding: 32px 28px 48px;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
}
.eb-wrap {
  max-width: 960px;
  margin: 0 auto;
}
.eb-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}
.eb-title {
  margin: 0;
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.eb-input, .eb-textarea, .eb-select {
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  border-radius: var(--dsw-radius-md, 10px);
  padding: 8px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.eb-input::placeholder, .eb-textarea::placeholder {
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}
.eb-input:focus, .eb-textarea:focus, .eb-select:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-search {
  width: 220px;
  border-radius: 999px;
  padding: 7px 14px;
}
.eb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 13px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  transition: background 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
}
.eb-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-btn:disabled {
  opacity: 0.55;
  cursor: default;
}
.eb-btn-quiet {
  background: transparent;
  border-color: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-btn-quiet:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-btn-primary {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
}
.eb-btn-primary:hover:not(:disabled) {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  opacity: 0.9;
}
.eb-btn-danger {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  border-color: var(--dsw-alias-state-error-primary, #dc2626);
  background: transparent;
}
.eb-btn-danger:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.08);
}
.eb-btn-sm {
  padding: 5px 12px;
  font-size: 12.5px;
}
.eb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}
.eb-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 0 18px;
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}
.eb-card:hover {
  border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.34));
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.06);
}
.eb-card-hero {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 18px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.12));
}
.eb-card-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 18px;
  flex: 1;
}
.eb-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.eb-avatar-img {
  display: block;
  object-fit: cover;
  border-radius: 16px;
  border: 2px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.14);
}
.eb-avatar-online {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: #10b981;
  border: 2px solid #ffffff;
}
.eb-avatar-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.eb-avatar-opt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 10.5px;
  font-weight: 550;
  font-family: inherit;
}
.eb-avatar-opt:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-avatar-opt-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(77, 107, 254, 0.08);
}
.eb-avatar-opt img {
  width: 52px;
  height: 52px;
  border-radius: 11px;
  object-fit: cover;
  display: block;
}
.eb-studio-box {
  margin-top: 8px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.eb-studio-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.eb-studio-preview {
  width: 60px;
  height: 60px;
  border-radius: 14px;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  flex-shrink: 0;
  background: var(--dsw-alias-bg-layer-2, #e5e7eb);
}
.eb-studio-notice {
  font-size: 12px;
  color: var(--dsw-alias-state-success-primary, #059669);
}
.eb-studio-err {
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary, #dc2626);
}
.eb-card-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.eb-badge {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 650;
  font-size: 14px;
  flex-shrink: 0;
  letter-spacing: -0.01em;
}
.eb-card-meta {
  min-width: 0;
  flex: 1;
}
.eb-card-title {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  line-height: 1.3;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-card-tagline {
  margin: 2px 0 0;
  font-size: 12.5px;
  line-height: 1.35;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-sub-meta {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  margin-top: 2px;
}
.eb-section-label {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  margin-bottom: 6px;
}
.eb-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.eb-skill-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-2, #f1f3f5);
  color: var(--dsw-alias-label-primary, #111827);
  transition: border-color 0.14s ease, background 0.14s ease;
}
.eb-skill-pill:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));
}
.eb-skill-missing {
  border-color: var(--dsw-alias-state-error-primary, #dc2626);
  color: var(--dsw-alias-state-error-primary, #dc2626);
}
.eb-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
  flex-shrink: 0;
}
.eb-tk-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  background: transparent;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-tk-kind {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.eb-kind-mcp { color: var(--dsw-alias-state-success-primary, #10b981); }
.eb-kind-cli { color: var(--dsw-alias-state-warn-primary, #f59e0b); }
.eb-kind-tool { color: var(--dsw-alias-brand-primary, #4d6bfe); }
.eb-card-foot {
  margin-top: auto;
  padding: 12px 18px 0;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.eb-error {
  padding: 11px 14px;
  border-radius: var(--dsw-radius-md, 10px);
  margin-bottom: 16px;
  border: 1px solid var(--dsw-alias-state-error-primary, #dc2626);
  background: rgba(220, 38, 38, 0.08);
  color: var(--dsw-alias-state-error-primary, #dc2626);
  font-size: 13px;
}
.eb-empty {
  padding: 48px 24px;
  text-align: center;
  border-radius: var(--dsw-radius-xl, 16px);
  border: 1px dashed var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 13.5px;
}
.eb-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.eb-modal {
  width: 100%;
  max-width: 740px;
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  border-radius: var(--dsw-radius-xl, 16px);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.28);
}
.eb-modal-head {
  padding: 16px 20px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.eb-modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}
.eb-modal-foot {
  padding: 12px 20px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.eb-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 20px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
}
.eb-tab {
  padding: 8px 12px;
  font-size: 12.5px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  border-bottom: 2px solid transparent;
  transition: color 0.14s ease, border-color 0.14s ease;
}
.eb-tab:hover {
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-tab-active {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-bottom-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-pre {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  padding: 14px 16px;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  color: var(--dsw-alias-label-primary, #111827);
  margin: 0;
}
.eb-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-tk-card {
  padding: 12px 14px;
  border-radius: var(--dsw-radius-md, 10px);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.eb-tk-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}
.eb-field {
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.eb-field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-check-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
}
.eb-check-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: var(--dsw-radius-md, 10px);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  font-size: 12.5px;
  cursor: pointer;
}
.eb-check-item:hover {
  border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3));
}
.eb-tk-tools {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}
.eb-pill-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  background: var(--dsw-alias-bg-layer-2, #f1f3f5);
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.eb-readiness {
  margin-bottom: 18px;
  padding: 12px 16px;
  border-radius: var(--dsw-radius-xl, 14px);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.eb-readiness-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.eb-readiness-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.16));
  overflow: hidden;
}
.eb-readiness-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  transition: width 0.2s ease;
}
.eb-ready-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 550;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-ready-ok {
  color: var(--dsw-alias-state-success-primary, #059669);
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(16, 185, 129, 0.06);
}
.eb-val-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  font-size: 12.5px;
}
.eb-val-pass {
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(16, 185, 129, 0.06);
}
.eb-val-fail {
  border-color: rgba(220, 38, 38, 0.3);
  background: rgba(220, 38, 38, 0.06);
}
.eb-wf-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 550;
  border: 1px solid rgba(77, 107, 254, 0.28);
  background: rgba(77, 107, 254, 0.08);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
@media (max-width: 640px) {
  .eb-page { padding: 20px 16px 36px; }
  .eb-row-2 { grid-template-columns: 1fr; }
  .eb-search { width: 100%; }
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

    function FallbackBotIcon({ size }) {
      const s = size || 18
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 4, y: 7, width: 16, height: 12, rx: 3 }),
        h('circle', { cx: 9.5, cy: 13, r: 1.2 }),
        h('circle', { cx: 14.5, cy: 13, r: 1.2 }),
        h('path', { d: 'M12 7V4' }),
        h('circle', { cx: 12, cy: 3, r: 1 }),
      )
    }

    function BotsIcon(props) {
      const size = props && props.size ? props.size : 18
      if (typeof primitives.IconAgentsOutlineRegular === 'function') {
        return h(primitives.IconAgentsOutlineRegular, { size })
      }
      return h(FallbackBotIcon, { size })
    }

    function initialsOf(name) {
      const words = String(name || 'B')
        .trim()
        .split(/\s+/)
        .filter((w) => /[a-z0-9]/i.test(w))
      if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
      return (words[0] || 'B').slice(0, 2).toUpperCase()
    }

    function kindLabel(kind) {
      const k = String(kind || 'tool').toLowerCase()
      if (k === 'mcp') return 'MCP'
      if (k === 'cli') return 'CLI'
      return 'Tool'
    }

    const ACCENT_PRESETS = [
      '#6366f1',
      '#2563eb',
      '#059669',
      '#d97706',
      '#dc2626',
      '#7c3aed',
    ]

    function permissionLabel(mode) {
      if (mode === 'read-only') return 'Read Only'
      if (mode === 'full-with-confirm') return 'Full + Confirm'
      return 'Workspace Write'
    }

    function permissionColor(mode) {
      if (mode === 'read-only') return 'var(--dsw-alias-state-success-primary, #10b981)'
      if (mode === 'full-with-confirm') return 'var(--dsw-alias-state-warn-primary, #d97706)'
      return 'var(--dsw-alias-brand-primary, #4d6bfe)'
    }

    function ShieldIcon() {
      return h(
        'svg',
        {
          width: 11,
          height: 11,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          style: { flexShrink: 0, color: '#059669' },
        },
        h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }),
        h('path', { d: 'm9 12 2 2 4-4' }),
      )
    }

    function BotAvatar({ bot, size, online }) {
      const sz = size || 60
      if (bot && bot.avatarDataUrl) {
        return h(
          'div',
          { className: 'eb-avatar-wrap' },
          h('img', {
            src: bot.avatarDataUrl,
            alt: bot.name || 'Bot avatar',
            className: 'eb-avatar-img',
            style: { width: sz, height: sz, borderRadius: Math.round(sz * 0.26) },
          }),
          online ? h('span', { className: 'eb-avatar-online' }) : null,
        )
      }
      return h(
        'div',
        { className: 'eb-avatar-wrap' },
        h(
          'div',
          {
            className: 'eb-badge',
            style: {
              background: (bot && bot.accent) || 'var(--dsw-alias-brand-primary, #4d6bfe)',
              width: sz,
              height: sz,
              fontSize: Math.round(sz * 0.34),
              borderRadius: Math.round(sz * 0.26),
            },
          },
          initialsOf(bot && bot.name),
        ),
        online ? h('span', { className: 'eb-avatar-online' }) : null,
      )
    }

    function InspectorModal({ bot, initialTab, onClose, onChat, onEdit, onValidate }) {
      const [tab, setTab] = React.useState(initialTab || 'overview')
      const [validating, setValidating] = React.useState(false)
      const [valResult, setValResult] = React.useState(null)
      const [valError, setValError] = React.useState('')
      if (!bot) return null

      const skills = Array.isArray(bot.skills) ? bot.skills : []
      const toolkits = Array.isArray(bot.toolkits) ? bot.toolkits : []
      const workflows = Array.isArray(bot.workflows) ? bot.workflows : []
      const perms = (bot.permissions && typeof bot.permissions === 'object' ? bot.permissions : {}) || {}
      const confirmList = Array.isArray(perms.requireConfirmFor) ? perms.requireConfirmFor : []
      const composioSources = Array.isArray(bot.composioSources) ? bot.composioSources : []
      const activeSkill = tab.startsWith('skill:')
        ? skills.find((s) => s.name === tab.slice(6))
        : null

      const runValidationNow = async () => {
        if (!onValidate) return
        setValidating(true)
        setValError('')
        try {
          const res = await onValidate(bot.id)
          setValResult(res)
        } catch (err) {
          setValError(err instanceof Error ? err.message : String(err))
        } finally {
          setValidating(false)
        }
      }

      return h(
        'div',
        {
          className: 'eb-backdrop',
          onClick: (e) => {
            if (e.target === e.currentTarget) onClose()
          },
        },
        h(
          'div',
          { className: 'eb-modal' },
          h(
            'div',
            { className: 'eb-modal-head' },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 } },
              h(BotAvatar, { bot, size: 46, online: true }),
              h(
                'div',
                { style: { minWidth: 0 } },
                h('div', { style: { fontWeight: 650, fontSize: 15 } }, bot.name),
                h(
                  'div',
                  { className: 'eb-sub-meta' },
                  (bot.presetId || 'bot-' + bot.id) + ' · ' + permissionLabel(perms.mode) + ' · 350k auto-compact',
                ),
              ),
            ),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Close'),
          ),
          h(
            'div',
            { className: 'eb-tabs' },
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'overview' ? ' eb-tab-active' : ''),
                onClick: () => setTab('overview'),
              },
              'Overview',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'validation' ? ' eb-tab-active' : ''),
                onClick: () => setTab('validation'),
              },
              'Rules & Validation',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'toolkits' ? ' eb-tab-active' : ''),
                onClick: () => setTab('toolkits'),
              },
              'Toolkits (' + toolkits.length + ')',
            ),
            ...skills.map((s) =>
              h(
                'button',
                {
                  key: s.name,
                  type: 'button',
                  className: 'eb-tab' + (tab === 'skill:' + s.name ? ' eb-tab-active' : ''),
                  onClick: () => setTab('skill:' + s.name),
                },
                s.name,
              ),
            ),
          ),
          h(
            'div',
            { className: 'eb-modal-body' },
            tab === 'overview'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                  bot.tagline
                    ? h('p', { style: { margin: 0, fontSize: 14, fontWeight: 600 } }, bot.tagline)
                    : null,
                  bot.description
                    ? h('p', { className: 'eb-desc', style: { margin: 0 } }, bot.description)
                    : null,
                  workflows.length > 0
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Attached Mind-Map Workflows'),
                        h(
                          'div',
                          { className: 'eb-chip-row' },
                          workflows.map((wf) => h('span', { key: wf, className: 'eb-wf-chip' }, wf)),
                        ),
                      )
                    : null,
                  bot.workflow
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'How It Works'),
                        h('pre', { className: 'eb-pre' }, bot.workflow),
                      )
                    : null,
                  bot.communicationStyle
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'How It Talks'),
                        h('pre', { className: 'eb-pre' }, bot.communicationStyle),
                      )
                    : null,
                  h(
                    'div',
                    null,
                    h('div', { className: 'eb-section-label' }, 'Permissions'),
                    h(
                      'div',
                      { className: 'eb-tk-card' },
                      h('div', { style: { fontWeight: 600, fontSize: 13 } }, 'Mode: ' + permissionLabel(perms.mode)),
                      confirmList.length > 0
                        ? h('div', { className: 'eb-desc' }, 'Always confirm before: ' + confirmList.join(', '))
                        : null,
                      perms.rules ? h('div', { className: 'eb-desc' }, perms.rules) : null,
                    ),
                  ),
                  composioSources.length > 0
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Baked from Composio (Pulled Once)'),
                        h(
                          'div',
                          { className: 'eb-chip-row' },
                          composioSources.map((src) =>
                            h('span', { key: src.slug, className: 'eb-pill-meta' }, src.title || src.slug),
                          ),
                        ),
                      )
                    : null,
                  bot.instructions
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Extra Instructions'),
                        h('pre', { className: 'eb-pre' }, bot.instructions),
                      )
                    : null,
                )
              : null,
            tab === 'validation'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                    h(
                      'div',
                      null,
                      h('div', { style: { fontWeight: 650, fontSize: 14 } }, 'Hard Rules & Zero-Hallucination Check'),
                      h('div', { className: 'eb-desc' }, 'Verifies skills, rules.json, references, workflows, secrets, and runs validator scripts.'),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn eb-btn-primary eb-btn-sm',
                        disabled: validating,
                        onClick: runValidationNow,
                      },
                      validating ? 'Validating...' : 'Run Validation',
                    ),
                  ),
                  valError ? h('div', { className: 'eb-error', style: { marginBottom: 0 } }, valError) : null,
                  valResult
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        h(
                          'div',
                          {
                            className: 'eb-val-row ' + (valResult.ok ? 'eb-val-pass' : 'eb-val-fail'),
                            style: { fontWeight: 650 },
                          },
                          h('span', null, valResult.ok ? 'ALL CHECKS PASSED' : 'VALIDATION FAILED'),
                          h('span', null, valResult.summary),
                        ),
                        ...(valResult.checks || []).map((c, idx) =>
                          h(
                            'div',
                            {
                              key: idx,
                              className: 'eb-val-row ' + (c.ok ? 'eb-val-pass' : 'eb-val-fail'),
                            },
                            h(
                              'div',
                              null,
                              h('strong', null, (c.ok ? 'PASS' : 'FAIL') + ' · ' + c.name),
                              h('div', { className: 'eb-desc' }, c.detail),
                            ),
                            h('span', { className: 'eb-pill-meta' }, c.source || 'check'),
                          ),
                        ),
                      )
                    : null,
                  h('div', { className: 'eb-section-label', style: { marginTop: 4 } }, 'Enforced Skill Contracts'),
                  skills.map((s) =>
                    h(
                      'div',
                      { key: s.name, className: 'eb-tk-card' },
                      h(
                        'div',
                        { className: 'eb-tk-card-top' },
                        s.hardEnforced ? h(ShieldIcon) : null,
                        h('span', null, s.name),
                        h('span', { className: 'eb-pill-meta' }, s.hardEnforced ? 'Hard-Enforced' : 'SOP Only'),
                      ),
                      s.references && s.references.length
                        ? h('div', { className: 'eb-tk-tools' }, 'References: ' + s.references.join(', '))
                        : null,
                      s.validators && s.validators.length
                        ? h('div', { className: 'eb-tk-tools' }, 'Validators: ' + s.validators.join(', '))
                        : null,
                      s.rules && Array.isArray(s.rules.bannedPatterns) && s.rules.bannedPatterns.length
                        ? h('div', { className: 'eb-tk-tools' }, 'Blocked rules: ' + s.rules.bannedPatterns.length)
                        : null,
                    ),
                  ),
                )
              : null,
            tab === 'toolkits'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                  toolkits.length === 0
                    ? h('div', { className: 'eb-desc' }, 'No toolkits declared.')
                    : toolkits.map((tk) =>
                        h(
                          'div',
                          { key: tk.id, className: 'eb-tk-card' },
                          h(
                            'div',
                            { className: 'eb-tk-card-top' },
                            h('span', { className: 'eb-tk-kind eb-kind-' + (tk.kind || 'tool') }, kindLabel(tk.kind)),
                            h('span', null, tk.label),
                            tk.mcpServer ? h('span', { className: 'eb-pill-meta' }, 'server: ' + tk.mcpServer) : null,
                          ),
                          tk.description ? h('div', { className: 'eb-desc' }, tk.description) : null,
                          h(
                            'div',
                            { className: 'eb-tk-tools' },
                            'Tools: ' + ((tk.tools || []).join(', ') || 'general'),
                          ),
                        ),
                      ),
                )
              : null,
            activeSkill
              ? h(
                  'div',
                  null,
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 } },
                    h(
                      'span',
                      { className: 'eb-pill-meta' },
                      activeSkill.fromComposio ? 'Baked from Composio' : 'Source: ' + activeSkill.source,
                    ),
                    activeSkill.hardEnforced
                      ? h('span', { className: 'eb-pill-meta', style: { color: '#059669' } }, 'Hard-Enforced')
                      : null,
                    activeSkill.path ? h('span', { className: 'eb-pill-meta' }, activeSkill.path) : null,
                  ),
                  activeSkill.description
                    ? h('p', { className: 'eb-desc', style: { marginBottom: 12 } }, activeSkill.description)
                    : null,
                  h(
                    'pre',
                    { className: 'eb-pre' },
                    activeSkill.found
                      ? activeSkill.content || '(Empty SKILL.md)'
                      : 'SKILL.md was not found in bot-owned, plugin, bundle, or workspace skill folders.',
                  ),
                  activeSkill.hasRules && activeSkill.rules
                    ? h(
                        'div',
                        { style: { marginTop: 12 } },
                        h('div', { className: 'eb-section-label' }, 'rules.json (Machine-Enforced)'),
                        h('pre', { className: 'eb-pre' }, JSON.stringify(activeSkill.rules, null, 2)),
                      )
                    : null,
                )
              : null,
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('button', { type: 'button', className: 'eb-btn', onClick: onClose }, 'Close'),
            h('button', { type: 'button', className: 'eb-btn', onClick: () => onEdit(bot) }, 'Edit'),
            h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: () => onChat(bot) }, 'Chat'),
          ),
        ),
      )
    }

    function BotFormModal({ mode, initialBot, availableSkills, availableWorkflows, presetAvatars, onClose, onSave, onRpc, onStartAiPortrait }) {
      const isEdit = mode === 'edit' && Boolean(initialBot)
      const initPerms = (isEdit && initialBot.permissions) || {}
      const [name, setName] = React.useState(isEdit ? initialBot.name || '' : '')
      const [tagline, setTagline] = React.useState(isEdit ? initialBot.tagline || '' : '')
      const [description, setDescription] = React.useState(isEdit ? initialBot.description || '' : '')
      const [accent, setAccent] = React.useState((isEdit && initialBot.accent) || ACCENT_PRESETS[0])
      const [avatarChoice, setAvatarChoice] = React.useState(
        (isEdit && initialBot.avatar) || (presetAvatars && presetAvatars[0] ? presetAvatars[0].id : 'preset:builder'),
      )
      const [customAvatarDataUrl, setCustomAvatarDataUrl] = React.useState('')
      const [studioOpen, setStudioOpen] = React.useState(false)
      const [portraitIdea, setPortraitIdea] = React.useState('')
      const [studioBusy, setStudioBusy] = React.useState('')
      const [studioNotice, setStudioNotice] = React.useState('')
      const [studioErr, setStudioErr] = React.useState('')
      const [workflow, setWorkflow] = React.useState(isEdit ? initialBot.workflow || '' : '')
      const [selectedWorkflows, setSelectedWorkflows] = React.useState(
        isEdit && Array.isArray(initialBot.workflows) ? initialBot.workflows : [],
      )
      const [communicationStyle, setCommunicationStyle] = React.useState(
        isEdit ? initialBot.communicationStyle || '' : 'Short, clear plain English. Ask before risky actions.',
      )
      const [permMode, setPermMode] = React.useState(initPerms.mode || 'workspace-write')
      const [confirmFor, setConfirmFor] = React.useState(
        Array.isArray(initPerms.requireConfirmFor)
          ? initPerms.requireConfirmFor.join(', ')
          : 'spending money, sending messages, deleting files, publishing live',
      )
      const [permRules, setPermRules] = React.useState(initPerms.rules || '')
      const [instructions, setInstructions] = React.useState(isEdit ? initialBot.instructions || '' : '')
      const [selectedSkills, setSelectedSkills] = React.useState(
        isEdit && Array.isArray(initialBot.skills) ? initialBot.skills.map((s) => s.name) : [],
      )
      const [selectedToolkits, setSelectedToolkits] = React.useState(
        isEdit && Array.isArray(initialBot.toolkits)
          ? initialBot.toolkits.map((t) => t.id)
          : ['composio', 'filesystem'],
      )
      const [starterSkillName, setStarterSkillName] = React.useState('')
      const [starterSkillDesc, setStarterSkillDesc] = React.useState('')
      const [starterSkillBody, setStarterSkillBody] = React.useState('')
      const [saving, setSaving] = React.useState(false)
      const [err, setErr] = React.useState('')

      const toggleItem = (list, setList, value) => {
        if (list.includes(value)) setList(list.filter((x) => x !== value))
        else setList([...list, value])
      }

      const selectedPresetObj = Array.isArray(presetAvatars)
        ? presetAvatars.find((av) => av.id === avatarChoice)
        : null
      const previewAvatarUrl =
        customAvatarDataUrl ||
        (selectedPresetObj && selectedPresetObj.dataUrl) ||
        (isEdit && initialBot.avatarDataUrl) ||
        ''

      const buildLocalPrompt = () => {
        const subject = portraitIdea.trim() || [name.trim() || 'specialist bot', tagline.trim()].filter(Boolean).join(', ')
        return (
          'Minimalist stylized 3D GrokBot-inspired mascot avatar portrait, square 1:1 profile framing, zero text, zero letters, zero logos, zero watermarks. ' +
          'Subject: a cute, sleek tactile matte-vinyl 3D mascot droid representing "' + subject + '", primary color accent ' + (accent || '#5B6CFF') + ', distinct iconic silhouette centered with generous breathing room, smooth glossy dark visor face displaying two expressive glowing white capsule eyes. ' +
          'Background: clean soft pastel studio radial gradient matching the primary accent color. ' +
          'Style: Apple hardware toy studio render, soft diffused lighting, ultra crisp and readable at 48px thumbnail size.'
        )
      }

      const handleCopyAndOpenFlow = async () => {
        setStudioBusy('open')
        setStudioErr('')
        setStudioNotice('')
        try {
          const res = await onRpc('openPortraitStudio', {
            name: name.trim(),
            tagline: tagline.trim(),
            accent,
            customIdea: portraitIdea.trim(),
          })
          if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Could not open Google Flow')
          const promptText = res.value.prompt || buildLocalPrompt()
          if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(promptText).catch(() => {})
          }
          setStudioNotice('Prompt copied and Google Flow opened. Generate in Nano Banana 3 (1:1), click Download, then click Import Latest Download.')
        } catch (error) {
          setStudioErr(error instanceof Error ? error.message : String(error))
        } finally {
          setStudioBusy('')
        }
      }

      const handleImportLatest = async () => {
        setStudioBusy('import')
        setStudioErr('')
        setStudioNotice('')
        try {
          const res = await onRpc('importLatestDownload', { maxAgeMinutes: 60 })
          if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'No recent download found')
          setCustomAvatarDataUrl(res.value.dataUrl)
          setStudioNotice('Imported "' + res.value.filename + '" (resized to 256x256). Click Save Changes to apply.')
        } catch (error) {
          setStudioErr(error instanceof Error ? error.message : String(error))
        } finally {
          setStudioBusy('')
        }
      }

      const handleSubmit = async (e) => {
        e.preventDefault()
        if (!name.trim()) {
          setErr('Bot name is required.')
          return
        }
        setSaving(true)
        setErr('')
        try {
          const payload = {
            name: name.trim(),
            tagline: tagline.trim() || 'Specialist assistant bot',
            description: description.trim(),
            accent,
            avatar: customAvatarDataUrl ? undefined : avatarChoice,
            ...(customAvatarDataUrl ? { avatarDataUrl: customAvatarDataUrl } : {}),
            workflow: workflow.trim(),
            workflows: selectedWorkflows,
            communicationStyle: communicationStyle.trim(),
            permissions: {
              mode: permMode,
              requireConfirmFor: confirmFor
                .split(/[\n,]/)
                .map((x) => x.trim())
                .filter(Boolean),
              rules: permRules.trim(),
            },
            agentPreset: 'standard',
            instructions: instructions.trim(),
            skills: selectedSkills,
            toolkits: PRESET_TOOLKITS.filter((tk) => selectedToolkits.includes(tk.id)),
          }
          if (!isEdit && starterSkillName.trim()) {
            payload.starterSkill = {
              name: starterSkillName.trim(),
              description: starterSkillDesc.trim() || ('Playbook for ' + name.trim()),
              body: starterSkillBody.trim() || '# Playbook\n\nAdd steps and checks here.',
            }
          }
          await onSave(payload, isEdit ? initialBot.id : null)
          onClose()
        } catch (error) {
          setErr(error instanceof Error ? error.message : String(error))
        } finally {
          setSaving(false)
        }
      }

      return h(
        'div',
        {
          className: 'eb-backdrop',
          onClick: (e) => {
            if (e.target === e.currentTarget) onClose()
          },
        },
        h(
          'form',
          { className: 'eb-modal', onSubmit: handleSubmit },
          h(
            'div',
            { className: 'eb-modal-head' },
            h('div', { style: { fontWeight: 650, fontSize: 16 } }, isEdit ? 'Edit Bot' : 'Quick Create Bot'),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Close'),
          ),
          h(
            'div',
            { className: 'eb-modal-body' },
            err ? h('div', { className: 'eb-error' }, err) : null,
            presetAvatars && presetAvatars.length > 0
              ? h(
                  'div',
                  { className: 'eb-field' },
                  h('label', null, 'Bot Character Picture'),
                  h(
                    'div',
                    { className: 'eb-avatar-grid' },
                    presetAvatars.map((av) =>
                      h(
                        'button',
                        {
                          key: av.id,
                          type: 'button',
                          className:
                            'eb-avatar-opt' +
                            (!customAvatarDataUrl && avatarChoice === av.id ? ' eb-avatar-opt-active' : ''),
                          onClick: () => {
                            setCustomAvatarDataUrl('')
                            setAvatarChoice(av.id)
                          },
                        },
                        h('img', { src: av.dataUrl, alt: av.label }),
                        h('span', null, av.label),
                      ),
                    ),
                    h(
                      'label',
                      { className: 'eb-btn eb-btn-sm', style: { cursor: 'pointer', marginLeft: 4 } },
                      customAvatarDataUrl ? 'Uploaded' : 'Upload Custom',
                      h('input', {
                        type: 'file',
                        accept: 'image/png,image/jpeg,image/webp',
                        style: { display: 'none' },
                        onChange: (e) => {
                          const file = e.target.files && e.target.files[0]
                          if (!file) return
                          const reader = new FileReader()
                          reader.onload = () => {
                            const img = new Image()
                            img.onload = () => {
                              const canvas = document.createElement('canvas')
                              canvas.width = 256
                              canvas.height = 256
                              const ctx2d = canvas.getContext('2d')
                              const scale = Math.max(256 / img.width, 256 / img.height)
                              const w = img.width * scale
                              const hgt = img.height * scale
                              ctx2d.drawImage(img, (256 - w) / 2, (256 - hgt) / 2, w, hgt)
                              setCustomAvatarDataUrl(canvas.toDataURL('image/png'))
                            }
                            img.src = String(reader.result || '')
                          }
                          reader.readAsDataURL(file)
                        },
                      }),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn eb-btn-sm' + (studioOpen ? ' eb-btn-primary' : ''),
                        onClick: () => setStudioOpen(!studioOpen),
                      },
                      'Generate Portrait',
                    ),
                  ),
                  studioOpen
                    ? h(
                        'div',
                        { className: 'eb-studio-box' },
                        h(
                          'div',
                          { className: 'eb-studio-head' },
                          previewAvatarUrl
                            ? h('img', { src: previewAvatarUrl, alt: 'Portrait preview', className: 'eb-studio-preview' })
                            : h('div', { className: 'eb-studio-preview' }),
                          h(
                            'div',
                            { style: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 } },
                            h('div', { style: { fontWeight: 650, fontSize: 12.5 } }, 'Custom Portrait Studio (Google Flow Nano Banana 3)'),
                            h('input', {
                              className: 'eb-input',
                              placeholder: 'Describe mascot (e.g. sleek indigo owl droid with tiny glasses)',
                              value: portraitIdea,
                              onChange: (e) => setPortraitIdea(e.target.value),
                            }),
                          ),
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } },
                          onStartAiPortrait
                            ? h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'eb-btn eb-btn-primary eb-btn-sm',
                                  onClick: () => {
                                    onStartAiPortrait({
                                      botId: isEdit ? initialBot.id : '',
                                      botName: name.trim() || 'New Bot',
                                      prompt: buildLocalPrompt(),
                                    })
                                    onClose()
                                  },
                                },
                                'Generate with AI',
                              )
                            : null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'eb-btn eb-btn-sm',
                              disabled: Boolean(studioBusy),
                              onClick: handleCopyAndOpenFlow,
                            },
                            studioBusy === 'open' ? 'Opening...' : 'Copy Prompt & Open Flow',
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'eb-btn eb-btn-sm',
                              disabled: Boolean(studioBusy),
                              onClick: handleImportLatest,
                            },
                            studioBusy === 'import' ? 'Importing...' : 'Import Latest Download',
                          ),
                        ),
                        studioNotice ? h('div', { className: 'eb-studio-notice' }, studioNotice) : null,
                        studioErr ? h('div', { className: 'eb-studio-err' }, studioErr) : null,
                      )
                    : null,
                )
              : null,
            h(
              'div',
              { className: 'eb-row-2' },
              h(
                'div',
                { className: 'eb-field' },
                h('label', null, 'Bot Name'),
                h('input', {
                  className: 'eb-input',
                  placeholder: 'e.g. Research Assistant, Ad Strategist',
                  value: name,
                  onChange: (e) => setName(e.target.value),
                  required: true,
                }),
              ),
              h(
                'div',
                { className: 'eb-field' },
                h('label', null, 'Badge Color'),
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6 } },
                  ACCENT_PRESETS.map((col) =>
                    h('button', {
                      key: col,
                      type: 'button',
                      title: col,
                      onClick: () => setAccent(col),
                      style: {
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        border: accent === col ? '2px solid var(--dsw-alias-label-primary, #111827)' : '2px solid transparent',
                        background: col,
                        cursor: 'pointer',
                      },
                    }),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, '1-Line Tagline'),
              h('input', {
                className: 'eb-input',
                placeholder: 'What does this bot do best?',
                value: tagline,
                onChange: (e) => setTagline(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'How It Works (Workflow)'),
              h('textarea', {
                className: 'eb-textarea',
                rows: 3,
                placeholder: '1. Gather facts first. 2. Follow baked-in skills. 3. Verify output before replying...',
                value: workflow,
                onChange: (e) => setWorkflow(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'How It Talks (Communication Style)'),
              h('textarea', {
                className: 'eb-textarea',
                rows: 2,
                placeholder: 'Tone, brevity, formatting preferences...',
                value: communicationStyle,
                onChange: (e) => setCommunicationStyle(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'eb-row-2' },
              h(
                'div',
                { className: 'eb-field' },
                h('label', null, 'Permission Mode'),
                h(
                  'select',
                  {
                    className: 'eb-select',
                    value: permMode,
                    onChange: (e) => setPermMode(e.target.value),
                  },
                  h('option', { value: 'read-only' }, 'Read Only (Safest)'),
                  h('option', { value: 'workspace-write' }, 'Workspace Write (Recommended)'),
                  h('option', { value: 'full-with-confirm' }, 'Full Access + Confirm Gates'),
                ),
              ),
              h(
                'div',
                { className: 'eb-field' },
                h('label', null, 'Always Confirm Before'),
                h('input', {
                  className: 'eb-input',
                  placeholder: 'spending money, sending emails, deleting files',
                  value: confirmFor,
                  onChange: (e) => setConfirmFor(e.target.value),
                }),
              ),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'Extra Permission Rules (optional)'),
              h('input', {
                className: 'eb-input',
                placeholder: 'e.g. Never touch live storefronts or print API keys.',
                value: permRules,
                onChange: (e) => setPermRules(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'Extra Instructions (optional)'),
              h('textarea', {
                className: 'eb-textarea',
                rows: 2,
                placeholder: 'Any extra context loaded into this dedicated bot chat...',
                value: instructions,
                onChange: (e) => setInstructions(e.target.value),
              }),
            ),
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'Attach Skills'),
              availableSkills.length === 0
                ? h('div', { className: 'eb-desc' }, 'No shared skills found yet.')
                : h(
                    'div',
                    { className: 'eb-check-grid' },
                    availableSkills.map((sk) =>
                      h(
                        'label',
                        { key: sk.name, className: 'eb-check-item' },
                        h('input', {
                          type: 'checkbox',
                          checked: selectedSkills.includes(sk.name),
                          onChange: () => toggleItem(selectedSkills, setSelectedSkills, sk.name),
                        }),
                        h(
                          'div',
                          null,
                          h('div', { style: { fontWeight: 600 } }, sk.name),
                          h('div', { className: 'eb-tk-tools' }, sk.source),
                        ),
                      ),
                    ),
                  ),
            ),
            !isEdit
              ? h(
                  'div',
                  { className: 'eb-field' },
                  h('label', null, 'Create New Bot-Owned Skill (optional)'),
                  h(
                    'div',
                    { className: 'eb-row-2' },
                    h('input', {
                      className: 'eb-input',
                      placeholder: 'Skill slug (e.g. weekly-review)',
                      value: starterSkillName,
                      onChange: (e) => setStarterSkillName(e.target.value),
                    }),
                    h('input', {
                      className: 'eb-input',
                      placeholder: '1-line skill description',
                      value: starterSkillDesc,
                      onChange: (e) => setStarterSkillDesc(e.target.value),
                    }),
                  ),
                  starterSkillName.trim()
                    ? h('textarea', {
                        className: 'eb-textarea',
                        rows: 3,
                        placeholder: 'Starter SKILL.md instructions...',
                        value: starterSkillBody,
                        onChange: (e) => setStarterSkillBody(e.target.value),
                      })
                    : null,
                )
              : null,
            availableWorkflows && availableWorkflows.length > 0
              ? h(
                  'div',
                  { className: 'eb-field' },
                  h('label', null, 'Attach Mind-Map Workflows'),
                  h(
                    'div',
                    { className: 'eb-check-grid' },
                    availableWorkflows.map((wf) =>
                      h(
                        'label',
                        { key: wf.id, className: 'eb-check-item' },
                        h('input', {
                          type: 'checkbox',
                          checked: selectedWorkflows.includes(wf.id),
                          onChange: () => toggleItem(selectedWorkflows, setSelectedWorkflows, wf.id),
                        }),
                        h(
                          'div',
                          null,
                          h('div', { style: { fontWeight: 600 } }, wf.name),
                          h('div', { className: 'eb-tk-tools' }, wf.nodeCount + ' nodes'),
                        ),
                      ),
                    ),
                  ),
                )
              : null,
            h(
              'div',
              { className: 'eb-field' },
              h('label', null, 'Toolkits'),
              h(
                'div',
                { className: 'eb-check-grid' },
                PRESET_TOOLKITS.map((tk) =>
                  h(
                    'label',
                    { key: tk.id, className: 'eb-check-item' },
                    h('input', {
                      type: 'checkbox',
                      checked: selectedToolkits.includes(tk.id),
                      onChange: () => toggleItem(selectedToolkits, setSelectedToolkits, tk.id),
                    }),
                    h(
                      'div',
                      null,
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 } },
                        h('span', { className: 'eb-tk-kind eb-kind-' + tk.kind }, kindLabel(tk.kind)),
                        tk.label,
                      ),
                      h('div', { className: 'eb-tk-tools' }, tk.tools.join(', ')),
                    ),
                  ),
                ),
              ),
            ),
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('button', { type: 'button', className: 'eb-btn', onClick: onClose }, 'Cancel'),
            h(
              'button',
              { type: 'submit', className: 'eb-btn eb-btn-primary', disabled: saving },
              saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Bot',
            ),
          ),
        ),
      )
    }

    function createBotsPage(ctx) {
      return function BotsPage() {
        const [bots, setBots] = React.useState([])
        const [availableSkills, setAvailableSkills] = React.useState([])
        const [presetAvatars, setPresetAvatars] = React.useState([])
        const [availableWorkflows, setAvailableWorkflows] = React.useState([])
        const [readiness, setReadiness] = React.useState(null)
        const [hideReadiness, setHideReadiness] = React.useState(() => {
          try {
            return typeof localStorage !== 'undefined' && localStorage.getItem('eb-hide-readiness') === '1'
          } catch {
            return false
          }
        })
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [query, setQuery] = React.useState('')
        const [inspector, setInspector] = React.useState(null)
        const [formModal, setFormModal] = React.useState(null)
        const [confirmDeleteId, setConfirmDeleteId] = React.useState(null)

        const loadBots = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const [res, readyRes, wfRes] = await Promise.all([
              ctx.connection.rpc.call('/ecom-bots', 'list', {}),
              ctx.connection.rpc.call('/ecom-bots', 'readiness', {}).catch(() => null),
              ctx.connection.rpc.call('/ecom-workflows', 'list', {}).catch(() => null),
            ])
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load bots')
            }
            setBots(Array.isArray(res.value.bots) ? res.value.bots : [])
            setAvailableSkills(Array.isArray(res.value.availableSkills) ? res.value.availableSkills : [])
            setPresetAvatars(Array.isArray(res.value.presetAvatars) ? res.value.presetAvatars : [])
            if (readyRes && readyRes.ok) setReadiness(readyRes.value)
            if (wfRes && wfRes.ok && Array.isArray(wfRes.value.workflows)) {
              setAvailableWorkflows(wfRes.value.workflows)
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        const handleValidateBot = async (botId) => {
          const res = await ctx.connection.rpc.call('/ecom-bots', 'validate', { botId })
          if (!res || !res.ok) {
            throw new Error((res && res.error && res.error.message) || 'Validation failed')
          }
          return res.value
        }

        const toggleHideReadiness = (hide) => {
          setHideReadiness(hide)
          try {
            if (typeof localStorage !== 'undefined') {
              if (hide) localStorage.setItem('eb-hide-readiness', '1')
              else localStorage.removeItem('eb-hide-readiness')
            }
          } catch {
            // ignore storage errors
          }
        }

        React.useEffect(() => {
          loadBots()
          const off =
            typeof ctx.on === 'function' ? ctx.on('connection/reset', () => loadBots()) : null
          return () => {
            if (typeof off === 'function') off()
          }
        }, [loadBots])

        const openInspector = async (botId, initialTab) => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-bots', 'get', { botId })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to inspect bot')
            return
          }
          setInspector({ bot: res.value, initialTab: initialTab || 'overview' })
        }

        const openEditor = async (bot) => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-bots', 'get', { botId: bot.id })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to load bot for editing')
            return
          }
          setInspector(null)
          setFormModal({ mode: 'edit', bot: res.value })
        }

        const handleChat = (bot) => {
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: bot.presetId || ('bot-' + bot.id),
          })
          setInspector(null)
        }

        const handleBuildWithGrillMe = () => {
          const builder = bots.find((b) => b.id === 'harness-builder')
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: (builder && builder.presetId) || 'bot-harness-builder',
            prompt:
              'Let us build a new specialist bot together. Run the fast 5-question Grill Me interview (role & name, pull Composio skills once, how it works & toolkits, how it talks, and permission rules) and build the bot for me.',
            whenDraftExists: 'append',
          })
        }

        const handleStartAiPortrait = ({ botId, botName, prompt }) => {
          const builder = bots.find((b) => b.id === 'harness-builder')
          const targetNote = botId ? 'bot "' + botId + '"' : 'the new bot "' + botName + '"'
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: (builder && builder.presetId) || 'bot-harness-builder',
            prompt:
              'Generate a custom GrokBot-style mascot portrait for ' + targetNote + ' using Google Flow (Nano Banana 3, 1:1 Profile, x1 output, 2K), download it, and attach it with `bot_set_avatar` (`importLatestDownload: true`).\n\nPrompt to use:\n' +
              prompt,
            whenDraftExists: 'append',
          })
        }

        const handleBotsRpcCall = (endpoint, payload) =>
          ctx.connection.rpc.call('/ecom-bots', endpoint, payload)

        const handleSaveBot = async (payload, botId) => {
          const endpoint = botId ? 'update' : 'create'
          const body = botId ? { botId, patch: payload } : payload
          const res = await ctx.connection.rpc.call('/ecom-bots', endpoint, body)
          if (!res || !res.ok) {
            throw new Error((res && res.error && res.error.message) || 'Failed to save bot')
          }
          await loadBots()
        }

        const handleDelete = async (botId) => {
          const res = await ctx.connection.rpc.call('/ecom-bots', 'delete', { botId })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to delete bot')
            return
          }
          setConfirmDeleteId(null)
          await loadBots()
        }

        const q = query.trim().toLowerCase()
        const filtered = q
          ? bots.filter((b) => {
              const hay = [
                b.name,
                b.id,
                b.tagline,
                b.description,
                b.workflow,
                b.communicationStyle,
                ...(b.skills || []).map((s) => s.name),
                ...(b.toolkits || []).map((t) => t.label),
              ]
                .join(' ')
                .toLowerCase()
              return hay.includes(q)
            })
          : bots

        return h(
          'div',
          { className: 'eb-page' },
          h(
            'div',
            { className: 'eb-wrap' },
            h(
              'div',
              { className: 'eb-header' },
              h(
                'div',
                null,
                h('h1', { className: 'eb-title' }, 'Bots'),
                h('p', { className: 'eb-subtitle' }, 'Dedicated bot chats with baked-in skills, tone, permissions, and 350k smart memory.'),
              ),
              h(
                'div',
                { className: 'eb-controls' },
                h('input', {
                  className: 'eb-input eb-search',
                  placeholder: 'Search bots or skills...',
                  value: query,
                  onChange: (e) => setQuery(e.target.value),
                }),
                h('button', { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => setFormModal({ mode: 'create', bot: null }) }, '+ Quick Create'),
                h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: handleBuildWithGrillMe }, '+ Build with Grill Me'),
              ),
            ),
            error ? h('div', { className: 'eb-error' }, error) : null,
            readiness && !hideReadiness
              ? h(
                  'div',
                  { className: 'eb-readiness' },
                  h(
                    'div',
                    { className: 'eb-readiness-top' },
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
                      h('strong', { style: { fontSize: 13 } }, 'Setup Readiness'),
                      h(
                        'span',
                        { className: 'eb-pill-meta' },
                        readiness.readyCount + ' / ' + readiness.total + ' Ready',
                      ),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn eb-btn-quiet eb-btn-sm',
                        onClick: () => toggleHideReadiness(true),
                      },
                      'Hide',
                    ),
                  ),
                  h(
                    'div',
                    { className: 'eb-readiness-track' },
                    h('div', {
                      className: 'eb-readiness-fill',
                      style: {
                        width: Math.round((readiness.readyCount / Math.max(1, readiness.total)) * 100) + '%',
                      },
                    }),
                  ),
                  h(
                    'div',
                    { className: 'eb-chip-row' },
                    (readiness.items || []).map((item) =>
                      h(
                        'span',
                        {
                          key: item.id,
                          className: 'eb-ready-pill' + (item.ready ? ' eb-ready-ok' : ''),
                          title: item.hint,
                        },
                        h('span', {
                          className: 'eb-dot',
                          style: { background: item.ready ? '#059669' : '#9ca3af' },
                        }),
                        item.label,
                      ),
                    ),
                  ),
                )
              : null,
            loading
              ? h('div', { className: 'eb-empty' }, 'Loading bots...')
              : filtered.length === 0
                ? h(
                    'div',
                    { className: 'eb-empty' },
                    bots.length === 0
                      ? 'No bots yet. Click "+ Build with Grill Me" to build your first bot in 60 seconds.'
                      : 'No bots match your search.',
                  )
                : h(
                    'div',
                    { className: 'eb-grid' },
                    filtered.map((bot) => {
                      const skills = Array.isArray(bot.skills) ? bot.skills : []
                      const toolkits = Array.isArray(bot.toolkits) ? bot.toolkits : []
                      const perms = (bot.permissions && typeof bot.permissions === 'object' ? bot.permissions : {}) || {}
                      return h(
                        'div',
                        { key: bot.id, className: 'eb-card' },
                        h(
                          'div',
                          {
                            className: 'eb-card-hero',
                            style: {
                              background:
                                'linear-gradient(135deg, ' +
                                (bot.accent || '#6366f1') +
                                '1F 0%, transparent 72%)',
                            },
                          },
                          h(BotAvatar, { bot, size: 62, online: true }),
                          h(
                            'div',
                            { className: 'eb-card-meta' },
                            h('h2', { className: 'eb-card-title' }, bot.name),
                            bot.tagline ? h('p', { className: 'eb-card-tagline' }, bot.tagline) : null,
                            h(
                              'div',
                              { className: 'eb-sub-meta', style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 5 } },
                              h('span', { className: 'eb-dot', style: { background: permissionColor(perms.mode) } }),
                              h('span', null, permissionLabel(perms.mode)),
                              h('span', null, '· 350k'),
                            ),
                          ),
                        ),
                        h(
                          'div',
                          { className: 'eb-card-body' },
                          h(
                            'div',
                            null,
                            h('div', { className: 'eb-section-label' }, 'Baked-In Skills'),
                          skills.length === 0
                            ? h('span', { className: 'eb-tk-tools' }, 'None attached')
                            : h(
                                'div',
                                { className: 'eb-chip-row' },
                                skills.map((sk) =>
                                  h(
                                    'button',
                                    {
                                      key: sk.name,
                                      type: 'button',
                                      className: 'eb-skill-pill' + (sk.found ? '' : ' eb-skill-missing'),
                                      title: (sk.fromComposio ? '[Composio] ' : '') + (sk.description || sk.name),
                                      onClick: () => openInspector(bot.id, 'skill:' + sk.name),
                                    },
                                    h('span', {
                                      className: 'eb-dot',
                                      style: {
                                        background: !sk.found
                                          ? 'var(--dsw-alias-state-error-primary, #dc2626)'
                                          : sk.fromComposio
                                            ? '#d97706'
                                            : sk.source === 'bot-owned'
                                              ? 'var(--dsw-alias-brand-primary, #4d6bfe)'
                                              : 'var(--dsw-alias-state-success-primary, #10b981)',
                                      },
                                    }),
                                    sk.hardEnforced ? h(ShieldIcon) : null,
                                    sk.name,
                                  ),
                                ),
                              ),
                        ),
                        Array.isArray(bot.workflows) && bot.workflows.length > 0
                          ? h(
                              'div',
                              null,
                              h('div', { className: 'eb-section-label' }, 'Workflows'),
                              h(
                                'div',
                                { className: 'eb-chip-row' },
                                bot.workflows.map((wf) => h('span', { key: wf, className: 'eb-wf-chip' }, wf)),
                              ),
                            )
                          : null,
                        bot.communicationStyle
                          ? h(
                              'div',
                              null,
                              h('div', { className: 'eb-section-label' }, 'Style'),
                              h('div', { className: 'eb-tk-tools' }, bot.communicationStyle),
                            )
                          : null,
                        h(
                          'div',
                          null,
                          h('div', { className: 'eb-section-label' }, 'Toolkits'),
                          toolkits.length === 0
                            ? h('span', { className: 'eb-tk-tools' }, 'None declared')
                            : h(
                                'div',
                                { className: 'eb-chip-row' },
                                toolkits.map((tk) =>
                                  h(
                                    'span',
                                    {
                                      key: tk.id,
                                      className: 'eb-tk-tag',
                                      title: (tk.tools || []).join(', ') || tk.description || tk.label,
                                    },
                                    h('span', { className: 'eb-tk-kind eb-kind-' + (tk.kind || 'tool') }, kindLabel(tk.kind)),
                                    '· ' + tk.label,
                                  ),
                                ),
                              ),
                        ),
                        ),
                        h(
                          'div',
                          { className: 'eb-card-foot' },
                          h('button', { type: 'button', className: 'eb-btn eb-btn-primary eb-btn-sm', onClick: () => handleChat(bot) }, 'Chat'),
                          h('button', { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openEditor(bot) }, 'Edit'),
                          h('button', { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openInspector(bot.id, 'overview') }, 'Inspect'),
                          confirmDeleteId === bot.id
                            ? h(
                                'div',
                                { style: { marginLeft: 'auto', display: 'flex', gap: 6 } },
                                h('button', { type: 'button', className: 'eb-btn eb-btn-danger eb-btn-sm', onClick: () => handleDelete(bot.id) }, 'Confirm'),
                                h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: () => setConfirmDeleteId(null) }, 'Cancel'),
                              )
                            : h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'eb-btn eb-btn-quiet eb-btn-sm',
                                  style: { marginLeft: 'auto' },
                                  onClick: () => setConfirmDeleteId(bot.id),
                                },
                                'Delete',
                              ),
                        ),
                      )
                    }),
                  ),
          ),
          inspector
            ? h(InspectorModal, {
                bot: inspector.bot,
                initialTab: inspector.initialTab,
                onClose: () => setInspector(null),
                onChat: handleChat,
                onEdit: openEditor,
                onValidate: handleValidateBot,
              })
            : null,
          formModal
            ? h(BotFormModal, {
                mode: formModal.mode,
                initialBot: formModal.bot,
                availableSkills,
                availableWorkflows,
                presetAvatars,
                onClose: () => setFormModal(null),
                onSave: handleSaveBot,
                onRpc: handleBotsRpcCall,
                onStartAiPortrait: handleStartAiPortrait,
              })
            : null,
        )
      }
    }

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-bots: styles')
      } else {
        ensureStyles()
      }

      const BotsPage = createBotsPage(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
              },
              BotsPage,
            ),
          ),
        'ecom-bots: main page',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 5,
                label: () => 'Bots',
              },
              BotsIcon,
            ),
          ),
        'ecom-bots: sidebar entry',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
