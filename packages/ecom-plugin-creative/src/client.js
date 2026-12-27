window.__ModuleLoader__.load({
  id: 'ecom-dsh-creative',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-creative'
    const STYLE_ID = 'ecom-dsh-creative-styles'

    const CSS = `
      .ecr-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ecr-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ecr-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ecr-sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecr-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 14px 16px;
        border-radius: 14px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
      }
      .ecr-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .ecr-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 600;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .ecr-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ecr-btns {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ecr-btn {
        padding: 6px 12px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
      }
      .ecr-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.06));
      }
      .ecr-btn-primary {
        background: var(--dsw-alias-brand-primary, #4d6bfe);
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        color: #ffffff;
      }
      .ecr-btn-primary:hover:not(:disabled) {
        opacity: 0.92;
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ecr-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
      }
      .ecr-stat {
        padding: 10px 12px;
        border-radius: 11px;
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ecr-stat-label {
        font-size: 11px;
        color: var(--dsw-alias-label-tertiary, #9ca3af);
        text-transform: uppercase;
        letter-spacing: 0.04em;
        font-weight: 650;
      }
      .ecr-stat-val {
        font-size: 13.5px;
        font-weight: 650;
        margin-top: 3px;
      }
      .ecr-pre {
        margin: 0;
        padding: 12px;
        border-radius: 10px;
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        white-space: pre-wrap;
        font-size: 12px;
        line-height: 1.5;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }
      .ecr-note {
        font-size: 12px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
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

    function createCreativeSection(ctx) {
      return function CreativeSection() {
        const [status, setStatus] = React.useState(null)
        const [msg, setMsg] = React.useState('')
        const [skillText, setSkillText] = React.useState('')
        const [showSkill, setShowSkill] = React.useState(false)
        const [busy, setBusy] = React.useState(false)

        const refresh = React.useCallback(async () => {
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'status', {})
            if (res && res.ok) setStatus(res.value)
          } catch {
            setMsg('Could not load Creative Engine status.')
          }
        }, [])

        React.useEffect(() => {
          void refresh()
        }, [refresh])

        const openSurface = async (surface, label) => {
          setBusy(true)
          setMsg('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'open', { surface })
            if (res && res.ok) {
              setMsg('Opened ' + label + ' in Persistent Browser (port ' + res.value.port + ').')
              await refresh()
            } else {
              setMsg((res && res.error && res.error.message) || 'Could not open ' + label + '.')
            }
          } finally {
            setBusy(false)
          }
        }

        const cleanTemp = async () => {
          setBusy(true)
          setMsg('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'cleanupTemp', {})
            if (res && res.ok) {
              setMsg('Cleaned ' + res.value.removedCount + ' staged temp upload(s).')
              await refresh()
            }
          } finally {
            setBusy(false)
          }
        }

        const toggleSkill = async () => {
          if (showSkill) {
            setShowSkill(false)
            return
          }
          if (!skillText) {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'skill', {})
            if (res && res.ok && res.value) setSkillText(res.value.content || '')
          }
          setShowSkill(true)
        }

        const browser = (status && status.browser) || {}
        const u0 = status && status.cooldowns && status.cooldowns.u0
        const engines = (status && status.engines) || []

        return h(
          'div',
          { className: 'ecr-root' },
          h(
            'div',
            { className: 'ecr-head' },
            h(
              'div',
              null,
              h('h2', { className: 'ecr-title' }, 'Creative Engine'),
              h('p', { className: 'ecr-sub' }, 'Google Flow & Vids via Persistent Browser (CDP 9355) plus extensible API-credit engines.'),
            ),
            h('button', { type: 'button', className: 'ecr-btn', disabled: busy, onClick: refresh }, 'Refresh'),
          ),
          msg ? h('p', { className: 'ecr-note' }, msg) : null,
          h(
            'div',
            { className: 'ecr-grid' },
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Persistent Browser'),
              h(
                'div',
                { className: 'ecr-stat-val', style: { color: browser.running ? '#059669' : '#6b7280' } },
                browser.running ? 'Connected (port ' + browser.port + ')' : 'Ready to launch (port ' + (browser.port || 9355) + ')',
              ),
            ),
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Flow Pacing (u0)'),
              h(
                'div',
                { className: 'ecr-stat-val' },
                u0
                  ? (u0.allowed ? 'Ready' : 'Wait ' + u0.waitSeconds + 's') + ' (' + u0.batchClipsUsed + '/' + u0.batchCap + ' clips)'
                  : 'Checking...',
              ),
            ),
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Temp Upload Staging'),
              h(
                'div',
                { className: 'ecr-stat-val' },
                status && status.tempUploads ? status.tempUploads.stagedCount + ' staged file(s)' : '0 staged',
              ),
            ),
          ),
          engines.map((eng) =>
            h(
              'div',
              { key: eng.id, className: 'ecr-card' },
              h(
                'div',
                { className: 'ecr-row' },
                h('strong', { style: { fontSize: 14 } }, eng.name),
                h(
                  'span',
                  { className: 'ecr-pill' },
                  h('span', { className: 'ecr-dot', style: { background: eng.status === 'active' ? '#10b981' : '#9ca3af' } }),
                  eng.status === 'active' ? 'Active' : 'Extensible',
                ),
              ),
              h('p', { className: 'ecr-note' }, eng.description),
              eng.id === 'google-flow'
                ? h(
                    'div',
                    { className: 'ecr-btns' },
                    h('button', { type: 'button', className: 'ecr-btn ecr-btn-primary', disabled: busy, onClick: () => openSurface('flow', 'Google Flow') }, 'Open Google Flow'),
                    h('button', { type: 'button', className: 'ecr-btn', disabled: busy, onClick: () => openSurface('vids', 'Google Vids') }, 'Open Google Vids'),
                    h('button', { type: 'button', className: 'ecr-btn', disabled: busy, onClick: () => openSurface('music', 'Flow Music') }, 'Open Flow Music'),
                    h('button', { type: 'button', className: 'ecr-btn', disabled: busy, onClick: cleanTemp }, 'Clean Temp Uploads'),
                    h('button', { type: 'button', className: 'ecr-btn', onClick: toggleSkill }, showSkill ? 'Hide Guide' : 'View Skill Guide'),
                  )
                : null,
            ),
          ),
          showSkill && skillText ? h('pre', { className: 'ecr-pre' }, skillText) : null,
        )
      }
    }

    const inject = ['slots', 'connection']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-creative: styles')
      } else {
        ensureStyles()
      }

      const CreativeSection = createCreativeSection(ctx)
      try {
        ctx.effect(
          () =>
            ctx.slots.inject('settings.section', () =>
              ctx.slots.register(
                { name: 'settings.section', id: SECTION_ID, label: 'Creative Engine', order: 36 },
                CreativeSection,
              ),
            ),
          'ecom-creative: settings section',
        )
      } catch {
        // Non-fatal fallback.
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
