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

      /* Lean workspace-first sidebar: keep native New Session & Workspaces, hide noisy top nav. */
      [data-sidebar-scrollport] > nav {
        display: none !important;
      }
      [data-sidebar-scrollport] button[aria-label='Search sessions'],
      [data-sidebar-scrollport] button[aria-label='View options'],
      [data-sidebar-scrollport] button[aria-label='Add workspace'] {
        opacity: 0.55;
        transition: opacity 0.14s ease;
      }
      [data-sidebar-scrollport] button[aria-label='Search sessions']:hover,
      [data-sidebar-scrollport] button[aria-label='View options']:hover,
      [data-sidebar-scrollport] button[aria-label='Add workspace']:hover {
        opacity: 1;
      }
      /* Single-row bottom footer combining Manage and More cleanly side by side. */
      [class*='_footArea']:has([data-slot='sidebar.footer.action']) {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
        padding: 6px 8px 8px !important;
      }
      [class*='_footArea']:has([data-slot='sidebar.footer.action']) > [class*='_footerActions'],
      [class*='_footArea']:has([data-slot='sidebar.footer.action']) > [class*='_settingsArea'] {
        flex: 0 0 auto !important;
        width: auto !important;
        min-width: 0 !important;
      }
      [class*='_collapsed'] [class*='_footArea']:has([data-slot='sidebar.footer.action']) {
        flex-direction: column !important;
        justify-content: center !important;
        padding: 6px 4px 8px !important;
      }
      /* Clean chat UI: hide developer chrome and elevate the composer bar. */
      [class*='wSkVaW_tabs'],
      [class*='_viewTabs'],
      [class*='_viewsMoreAnchor'],
      [class*='_viewsMore'],
      [data-slot='conversation.composer.dock'],
      button[aria-label*='context used'],
      [class*='Q51KRG_root'],
      button[aria-label^='Usage '],
      button[aria-label^='Context injection'] {
        display: none !important;
      }
      [data-slot='conversation.composer.bar'] {
        border-radius: 22px !important;
        border: 1px solid rgba(17, 24, 39, 0.09) !important;
        background: var(--dsw-alias-bg-base, #ffffff) !important;
        box-shadow: 0 8px 28px rgba(17, 24, 39, 0.06), 0 1px 3px rgba(17, 24, 39, 0.04) !important;
        transition: box-shadow 0.18s ease, border-color 0.18s ease !important;
      }
      .eo-more-wrap {
        position: relative;
        width: auto;
      }
      .eo-more-btn {
        width: auto;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 9px;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: var(--dsw-alias-label-secondary, #6b7280);
        font-size: 12.5px;
        font-weight: 550;
        font-family: inherit;
        cursor: pointer;
        box-sizing: border-box;
        white-space: nowrap;
      }
      .eo-more-btn:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
        color: var(--dsw-alias-label-primary, #111827);
      }
      .eo-more-btn-rail {
        width: 34px;
        height: 34px;
        justify-content: center;
        padding: 0;
      }
      .eo-more-menu {
        position: fixed;
        z-index: 12000;
        min-width: 220px;
        padding: 6px;
        border-radius: 14px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
        background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #ffffff));
        box-shadow: 0 18px 44px rgba(0, 0, 0, 0.2);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .eo-more-item {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 1px;
        padding: 8px 10px;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: var(--dsw-alias-label-primary, #111827);
        text-align: left;
        font-family: inherit;
        cursor: pointer;
      }
      .eo-more-item:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.09));
      }
      .eo-more-item-title {
        font-size: 13px;
        font-weight: 600;
      }
      .eo-more-item-desc {
        font-size: 11px;
        color: var(--dsw-alias-label-tertiary, #9ca3af);
      }
      .eo-tool-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 11px;
        border-radius: 12px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        font-size: 12.5px;
        color: var(--dsw-alias-label-primary, #111827);
      }
      .eo-tool-card-err {
        border-color: rgba(220, 38, 38, 0.3);
        background: rgba(220, 38, 38, 0.05);
      }
      .eo-tool-head {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .eo-tool-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        flex-shrink: 0;
      }
      .eo-tool-dot-running { background: #4d6bfe; }
      .eo-tool-dot-ok { background: #10b981; }
      .eo-tool-dot-error { background: #dc2626; }
      .eo-tool-dot-stopped { background: #9ca3af; }
      .eo-tool-title {
        font-weight: 600;
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .eo-tool-badge {
        font-size: 11px;
        font-weight: 600;
        color: var(--dsw-alias-label-secondary, #6b7280);
        flex-shrink: 0;
      }
      .eo-tool-toggle {
        border: none;
        background: transparent;
        color: var(--dsw-alias-brand-primary, #4d6bfe);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        padding: 2px 4px;
      }
      .eo-tool-body {
        margin: 0;
        padding: 8px 10px;
        border-radius: 8px;
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        white-space: pre-wrap;
        word-break: break-word;
        max-height: 220px;
        overflow-y: auto;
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

        const testBrowser = async () => {
          setMsg('Testing Persistent Browser on port 9355...')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'test', { ensure: true, runCli: true })
            if (res && res.ok && res.value) {
              setMsg(res.value.summary || (res.value.ok ? 'Persistent Browser passed.' : 'Persistent Browser needs attention.'))
            } else {
              setMsg((res && res.error && res.error.message) || 'Open ... More -> Settings -> Browser to test Persistent Browser.')
            }
          } catch {
            setMsg('Open ... More -> Settings -> Browser to test Persistent Browser.')
          }
        }

        const openBrowser = async () => {
          const res = await ctx.connection.rpc.call('/ecom-browser', 'openSetup', {}).catch(() => null)
          setMsg(res && res.ok ? 'Opened Persistent Browser sign-in window (port 9355). Log in once.' : 'Open ... More -> Settings -> Browser to launch Persistent Browser.')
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
            h(
              'div',
              { className: 'eo-btns' },
              h('button', { type: 'button', className: 'eo-btn eo-btn-primary eo-btn-sm', onClick: saveKey }, 'Save Key to .env'),
              h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: testBrowser }, 'Start / Test Browser'),
              h('button', { type: 'button', className: 'eo-btn eo-btn-sm', onClick: openBrowser }, 'Open Browser Sign-In'),
            ),
            h('p', { className: 'eo-note' }, 'For Meta Ads and Shopify accounts, open ... More -> Settings -> Composio and sign in with 1-click OAuth.'),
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

    const WORKER_TOOL_NAMES = [
      'read', 'read_file', 'write', 'write_file', 'edit', 'edit_file', 'apply_patch',
      'bash', 'pwsh', 'grep', 'glob', 'find', 'ls', 'list_dir',
      'web_search', 'web_fetch', 'skill', 'todo_write',
      'subagent', 'subagent_fork', 'subagent_control', 'run_code',
      'memory_read', 'memory_write', 'memory_search',
      'composio_status', 'composio_reconnect',
      'mcp__composio__load_tools', 'mcp__composio__COMPOSIO_SEARCH_TOOLS',
      'mcp__composio__COMPOSIO_MULTI_EXECUTE_TOOL', 'mcp__composio__COMPOSIO_MANAGE_CONNECTIONS',
      'mcp__composio__COMPOSIO_SEARCH_SKILLS', 'mcp__composio__COMPOSIO_USE_SKILL',
      'mcp__composio__COMPOSIO_GET_TOOL_SCHEMAS', 'mcp__composio__COMPOSIO_WAIT_FOR_CONNECTIONS',
      'browser_ensure', 'browser_status', 'browser_open_setup',
      'creative_flow_status', 'creative_flow_open', 'creative_stage_upload',
      'creative_cleanup_temp', 'creative_ingest_downloads', 'creative_flow_cooldown',
      'creative_gallery_list', 'creative_review_decision', 'creative_finish_video',
      'creative_generate_api', 'creative_tts',
      'ecom_workspace_list', 'ecom_workspace_create', 'ecom_workspace_switch',
      'ecom_ssot_read', 'ecom_ssot_update',
      'checkpoint_list', 'checkpoint_create', 'checkpoint_undo', 'safety_guard_status',
      'cua_run_code', 'computer_use_status',
    ]

    function GridIcon(props) {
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
        h('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }),
      )
    }

    function friendlyBaseName(p) {
      const raw = String(p || '').replace(/\\/g, '/').trim()
      if (!raw) return 'file'
      const parts = raw.split('/').filter(Boolean)
      return parts[parts.length - 1] || raw
    }

    function safeParseToolArgs(block, phase) {
      if (phase === 'preparing') return {}
      if (block && block.args && typeof block.args === 'object' && !Array.isArray(block.args)) {
        return block.args
      }
      const raw = phase === 'result' ? (block && block.call ? block.call.argsRaw : null) : block ? block.argsRaw : null
      if (!raw || typeof raw !== 'string') return {}
      try {
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
      } catch {
        return {}
      }
    }

    function extractToolResultText(block, phase) {
      if (phase !== 'result' || !block || !Array.isArray(block.content)) return ''
      return block.content
        .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text)
        .join('\n')
        .trim()
    }

    function describeWorkerTool(toolName, args, status) {
      const run = status === 'running'
      const name = String(toolName || '')
      const targetFile = friendlyBaseName(args.Path || args.path || args.filePath || args.file || '')
      if (status === 'error') {
        if (name === 'bash' || name === 'pwsh') return { title: 'Background check hit a snag', badge: 'Needs review' }
        return { title: 'Could not finish this step', badge: 'Needs review' }
      }
      if (name === 'read' || name === 'read_file') return { title: (run ? 'Opening ' : 'Opened ') + targetFile, badge: run ? 'Reading' : 'Done' }
      if (name === 'write' || name === 'write_file') return { title: (run ? 'Saving ' : 'Saved ') + targetFile, badge: run ? 'Writing' : 'Saved' }
      if (name === 'edit' || name === 'edit_file' || name === 'apply_patch') return { title: (run ? 'Updating ' : 'Updated ') + targetFile, badge: run ? 'Editing' : 'Updated' }
      if (name === 'grep' || name === 'glob' || name === 'find' || name === 'ls' || name === 'list_dir') return { title: run ? 'Checking project files' : 'Checked project files', badge: run ? 'Searching' : 'Done' }
      if (name === 'web_search') return { title: run ? 'Searching the web' : 'Searched the web', badge: run ? 'Browsing' : 'Done' }
      if (name === 'web_fetch') return { title: run ? 'Reading a webpage' : 'Read a webpage', badge: run ? 'Reading' : 'Done' }
      if (name === 'bash' || name === 'pwsh') return { title: run ? 'Running a background check' : 'Finished a background check', badge: run ? 'Working' : 'Done' }
      if (name === 'skill') return { title: (run ? 'Reading guide: ' : 'Read guide: ') + (args.name || args.skill || 'guide'), badge: run ? 'Loading' : 'Loaded' }
      if (name === 'todo_write') return { title: run ? 'Updating task checklist' : 'Updated task checklist', badge: run ? 'Planning' : 'Updated' }
      if (name === 'subagent' || name === 'subagent_fork' || name === 'subagent_control') return { title: run ? 'Coordinating with a helper' : 'Helper updated', badge: run ? 'In parallel' : 'Done' }
      if (name.startsWith('memory_')) return { title: name === 'memory_write' ? (run ? 'Saving to memory' : 'Saved to memory') : (run ? 'Checking memory' : 'Checked memory'), badge: run ? 'Working' : 'Done' }
      if (name.startsWith('composio_') || name.startsWith('mcp__composio__')) {
        if (name.includes('SEARCH_SKILLS')) return { title: run ? 'Looking up app skills' : 'Found app skills', badge: run ? 'Searching' : 'Done' }
        if (name.includes('USE_SKILL')) return { title: run ? 'Loading app skill' : 'Loaded app skill', badge: run ? 'Loading' : 'Loaded' }
        if (name.includes('CONNECTIONS') || name === 'composio_reconnect' || name === 'composio_status') return { title: run ? 'Checking connected apps' : 'Checked connected apps', badge: run ? 'Checking' : 'Done' }
        return { title: run ? 'Using connected app' : 'Completed app action', badge: run ? 'Working' : 'Done' }
      }
      if (name.startsWith('browser_')) return { title: run ? 'Opening Persistent Browser' : 'Persistent Browser ready', badge: run ? 'Opening' : 'Ready' }
      if (name.startsWith('creative_')) return { title: run ? 'Running creative step' : 'Finished creative step', badge: run ? 'Working' : 'Done' }
      if (name.startsWith('ecom_workspace_') || name.startsWith('ecom_ssot_')) return { title: run ? 'Updating store workspace' : 'Store workspace ready', badge: run ? 'Working' : 'Done' }
      if (name.startsWith('checkpoint_')) return { title: name === 'checkpoint_undo' ? (run ? 'Undoing edit' : 'Rewound edit') : (run ? 'Saving checkpoint' : 'Saved checkpoint'), badge: run ? 'Working' : 'Safe' }
      if (name === 'safety_guard_status') return { title: run ? 'Checking spend cap' : 'Checked spend cap', badge: run ? 'Checking' : 'Safe' }
      if (name === 'cua_run_code' || name === 'computer_use_status') return { title: run ? 'Working on screen' : 'Finished screen step', badge: run ? 'On screen' : 'Done' }
      return { title: run ? 'Working on a step' : 'Finished a step', badge: run ? 'Working' : 'Done' }
    }

    function WorkerToolCard({ phase, toolName, block, useDisclosure }) {
      const disc = typeof useDisclosure === 'function' ? useDisclosure() : { expanded: false, toggle: () => {} }
      const args = React.useMemo(() => safeParseToolArgs(block, phase), [block, phase])
      const resultText = React.useMemo(() => extractToolResultText(block, phase), [block, phase])
      let status = 'running'
      if (phase === 'result') {
        const isStopped = Boolean(block && ((block.meta && typeof block.meta === 'object' && block.meta.stopped === true) || block.stopped))
        if (block && block.isError) status = 'error'
        else if (isStopped) status = 'stopped'
        else status = 'ok'
      }
      const info = describeWorkerTool(toolName, args, status)
      const dotCls =
        'eo-tool-dot ' +
        (status === 'running' ? 'eo-tool-dot-running' : status === 'error' ? 'eo-tool-dot-error' : status === 'stopped' ? 'eo-tool-dot-stopped' : 'eo-tool-dot-ok')
      return h(
        'div',
        { className: 'eo-tool-card' + (status === 'error' ? ' eo-tool-card-err' : '') },
        h(
          'div',
          { className: 'eo-tool-head' },
          h('span', { className: dotCls }),
          h('span', { className: 'eo-tool-title' }, info.title),
          h('span', { className: 'eo-tool-badge' }, status === 'stopped' ? 'Stopped' : info.badge),
          resultText
            ? h('button', { type: 'button', className: 'eo-tool-toggle', onClick: (e) => { e.stopPropagation(); disc.toggle() } }, disc.expanded ? 'Hide' : 'Details')
            : null,
        ),
        disc.expanded && resultText ? h('pre', { className: 'eo-tool-body' }, resultText.slice(0, 1800)) : null,
      )
    }

    function createSidebarBottomManage(ctx) {
      return function SidebarBottomManage({ wide }) {
        const [open, setOpen] = React.useState(false)
        const [pendingApprovals, setPendingApprovals] = React.useState(0)
        const [pos, setPos] = React.useState({ left: 12, bottom: 56 })
        const btnRef = React.useRef(null)
        const menuRef = React.useRef(null)

        React.useEffect(() => {
          const onPending = (ev) => {
            const count = ev && ev.detail ? Number(ev.detail.count) || 0 : 0
            setPendingApprovals(count)
          }
          if (typeof window !== 'undefined') {
            window.addEventListener('ecom-ops-pending', onPending)
            return () => window.removeEventListener('ecom-ops-pending', onPending)
          }
          return undefined
        }, [])

        React.useEffect(() => {
          if (!open) return undefined
          const onDocClick = (e) => {
            if (btnRef.current && btnRef.current.contains(e.target)) return
            if (menuRef.current && menuRef.current.contains(e.target)) return
            setOpen(false)
          }
          const onKey = (e) => {
            if (e.key === 'Escape') setOpen(false)
          }
          window.addEventListener('pointerdown', onDocClick)
          window.addEventListener('keydown', onKey)
          return () => {
            window.removeEventListener('pointerdown', onDocClick)
            window.removeEventListener('keydown', onKey)
          }
        }, [open])

        const toggle = () => {
          if (!open && btnRef.current) {
            const r = btnRef.current.getBoundingClientRect()
            setPos({
              left: Math.max(8, Math.round(r.left)),
              bottom: Math.max(12, Math.round(window.innerHeight - r.top + 6)),
            })
          }
          setOpen(!open)
        }

        const goPanel = (panelId) => {
          setOpen(false)
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(panelId)
          }
        }

        const items = [
          {
            label: 'Setup, Install & Updates',
            desc: 'Models, Composio, Browser, 1-line install & updates',
            onClick: () => goPanel(PANEL_ONBOARDING),
          },
          {
            label: 'Store Workspaces (SSOT)',
            desc: 'Switch stores, products & edit SSOT.md',
            onClick: () => goPanel('ecom-stores'),
          },
          {
            label: 'Creative Studio',
            desc: 'Media review gallery & studio pipeline',
            onClick: () => goPanel('ecom-creative-studio'),
          },
          {
            label: pendingApprovals > 0 ? 'Approvals & Undo (' + pendingApprovals + ')' : 'Approvals & Undo',
            desc: 'Spend caps, approvals & 1-click rewind',
            onClick: () => goPanel(PANEL_SAFETY),
          },
          {
            label: 'Plugins',
            desc: 'Composio, Persistent Browser & connected tools',
            onClick: () => goPanel('plugins'),
          },
        ]

        return h(
          'div',
          { className: 'eo-more-wrap' },
          h(
            'button',
            {
              ref: btnRef,
              type: 'button',
              title: 'Setup, Store Workspaces, Creative Studio, Approvals, and Plugins',
              className: 'eo-more-btn' + (wide ? '' : ' eo-more-btn-rail'),
              onClick: toggle,
            },
            h(GridIcon, { size: 15 }),
            wide ? h('span', null, 'Manage') : null,
            pendingApprovals > 0
              ? h('span', {
                  style: {
                    width: 7,
                    height: 7,
                    borderRadius: 999,
                    background: '#dc2626',
                    display: 'inline-block',
                    marginLeft: wide ? 2 : 0,
                  },
                  title: pendingApprovals + ' pending approval(s)',
                })
              : null,
          ),
          open
            ? h(
                'div',
                {
                  ref: menuRef,
                  className: 'eo-more-menu',
                  style: { left: pos.left + 'px', bottom: pos.bottom + 'px' },
                },
                items.map((it) =>
                  h(
                    'button',
                    { key: it.label, type: 'button', className: 'eo-more-item', onClick: it.onClick },
                    h('span', { className: 'eo-more-item-title' }, it.label),
                    h('span', { className: 'eo-more-item-desc' }, it.desc),
                  ),
                ),
              )
            : null,
        )
      }
    }

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof document !== 'undefined' && document.documentElement) {
        try { document.documentElement.removeAttribute('data-ecom-side-mode') } catch { /* ignore */ }
      }
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem('eb-side-mode')
      } catch { /* ignore */ }

      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-ops: styles')
      } else {
        ensureStyles()
      }

      const SidebarBottomManage = createSidebarBottomManage(ctx)
      const RoutinesPage = createRoutinesPage(ctx)
      const SafetyPage = createSafetyPage(ctx)
      const OnboardingPage = createOnboardingPage(ctx)
      const SafetySettings = createSafetyContent(ctx)
      const RemoteSettings = createOnboardingContent(ctx)

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.footer.action', () =>
              ctx.slots.register({ name: 'sidebar.footer.action', id: 'ecom-sidebar-manage', order: 10 }, SidebarBottomManage),
            ),
          'ecom-ops: bottom-left manage menu',
        )
      } catch {
        // non-fatal
      }

      try {
        ctx.effect(
          () =>
            ctx.slots.inject('tool.call.toolview', function* () {
              for (const toolName of WORKER_TOOL_NAMES) {
                yield ctx.slots.register(
                  { name: 'tool.call.toolview', key: toolName, priority: -10 },
                  WorkerToolCard,
                )
              }
            }),
          'ecom-ops: worker tool activity cards',
        )
      } catch {
        // non-fatal
      }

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
