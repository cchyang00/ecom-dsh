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
    const NODE_W = 228
    const NODE_H = 88

    const NODE_TYPES = [
      { type: 'trigger', label: 'Trigger', category: 'Triggers', color: '#4d6bfe', short: 'T', hint: 'Starting goal, inputs, or schedule' },
      { type: 'bot', label: 'Bot', category: 'Bots & Skills', color: '#6366f1', short: 'B', hint: 'Delegate step to a dedicated bot' },
      { type: 'skill', label: 'Skill', category: 'Bots & Skills', color: '#7c3aed', short: 'S', hint: 'Composio saved skill or local SKILL.md' },
      { type: 'composio', label: 'Composio App', category: 'Apps & Browser', color: '#d97706', short: 'C', hint: 'Shopify, Meta Ads, Gmail, Drive, 500+ apps' },
      { type: 'browser', label: 'Browser', category: 'Apps & Browser', color: '#0284c7', short: 'W', hint: 'Persistent Agent Browser (CDP 9355)' },
      { type: 'computer-use', label: 'Computer Use', category: 'Apps & Browser', color: '#0d9488', short: 'U', hint: 'Desktop window control' },
      { type: 'subagent', label: 'Parallel Subagent', category: 'Flow & Safety', color: '#0ea5e9', short: 'P', hint: 'Parallel helper on a disjoint lane' },
      { type: 'validate', label: 'Validator Gate', category: 'Flow & Safety', color: '#059669', short: 'V', hint: 'Hard mechanical verification check' },
      { type: 'approval', label: 'Human Approval', category: 'Flow & Safety', color: '#e11d48', short: 'A', hint: 'Pause for explicit owner confirmation' },
      { type: 'output', label: 'Output', category: 'Output', color: '#334155', short: 'O', hint: 'Final deliverable and /learn capture' },
    ]
    const TYPE_BY_ID = Object.fromEntries(NODE_TYPES.map((t) => [t.type, t]))
    const PALETTE_CATEGORIES = ['Triggers', 'Bots & Skills', 'Apps & Browser', 'Flow & Safety', 'Output']

    function getNodeMeta(type) {
      return TYPE_BY_ID[type] || TYPE_BY_ID.bot
    }

    const CSS = `
/* Stack + New Session, Bots, and Workflows cleanly inside sidebar.session.action. */
[data-slot='sidebar.session.action'] {
  display: flex !important;
  flex-direction: column !important;
  gap: 6px !important;
  width: 100% !important;
  box-sizing: border-box !important;
}
.ew-side-stack {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
}
.ew-side-btn {
  width: 100%;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 13px;
  font-weight: 560;
  font-family: inherit;
  cursor: pointer;
  box-sizing: border-box;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.ew-side-btn-primary {
  justify-content: center;
  font-weight: 600;
  border-color: var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.12));
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}
.ew-side-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.04));
  border-color: rgba(77, 107, 254, 0.35);
}
.ew-side-btn-rail {
  width: 34px;
  height: 34px;
  padding: 0;
  justify-content: center;
}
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
  padding: 10px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.1));
  background: var(--dsw-alias-bg-base, #ffffff);
  z-index: 20;
  flex-shrink: 0;
}
.ew-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.ew-select, .ew-input, .ew-textarea {
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.16));
  border-radius: 9px;
  padding: 6px 10px;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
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
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.14));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.ew-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.05));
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
  padding: 4px 9px;
  font-size: 11.5px;
}
.ew-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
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
  top: 62px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #111827;
  color: #ffffff;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.2);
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
  background-color: #f6f7f9;
  background-image: radial-gradient(circle, rgba(100, 116, 139, 0.28) 1.1px, transparent 1.1px);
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
  width: 3200px;
  height: 1800px;
  transform-origin: 0 0;
}
.ew-svg {
  position: absolute;
  inset: 0;
  width: 3200px;
  height: 1800px;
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
  stroke-width: 2.2;
  transition: stroke 0.14s ease, stroke-width 0.14s ease;
}
.ew-edge-label {
  font-size: 10.5px;
  font-weight: 650;
  fill: #475569;
}
.ew-node {
  position: absolute;
  width: ${NODE_W}px;
  height: ${NODE_H}px;
  box-sizing: border-box;
  border-radius: 14px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1.5px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
  padding: 10px 12px;
  cursor: move;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
.ew-node:hover {
  border-color: rgba(77, 107, 254, 0.45);
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.1);
}
.ew-node-sel {
  border-color: #4d6bfe !important;
  box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.16), 0 10px 26px rgba(15, 23, 42, 0.12) !important;
}
.ew-node-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 750;
  font-size: 14px;
  flex-shrink: 0;
}
.ew-node-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ew-node-title {
  font-size: 12.8px;
  font-weight: 680;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ew-node-sub {
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ew-node-chip {
  display: inline-block;
  margin-top: 2px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 9.8px;
  font-weight: 650;
  background: rgba(124, 58, 237, 0.1);
  color: #6d28d9;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ew-node-chip-app {
  background: rgba(217, 119, 6, 0.12);
  color: #b45309;
}
.ew-node-chip-bot {
  background: rgba(99, 102, 241, 0.12);
  color: #4338ca;
}
.ew-port {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 13px;
  height: 13px;
  border-radius: 999px;
  border: 2px solid #94a3b8;
  background: #ffffff;
  box-sizing: border-box;
  cursor: crosshair;
  z-index: 4;
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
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
  border: 1px solid rgba(15, 23, 42, 0.18);
  background: #ffffff;
  color: #475569;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.12s ease, background 0.12s ease, color 0.12s ease;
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
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.08);
}
.ew-zoom-val {
  min-width: 44px;
  text-align: center;
  font-size: 11.5px;
  font-weight: 650;
  color: #475569;
}
.ew-palette {
  position: absolute;
  top: 62px;
  left: 14px;
  z-index: 35;
  width: 270px;
  max-height: calc(100% - 88px);
  overflow-y: auto;
  padding: 12px;
  border-radius: 15px;
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 18px 46px rgba(15, 23, 42, 0.18);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ew-pal-cat {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #94a3b8;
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
}
.ew-pal-item:hover {
  background: #f1f5f9;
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
  width: 320px;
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
  font-size: 11.5px;
  font-weight: 650;
  color: #64748b;
}
.ew-link-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-size: 11.5px;
}
.ew-backdrop {
  position: fixed;
  inset: 0;
  z-index: 12500;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.ew-modal {
  width: min(640px, 100%);
  max-height: 84vh;
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(15, 23, 42, 0.12);
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ew-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.08);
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
  background: #f8fafc;
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  white-space: pre-wrap;
  word-break: break-word;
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
      const dx = Math.max(54, Math.abs(x2 - x1) * 0.48)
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

    function PlusCircleIcon(props) {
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
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M12 8v8' }),
        h('path', { d: 'M8 12h8' }),
      )
    }

    function BotIcon(props) {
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
        h('rect', { x: 4, y: 8, width: 16, height: 11, rx: 3 }),
        h('path', { d: 'M12 4v4' }),
        h('circle', { cx: 12, cy: 3.5, r: 1 }),
        h('circle', { cx: 9.5, cy: 13.5, r: 1 }),
        h('circle', { cx: 14.5, cy: 13.5, r: 1 }),
      )
    }

    function createSidebarWorkflowButton(ctx) {
      return function SidebarWorkflowButton({ wide }) {
        const startNewChat = () => {
          if (ctx.uiWorkspace && typeof ctx.uiWorkspace.startSession === 'function') {
            ctx.uiWorkspace.startSession()
          }
        }
        const openBots = () => {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel('ecom-bots')
          }
        }
        const openWorkflows = () => {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(PANEL_ID)
          }
        }
        const isRail = wide === false
        return h(
          'div',
          { className: 'ew-side-stack', style: isRail ? { alignItems: 'center' } : undefined },
          h(
            'button',
            {
              type: 'button',
              className: 'ew-side-btn ew-side-btn-primary' + (isRail ? ' ew-side-btn-rail' : ''),
              title: 'New Session',
              onClick: startNewChat,
            },
            h(PlusCircleIcon, { size: 15 }),
            isRail ? null : h('span', null, 'New Session'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'ew-side-btn' + (isRail ? ' ew-side-btn-rail' : ''),
              title: 'Bots',
              onClick: openBots,
            },
            h(BotIcon, { size: 15 }),
            isRail ? null : h('span', null, 'Bots'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'ew-side-btn' + (isRail ? ' ew-side-btn-rail' : ''),
              title: 'Workflows (n8n-style visual builder & installer)',
              onClick: openWorkflows,
            },
            h(WorkflowIcon, { size: 15 }),
            isRail ? null : h('span', null, 'Workflows'),
          ),
        )
      }
    }

    function createWorkflowsPage(ctx) {
      return function WorkflowsPage() {
        const [workflows, setWorkflows] = React.useState([])
        const [bots, setBots] = React.useState([])
        const [availableSkills, setAvailableSkills] = React.useState([])
        const [showComposioSkills, setShowComposioSkills] = React.useState(false)
        const [composioQuery, setComposioQuery] = React.useState('')
        const [composioResults, setComposioResults] = React.useState([])
        const [composioMsg, setComposioMsg] = React.useState('')
        const [composioBusy, setComposioBusy] = React.useState(false)
        const [current, setCurrent] = React.useState(null)
        const [selectedNodeId, setSelectedNodeId] = React.useState('')
        const [selectedEdgeId, setSelectedEdgeId] = React.useState('')
        const [showPalette, setShowPalette] = React.useState(false)
        const [appendFromId, setAppendFromId] = React.useState('')
        const [showBlueprint, setShowBlueprint] = React.useState(false)
        const [showInstall, setShowInstall] = React.useState(false)
        const [installTab, setInstallTab] = React.useState('paste')
        const [installUrl, setInstallUrl] = React.useState('')
        const [installJson, setInstallJson] = React.useState('')
        const [showNewModal, setShowNewModal] = React.useState(false)
        const [newName, setNewName] = React.useState('')
        const [toast, setToast] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [pan, setPan] = React.useState({ x: 36, y: 50 })
        const [zoom, setZoom] = React.useState(0.92)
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
            setZoom(0.92)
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
          const availW = rect && rect.width > 200 ? rect.width : 1040
          const availH = rect && rect.height > 200 ? rect.height : 700
          const spanX = Math.max(NODE_W, maxX - minX)
          const spanY = Math.max(NODE_H, maxY - minY)
          const padX = 72
          const padY = 96
          const nextZoom = Math.max(
            0.45,
            Math.min(1, Math.min((availW - padX) / spanX, (availH - padY) / spanY)),
          )
          const roundedZoom = Math.round(nextZoom * 100) / 100
          const centerOffsetX = Math.round((availW - spanX * roundedZoom) / 2 - minX * roundedZoom)
          const centerOffsetY = Math.round((availH - spanY * roundedZoom) / 2 - minY * roundedZoom)
          setZoom(roundedZoom)
          setPan({ x: centerOffsetX, y: centerOffsetY })
        }, [])

        const loadWorkflowById = React.useCallback(async (id) => {
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'get', { workflowId: id })
          if (res && res.ok && res.value) {
            setCurrent(res.value)
            setSelectedNodeId('')
            setSelectedEdgeId('')
            fitWorkflowToCanvas(res.value)
          }
        }, [fitWorkflowToCanvas])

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
          ctx.connection.rpc
            .call('/ecom-bots', 'list', {})
            .then((res) => {
              if (res && res.ok) {
                if (Array.isArray(res.value.bots)) setBots(res.value.bots)
                if (Array.isArray(res.value.availableSkills)) setAvailableSkills(res.value.availableSkills)
              }
            })
            .catch(() => {})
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
              notify('Created "' + res.value.name + '"')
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
                    ? { ...w, name: res.value.name, nodeCount: res.value.nodes.length, edgeCount: res.value.edges.length, valid: res.value.compiled.ok, errorCount: res.value.compiled.errors.length }
                    : w,
                ),
              )
              notify('Saved workflow')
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
            notify('Auto-aligned nodes')
          }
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
            if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(jsonText)
            }
          } catch {
            // ignore clipboard failure
          }
          try {
            if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
              const blob = new Blob([jsonText], { type: 'application/json' })
              const href = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = href
              a.download = current.id + '.workflow.json'
              document.body.appendChild(a)
              a.click()
              document.body.removeChild(a)
              URL.revokeObjectURL(href)
            }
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
            const res = await ctx.connection.rpc.call('/ecom-bots', 'composio.search', { query: composioQuery, limit: 10 })
            if (!res || !res.ok || !res.value || res.value.connected === false) {
              setComposioResults([])
              setComposioMsg((res && res.value && res.value.error) || 'Connect Composio in ... More -> Settings -> Composio.')
              return
            }
            const list = Array.isArray(res.value.skills) ? res.value.skills : []
            setComposioResults(list)
            if (list.length === 0) setComposioMsg('No matching Composio skills found.')
          } catch (err) {
            setComposioMsg(err instanceof Error ? err.message : String(err))
          } finally {
            setComposioBusy(false)
          }
        }

        const handleBuildInChat = () => {
          setShowInstall(false)
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'bot-workflow-builder',
            prompt:
              'Help me build and save a new n8n-style workflow using workflow_save with autoLayout: true. Ask me the 4 quick questions first.',
            whenDraftExists: 'replace',
          })
        }

        const handleRunInChat = () => {
          if (!current) return
          const md = (current.compiled && current.compiled.markdown) || ''
          const prompt = [
            'Run the saved workflow "' + current.name + '" (`' + current.id + '`).',
            'Follow every stage, skill, validator gate, and approval pause strictly in order:',
            '',
            md,
          ].join('\n')
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: 'standard',
            prompt,
            whenDraftExists: 'replace',
          })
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
          const x = srcNode ? srcNode.x + 280 : snap(100 + (current.nodes.length % 4) * 260)
          const y = srcNode ? srcNode.y : snap(120 + Math.floor(current.nodes.length / 4) * 140)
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
          setShowPalette(false)
          setAppendFromId('')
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

        const fitView = () => {
          fitWorkflowToCanvas(current)
        }

        const selectedNode = current ? current.nodes.find((n) => n.id === selectedNodeId) : null
        const compiled = (current && current.compiled) || { ok: true, errors: [], markdown: '' }
        const nodeMap = new Map(((current && current.nodes) || []).map((n) => [n.id, n]))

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
                  className: 'ew-select',
                  value: (current && current.id) || '',
                  onChange: (e) => e.target.value && loadWorkflowById(e.target.value),
                },
                workflows.length === 0
                  ? h('option', { value: '' }, 'No workflows yet')
                  : workflows.map((w) => h('option', { key: w.id, value: w.id }, w.name)),
              ),
              h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowNewModal(true) }, '+ New'),
              h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowInstall(true) }, 'Install'),
              h(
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
              ),
            ),
            h(
              'div',
              { className: 'ew-row' },
              current
                ? h(
                    'span',
                    { className: 'ew-pill ' + (compiled.ok ? 'ew-pill-ok' : 'ew-pill-err') },
                    compiled.ok
                      ? 'Valid · ' + current.nodes.length + ' nodes'
                      : compiled.errors.length + ' error(s)',
                  )
                : null,
              selectedEdgeId
                ? h(
                    'button',
                    { type: 'button', className: 'ew-btn ew-btn-danger', onClick: () => deleteEdge(selectedEdgeId) },
                    'Delete Wire',
                  )
                : null,
              h('button', { type: 'button', className: 'ew-btn', disabled: !current, onClick: () => setShowBlueprint(true) }, 'Blueprint'),
              h('button', { type: 'button', className: 'ew-btn', disabled: !current, onClick: handleAutoLayout }, 'Auto-Layout'),
              h('button', { type: 'button', className: 'ew-btn', disabled: !current, onClick: handleExport }, 'Export'),
              h('button', { type: 'button', className: 'ew-btn', disabled: !current || busy, onClick: handleSave }, busy ? 'Saving...' : 'Save'),
              h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: !current, onClick: handleRunInChat }, 'Run in Chat'),
            ),
          ),
          toast ? h('div', { className: 'ew-toast' }, toast) : null,
          showPalette && current
            ? h(
                'div',
                { className: 'ew-palette' },
                h(
                  'div',
                  { className: 'ew-row', style: { justifyContent: 'space-between' } },
                  h('strong', { style: { fontSize: 13 } }, appendFromId ? 'Add & Connect Next Step' : 'Add Workflow Node'),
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
                          h('div', { style: { fontSize: 12.5, fontWeight: 650, color: '#0f172a' } }, t.label),
                          h('div', { style: { fontSize: 10.8, color: '#64748b' } }, t.hint),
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
            h(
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
                          {
                            id: 'ew-arrow',
                            markerWidth: 9,
                            markerHeight: 9,
                            refX: 7,
                            refY: 4.5,
                            orient: 'auto',
                          },
                          h('path', { d: 'M 0 1 L 7 4.5 L 0 8 z', fill: '#94a3b8' }),
                        ),
                        h(
                          'marker',
                          {
                            id: 'ew-arrow-sel',
                            markerWidth: 9,
                            markerHeight: 9,
                            refX: 7,
                            refY: 4.5,
                            orient: 'auto',
                          },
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
                            strokeWidth: sel ? 3 : 2.2,
                            markerEnd: sel ? 'url(#ew-arrow-sel)' : 'url(#ew-arrow)',
                          }),
                          edge.label
                            ? h(
                                'text',
                                {
                                  x: (x1 + x2) / 2,
                                  y: (y1 + y2) / 2 - 8,
                                  textAnchor: 'middle',
                                  className: 'ew-edge-label',
                                },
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
                      const cfg = node.config || {}
                      const isSel = selectedNodeId === node.id
                      return h(
                        'div',
                        {
                          key: node.id,
                          className: 'ew-node' + (isSel ? ' ew-node-sel' : ''),
                          style: { left: node.x + 'px', top: node.y + 'px' },
                          onPointerDown: (e) => {
                            if (e.target && e.target.dataset && e.target.dataset.port) return
                            e.stopPropagation()
                            setSelectedNodeId(node.id)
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
                        h('div', { className: 'ew-node-icon', style: { background: meta.color } }, meta.short),
                        h(
                          'div',
                          { className: 'ew-node-text' },
                          h('div', { className: 'ew-node-title' }, node.title),
                          h('div', { className: 'ew-node-sub' }, node.subtitle || meta.label),
                          cfg.botId
                            ? h(
                                'span',
                                { className: 'ew-node-chip ew-node-chip-bot' },
                                'Bot: ' + ((bots.find((b) => b.id === cfg.botId) || {}).name || cfg.botId),
                              )
                            : cfg.workflowId
                              ? h('span', { className: 'ew-node-chip ew-node-chip-bot' }, 'Workflow: ' + cfg.workflowId)
                              : cfg.skillRef
                                ? h('span', { className: 'ew-node-chip' }, 'Skill: ' + cfg.skillRef)
                                : cfg.composioToolkit
                                  ? h('span', { className: 'ew-node-chip ew-node-chip-app' }, cfg.composioToolkit)
                                  : null,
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
                    {
                      style: {
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        color: '#64748b',
                      },
                    },
                    h('strong', { style: { fontSize: 16, color: '#0f172a' } }, 'Build or Install Your First Workflow'),
                    h('span', { style: { fontSize: 13 } }, 'Tie skills, Composio apps, browser steps, and approvals together like n8n.'),
                    h(
                      'div',
                      { className: 'ew-row', style: { marginTop: 4 } },
                      h('button', { type: 'button', className: 'ew-btn ew-btn-primary', onClick: () => setShowNewModal(true) }, '+ New Workflow'),
                      h('button', { type: 'button', className: 'ew-btn', onClick: () => setShowInstall(true) }, 'Install Workflow'),
                    ),
                  ),
              h(
                'div',
                { className: 'ew-zoom-bar' },
                h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setZoom((z) => Math.max(0.45, Math.round((z - 0.1) * 100) / 100)) }, '-'),
                h('span', { className: 'ew-zoom-val' }, Math.round(zoom * 100) + '%'),
                h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100)) }, '+'),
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
                    h('strong', { style: { fontSize: 13.5 } }, 'Edit Node'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setSelectedNodeId('') }, 'Close'),
                  ),
                  h(
                    'div',
                    { className: 'ew-ins-body' },
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Node Type'),
                      h(
                        'select',
                        {
                          className: 'ew-select',
                          value: selectedNode.type,
                          onChange: (e) => updateSelectedNode({ type: e.target.value }),
                        },
                        NODE_TYPES.map((t) => h('option', { key: t.type, value: t.type }, t.label)),
                      ),
                    ),
                    selectedNode.type === 'bot'
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Assigned Bot'),
                          h(
                            'select',
                            {
                              className: 'ew-select',
                              value: (selectedNode.config && selectedNode.config.botId) || '',
                              onChange: (e) => updateSelectedConfig({ botId: e.target.value }),
                            },
                            h('option', { value: '' }, '(Any / Default Assistant)'),
                            bots.map((b) => h('option', { key: b.id, value: b.id }, b.name)),
                          ),
                        )
                      : null,
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Title'),
                      h('input', {
                        className: 'ew-input',
                        value: selectedNode.title || '',
                        onChange: (e) => updateSelectedNode({ title: e.target.value }),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Subtitle'),
                      h('input', {
                        className: 'ew-input',
                        value: selectedNode.subtitle || '',
                        onChange: (e) => updateSelectedNode({ subtitle: e.target.value }),
                      }),
                    ),
                    selectedNode.type === 'skill'
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Assigned Skill'),
                          h(
                            'select',
                            {
                              className: 'ew-select',
                              value:
                                availableSkills.some((s) => s.name === ((selectedNode.config && selectedNode.config.skillRef) || ''))
                                  ? selectedNode.config.skillRef
                                  : '__custom__',
                              onChange: (e) => {
                                if (e.target.value !== '__custom__') updateSelectedConfig({ skillRef: e.target.value })
                              },
                            },
                            h('option', { value: '__custom__' }, 'Custom / Composio slug...'),
                            availableSkills.map((sk) =>
                              h('option', { key: sk.name, value: sk.name }, sk.name + (sk.fromComposio ? ' (Composio)' : '')),
                            ),
                          ),
                          h('input', {
                            className: 'ew-input',
                            style: { marginTop: 6 },
                            placeholder: 'e.g. meta-campaign-architecture',
                            value: (selectedNode.config && selectedNode.config.skillRef) || '',
                            onChange: (e) => updateSelectedConfig({ skillRef: e.target.value }),
                          }),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'ew-btn ew-btn-sm',
                              style: { marginTop: 6, alignSelf: 'flex-start' },
                              onClick: () => setShowComposioSkills(!showComposioSkills),
                            },
                            showComposioSkills ? 'Hide Composio Search' : 'Browse Composio',
                          ),
                          showComposioSkills
                            ? h(
                                'div',
                                { style: { marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 } },
                                h(
                                  'div',
                                  { style: { display: 'flex', gap: 6 } },
                                  h('input', {
                                    className: 'ew-input',
                                    placeholder: 'Search Composio skills...',
                                    value: composioQuery,
                                    onChange: (e) => setComposioQuery(e.target.value),
                                    onKeyDown: (e) => { if (e.key === 'Enter') void handleSearchComposioSkills() },
                                  }),
                                  h('button', { type: 'button', className: 'ew-btn ew-btn-sm', disabled: composioBusy, onClick: handleSearchComposioSkills }, composioBusy ? '...' : 'Go'),
                                ),
                                composioMsg ? h('div', { style: { fontSize: 11.5, color: '#64748b' } }, composioMsg) : null,
                                composioResults.map((sk) =>
                                  h(
                                    'button',
                                    {
                                      key: sk.slug,
                                      type: 'button',
                                      className: 'ew-link-row',
                                      style: { cursor: 'pointer', textAlign: 'left', border: '1px solid #e2e8f0', background: '#ffffff' },
                                      onClick: () => {
                                        updateSelectedConfig({ skillRef: sk.slug })
                                        setShowComposioSkills(false)
                                        notify('Assigned skill "' + sk.slug + '"')
                                      },
                                    },
                                    h('span', { style: { fontWeight: 600, fontSize: 12 } }, sk.title || sk.slug),
                                    h('span', { style: { fontSize: 11, color: '#4f46e5' } }, 'Use'),
                                  ),
                                ),
                              )
                            : null,
                        )
                      : null,
                    selectedNode.type === 'composio'
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Connected App (Composio)'),
                          h('input', {
                            className: 'ew-input',
                            placeholder: 'e.g. shopify, meta_ads, gmail, drive',
                            value: (selectedNode.config && selectedNode.config.composioToolkit) || '',
                            onChange: (e) => updateSelectedConfig({ composioToolkit: e.target.value }),
                          }),
                        )
                      : null,
                    selectedNode.type === 'browser'
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Target URL'),
                          h('input', {
                            className: 'ew-input',
                            placeholder: 'https://...',
                            value: (selectedNode.config && selectedNode.config.targetUrl) || '',
                            onChange: (e) => updateSelectedConfig({ targetUrl: e.target.value }),
                          }),
                        )
                      : null,
                    selectedNode.type === 'subagent'
                      ? h(
                          React.Fragment,
                          null,
                          h(
                            'div',
                            { className: 'ew-field' },
                            h('label', { className: 'ew-label' }, 'Run Universal Workflow (Optional)'),
                            h(
                              'select',
                              {
                                className: 'ew-select',
                                value: (selectedNode.config && selectedNode.config.workflowId) || '',
                                onChange: (e) => updateSelectedConfig({ workflowId: e.target.value }),
                              },
                              h('option', { value: '' }, '(Custom subagent instructions)'),
                              workflows.map((wf) =>
                                h('option', { key: wf.id, value: wf.id }, wf.name + ' (' + wf.id + ')'),
                              ),
                            ),
                          ),
                          h(
                            'div',
                            { className: 'ew-field' },
                            h('label', { className: 'ew-label' }, 'Disjoint Output Lane'),
                            h('input', {
                              className: 'ew-input',
                              placeholder: 'e.g. research/competitor-notes.md',
                              value: (selectedNode.config && selectedNode.config.outputLane) || '',
                              onChange: (e) => updateSelectedConfig({ outputLane: e.target.value }),
                            }),
                          ),
                        )
                      : null,
                    selectedNode.type === 'validate'
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Validator Script / Check'),
                          h('input', {
                            className: 'ew-input',
                            placeholder: 'e.g. pnpm run verify',
                            value: (selectedNode.config && selectedNode.config.validatorScript) || '',
                            onChange: (e) => updateSelectedConfig({ validatorScript: e.target.value }),
                          }),
                        )
                      : null,
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Exact Steps / Instructions'),
                      h('textarea', {
                        className: 'ew-textarea',
                        rows: 3,
                        value: (selectedNode.config && selectedNode.config.instructions) || '',
                        onChange: (e) => updateSelectedConfig({ instructions: e.target.value }),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'ew-field' },
                      h('label', { className: 'ew-label' }, 'Expected Output'),
                      h('input', {
                        className: 'ew-input',
                        value: (selectedNode.config && selectedNode.config.expectedOutput) || '',
                        onChange: (e) => updateSelectedConfig({ expectedOutput: e.target.value }),
                      }),
                    ),
                    h(
                      'label',
                      { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 550 } },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(selectedNode.config && selectedNode.config.requireApproval),
                        onChange: (e) => updateSelectedConfig({ requireApproval: e.target.checked }),
                      }),
                      'Pause for Human Approval',
                    ),
                    current.edges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id).length > 0
                      ? h(
                          'div',
                          { className: 'ew-field' },
                          h('label', { className: 'ew-label' }, 'Connections'),
                          current.edges
                            .filter((e) => e.from === selectedNode.id || e.to === selectedNode.id)
                            .map((edge) => {
                              const otherId = edge.from === selectedNode.id ? edge.to : edge.from
                              const other = nodeMap.get(otherId)
                              const dir = edge.from === selectedNode.id ? 'To ' : 'From '
                              return h(
                                'div',
                                { key: edge.id, className: 'ew-link-row' },
                                h('span', null, dir + ((other && other.title) || otherId)),
                                h('button', { type: 'button', className: 'ew-btn ew-btn-sm ew-btn-danger', onClick: () => deleteEdge(edge.id) }, 'Unlink'),
                              )
                            }),
                        )
                      : null,
                    h('button', { type: 'button', className: 'ew-btn ew-btn-danger', style: { marginTop: 4 }, onClick: deleteSelectedNode }, 'Delete Node'),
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
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'New Workflow'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowNewModal(false) }, 'Cancel'),
                  ),
                  h(
                    'div',
                    { className: 'ew-modal-body' },
                    h('input', {
                      className: 'ew-input',
                      placeholder: 'e.g. Meta Ad Audit & Creative Brief',
                      value: newName,
                      onChange: (e) => setNewName(e.target.value),
                    }),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: busy || !newName.trim(), onClick: handleCreate }, 'Create Workflow'),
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
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'Install Workflow'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowInstall(false) }, 'Close'),
                  ),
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
                      ? h('textarea', {
                          className: 'ew-textarea',
                          rows: 9,
                          placeholder: '{"name":"My Workflow","nodes":[...],"edges":[...]}',
                          value: installJson,
                          onChange: (e) => setInstallJson(e.target.value),
                          style: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: 11.5 },
                        })
                      : h('input', {
                          className: 'ew-input',
                          placeholder: 'https://raw.githubusercontent.com/.../workflow.json',
                          value: installUrl,
                          onChange: (e) => setInstallUrl(e.target.value),
                        }),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-primary', disabled: busy, onClick: handleInstall }, busy ? 'Installing...' : 'Install Workflow'),
                  ),
                ),
              )
            : null,
          showBlueprint
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: (e) => { if (e.target === e.currentTarget) setShowBlueprint(false) } },
                h(
                  'div',
                  { className: 'ew-modal' },
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'Compiled Execution Blueprint'),
                    h('button', { type: 'button', className: 'ew-btn ew-btn-sm', onClick: () => setShowBlueprint(false) }, 'Close'),
                  ),
                  h(
                    'div',
                    { className: 'ew-modal-body' },
                    h('pre', { className: 'ew-pre' }, compiled.markdown || 'No steps yet.'),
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
      const SidebarWorkflowButton = createSidebarWorkflowButton(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register({ name: 'main', key: PANEL_ID }, WorkflowsPage),
          ),
        'ecom-workflows: main page',
      )

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.session.action', () =>
              ctx.slots.register(
                { name: 'sidebar.session.action', id: 'ecom-sidebar-workflows', order: 20 },
                SidebarWorkflowButton,
              ),
            ),
          'ecom-workflows: sidebar button',
        )
      } catch {
        // Non-fatal fallback if slot changes in future DSH builds.
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
