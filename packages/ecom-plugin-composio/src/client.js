window.__ModuleLoader__.load({
  id: 'ecom-dsh-composio',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'ecom-composio'
    const STYLE_ID = 'ecom-dsh-composio-styles'

    const CSS = `
      .ec-page {
        height: 100%;
        overflow-y: auto;
        padding: 28px 32px 48px;
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
        box-sizing: border-box;
      }
      .ec-wrap {
        max-width: 920px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .ec-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      .ec-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ec-title {
        font-size: 24px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.02em;
      }
      .ec-subtitle {
        margin: 4px 0 0;
        font-size: 13.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ec-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
        color: var(--dsw-alias-label-primary, #111827);
      }
      .ec-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ec-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ec-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 18px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ec-card-title {
        font-size: 15px;
        font-weight: 650;
        margin: 0;
      }
      .ec-meta {
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.5;
      }
      .ec-key-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
      }
      .ec-input {
        flex: 1;
        min-width: 220px;
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13.5px;
        outline: none;
      }
      .ec-input:focus {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ec-btn {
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
        transition: background 120ms ease;
      }
      .ec-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ec-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .ec-btn-primary {
        background: var(--dsw-alias-brand-primary, #4d6bfe);
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        color: #ffffff;
      }
      .ec-btn-primary:hover:not(:disabled) {
        opacity: 0.92;
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ec-btn-danger {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.25);
      }
      .ec-btn-sm {
        padding: 6px 11px;
        font-size: 12.5px;
      }
      .ec-link {
        color: var(--dsw-alias-brand-primary, #4d6bfe);
        text-decoration: none;
        font-weight: 550;
      }
      .ec-link:hover {
        text-decoration: underline;
      }
      .ec-banner {
        padding: 10px 14px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 13px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ec-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
      }
      .ec-banner-ok {
        color: var(--dsw-alias-state-success-primary, #059669);
        border-color: rgba(16, 185, 129, 0.28);
        background: rgba(16, 185, 129, 0.06);
      }
      .ec-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 12px;
      }
      .ec-skill-card {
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
        transition: border-color 120ms ease, background 120ms ease;
      }
      .ec-skill-card:hover {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.02));
      }
      .ec-skill-name {
        font-size: 13.5px;
        font-weight: 650;
      }
      .ec-skill-desc {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        line-height: 1.45;
      }
      .ec-actions-row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .ec-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 9999;
      }
      .ec-modal {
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
      .ec-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ec-modal-body {
        padding: 18px 20px;
        overflow-y: auto;
        font-size: 13px;
        line-height: 1.55;
      }
      .ec-pre {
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

    function ComposioIcon(props) {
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
        h('circle', { cx: 6, cy: 6, r: 2.5 }),
        h('circle', { cx: 18, cy: 6, r: 2.5 }),
        h('circle', { cx: 12, cy: 18, r: 2.5 }),
        h('path', { d: 'M8.2 7.3L10.7 15.8' }),
        h('path', { d: 'M15.8 7.3L13.3 15.8' }),
        h('path', { d: 'M8.5 6H15.5' }),
      )
    }

    function badgeInfo(status) {
      if (!status || !status.configured) {
        return { label: 'Key Needed', color: 'var(--dsw-alias-state-warn-primary, #d97706)' }
      }
      const state = String((status.mcp && status.mcp.status) || '').toLowerCase()
      if (state === 'connected' || state === 'ready' || state === 'online') {
        return { label: 'Connected', color: 'var(--dsw-alias-state-success-primary, #10b981)' }
      }
      if (state === 'connecting' || state === 'reconnecting' || state === 'starting') {
        return { label: 'Connecting', color: 'var(--dsw-alias-state-warn-primary, #d97706)' }
      }
      if (state === 'error' || state === 'failed' || state === 'disconnected') {
        return { label: 'Needs Attention', color: 'var(--dsw-alias-state-error-primary, #dc2626)' }
      }
      return { label: state || 'Key Saved', color: 'var(--dsw-alias-state-success-primary, #10b981)' }
    }

    function createComposioPage(ctx) {
      return function ComposioPage() {
        const [status, setStatus] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [apiKeyInput, setApiKeyInput] = React.useState('')
        const [confirmClear, setConfirmClear] = React.useState(false)
        const [skillModal, setSkillModal] = React.useState(null)
        const [copiedLabel, setCopiedLabel] = React.useState('')

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load Composio status')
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

        const handleSaveKey = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          const trimmed = apiKeyInput.trim()
          if (!trimmed) {
            setError('Paste your Composio API key first.')
            return
          }
          setBusy('save')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'saveKey', { apiKey: trimmed })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to save key')
            }
            setApiKeyInput('')
            setStatus(res.value)
            setNotice(
              res.value.reconnectError
                ? 'Key saved to .env. Click Reconnect once the server finishes starting.'
                : 'Key saved to .env and Composio reconnected.',
            )
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleClearKey = async () => {
          setBusy('clear')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'clearKey', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to remove key')
            }
            setConfirmClear(false)
            setStatus(res.value)
            setNotice('Composio key removed from .env.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleTest = async () => {
          setBusy('probe')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'probe', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Connection test failed')
            }
            setStatus(res.value)
            const probe = res.value.probe
            if (probe && probe.ok) {
              setNotice('Connection test passed' + (probe.toolCount ? ' (' + probe.toolCount + ' tools ready).' : '.'))
            } else {
              setError((probe && probe.message) || 'Connection test did not pass yet. Check your key and click Reconnect.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleReconnect = async () => {
          setBusy('reconnect')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'reconnect', { probe: true })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Reconnect failed')
            }
            setStatus(res.value)
            const probe = res.value.probe
            if (probe && probe.ok) {
              setNotice('Reconnected and verified.')
            } else {
              setNotice('Reconnect triggered. Status: ' + ((res.value.mcp && res.value.mcp.status) || 'unknown') + '.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const openSkill = async (slug) => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-composio', 'skill', { slug })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to read skill')
            return
          }
          setSkillModal(res.value)
        }

        const runQuickPrompt = (label, prompt) => {
          if (ctx.uiWorkspace && typeof ctx.uiWorkspace.startSession === 'function') {
            ctx.uiWorkspace.startSession(undefined, {
              agentPreset: 'standard',
              prompt,
              whenDraftExists: 'append',
            })
            return
          }
          if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(prompt)
            setCopiedLabel(label)
            setTimeout(() => setCopiedLabel(''), 1800)
          }
        }

        const badge = badgeInfo(status)
        const skills = (status && Array.isArray(status.skills) ? status.skills : []) || []
        const mcp = (status && status.mcp) || {}

        return h(
          'div',
          { className: 'ec-page' },
          h(
            'div',
            { className: 'ec-wrap' },
            h(
              'div',
              { className: 'ec-header' },
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'ec-title-row' },
                  h('h1', { className: 'ec-title' }, 'Composio'),
                  h(
                    'span',
                    { className: 'ec-pill' },
                    h('span', { className: 'ec-dot', style: { background: badge.color } }),
                    badge.label,
                  ),
                ),
                h(
                  'p',
                  { className: 'ec-subtitle' },
                  'Connect 500+ apps and load your custom saved skills on demand.',
                ),
              ),
              h(
                'div',
                { className: 'ec-controls' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ec-btn ec-btn-sm',
                    disabled: Boolean(busy),
                    onClick: handleTest,
                  },
                  busy === 'probe' ? 'Testing...' : 'Test',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ec-btn ec-btn-sm',
                    disabled: Boolean(busy),
                    onClick: handleReconnect,
                  },
                  busy === 'reconnect' ? 'Reconnecting...' : 'Reconnect',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ec-btn ec-btn-sm',
                    disabled: loading,
                    onClick: loadStatus,
                  },
                  'Refresh',
                ),
              ),
            ),
            error ? h('div', { className: 'ec-banner ec-banner-error' }, error) : null,
            notice ? h('div', { className: 'ec-banner ec-banner-ok' }, notice) : null,
            h(
              'div',
              { className: 'ec-card' },
              h('h2', { className: 'ec-card-title' }, 'API Key'),
              h(
                'p',
                { className: 'ec-meta' },
                loading
                  ? 'Checking status...'
                  : status && status.configured
                    ? 'Current key source: ' + status.keySource + '. MCP state: ' + (mcp.status || 'ready') + (mcp.toolCount ? ' (' + mcp.toolCount + ' tools)' : '') + '.'
                    : 'No Composio API key saved yet. Grab yours from the Composio dashboard and paste it below.',
              ),
              mcp && mcp.error
                ? h('div', { className: 'ec-banner ec-banner-error' }, mcp.error)
                : null,
              h(
                'form',
                { className: 'ec-key-row', onSubmit: handleSaveKey },
                h('input', {
                  type: 'password',
                  autoComplete: 'off',
                  className: 'ec-input',
                  placeholder: status && status.configured ? 'Paste a new key to replace...' : 'Paste COMPOSIO_API_KEY...',
                  value: apiKeyInput,
                  onChange: (e) => setApiKeyInput(e.target.value),
                }),
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'ec-btn ec-btn-primary',
                    disabled: Boolean(busy) || !apiKeyInput.trim(),
                  },
                  busy === 'save' ? 'Saving...' : 'Save & Connect',
                ),
                status && status.configured
                  ? confirmClear
                    ? h(
                        React.Fragment,
                        null,
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ec-btn ec-btn-danger ec-btn-sm',
                            disabled: Boolean(busy),
                            onClick: handleClearKey,
                          },
                          'Confirm Remove',
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'ec-btn ec-btn-sm',
                            onClick: () => setConfirmClear(false),
                          },
                          'Cancel',
                        ),
                      )
                    : h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-danger ec-btn-sm',
                          disabled: Boolean(busy),
                          onClick: () => setConfirmClear(true),
                        },
                        'Remove Key',
                      )
                  : null,
              ),
              h(
                'p',
                { className: 'ec-meta' },
                'Stored locally in .env, never printed or shared. ',
                h(
                  'a',
                  {
                    className: 'ec-link',
                    href: (status && status.dashboardUrl) || 'https://dashboard.composio.dev',
                    target: '_blank',
                    rel: 'noreferrer',
                  },
                  'Open Composio Dashboard',
                ),
              ),
            ),
            h(
              'div',
              { className: 'ec-card' },
              h('h2', { className: 'ec-card-title' }, 'Quick Actions'),
              h(
                'div',
                { className: 'ec-actions-row' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ec-btn',
                    onClick: () =>
                      runQuickPrompt(
                        'apps',
                        'Load Composio tools and check which apps are currently connected for me. Summarize them briefly with status.',
                      ),
                  },
                  copiedLabel === 'apps' ? 'Copied Prompt' : 'Check My Connected Apps',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ec-btn',
                    onClick: () =>
                      runQuickPrompt(
                        'skills',
                        'Use COMPOSIO_SEARCH_SKILLS to list my saved custom skills in Composio and summarize what each one does.',
                      ),
                  },
                  copiedLabel === 'skills' ? 'Copied Prompt' : 'List My Saved Skills',
                ),
              ),
            ),
            h(
              'div',
              { className: 'ec-card' },
              h('h2', { className: 'ec-card-title' }, 'Composio Skills'),
              h(
                'p',
                { className: 'ec-meta' },
                'Click any bundled skill to inspect its playbook.',
              ),
              h(
                'div',
                { className: 'ec-grid' },
                skills.map((sk) =>
                  h(
                    'button',
                    {
                      key: sk.slug,
                      type: 'button',
                      className: 'ec-skill-card',
                      onClick: () => openSkill(sk.slug),
                    },
                    h('span', { className: 'ec-skill-name' }, sk.name),
                    h('span', { className: 'ec-skill-desc' }, sk.description),
                  ),
                ),
              ),
            ),
          ),
          skillModal
            ? h(
                'div',
                {
                  className: 'ec-backdrop',
                  onClick: () => setSkillModal(null),
                },
                h(
                  'div',
                  {
                    className: 'ec-modal',
                    onClick: (e) => e.stopPropagation(),
                  },
                  h(
                    'div',
                    { className: 'ec-modal-head' },
                    h('h3', { className: 'ec-card-title' }, skillModal.name),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ec-btn ec-btn-sm',
                        onClick: () => setSkillModal(null),
                      },
                      'Close',
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ec-modal-body' },
                    h('pre', { className: 'ec-pre' }, skillModal.content),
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
        ctx.effect(() => ensureStyles(), 'ecom-composio: styles')
      } else {
        ensureStyles()
      }

      const ComposioPage = createComposioPage(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
              },
              ComposioPage,
            ),
          ),
        'ecom-composio: main page',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 6,
                label: () => 'Composio',
              },
              ComposioIcon,
            ),
          ),
        'ecom-composio: sidebar entry',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
