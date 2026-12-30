window.__ModuleLoader__.load({
  id: 'ecom-dsh-browser',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-browser'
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
      }
      .ebr-pill {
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
      .ebr-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ebr-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ebr-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .ebr-meta {
        font-size: 12.5px;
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
      .ebr-input {
        flex: 1;
        min-width: 190px;
        padding: 8px 11px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13px;
        outline: none;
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
      .ebr-btn-sm {
        padding: 6px 11px;
        font-size: 12.5px;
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
      .ebr-tab-item {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 8px 11px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ebr-tab-title {
        font-size: 13px;
        font-weight: 600;
      }
      .ebr-tab-url {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
      }
      .ebr-chip {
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
      .ebr-chip:hover {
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
          width: (props && props.size) || 18,
          height: (props && props.size) || 18,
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

    function statusLabel(attached, running, port) {
      if (attached && running) return 'Attached · Live · Port ' + port
      if (attached && !running) return 'Attached · Closed · Port ' + port
      if (running) return 'Live · Port ' + port
      return 'Not Attached · Port ' + port
    }

    function createBrowserSection(ctx) {
      return function BrowserSection() {
        const [status, setStatus] = React.useState(null)
        const [cooldown, setCooldown] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [urlInput, setUrlInput] = React.useState('')
        const [portInput, setPortInput] = React.useState('')
        const [skillModal, setSkillModal] = React.useState(null)

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const [res, cdRes] = await Promise.all([
              ctx.connection.rpc.call('/ecom-browser', 'status', {}),
              ctx.connection.rpc
                .call('/ecom-browser', 'cooldown', {
                  action: 'check',
                  site: 'google-flow',
                  targetAction: 'video_draft',
                })
                .catch(() => null),
            ])
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to check browser status')
            }
            setStatus(res.value)
            if (cdRes && cdRes.ok && cdRes.value) setCooldown(cdRes.value)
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

        const handleAttachManaged = async () => {
          setBusy('attachManaged')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'attach', { mode: 'managed' })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to attach Main Browser')
            }
            setStatus(res.value)
            if (res.value.warning) {
              setError(res.value.warning)
            } else {
              setNotice('Main Browser attached and live on port ' + res.value.port + '.')
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleAttachExternal = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          const parsedPort = Number(String(portInput || '').trim())
          if (!Number.isInteger(parsedPort)) {
            setError('Enter a valid CDP port number such as 9222.')
            return
          }
          setBusy('attachExternal')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'attach', {
              mode: 'external',
              port: parsedPort,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Could not attach to that port')
            }
            setPortInput('')
            setStatus(res.value)
            setNotice('Attached existing browser on port ' + res.value.port + '. Every agent will reuse it.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleResetConfig = async () => {
          setBusy('resetConfig')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'resetConfig', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to reset browser config')
            }
            setStatus(res.value)
            setNotice('Reset Main Browser to default managed port 9355.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleTest = async () => {
          setBusy('test')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'test', { ensure: true, runCli: true })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Browser test failed')
            }
            const t = res.value
            if (t.ok) {
              setNotice(t.summary)
            } else {
              setError(t.summary + (t.cliOutputTail ? ' (' + t.cliOutputTail + ')' : ''))
            }
            await loadStatus()
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleOpenFlow = async () => {
          setBusy('flow')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'openUrl', {
              url: 'https://labs.google/fx/tools/flow',
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to open Google Flow')
            }
            setStatus(res.value)
            setNotice('Opened Google Flow in your attached Main Browser.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleResetCooldown = async () => {
          setBusy('resetCooldown')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-browser', 'cooldown', {
              action: 'reset',
              site: 'google-flow',
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to reset cooldown')
            }
            setCooldown((res.value && res.value.state) || res.value)
            setNotice('Google Flow cooldown reset.')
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
              throw new Error((res && res.error && res.error.message) || 'Failed to open sign-in tabs')
            }
            setStatus(res.value)
            setNotice('Opened sign-in tabs inside your Main Browser. Log in once and sessions stay saved.')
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
            setNotice('Opened tab in your attached Main Browser.')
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
        const attached = Boolean(status && status.attached)
        const mode = (status && status.mode) || 'managed'
        const port = (status && status.port) || 9355
        const cdpUrl = (status && status.cdpUrl) || 'http://127.0.0.1:' + port
        const tabs = (status && Array.isArray(status.tabs) ? status.tabs : []) || []
        const isCustomized = mode === 'external' || port !== 9355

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
                h('h2', { className: 'ebr-title' }, 'Main Browser'),
                h(
                  'span',
                  { className: 'ebr-pill' },
                  h('span', {
                    className: 'ebr-dot',
                    style: {
                      background:
                        attached && running
                          ? 'var(--dsw-alias-label-primary, #111827)'
                          : 'var(--dsw-alias-label-tertiary, #9ca3af)',
                    },
                  }),
                  statusLabel(attached, running, port),
                ),
              ),
              h(
                'p',
                { className: 'ebr-sub' },
                'Attach one browser here and sign in once. Every agent, workflow, and Chrome DevTools MCP tool reuses this exact window.',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ebr-btn ebr-btn-sm',
                style: { flexShrink: 0 },
                disabled: loading,
                onClick: loadStatus,
              },
              'Refresh',
            ),
          ),
          error ? h('div', { className: 'ebr-banner ebr-banner-error' }, error) : null,
          notice ? h('div', { className: 'ebr-banner ebr-banner-ok' }, notice) : null,
          h(
            'div',
            { className: 'ebr-card' },
            h('h3', { className: 'ebr-card-title' }, 'Attach Main Browser'),
            h(
              'p',
              { className: 'ebr-meta' },
              'Mode: ' +
                (mode === 'external'
                  ? 'Attached External Browser (Port ' + port + ')'
                  : 'Persistent Profile (Port ' + port + ')') +
                ' · CDP: ' +
                cdpUrl +
                (status && status.profileDir ? ' · Profile: ' + status.profileDir : ''),
            ),
            h(
              'div',
              { className: 'ebr-row' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-primary ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: handleAttachManaged,
                },
                busy === 'attachManaged' ? 'Attaching...' : 'Launch & Attach Main Browser',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: handleOpenSetup,
                },
                busy === 'setup' ? 'Opening...' : 'Open Sign-In Tabs',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: handleOpenFlow,
                },
                busy === 'flow' ? 'Opening...' : 'Open Google Flow',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: handleTest,
                },
                busy === 'test' ? 'Testing...' : 'Test Connection',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-chip',
                  onClick: openSkill,
                },
                'Read Playbook',
              ),
            ),
            h(
              'form',
              { className: 'ebr-row', onSubmit: handleAttachExternal },
              h('input', {
                type: 'text',
                inputMode: 'numeric',
                className: 'ebr-input',
                style: { maxWidth: 250 },
                placeholder: 'Attach existing CDP port (e.g. 9222)',
                value: portInput,
                onChange: (e) => setPortInput(e.target.value),
              }),
              h(
                'button',
                {
                  type: 'submit',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy) || !portInput.trim(),
                },
                busy === 'attachExternal' ? 'Attaching...' : 'Attach Existing Port',
              ),
              isCustomized
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ebr-btn ebr-btn-sm',
                      disabled: Boolean(busy),
                      onClick: handleResetConfig,
                    },
                    'Reset to Default (9355)',
                  )
                : null,
            ),
            h(
              'p',
              { className: 'ebr-meta' },
              'To reuse your own browser, start Chrome or Edge with --remote-debugging-port=9222 and click Attach Existing Port. Port 9344 is reserved.',
            ),
            h(
              'form',
              { className: 'ebr-row', onSubmit: handleOpenUrl },
              h('input', {
                type: 'text',
                className: 'ebr-input',
                placeholder: 'Open a tab in Main Browser...',
                value: urlInput,
                onChange: (e) => setUrlInput(e.target.value),
              }),
              h(
                'button',
                {
                  type: 'submit',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy) || !urlInput.trim(),
                },
                'Open',
              ),
            ),
          ),
          h(
            'div',
            { className: 'ebr-card' },
            h(
              'div',
              { className: 'ebr-row', style: { justifyContent: 'space-between' } },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                h('h3', { className: 'ebr-card-title' }, 'Pacing & Cooldowns (Google Flow)'),
                h(
                  'span',
                  { className: 'ebr-pill' },
                  h('span', {
                    className: 'ebr-dot',
                    style: {
                      background:
                        cooldown && cooldown.allowed === false
                          ? '#b45309'
                          : 'var(--dsw-alias-label-primary, #111827)',
                    },
                  }),
                  cooldown
                    ? cooldown.lockoutActive
                      ? 'Paused · ' + cooldown.waitSeconds + 's'
                      : cooldown.allowed
                        ? 'Ready'
                        : 'Wait ' + cooldown.waitSeconds + 's'
                    : 'Ready',
                ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ebr-btn ebr-btn-sm',
                  disabled: Boolean(busy),
                  onClick: handleResetCooldown,
                },
                busy === 'resetCooldown' ? 'Resetting...' : 'Reset Cooldown',
              ),
            ),
            h(
              'p',
              { className: 'ebr-meta' },
              'Batch: ' +
                ((cooldown && cooldown.batchClipsUsed) || 0) +
                ' / ' +
                ((cooldown && cooldown.batchCap) || 6) +
                ' video drafts. Spacing: Images 12s, Video drafts 30s, 720p upscales 18s.',
            ),
          ),
          tabs.length > 0
            ? h(
                'div',
                { className: 'ebr-card' },
                h('h3', { className: 'ebr-card-title' }, 'Open Tabs (' + tabs.length + ')'),
                tabs.map((tab) =>
                  h(
                    'div',
                    { key: tab.id || tab.url, className: 'ebr-tab-item' },
                    h('span', { className: 'ebr-tab-title' }, tab.title || '(Untitled)'),
                    h('span', { className: 'ebr-tab-url' }, displayHost(tab.url)),
                  ),
                ),
              )
            : null,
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

    const inject = ['slots', 'connection']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-browser: styles')
      } else {
        ensureStyles()
      }

      const BrowserSection = createBrowserSection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 36,
                label: () => 'Browser',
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
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
