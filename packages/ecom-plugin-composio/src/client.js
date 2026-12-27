window.__ModuleLoader__.load({
  id: 'ecom-dsh-composio',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-composio'
    const STYLE_ID = 'ecom-dsh-composio-styles'

    const CSS = `
      .ec-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ec-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ec-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ec-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ec-sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ec-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ec-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ec-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ec-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .ec-meta {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
      }
      .ec-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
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
        text-decoration: none;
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
      .ec-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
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
      .ec-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: inherit;
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .ec-chip:hover {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ec-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 10050;
      }
      .ec-modal {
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
      .ec-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ec-modal-body {
        padding: 16px 18px;
        overflow-y: auto;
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
          width: (props && props.size) || 18,
          height: (props && props.size) || 18,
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

    function isAuthActive(auth) {
      return Boolean(
        auth &&
          (auth.phase === 'starting' ||
            auth.phase === 'waiting-browser' ||
            auth.phase === 'exchanging' ||
            auth.phase === 'committing'),
      )
    }

    function badgeInfo(status) {
      const mcp = (status && status.mcp) || {}
      const state = String(mcp.state || '').toLowerCase()
      const auth = mcp.authorization
      if (state === 'connected') {
        return {
          label: mcp.toolCount ? 'Connected · ' + mcp.toolCount + ' tools' : 'Connected',
          color: 'var(--dsw-alias-state-success-primary, #10b981)',
        }
      }
      if (isAuthActive(auth)) {
        return {
          label: auth.phase === 'waiting-browser' ? 'Waiting for Browser Sign-In' : 'Signing In...',
          color: 'var(--dsw-alias-brand-primary, #4d6bfe)',
        }
      }
      if (state === 'waiting-authorization') {
        return {
          label: 'Ready to Connect',
          color: 'var(--dsw-alias-state-warn-primary, #d97706)',
        }
      }
      if (state === 'connecting' || state === 'reconnecting') {
        return {
          label: 'Connecting...',
          color: 'var(--dsw-alias-state-warn-primary, #d97706)',
        }
      }
      if (state === 'failed' || state === 'error') {
        return {
          label: 'Needs Attention',
          color: 'var(--dsw-alias-state-error-primary, #dc2626)',
        }
      }
      return {
        label: 'Not Connected',
        color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
      }
    }

    function createComposioSection(ctx) {
      return function ComposioSection(props) {
        const [status, setStatus] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [confirmSignOut, setConfirmSignOut] = React.useState(false)
        const [skillModal, setSkillModal] = React.useState(null)

        const loadStatus = React.useCallback(async ({ silent = false } = {}) => {
          if (!silent) setLoading(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load Composio status')
            }
            setStatus(res.value)
            if (res.value && res.value.connected) {
              setError('')
              setNotice((prev) =>
                prev && prev.includes('Browser sign-in opened')
                  ? 'Connected to Composio.'
                  : prev,
              )
            }
          } catch (err) {
            if (!silent) setError(err instanceof Error ? err.message : String(err))
          } finally {
            if (!silent) setLoading(false)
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

        const auth = status && status.mcp && status.mcp.authorization
        const polling = isAuthActive(auth) || (status && status.mcp && status.mcp.state === 'connecting')

        React.useEffect(() => {
          if (!polling) return undefined
          const timer = setInterval(() => {
            loadStatus({ silent: true })
          }, 1500)
          return () => clearInterval(timer)
        }, [polling, loadStatus])

        const handleConnect = async () => {
          setBusy('auth')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'startAuth', { openBrowser: true })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Could not start Composio sign-in')
            }
            setStatus(res.value)
            const nextAuth = res.value.authorization || (res.value.mcp && res.value.mcp.authorization)
            if (nextAuth && nextAuth.authorizationUrl) {
              if (!res.value.openedBrowser && typeof window !== 'undefined') {
                window.open(nextAuth.authorizationUrl, '_blank', 'noopener,noreferrer')
              }
              setNotice('Browser sign-in opened. Approve access there and this connects automatically.')
            } else if (nextAuth && nextAuth.phase === 'failed') {
              setError(nextAuth.lastError || 'OAuth sign-in failed.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleCancelAuth = async () => {
          setBusy('cancel')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'cancelAuth', {
              id: auth && auth.id,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Could not cancel sign-in')
            }
            setStatus(res.value)
            setNotice('Sign-in cancelled.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleSignOut = async () => {
          setBusy('signout')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-composio', 'signOut', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Sign out failed')
            }
            setConfirmSignOut(false)
            setStatus(res.value)
            setNotice('Signed out of Composio.')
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
              setNotice('Verified live' + (probe.toolCount ? ' (' + probe.toolCount + ' tools ready).' : '.'))
            } else {
              setError((probe && probe.message) || 'Connection test failed.')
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

        const startChat = (prompt) => {
          if (ctx.uiWorkspace && typeof ctx.uiWorkspace.startSession === 'function') {
            ctx.uiWorkspace.startSession(undefined, {
              agentPreset: 'standard',
              prompt,
              whenDraftExists: 'append',
            })
            if (props && typeof props.close === 'function') props.close()
          }
        }

        const badge = badgeInfo(status)
        const skills = (status && Array.isArray(status.skills) ? status.skills : []) || []
        const mcp = (status && status.mcp) || {}
        const connected = Boolean(status && status.connected)
        const authUrl = auth && auth.authorizationUrl

        return h(
          'div',
          { className: 'ec-root' },
          h(
            'div',
            { className: 'ec-head' },
            h(
              'div',
              null,
              h(
                'div',
                { className: 'ec-title-row' },
                h('h2', { className: 'ec-title' }, 'Composio'),
                h(
                  'span',
                  { className: 'ec-pill' },
                  h('span', { className: 'ec-dot', style: { background: badge.color } }),
                  badge.label,
                ),
              ),
              h('p', { className: 'ec-sub' }, '1-click OAuth for Meta Ads, Shopify, Gmail, Drive, 500+ apps, and your saved custom skills.'),
            ),
            h(
              'div',
              { className: 'ec-row' },
              connected
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ec-btn ec-btn-sm',
                      disabled: Boolean(busy),
                      onClick: handleTest,
                    },
                    busy === 'probe' ? 'Testing...' : 'Test',
                  )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'ec-btn ec-btn-sm',
                  disabled: loading,
                  onClick: () => loadStatus(),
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
            h('h3', { className: 'ec-card-title' }, connected ? 'Account Connected' : 'Connect in 1 Click'),
            h(
              'p',
              { className: 'ec-meta' },
              loading
                ? 'Checking connection...'
                : connected
                  ? 'Signed in with OAuth. ' + (mcp.toolCount || 0) + ' tools load on demand whenever you ask.'
                  : isAuthActive(auth)
                    ? 'Approve access in your browser tab. This connects automatically.'
                    : 'Sign in with Composio OAuth. No API keys to copy or paste.',
            ),
            auth && auth.phase === 'failed' && auth.lastError
              ? h('div', { className: 'ec-banner ec-banner-error' }, auth.lastError)
              : null,
            h(
              'div',
              { className: 'ec-row' },
              connected
                ? confirmSignOut
                  ? h(
                      React.Fragment,
                      null,
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-danger ec-btn-sm',
                          disabled: Boolean(busy),
                          onClick: handleSignOut,
                        },
                        busy === 'signout' ? 'Signing out...' : 'Confirm Sign Out',
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-sm',
                          onClick: () => setConfirmSignOut(false),
                        },
                        'Cancel',
                      ),
                    )
                  : h(
                      React.Fragment,
                      null,
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-primary ec-btn-sm',
                          onClick: () =>
                            startChat(
                              'Use COMPOSIO_SEARCH_SKILLS to list my saved custom skills and check which apps are connected.',
                            ),
                        },
                        'Check My Apps & Skills',
                      ),
                      h(
                        'a',
                        {
                          className: 'ec-btn ec-btn-sm',
                          href: (status && status.dashboardUrl) || 'https://dashboard.composio.dev',
                          target: '_blank',
                          rel: 'noreferrer',
                        },
                        'Open Dashboard',
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-danger ec-btn-sm',
                          disabled: Boolean(busy),
                          onClick: () => setConfirmSignOut(true),
                        },
                        'Sign Out',
                      ),
                    )
                : isAuthActive(auth)
                  ? h(
                      React.Fragment,
                      null,
                      authUrl
                        ? h(
                            'a',
                            {
                              className: 'ec-btn ec-btn-primary',
                              href: authUrl,
                              target: '_blank',
                              rel: 'noreferrer',
                            },
                            'Open Sign-In Page',
                          )
                        : null,
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ec-btn ec-btn-sm',
                          disabled: Boolean(busy),
                          onClick: handleCancelAuth,
                        },
                        'Cancel',
                      ),
                    )
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'ec-btn ec-btn-primary',
                        disabled: Boolean(busy),
                        onClick: handleConnect,
                      },
                      busy === 'auth' ? 'Opening Browser...' : 'Connect with Composio',
                    ),
            ),
          ),
          connected
            ? h(
                'div',
                { className: 'ec-card' },
                h('h3', { className: 'ec-card-title' }, 'Connect Ecommerce Accounts'),
                h('p', { className: 'ec-meta' }, 'Link your Shopify store(s) and Meta Ads account(s) via Composio OAuth so every workspace can manage them directly.'),
                h(
                  'div',
                  { className: 'ec-row' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ec-btn ec-btn-primary ec-btn-sm',
                      onClick: () =>
                        startChat(
                          'Connect my Shopify store in Composio: use COMPOSIO_SEARCH_TOOLS to check Shopify tools and COMPOSIO_MANAGE_CONNECTIONS for shopify, share the clickable OAuth link, and verify ACTIVE status once I sign in.',
                        ),
                    },
                    'Connect Shopify',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ec-btn ec-btn-primary ec-btn-sm',
                      onClick: () =>
                        startChat(
                          'Connect my Meta Ads account in Composio: use COMPOSIO_SEARCH_TOOLS to find the Meta Ads toolkit slug and COMPOSIO_MANAGE_CONNECTIONS to generate the clickable OAuth link, then verify ACTIVE status once I sign in.',
                        ),
                    },
                    'Connect Meta Ads',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ec-btn ec-btn-sm',
                      onClick: () =>
                        startChat(
                          'List my active Composio connected accounts and saved skills via COMPOSIO_MANAGE_CONNECTIONS(action="list") and COMPOSIO_SEARCH_SKILLS.',
                        ),
                    },
                    'Check Connected Apps & Skills',
                  ),
                ),
              )
            : null,
          h(
            'div',
            { className: 'ec-card' },
            h('h3', { className: 'ec-card-title' }, 'Bundled Playbooks'),
            h(
              'div',
              { className: 'ec-row' },
              skills.map((sk) =>
                h(
                  'button',
                  {
                    key: sk.slug,
                    type: 'button',
                    className: 'ec-chip',
                    title: sk.description,
                    onClick: () => openSkill(sk.slug),
                  },
                  sk.name,
                ),
              ),
            ),
          ),
          skillModal
            ? h(
                'div',
                { className: 'ec-backdrop', onClick: () => setSkillModal(null) },
                h(
                  'div',
                  { className: 'ec-modal', onClick: (e) => e.stopPropagation() },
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

      const ComposioSection = createComposioSection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 35,
                label: () => 'Composio',
              },
              ComposioSection,
            ),
          ),
        'ecom-composio: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              ComposioIcon,
            ),
          ),
        'ecom-composio: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
