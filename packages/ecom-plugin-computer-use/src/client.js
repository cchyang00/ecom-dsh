window.__ModuleLoader__.load({
  id: 'ecom-dsh-computer-use',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-computer-use'
    const STYLE_ID = 'ecom-dsh-cua-styles'

    const CSS = `
      .ecu-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ecu-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ecu-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ecu-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ecu-sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecu-pill {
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
      .ecu-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ecu-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ecu-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .ecu-meta {
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.45;
      }
      .ecu-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .ecu-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 11px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .ecu-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ecu-chip {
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
      .ecu-chip:hover {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ecu-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 10050;
      }
      .ecu-modal {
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
      .ecu-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .ecu-modal-body {
        padding: 16px 18px;
        overflow-y: auto;
      }
      .ecu-pre {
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

    function MonitorIcon(props) {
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
        h('rect', { x: 2, y: 3, width: 20, height: 14, rx: 2 }),
        h('path', { d: 'M8 21h8' }),
        h('path', { d: 'M12 17v4' }),
        h('path', { d: 'M10 8l5 3-2.2.7-.8 2.3z' }),
      )
    }

    function createCuaSection(ctx) {
      return function CuaSection() {
        const [status, setStatus] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [skillModal, setSkillModal] = React.useState(null)

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-computer-use', 'status', {})
            if (res && res.ok) setStatus(res.value)
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadStatus()
        }, [loadStatus])

        const openSkill = async () => {
          const res = await ctx.connection.rpc.call('/ecom-computer-use', 'skill', {})
          if (res && res.ok) setSkillModal(res.value)
        }

        const ready = Boolean(status && status.cuaEnabled)

        return h(
          'div',
          { className: 'ecu-root' },
          h(
            'div',
            { className: 'ecu-head' },
            h(
              'div',
              null,
              h(
                'div',
                { className: 'ecu-title-row' },
                h('h2', { className: 'ecu-title' }, 'Skydive Computer Use'),
                h(
                  'span',
                  { className: 'ecu-pill' },
                  h('span', {
                    className: 'ecu-dot',
                    style: {
                      background: ready
                        ? 'var(--dsw-alias-state-success-primary, #10b981)'
                        : 'var(--dsw-alias-state-warn-primary, #d97706)',
                    },
                  }),
                  ready ? 'Active' : 'Switch Off in Plugins',
                ),
              ),
              h('p', { className: 'ecu-sub' }, 'Background window control with 15fps live previews and real-time human steering.'),
            ),
            h(
              'button',
              { type: 'button', className: 'ecu-btn', disabled: loading, onClick: loadStatus },
              'Refresh',
            ),
          ),
          h(
            'div',
            { className: 'ecu-card' },
            h('h3', { className: 'ecu-card-title' }, ready ? 'Ready to Drive Desktop Apps' : 'Enable Native Computer Use'),
            h(
              'p',
              { className: 'ecu-meta' },
              ready
                ? 'Native DSH Computer Use is enabled. Agents control windows in the background while your mouse stays free.'
                : (status && status.howToEnable) || 'Open Plugins -> Computer use, toggle Computer Use ON, and enable Show live previews.',
            ),
            h(
              'div',
              { className: 'ecu-row' },
              h(
                'button',
                { type: 'button', className: 'ecu-chip', onClick: openSkill },
                'Read skydive-computer-use Playbook',
              ),
            ),
          ),
          skillModal
            ? h(
                'div',
                { className: 'ecu-backdrop', onClick: () => setSkillModal(null) },
                h(
                  'div',
                  { className: 'ecu-modal', onClick: (e) => e.stopPropagation() },
                  h(
                    'div',
                    { className: 'ecu-modal-head' },
                    h('h3', { className: 'ecu-card-title' }, skillModal.name),
                    h(
                      'button',
                      { type: 'button', className: 'ecu-btn', onClick: () => setSkillModal(null) },
                      'Close',
                    ),
                  ),
                  h(
                    'div',
                    { className: 'ecu-modal-body' },
                    h('pre', { className: 'ecu-pre' }, skillModal.content),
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
        ctx.effect(() => ensureStyles(), 'ecom-computer-use: styles')
      } else {
        ensureStyles()
      }

      const CuaSection = createCuaSection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 37,
                label: () => 'Computer Use',
              },
              CuaSection,
            ),
          ),
        'ecom-computer-use: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              MonitorIcon,
            ),
          ),
        'ecom-computer-use: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
