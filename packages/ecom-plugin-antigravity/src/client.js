window.__ModuleLoader__.load({
  id: 'ecom-dsh-antigravity',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-antigravity'
    const STYLE_ID = 'ecom-dsh-antigravity-styles'

    const CSS = `
      .eag-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .eag-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .eag-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .eag-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .eag-sub {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .eag-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .eag-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .eag-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .eag-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .eag-meta {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
        overflow-wrap: anywhere;
      }
      .eag-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .eag-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .eag-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .eag-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .eag-btn-primary {
        background: var(--dsw-alias-button-primary-fill, #111827);
        border-color: var(--dsw-alias-button-primary-fill, #111827);
        color: var(--dsw-alias-label-on-color, #ffffff);
      }
      .eag-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .eag-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
      }
      .eag-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 8px;
      }
      .eag-item {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 9px 11px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .eag-item-name {
        font-size: 12.5px;
        font-weight: 600;
      }
      .eag-item-sub {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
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

    function AntigravityIcon(props) {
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
        },
        h('path', { d: 'M12 3l8 15-8-4-8 4 8-15z' }),
      )
    }

    function createAntigravitySection(ctx) {
      return function AntigravitySection() {
        const [status, setStatus] = React.useState(null)
        const [acpProbe, setAcpProbe] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [probing, setProbing] = React.useState(false)
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-antigravity', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to check Antigravity status')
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
        }, [loadStatus])

        const handleProbeAcp = async () => {
          setProbing(true)
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-antigravity', 'probeAcp', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'ACP probe failed')
            }
            setAcpProbe(res.value)
            if (res.value.ok) {
              setNotice(
                'ACP handshake OK: ' +
                  res.value.agentName +
                  (res.value.agentVersion ? ' ' + res.value.agentVersion : '') +
                  ' (protocol v' +
                  res.value.protocolVersion +
                  ').',
              )
            } else {
              setError(res.value.error || 'ACP handshake failed.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setProbing(false)
          }
        }

        const installed = Boolean(status && status.installed)
        const signedIn = Boolean(status && status.signedIn)
        const usage = (status && Array.isArray(status.usage) ? status.usage : []) || []
        const models = (status && Array.isArray(status.models) ? status.models.slice(0, 8) : []) || []

        return h(
          'div',
          { className: 'eag-root' },
          h(
            'div',
            { className: 'eag-head' },
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h(
                'div',
                { className: 'eag-title-row' },
                h('h2', { className: 'eag-title' }, 'Antigravity'),
                h(
                  'span',
                  { className: 'eag-pill' },
                  h('span', {
                    className: 'eag-dot',
                    style: {
                      background:
                        installed && signedIn
                          ? 'var(--dsw-alias-label-primary, #111827)'
                          : 'var(--dsw-alias-label-tertiary, #9ca3af)',
                    },
                  }),
                  loading
                    ? 'Checking...'
                    : installed && signedIn
                      ? 'Connected · ACP Ready'
                      : installed
                        ? 'Sign-In Required'
                        : 'Not Installed',
                ),
              ),
              h(
                'p',
                { className: 'eag-sub' },
                'Official Google Antigravity CLI (agy) and persistent Agent Client Protocol (agy acp --stdio) bridge.',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eag-btn',
                disabled: loading,
                onClick: loadStatus,
              },
              'Refresh',
            ),
          ),
          error ? h('div', { className: 'eag-banner eag-banner-error' }, error) : null,
          notice ? h('div', { className: 'eag-banner' }, notice) : null,
          h(
            'div',
            { className: 'eag-card' },
            h('h3', { className: 'eag-card-title' }, 'CLI & ACP Handshake'),
            h(
              'p',
              { className: 'eag-meta' },
              'Version: ' +
                ((status && status.version) || (loading ? 'Checking...' : 'Unavailable')) +
                ' · Models: ' +
                ((status && status.modelsCount) || 0) +
                ' · Subagent provider: antigravity-acp',
            ),
            acpProbe && acpProbe.ok
              ? h(
                  'p',
                  { className: 'eag-meta' },
                  'Last ACP check: ' +
                    acpProbe.agentName +
                    (acpProbe.agentVersion ? ' ' + acpProbe.agentVersion : '') +
                    ' (protocol v' +
                    acpProbe.protocolVersion +
                    ')',
                )
              : null,
            h(
              'div',
              { className: 'eag-row' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'eag-btn eag-btn-primary',
                  disabled: probing,
                  onClick: handleProbeAcp,
                },
                probing ? 'Testing ACP...' : 'Test ACP',
              ),
            ),
            status && status.installHint
              ? h('p', { className: 'eag-meta' }, status.installHint)
              : null,
          ),
          usage.length > 0
            ? h(
                'div',
                { className: 'eag-card' },
                h('h3', { className: 'eag-card-title' }, 'Quota Usage'),
                h(
                  'div',
                  { className: 'eag-list' },
                  usage.map((row, idx) =>
                    h(
                      'div',
                      { key: idx, className: 'eag-item' },
                      h('span', { className: 'eag-item-name' }, row.group + ' (' + row.metric + ')'),
                      h(
                        'span',
                        { className: 'eag-item-sub' },
                        row.remaining + ' left' + (row.resetAt ? ' · resets ' + row.resetAt : ''),
                      ),
                    ),
                  ),
                ),
              )
            : null,
          models.length > 0
            ? h(
                'div',
                { className: 'eag-card' },
                h('h3', { className: 'eag-card-title' }, 'Available Models (Preview)'),
                h(
                  'div',
                  { className: 'eag-list' },
                  models.map((m) =>
                    h(
                      'div',
                      { key: m.id, className: 'eag-item' },
                      h('span', { className: 'eag-item-name' }, m.label),
                      h('span', { className: 'eag-item-sub' }, m.id),
                    ),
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
        ctx.effect(() => ensureStyles(), 'ecom-antigravity: styles')
      } else {
        ensureStyles()
      }

      const AntigravitySection = createAntigravitySection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 71,
                label: () => 'Antigravity',
              },
              AntigravitySection,
            ),
          ),
        'ecom-antigravity: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              AntigravityIcon,
            ),
          ),
        'ecom-antigravity: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
