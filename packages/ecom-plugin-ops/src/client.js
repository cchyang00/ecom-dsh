window.__ModuleLoader__.load({
  id: 'ecom-dsh-ops',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const STYLE_ID = 'ecom-dsh-ops-styles'
    const PANEL_ROUTINES = 'ecom-routines'
    const PANEL_SAFETY = 'ecom-safety'
    const PANEL_ONBOARDING = 'ecom-onboarding'

    const CSS = `
      .eo-pill-btn {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: calc(100% - 4px);
        margin: 0 2px 6px;
        padding: 6px 10px;
        border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        box-sizing: border-box;
        transition: border-color 0.14s ease, background 0.14s ease;
      }
      .eo-pill-btn:hover {
        border-color: rgba(77, 107, 254, 0.35);
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.03));
      }
      .eo-pill-left {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        overflow: hidden;
      }
      .eo-pill-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        flex-shrink: 0;
      }
      .eo-pill-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .eo-pill-chev {
        font-size: 10px;
        color: var(--dsw-alias-label-tertiary, #9ca3af);
        flex-shrink: 0;
      }
      .eo-page {
        height: 100%;
        overflow-y: auto;
        padding: 24px 28px 40px;
        box-sizing: border-box;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .eo-wrap {
        max-width: 920px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .eo-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .eo-title {
        margin: 0;
        font-size: 22px;
        font-weight: 700;
        letter-spacing: -0.02em;
      }
      .eo-sub {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .eo-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 15px 17px;
        border-radius: 15px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
      }
      .eo-card-white {
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .eo-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .eo-btns {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .eo-btn {
        padding: 7px 13px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
      }
      .eo-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .eo-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .eo-btn-primary {
        background: var(--dsw-alias-brand-primary, #4d6bfe);
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        color: #ffffff;
      }
      .eo-btn-primary:hover:not(:disabled) {
        opacity: 0.92;
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .eo-btn-danger {
        color: #dc2626;
        border-color: rgba(220,38,38,0.28);
      }
      .eo-btn-sm {
        padding: 5px 10px;
        font-size: 12px;
      }
      .eo-tabs {
        display: flex;
        gap: 6px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        padding-bottom: 2px;
      }
      .eo-tab {
        padding: 8px 14px;
        border: none;
        border-bottom: 2px solid transparent;
        background: transparent;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        color: var(--dsw-alias-label-secondary, #6b7280);
        cursor: pointer;
      }
      .eo-tab-active {
        color: var(--dsw-alias-brand-primary, #4d6bfe);
        border-bottom-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .eo-input, .eo-select, .eo-textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 11px;
        border-radius: 10px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.16));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13px;
        font-family: inherit;
      }
      .eo-grid-2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
      }
      .eo-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .eo-label {
        font-size: 11.5px;
        font-weight: 650;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .eo-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 650;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .eo-badge-on {
        color: #059669;
        border-color: rgba(16,185,129,0.3);
        background: rgba(16,185,129,0.08);
      }
      .eo-badge-warn {
        color: #b45309;
        border-color: rgba(217,119,6,0.32);
        background: rgba(217,119,6,0.08);
      }
      .eo-badge-red {
        color: #dc2626;
        border-color: rgba(220,38,38,0.32);
        background: rgba(220,38,38,0.08);
      }
      .eo-backdrop {
        position: fixed;
        inset: 0;
        z-index: 950;
        background: rgba(15, 23, 42, 0.42);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        box-sizing: border-box;
      }
      .eo-modal {
        width: 100%;
        max-width: 680px;
        max-height: 86vh;
        display: flex;
        flex-direction: column;
        border-radius: 18px;
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.12));
        box-shadow: 0 24px 60px rgba(0,0,0,0.22);
        overflow: hidden;
      }
      .eo-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 15px 20px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
      }
      .eo-modal-body {
        padding: 16px 20px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .eo-note {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
      }
      .eo-qr-box {
        display: inline-flex;
        padding: 10px;
        border-radius: 14px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        background: #ffffff;
      }
      .eo-step-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .eo-mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11.5px;
        word-break: break-all;
      }
      .eo-msg {
        padding: 8px 12px;
        border-radius: 10px;
        font-size: 12.5px;
        background: rgba(77, 107, 254, 0.08);
        color: var(--dsw-alias-label-primary, #111827);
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

    function publishPendingCount(count) {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        try {
          window.dispatchEvent(new CustomEvent('ecom-ops-pending', { detail: { count: Number(count) || 0 } }))
        } catch {
          // ignore
        }
      }
    }

    function StoreSwitcherModal({ ctx, ws, onClose, onRefresh, inline }) {
      const [tab, setTab] = React.useState('switch')
      const [storeName, setStoreName] = React.useState('')
      const [prodName, setProdName] = React.useState('')
      const [price, setPrice] = React.useState('')
      const [cogs, setCogs] = React.useState('')
      const [targetRoas, setTargetRoas] = React.useState('')
      const [targetCpa, setTargetCpa] = React.useState('')
      const [offer, setOffer] = React.useState('')
      const [ssotText, setSsotText] = React.useState('')
      const [msg, setMsg] = React.useState('')
      const [busy, setBusy] = React.useState(false)

      React.useEffect(() => {
        if (tab === 'ssot' && ws && ws.active) {
          ctx.connection.rpc.call('/ecom-ops', 'workspace.readSsot', {}).then((res) => {
            if (res && res.ok && res.value && res.value.ok) {
              setSsotText(res.value.ssotContent || '')
            }
          })
        }
      }, [tab, ws])

      const pickProduct = async (store, product) => {
        setBusy(true)
        setMsg('')
        try {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'workspace.switch', { store, product })
          if (res && res.ok) {
            await onRefresh()
            onClose()
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not switch product.')
          }
        } finally {
          setBusy(false)
        }
      }

      const createNew = async () => {
        if (!storeName.trim() || !prodName.trim()) {
          setMsg('Enter both a store name and a product name.')
          return
        }
        setBusy(true)
        setMsg('')
        try {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'workspace.create', {
            store: storeName,
            product: prodName,
            price,
            cogs,
            targetRoas,
            targetCpa,
            offer,
            setActive: true,
          })
          if (res && res.ok) {
            await onRefresh()
            setMsg('Created ' + res.value.store + '/' + res.value.product + ' and set active.')
            setTab('switch')
            setStoreName('')
            setProdName('')
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not create workspace.')
          }
        } finally {
          setBusy(false)
        }
      }

      const saveSsot = async () => {
        setBusy(true)
        setMsg('')
        try {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'workspace.updateSsot', {
            ssotContent: ssotText,
          })
          if (res && res.ok) {
            setMsg('Saved SSOT.md. All bots will use these updated numbers immediately.')
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not save SSOT.')
          }
        } finally {
          setBusy(false)
        }
      }

      const stores = (ws && ws.stores) || []
      const active = ws && ws.active

      const modalCard = h(
        'div',
        { className: 'eo-modal', style: inline ? { maxWidth: '100%', maxHeight: 'none', boxShadow: 'none' } : undefined },
        h(
          'div',
          { className: 'eo-modal-head' },
          h(
            'div',
            null,
            h('strong', { style: { fontSize: 16 } }, 'Store & Product Workspace'),
            h('div', { className: 'eo-note' }, 'Switch once so every bot shares the same SSOT.md and creative folders.'),
          ),
          inline ? null : h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: onClose }, 'Close'),
        ),
          h(
            'div',
            { className: 'eo-modal-body' },
            h(
              'div',
              { className: 'eo-tabs' },
              h('button', { type: 'button', className: 'eo-tab' + (tab === 'switch' ? ' eo-tab-active' : ''), onClick: () => setTab('switch') }, 'Switch Product'),
              h('button', { type: 'button', className: 'eo-tab' + (tab === 'new' ? ' eo-tab-active' : ''), onClick: () => setTab('new') }, '+ New Store / Product'),
              active ? h('button', { type: 'button', className: 'eo-tab' + (tab === 'ssot' ? ' eo-tab-active' : ''), onClick: () => setTab('ssot') }, 'Edit SSOT.md') : null,
            ),
            msg ? h('div', { className: 'eo-msg' }, msg) : null,
            tab === 'switch'
              ? stores.length === 0
                ? h(
                    'div',
                    { className: 'eo-card' },
                    h('p', { className: 'eo-note' }, 'No stores or products yet. Create your first product workspace so bots know your pricing, margins, and creative folders.'),
                    h('button', { type: 'button', className: 'eo-btn eo-btn-primary', onClick: () => setTab('new') }, 'Create First Product'),
                  )
                : stores.map((st) =>
                    h(
                      'div',
                      { key: st.slug, className: 'eo-card' },
                      h('strong', { style: { fontSize: 13.5 } }, st.slug),
                      st.products.map((p) => {
                        const isAct = active && active.store === st.slug && active.product === p.slug
                        return h(
                          'div',
                          { key: p.slug, className: 'eo-row' },
                          h(
                            'div',
                            null,
                            h('div', { style: { fontWeight: 600, fontSize: 13 } }, p.slug),
                            h(
                              'div',
                              { className: 'eo-note' },
                              'Drafts: ' + p.counts.drafts + ' | Ready: ' + p.counts.ready + ' | Launched: ' + p.counts.launched,
                            ),
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'eo-btn eo-btn-sm' + (isAct ? ' eo-btn-primary' : ''),
                              disabled: busy,
                              onClick: () => pickProduct(st.slug, p.slug),
                            },
                            isAct ? 'Active' : 'Use',
                          ),
                        )
                      }),
                    ),
                  )
              : null,
            tab === 'new'
              ? h(
                  'div',
                  { className: 'eo-grid-2' },
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Store Name'), h('input', { className: 'eo-input', placeholder: 'e.g. glow-co', value: storeName, onChange: (e) => setStoreName(e.target.value) })),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Product Name'), h('input', { className: 'eo-input', placeholder: 'e.g. mini-lamp', value: prodName, onChange: (e) => setProdName(e.target.value) })),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Retail Price'), h('input', { className: 'eo-input', placeholder: '$49.99', value: price, onChange: (e) => setPrice(e.target.value) })),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Landed Cost (COGS)'), h('input', { className: 'eo-input', placeholder: '$12.50', value: cogs, onChange: (e) => setCogs(e.target.value) })),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Target CPA'), h('input', { className: 'eo-input', placeholder: '$18', value: targetCpa, onChange: (e) => setTargetCpa(e.target.value) })),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Target ROAS'), h('input', { className: 'eo-input', placeholder: '2.5x', value: targetRoas, onChange: (e) => setTargetRoas(e.target.value) })),
                  h('div', { className: 'eo-field', style: { gridColumn: '1 / -1' } }, h('label', { className: 'eo-label' }, 'Core Offer'), h('input', { className: 'eo-input', placeholder: 'e.g. Single unit $49.99 + free shipping', value: offer, onChange: (e) => setOffer(e.target.value) })),
                  h('div', { style: { gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' } }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary', disabled: busy, onClick: createNew }, busy ? 'Creating...' : 'Create & Set Active')),
                )
              : null,
            tab === 'ssot'
              ? h(
                  'div',
                  { className: 'eo-field' },
                  h('label', { className: 'eo-label' }, (active ? active.store + '/' + active.product + ' - ' : '') + 'SSOT.md'),
                  h('textarea', { className: 'eo-textarea eo-mono', rows: 12, value: ssotText, onChange: (e) => setSsotText(e.target.value) }),
                  h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 8 } }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary', disabled: busy, onClick: saveSsot }, busy ? 'Saving...' : 'Save SSOT.md')),
                )
              : null,
        ),
      )

      if (inline) return modalCard
      return h(
        'div',
        { className: 'eo-backdrop', onClick: (e) => { if (e.target === e.currentTarget) onClose() } },
        modalCard,
      )
    }

    function createSidebarStorePill(ctx) {
      return function SidebarStorePill({ wide }) {
        const [ws, setWs] = React.useState(null)
        const [open, setOpen] = React.useState(false)

        const refresh = React.useCallback(async () => {
          try {
            const [wsRes, apRes] = await Promise.all([
              ctx.connection.rpc.call('/ecom-ops', 'workspace.list', {}),
              ctx.connection.rpc.call('/ecom-ops', 'approvals.status', {}).catch(() => null),
            ])
            if (wsRes && wsRes.ok) setWs(wsRes.value)
            if (apRes && apRes.ok && apRes.value) publishPendingCount(apRes.value.pendingCount || 0)
          } catch {
            // ignore
          }
        }, [])

        React.useEffect(() => {
          void refresh()
          const id = setInterval(refresh, 15000)
          return () => clearInterval(id)
        }, [refresh])

        if (!wide) return null
        const active = ws && ws.active
        const label = active ? active.store + ' / ' + active.product : 'Pick Store / Product'

        return h(
          React.Fragment,
          null,
          h(
            'button',
            {
              type: 'button',
              className: 'eo-pill-btn',
              title: 'Switch active store/product and edit SSOT.md',
              onClick: () => setOpen(true),
            },
            h(
              'span',
              { className: 'eo-pill-left' },
              h('span', { className: 'eo-pill-dot', style: { background: active ? '#10b981' : '#9ca3af' } }),
              h('span', { className: 'eo-pill-text' }, label),
            ),
            h('span', { className: 'eo-pill-chev' }, '▾'),
          ),
          open
            ? h(StoreSwitcherModal, { ctx, ws, onClose: () => setOpen(false), onRefresh: refresh })
            : null,
        )
      }
    }

    function createRoutinesPage(ctx) {
      return function RoutinesPage() {
        const [routines, setRoutines] = React.useState([])
        const [msg, setMsg] = React.useState('')
        const [showForm, setShowForm] = React.useState(false)
        const [name, setName] = React.useState('')
        const [botId, setBotId] = React.useState('research-scout')
        const [scheduleType, setScheduleType] = React.useState('daily')
        const [time, setTime] = React.useState('08:30')
        const [channel, setChannel] = React.useState('in_app')
        const [webhookUrl, setWebhookUrl] = React.useState('')
        const [prompt, setPrompt] = React.useState('')

        const load = React.useCallback(async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'routines.list', {})
          if (res && res.ok && Array.isArray(res.value.routines)) {
            setRoutines(res.value.routines)
          }
        }, [])

        React.useEffect(() => {
          void load()
        }, [load])

        React.useEffect(() => {
          if (!routines.some((r) => r.lastStatus === 'running')) return undefined
          const t = setInterval(() => {
            void load()
          }, 4000)
          return () => clearInterval(t)
        }, [routines, load])

        const toggle = async (r) => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'routines.toggle', { id: r.id, enabled: !r.enabled })
          if (res && res.ok) {
            setMsg('Turned "' + r.name + '" ' + (!r.enabled ? 'ON.' : 'OFF.'))
            await load()
          }
        }

        const runNow = async (r) => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'routines.runNow', { id: r.id })
          if (res && res.ok) {
            setMsg(res.value.routine.lastSummary || 'Triggered ' + r.name)
            await load()
          }
        }

        const saveNew = async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'routines.save', {
            name,
            botId,
            scheduleType,
            time,
            channel,
            webhookUrl,
            prompt,
            enabled: true,
          })
          if (res && res.ok) {
            setMsg('Saved routine "' + res.value.routine.name + '".')
            setShowForm(false)
            setName('')
            setPrompt('')
            setWebhookUrl('')
            await load()
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not save routine.')
          }
        }

        return h(
          'div',
          { className: 'eo-page' },
          h(
            'div',
            { className: 'eo-wrap' },
            h(
              'div',
              { className: 'eo-head' },
              h('div', null, h('h1', { className: 'eo-title' }, 'Routines'), h('p', { className: 'eo-sub' }, 'Scheduled bot check-ins that run automatically and alert you on Slack, Discord, Telegram, email, or webhook.')),
              h('div', { className: 'eo-btns' }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary', onClick: () => setShowForm(!showForm) }, showForm ? 'Cancel' : '+ New Routine')),
            ),
            msg ? h('div', { className: 'eo-msg' }, msg) : null,
            showForm
              ? h(
                  'div',
                  { className: 'eo-card' },
                  h(
                    'div',
                    { className: 'eo-grid-2' },
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Routine Name'), h('input', { className: 'eo-input', placeholder: 'e.g. Noon Ad Check', value: name, onChange: (e) => setName(e.target.value) })),
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Bot ID'), h('input', { className: 'eo-input', value: botId, onChange: (e) => setBotId(e.target.value) })),
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Frequency'), h('select', { className: 'eo-select', value: scheduleType, onChange: (e) => setScheduleType(e.target.value) }, h('option', { value: 'daily' }, 'Daily'), h('option', { value: 'weekly' }, 'Weekly (Mon)'))),
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Time (24h)'), h('input', { className: 'eo-input', value: time, onChange: (e) => setTime(e.target.value) })),
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Alert Channel'), h('select', { className: 'eo-select', value: channel, onChange: (e) => setChannel(e.target.value) }, h('option', { value: 'in_app' }, 'In-App'), h('option', { value: 'webhook' }, 'Webhook (Slack / Discord / n8n)'), h('option', { value: 'telegram' }, 'Telegram (Composio)'), h('option', { value: 'slack' }, 'Slack (Composio)'), h('option', { value: 'email' }, 'Email (Composio)'))),
                    h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Webhook URL (optional)'), h('input', { className: 'eo-input', placeholder: 'https://...', value: webhookUrl, onChange: (e) => setWebhookUrl(e.target.value) })),
                  ),
                  h('div', { className: 'eo-field' }, h('label', { className: 'eo-label' }, 'Instructions'), h('textarea', { className: 'eo-textarea', rows: 3, placeholder: 'What should the bot check and summarize?', value: prompt, onChange: (e) => setPrompt(e.target.value) })),
                  h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary', onClick: saveNew }, 'Save Routine')),
                )
              : null,
            routines.map((r) =>
              h(
                'div',
                { key: r.id, className: 'eo-card eo-card-white' },
                h(
                  'div',
                  { className: 'eo-row' },
                  h(
                    'div',
                    null,
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('strong', { style: { fontSize: 15 } }, r.name), h('span', { className: 'eo-badge' + (r.enabled ? ' eo-badge-on' : '') }, r.enabled ? 'ON' : 'OFF'), r.lastStatus === 'running' ? h('span', { className: 'eo-badge eo-badge-warn' }, 'Running...') : null),
                    h('div', { className: 'eo-note', style: { marginTop: 3 } }, 'Bot: ' + r.botId + ' | ' + r.scheduleType + ' at ' + r.time + ' | Alert: ' + r.channel),
                  ),
                  h(
                    'div',
                    { className: 'eo-btns' },
                    h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: () => runNow(r) }, 'Run Now'),
                    h('button', { type: 'button', className: 'eo-btn eo-btn-sm' + (r.enabled ? '' : ' eo-btn-primary'), onClick: () => toggle(r) }, r.enabled ? 'Disable' : 'Enable'),
                  ),
                ),
                h('p', { className: 'eo-note' }, r.prompt),
                r.lastSummary ? h('div', { className: 'eo-msg' }, 'Last run: ' + r.lastSummary) : null,
              ),
            ),
          ),
        )
      }
    }

    function createSafetyContent(ctx) {
      return function SafetyContent() {
        const [tab, setTab] = React.useState('approvals')
        const [status, setStatus] = React.useState(null)
        const [checkpoints, setCheckpoints] = React.useState([])
        const [capInput, setCapInput] = React.useState('100')
        const [msg, setMsg] = React.useState('')

        const load = React.useCallback(async () => {
          const [apRes, cpRes] = await Promise.all([
            ctx.connection.rpc.call('/ecom-ops', 'approvals.status', {}),
            ctx.connection.rpc.call('/ecom-ops', 'checkpoints.list', { limit: 30 }),
          ])
          if (apRes && apRes.ok && apRes.value) {
            setStatus(apRes.value)
            setCapInput(String(apRes.value.maxDailySpendChangeUsd ?? 100))
            publishPendingCount(apRes.value.pendingCount || 0)
          }
          if (cpRes && cpRes.ok && Array.isArray(cpRes.value.checkpoints)) {
            setCheckpoints(cpRes.value.checkpoints)
          }
        }, [])

        React.useEffect(() => {
          void load()
        }, [load])

        const decide = async (approvalId, decision) => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'approvals.decide', { approvalId, decision })
          if (res && res.ok) {
            setMsg('Decision saved: ' + decision + '.')
            await load()
          }
        }

        const saveCap = async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'approvals.updateSettings', {
            maxDailySpendChangeUsd: Number(capInput),
          })
          if (res && res.ok) {
            setMsg('Updated daily spend cap to $' + Number(capInput).toFixed(2) + '.')
            await load()
          }
        }

        const removeRule = async (removeRuleId) => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'approvals.updateSettings', { removeRuleId })
          if (res && res.ok) await load()
        }

        const undo = async (checkpointId) => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'checkpoints.undo', { checkpointId })
          if (res && res.ok) {
            setMsg('Rewound ' + res.value.restored.length + ' file(s) and removed ' + res.value.deleted.length + ' new file(s).')
            await load()
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not undo checkpoint.')
          }
        }

        const pending = (status && status.pending) || []
        const rules = (status && status.alwaysAllowRules) || []

        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
          msg ? h('div', { className: 'eo-msg' }, msg) : null,
          h(
            'div',
            { className: 'eo-tabs' },
            h('button', { type: 'button', className: 'eo-tab' + (tab === 'approvals' ? ' eo-tab-active' : ''), onClick: () => setTab('approvals') }, 'Approval Queue (' + pending.length + ')'),
            h('button', { type: 'button', className: 'eo-tab' + (tab === 'undo' ? ' eo-tab-active' : ''), onClick: () => setTab('undo') }, 'Checkpoints & Undo (' + checkpoints.length + ')'),
          ),
          tab === 'approvals'
            ? h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'eo-card eo-card-white' },
                  h(
                    'div',
                    { className: 'eo-row' },
                    h(
                      'div',
                      null,
                      h('strong', { style: { fontSize: 14 } }, 'Daily Spend Change Guard'),
                      h('div', { className: 'eo-note' }, 'Used today: $' + ((status && status.dailySpendChangedUsd) || 0).toFixed(2) + ' / $' + ((status && status.maxDailySpendChangeUsd) || 100).toFixed(2)),
                    ),
                    h(
                      'div',
                      { className: 'eo-btns' },
                      h('input', { type: 'number', min: 0, className: 'eo-input', style: { width: 110 }, value: capInput, onChange: (e) => setCapInput(e.target.value) }),
                      h('button', { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', onClick: saveCap }, 'Save Cap ($)'),
                    ),
                  ),
                ),
                pending.length === 0
                  ? h('div', { className: 'eo-card' }, h('p', { className: 'eo-note' }, 'Nothing waiting for approval right now. High-risk actions (ad spend, live publishes, refunds, external messages, deletes) will pause here automatically.'))
                  : pending.map((ap) =>
                      h(
                        'div',
                        { key: ap.id, className: 'eo-card eo-card-white' },
                        h(
                          'div',
                          { className: 'eo-row' },
                          h(
                            'div',
                            null,
                            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('strong', { style: { fontSize: 14 } }, ap.summary), ap.overCap ? h('span', { className: 'eo-badge eo-badge-red' }, 'Over Daily Cap') : h('span', { className: 'eo-badge eo-badge-warn' }, ap.category)),
                            h('div', { className: 'eo-note eo-mono', style: { marginTop: 4 } }, ap.toolName + ' ' + ap.argsPreview),
                          ),
                          h(
                            'div',
                            { className: 'eo-btns' },
                            h('button', { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', onClick: () => decide(ap.id, 'allow-once') }, 'Allow Once'),
                            !ap.overCap ? h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: () => decide(ap.id, 'always-allow') }, 'Always Allow') : null,
                            h('button', { type: 'button', className: 'eo-btn eo-btn-danger eo-btn-sm', onClick: () => decide(ap.id, 'deny') }, 'Deny'),
                          ),
                        ),
                      ),
                    ),
                rules.length > 0
                  ? h(
                      'div',
                      { className: 'eo-card' },
                      h('strong', { style: { fontSize: 13 } }, 'Always-Allow Rules'),
                      rules.map((rl) =>
                        h(
                          'div',
                          { key: rl.id, className: 'eo-row' },
                          h('span', { className: 'eo-note' }, rl.category + ' on ' + rl.toolName),
                          h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: () => removeRule(rl.id) }, 'Remove'),
                        ),
                      ),
                    )
                  : null,
              )
            : checkpoints.length === 0
              ? h('div', { className: 'eo-card' }, h('p', { className: 'eo-note' }, 'Automatic checkpoints appear here before bots edit workspace files. Click Undo on any item to rewind safely.'))
              : checkpoints.map((cp) =>
                  h(
                    'div',
                    { key: cp.id, className: 'eo-card eo-card-white' },
                    h(
                      'div',
                      { className: 'eo-row' },
                      h(
                        'div',
                        null,
                        h('strong', { style: { fontSize: 13.5 } }, cp.label),
                        h('div', { className: 'eo-note' }, cp.files.length + ' file(s) | ' + new Date(cp.createdAt).toLocaleString() + (cp.undoneAt ? ' | Undone' : '')),
                      ),
                      h(
                        'button',
                        { type: 'button', className: 'eo-btn eo-btn-sm' + (cp.undoneAt ? '' : ' eo-btn-primary'), onClick: () => undo(cp.id) },
                        cp.undoneAt ? 'Undo Again' : 'Undo Change',
                      ),
                    ),
                  ),
                ),
        )
      }
    }

    function createSafetyPage(ctx) {
      const Content = createSafetyContent(ctx)
      return function SafetyPage() {
        return h(
          'div',
          { className: 'eo-page' },
          h(
            'div',
            { className: 'eo-wrap' },
            h('div', { className: 'eo-head' }, h('div', null, h('h1', { className: 'eo-title' }, 'Approvals & Undo'), h('p', { className: 'eo-sub' }, 'Approve sensitive actions, cap daily ad spend changes, and rewind file edits in one click.'))),
            h(Content),
          ),
        )
      }
    }

    function createOnboardingContent(ctx) {
      return function OnboardingContent() {
        const [status, setStatus] = React.useState(null)
        const [remote, setRemote] = React.useState(null)
        const [updateInfo, setUpdateInfo] = React.useState(null)
        const [updating, setUpdating] = React.useState(false)
        const [installInfo, setInstallInfo] = React.useState({
          repoUrl: 'https://github.com/cchyang00/ecom-dsh',
          branch: 'main',
          windowsCommand: 'irm https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/scripts/quick-install.ps1 | iex',
          macCommand: 'curl -fsSL https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/scripts/quick-install.sh | bash',
        })
        const [copiedKey, setCopiedKey] = React.useState('')
        const [provider, setProvider] = React.useState('openrouter')
        const [apiKey, setApiKey] = React.useState('')
        const [storeName, setStoreName] = React.useState('')
        const [prodName, setProdName] = React.useState('')
        const [msg, setMsg] = React.useState('')

        const copyText = async (key, text) => {
          let copied = false
          try {
            if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              await navigator.clipboard.writeText(text)
              copied = true
            }
          } catch {
            copied = false
          }
          if (!copied && typeof document !== 'undefined') {
            try {
              const ta = document.createElement('textarea')
              ta.value = text
              ta.style.position = 'fixed'
              ta.style.opacity = '0'
              document.body.appendChild(ta)
              ta.select()
              copied = document.execCommand('copy')
              document.body.removeChild(ta)
            } catch {
              copied = false
            }
          }
          if (copied) {
            setCopiedKey(key)
            setMsg('Copied to clipboard!')
            setTimeout(() => setCopiedKey((cur) => (cur === key ? '' : cur)), 2000)
          } else {
            setMsg('Could not copy automatically. Select and copy the command manually.')
          }
        }

        const load = React.useCallback(async () => {
          const [obRes, rmRes, upRes, inRes] = await Promise.all([
            ctx.connection.rpc.call('/ecom-ops', 'onboarding.status', {}),
            ctx.connection.rpc.call('/ecom-ops', 'remote.info', { port: 3080 }),
            ctx.connection.rpc.call('/ecom-ops', 'updater.check', { fetchRemote: false }).catch(() => null),
            ctx.connection.rpc.call('/ecom-ops', 'updater.installInfo', {}).catch(() => null),
          ])
          if (obRes && obRes.ok) setStatus(obRes.value)
          if (rmRes && rmRes.ok) setRemote(rmRes.value)
          if (upRes && upRes.ok) setUpdateInfo(upRes.value)
          if (inRes && inRes.ok && inRes.value && inRes.value.windowsCommand) {
            setInstallInfo(inRes.value)
          }
        }, [])

        const checkUpdatesNow = async () => {
          setUpdating(true)
          setMsg('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-ops', 'updater.check', { fetchRemote: true })
            if (res && res.ok && res.value) {
              setUpdateInfo(res.value)
              if (res.value.ok) {
                setMsg(
                  res.value.offline
                    ? 'Could not reach GitHub right now (offline). Showing local version.'
                    : res.value.upToDate
                      ? 'You are already up to date!'
                      : res.value.behindCount + ' new update(s) available on GitHub.',
                )
              } else {
                setMsg(res.value.error || 'Could not check updates.')
              }
            }
          } finally {
            setUpdating(false)
          }
        }

        const applyUpdatesNow = async () => {
          setUpdating(true)
          setMsg('Pulling latest updates from GitHub...')
          try {
            const res = await ctx.connection.rpc.call('/ecom-ops', 'updater.apply', {})
            if (res && res.ok && res.value) {
              setMsg(res.value.ok ? res.value.summary : res.value.error || 'Update paused.')
              await load()
            }
          } finally {
            setUpdating(false)
          }
        }

        React.useEffect(() => {
          void load()
        }, [load])

        const saveKey = async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'onboarding.saveKey', { provider, apiKey })
          if (res && res.ok) {
            setApiKey('')
            setMsg('Saved ' + res.value.envVar + ' locally in .env.')
            await load()
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not save key.')
          }
        }

        const createFirstStore = async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'workspace.create', {
            store: storeName,
            product: prodName,
            setActive: true,
          })
          if (res && res.ok) {
            setStoreName('')
            setProdName('')
            setMsg('Created ' + res.value.store + '/' + res.value.product + '.')
            await load()
          } else {
            setMsg((res && res.error && res.error.message) || 'Could not create store.')
          }
        }

        const openBrowser = async () => {
          const res = await ctx.connection.rpc.call('/ecom-creative', 'open', { surface: 'flow' }).catch(() => null)
          setMsg(res && res.ok ? 'Opened Google Flow in Persistent Browser. Sign in once.' : 'Open Settings -> Browser to launch Persistent Browser.')
        }

        const steps = (status && status.steps) || []

        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
          msg ? h('div', { className: 'eo-msg' }, msg) : null,
          h(
            'div',
            { className: 'eo-card eo-card-white' },
            h('strong', { style: { fontSize: 15 } }, 'Quick Setup Checklist (' + ((status && status.readyCount) || 0) + '/' + ((status && status.total) || 4) + ')'),
            steps.map((st, idx) =>
              h(
                'div',
                { key: st.id, className: 'eo-step-row' },
                h(
                  'div',
                  null,
                  h('div', { style: { fontWeight: 650, fontSize: 13.5 } }, (idx + 1) + '. ' + st.title),
                  h('div', { className: 'eo-note' }, st.desc),
                ),
                h('span', { className: 'eo-badge' + (st.ready ? ' eo-badge-on' : ' eo-badge-warn') }, st.ready ? 'Ready' : 'Pending'),
              ),
            ),
          ),
          h(
            'div',
            { className: 'eo-card eo-card-white' },
            h('strong', { style: { fontSize: 14 } }, 'Step 1: Model API Key (Saved Locally)'),
            h(
              'div',
              { className: 'eo-grid-2' },
              h(
                'select',
                { className: 'eo-select', value: provider, onChange: (e) => setProvider(e.target.value) },
                h('option', { value: 'openrouter' }, 'OpenRouter (All Models: DeepSeek, Kimi, Qwen, GLM, Claude, GPT, Gemini)'),
                h('option', { value: 'kimi-code' }, 'Kimi Code Plan (K3.2 Flash)'),
                h('option', { value: 'moonshot' }, 'Moonshot API'),
                h('option', { value: 'alibaba' }, 'Alibaba Coding (Qwen)'),
                h('option', { value: 'glm' }, 'GLM Coding Plan'),
                h('option', { value: 'deepseek' }, 'DeepSeek API'),
                h('option', { value: 'gemini' }, 'Google Gemini API'),
                h('option', { value: 'openai' }, 'OpenAI API'),
              ),
              h('input', { type: 'password', className: 'eo-input', placeholder: 'Paste API key...', value: apiKey, onChange: (e) => setApiKey(e.target.value) }),
            ),
            h('div', { className: 'eo-btns' }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', onClick: saveKey }, 'Save Key to .env'), h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: openBrowser }, 'Open Google Flow Sign-In')),
          ),
          h(
            'div',
            { className: 'eo-card eo-card-white' },
            h('strong', { style: { fontSize: 14 } }, 'Step 4: First Store & Product'),
            h(
              'div',
              { className: 'eo-grid-2' },
              h('input', { className: 'eo-input', placeholder: 'Store name (e.g. my-store)', value: storeName, onChange: (e) => setStoreName(e.target.value) }),
              h('input', { className: 'eo-input', placeholder: 'Product name (e.g. hero-product)', value: prodName, onChange: (e) => setProdName(e.target.value) }),
            ),
            h('div', { className: 'eo-btns' }, h('button', { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', onClick: createFirstStore }, 'Create Store & Product')),
          ),
          remote
            ? h(
                'div',
                { className: 'eo-card eo-card-white' },
                h(
                  'div',
                  { className: 'eo-row' },
                  h(
                    'div',
                    { style: { flex: 1, minWidth: 220 } },
                    h('strong', { style: { fontSize: 14.5 } }, 'Mobile Remote Access (QR Code)'),
                    h('p', { className: 'eo-note', style: { marginTop: 4 } }, remote.hint),
                    h('div', { className: 'eo-mono', style: { marginTop: 8 } }, 'Primary: ' + remote.primaryUrl),
                    h('div', { className: 'eo-mono', style: { marginTop: 3, color: '#6b7280' } }, 'LAN: ' + remote.lanUrl),
                    remote.tailscaleUrl ? h('div', { className: 'eo-mono', style: { marginTop: 3, color: '#6b7280' } }, 'Tailscale: ' + remote.tailscaleUrl) : null,
                    remote.publicUrl ? h('div', { className: 'eo-mono', style: { marginTop: 3, color: '#059669' } }, 'Public: ' + remote.publicUrl) : null,
                  ),
                  remote.qrSvg
                    ? h('div', { className: 'eo-qr-box', dangerouslySetInnerHTML: { __html: remote.qrSvg } })
                    : null,
                ),
              )
            : null,
          h(
            'div',
            { className: 'eo-card eo-card-white' },
            h('strong', { style: { fontSize: 14.5 } }, 'Install on Another Computer (1-Line Copy)'),
            h(
              'p',
              { className: 'eo-note', style: { marginTop: 0 } },
              'Share this with family or another computer. Paste one command to auto-install Git, Node, pnpm, and launch the desktop app.',
            ),
            h(
              'div',
              { className: 'eo-field' },
              h('label', { className: 'eo-label' }, 'Windows (PowerShell)'),
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h(
                  'div',
                  {
                    className: 'eo-input eo-mono',
                    style: { flex: 1, background: 'var(--dsw-alias-bg-layer-1, #f9fafb)', userSelect: 'all' },
                  },
                  installInfo.windowsCommand,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'eo-btn eo-btn-primary eo-btn-sm',
                    style: { flexShrink: 0 },
                    onClick: () => copyText('win', installInfo.windowsCommand),
                  },
                  copiedKey === 'win' ? 'Copied!' : 'Copy',
                ),
              ),
            ),
            h(
              'div',
              { className: 'eo-field' },
              h('label', { className: 'eo-label' }, 'macOS / Linux (Terminal)'),
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h(
                  'div',
                  {
                    className: 'eo-input eo-mono',
                    style: { flex: 1, background: 'var(--dsw-alias-bg-layer-1, #f9fafb)', userSelect: 'all' },
                  },
                  installInfo.macCommand,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'eo-btn eo-btn-sm',
                    style: { flexShrink: 0 },
                    onClick: () => copyText('mac', installInfo.macCommand),
                  },
                  copiedKey === 'mac' ? 'Copied!' : 'Copy',
                ),
              ),
            ),
            h(
              'div',
              { className: 'eo-field' },
              h('label', { className: 'eo-label' }, 'Public GitHub Repo'),
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                h(
                  'div',
                  {
                    className: 'eo-input eo-mono',
                    style: { flex: 1, background: 'var(--dsw-alias-bg-layer-1, #f9fafb)', userSelect: 'all' },
                  },
                  installInfo.repoUrl,
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'eo-btn eo-btn-sm',
                    style: { flexShrink: 0 },
                    onClick: () => copyText('repo', installInfo.repoUrl),
                  },
                  copiedKey === 'repo' ? 'Copied!' : 'Copy Link',
                ),
              ),
            ),
          ),
          h(
            'div',
            { className: 'eo-card eo-card-white' },
            h(
              'div',
              { className: 'eo-row' },
              h(
                'div',
                null,
                h('strong', { style: { fontSize: 14.5 } }, 'App Updates (GitHub)'),
                h(
                  'div',
                  { className: 'eo-note', style: { marginTop: 3 } },
                  updateInfo && updateInfo.ok
                    ? 'Branch: ' +
                        updateInfo.branch +
                        ' | Version: ' +
                        updateInfo.localCommit +
                        (updateInfo.behindCount > 0
                          ? ' | ' + updateInfo.behindCount + ' update(s) ready'
                          : ' | Up to date')
                    : 'Check GitHub for the latest harness updates in one click.',
                ),
              ),
              h(
                'div',
                { className: 'eo-btns' },
                h(
                  'button',
                  { type: 'button', className: 'eo-btn eo-btn-sm', disabled: updating, onClick: checkUpdatesNow },
                  updating ? 'Checking...' : 'Check for Updates',
                ),
                updateInfo && updateInfo.ok && updateInfo.behindCount > 0
                  ? h(
                      'button',
                      { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', disabled: updating, onClick: applyUpdatesNow },
                      'Update Now',
                    )
                  : null,
              ),
            ),
            updateInfo && Array.isArray(updateInfo.incomingCommits) && updateInfo.incomingCommits.length > 0
              ? h(
                  'div',
                  { className: 'eo-mono', style: { fontSize: 11.5, color: '#374151', marginTop: 4 } },
                  updateInfo.incomingCommits.map((line, i) => h('div', { key: i }, '- ' + line)),
                )
              : null,
          ),
        )
      }
    }

    function createOnboardingPage(ctx) {
      const Content = createOnboardingContent(ctx)
      return function OnboardingPage() {
        return h(
          'div',
          { className: 'eo-page' },
          h(
            'div',
            { className: 'eo-wrap' },
            h('div', { className: 'eo-head' }, h('div', null, h('h1', { className: 'eo-title' }, 'Setup, Install & Updates'), h('p', { className: 'eo-sub' }, 'Add your API key, install on another computer in one command, pair your phone, and pull GitHub updates.'))),
            h(Content),
          ),
        )
      }
    }

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-ops: styles')
      } else {
        ensureStyles()
      }

      const RoutinesPage = createRoutinesPage(ctx)
      const SafetyPage = createSafetyPage(ctx)
      const OnboardingPage = createOnboardingPage(ctx)
      const SafetySettings = createSafetyContent(ctx)
      const RemoteSettings = createOnboardingContent(ctx)

      function StoresPage() {
        const [ws, setWs] = React.useState(null)
        const refresh = React.useCallback(async () => {
          const res = await ctx.connection.rpc.call('/ecom-ops', 'workspace.list', {})
          if (res && res.ok) setWs(res.value)
        }, [])
        React.useEffect(() => {
          void refresh()
        }, [refresh])
        return h(
          'div',
          { className: 'eo-page' },
          h(
            'div',
            { className: 'eo-wrap' },
            h(
              'div',
              { className: 'eo-head' },
              h('div', null, h('h1', { className: 'eo-title' }, 'Store Workspaces & SSOT'), h('p', { className: 'eo-sub' }, 'Organize stores, products, SSOT.md ground truth, and creative folders in one place.')),
            ),
            h(StoreSwitcherModal, { ctx, ws, inline: true, onClose: () => {}, onRefresh: refresh }),
          ),
        )
      }

      // Periodically publish pending approval count so Manage badge stays accurate without cluttering sidebar.
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => {
          const poll = () => {
            ctx.connection.rpc
              .call('/ecom-ops', 'approvals.status', {})
              .then((res) => {
                if (res && res.ok && res.value) publishPendingCount(res.value.pendingCount || 0)
              })
              .catch(() => {})
          }
          poll()
          const id = setInterval(poll, 20000)
          return () => clearInterval(id)
        }, 'ecom-ops: approval badge poller')
      }

      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'ecom-stores' }, StoresPage)),
        'ecom-ops: stores page',
      )

      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ROUTINES }, RoutinesPage)),
        'ecom-ops: routines page',
      )
      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_SAFETY }, SafetyPage)),
        'ecom-ops: safety page',
      )
      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ONBOARDING }, OnboardingPage)),
        'ecom-ops: onboarding page',
      )

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('settings.section', () =>
              ctx.slots.register(
                { name: 'settings.section', id: 'ecom-safety-settings', label: 'Safety & Undo', order: 38 },
                SafetySettings,
              ),
            ),
          'ecom-ops: safety settings',
        )
        ctx.effect(
          () =>
            ctx.slots.inject('settings.section', () =>
              ctx.slots.register(
                { name: 'settings.section', id: 'ecom-remote-settings', label: 'Setup, Install & Updates', order: 40 },
                RemoteSettings,
              ),
            ),
          'ecom-ops: remote settings',
        )
      } catch {
        // non-fatal
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
