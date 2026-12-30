window.__ModuleLoader__.load({
  id: 'ecom-dsh-codex',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-codex'
    const STYLE_ID = 'ecom-dsh-codex-styles'

    const CSS = `
      .ecx-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ecx-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .ecx-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ecx-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ecx-sub {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecx-pill {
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
      .ecx-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ecx-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ecx-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .ecx-meta {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
        overflow-wrap: anywhere;
      }
      .ecx-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .ecx-btn {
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
      .ecx-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ecx-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .ecx-btn-primary {
        background: var(--dsw-alias-button-primary-fill, #111827);
        border-color: var(--dsw-alias-button-primary-fill, #111827);
        color: var(--dsw-alias-label-on-color, #ffffff);
      }
      .ecx-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ecx-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
      }
      .ecx-tool-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 8px;
      }
      .ecx-tool-item {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .ecx-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        font-weight: 600;
      }
      .ecx-tool-desc {
        font-size: 12px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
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

    function CodexIcon(props) {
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
        h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
        h('path', { d: 'M7.5 9.5l3 2.5-3 2.5' }),
        h('path', { d: 'M12.5 14.5h4' }),
      )
    }

    function createCodexSection(ctx) {
      return function CodexSection() {
        const [status, setStatus] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [testing, setTesting] = React.useState(false)
        const [notice, setNotice] = React.useState('')
        const [error, setError] = React.useState('')

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-codex', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to check Codex status')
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

        const handleTest = async () => {
          setTesting(true)
          setNotice('')
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-codex', 'test', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Codex CLI test failed')
            }
            setStatus(res.value)
            if (res.value.installed && res.value.signedIn) {
              setNotice(
                'Codex CLI ready (' +
                  (res.value.version || 'installed') +
                  ', ' +
                  (res.value.authSummary || 'signed in') +
                  ').',
              )
            } else {
              setError(res.value.installHint || 'Codex CLI sign-in required.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setTesting(false)
          }
        }

        const installed = Boolean(status && status.installed)
        const signedIn = Boolean(status && status.signedIn)

        return h(
          'div',
          { className: 'ecx-root' },
          h(
            'div',
            { className: 'ecx-head' },
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h(
                'div',
                { className: 'ecx-title-row' },
                h('h2', { className: 'ecx-title' }, 'Codex'),
                h(
                  'span',
                  { className: 'ecx-pill' },
                  h('span', {
                    className: 'ecx-dot',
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
                      ? 'Connected'
                      : installed
                        ? 'Sign-In Required'
                        : 'Not Installed',
                ),
              ),
              h(
                'p',
                { className: 'ecx-sub' },
                'Official OpenAI Codex CLI bridge with full-access defaults, multi-turn resume, code reviews, and native subagent delegation.',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ecx-btn',
                disabled: loading,
                onClick: loadStatus,
              },
              'Refresh',
            ),
          ),
          error ? h('div', { className: 'ecx-banner ecx-banner-error' }, error) : null,
          notice ? h('div', { className: 'ecx-banner' }, notice) : null,
          h(
            'div',
            { className: 'ecx-card' },
            h('h3', { className: 'ecx-card-title' }, 'CLI Status'),
            h(
              'p',
              { className: 'ecx-meta' },
              'Version: ' +
                ((status && status.version) || (loading ? 'Checking...' : 'Unavailable')) +
                ' · Auth: ' +
                ((status && status.authSummary) || (signedIn ? 'Signed in' : 'Not signed in')),
            ),
            status && status.binary
              ? h('p', { className: 'ecx-meta' }, 'Entrypoint: ' + status.binary)
              : null,
            h(
              'div',
              { className: 'ecx-row' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ecx-btn ecx-btn-primary',
                  disabled: testing,
                  onClick: handleTest,
                },
                testing ? 'Testing...' : 'Test CLI',
              ),
            ),
            status && status.installHint
              ? h('p', { className: 'ecx-meta' }, status.installHint)
              : null,
          ),
          h(
            'div',
            { className: 'ecx-card' },
            h('h3', { className: 'ecx-card-title' }, 'Registered Tools & Subagent'),
            h(
              'div',
              { className: 'ecx-tool-grid' },
              h(
                'div',
                { className: 'ecx-tool-item' },
                h('span', { className: 'ecx-code' }, 'codex_status'),
                h('span', { className: 'ecx-tool-desc' }, 'Check version and login state'),
              ),
              h(
                'div',
                { className: 'ecx-tool-item' },
                h('span', { className: 'ecx-code' }, 'codex_run'),
                h('span', { className: 'ecx-tool-desc' }, 'Run prompts with thread resume'),
              ),
              h(
                'div',
                { className: 'ecx-tool-item' },
                h('span', { className: 'ecx-code' }, 'codex_review'),
                h('span', { className: 'ecx-tool-desc' }, 'Diff, branch, or commit reviews'),
              ),
              h(
                'div',
                { className: 'ecx-tool-item' },
                h('span', { className: 'ecx-code' }, 'subagent: codex'),
                h('span', { className: 'ecx-tool-desc' }, 'Native DSH full-access delegation'),
              ),
            ),
          ),
        )
      }
    }

    const inject = ['slots', 'connection']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-codex: styles')
      } else {
        ensureStyles()
      }

      const CodexSection = createCodexSection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 72,
                label: () => 'Codex',
              },
              CodexSection,
            ),
          ),
        'ecom-codex: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              CodexIcon,
            ),
          ),
        'ecom-codex: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
