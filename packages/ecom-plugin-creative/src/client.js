window.__ModuleLoader__.load({
  id: 'ecom-dsh-creative',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-creative'
    const PANEL_STUDIO = 'ecom-creative-studio'
    const STYLE_ID = 'ecom-dsh-creative-styles'

    const CSS = `
      .ecr-root, .ecr-page {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .ecr-page {
        height: 100%;
        overflow-y: auto;
        padding: 24px 28px 40px;
        box-sizing: border-box;
      }
      .ecr-wrap {
        max-width: 1080px;
        width: 100%;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .ecr-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ecr-title {
        font-size: 20px;
        font-weight: 700;
        margin: 0;
        letter-spacing: -0.02em;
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
        align-items: center;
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
      .ecr-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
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
      .ecr-btn-sm {
        padding: 4px 10px;
        font-size: 11.5px;
      }
      .ecr-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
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
      .ecr-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.09));
        padding-bottom: 2px;
      }
      .ecr-tab {
        padding: 7px 14px;
        border: none;
        border-bottom: 2px solid transparent;
        background: transparent;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
        color: var(--dsw-alias-label-secondary, #6b7280);
        cursor: pointer;
      }
      .ecr-tab-active {
        color: var(--dsw-alias-brand-primary, #4d6bfe);
        border-bottom-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .ecr-gallery {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
        gap: 14px;
      }
      .ecr-asset {
        display: flex;
        flex-direction: column;
        border-radius: 14px;
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .ecr-media-box {
        width: 100%;
        aspect-ratio: 4 / 5;
        background: #f3f4f6;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .ecr-media-box img, .ecr-media-box video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .ecr-asset-body {
        padding: 10px 12px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ecr-input, .ecr-select {
        padding: 6px 10px;
        border-radius: 9px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.16));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-family: inherit;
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
        font-size: 12.5px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
      }
      .ecr-msg {
        padding: 8px 12px;
        border-radius: 10px;
        font-size: 12.5px;
        background: rgba(77, 107, 254, 0.08);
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

    function createCreativeStudioPage(ctx) {
      return function CreativeStudioPage() {
        const [stage, setStage] = React.useState('all')
        const [gallery, setGallery] = React.useState(null)
        const [notes, setNotes] = React.useState({})
        const [msg, setMsg] = React.useState('')
        const [busy, setBusy] = React.useState(false)

        const refresh = React.useCallback(async (nextStage) => {
          const st = nextStage || stage
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'gallery.list', { stage: st })
            if (res && res.ok) setGallery(res.value)
          } catch {
            setMsg('Could not load Creative Studio gallery.')
          }
        }, [stage])

        React.useEffect(() => {
          void refresh(stage)
        }, [stage])

        const review = async (item, decision) => {
          setBusy(true)
          setMsg('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'gallery.review', {
              relPath: item.relPath,
              decision,
              note: notes[item.relPath] || '',
            })
            if (res && res.ok) {
              setMsg('Moved "' + item.fileName + '" to ' + res.value.stage + '.')
              await refresh(stage)
            } else {
              setMsg((res && res.error && res.error.message) || 'Could not update asset.')
            }
          } finally {
            setBusy(false)
          }
        }

        const finishMeta = async (item) => {
          setBusy(true)
          setMsg('Mastering "' + item.fileName + '" to 9:16 Meta MP4...')
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'finish.video', {
              inputPaths: [item.relPath],
              aspect: '9:16',
            })
            if (res && res.ok) {
              setMsg('Finished 9:16 Meta video: ' + res.value.relPath)
              await refresh(stage)
            } else {
              setMsg((res && res.error && res.error.message) || 'Could not master video.')
            }
          } finally {
            setBusy(false)
          }
        }

        const openFlow = async () => {
          const res = await ctx.connection.rpc.call('/ecom-creative', 'open', { surface: 'flow' })
          if (res && res.ok) setMsg('Opened Google Flow in Persistent Browser.')
        }

        const counts = (gallery && gallery.counts) || { all: 0, drafts: 0, reroll: 0, ready: 0, launched: 0 }
        const items = (gallery && gallery.items) || []
        const scope = (gallery && gallery.scope) || 'workspace'

        return h(
          'div',
          { className: 'ecr-page' },
          h(
            'div',
            { className: 'ecr-wrap' },
            h(
              'div',
              { className: 'ecr-head' },
              h(
                'div',
                null,
                h('h1', { className: 'ecr-title' }, 'Creative Studio'),
                h('p', { className: 'ecr-sub' }, 'Review images and videos for ' + scope + '. Approve keepers to Ready, flag Rerolls with notes, or master 9:16 MP4s for Meta.'),
              ),
              h(
                'div',
                { className: 'ecr-btns' },
                h('button', { type: 'button', className: 'ecr-btn', onClick: openFlow }, 'Open Google Flow'),
                h('button', { type: 'button', className: 'ecr-btn ecr-btn-primary', disabled: busy, onClick: () => refresh(stage) }, 'Refresh'),
              ),
            ),
            msg ? h('div', { className: 'ecr-msg' }, msg) : null,
            h(
              'div',
              { className: 'ecr-tabs' },
              [
                ['all', 'All (' + counts.all + ')'],
                ['drafts', 'Drafts (' + counts.drafts + ')'],
                ['ready', 'Ready (' + counts.ready + ')'],
                ['reroll', 'Reroll (' + counts.reroll + ')'],
                ['launched', 'Launched (' + counts.launched + ')'],
              ].map(([id, label]) =>
                h('button', { key: id, type: 'button', className: 'ecr-tab' + (stage === id ? ' ecr-tab-active' : ''), onClick: () => setStage(id) }, label),
              ),
            ),
            items.length === 0
              ? h(
                  'div',
                  { className: 'ecr-card' },
                  h('strong', { style: { fontSize: 14 } }, 'No creatives in this view yet'),
                  h('p', { className: 'ecr-note' }, 'Generate stills or clips in Google Flow (or Google Vids), then ask Creative Director to ingest Downloads into creatives/drafts/.'),
                )
              : h(
                  'div',
                  { className: 'ecr-gallery' },
                  items.map((item) =>
                    h(
                      'div',
                      { key: item.relPath, className: 'ecr-asset' },
                      h(
                        'div',
                        { className: 'ecr-media-box' },
                        item.kind === 'video'
                          ? h('video', { src: item.mediaUrl, controls: true, preload: 'metadata' })
                          : item.kind === 'image'
                            ? h('img', { src: item.mediaUrl, alt: item.fileName, loading: 'lazy' })
                            : h('div', { className: 'ecr-note' }, item.fileName),
                      ),
                      h(
                        'div',
                        { className: 'ecr-asset-body' },
                        h(
                          'div',
                          { className: 'ecr-row' },
                          h('strong', { style: { fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 155 }, title: item.fileName }, item.fileName),
                          h('span', { className: 'ecr-pill' }, item.stage),
                        ),
                        item.note ? h('p', { className: 'ecr-note' }, 'Note: ' + item.note) : null,
                        h('input', {
                          className: 'ecr-input',
                          placeholder: 'Optional reroll or edit note...',
                          value: notes[item.relPath] || '',
                          onChange: (e) => setNotes({ ...notes, [item.relPath]: e.target.value }),
                        }),
                        h(
                          'div',
                          { className: 'ecr-btns' },
                          item.stage !== 'ready'
                            ? h('button', { type: 'button', className: 'ecr-btn ecr-btn-primary ecr-btn-sm', disabled: busy, onClick: () => review(item, 'approve') }, 'Approve')
                            : null,
                          item.stage !== 'reroll'
                            ? h('button', { type: 'button', className: 'ecr-btn ecr-btn-sm', disabled: busy, onClick: () => review(item, 'reroll') }, 'Reroll')
                            : null,
                          item.stage === 'ready'
                            ? h('button', { type: 'button', className: 'ecr-btn ecr-btn-sm', disabled: busy, onClick: () => review(item, 'launched') }, 'Mark Launched')
                            : null,
                          item.kind === 'video'
                            ? h('button', { type: 'button', className: 'ecr-btn ecr-btn-sm', disabled: busy, onClick: () => finishMeta(item) }, 'Finish 9:16')
                            : null,
                        ),
                      ),
                    ),
                  ),
                ),
          ),
        )
      }
    }

    function createCreativeSection(ctx) {
      return function CreativeSection(props) {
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

        const setEngine = async (patch) => {
          setBusy(true)
          try {
            const res = await ctx.connection.rpc.call('/ecom-creative', 'engine.configure', patch)
            if (res && res.ok) {
              setMsg('Updated Creative Engine preferences.')
              await refresh()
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

        const openStudio = () => {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(PANEL_STUDIO)
          }
          if (props && typeof props.close === 'function') {
            props.close()
          }
        }

        const browser = (status && status.browser) || {}
        const u0 = status && status.cooldowns && status.cooldowns.u0
        const ffmpeg = (status && status.ffmpeg) || {}
        const apiEngine = (status && status.apiEngine) || { activeEngine: 'google-flow', apiProvider: 'gemini', providers: [] }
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
              h('p', { className: 'ecr-sub' }, 'Switch between $0 Google Flow browser mode and API-credit fallback, plus FFmpeg 9:16 video mastering.'),
            ),
            h(
              'div',
              { className: 'ecr-btns' },
              h('button', { type: 'button', className: 'ecr-btn ecr-btn-primary', onClick: openStudio }, 'Open Creative Studio'),
              h('button', { type: 'button', className: 'ecr-btn', disabled: busy, onClick: refresh }, 'Refresh'),
            ),
          ),
          msg ? h('div', { className: 'ecr-msg' }, msg) : null,
          h(
            'div',
            { className: 'ecr-grid' },
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Persistent Browser'),
              h('div', { className: 'ecr-stat-val', style: { color: browser.running ? '#059669' : '#6b7280' } }, browser.running ? 'Connected (port ' + browser.port + ')' : 'Ready to launch (port ' + (browser.port || 9355) + ')'),
            ),
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Flow Pacing (u0)'),
              h('div', { className: 'ecr-stat-val' }, u0 ? (u0.allowed ? 'Ready' : 'Wait ' + u0.waitSeconds + 's') + ' (' + u0.batchClipsUsed + '/' + u0.batchCap + ' clips)' : 'Checking...'),
            ),
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'FFmpeg Mastering'),
              h('div', { className: 'ecr-stat-val', style: { color: ffmpeg.available ? '#059669' : '#b45309' } }, ffmpeg.available ? 'Ready (9:16 / 4:5 / 1:1)' : 'Not found in PATH'),
            ),
            h(
              'div',
              { className: 'ecr-stat' },
              h('div', { className: 'ecr-stat-label' }, 'Temp Upload Staging'),
              h('div', { className: 'ecr-stat-val' }, status && status.tempUploads ? status.tempUploads.stagedCount + ' staged file(s)' : '0 staged'),
            ),
          ),
          engines.map((eng) => {
            const isSelected = apiEngine.activeEngine === eng.id
            return h(
              'div',
              { key: eng.id, className: 'ecr-card' },
              h(
                'div',
                { className: 'ecr-row' },
                h('strong', { style: { fontSize: 14 } }, eng.name),
                h(
                  'div',
                  { className: 'ecr-btns' },
                  h('span', { className: 'ecr-pill' }, h('span', { className: 'ecr-dot', style: { background: isSelected ? '#10b981' : '#9ca3af' } }), isSelected ? 'Default' : 'Standby'),
                  !isSelected
                    ? h('button', { type: 'button', className: 'ecr-btn ecr-btn-sm', disabled: busy, onClick: () => setEngine({ activeEngine: eng.id }) }, 'Set Default')
                    : null,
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
                : h(
                    'div',
                    { className: 'ecr-btns' },
                    h(
                      'select',
                      {
                        className: 'ecr-select',
                        value: apiEngine.apiProvider || 'gemini',
                        onChange: (e) => setEngine({ apiProvider: e.target.value }),
                      },
                      (apiEngine.providers || []).map((p) =>
                        h('option', { key: p.id, value: p.id }, p.label + (p.configured ? ' (key ready)' : ' (missing ' + p.envKey + ')')),
                      ),
                    ),
                  ),
            )
          }),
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

      const CreativeStudioPage = createCreativeStudioPage(ctx)
      const CreativeSection = createCreativeSection(ctx)

      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_STUDIO }, CreativeStudioPage)),
        'ecom-creative: studio page',
      )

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
