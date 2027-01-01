window.__ModuleLoader__.load({
  id: 'ecom-dsh-browser',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-browser'
    const PICKER_ID = 'ecom-browser-picker'
    const STYLE_ID = 'ecom-dsh-browser-styles'

    const CSS = `
      .ebr-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ebr-head {
        display: flex;
        flex-wrap: nowrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .ebr-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ebr-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ebr-sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        line-height: 1.45;
      }
      .ebr-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
        color: var(--dsw-alias-label-primary, #111827);
        white-space: nowrap;
      }
      .ebr-pill-mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-weight: 500;
        color: var(--dsw-alias-label-secondary, #4b5563);
      }
      .ebr-pill-default {
        border-color: var(--dsw-alias-label-primary, #111827);
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .ebr-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        flex-shrink: 0;
      }
      .ebr-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 15px 17px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ebr-card-create {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.16));
      }
      .ebr-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .ebr-card-title {
        font-size: 14.5px;
        font-weight: 650;
        margin: 0;
      }
      .ebr-meta {
        font-size: 12px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
        overflow-wrap: anywhere;
      }
      .ebr-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .ebr-mode-tabs {
        display: inline-flex;
        gap: 4px;
        padding: 3px;
        border-radius: var(--dsw-radius-md, 10px);
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ebr-mode-tab {
        padding: 5px 11px;
        border-radius: 7px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--dsw-alias-label-secondary, #6b7280);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .ebr-mode-tab-active {
        background: var(--dsw-alias-bg-base, #ffffff);
        border-color: var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        color: var(--dsw-alias-label-primary, #111827);
      }
      .ebr-input {
        flex: 1;
        min-width: 180px;
        padding: 7px 11px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13px;
        outline: none;
      }
      .ebr-input:focus {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-input-sm {
        padding: 5px 9px;
        font-size: 12.5px;
        min-width: 120px;
      }
      .ebr-check {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #4b5563);
        cursor: pointer;
      }
      .ebr-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 7px 13px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
        white-space: nowrap;
      }
      .ebr-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ebr-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .ebr-btn-primary {
        background: var(--dsw-alias-brand-primary, #4d6bfe);
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        color: #ffffff;
      }
      .ebr-btn-primary:hover:not(:disabled) {
        filter: brightness(0.95);
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-btn-danger {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
      }
      .ebr-btn-sm {
        padding: 5px 10px;
        font-size: 12px;
      }
      .ebr-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ebr-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
      }
      .ebr-banner-ok {
        color: var(--dsw-alias-label-primary, #111827);
        border-color: var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ebr-drawer {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ebr-tab-item {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 7px 10px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ebr-tab-title {
        font-size: 12.5px;
        font-weight: 600;
      }
      .ebr-tab-url {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
      }
      .ebr-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 10050;
      }
      .ebr-modal {
        width: min(740px, 100%);
        max-height: 82vh;
        background: var(--dsw-alias-bg-overlay, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        border-radius: var(--dsw-radius-xl, 14px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ebr-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ebr-modal-body {
        padding: 16px 18px;
        overflow-y: auto;
      }
      .ebr-pre {
        margin: 0;
        white-space: pre-wrap;
        word-break: break-word;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12.5px;
        background: var(--dsw-alias-bg-layer-1, #f3f4f6);
        padding: 14px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }

      /* Chat Composer Browser Picker */
      .ebr-picker-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12px;
        font-weight: 550;
        cursor: pointer;
        white-space: nowrap;
        max-width: 210px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ebr-picker-btn:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ebr-picker-btn-pinned {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-picker-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .ebr-popover {
        position: fixed;
        z-index: 10040;
        width: 340px;
        max-width: calc(100vw - 24px);
        max-height: 440px;
        background: var(--dsw-alias-bg-overlay, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        border-radius: var(--dsw-radius-xl, 14px);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .ebr-pop-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ebr-pop-title {
        font-size: 12.5px;
        font-weight: 650;
        margin: 0;
      }
      .ebr-pop-list {
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        overflow-y: auto;
        max-height: 270px;
      }
      .ebr-pop-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 9px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        cursor: pointer;
        text-align: left;
      }
      .ebr-pop-item:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ebr-pop-item-active {
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
        border-color: var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
      }
      .ebr-pop-item-main {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }
      .ebr-pop-item-name {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--dsw-alias-label-primary, #111827);
      }
      .ebr-pop-item-sub {
        font-size: 11px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }
      .ebr-pop-foot {
        padding: 9px 10px;
        border-top: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        display: flex;
        flex-direction: column;
        gap: 7px;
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

    function BrowserIcon(props) {
      const size = (props && props.size) || 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          style: { flexShrink: 0 },
        },
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('path', { d: 'M3 12h18' }),
        h('path', { d: 'M12 3a14.5 14.5 0 0 0 0 18' }),
        h('path', { d: 'M12 3a14.5 14.5 0 0 1 0 18' }),
      )
    }

    function displayHost(rawUrl) {
      try {
        return new URL(rawUrl).host || rawUrl
      } catch {
        return rawUrl
      }
    }

    // Shared in-memory pub-sub state so Settings -> Browsers and Chat Composer Picker stay synced.
    const sharedStore = {
      data: { defaultInstanceId: 'main', instances: [], sessionBindings: {} },
      loaded: false,
      listeners: new Set(),
      inflight: null,
    }

    function notifyStore() {
      for (const fn of sharedStore.listeners) {
        try {
          fn(sharedStore.data)
        } catch {
          // ignore
        }
      }
    }

    function setSharedList(list) {
      if (list && Array.isArray(list.instances)) {
        sharedStore.data = list
        sharedStore.loaded = true
        notifyStore()
      }
    }

    async function refreshSharedList(ctx) {
      if (sharedStore.inflight) return sharedStore.inflight
      sharedStore.inflight = (async () => {
        try {
          const res = await ctx.connection.rpc.call('/ecom-browser', 'instances.list', {})
          if (res && res.ok && res.value) {
            setSharedList(res.value)
            return res.value
          }
          return sharedStore.data
        } finally {
          sharedStore.inflight = null
        }
      })()
      return sharedStore.inflight
    }

    function useSharedInstances(ctx) {
      const [data, setData] = React.useState(sharedStore.data)
      React.useEffect(() => {
        sharedStore.listeners.add(setData)
        if (!sharedStore.loaded) {
          refreshSharedList(ctx).catch(() => {})
        }
        return () => {
          sharedStore.listeners.delete(setData)
        }
      }, [ctx])
      return data
    }

    function dotBg(running) {
      return running
        ? 'var(--dsw-alias-label-primary, #111827)'
        : 'var(--dsw-alias-label-tertiary, #9ca3af)'
    }

    function createBrowserSection(ctx) {
      return function BrowserSection() {
        const listData = useSharedInstances(ctx)
        const [loading, setLoading] = React.useState(false)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [showCreate, setShowCreate] = React.useState(false)
        const [newName, setNewName] = React.useState('')
        const [newMode, setNewMode] = React.useState('managed')
        const [newPort, setNewPort] = React.useState('')
        const [newLaunch, setNewLaunch] = React.useState(true)
        const [expandedId, setExpandedId] = React.useState('')
        const [urlById, setUrlById] = React.useState({})
        const [cooldownById, setCooldownById] = React.useState({})
        const [renamingId, setRenamingId] = React.useState('')
        const [renameText, setRenameText] = React.useState('')
        const [confirmDeleteId, setConfirmDeleteId] = React.useState('')
        const [removeProfileOnDelete, setRemoveProfileOnDelete] = React.useState(false)
        const [skillModal, setSkillModal] = React.useState(null)

        const loadAll = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            await refreshSharedList(ctx)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadAll()
          const off =
            typeof ctx.on === 'function' ? ctx.on('connection/reset', () => loadAll()) : null
          return () => {
            if (typeof off === 'function') off()
          }
        }, [loadAll])

        const loadCooldownFor = async (instId) => {
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'cooldown', {
              instanceId: instId,
              action: 'check',
              site: 'google-flow',
              targetAction: 'video_draft',
            })
            if (res && res.ok && res.value) {
              setCooldownById((prev) => ({ ...prev, [instId]: res.value }))
            }
          } catch {
            // ignore
          }
        }

        const toggleExpand = (instId) => {
          const next = expandedId === instId ? '' : instId
          setExpandedId(next)
          if (next) loadCooldownFor(next)
        }

        const handleCreate = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          setBusy('create')
          setError('')
          setNotice('')
          try {
            const payload = {
              name: newName.trim(),
              mode: newMode,
              launch: newMode === 'managed' ? newLaunch : false,
              urls:
                newLaunch && newMode === 'managed'
                  ? [
                      'https://accounts.google.com/',
                      'https://gemini.google.com/app',
                      'https://labs.google/fx/tools/flow',
                      'https://app.trendtrack.io/',
                    ]
                  : [],
            }
            if (newPort.trim()) {
              const p = Number(newPort.trim())
              if (!Number.isInteger(p)) {
                throw new Error('Enter a valid CDP port number such as 9356 or 9222.')
              }
              payload.port = p
            }
            const res = await ctx.connection.rpc.call('/ecom-browser', 'instances.create', payload)
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to create instance')
            }
            setSharedList(res.value.list)
            setNewName('')
            setNewPort('')
            setShowCreate(false)
            const created = res.value.instance
            if (created && created.warning) {
              setError(created.warning)
            } else {
              setNotice(
                'Created "' +
                  created.name +
                  '" on port ' +
                  created.port +
                  ' (MCP: ' +
                  created.mcpServerName +
                  '). Sign in once inside that window and it stays saved.',
              )
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const runInstanceAction = async (busyKey, endpoint, payload, okMsgFn) => {
          setBusy(busyKey)
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', endpoint, payload)
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Action failed')
            }
            if (res.value && res.value.list) setSharedList(res.value.list)
            if (res.value && res.value.instance && res.value.instance.warning) {
              setError(res.value.instance.warning)
            } else if (okMsgFn) {
              setNotice(okMsgFn(res.value))
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleTest = async (inst) => {
          setBusy('test:' + inst.id)
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'instances.test', {
              instanceId: inst.id,
              ensure: true,
              runCli: true,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Test failed')
            }
            const t = res.value
            if (t.ok) setNotice(t.summary)
            else setError(t.summary + (t.cliOutputTail ? ' (' + t.cliOutputTail + ')' : ''))
            await refreshSharedList(ctx)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleResetCooldown = async (instId) => {
          setBusy('cd:' + instId)
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'cooldown', {
              instanceId: instId,
              action: 'reset',
              site: 'google-flow',
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to reset cooldown')
            }
            setCooldownById((prev) => ({
              ...prev,
              [instId]: (res.value && res.value.state) || res.value,
            }))
            setNotice('Cooldown reset for ' + instId + '.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const openSkill = async () => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-browser', 'skill', {})
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to load playbook')
            return
          }
          setSkillModal(res.value)
        }

        const instances = Array.isArray(listData.instances) ? listData.instances : []
        const runningCount = instances.filter((i) => i.running).length

        return h(
          'div',
          { className: 'ebr-root' },
          h(
            'div',
            { className: 'ebr-head' },
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h(
                'div',
                { className: 'ebr-title-row' },
                h('h2', { className: 'ebr-title' }, 'Browser Instances'),
                h(
                  'span',
                  { className: 'ebr-pill' },
                  h('span', { className: 'ebr-dot', style: { background: dotBg(runningCount > 0) } }),
                  runningCount + ' running · ' + instances.length + ' total',
                ),
              ),
              h(
                'p',
                { className: 'ebr-sub' },
                'Create isolated Chrome instances (each with its own saved logins, port, and dynamic MCP server). Pin any chat to its own browser right from the chat composer.',
              ),
            ),
            h(
              'div',
              { className: 'ebr-row', style: { flexShrink: 0, flexWrap: 'nowrap' } },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: () => setShowCreate((v) => !v),
                },
                '+ New Instance',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  onClick: openSkill,
                },
                'Playbook',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: loading,
                  onClick: loadAll,
                },
                'Refresh',
              ),
            ),
          ),
          error ? h('div', { className: 'ebr-banner ebr-banner-error' }, error) : null,
          notice ? h('div', { className: 'ebr-banner ebr-banner-ok' }, notice) : null,
          showCreate
            ? h(
                'form',
                { className: 'ebr-card ebr-card-create', onSubmit: handleCreate },
                h('h3', { className: 'ebr-card-title' }, 'New Browser Instance'),
                h(
                  'div',
                  { className: 'ebr-row' },
                  h(
                    'div',
                    { className: 'ebr-mode-tabs' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className:
                          'ebr-mode-tab' + (newMode === 'managed' ? ' ebr-mode-tab-active' : ''),
                        onClick: () => setNewMode('managed'),
                      },
                      'New Isolated Chrome (Auto Port)',
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className:
                          'ebr-mode-tab' + (newMode === 'external' ? ' ebr-mode-tab-active' : ''),
                        onClick: () => setNewMode('external'),
                      },
                      'Attach Existing CDP Port',
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'ebr-row' },
                  h('input', {
                    type: 'text',
                    className: 'ebr-input',
                    placeholder: 'Instance name (e.g. Flow Agent 2, Research Chrome)',
                    value: newName,
                    onChange: (e) => setNewName(e.target.value),
                    autoFocus: true,
                  }),
                  newMode === 'external'
                    ? h('input', {
                        type: 'text',
                        inputMode: 'numeric',
                        className: 'ebr-input',
                        style: { maxWidth: 180 },
                        placeholder: 'CDP port (e.g. 9222)',
                        value: newPort,
                        onChange: (e) => setNewPort(e.target.value),
                      })
                    : null,
                ),
                newMode === 'managed'
                  ? h(
                      'label',
                      { className: 'ebr-check' },
                      h('input', {
                        type: 'checkbox',
                        checked: newLaunch,
                        onChange: (e) => setNewLaunch(Boolean(e.target.checked)),
                      }),
                      'Launch immediately & open starter sign-in tabs (Google, Gemini, Flow, TrendTrack)',
                    )
                  : h(
                      'p',
                      { className: 'ebr-meta' },
                      'Start Chrome or Edge with --remote-debugging-port=<port> first. Reserved ports 9344-9350 are blocked.',
                    ),
                h(
                  'div',
                  { className: 'ebr-row' },
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                      disabled: Boolean(busy) || (newMode === 'external' && !newPort.trim()),
                    },
                    busy === 'create'
                      ? 'Creating...'
                      : newMode === 'managed' && newLaunch
                        ? 'Create & Launch'
                        : 'Create Instance',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ebr-btn ebr-btn-sm',
                      onClick: () => setShowCreate(false),
                    },
                    'Cancel',
                  ),
                ),
              )
            : null,
          instances.map((inst) => {
            const isExpanded = expandedId === inst.id
            const isRenaming = renamingId === inst.id
            const isConfirmDel = confirmDeleteId === inst.id
            const cd = cooldownById[inst.id]
            const urlVal = urlById[inst.id] || ''
            const tabs = Array.isArray(inst.tabs) ? inst.tabs : []
            return h(
              'div',
              { key: inst.id, className: 'ebr-card' },
              h(
                'div',
                { className: 'ebr-card-head' },
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0, flex: 1 } },
                  isRenaming
                    ? h(
                        'form',
                        {
                          className: 'ebr-row',
                          onSubmit: (e) => {
                            e.preventDefault()
                            runInstanceAction(
                              'rename:' + inst.id,
                              'instances.rename',
                              { instanceId: inst.id, name: renameText },
                              () => {
                                setRenamingId('')
                                return 'Renamed instance.'
                              },
                            )
                          },
                        },
                        h('input', {
                          type: 'text',
                          className: 'ebr-input ebr-input-sm',
                          style: { maxWidth: 240 },
                          value: renameText,
                          onChange: (e) => setRenameText(e.target.value),
                          autoFocus: true,
                        }),
                        h(
                          'button',
                          { type: 'submit', className: 'ebr-btn ebr-btn-primary ebr-btn-sm' },
                          'Save',
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ebr-btn ebr-btn-sm',
                            onClick: () => setRenamingId(''),
                          },
                          'Cancel',
                        ),
                      )
                    : h(
                        'div',
                        { className: 'ebr-row', style: { gap: 7 } },
                        h('h3', { className: 'ebr-card-title' }, inst.name),
                        h(
                          'span',
                          { className: 'ebr-pill' },
                          h('span', { className: 'ebr-dot', style: { background: dotBg(inst.running) } }),
                          (inst.running ? 'Live' : 'Stopped') +
                            ' · Port ' +
                            inst.port +
                            (inst.running ? ' · ' + tabs.length + ' tab' + (tabs.length === 1 ? '' : 's') : ''),
                        ),
                        inst.isDefault
                          ? h('span', { className: 'ebr-pill ebr-pill-default' }, 'Default')
                          : null,
                        h('span', { className: 'ebr-pill ebr-pill-mono' }, 'MCP: ' + inst.mcpServerName),
                        inst.boundCount > 0
                          ? h(
                              'span',
                              { className: 'ebr-pill' },
                              'Bound to ' + inst.boundCount + ' chat' + (inst.boundCount === 1 ? '' : 's'),
                            )
                          : null,
                      ),
                  h(
                    'p',
                    { className: 'ebr-meta' },
                    (inst.mode === 'external' ? 'External CDP' : 'Isolated Chrome Profile') +
                      ' · ' +
                      inst.cdpUrl +
                      (inst.profileDir ? ' · ' + inst.profileDir : ''),
                  ),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    onClick: () => toggleExpand(inst.id),
                  },
                  isExpanded ? 'Hide Details' : 'Tabs & Pacing',
                ),
              ),
              h(
                'div',
                { className: 'ebr-row' },
                !inst.running
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                        disabled: Boolean(busy),
                        onClick: () =>
                          runInstanceAction(
                            'launch:' + inst.id,
                            'instances.launch',
                            { instanceId: inst.id },
                            (v) => 'Launched ' + v.instance.name + ' on port ' + v.instance.port + '.',
                          ),
                      },
                      busy === 'launch:' + inst.id ? 'Launching...' : 'Launch',
                    )
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'ebr-btn ebr-btn-sm',
                        disabled: Boolean(busy),
                        onClick: () =>
                          runInstanceAction(
                            'stop:' + inst.id,
                            'instances.stop',
                            { instanceId: inst.id },
                            (v) =>
                              v.stopped
                                ? 'Stopped ' + inst.name + ' cleanly (other browsers untouched).'
                                : 'Sent close request to ' + inst.name + ' tabs.',
                          ),
                      },
                      busy === 'stop:' + inst.id ? 'Stopping...' : 'Stop',
                    ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: () =>
                      runInstanceAction(
                        'setup:' + inst.id,
                        'instances.openSetup',
                        { instanceId: inst.id },
                        () => 'Opened starter sign-in tabs in ' + inst.name + '.',
                      ),
                  },
                  busy === 'setup:' + inst.id ? 'Opening...' : 'Sign-In Tabs',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: () =>
                      runInstanceAction(
                        'flow:' + inst.id,
                        'instances.openUrl',
                        { instanceId: inst.id, url: 'https://labs.google/fx/tools/flow' },
                        () => 'Opened Google Flow in ' + inst.name + '.',
                      ),
                  },
                  'Open Flow',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: () => handleTest(inst),
                  },
                  busy === 'test:' + inst.id ? 'Testing...' : 'Test',
                ),
                !inst.isDefault
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'ebr-btn ebr-btn-sm',
                        disabled: Boolean(busy),
                        onClick: () =>
                          runInstanceAction(
                            'def:' + inst.id,
                            'instances.setDefault',
                            { instanceId: inst.id },
                            () => 'Set ' + inst.name + ' as default browser for unbound chats.',
                          ),
                      },
                      'Set Default',
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: () => {
                      setRenamingId(inst.id)
                      setRenameText(inst.name)
                    },
                  },
                  'Rename',
                ),
                inst.id !== 'main'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'ebr-btn ebr-btn-danger ebr-btn-sm',
                        disabled: Boolean(busy),
                        onClick: () => {
                          setConfirmDeleteId(isConfirmDel ? '' : inst.id)
                          setRemoveProfileOnDelete(false)
                        },
                      },
                      'Delete',
                    )
                  : null,
              ),
              isConfirmDel
                ? h(
                    'div',
                    { className: 'ebr-drawer' },
                    h(
                      'p',
                      { className: 'ebr-meta', style: { color: 'var(--dsw-alias-state-error-primary, #dc2626)' } },
                      'Delete "' + inst.name + '" and remove its dynamic MCP server (' + inst.mcpServerName + ')?',
                    ),
                    inst.mode === 'managed'
                      ? h(
                          'label',
                          { className: 'ebr-check' },
                          h('input', {
                            type: 'checkbox',
                            checked: removeProfileOnDelete,
                            onChange: (e) => setRemoveProfileOnDelete(Boolean(e.target.checked)),
                          }),
                          'Also delete saved Chrome profile & sign-ins on disk',
                        )
                      : null,
                    h(
                      'div',
                      { className: 'ebr-row' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ebr-btn ebr-btn-danger ebr-btn-sm',
                          disabled: Boolean(busy),
                          onClick: () =>
                            runInstanceAction(
                              'del:' + inst.id,
                              'instances.delete',
                              { instanceId: inst.id, removeProfile: removeProfileOnDelete },
                              () => {
                                setConfirmDeleteId('')
                                return 'Deleted ' + inst.name + '.'
                              },
                            ),
                        },
                        busy === 'del:' + inst.id ? 'Deleting...' : 'Confirm Delete',
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ebr-btn ebr-btn-sm',
                          onClick: () => setConfirmDeleteId(''),
                        },
                        'Cancel',
                      ),
                    ),
                  )
                : null,
              isExpanded
                ? h(
                    'div',
                    { className: 'ebr-drawer' },
                    h(
                      'form',
                      {
                        className: 'ebr-row',
                        onSubmit: (e) => {
                          e.preventDefault()
                          if (!urlVal.trim()) return
                          runInstanceAction(
                            'url:' + inst.id,
                            'instances.openUrl',
                            { instanceId: inst.id, url: urlVal.trim() },
                            () => {
                              setUrlById((prev) => ({ ...prev, [inst.id]: '' }))
                              return 'Opened tab in ' + inst.name + '.'
                            },
                          )
                        },
                      },
                      h('input', {
                        type: 'text',
                        className: 'ebr-input ebr-input-sm',
                        placeholder: 'Open URL in ' + inst.name + '...',
                        value: urlVal,
                        onChange: (e) =>
                          setUrlById((prev) => ({ ...prev, [inst.id]: e.target.value })),
                      }),
                      h(
                        'button',
                        {
                          type: 'submit',
                          className: 'ebr-btn ebr-btn-sm',
                          disabled: Boolean(busy) || !urlVal.trim(),
                        },
                        'Open',
                      ),
                    ),
                    h(
                      'div',
                      { className: 'ebr-row', style: { justifyContent: 'space-between' } },
                      h(
                        'span',
                        { className: 'ebr-meta' },
                        'Google Flow Pacing (slot: ' +
                          (inst.id === 'main' ? 'u0' : inst.id) +
                          '): ' +
                          (cd
                            ? cd.lockoutActive
                              ? 'Paused ' + cd.waitSeconds + 's'
                              : cd.allowed
                                ? 'Ready'
                                : 'Wait ' + cd.waitSeconds + 's'
                            : 'Ready') +
                          ' · Batch ' +
                          ((cd && cd.batchClipsUsed) || 0) +
                          '/' +
                          ((cd && cd.batchCap) || 6),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ebr-btn ebr-btn-sm',
                          disabled: Boolean(busy),
                          onClick: () => handleResetCooldown(inst.id),
                        },
                        'Reset Cooldown',
                      ),
                    ),
                    tabs.length > 0
                      ? h(
                          'div',
                          { style: { display: 'flex', flexDirection: 'column', gap: 5 } },
                          tabs.map((tab) =>
                            h(
                              'div',
                              { key: tab.id || tab.url, className: 'ebr-tab-item' },
                              h('span', { className: 'ebr-tab-title' }, tab.title || '(Untitled)'),
                              h('span', { className: 'ebr-tab-url' }, displayHost(tab.url)),
                            ),
                          ),
                        )
                      : h('p', { className: 'ebr-meta' }, 'No open tabs (instance stopped or blank).'),
                  )
                : null,
            )
          }),
          h(
            'p',
            { className: 'ebr-meta' },
            'Ports 9344-9350 are reserved and blocked. Every new isolated browser receives its own profile directory and auto-registers chrome-devtools-<id> immediately without restarting DSH.',
          ),
          skillModal
            ? h(
                'div',
                { className: 'ebr-backdrop', onClick: () => setSkillModal(null) },
                h(
                  'div',
                  { className: 'ebr-modal', onClick: (e) => e.stopPropagation() },
                  h(
                    'div',
                    { className: 'ebr-modal-head' },
                    h('h3', { className: 'ebr-card-title' }, skillModal.name),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ebr-btn ebr-btn-sm',
                        onClick: () => setSkillModal(null),
                      },
                      'Close',
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ebr-modal-body' },
                    h('pre', { className: 'ebr-pre' }, skillModal.content),
                  ),
                ),
              )
            : null,
        )
      }
    }

    function createBrowserSessionPicker(ctx) {
      return function BrowserSessionPicker(props) {
        const sessionId = props && props.sessionId ? String(props.sessionId).trim() : ''
        const listData = useSharedInstances(ctx)
        const [open, setOpen] = React.useState(false)
        const [anchorRect, setAnchorRect] = React.useState(null)
        const [busy, setBusy] = React.useState('')
        const [err, setErr] = React.useState('')
        const [quickName, setQuickName] = React.useState('')
        const [showQuickCreate, setShowQuickCreate] = React.useState(false)
        const btnRef = React.useRef(null)
        const popRef = React.useRef(null)

        const instances = Array.isArray(listData.instances) ? listData.instances : []
        const bindings = (listData && listData.sessionBindings) || {}
        const explicitId = sessionId ? bindings[sessionId] || null : null
        const activeId = explicitId || listData.defaultInstanceId || 'main'
        const activeInst =
          instances.find((i) => i.id === activeId) ||
          instances[0] || {
            id: 'main',
            name: 'Main Browser',
            port: 9355,
            running: false,
            mcpServerName: 'chrome-devtools',
          }

        const updatePosition = React.useCallback(() => {
          if (!btnRef.current) return
          setAnchorRect(btnRef.current.getBoundingClientRect())
        }, [])

        React.useEffect(() => {
          if (!open) return
          refreshSharedList(ctx).catch(() => {})
          updatePosition()
          const onDocClick = (e) => {
            if (btnRef.current && btnRef.current.contains(e.target)) return
            if (popRef.current && popRef.current.contains(e.target)) return
            setOpen(false)
          }
          const onKey = (e) => {
            if (e.key === 'Escape') setOpen(false)
          }
          const onWinChange = () => updatePosition()
          document.addEventListener('mousedown', onDocClick)
          document.addEventListener('keydown', onKey)
          window.addEventListener('resize', onWinChange)
          window.addEventListener('scroll', onWinChange, true)
          return () => {
            document.removeEventListener('mousedown', onDocClick)
            document.removeEventListener('keydown', onKey)
            window.removeEventListener('resize', onWinChange)
            window.removeEventListener('scroll', onWinChange, true)
          }
        }, [open, updatePosition])

        const handleSelect = async (inst) => {
          setBusy('bind:' + inst.id)
          setErr('')
          try {
            if (sessionId) {
              const res = await ctx.connection.rpc.call('/ecom-browser', 'session.bind', {
                sessionId,
                instanceId: inst.id,
              })
              if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Bind failed')
              setSharedList(res.value.list)
            } else {
              const res = await ctx.connection.rpc.call('/ecom-browser', 'instances.setDefault', {
                instanceId: inst.id,
              })
              if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Update failed')
              setSharedList(res.value.list)
            }
            setOpen(false)
          } catch (error) {
            setErr(error instanceof Error ? error.message : String(error))
          } finally {
            setBusy('')
          }
        }

        const handleClaimFree = async () => {
          if (!sessionId) return
          setBusy('claim')
          setErr('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'session.claim', {
              sessionId,
              preferRunning: true,
            })
            if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Claim failed')
            setSharedList(res.value.list)
          } catch (error) {
            setErr(error instanceof Error ? error.message : String(error))
          } finally {
            setBusy('')
          }
        }

        const handleUnpin = async () => {
          if (!sessionId) return
          setBusy('unbind')
          setErr('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'session.unbind', { sessionId })
            if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Unpin failed')
            setSharedList(res.value.list)
          } catch (error) {
            setErr(error instanceof Error ? error.message : String(error))
          } finally {
            setBusy('')
          }
        }

        const handleLaunchRow = async (e, inst) => {
          e.stopPropagation()
          setBusy('launch:' + inst.id)
          setErr('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'instances.launch', {
              instanceId: inst.id,
            })
            if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Launch failed')
            setSharedList(res.value.list)
          } catch (error) {
            setErr(error instanceof Error ? error.message : String(error))
          } finally {
            setBusy('')
          }
        }

        const handleQuickCreate = async (e) => {
          e.preventDefault()
          setBusy('quick')
          setErr('')
          try {
            const createRes = await ctx.connection.rpc.call('/ecom-browser', 'instances.create', {
              name: quickName.trim(),
              mode: 'managed',
              launch: true,
              urls: ['https://accounts.google.com/', 'https://gemini.google.com/app'],
            })
            if (!createRes || !createRes.ok) {
              throw new Error((createRes && createRes.error && createRes.error.message) || 'Create failed')
            }
            const created = createRes.value.instance
            if (sessionId && created && created.id) {
              const bindRes = await ctx.connection.rpc.call('/ecom-browser', 'session.bind', {
                sessionId,
                instanceId: created.id,
              })
              if (bindRes && bindRes.ok && bindRes.value && bindRes.value.list) {
                setSharedList(bindRes.value.list)
              } else {
                setSharedList(createRes.value.list)
              }
            } else {
              setSharedList(createRes.value.list)
            }
            setQuickName('')
            setShowQuickCreate(false)
            setOpen(false)
          } catch (error) {
            setErr(error instanceof Error ? error.message : String(error))
          } finally {
            setBusy('')
          }
        }

        const popStyle = anchorRect
          ? {
              left: Math.max(12, Math.min(anchorRect.left, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 352)),
              bottom: Math.max(12, (typeof window !== 'undefined' ? window.innerHeight : 800) - anchorRect.top + 8),
            }
          : { left: 16, bottom: 80 }

        const shortLabel = (activeInst.name || 'Browser').replace(/\s+Browser$/i, '')

        return h(
          React.Fragment,
          null,
          h(
            'button',
            {
              ref: btnRef,
              type: 'button',
              className: 'ebr-picker-btn' + (explicitId ? ' ebr-picker-btn-pinned' : ''),
              title:
                (explicitId ? 'Pinned chat browser: ' : 'Default browser: ') +
                activeInst.name +
                ' (port ' +
                activeInst.port +
                ', MCP: ' +
                activeInst.mcpServerName +
                ')',
              onClick: () => {
                setOpen((v) => !v)
                setErr('')
              },
            },
            h(BrowserIcon, { size: 13 }),
            h('span', { className: 'ebr-dot', style: { background: dotBg(activeInst.running), width: 6, height: 6 } }),
            h('span', { className: 'ebr-picker-label' }, shortLabel + ' · ' + activeInst.port),
          ),
          open
            ? h(
                'div',
                { ref: popRef, className: 'ebr-popover', style: popStyle, role: 'dialog', 'aria-label': 'Chat Browser' },
                h(
                  'div',
                  { className: 'ebr-pop-head' },
                  h('span', { className: 'ebr-pop-title' }, 'Chat Browser'),
                  h(
                    'div',
                    { className: 'ebr-row', style: { gap: 5 } },
                    sessionId
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'ebr-btn ebr-btn-sm',
                            disabled: Boolean(busy),
                            onClick: handleClaimFree,
                          },
                          busy === 'claim' ? 'Picking...' : 'Auto-pick free',
                        )
                      : null,
                    explicitId
                      ? h(
                          'button',
                          {
                            type: 'button',
                            className: 'ebr-btn ebr-btn-sm',
                            disabled: Boolean(busy),
                            onClick: handleUnpin,
                          },
                          'Unpin',
                        )
                      : null,
                  ),
                ),
                err ? h('div', { className: 'ebr-banner ebr-banner-error', style: { margin: '6px 8px 0' } }, err) : null,
                h(
                  'div',
                  { className: 'ebr-pop-list' },
                  instances.map((inst) => {
                    const isActive = inst.id === activeInst.id
                    const otherCount = Math.max(
                      0,
                      (Array.isArray(inst.boundSessionIds) ? inst.boundSessionIds : []).filter((s) => s !== sessionId).length,
                    )
                    return h(
                      'div',
                      {
                        key: inst.id,
                        className: 'ebr-pop-item' + (isActive ? ' ebr-pop-item-active' : ''),
                        onClick: () => handleSelect(inst),
                        role: 'button',
                        tabIndex: 0,
                        onKeyDown: (e) => {
                          if (e.key === 'Enter' || e.key === ' ') handleSelect(inst)
                        },
                      },
                      h(
                        'div',
                        { className: 'ebr-pop-item-main' },
                        h(
                          'div',
                          { className: 'ebr-pop-item-name' },
                          h('span', { className: 'ebr-dot', style: { background: dotBg(inst.running) } }),
                          h('span', null, inst.name),
                          isActive
                            ? h('span', { className: 'ebr-pill', style: { padding: '1px 6px', fontSize: 10.5 } }, explicitId ? 'Pinned' : 'Active')
                            : null,
                          otherCount > 0
                            ? h('span', { className: 'ebr-pill', style: { padding: '1px 6px', fontSize: 10.5 } }, 'In use (' + otherCount + ')')
                            : null,
                        ),
                        h(
                          'span',
                          { className: 'ebr-pop-item-sub' },
                          'Port ' + inst.port + ' · ' + inst.mcpServerName,
                        ),
                      ),
                      !inst.running
                        ? h(
                            'button',
                            {
                              type: 'button',
                              className: 'ebr-btn ebr-btn-sm',
                              style: { padding: '3px 8px', fontSize: 11 },
                              disabled: Boolean(busy),
                              onClick: (e) => handleLaunchRow(e, inst),
                            },
                            busy === 'launch:' + inst.id ? '...' : 'Launch',
                          )
                        : null,
                    )
                  }),
                ),
                h(
                  'div',
                  { className: 'ebr-pop-foot' },
                  showQuickCreate
                    ? h(
                        'form',
                        { className: 'ebr-row', onSubmit: handleQuickCreate, style: { flexWrap: 'nowrap' } },
                        h('input', {
                          type: 'text',
                          className: 'ebr-input ebr-input-sm',
                          placeholder: 'New browser name...',
                          value: quickName,
                          onChange: (e) => setQuickName(e.target.value),
                          autoFocus: true,
                        }),
                        h(
                          'button',
                          {
                            type: 'submit',
                            className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                            disabled: Boolean(busy),
                          },
                          busy === 'quick' ? '...' : 'Create & Pin',
                        ),
                      )
                    : h(
                        'button',
                        {
                          type: 'button',
                          className: 'ebr-btn ebr-btn-sm',
                          style: { width: '100%' },
                          onClick: () => setShowQuickCreate(true),
                        },
                        '+ New Instance',
                      ),
                ),
              )
            : null,
        )
      }
    }

    const inject = ['slots', 'connection']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-browser: styles')
      } else {
        ensureStyles()
      }

      const BrowserSection = createBrowserSection(ctx)
      const BrowserSessionPicker = createBrowserSessionPicker(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 36,
                label: () => 'Browsers',
              },
              BrowserSection,
            ),
          ),
        'ecom-browser: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              BrowserIcon,
            ),
          ),
        'ecom-browser: settings icon',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('conversation.input.left', () =>
            ctx.slots.register(
              {
                name: 'conversation.input.left',
                id: PICKER_ID,
                inject: (sessionId) => ({ sessionId }),
              },
              BrowserSessionPicker,
            ),
          ),
        'ecom-browser: composer picker',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
