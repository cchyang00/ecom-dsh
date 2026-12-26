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
    const NODE_W = 216
    const NODE_H = 92

    const NODE_TYPES = [
      { type: 'trigger', label: 'Trigger', color: '#4d6bfe' },
      { type: 'bot', label: 'Bot', color: '#7c3aed' },
      { type: 'composio', label: 'Composio', color: '#d97706' },
      { type: 'browser', label: 'Browser', color: '#0284c7' },
      { type: 'computer-use', label: 'Computer Use', color: '#0d9488' },
      { type: 'validate', label: 'Validator Gate', color: '#059669' },
      { type: 'approval', label: 'Approval', color: '#e11d48' },
      { type: 'output', label: 'Output', color: '#334155' },
    ]
    const TYPE_BY_ID = Object.fromEntries(NODE_TYPES.map((t) => [t.type, t]))

    const CSS = `
.ew-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  overflow: hidden;
}
.ew-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16));
  background: var(--dsw-alias-bg-base, #ffffff);
  z-index: 5;
}
.ew-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.ew-select, .ew-input, .ew-textarea {
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22));
  border-radius: 9px;
  padding: 6px 10px;
  font-size: 12.5px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
}
.ew-select:focus, .ew-input:focus, .ew-textarea:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.ew-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.ew-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.1));
}
.ew-btn:disabled {
  opacity: 0.5;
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
.ew-btn-active {
  background: rgba(77, 107, 254, 0.14);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.ew-btn-danger {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  border-color: rgba(220, 38, 38, 0.3);
  background: transparent;
}
.ew-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18));
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
}
.ew-body {
  flex: 1;
  display: flex;
  min-height: 0;
  position: relative;
}
.ew-canvas-wrap {
  flex: 1;
  position: relative;
  overflow: hidden;
  background-color: var(--dsw-alias-bg-layer-1, #f6f7f9);
  background-image: radial-gradient(circle, rgba(128,128,128,0.22) 1px, transparent 1px);
  background-size: 22px 22px;
  cursor: grab;
  user-select: none;
}
.ew-canvas-wrap:active {
  cursor: grabbing;
}
.ew-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 2800px;
  height: 1600px;
  transform-origin: 0 0;
}
.ew-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.ew-edge-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 14;
  cursor: pointer;
  pointer-events: stroke;
}
.ew-edge-line {
  fill: none;
  stroke-width: 2.2;
  transition: stroke 0.14s ease;
}
.ew-node {
  position: absolute;
  width: ${NODE_W}px;
  height: ${NODE_H}px;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: 13px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  border: 1.5px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22));
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  padding: 10px 12px 10px 14px;
  cursor: move;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  transition: box-shadow 0.14s ease, border-color 0.14s ease;
}
.ew-node:hover {
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12);
}
.ew-node-selected {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.18), 0 8px 22px rgba(0, 0, 0, 0.12);
}
.ew-node-source {
  border-color: #d97706;
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.22);
}
.ew-node-accent {
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 4px;
  border-radius: 0 4px 4px 0;
}
.ew-node-type {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.ew-node-title {
  font-size: 13px;
  font-weight: 650;
  line-height: 1.25;
  color: var(--dsw-alias-label-primary, #111827);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ew-node-sub {
  font-size: 11.5px;
  line-height: 1.3;
  color: var(--dsw-alias-label-secondary, #6b7280);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ew-node-meta {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ew-port {
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  transform: translateY(-50%);
  cursor: crosshair;
  padding: 0;
}
.ew-port-in { left: -7px; }
.ew-port-out { right: -7px; }
.ew-port:hover {
  transform: translateY(-50%) scale(1.25);
  background: var(--dsw-alias-brand-primary, #4d6bfe);
}
.ew-palette {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 18px;
  background: var(--dsw-alias-bg-overlay, rgba(255,255,255,0.95));
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22));
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.14);
  max-width: calc(100% - 28px);
  z-index: 4;
}
.ew-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: inherit;
  font-size: 11px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
}
.ew-chip:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.ew-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  display: inline-block;
}
.ew-inspector {
  width: 300px;
  flex-shrink: 0;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16));
  background: var(--dsw-alias-bg-base, #ffffff);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 14px 16px;
  gap: 12px;
  box-sizing: border-box;
}
.ew-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ew-field label {
  font-size: 11px;
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.ew-banner {
  margin: 8px 16px 0;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  border: 1px solid rgba(220,38,38,0.28);
  background: rgba(220,38,38,0.06);
  color: var(--dsw-alias-state-error-primary, #dc2626);
}
.ew-hint-bar {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.92);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  z-index: 4;
  pointer-events: none;
}
.ew-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 10050;
}
.ew-modal {
  width: min(760px, 100%);
  max-height: 84vh;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22));
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.ew-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16));
}
.ew-modal-body {
  padding: 16px 18px;
  overflow-y: auto;
}
.ew-pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  padding: 14px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16));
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
        if (el && el.parentNode) el.parentNode.removeChild(el)
      }
    }

    function WorkflowsIcon(props) {
      const s = (props && props.size) || 18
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
        h('rect', { x: 3, y: 4, width: 6, height: 5, rx: 1.5 }),
        h('rect', { x: 15, y: 4, width: 6, height: 5, rx: 1.5 }),
        h('rect', { x: 9, y: 15, width: 6, height: 5, rx: 1.5 }),
        h('path', { d: 'M9 6.5h6' }),
        h('path', { d: 'M6 9v2a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V9' }),
        h('path', { d: 'M12 14v1' }),
      )
    }

    function slugify(str) {
      return String(str || 'node')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '') || 'node'
    }

    function createWorkflowsPage(ctx) {
      return function WorkflowsPage() {
        const [workflows, setWorkflows] = React.useState([])
        const [bots, setBots] = React.useState([])
        const [activeWf, setActiveWf] = React.useState(null)
        const [dirty, setDirty] = React.useState(false)
        const [loading, setLoading] = React.useState(true)
        const [saving, setSaving] = React.useState(false)
        const [error, setError] = React.useState('')
        const [selectedNodeId, setSelectedNodeId] = React.useState(null)
        const [selectedEdgeId, setSelectedEdgeId] = React.useState(null)
        const [connectMode, setConnectMode] = React.useState(false)
        const [connectFromId, setConnectFromId] = React.useState(null)
        const [zoom, setZoom] = React.useState(0.72)
        const [pan, setPan] = React.useState({ x: 24, y: 50 })
        const [blueprintModal, setBlueprintModal] = React.useState(null)
        const [newWfModal, setNewWfModal] = React.useState(false)
        const [newWfName, setNewWfName] = React.useState('')
        const [confirmDel, setConfirmDel] = React.useState(false)
        const [connectTargetId, setConnectTargetId] = React.useState('')

        const dragRef = React.useRef(null)

        const loadBots = React.useCallback(async () => {
          try {
            const res = await ctx.connection.rpc.call('/ecom-bots', 'list', {})
            if (res && res.ok && Array.isArray(res.value.bots)) {
              setBots(res.value.bots)
            }
          } catch {
            // Optional cross-plugin lookup.
          }
        }, [])

        const loadWorkflowById = React.useCallback(async (id) => {
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'get', { workflowId: id })
          if (!res || !res.ok) {
            throw new Error((res && res.error && res.error.message) || 'Failed to load workflow')
          }
          setActiveWf(res.value)
          setDirty(false)
          setSelectedNodeId(null)
          setSelectedEdgeId(null)
          setConnectFromId(null)
        }, [])

        const loadList = React.useCallback(async (preferId) => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'list', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load workflows')
            }
            const list = Array.isArray(res.value.workflows) ? res.value.workflows : []
            setWorkflows(list)
            const targetId = preferId && list.some((w) => w.id === preferId)
              ? preferId
              : list[0]
                ? list[0].id
                : null
            if (targetId) {
              await loadWorkflowById(targetId)
            } else {
              setActiveWf(null)
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [loadWorkflowById])

        React.useEffect(() => {
          loadList()
          loadBots()
        }, [loadList, loadBots])

        React.useEffect(() => {
          const onMove = (e) => {
            const d = dragRef.current
            if (!d) return
            if (d.kind === 'pan') {
              setPan({
                x: d.origX + (e.clientX - d.startX),
                y: d.origY + (e.clientY - d.startY),
              })
            } else if (d.kind === 'node') {
              const dx = (e.clientX - d.startX) / zoom
              const dy = (e.clientY - d.startY) / zoom
              setActiveWf((prev) => {
                if (!prev) return prev
                return {
                  ...prev,
                  nodes: prev.nodes.map((n) =>
                    n.id === d.nodeId
                      ? { ...n, x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) }
                      : n,
                  ),
                }
              })
              setDirty(true)
            }
          }
          const onUp = () => {
            dragRef.current = null
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
          }
        }, [zoom])

        const handleSave = async ({ autoLayout = false } = {}) => {
          if (!activeWf) return null
          setSaving(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-workflows', 'save', {
              workflow: activeWf,
              autoLayout,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to save workflow')
            }
            setActiveWf(res.value)
            setDirty(false)
            const listRes = await ctx.connection.rpc.call('/ecom-workflows', 'list', {})
            if (listRes && listRes.ok) {
              setWorkflows(listRes.value.workflows || [])
            }
            return res.value
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
            return null
          } finally {
            setSaving(false)
          }
        }

        const handleAutoLayout = async () => {
          if (!activeWf) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'autoLayout', { workflow: activeWf })
          if (res && res.ok) {
            setActiveWf(res.value)
            setDirty(true)
            setPan({ x: 24, y: 40 })
          }
        }

        const handleCreateWorkflow = async (e) => {
          e.preventDefault()
          if (!newWfName.trim()) return
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'starter', { name: newWfName.trim() })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to create workflow')
            return
          }
          setNewWfModal(false)
          setNewWfName('')
          await loadList(res.value.id)
        }

        const handleDeleteWorkflow = async () => {
          if (!activeWf) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'delete', { workflowId: activeWf.id })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to delete workflow')
            return
          }
          setConfirmDel(false)
          await loadList()
        }

        const handleAddNode = (type) => {
          if (!activeWf) return
          const meta = TYPE_BY_ID[type] || NODE_TYPES[1]
          const baseId = slugify(type + '-' + (activeWf.nodes.length + 1))
          let id = baseId
          let n = 1
          while (activeWf.nodes.some((x) => x.id === id)) {
            n += 1
            id = baseId + '-' + n
          }
          const newNode = {
            id,
            type,
            title: meta.label,
            subtitle: type === 'validate' ? 'Verify outputs on disk' : type === 'approval' ? 'Confirm before continuing' : '',
            x: Math.round((160 - pan.x) / zoom) + (activeWf.nodes.length % 4) * 36,
            y: Math.round((140 - pan.y) / zoom) + (activeWf.nodes.length % 4) * 28,
            config: {},
          }
          setActiveWf((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }))
          setSelectedNodeId(id)
          setSelectedEdgeId(null)
          setDirty(true)
        }

        const connectNodes = (fromId, toId) => {
          if (!activeWf || !fromId || !toId || fromId === toId) return
          const exists = activeWf.edges.some((e) => e.from === fromId && e.to === toId)
          if (exists) {
            setConnectFromId(null)
            return
          }
          const newEdge = {
            id: 'e-' + fromId + '-' + toId + '-' + Date.now(),
            from: fromId,
            to: toId,
          }
          setActiveWf((prev) => ({ ...prev, edges: [...prev.edges, newEdge] }))
          setSelectedEdgeId(newEdge.id)
          setSelectedNodeId(null)
          setConnectFromId(null)
          setConnectMode(false)
          setDirty(true)
        }

        const updateSelectedNode = (patch) => {
          if (!selectedNodeId) return
          setActiveWf((prev) => ({
            ...prev,
            nodes: prev.nodes.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)),
          }))
          setDirty(true)
        }

        const updateSelectedNodeConfig = (patch) => {
          if (!selectedNodeId) return
          setActiveWf((prev) => ({
            ...prev,
            nodes: prev.nodes.map((n) =>
              n.id === selectedNodeId ? { ...n, config: { ...(n.config || {}), ...patch } } : n,
            ),
          }))
          setDirty(true)
        }

        const deleteSelectedNode = () => {
          if (!selectedNodeId) return
          setActiveWf((prev) => ({
            ...prev,
            nodes: prev.nodes.filter((n) => n.id !== selectedNodeId),
            edges: prev.edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
          }))
          setSelectedNodeId(null)
          setDirty(true)
        }

        const deleteSelectedEdge = () => {
          if (!selectedEdgeId) return
          setActiveWf((prev) => ({
            ...prev,
            edges: prev.edges.filter((e) => e.id !== selectedEdgeId),
          }))
          setSelectedEdgeId(null)
          setDirty(true)
        }

        const updateSelectedEdgeLabel = (label) => {
          if (!selectedEdgeId) return
          setActiveWf((prev) => ({
            ...prev,
            edges: prev.edges.map((e) => (e.id === selectedEdgeId ? { ...e, label } : e)),
          }))
          setDirty(true)
        }

        const openBlueprint = async () => {
          if (!activeWf) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'compile', { workflow: activeWf })
          if (res && res.ok) setBlueprintModal(res.value)
        }

        const handleRunWorkflow = async () => {
          if (!activeWf) return
          const saved = dirty ? await handleSave() : activeWf
          if (!saved) return
          const res = await ctx.connection.rpc.call('/ecom-workflows', 'compile', { workflowId: saved.id })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to compile workflow')
            return
          }
          if (!res.value.ok) {
            setError('Fix workflow errors before running: ' + (res.value.errors || []).join('; '))
            return
          }
          const firstBotNode = (saved.nodes || []).find((n) => n.config && n.config.botId)
          const agentPreset = firstBotNode ? 'bot-' + firstBotNode.config.botId : 'standard'
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset,
            prompt:
              'Run the following compiled mind-map workflow strictly stage by stage:\n\n' +
              res.value.markdown +
              '\n\nStart with Stage 1 now. Pause at any approval gate and verify every output on disk.',
            whenDraftExists: 'append',
          })
        }

        const nodes = (activeWf && activeWf.nodes) || []
        const edges = (activeWf && activeWf.edges) || []
        const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]))
        const selectedNode = selectedNodeId ? nodeById[selectedNodeId] : null
        const selectedEdge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null
        const compiled = activeWf && activeWf.compiled

        return h(
          'div',
          { className: 'ew-shell' },
          h(
            'div',
            { className: 'ew-toolbar' },
            h(
              'div',
              { className: 'ew-row' },
              h('strong', { style: { fontSize: 15, marginRight: 4 } }, 'Workflows'),
              workflows.length > 0
                ? h(
                    'select',
                    {
                      className: 'ew-select',
                      value: activeWf ? activeWf.id : '',
                      onChange: (e) => loadWorkflowById(e.target.value),
                    },
                    workflows.map((w) => h('option', { key: w.id, value: w.id }, w.name)),
                  )
                : null,
              h(
                'button',
                { type: 'button', className: 'ew-btn', onClick: () => setNewWfModal(true) },
                '+ New',
              ),
              activeWf
                ? h(
                    'span',
                    {
                      className: 'ew-pill',
                      style: {
                        color: compiled && !compiled.ok ? '#dc2626' : '#059669',
                      },
                    },
                    nodes.length + ' nodes · ' + edges.length + ' links · ' + (compiled && !compiled.ok ? 'Check errors' : 'Valid'),
                  )
                : null,
            ),
            activeWf
              ? h(
                  'div',
                  { className: 'ew-row' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ew-btn' + (connectMode || connectFromId ? ' ew-btn-active' : ''),
                      onClick: () => {
                        setConnectMode(!connectMode)
                        setConnectFromId(null)
                      },
                    },
                    connectFromId ? 'Pick Target...' : connectMode ? 'Connecting' : 'Connect',
                  ),
                  h('button', { type: 'button', className: 'ew-btn', onClick: handleAutoLayout }, 'Auto-Layout'),
                  h('button', { type: 'button', className: 'ew-btn', onClick: () => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2))) }, '-'),
                  h('span', { style: { fontSize: 11.5, minWidth: 38, textAlign: 'center' } }, Math.round(zoom * 100) + '%'),
                  h('button', { type: 'button', className: 'ew-btn', onClick: () => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2))) }, '+'),
                  h('button', { type: 'button', className: 'ew-btn', onClick: () => { setZoom(0.72); setPan({ x: 24, y: 50 }) } }, 'Fit'),
                  h('button', { type: 'button', className: 'ew-btn', onClick: openBlueprint }, 'Blueprint'),
                  h(
                    'button',
                    { type: 'button', className: 'ew-btn', disabled: saving || !dirty, onClick: () => handleSave() },
                    saving ? 'Saving...' : dirty ? 'Save *' : 'Saved',
                  ),
                  h(
                    'button',
                    { type: 'button', className: 'ew-btn ew-btn-primary', onClick: handleRunWorkflow },
                    'Run Workflow',
                  ),
                  confirmDel
                    ? h(
                        React.Fragment,
                        null,
                        h('button', { type: 'button', className: 'ew-btn ew-btn-danger', onClick: handleDeleteWorkflow }, 'Confirm'),
                        h('button', { type: 'button', className: 'ew-btn', onClick: () => setConfirmDel(false) }, 'Cancel'),
                      )
                    : h('button', { type: 'button', className: 'ew-btn ew-btn-danger', onClick: () => setConfirmDel(true) }, 'Delete'),
                )
              : null,
          ),
          error ? h('div', { className: 'ew-banner' }, error) : null,
          loading
            ? h('div', { style: { padding: 40, textAlign: 'center', fontSize: 13 } }, 'Loading workflows...')
            : !activeWf
              ? h(
                  'div',
                  { style: { padding: 60, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 } },
                  h('div', { style: { fontSize: 15, fontWeight: 600 } }, 'No mind-map workflows yet'),
                  h('button', { type: 'button', className: 'ew-btn ew-btn-primary', onClick: () => setNewWfModal(true) }, '+ Create First Workflow'),
                )
              : h(
                  'div',
                  { className: 'ew-body' },
                  h(
                    'div',
                    {
                      className: 'ew-canvas-wrap',
                      onPointerDown: (e) => {
                        if (e.target === e.currentTarget) {
                          setSelectedNodeId(null)
                          setSelectedEdgeId(null)
                          setConnectFromId(null)
                          dragRef.current = {
                            kind: 'pan',
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: pan.x,
                            origY: pan.y,
                          }
                        }
                      },
                    },
                    connectFromId
                      ? h('div', { className: 'ew-hint-bar' }, 'Click any target node to connect from "' + (nodeById[connectFromId]?.title || connectFromId) + '"')
                      : null,
                    h(
                      'div',
                      {
                        className: 'ew-stage',
                        style: {
                          transform: 'translate(' + pan.x + 'px, ' + pan.y + 'px) scale(' + zoom + ')',
                        },
                      },
                      h(
                        'svg',
                        { className: 'ew-svg' },
                        h(
                          'defs',
                          null,
                          h(
                            'marker',
                            { id: 'ew-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' },
                            h('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#64748b' }),
                          ),
                          h(
                            'marker',
                            { id: 'ew-arrow-sel', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' },
                            h('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#4d6bfe' }),
                          ),
                        ),
                        edges.map((edge) => {
                          const src = nodeById[edge.from]
                          const dst = nodeById[edge.to]
                          if (!src || !dst) return null
                          const x1 = src.x + NODE_W
                          const y1 = src.y + NODE_H / 2
                          const x2 = dst.x
                          const y2 = dst.y + NODE_H / 2
                          const dx = Math.max(48, Math.abs(x2 - x1) * 0.45)
                          const d = 'M ' + x1 + ' ' + y1 + ' C ' + (x1 + dx) + ' ' + y1 + ', ' + (x2 - dx) + ' ' + y2 + ', ' + x2 + ' ' + y2
                          const isSel = selectedEdgeId === edge.id
                          const midX = (x1 + x2) / 2
                          const midY = (y1 + y2) / 2
                          return h(
                            'g',
                            { key: edge.id },
                            h('path', {
                              d,
                              className: 'ew-edge-hit',
                              onClick: (e) => {
                                e.stopPropagation()
                                setSelectedEdgeId(edge.id)
                                setSelectedNodeId(null)
                              },
                            }),
                            h('path', {
                              d,
                              className: 'ew-edge-line',
                              stroke: isSel ? '#4d6bfe' : '#64748b',
                              markerEnd: isSel ? 'url(#ew-arrow-sel)' : 'url(#ew-arrow)',
                            }),
                            edge.label
                              ? h(
                                  'g',
                                  null,
                                  h('rect', {
                                    x: midX - 28,
                                    y: midY - 10,
                                    width: 56,
                                    height: 20,
                                    rx: 10,
                                    fill: '#ffffff',
                                    stroke: isSel ? '#4d6bfe' : '#cbd5e1',
                                  }),
                                  h(
                                    'text',
                                    {
                                      x: midX,
                                      y: midY + 4,
                                      textAnchor: 'middle',
                                      fontSize: 10.5,
                                      fontWeight: 600,
                                      fill: isSel ? '#4d6bfe' : '#334155',
                                    },
                                    edge.label,
                                  ),
                                )
                              : null,
                          )
                        }),
                      ),
                      nodes.map((node) => {
                        const meta = TYPE_BY_ID[node.type] || NODE_TYPES[1]
                        const isSel = selectedNodeId === node.id
                        const isSrc = connectFromId === node.id
                        const cfg = node.config || {}
                        return h(
                          'div',
                          {
                            key: node.id,
                            className:
                              'ew-node' +
                              (isSel ? ' ew-node-selected' : '') +
                              (isSrc ? ' ew-node-source' : ''),
                            style: { left: node.x, top: node.y },
                            onPointerDown: (e) => {
                              e.stopPropagation()
                              if (connectMode || connectFromId) {
                                if (!connectFromId) {
                                  setConnectFromId(node.id)
                                  setSelectedNodeId(node.id)
                                } else {
                                  connectNodes(connectFromId, node.id)
                                }
                                return
                              }
                              setSelectedNodeId(node.id)
                              setSelectedEdgeId(null)
                              dragRef.current = {
                                kind: 'node',
                                nodeId: node.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: node.x,
                                origY: node.y,
                              }
                            },
                          },
                          h('div', { className: 'ew-node-accent', style: { background: meta.color } }),
                          h('div', { className: 'ew-node-type', style: { color: meta.color } }, meta.label),
                          h('div', { className: 'ew-node-title' }, node.title),
                          node.subtitle ? h('div', { className: 'ew-node-sub' }, node.subtitle) : null,
                          cfg.botId
                            ? h('div', { className: 'ew-node-meta' }, 'Bot: ' + cfg.botId)
                            : cfg.toolHint
                              ? h('div', { className: 'ew-node-meta' }, cfg.toolHint)
                              : null,
                          h('button', {
                            type: 'button',
                            className: 'ew-port ew-port-in',
                            title: 'Connect into this node',
                            onPointerDown: (e) => {
                              e.stopPropagation()
                              if (connectFromId) connectNodes(connectFromId, node.id)
                            },
                          }),
                          h('button', {
                            type: 'button',
                            className: 'ew-port ew-port-out',
                            title: 'Click to connect from this node',
                            onPointerDown: (e) => {
                              e.stopPropagation()
                              setConnectFromId(node.id)
                              setSelectedNodeId(node.id)
                            },
                          }),
                        )
                      }),
                    ),
                    h(
                      'div',
                      { className: 'ew-palette' },
                      NODE_TYPES.map((nt) =>
                        h(
                          'button',
                          {
                            key: nt.type,
                            type: 'button',
                            className: 'ew-chip',
                            onClick: () => handleAddNode(nt.type),
                          },
                          h('span', { className: 'ew-dot', style: { background: nt.color } }),
                          '+ ' + nt.label,
                        ),
                      ),
                    ),
                  ),
                  selectedNode || selectedEdge
                    ? h(
                        'div',
                        { className: 'ew-inspector' },
                        selectedNode
                          ? h(
                              React.Fragment,
                              null,
                              h(
                                'div',
                                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                                h('strong', { style: { fontSize: 13.5 } }, 'Edit Node'),
                                h('button', { type: 'button', className: 'ew-btn', onClick: () => setSelectedNodeId(null) }, 'Close'),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Type'),
                                h(
                                  'select',
                                  {
                                    className: 'ew-select',
                                    value: selectedNode.type,
                                    onChange: (e) => updateSelectedNode({ type: e.target.value }),
                                  },
                                  NODE_TYPES.map((nt) => h('option', { key: nt.type, value: nt.type }, nt.label)),
                                ),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Title'),
                                h('input', {
                                  className: 'ew-input',
                                  value: selectedNode.title || '',
                                  onChange: (e) => updateSelectedNode({ title: e.target.value }),
                                }),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Subtitle'),
                                h('input', {
                                  className: 'ew-input',
                                  value: selectedNode.subtitle || '',
                                  onChange: (e) => updateSelectedNode({ subtitle: e.target.value }),
                                }),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Assign Bot (optional)'),
                                h(
                                  'select',
                                  {
                                    className: 'ew-select',
                                    value: (selectedNode.config && selectedNode.config.botId) || '',
                                    onChange: (e) => updateSelectedNodeConfig({ botId: e.target.value }),
                                  },
                                  h('option', { value: '' }, 'None (current agent)'),
                                  bots.map((b) => h('option', { key: b.id, value: b.id }, b.name + ' (' + b.id + ')')),
                                ),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Tool / App Hint'),
                                h('input', {
                                  className: 'ew-input',
                                  placeholder: 'e.g. COMPOSIO_SEARCH_TOOLS, browser_ensure',
                                  value: (selectedNode.config && selectedNode.config.toolHint) || '',
                                  onChange: (e) => updateSelectedNodeConfig({ toolHint: e.target.value }),
                                }),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Exact Step Instructions'),
                                h('textarea', {
                                  className: 'ew-textarea',
                                  rows: 3,
                                  value: (selectedNode.config && selectedNode.config.instructions) || '',
                                  onChange: (e) => updateSelectedNodeConfig({ instructions: e.target.value }),
                                }),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Expected Output'),
                                h('input', {
                                  className: 'ew-input',
                                  value: (selectedNode.config && selectedNode.config.expectedOutput) || '',
                                  onChange: (e) => updateSelectedNodeConfig({ expectedOutput: e.target.value }),
                                }),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Connect To Node'),
                                h(
                                  'div',
                                  { className: 'ew-row', style: { flexWrap: 'nowrap' } },
                                  h(
                                    'select',
                                    {
                                      className: 'ew-select',
                                      style: { flex: 1 },
                                      value: connectTargetId,
                                      onChange: (e) => setConnectTargetId(e.target.value),
                                    },
                                    h('option', { value: '' }, 'Pick target...'),
                                    nodes
                                      .filter((n) => n.id !== selectedNode.id)
                                      .map((n) => h('option', { key: n.id, value: n.id }, n.title)),
                                  ),
                                  h(
                                    'button',
                                    {
                                      type: 'button',
                                      className: 'ew-btn',
                                      onClick: () => {
                                        if (connectTargetId) {
                                          connectNodes(selectedNode.id, connectTargetId)
                                          setConnectTargetId('')
                                        }
                                      },
                                    },
                                    'Link',
                                  ),
                                ),
                              ),
                              h(
                                'button',
                                { type: 'button', className: 'ew-btn ew-btn-danger', onClick: deleteSelectedNode },
                                'Delete Node',
                              ),
                            )
                          : h(
                              React.Fragment,
                              null,
                              h(
                                'div',
                                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                                h('strong', { style: { fontSize: 13.5 } }, 'Edit Connection'),
                                h('button', { type: 'button', className: 'ew-btn', onClick: () => setSelectedEdgeId(null) }, 'Close'),
                              ),
                              h(
                                'div',
                                { style: { fontSize: 12.5 } },
                                (nodeById[selectedEdge.from]?.title || selectedEdge.from) +
                                  ' -> ' +
                                  (nodeById[selectedEdge.to]?.title || selectedEdge.to),
                              ),
                              h(
                                'div',
                                { className: 'ew-field' },
                                h('label', null, 'Edge Label (optional)'),
                                h('input', {
                                  className: 'ew-input',
                                  placeholder: 'e.g. Pass, Approved',
                                  value: selectedEdge.label || '',
                                  onChange: (e) => updateSelectedEdgeLabel(e.target.value),
                                }),
                              ),
                              h(
                                'button',
                                { type: 'button', className: 'ew-btn ew-btn-danger', onClick: deleteSelectedEdge },
                                'Delete Connection',
                              ),
                            ),
                      )
                    : null,
                ),
          blueprintModal
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: () => setBlueprintModal(null) },
                h(
                  'div',
                  { className: 'ew-modal', onClick: (e) => e.stopPropagation() },
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'Compiled Agent Blueprint'),
                    h(
                      'div',
                      { className: 'ew-row' },
                      h('button', { type: 'button', className: 'ew-btn ew-btn-primary', onClick: () => { setBlueprintModal(null); handleRunWorkflow() } }, 'Run Workflow'),
                      h('button', { type: 'button', className: 'ew-btn', onClick: () => setBlueprintModal(null) }, 'Close'),
                    ),
                  ),
                  h('div', { className: 'ew-modal-body' }, h('pre', { className: 'ew-pre' }, blueprintModal.markdown)),
                ),
              )
            : null,
          newWfModal
            ? h(
                'div',
                { className: 'ew-backdrop', onClick: () => setNewWfModal(false) },
                h(
                  'form',
                  { className: 'ew-modal', style: { width: 'min(420px, 100%)' }, onSubmit: handleCreateWorkflow, onClick: (e) => e.stopPropagation() },
                  h(
                    'div',
                    { className: 'ew-modal-head' },
                    h('strong', { style: { fontSize: 15 } }, 'New Workflow'),
                    h('button', { type: 'button', className: 'ew-btn', onClick: () => setNewWfModal(false) }, 'Close'),
                  ),
                  h(
                    'div',
                    { className: 'ew-modal-body', style: { display: 'flex', flexDirection: 'column', gap: 12 } },
                    h('input', {
                      className: 'ew-input',
                      placeholder: 'e.g. Weekly Research to Report',
                      value: newWfName,
                      onChange: (e) => setNewWfName(e.target.value),
                      required: true,
                    }),
                    h(
                      'div',
                      { className: 'ew-row', style: { justifyContent: 'flex-end' } },
                      h('button', { type: 'button', className: 'ew-btn', onClick: () => setNewWfModal(false) }, 'Cancel'),
                      h('button', { type: 'submit', className: 'ew-btn ew-btn-primary' }, 'Create'),
                    ),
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
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
              },
              WorkflowsPage,
            ),
          ),
        'ecom-workflows: main page',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 6,
                label: () => 'Workflows',
              },
              WorkflowsIcon,
            ),
          ),
        'ecom-workflows: sidebar entry',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
