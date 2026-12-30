window.__ModuleLoader__.load({
  id: 'ecom-dsh-compaction',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-compaction'
    const STYLE_ID = 'ecom-dsh-compaction-styles'

    const CSS = `
      .ecp-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ecp-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .ecp-title-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .ecp-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .ecp-sub {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecp-pill {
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
      .ecp-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
      }
      .ecp-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ecp-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .ecp-presets {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px;
      }
      .ecp-preset {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 11px 12px;
        border-radius: var(--dsw-radius-md, 12px);
        border: 1.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: inherit;
        text-align: left;
        cursor: pointer;
      }
      .ecp-preset:hover {
        border-color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecp-preset-active {
        border-color: var(--dsw-alias-brand-primary, #111827);
        box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary, #111827);
      }
      .ecp-preset-name {
        font-size: 13px;
        font-weight: 650;
      }
      .ecp-preset-cap {
        font-size: 12px;
        font-weight: 550;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecp-preset-desc {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        line-height: 1.3;
      }
      .ecp-stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
        gap: 8px;
      }
      .ecp-stat {
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ecp-stat-val {
        font-size: 17px;
        font-weight: 680;
        font-variant-numeric: tabular-nums;
      }
      .ecp-stat-lbl {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
      }
      .ecp-field-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
      }
      .ecp-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .ecp-input {
        padding: 7px 10px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 13px;
        outline: none;
      }
      .ecp-toggle {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--dsw-alias-label-primary, #111827);
        cursor: pointer;
      }
      .ecp-row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
        justify-content: space-between;
      }
      .ecp-btn {
        padding: 6px 13px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .ecp-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .ecp-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .ecp-btn-primary {
        background: var(--dsw-alias-button-primary-fill, #111827);
        border-color: var(--dsw-alias-button-primary-fill, #111827);
        color: var(--dsw-alias-label-on-color, #ffffff);
      }
      .ecp-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .ecp-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220, 38, 38, 0.28);
        background: rgba(220, 38, 38, 0.06);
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

    function CompactionIcon(props) {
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
        h('path', { d: 'M7 5l5 4 5-4' }),
        h('path', { d: 'M4 12h16' }),
        h('path', { d: 'M7 19l5-4 5 4' }),
      )
    }

    function formatK(num) {
      const n = Number(num) || 0
      if (n >= 1000) return Math.round(n / 1000) + 'k'
      return String(n)
    }

    function createCompactionSection(ctx) {
      return function CompactionSection() {
        const [data, setData] = React.useState(null)
        const [draft, setDraft] = React.useState(null)
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [error, setError] = React.useState('')

        const applyPayload = (payload) => {
          setData(payload)
          setDraft({ ...payload.config })
        }

        const loadStatus = React.useCallback(async () => {
          setLoading(true)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-compaction', 'status', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load compaction settings')
            }
            applyPayload(res.value)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadStatus()
        }, [loadStatus])

        const handlePreset = async (presetId) => {
          setBusy('preset-' + presetId)
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-compaction', 'applyPreset', { preset: presetId })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to apply preset')
            }
            applyPayload(res.value)
            setNotice('Applied "' + presetId + '" compaction preset.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleSave = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          if (!draft) return
          setBusy('save')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-compaction', 'save', draft)
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to save settings')
            }
            applyPayload(res.value)
            setNotice('Saved custom compaction settings.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleResetStats = async () => {
          setBusy('resetStats')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-compaction', 'resetStats', {})
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to reset counters')
            }
            applyPayload(res.value)
            setNotice('Reset session savings telemetry.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const cfg = (data && data.config) || null
        const presets = (data && Array.isArray(data.presets) ? data.presets : []) || []
        const stats = (data && data.stats) || {}

        return h(
          'div',
          { className: 'ecp-root' },
          h(
            'div',
            { className: 'ecp-head' },
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h(
                'div',
                { className: 'ecp-title-row' },
                h('h2', { className: 'ecp-title' }, 'Compaction'),
                h(
                  'span',
                  { className: 'ecp-pill' },
                  h('span', {
                    className: 'ecp-dot',
                    style: {
                      background:
                        cfg && cfg.enabled
                          ? 'var(--dsw-alias-label-primary, #111827)'
                          : 'var(--dsw-alias-label-tertiary, #9ca3af)',
                    },
                  }),
                  loading
                    ? 'Loading...'
                    : cfg && cfg.enabled
                      ? 'Active · ' +
                        Math.round(cfg.thresholdRatio * 100) +
                        '%' +
                        (cfg.maxContextTokens ? ' / ' + formatK(cfg.maxContextTokens) : '')
                      : 'Stock Default',
                ),
              ),
              h(
                'p',
                { className: 'ecp-sub' },
                '2-stage context engine: zero-LLM tool pruning and stale read folding first, then early smart compaction to keep reasoning sharp.',
              ),
            ),
            h(
              'button',
              { type: 'button', className: 'ecp-btn', disabled: loading, onClick: loadStatus },
              'Refresh',
            ),
          ),
          error ? h('div', { className: 'ecp-banner ecp-banner-error' }, error) : null,
          notice ? h('div', { className: 'ecp-banner' }, notice) : null,
          h(
            'div',
            { className: 'ecp-card' },
            h('h3', { className: 'ecp-card-title' }, 'Presets'),
            h(
              'div',
              { className: 'ecp-presets' },
              presets.map((p) => {
                const active = cfg && cfg.preset === p.preset
                return h(
                  'button',
                  {
                    key: p.preset,
                    type: 'button',
                    className: 'ecp-preset' + (active ? ' ecp-preset-active' : ''),
                    disabled: Boolean(busy),
                    onClick: () => handlePreset(p.preset),
                  },
                  h('span', { className: 'ecp-preset-name' }, p.label),
                  h('span', { className: 'ecp-preset-cap' }, p.summary),
                  h('span', { className: 'ecp-preset-desc' }, p.description),
                )
              }),
            ),
          ),
          h(
            'div',
            { className: 'ecp-card' },
            h(
              'div',
              { className: 'ecp-row' },
              h('h3', { className: 'ecp-card-title' }, 'Live Savings (This Server Run)'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ecp-btn',
                  disabled: Boolean(busy),
                  onClick: handleResetStats,
                },
                'Reset Counters',
              ),
            ),
            h(
              'div',
              { className: 'ecp-stats' },
              h(
                'div',
                { className: 'ecp-stat' },
                h('span', { className: 'ecp-stat-val' }, String(stats.prunedResults || 0)),
                h('span', { className: 'ecp-stat-lbl' }, 'Tool blobs pruned'),
              ),
              h(
                'div',
                { className: 'ecp-stat' },
                h('span', { className: 'ecp-stat-val' }, String(stats.dedupedReads || 0)),
                h('span', { className: 'ecp-stat-lbl' }, 'Stale reads folded'),
              ),
              h(
                'div',
                { className: 'ecp-stat' },
                h('span', { className: 'ecp-stat-val' }, formatK(stats.estimatedTokensSaved || 0)),
                h('span', { className: 'ecp-stat-lbl' }, 'Est. tokens saved'),
              ),
              h(
                'div',
                { className: 'ecp-stat' },
                h('span', { className: 'ecp-stat-val' }, String(stats.autoCompactions || 0)),
                h('span', { className: 'ecp-stat-lbl' }, 'Auto-compactions'),
              ),
            ),
          ),
          draft
            ? h(
                'form',
                { className: 'ecp-card', onSubmit: handleSave },
                h('h3', { className: 'ecp-card-title' }, 'Fine-Tune Thresholds'),
                h(
                  'div',
                  { className: 'ecp-field-grid' },
                  h(
                    'label',
                    { className: 'ecp-field' },
                    'Trigger Ratio (%)',
                    h('input', {
                      type: 'number',
                      min: 15,
                      max: 95,
                      step: 5,
                      className: 'ecp-input',
                      value: Math.round((draft.thresholdRatio || 0.35) * 100),
                      onChange: (e) =>
                        setDraft({
                          ...draft,
                          thresholdRatio: Math.max(15, Math.min(95, Number(e.target.value) || 35)) / 100,
                        }),
                    }),
                  ),
                  h(
                    'label',
                    { className: 'ecp-field' },
                    'Hard Token Cap (0 = off)',
                    h('input', {
                      type: 'number',
                      min: 0,
                      max: 2000000,
                      step: 10000,
                      className: 'ecp-input',
                      value: draft.maxContextTokens || 0,
                      onChange: (e) =>
                        setDraft({ ...draft, maxContextTokens: Math.max(0, Number(e.target.value) || 0) }),
                    }),
                  ),
                  h(
                    'label',
                    { className: 'ecp-field' },
                    'Protected Recent Turns',
                    h('input', {
                      type: 'number',
                      min: 1,
                      max: 12,
                      step: 1,
                      className: 'ecp-input',
                      value: draft.pruneKeepRecentTurns || 2,
                      onChange: (e) =>
                        setDraft({ ...draft, pruneKeepRecentTurns: Math.max(1, Number(e.target.value) || 2) }),
                    }),
                  ),
                  h(
                    'label',
                    { className: 'ecp-field' },
                    'Prune Tool Blobs Over (chars)',
                    h('input', {
                      type: 'number',
                      min: 1024,
                      max: 64000,
                      step: 512,
                      className: 'ecp-input',
                      value: draft.pruneThresholdChars || 6144,
                      onChange: (e) =>
                        setDraft({ ...draft, pruneThresholdChars: Math.max(1024, Number(e.target.value) || 6144) }),
                    }),
                  ),
                ),
                h(
                  'div',
                  { className: 'ecp-row' },
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: 14 } },
                    h(
                      'label',
                      { className: 'ecp-toggle' },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(draft.enabled),
                        onChange: (e) => setDraft({ ...draft, enabled: e.target.checked }),
                      }),
                      'Enable smart compaction',
                    ),
                    h(
                      'label',
                      { className: 'ecp-toggle' },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(draft.proactivePrune),
                        onChange: (e) => setDraft({ ...draft, proactivePrune: e.target.checked }),
                      }),
                      'Proactive tool pruner',
                    ),
                    h(
                      'label',
                      { className: 'ecp-toggle' },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(draft.dedupeStaleReads),
                        onChange: (e) => setDraft({ ...draft, dedupeStaleReads: e.target.checked }),
                      }),
                      'Fold stale duplicate reads',
                    ),
                  ),
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'ecp-btn ecp-btn-primary',
                      disabled: Boolean(busy),
                    },
                    busy === 'save' ? 'Saving...' : 'Save Changes',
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
        ctx.effect(() => ensureStyles(), 'ecom-compaction: styles')
      } else {
        ensureStyles()
      }

      const CompactionSection = createCompactionSection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 69,
                label: () => 'Compaction',
              },
              CompactionSection,
            ),
          ),
        'ecom-compaction: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              CompactionIcon,
            ),
          ),
        'ecom-compaction: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
