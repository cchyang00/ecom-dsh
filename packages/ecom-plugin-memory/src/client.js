window.__ModuleLoader__.load({
  id: 'ecom-dsh-memory',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-memory'
    const STYLE_ID = 'ecom-dsh-memory-styles'

    const CSS = `
      .em-root {
        display: flex;
        flex-direction: column;
        gap: 14px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .em-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .em-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .em-sub {
        margin: 2px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .em-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .em-pill {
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
      .em-pill-toggle {
        cursor: pointer;
        background: var(--dsw-alias-bg-base, #ffffff);
      }
      .em-pill-on {
        color: var(--dsw-alias-state-success-primary, #059669);
        border-color: rgba(16,185,129,0.35);
        background: rgba(16,185,129,0.08);
      }
      .em-dot {
        width: 7px;
        height: 7px;
        border-radius: 999px;
        display: inline-block;
      }
      .em-seg {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        align-self: flex-start;
      }
      .em-seg-btn {
        border: none;
        background: transparent;
        color: var(--dsw-alias-label-secondary, #6b7280);
        padding: 6px 14px;
        border-radius: 9px;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .em-seg-active {
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      }
      .em-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 12px;
      }
      .em-card {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .em-card-head {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .em-card-title {
        font-size: 14px;
        font-weight: 650;
        margin: 0;
      }
      .em-meta {
        font-size: 12px;
        color: var(--dsw-alias-label-secondary, #6b7280);
        margin: 0;
        line-height: 1.4;
      }
      .em-meter-track {
        width: 100%;
        height: 6px;
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.16));
        overflow: hidden;
      }
      .em-meter-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.2s ease, background 0.2s ease;
      }
      .em-textarea, .em-input, .em-select {
        width: 100%;
        box-sizing: border-box;
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        border-radius: var(--dsw-radius-md, 10px);
        padding: 9px 11px;
        font-size: 12.5px;
        font-family: inherit;
        outline: none;
      }
      .em-textarea {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        line-height: 1.5;
        resize: vertical;
      }
      .em-textarea:focus, .em-input:focus, .em-select:focus {
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .em-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .em-btn {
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
      .em-btn:hover:not(:disabled) {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
      }
      .em-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .em-btn-primary {
        background: var(--dsw-alias-brand-primary, #4d6bfe);
        border-color: var(--dsw-alias-brand-primary, #4d6bfe);
        color: #ffffff;
      }
      .em-btn-primary:hover:not(:disabled) {
        opacity: 0.92;
        background: var(--dsw-alias-brand-primary, #4d6bfe);
      }
      .em-btn-danger {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220,38,38,0.25);
        background: transparent;
      }
      .em-banner {
        padding: 9px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        font-size: 12.5px;
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        background: var(--dsw-alias-bg-layer-2, #f3f4f6);
      }
      .em-banner-error {
        color: var(--dsw-alias-state-error-primary, #dc2626);
        border-color: rgba(220,38,38,0.28);
        background: rgba(220,38,38,0.06);
      }
      .em-banner-ok {
        color: var(--dsw-alias-state-success-primary, #059669);
        border-color: rgba(16,185,129,0.28);
        background: rgba(16,185,129,0.06);
      }
      .em-result {
        padding: 10px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .em-result-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 12px;
        font-weight: 600;
      }
      .em-fact-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--dsw-radius-md, 10px);
        background: var(--dsw-alias-bg-base, #ffffff);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        font-size: 12.5px;
      }
      .em-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        z-index: 10050;
      }
      .em-modal {
        width: min(680px, 100%);
        max-height: 82vh;
        background: var(--dsw-alias-bg-overlay, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.1));
        border-radius: var(--dsw-radius-xl, 14px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .em-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
      }
      .em-modal-body {
        padding: 16px 18px;
        overflow-y: auto;
      }
      .em-pre {
        margin: 0;
        white-space: pre-wrap;
        word-break: break-word;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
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

    function MemoryIcon(props) {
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
        h('path', { d: 'M9.5 3a3.5 3.5 0 0 0-3.2 2.1A3 3 0 0 0 4 8a3 3 0 0 0 .8 2A3.5 3.5 0 0 0 4 12.2a3.5 3.5 0 0 0 1.4 2.8A3 3 0 0 0 8 20a3 3 0 0 0 2.5-1.3V4.5A3.4 3.4 0 0 0 9.5 3Z' }),
        h('path', { d: 'M14.5 3a3.5 3.5 0 0 1 3.2 2.1A3 3 0 0 1 20 8a3 3 0 0 1-.8 2 3.5 3.5 0 0 1 .8 2.2 3.5 3.5 0 0 1-1.4 2.8A3 3 0 0 1 16 20a3 3 0 0 1-2.5-1.3V4.5A3.4 3.4 0 0 1 14.5 3Z' }),
      )
    }

    function meterColor(percent) {
      if (percent >= 95) return 'var(--dsw-alias-state-error-primary, #dc2626)'
      if (percent >= 75) return 'var(--dsw-alias-state-warn-primary, #d97706)'
      return 'var(--dsw-alias-brand-primary, #4d6bfe)'
    }

    function createMemorySection(ctx) {
      return function MemorySection() {
        const [data, setData] = React.useState(null)
        const [tab, setTab] = React.useState('global')
        const [selectedProject, setSelectedProject] = React.useState('')
        const [selectedBotId, setSelectedBotId] = React.useState('')
        const [knownBots, setKnownBots] = React.useState([])
        const [userText, setUserText] = React.useState('')
        const [memoryText, setMemoryText] = React.useState('')
        const [projectText, setProjectText] = React.useState('')
        const [botText, setBotText] = React.useState('')
        const [loading, setLoading] = React.useState(true)
        const [busy, setBusy] = React.useState('')
        const [error, setError] = React.useState('')
        const [notice, setNotice] = React.useState('')
        const [searchQuery, setSearchQuery] = React.useState('')
        const [searchScope, setSearchScope] = React.useState('all')
        const [searchResults, setSearchResults] = React.useState(null)
        const [factScope, setFactScope] = React.useState('global')
        const [factKey, setFactKey] = React.useState('')
        const [factValue, setFactValue] = React.useState('')
        const [factKind, setFactKind] = React.useState('lesson')
        const [skillModal, setSkillModal] = React.useState(null)

        const loadStatus = React.useCallback(async (projectSlug = null, botId = null) => {
          setLoading(true)
          try {
            const [res, botsRes] = await Promise.all([
              ctx.connection.rpc.call('/ecom-memory', 'status', {
                ...(projectSlug ? { projectSlug } : {}),
                ...(botId ? { botId } : {}),
              }),
              ctx.connection.rpc.call('/ecom-bots', 'list', {}).catch(() => null),
            ])
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load memory status')
            }
            const registryBots =
              botsRes && botsRes.ok && botsRes.value && Array.isArray(botsRes.value.bots)
                ? botsRes.value.bots.map((b) => ({ botId: b.id, name: b.name || b.id }))
                : []
            setKnownBots(registryBots)
            setData(res.value)
            setUserText((res.value.user && res.value.user.content) || '')
            setMemoryText((res.value.memory && res.value.memory.content) || '')
            if (res.value.activeProject) {
              setSelectedProject(res.value.activeProject.slug || '')
              setProjectText(res.value.activeProject.content || '')
            }
            if (res.value.activeBot) {
              setSelectedBotId(res.value.activeBot.botId || '')
              setBotText(res.value.activeBot.content || '')
            } else if (botId) {
              setSelectedBotId(botId)
              setBotText('')
            } else if (registryBots.length > 0 && !res.value.activeBot) {
              setSelectedBotId((prev) => prev || registryBots[0].botId)
              setBotText('')
            }
            setError('')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadStatus()
        }, [])

        const handleToggleAutoMemory = async () => {
          const current = Boolean(data && data.settings && data.settings.autoMemory)
          setBusy('toggle')
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-memory', 'setSettings', {
              autoMemory: !current,
              projectSlug: selectedProject || null,
              botId: selectedBotId || null,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to update setting')
            }
            setData((prev) => ({ ...(prev || {}), ...res.value.status }))
            setNotice(!current ? 'Auto-memory enabled. Bots learn automatically and save compaction checkpoints.' : 'Auto-memory paused.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const saveFile = async (target, content) => {
          setBusy('save-' + target)
          setError('')
          setNotice('')
          try {
            const matchedBot = mergedBots.find((b) => b.botId === selectedBotId)
            const res = await ctx.connection.rpc.call('/ecom-memory', 'saveFile', {
              target,
              content,
              ...(target === 'project' && selectedProject ? { projectSlug: selectedProject } : {}),
              ...(target === 'bot' && selectedBotId ? { botId: selectedBotId, botName: matchedBot ? matchedBot.name : selectedBotId } : {}),
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to save memory file')
            }
            setData((prev) => ({ ...(prev || {}), ...res.value.status }))
            setNotice(
              target === 'bot'
                ? 'Bot memory saved for ' + ((res.value.updated && res.value.updated.name) || selectedBotId) + '.'
                : target === 'project'
                  ? 'Project memory saved for ' + (res.value.updated.name || selectedProject) + '.'
                  : target.toUpperCase() + '.md saved.',
            )
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleSync = async () => {
          setBusy('sync')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-memory', 'syncSessions', {
              projectSlug: selectedProject || null,
              botId: selectedBotId || null,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to sync past chats')
            }
            setData((prev) => ({ ...(prev || {}), ...res.value.status }))
            const s = res.value.sync
            setNotice('Indexed ' + s.indexed + ' chat(s) (' + s.totalSessions + ' total, ' + s.totalMessages + ' messages).')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleSearch = async (e) => {
          if (e && e.preventDefault) e.preventDefault()
          if (!searchQuery.trim()) return
          setBusy('search')
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-memory', 'search', {
              query: searchQuery.trim(),
              scope: searchScope,
              limit: 12,
              ...(tab === 'project' && selectedProject ? { projectSlug: selectedProject } : {}),
              ...(tab === 'bot' && selectedBotId ? { botId: selectedBotId } : {}),
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Search failed')
            }
            setSearchResults(res.value)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleAddFact = async (e, overrideScope = null, overrideKind = null) => {
          if (e && e.preventDefault) e.preventDefault()
          if (!factKey.trim() || !factValue.trim()) return
          setBusy('fact')
          setError('')
          setNotice('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-memory', 'addFact', {
              scope: (overrideScope || factScope).trim() || 'global',
              key: factKey.trim(),
              value: factValue.trim(),
              kind: overrideKind || factKind || 'fact',
              projectSlug: selectedProject || null,
              botId: selectedBotId || null,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to save fact')
            }
            setFactKey('')
            setFactValue('')
            setData((prev) => ({ ...(prev || {}), ...res.value.status, facts: res.value.facts }))
            setNotice('Saved lesson.')
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const handleArchiveFact = async (id) => {
          setBusy('arch-' + id)
          setError('')
          try {
            const res = await ctx.connection.rpc.call('/ecom-memory', 'archiveFact', {
              id,
              projectSlug: selectedProject || null,
              botId: selectedBotId || null,
            })
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to archive fact')
            }
            setData((prev) => ({ ...(prev || {}), ...res.value.status, facts: res.value.facts }))
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy('')
          }
        }

        const openSkill = async () => {
          const res = await ctx.connection.rpc.call('/ecom-memory', 'skill', { slug: 'hermes-memory' })
          if (res && res.ok) setSkillModal(res.value)
        }

        const autoOn = data && data.settings ? Boolean(data.settings.autoMemory) : true
        const userLimit = (data && data.user && data.user.limit) || 1500
        const memLimit = (data && data.memory && data.memory.limit) || 2600
        const projLimit = (data && data.activeProject && data.activeProject.limit) || 2600
        const botLimit = (data && data.activeBot && data.activeBot.limit) || 3200
        const userPct = Math.min(100, Math.round((userText.length / userLimit) * 100))
        const memPct = Math.min(100, Math.round((memoryText.length / memLimit) * 100))
        const projPct = Math.min(100, Math.round((projectText.length / projLimit) * 100))
        const botPct = Math.min(100, Math.round((botText.length / botLimit) * 100))
        const stats = (data && data.stats) || { activeFacts: 0, indexedSessions: 0, indexedChunks: 0, botCheckpoints: 0 }
        const facts = (data && Array.isArray(data.facts) ? data.facts : []) || []
        const projects = (data && Array.isArray(data.projects) ? data.projects : []) || []
        const storedBots = (data && Array.isArray(data.bots) ? data.bots : []) || []
        const botMap = new Map()
        for (const b of storedBots) {
          botMap.set(b.botId, { botId: b.botId, name: b.name || b.botId, chars: b.chars || 0 })
        }
        for (const kb of knownBots) {
          if (!botMap.has(kb.botId)) {
            botMap.set(kb.botId, { botId: kb.botId, name: kb.name || kb.botId, chars: 0 })
          } else if (kb.name) {
            botMap.get(kb.botId).name = kb.name
          }
        }
        const mergedBots = [...botMap.values()].sort((a, b) => String(a.name).localeCompare(String(b.name)))
        const activeBotMeta = mergedBots.find((b) => b.botId === selectedBotId) || mergedBots[0] || null
        const botFacts = (data && Array.isArray(data.botFacts) ? data.botFacts : []) || []
        const botCheckpoints = (data && Array.isArray(data.botCheckpoints) ? data.botCheckpoints : []) || []
        const activeProj = (data && data.activeProject) || { name: 'workspace', cwd: '' }

        return h(
          'div',
          { className: 'em-root' },
          h(
            'div',
            { className: 'em-head' },
            h(
              'div',
              null,
              h('h2', { className: 'em-title' }, 'Memory'),
              h('p', { className: 'em-sub' }, 'Learns automatically during chats and saves compaction checkpoints so bots never lose context in forever chats.'),
            ),
            h(
              'div',
              { className: 'em-row' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-pill em-pill-toggle' + (autoOn ? ' em-pill-on' : ''),
                  disabled: busy === 'toggle',
                  onClick: handleToggleAutoMemory,
                  title: 'Toggle automatic memory learning during conversations',
                },
                h('span', { className: 'em-dot', style: { background: autoOn ? '#059669' : '#9ca3af' } }),
                'Auto-Memory: ' + (autoOn ? 'ON' : 'OFF'),
              ),
              h('button', { type: 'button', className: 'em-btn', onClick: openSkill }, 'Playbook'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'em-btn em-btn-primary',
                  disabled: busy === 'sync',
                  onClick: handleSync,
                },
                busy === 'sync' ? 'Syncing...' : 'Sync Chats',
              ),
            ),
          ),
          h(
            'div',
            { className: 'em-stats' },
            h('span', { className: 'em-pill em-pill-on' }, 'Compaction-Proof'),
            h('span', { className: 'em-pill' }, 'Global ' + (userText.length + memoryText.length) + ' / ' + (userLimit + memLimit)),
            h('span', { className: 'em-pill' }, projects.length + ' Project' + (projects.length === 1 ? '' : 's')),
            h('span', { className: 'em-pill' }, mergedBots.length + ' Bot' + (mergedBots.length === 1 ? '' : 's')),
            h('span', { className: 'em-pill' }, stats.indexedSessions + ' Indexed Chats'),
            h('span', { className: 'em-pill' }, stats.activeFacts + ' Facts'),
            h('span', { className: 'em-pill' }, (stats.botCheckpoints || 0) + ' Checkpoints'),
          ),
          h(
            'div',
            { className: 'em-seg' },
            h(
              'button',
              {
                type: 'button',
                className: 'em-seg-btn' + (tab === 'global' ? ' em-seg-active' : ''),
                onClick: () => setTab('global'),
              },
              'Global Basic',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'em-seg-btn' + (tab === 'project' ? ' em-seg-active' : ''),
                onClick: () => setTab('project'),
              },
              'Project Memory (' + activeProj.name + ')',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'em-seg-btn' + (tab === 'bot' ? ' em-seg-active' : ''),
                onClick: () => {
                  setTab('bot')
                  const targetId = selectedBotId || (mergedBots[0] && mergedBots[0].botId) || ''
                  if (targetId) void loadStatus(selectedProject || null, targetId)
                },
              },
              'Bot Memory' + (mergedBots.length > 0 ? ' (' + mergedBots.length + ')' : ''),
            ),
          ),
          error ? h('div', { className: 'em-banner em-banner-error' }, error) : null,
          notice ? h('div', { className: 'em-banner em-banner-ok' }, notice) : null,
          loading
            ? h('div', { className: 'em-card' }, h('p', { className: 'em-meta' }, 'Loading memory...'))
            : tab === 'global'
              ? h(
                  'div',
                  { className: 'em-grid' },
                  h(
                    'div',
                    { className: 'em-card' },
                    h(
                      'div',
                      { className: 'em-card-head' },
                      h('h3', { className: 'em-card-title' }, 'Your Preferences'),
                      h('span', { className: 'em-meta', style: { whiteSpace: 'nowrap', flexShrink: 0 } }, userText.length + ' / ' + userLimit + ' chars'),
                    ),
                    h(
                      'div',
                      { className: 'em-meter-track' },
                      h('div', {
                        className: 'em-meter-fill',
                        style: { width: userPct + '%', background: meterColor(userPct) },
                      }),
                    ),
                    h('textarea', {
                      className: 'em-textarea',
                      rows: 6,
                      placeholder: '- Keep replies short and direct.\n- No em dashes.',
                      value: userText,
                      onChange: (e) => setUserText(e.target.value),
                    }),
                    h(
                      'div',
                      { className: 'em-row', style: { justifyContent: 'space-between' } },
                      h('span', { className: 'em-meta' }, 'Applies across all projects.'),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'em-btn em-btn-primary',
                          disabled: busy === 'save-user' || userText.length > userLimit,
                          onClick: () => saveFile('user', userText),
                        },
                        busy === 'save-user' ? 'Saving...' : 'Save Preferences',
                      ),
                    ),
                  ),
                  h(
                    'div',
                    { className: 'em-card' },
                    h(
                      'div',
                      { className: 'em-card-head' },
                      h('h3', { className: 'em-card-title' }, 'Shared Facts'),
                      h('span', { className: 'em-meta', style: { whiteSpace: 'nowrap', flexShrink: 0 } }, memoryText.length + ' / ' + memLimit + ' chars'),
                    ),
                    h(
                      'div',
                      { className: 'em-meter-track' },
                      h('div', {
                        className: 'em-meter-fill',
                        style: { width: memPct + '%', background: meterColor(memPct) },
                      }),
                    ),
                    h('textarea', {
                      className: 'em-textarea',
                      rows: 6,
                      placeholder: '- Composio uses 1-click OAuth.\n- Verify changes with pnpm run verify.',
                      value: memoryText,
                      onChange: (e) => setMemoryText(e.target.value),
                    }),
                    h(
                      'div',
                      { className: 'em-row', style: { justifyContent: 'space-between' } },
                      h('span', { className: 'em-meta' }, 'Blocks secrets automatically.'),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'em-btn em-btn-primary',
                          disabled: busy === 'save-memory' || memoryText.length > memLimit,
                          onClick: () => saveFile('memory', memoryText),
                        },
                        busy === 'save-memory' ? 'Saving...' : 'Save Shared Facts',
                      ),
                    ),
                  ),
                )
              : tab === 'project'
                ? h(
                  'div',
                  { className: 'em-card' },
                  h(
                    'div',
                    { className: 'em-card-head' },
                    h(
                      'div',
                      null,
                      h('h3', { className: 'em-card-title' }, 'Project Memory: ' + activeProj.name),
                      activeProj.cwd ? h('p', { className: 'em-meta' }, activeProj.cwd) : null,
                    ),
                    projects.length > 0
                      ? h(
                          'select',
                          {
                            className: 'em-select',
                            style: { width: 220 },
                            value: selectedProject,
                            onChange: (e) => loadStatus(e.target.value),
                          },
                          projects.map((p) =>
                            h('option', { key: p.slug, value: p.slug }, p.name + ' (' + p.chars + ' chars)'),
                          ),
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'em-card-head' },
                    h('span', { className: 'em-meta' }, 'Only loaded when chatting inside this project folder.'),
                    h('span', { className: 'em-meta', style: { whiteSpace: 'nowrap', flexShrink: 0 } }, projectText.length + ' / ' + projLimit + ' chars'),
                  ),
                  h(
                    'div',
                    { className: 'em-meter-track' },
                    h('div', {
                      className: 'em-meter-fill',
                      style: { width: projPct + '%', background: meterColor(projPct) },
                    }),
                  ),
                  h('textarea', {
                    className: 'em-textarea',
                    rows: 7,
                    placeholder: '- Architecture decisions for this repo\n- Naming rules and project goals',
                    value: projectText,
                    onChange: (e) => setProjectText(e.target.value),
                  }),
                  h(
                    'div',
                    { className: 'em-row', style: { justifyContent: 'space-between' } },
                    h('span', { className: 'em-meta' }, 'Updated automatically as you work in this folder.'),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'em-btn em-btn-primary',
                        disabled: busy === 'save-project' || projectText.length > projLimit,
                        onClick: () => saveFile('project', projectText),
                      },
                      busy === 'save-project' ? 'Saving...' : 'Save Project Memory',
                    ),
                  ),
                )
                : null,
          tab === 'bot'
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
                h(
                  'div',
                  { className: 'em-card' },
                  h(
                    'div',
                    { className: 'em-card-head' },
                    h(
                      'div',
                      null,
                      h('h3', { className: 'em-card-title' }, 'Bot Brain: ' + (activeBotMeta ? activeBotMeta.name : 'Select a bot')),
                      h('p', { className: 'em-meta' }, 'Loaded into every chat and subagent run for this bot. Survives unlimited compactions.'),
                    ),
                    mergedBots.length > 0
                      ? h(
                          'select',
                          {
                            className: 'em-select',
                            style: { width: 220, flexShrink: 0 },
                            value: selectedBotId || (mergedBots[0] && mergedBots[0].botId) || '',
                            onChange: (e) => loadStatus(selectedProject || null, e.target.value),
                          },
                          mergedBots.map((b) =>
                            h('option', { key: b.botId, value: b.botId }, b.name + (b.chars ? ' (' + b.chars + ' chars)' : '')),
                          ),
                        )
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'em-card-head' },
                    h('span', { className: 'em-meta' }, 'Proven steps, mistakes to avoid, and current forever-chat goals.'),
                    h('span', { className: 'em-meta', style: { whiteSpace: 'nowrap', flexShrink: 0 } }, botText.length + ' / ' + botLimit + ' chars'),
                  ),
                  h(
                    'div',
                    { className: 'em-meter-track' },
                    h('div', {
                      className: 'em-meter-fill',
                      style: { width: botPct + '%', background: meterColor(botPct) },
                    }),
                  ),
                  h('textarea', {
                    className: 'em-textarea',
                    rows: 6,
                    placeholder: '- Proven workflow steps for this bot\n- Mistakes to avoid\n- Current forever-chat goals',
                    value: botText,
                    onChange: (e) => setBotText(e.target.value),
                  }),
                  h(
                    'div',
                    { className: 'em-row', style: { justifyContent: 'space-between' } },
                    h('span', { className: 'em-meta' }, 'Updates automatically after corrections, tool errors, and compactions.'),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'em-btn em-btn-primary',
                        disabled: busy === 'save-bot' || !selectedBotId || botText.length > botLimit,
                        onClick: () => saveFile('bot', botText),
                      },
                      busy === 'save-bot' ? 'Saving...' : 'Save Bot Memory',
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'em-card' },
                  h('h3', { className: 'em-card-title' }, 'Learned Lessons & Rules'),
                  h(
                    'form',
                    {
                      className: 'em-row',
                      style: { flexWrap: 'nowrap' },
                      onSubmit: (e) => handleAddFact(e, 'bot:' + (selectedBotId || 'global'), factKind),
                    },
                    h(
                      'select',
                      {
                        className: 'em-select',
                        style: { width: 120, flexShrink: 0 },
                        value: factKind,
                        onChange: (e) => setFactKind(e.target.value),
                      },
                      h('option', { value: 'lesson' }, 'Lesson'),
                      h('option', { value: 'playbook' }, 'Playbook'),
                      h('option', { value: 'mistake' }, 'Mistake'),
                      h('option', { value: 'decision' }, 'Decision'),
                      h('option', { value: 'state' }, 'Goal/State'),
                    ),
                    h('input', {
                      className: 'em-input',
                      style: { width: 150, flexShrink: 0 },
                      placeholder: 'topic key',
                      value: factKey,
                      onChange: (e) => setFactKey(e.target.value),
                    }),
                    h('input', {
                      className: 'em-input',
                      placeholder: 'durable lesson or rule (no secrets)',
                      value: factValue,
                      onChange: (e) => setFactValue(e.target.value),
                    }),
                    h(
                      'button',
                      { type: 'submit', className: 'em-btn', style: { flexShrink: 0 }, disabled: busy === 'fact' || !selectedBotId },
                      'Save',
                    ),
                  ),
                  botFacts.length === 0
                    ? h('p', { className: 'em-meta' }, 'No bot-specific lessons saved yet. They capture automatically as this bot works.')
                    : h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        botFacts.map((f) =>
                          h(
                            'div',
                            { key: f.id, className: 'em-fact-row' },
                            h(
                              'div',
                              null,
                              h('strong', null, '[' + (f.kind || 'fact') + '] ' + f.key + ': '),
                              h('span', null, f.value),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'em-btn em-btn-danger',
                                style: { padding: '3px 8px', fontSize: 11.5 },
                                disabled: busy === 'arch-' + f.id,
                                onClick: () => handleArchiveFact(f.id),
                              },
                              'Archive',
                            ),
                          ),
                        ),
                      ),
                ),
                h(
                  'div',
                  { className: 'em-card' },
                  h('h3', { className: 'em-card-title' }, 'Compaction Checkpoints'),
                  botCheckpoints.length === 0
                    ? h('p', { className: 'em-meta' }, 'No compaction checkpoints yet. They save automatically whenever this bot compacts at 350k tokens.')
                    : h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
                        botCheckpoints.map((cp) =>
                          h(
                            'div',
                            { key: cp.id, className: 'em-result' },
                            h(
                              'div',
                              { className: 'em-result-head' },
                              h('span', null, 'Chapter · ' + String(cp.createdAt || '').slice(0, 10)),
                              cp.tokenCount ? h('span', { className: 'em-pill' }, '~' + Math.round(cp.tokenCount / 1000) + 'k tokens saved') : null,
                            ),
                            h('div', { className: 'em-meta' }, String(cp.summary || '').slice(0, 420) + (String(cp.summary || '').length > 420 ? '...' : '')),
                          ),
                        ),
                      ),
                ),
              )
            : null,
          h(
            'div',
            { className: 'em-card' },
            h('h3', { className: 'em-card-title' }, tab === 'bot' ? 'Search This Bot Memory & Checkpoints' : tab === 'project' ? 'Search This Project & Facts' : 'Search Past Chats, Checkpoints & Facts'),
            h(
              'form',
              { className: 'em-row', onSubmit: handleSearch, style: { flexWrap: 'nowrap' } },
              h('input', {
                className: 'em-input',
                placeholder: 'Search earlier conversations, compaction chapters, or saved facts...',
                value: searchQuery,
                onChange: (e) => setSearchQuery(e.target.value),
              }),
              h(
                'select',
                {
                  className: 'em-select',
                  style: { width: 135, flexShrink: 0 },
                  value: searchScope,
                  onChange: (e) => setSearchScope(e.target.value),
                },
                h('option', { value: 'all' }, 'All'),
                h('option', { value: 'sessions' }, 'Past Chats'),
                h('option', { value: 'checkpoints' }, 'Checkpoints'),
                h('option', { value: 'facts' }, 'Facts'),
              ),
              h(
                'button',
                {
                  type: 'submit',
                  className: 'em-btn em-btn-primary',
                  style: { flexShrink: 0 },
                  disabled: busy === 'search',
                },
                busy === 'search' ? 'Searching...' : 'Search',
              ),
            ),
            searchResults
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
                  (!searchResults.facts || searchResults.facts.length === 0) &&
                    (!searchResults.checkpoints || searchResults.checkpoints.length === 0) &&
                    (!searchResults.sessions || searchResults.sessions.length === 0)
                    ? h('p', { className: 'em-meta' }, 'No matches found for "' + searchResults.query + '".')
                    : null,
                  (searchResults.facts || []).map((f) =>
                    h(
                      'div',
                      { key: 'fact-' + f.id, className: 'em-result' },
                      h(
                        'div',
                        { className: 'em-result-head' },
                        h('span', null, f.key),
                        h('span', { className: 'em-pill' }, (f.kind || 'fact') + ' · ' + f.scope),
                      ),
                      h('div', { className: 'em-meta' }, f.value),
                    ),
                  ),
                  (searchResults.checkpoints || []).map((cp) =>
                    h(
                      'div',
                      { key: 'cp-' + cp.id, className: 'em-result' },
                      h(
                        'div',
                        { className: 'em-result-head' },
                        h('span', null, 'Checkpoint · ' + cp.botId),
                        h('span', { className: 'em-pill' }, String(cp.createdAt || '').slice(0, 10)),
                      ),
                      h('div', { className: 'em-meta' }, cp.snippet),
                    ),
                  ),
                  (searchResults.sessions || []).map((s, idx) =>
                    h(
                      'div',
                      { key: 'sess-' + idx + '-' + s.sessionId, className: 'em-result' },
                      h(
                        'div',
                        { className: 'em-result-head' },
                        h('span', null, s.title || s.sessionId),
                        h('span', { className: 'em-pill' }, s.role + (s.presetId ? ' · ' + s.presetId : '')),
                      ),
                      h('div', { className: 'em-meta' }, s.snippet),
                    ),
                  ),
                )
              : null,
          ),
          h(
            'div',
            { className: 'em-card' },
            h('h3', { className: 'em-card-title' }, 'Active Facts Ledger'),
            h(
              'form',
              { className: 'em-row', onSubmit: handleAddFact, style: { flexWrap: 'nowrap' } },
              h('input', {
                className: 'em-input',
                style: { width: 120, flexShrink: 0 },
                placeholder: 'scope',
                value: factScope,
                onChange: (e) => setFactScope(e.target.value),
              }),
              h('input', {
                className: 'em-input',
                style: { width: 160, flexShrink: 0 },
                placeholder: 'fact key',
                value: factKey,
                onChange: (e) => setFactKey(e.target.value),
              }),
              h('input', {
                className: 'em-input',
                placeholder: 'concise value (no secrets)',
                value: factValue,
                onChange: (e) => setFactValue(e.target.value),
              }),
              h(
                'button',
                { type: 'submit', className: 'em-btn', style: { flexShrink: 0 }, disabled: busy === 'fact' },
                'Add',
              ),
            ),
            facts.length === 0
              ? h('p', { className: 'em-meta' }, 'No structured facts saved yet.')
              : h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                  facts.map((f) =>
                    h(
                      'div',
                      { key: f.id, className: 'em-fact-row' },
                      h(
                        'div',
                        null,
                        h('strong', null, '[' + f.scope + '] ' + f.key + ': '),
                        h('span', null, f.value),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'em-btn em-btn-danger',
                          style: { padding: '3px 8px', fontSize: 11.5 },
                          disabled: busy === 'arch-' + f.id,
                          onClick: () => handleArchiveFact(f.id),
                        },
                        'Archive',
                      ),
                    ),
                  ),
                ),
          ),
          skillModal
            ? h(
                'div',
                { className: 'em-backdrop', onClick: () => setSkillModal(null) },
                h(
                  'div',
                  { className: 'em-modal', onClick: (e) => e.stopPropagation() },
                  h(
                    'div',
                    { className: 'em-modal-head' },
                    h('h3', { className: 'em-card-title' }, skillModal.name),
                    h('button', { type: 'button', className: 'em-btn', onClick: () => setSkillModal(null) }, 'Close'),
                  ),
                  h('div', { className: 'em-modal-body' }, h('pre', { className: 'em-pre' }, skillModal.content)),
                ),
              )
            : null,
        )
      }
    }

    const inject = ['slots', 'connection']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-memory: styles')
      } else {
        ensureStyles()
      }

      const MemorySection = createMemorySection(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 26,
                label: () => 'Memory',
              },
              MemorySection,
            ),
          ),
        'ecom-memory: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              MemoryIcon,
            ),
          ),
        'ecom-memory: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
