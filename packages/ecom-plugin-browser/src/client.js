window.__ModuleLoader__.load({
  id: 'ecom-dsh-browser',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'ecom-browser'
    const STYLE_ID = 'ecom-dsh-browser-styles'

    const CSS = `
      .ebr-page {
        height: 100%;
        overflow-y: auto;
        padding: 28px 32px 48px;
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
        box-sizing: border-box;
      }
      .ebr-wrap {
        max-width: 920px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .ebr-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      .ebr-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ebr-title {
        font-size: 24px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.02em;
      }
      .ebr-subtitle {
        margin: 4px 0 0;
        font-size: 13.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ebr-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ebr-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ebr-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .ebr-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 18px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ebr-card-title {
        font-size: 15px;
        font-weight: 650;
        margin: 0;
      }
      .ebr-meta {
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.5;
        word-break: break-all;
      }
      .ebr-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
      }
      .ebr-input {
        flex: 1;
        min-width: 240px;
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13.5px;
        outline: none;
      }
      .ebr-input:focus {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13px;
        font-weight: 550;
        cursor: pointer;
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
        opacity: 0.92;
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-btn-sm {
        padding: 6px 11px;
        font-size: 12.5px;
      }
      .ebr-banner {
        padding: 10px 14px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 13px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ebr-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
      }
      .ebr-banner-ok {
        color: var(--dsw-alias-state-success-primary, #059669);
        border-color: rgba(16, 185, 129, 0.28);
        background: rgba(16, 185, 129, 0.06);
      }
      .ebr-tab-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ebr-tab-item {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ebr-tab-title {
        font-size: 13.5px;
        font-weight: 600;
      }
      .ebr-tab-url {
        font-size: 12px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        word-break: break-all;
      }
      .ebr-skill-card {
        text-align: left;
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 14px 15px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        cursor: pointer;
        color: inherit;
      }
      .ebr-skill-card:hover {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ebr-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 9999;
      }
      .ebr-modal {
        width: min(760px, 100%);
        max-height: 84vh;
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
        padding: 16px 20px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ebr-modal-body {
        padding: 18px 20px;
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
      return h(
        'svg',
        {
          width: props.size || 18,
          height: props.size || 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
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

    function createBrowserPage(ctx) {
      return function BrowserPage() {
        const [status, setStatus] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [urlInput, setUrlInput] = React.useState('')
        const [skillModal, setSkillModal] = React.useState(null)

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to check browser status')
            }
            setStatus(res.value)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadStatus()
          const off =
            typeof ctx.on === 'function' ? ctx.on('connection/reset', () => loadStatus()) : null
          return () => {
            if (typeof off === 'function') off()
          }
        }, [loadStatus])

        const handleEnsure = async () => {
          setBusy('ensure')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'ensure', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to start browser')
            }
            setStatus(res.value)
            setNotice('Persistent Agent Browser is ready on port ' + res.value.port + '.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleOpenSetup = async () => {
          setBusy('setup')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'openSetup', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to open sign-in window')
            }
            setStatus(res.value)
            setNotice('Opened sign-in tabs. Sign in once in that Chrome window and your sessions stay saved.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleOpenUrl = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          const target = urlInput.trim()
          if (!target) return
          setBusy('open')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'openUrl', { url: target })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to open URL')
            }
            setUrlInput('')
            setStatus(res.value)
            setNotice('Opened page in Persistent Browser.')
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
            setError((res && res.error && res.error.message) || 'Failed to load skill')
            return
          }
          setSkillModal(res.value)
        }

        const running = Boolean(status && status.running)
        const port = (status && status.port) || 9355
        const tabs = (status && Array.isArray(status.tabs) ? status.tabs : []) || []

        return h(
          'div',
          { className: 'ebr-page' },
          h(
            'div',
            { className: 'ebr-wrap' },
            h(
              'div',
              { className: 'ebr-header' },
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'ebr-title-row' },
                  h('h1', { className: 'ebr-title' }, 'Browser'),
                  h(
                    'span',
                    { className: 'ebr-pill' },
                    h('span', {
                      className: 'ebr-dot',
                      style: {
                        background: running
                          ? 'var(--dsw-alias-state-success-primary, #10b981)'
                          : 'var(--dsw-alias-label-tertiary, #9ca3af)',
                      },
                    }),
                    running ? 'Running · Port ' + port : 'Stopped · Port ' + port,
                  ),
                ),
                h(
                  'p',
                  { className: 'ebr-subtitle' },
                  'Dedicated auto-healing Chrome profile for signed-in web workflows.',
                ),
              ),
              h(
                'div',
                { className: 'ebr-controls' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: handleEnsure,
                  },
                  busy === 'ensure' ? 'Starting...' : 'Start / Heal Browser',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: Boolean(busy),
                    onClick: handleOpenSetup,
                  },
                  busy === 'setup' ? 'Opening...' : 'Open Sign-In Window',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ebr-btn ebr-btn-sm',
                    disabled: loading,
                    onClick: loadStatus,
                  },
                  'Refresh',
                ),
              ),
            ),
            error ? h('div', { className: 'ebr-banner ebr-banner-error' }, error) : null,
            notice ? h('div', { className: 'ebr-banner ebr-banner-ok' }, notice) : null,
            h(
              'div',
              { className: 'ebr-card' },
              h('h2', { className: 'ebr-card-title' }, 'Dedicated Profile'),
              h(
                'p',
                { className: 'ebr-meta' },
                status ? status.profileDir : 'Checking profile path...',
              ),
              h(
                'p',
                { className: 'ebr-meta' },
                'Isolated from your personal Chrome windows. Uses CDP port ' + port + ' and Playwright MCP as headless fallback.',
              ),
              h(
                'form',
                { className: 'ebr-row', onSubmit: handleOpenUrl },
                h('input', {
                  type: 'text',
                  className: 'ebr-input',
                  placeholder: 'Open a page in Persistent Browser (e.g. https://example.com)',
                  value: urlInput,
                  onChange: (e) => setUrlInput(e.target.value),
                }),
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'ebr-btn',
                    disabled: Boolean(busy) || !urlInput.trim(),
                  },
                  busy === 'open' ? 'Opening...' : 'Open',
                ),
              ),
            ),
            h(
              'div',
              { className: 'ebr-card' },
              h('h2', { className: 'ebr-card-title' }, 'Open Tabs (' + tabs.length + ')'),
              loading
                ? h('p', { className: 'ebr-meta' }, 'Checking tabs...')
                : tabs.length === 0
                  ? h(
                      'p',
                      { className: 'ebr-meta' },
                      running
                        ? 'No open page tabs yet.'
                        : 'Browser is stopped. Click "Start / Heal Browser" or "Open Sign-In Window" to launch.',
                    )
                  : h(
                      'div',
                      { className: 'ebr-tab-list' },
                      tabs.map((tab) =>
                        h(
                          'div',
                          { key: tab.id || tab.url, className: 'ebr-tab-item' },
                          h('span', { className: 'ebr-tab-title' }, tab.title || '(Untitled)'),
                          h('span', { className: 'ebr-tab-url' }, displayHost(tab.url)),
                        ),
                      ),
                    ),
            ),
            h(
              'div',
              { className: 'ebr-card' },
              h('h2', { className: 'ebr-card-title' }, 'Persistent Browser Skill'),
              h(
                'button',
                { type: 'button', className: 'ebr-skill-card', onClick: openSkill },
                h('span', { className: 'ebr-tab-title' }, 'persistent-browser'),
                h(
                  'span',
                  { className: 'ebr-meta' },
                  'Auto-healing Chrome CDP workflow, prompt-injection firewall, and calm pauses on logins, 2FA, CAPTCHAs, and payments.',
                ),
              ),
            ),
          ),
          skillModal
            ? h(
                'div',
                {
                  className: 'ebr-backdrop',
                  onClick: () => setSkillModal(null),
                },
                h(
                  'div',
                  {
                    className: 'ebr-modal',
                    onClick: (e) => e.stopPropagation(),
                  },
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

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-browser: styles')
      } else {
        ensureStyles()
      }

      const BrowserPage = createBrowserPage(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
              },
              BrowserPage,
            ),
          ),
        'ecom-browser: main page',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 7,
                label: () => 'Browser',
              },
              BrowserIcon,
            ),
          ),
        'ecom-browser: sidebar entry',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
