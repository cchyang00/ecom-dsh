window.__ModuleLoader__.load({
  id: 'ecom-dsh-bots',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'ecom-bots'
    const STYLE_ID = 'ecom-dsh-bots-styles'

    const PRESET_TOOLKITS = [
      {
        id: 'composio',
        label: 'Connected Apps',
        shortDesc: 'Gmail, Drive, Shopify, Notion, and saved skills',
        kind: 'mcp',
        mcpServer: 'composio',
        tools: ['mcp__composio__load_tools', 'composio_status', 'composio_reconnect'],
        description: 'Connects 500+ apps and pulls saved skills from Composio once',
      },
      {
        id: 'persistent-browser',
        label: 'Web Browser',
        shortDesc: 'Searches live sites and stays signed in for you',
        kind: 'cli',
        tools: ['browser_ensure', 'browser_status', 'browser_open_setup', 'agent-browser --cdp 9355'],
        description: 'Dedicated persistent Chrome profile for live web research',
      },
      {
        id: 'computer-use',
        label: 'Screen Control',
        shortDesc: 'Clicks and reads desktop windows when needed',
        kind: 'tool',
        tools: ['cua_run_code', 'computer_use_status'],
        description: 'Controls desktop windows with live previews and steering',
      },
      {
        id: 'filesystem',
        label: 'Files & Docs',
        shortDesc: 'Reads and writes notes, briefs, and project files',
        kind: 'tool',
        tools: ['read', 'write', 'edit', 'search'],
        description: 'Reads and edits files in your active workspace',
      },
      {
        id: 'shell',
        label: 'Run Checks',
        shortDesc: 'Runs scripts and verifies saved work automatically',
        kind: 'cli',
        tools: ['pnpm run verify', 'pnpm run plugins'],
        description: 'Executes commands and validation checks',
      },
      {
        id: 'ecom-bots',
        label: 'Team Up with Bots',
        shortDesc: 'Calls other bots to work side by side on big tasks',
        kind: 'tool',
        tools: ['bot_list', 'bot_inspect', 'bot_run', 'bot_team_run', 'bot_create'],
        description: 'Coordinates teammate bots simultaneously in parallel',
      },
    ]

    const ROLE_TEMPLATES = [
      {
        id: 'researcher',
        label: 'Research Scout',
        shortDesc: 'Finds facts, trends, and competitor proof',
        name: 'Research Scout',
        tagline: 'Finds real proof, trends, and competitor insights with sources',
        avatar: 'preset:researcher',
        accent: '#0284c7',
        toolkits: ['composio', 'persistent-browser', 'filesystem', 'ecom-bots'],
        toneId: 'direct',
        permMode: 'read-only',
        workflow: '1. Clarify the exact question and scope.\n2. Pull live proof from web pages and connected apps.\n3. Separate verified facts from assumptions with source links.\n4. Save a clean, scannable brief inside the workspace.',
      },
      {
        id: 'writer',
        label: 'Copywriter',
        shortDesc: 'Writes sharp hooks, ads, emails, and scripts',
        name: 'Creative Writer',
        tagline: 'Turns rough ideas into clear, persuasive hooks and drafts',
        avatar: 'preset:writer',
        accent: '#7c3aed',
        toolkits: ['composio', 'filesystem', 'ecom-bots'],
        toneId: 'friendly',
        permMode: 'workspace-write',
        workflow: '1. Gather the audience, offer, and real proof points first.\n2. Draft 3 distinct angles before polishing the winner.\n3. Strip fluff, hype, and placeholders.\n4. Save final copy cleanly to the workspace.',
      },
      {
        id: 'strategist',
        label: 'Growth Strategist',
        shortDesc: 'Plans launches, offers, and next moves',
        name: 'Growth Strategist',
        tagline: 'Turns numbers and research into crisp action plans',
        avatar: 'preset:strategist',
        accent: '#d97706',
        toolkits: ['composio', 'persistent-browser', 'filesystem', 'ecom-bots'],
        toneId: 'coach',
        permMode: 'read-only',
        workflow: '1. Audit current data and constraints before recommending.\n2. Rank ideas by impact vs. speed.\n3. Surface the exact risks and decision gates.\n4. Deliver a short step-by-step plan ready to execute.',
      },
      {
        id: 'operator',
        label: 'Ops Helper',
        shortDesc: 'Checks files, tickets, and daily checklists',
        name: 'Ops Helper',
        tagline: 'Keeps checklists, files, and daily workflows clean and verified',
        avatar: 'preset:operator',
        accent: '#059669',
        toolkits: ['composio', 'filesystem', 'shell', 'ecom-bots'],
        toneId: 'direct',
        permMode: 'workspace-write',
        workflow: '1. Read the current state and confirm what needs action.\n2. Execute safe checks and updates carefully.\n3. Pause and ask before any risky or external change.\n4. Verify outputs and report what changed in 2 lines.',
      },
      {
        id: 'builder',
        label: 'Builder',
        shortDesc: 'Ships tools, workflows, and automations',
        name: 'Tool Builder',
        tagline: 'Builds clean automations, workflows, and verified setups',
        avatar: 'preset:builder',
        accent: '#6366f1',
        toolkits: ['composio', 'filesystem', 'shell', 'ecom-bots'],
        toneId: 'friendly',
        permMode: 'workspace-write',
        workflow: '1. Read existing files and constraints first.\n2. Build the smallest clean solution that works.\n3. Run real checks to verify everything passes.\n4. Summarize results clearly.',
      },
      {
        id: 'blank',
        label: 'Start Blank',
        shortDesc: 'Custom name, tone, and powers from scratch',
        name: '',
        tagline: '',
        avatar: 'preset:assistant',
        accent: '#e11d48',
        toolkits: ['composio', 'filesystem', 'ecom-bots'],
        toneId: 'friendly',
        permMode: 'workspace-write',
        workflow: '',
      },
    ]

    const TONE_PRESETS = [
      {
        id: 'friendly',
        label: 'Short & Friendly',
        text: 'Short, friendly plain English. Zero jargon, zero walls of text, and never use em dashes or en dashes.',
      },
      {
        id: 'direct',
        label: 'Sharp & Direct',
        text: 'Ultra concise, bulleted, and fact-first. Lead with the answer, link sources, and skip filler.',
      },
      {
        id: 'coach',
        label: 'Thoughtful Coach',
        text: 'Clear and structured. Explain trade-offs simply, ask smart follow-ups, and give concrete next steps.',
      },
      {
        id: 'custom',
        label: 'Custom',
        text: '',
      },
    ]

    const ACCENT_PRESETS = ['#6366f1', '#0284c7', '#059669', '#d97706', '#e11d48', '#7c3aed']

    const SAFETY_OPTIONS = [
      {
        id: 'read-only',
        label: 'Read Only',
        desc: 'Reads and plans only. Never edits files or sends anything.',
        color: '#059669',
      },
      {
        id: 'workspace-write',
        label: 'Workspace Write',
        desc: 'Saves drafts and edits project files. Asks before risky actions.',
        color: '#4d6bfe',
      },
      {
        id: 'full-with-confirm',
        label: 'Full + Ask First',
        desc: 'Uses all enabled tools and pauses before live or paid actions.',
        color: '#d97706',
      },
    ]

    const GRILL_ME_PROMPT =
      'Let us build a new specialist bot together. Run the fast 5-question Grill Me interview (role and name, pull Composio skills once, how it works and toolkits, how it talks, and permission rules) and build the bot for me.'

    const WORKFLOW_CREATOR_PROMPT =
      'Let us design a multi-bot workflow together using the workflow-creator skill. Run the fast 4-question interview (outcome and trigger, which bots run together in parallel, which tools and browser or screen actions are needed, and checks or approval pause points) and save the workflow blueprint for me.'

    const WORKER_TOOL_NAMES = [
      'read',
      'read_file',
      'write',
      'write_file',
      'edit',
      'edit_file',
      'apply_patch',
      'bash',
      'pwsh',
      'grep',
      'glob',
      'find',
      'ls',
      'list_dir',
      'web_search',
      'web_fetch',
      'skill',
      'todo_write',
      'subagent',
      'subagent_fork',
      'subagent_control',
      'run_code',
      'bot_list',
      'bot_inspect',
      'bot_run',
      'bot_team_run',
      'bot_create',
      'bot_update',
      'bot_validate',
      'bot_set_avatar',
      'workflow_list',
      'workflow_inspect',
      'workflow_compile',
      'workflow_save',
      'memory_read',
      'memory_write',
      'memory_search',
      'composio_status',
      'composio_reconnect',
      'mcp__composio__load_tools',
      'mcp__composio__COMPOSIO_SEARCH_TOOLS',
      'mcp__composio__COMPOSIO_MULTI_EXECUTE_TOOL',
      'mcp__composio__COMPOSIO_MANAGE_CONNECTIONS',
      'mcp__composio__COMPOSIO_SEARCH_SKILLS',
      'mcp__composio__COMPOSIO_USE_SKILL',
      'mcp__composio__COMPOSIO_GET_TOOL_SCHEMAS',
      'mcp__composio__COMPOSIO_WAIT_FOR_CONNECTIONS',
      'browser_ensure',
      'browser_status',
      'browser_open_setup',
      'cua_run_code',
      'computer_use_status',
    ]

    let cachedBotsList = []
    const cacheListeners = new Set()
    let activeBotIdCache = ''
    const activeBotListeners = new Set()
    let pendingAutoPrompt = null
    let pendingOpenCreate = false
    const openCreateListeners = new Set()
    let inFlightBotsLoad = null

    function setBotsCache(list) {
      cachedBotsList = Array.isArray(list) ? list : []
      for (const fn of cacheListeners) {
        try { fn(cachedBotsList) } catch { /* ignore */ }
      }
    }

    function subscribeBotsCache(fn) {
      cacheListeners.add(fn)
      return () => cacheListeners.delete(fn)
    }

    function setActiveBotId(botId) {
      const next = String(botId || '')
      if (activeBotIdCache === next) return
      activeBotIdCache = next
      for (const fn of activeBotListeners) {
        try { fn(activeBotIdCache) } catch { /* ignore */ }
      }
    }

    function subscribeActiveBotId(fn) {
      activeBotListeners.add(fn)
      return () => activeBotListeners.delete(fn)
    }

    function requestOpenCreateModal(ctx) {
      pendingOpenCreate = true
      const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
      if (layout && typeof layout.selectPanel === 'function') {
        layout.selectPanel(PANEL_ID)
      }
      for (const fn of openCreateListeners) {
        try { fn() } catch { /* ignore */ }
      }
    }

    function consumePendingOpenCreate() {
      if (!pendingOpenCreate) return false
      pendingOpenCreate = false
      return true
    }

    function subscribeOpenCreate(fn) {
      openCreateListeners.add(fn)
      return () => openCreateListeners.delete(fn)
    }

    function ensureBotsLoaded(ctx, { force = false } = {}) {
      if (!force && cachedBotsList.length > 0) return Promise.resolve(cachedBotsList)
      if (inFlightBotsLoad) return inFlightBotsLoad
      inFlightBotsLoad = ctx.connection.rpc
        .call('/ecom-bots', 'list', {})
        .then((res) => {
          if (res && res.ok && Array.isArray(res.value.bots)) {
            setBotsCache(res.value.bots)
          }
          return cachedBotsList
        })
        .catch(() => cachedBotsList)
        .finally(() => {
          inFlightBotsLoad = null
        })
      return inFlightBotsLoad
    }

    const CSS = `
/* Keep the left sidebar pure work: hide DSH's top panel nav rows and redundant big New Session box. */
[data-sidebar-scrollport] > nav {
  display: none !important;
}
[data-slot='sidebar.session.action'] {
  display: block !important;
  width: 100% !important;
  min-width: 0 !important;
  flex: 1 1 100% !important;
}
[data-slot-children='sidebar.session.action'] {
  display: none !important;
}
/* Calm down secondary workspace toolbar icons until hover. */
[data-sidebar-scrollport] button[aria-label='Search sessions'],
[data-sidebar-scrollport] button[aria-label='View options'],
[data-sidebar-scrollport] button[aria-label='Add workspace'] {
  opacity: 0.55;
  transition: opacity 0.14s ease;
}
[data-sidebar-scrollport] button[aria-label='Search sessions']:hover,
[data-sidebar-scrollport] button[aria-label='View options']:hover,
[data-sidebar-scrollport] button[aria-label='Add workspace']:hover {
  opacity: 1;
}
/* Single-row bottom footer combining Manage and More neatly side by side. */
[class*='_footArea']:has([data-slot='sidebar.footer.action']) {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 4px !important;
  padding: 6px 8px 8px !important;
}
[class*='_footArea']:has([data-slot='sidebar.footer.action']) > [class*='_footerActions'] {
  flex: 0 0 auto !important;
  width: auto !important;
  min-width: 0 !important;
}
[class*='_footArea']:has([data-slot='sidebar.footer.action']) > [class*='_settingsArea'] {
  flex: 0 0 auto !important;
  width: auto !important;
  min-width: 0 !important;
}
[class*='_collapsed'] [class*='_footArea']:has([data-slot='sidebar.footer.action']) {
  flex-direction: column !important;
  justify-content: center !important;
  padding: 6px 4px 8px !important;
}
.eb-side-root {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow: hidden;
}
.eb-side-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 2px 0 10px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.eb-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 2px 4px 3px 8px;
  width: 100%;
  box-sizing: border-box;
}
.eb-side-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}
.eb-side-plus {
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-size: 16px;
  font-weight: 500;
  line-height: 1;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.eb-side-plus:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-side-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 240px;
  overflow-y: auto;
}
.eb-side-bot {
  width: 100%;
  height: 36px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 8px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s ease;
  box-sizing: border-box;
}
.eb-side-bot:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-side-bot-active {
  background: rgba(77, 107, 254, 0.09);
}
.eb-side-bot-name {
  font-size: 13px;
  font-weight: 550;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  flex: 1;
}
.eb-side-bot-sub {
  font-size: 11.5px;
  line-height: 1.25;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.eb-side-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}
.eb-rail-bot {
  padding: 0;
  border: 2px solid transparent;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  line-height: 0;
}
.eb-rail-bot-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-row-avatar {
  width: 18px;
  height: 18px;
  border-radius: 6px;
  object-fit: cover;
  vertical-align: middle;
  margin-right: 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.eb-more-wrap {
  position: relative;
  width: auto;
}
.eb-more-btn {
  width: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12.5px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  box-sizing: border-box;
  white-space: nowrap;
}
.eb-more-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-more-btn-rail {
  width: 34px;
  height: 34px;
  justify-content: center;
  padding: 0;
}
.eb-more-menu {
  position: fixed;
  z-index: 12000;
  min-width: 215px;
  padding: 6px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #ffffff));
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.eb-more-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  padding: 8px 10px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  text-align: left;
  font-family: inherit;
  cursor: pointer;
}
.eb-more-item:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.09));
}
.eb-more-item-title {
  font-size: 13px;
  font-weight: 600;
}
.eb-more-item-desc {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}

/* Adorable animated kawaii GrokBot mascots */
.eb-mascot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 3px 10px rgba(30, 27, 46, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.72);
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.22s ease;
  will-change: transform;
}
.eb-mascot-compact {
  box-shadow: 0 1px 3px rgba(30, 27, 46, 0.1);
}
.eb-mascot svg {
  width: 100%;
  height: 100%;
  display: block;
}
.eb-mascot-body {
  transform-origin: 50px 76px;
  animation: eb-mascot-float 3.6s ease-in-out infinite;
}
.eb-mascot-acc {
  transform-origin: 50px 28px;
  animation: eb-mascot-acc 3.4s ease-in-out infinite;
}
.eb-mascot-eyes-open {
  transform-origin: 50px 55px;
  animation: eb-mascot-blink 4.8s ease-in-out infinite;
  transition: opacity 0.16s ease;
}
.eb-mascot-eyes-happy {
  opacity: 0;
  transition: opacity 0.16s ease;
}
.eb-mascot-cheeks {
  opacity: 0.72;
  transition: opacity 0.18s ease, transform 0.18s ease;
  transform-origin: 50px 63px;
}
.eb-mascot-sparkles {
  opacity: 0;
  transform-origin: 50px 30px;
  transform: scale(0.7);
  transition: opacity 0.2s ease, transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.eb-mascot:hover,
.eb-side-bot:hover .eb-mascot,
.eb-card:hover .eb-mascot,
.eb-avatar-opt:hover .eb-mascot,
.eb-dock-card:hover .eb-mascot {
  transform: translateY(-2px) rotate(-3deg) scale(1.06);
  box-shadow: 0 8px 20px rgba(30, 27, 46, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.85);
}
.eb-mascot:hover .eb-mascot-eyes-open,
.eb-side-bot:hover .eb-mascot-eyes-open,
.eb-card:hover .eb-mascot-eyes-open,
.eb-avatar-opt:hover .eb-mascot-eyes-open,
.eb-dock-card:hover .eb-mascot-eyes-open,
.eb-mascot-working .eb-mascot-eyes-open {
  opacity: 0;
}
.eb-mascot:hover .eb-mascot-eyes-happy,
.eb-side-bot:hover .eb-mascot-eyes-happy,
.eb-card:hover .eb-mascot-eyes-happy,
.eb-avatar-opt:hover .eb-mascot-eyes-happy,
.eb-dock-card:hover .eb-mascot-eyes-happy,
.eb-mascot-working .eb-mascot-eyes-happy {
  opacity: 1;
}
.eb-mascot:hover .eb-mascot-cheeks,
.eb-side-bot:hover .eb-mascot-cheeks,
.eb-card:hover .eb-mascot-cheeks,
.eb-avatar-opt:hover .eb-mascot-cheeks,
.eb-dock-card:hover .eb-mascot-cheeks,
.eb-mascot-working .eb-mascot-cheeks {
  opacity: 0.96;
  transform: scale(1.12);
}
.eb-mascot:hover .eb-mascot-sparkles,
.eb-side-bot:hover .eb-mascot-sparkles,
.eb-card:hover .eb-mascot-sparkles,
.eb-avatar-opt:hover .eb-mascot-sparkles,
.eb-dock-card:hover .eb-mascot-sparkles,
.eb-mascot-working .eb-mascot-sparkles {
  opacity: 1;
  transform: scale(1);
  animation: eb-mascot-sparkle 1.3s ease-in-out infinite;
}
.eb-mascot-working .eb-mascot-body {
  animation: eb-mascot-work 0.85s ease-in-out infinite;
}
.eb-mascot-d0 .eb-mascot-body { animation-delay: 0s; }
.eb-mascot-d1 .eb-mascot-body { animation-delay: -0.9s; }
.eb-mascot-d2 .eb-mascot-body { animation-delay: -1.7s; }
.eb-mascot-d3 .eb-mascot-body { animation-delay: -2.4s; }
.eb-mascot-d4 .eb-mascot-body { animation-delay: -3.1s; }
.eb-mascot-d5 .eb-mascot-body { animation-delay: -0.5s; }
.eb-mascot-d0 .eb-mascot-eyes-open { animation-delay: 0s; }
.eb-mascot-d1 .eb-mascot-eyes-open { animation-delay: 1.1s; }
.eb-mascot-d2 .eb-mascot-eyes-open { animation-delay: 2.3s; }
.eb-mascot-d3 .eb-mascot-eyes-open { animation-delay: 0.6s; }
.eb-mascot-d4 .eb-mascot-eyes-open { animation-delay: 3.1s; }
.eb-mascot-d5 .eb-mascot-eyes-open { animation-delay: 1.8s; }
.eb-mascot-d0 .eb-mascot-acc { animation-delay: 0s; }
.eb-mascot-d1 .eb-mascot-acc { animation-delay: -0.7s; }
.eb-mascot-d2 .eb-mascot-acc { animation-delay: -1.4s; }
.eb-mascot-d3 .eb-mascot-acc { animation-delay: -2.1s; }
.eb-mascot-d4 .eb-mascot-acc { animation-delay: -0.4s; }
.eb-mascot-d5 .eb-mascot-acc { animation-delay: -1.1s; }
@keyframes eb-mascot-float {
  0%, 100% { transform: translateY(0px) scale(1, 1); }
  50% { transform: translateY(-2.4px) scale(1.025, 0.98); }
}
@keyframes eb-mascot-work {
  0%, 100% { transform: translateY(0px) scale(1.03, 0.96); }
  45% { transform: translateY(-5px) scale(0.97, 1.04); }
}
@keyframes eb-mascot-blink {
  0%, 91%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.12); }
}
@keyframes eb-mascot-acc {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(4deg); }
}
@keyframes eb-mascot-sparkle {
  0%, 100% { transform: scale(0.92) rotate(0deg); }
  50% { transform: scale(1.12) rotate(10deg); }
}
@media (prefers-reduced-motion: reduce) {
  .eb-mascot-body,
  .eb-mascot-acc,
  .eb-mascot-eyes-open,
  .eb-mascot-sparkles {
    animation: none !important;
  }
}

/* Worker-friendly tool activity cards */
.eb-tool-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 4px 0;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12.5px;
}
.eb-tool-card-err {
  border-color: rgba(220, 38, 38, 0.28);
  background: rgba(220, 38, 38, 0.05);
}
.eb-tool-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 20px;
}
.eb-tool-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}
.eb-tool-dot-running {
  background: #4d6bfe;
  animation: eb-pulse 1.2s ease-in-out infinite;
}
.eb-tool-dot-ok { background: #10b981; }
.eb-tool-dot-stopped { background: #d97706; }
.eb-tool-dot-error { background: #dc2626; }
@keyframes eb-pulse {
  0%, 100% { opacity: 0.45; transform: scale(0.92); }
  50% { opacity: 1; transform: scale(1.1); }
}
.eb-tool-title {
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #111827);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.eb-tool-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  color: var(--dsw-alias-label-secondary, #6b7280);
  flex-shrink: 0;
}
.eb-tool-toggle {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-size: 11px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
  flex-shrink: 0;
}
.eb-tool-toggle:hover {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-tool-team {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-left: 16px;
}
.eb-tool-mate {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 9px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
}
.eb-tool-mate-name {
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}
.eb-tool-mate-task {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.eb-tool-body {
  margin: 2px 0 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11.5px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 180px;
  overflow-y: auto;
  font-family: inherit;
}

.eb-page {
  height: 100%;
  overflow-y: auto;
  padding: 28px 28px 56px;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
}
.eb-wrap { max-width: 1020px; margin: 0 auto; }
.eb-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}
.eb-title { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.025em; }
.eb-subtitle { margin: 4px 0 0; font-size: 13.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.eb-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.eb-input, .eb-textarea, .eb-select {
  width: 100%;
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  border-radius: 12px;
  padding: 9px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
}
.eb-input:focus, .eb-textarea:focus, .eb-select:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.12);
}
.eb-search { width: 210px; border-radius: 999px; padding: 7px 14px; }
.eb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 999px;
  padding: 8px 15px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  white-space: nowrap;
}
.eb-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1)); }
.eb-btn:disabled { opacity: 0.5; cursor: default; }
.eb-btn-quiet { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary, #6b7280); }
.eb-btn-primary {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
}
.eb-btn-primary:hover:not(:disabled) { opacity: 0.92; background: var(--dsw-alias-brand-primary, #4d6bfe); }
.eb-btn-danger { color: #dc2626; border-color: rgba(220, 38, 38, 0.35); background: transparent; }
.eb-btn-sm { padding: 5px 12px; font-size: 12px; }
.eb-status-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  margin-bottom: 18px;
  border-radius: 999px;
  border: 1px solid rgba(217, 119, 6, 0.24);
  background: rgba(245, 158, 11, 0.07);
  font-size: 12px;
}
.eb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 18px;
}
.eb-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 22px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.eb-card:hover {
  transform: translateY(-2px);
  border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.32));
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.08);
}
.eb-card-click { display: flex; flex-direction: column; flex: 1; cursor: pointer; }
.eb-card-hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  padding: 22px 18px 14px;
}
.eb-card-safety {
  position: absolute;
  top: 12px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(0, 0, 0, 0.07);
  color: #374151;
}
.eb-card-body { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 0 18px 14px; flex: 1; }
.eb-avatar-wrap { position: relative; flex-shrink: 0; display: inline-flex; }
.eb-avatar-img { display: block; object-fit: cover; border: 2px solid rgba(255, 255, 255, 0.94); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12); }
.eb-avatar-online {
  position: absolute;
  right: -1px;
  bottom: -1px;
  border-radius: 999px;
  background: #10b981;
  border: 2px solid #ffffff;
}
.eb-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 700;
  flex-shrink: 0;
  border: 2px solid rgba(255, 255, 255, 0.9);
}
.eb-card-title { margin: 0; font-size: 16px; font-weight: 700; letter-spacing: -0.015em; }
.eb-card-tagline {
  margin: 2px 0 0;
  font-size: 12.5px;
  line-height: 1.4;
  color: var(--dsw-alias-label-secondary, #6b7280);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 240px;
}
.eb-chip-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.eb-chip-row-left { justify-content: flex-start; }
.eb-skill-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3.5px 9.5px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-skill-missing { border-color: #dc2626; color: #dc2626; }
.eb-dot { width: 6px; height: 6px; border-radius: 999px; display: inline-block; flex-shrink: 0; }
.eb-pill-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 550;
  background: var(--dsw-alias-bg-layer-2, #eef0f4);
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-wf-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid rgba(77, 107, 254, 0.25);
  background: rgba(77, 107, 254, 0.08);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-card-foot {
  padding: 12px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.12));
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.45);
}
.eb-card-new {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  min-height: 270px;
  padding: 24px;
  border-radius: 22px;
  border: 1.5px dashed var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  cursor: pointer;
  font-family: inherit;
}
.eb-card-new:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.04);
}
.eb-card-new-circle {
  width: 54px;
  height: 54px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  background: rgba(77, 107, 254, 0.1);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-error {
  padding: 10px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
  border: 1px solid rgba(220, 38, 38, 0.3);
  background: rgba(220, 38, 38, 0.07);
  color: #dc2626;
  font-size: 13px;
}
.eb-empty {
  padding: 48px 24px;
  text-align: center;
  border-radius: 20px;
  border: 1px dashed var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 13.5px;
}
.eb-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(6px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.eb-modal {
  width: 100%;
  max-width: 740px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  overflow: hidden;
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.28);
}
.eb-modal-wide { max-width: 900px; }
.eb-modal-head {
  padding: 16px 22px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.eb-stepper { display: flex; align-items: center; gap: 6px; }
.eb-step-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.eb-step-active { background: rgba(77, 107, 254, 0.11); color: var(--dsw-alias-brand-primary, #4d6bfe); }
.eb-step-done { color: #059669; }
.eb-wizard-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 268px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.eb-wizard-main { padding: 20px 22px; overflow-y: auto; }
.eb-wizard-side {
  padding: 20px 18px;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  overflow-y: auto;
}
.eb-preview-card {
  width: 100%;
  border-radius: 20px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-base, #ffffff);
  overflow: hidden;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.07);
}
.eb-modal-body { padding: 20px 22px; overflow-y: auto; flex: 1; }
.eb-modal-foot {
  padding: 13px 22px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.eb-role-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.eb-role-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
}
.eb-role-active { border-color: var(--dsw-alias-brand-primary, #4d6bfe); background: rgba(77, 107, 254, 0.07); }
.eb-role-title { font-size: 12.5px; font-weight: 650; }
.eb-role-desc { font-size: 11px; line-height: 1.3; color: var(--dsw-alias-label-secondary, #6b7280); }
.eb-avatar-grid { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.eb-avatar-opt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 10.5px;
  font-weight: 600;
  font-family: inherit;
}
.eb-avatar-opt-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(77, 107, 254, 0.08);
}
.eb-avatar-opt img { width: 50px; height: 50px; border-radius: 11px; object-fit: cover; display: block; }
.eb-power-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.eb-power-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 13px;
  border-radius: 14px;
  border: 1.5px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  cursor: pointer;
  text-align: left;
  font-family: inherit;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-power-active { border-color: var(--dsw-alias-brand-primary, #4d6bfe); background: rgba(77, 107, 254, 0.07); }
.eb-power-check {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 1.5px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35));
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  flex-shrink: 0;
  margin-top: 1px;
}
.eb-power-check-on { background: var(--dsw-alias-brand-primary, #4d6bfe); border-color: var(--dsw-alias-brand-primary, #4d6bfe); color: #ffffff; }
.eb-safety-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.eb-tone-row { display: flex; flex-wrap: wrap; gap: 6px; }
.eb-tone-pill {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1.5px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.2));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.eb-tone-active { border-color: var(--dsw-alias-brand-primary, #4d6bfe); background: rgba(77, 107, 254, 0.09); color: var(--dsw-alias-brand-primary, #4d6bfe); }
.eb-section-label { font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--dsw-alias-label-tertiary, #9ca3af); margin-bottom: 6px; }
.eb-field { margin-bottom: 16px; display: flex; flex-direction: column; gap: 6px; }
.eb-field label { font-size: 12px; font-weight: 650; }
.eb-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.eb-adv-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.18));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.eb-adv-panel {
  margin-top: 12px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
}
.eb-check-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
.eb-check-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-base, #ffffff);
  font-size: 12px;
  cursor: pointer;
}
.eb-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 20px 0; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14)); }
.eb-tab { padding: 8px 12px; font-size: 12.5px; font-weight: 600; font-family: inherit; cursor: pointer; border: none; background: transparent; color: var(--dsw-alias-label-secondary, #6b7280); border-bottom: 2px solid transparent; }
.eb-tab-active { color: var(--dsw-alias-brand-primary, #4d6bfe); border-bottom-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.eb-pre {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.6;
  padding: 13px 15px;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  margin: 0;
}
.eb-desc { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--dsw-alias-label-secondary, #6b7280); }
.eb-tk-card { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16)); background: var(--dsw-alias-bg-layer-1, #f8f9fa); display: flex; flex-direction: column; gap: 4px; }
.eb-tk-card-top { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
.eb-tk-tools { font-size: 11px; color: var(--dsw-alias-label-tertiary, #9ca3af); }
.eb-val-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16)); background: var(--dsw-alias-bg-layer-1, #f8f9fa); font-size: 12.5px; }
.eb-val-pass { border-color: rgba(16, 185, 129, 0.3); background: rgba(16, 185, 129, 0.06); }
.eb-val-fail { border-color: rgba(220, 38, 38, 0.3); background: rgba(220, 38, 38, 0.06); }
.eb-dock-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 8px;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
}
.eb-dock-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.eb-dock-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.eb-starter-chip {
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-starter-chip:hover { border-color: var(--dsw-alias-brand-primary, #4d6bfe); background: rgba(77, 107, 254, 0.06); }
.eb-tk-kind { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
.eb-kind-mcp { color: #10b981; }
.eb-kind-cli { color: #d97706; }
.eb-kind-tool { color: #4d6bfe; }
@media (max-width: 780px) {
  .eb-wizard-body { grid-template-columns: 1fr; }
  .eb-wizard-side { display: none; }
  .eb-role-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .eb-safety-grid, .eb-power-grid, .eb-row-2 { grid-template-columns: 1fr; }
  .eb-search { width: 100%; }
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

    function GridIcon({ size }) {
      const s = size || 15
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }),
      )
    }

    function initialsOf(name) {
      const words = String(name || 'B')
        .trim()
        .split(/\s+/)
        .filter((w) => /[a-z0-9]/i.test(w))
      if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
      return (words[0] || 'B').slice(0, 2).toUpperCase()
    }

    function permissionShort(mode) {
      if (mode === 'read-only') return 'Read Only'
      if (mode === 'full-with-confirm') return 'Full + Ask'
      return 'Workspace'
    }

    function permissionLabel(mode) {
      if (mode === 'read-only') return 'Read Only'
      if (mode === 'full-with-confirm') return 'Full + Ask First'
      return 'Workspace Write'
    }

    function permissionColor(mode) {
      if (mode === 'read-only') return '#059669'
      if (mode === 'full-with-confirm') return '#d97706'
      return '#4d6bfe'
    }

    function ShieldIcon() {
      return h(
        'svg',
        {
          width: 11,
          height: 11,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          style: { flexShrink: 0, color: '#059669' },
        },
        h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }),
        h('path', { d: 'm9 12 2 2 4-4' }),
      )
    }

    const MASCOT_THEMES = {
      builder: {
        delayCls: 'eb-mascot-d0',
        bgTop: '#eef0ff',
        bgBot: '#d6dcff',
        bodyTop: '#f7f7ff',
        bodyBot: '#d9ddff',
        cheek: '#ff9fb8',
        acc: '#fbbf24',
        accDark: '#d97706',
        stem: '#8b95ff',
      },
      researcher: {
        delayCls: 'eb-mascot-d1',
        bgTop: '#e6f7ff',
        bgBot: '#c6ecff',
        bodyTop: '#f4fbff',
        bodyBot: '#c9ecff',
        cheek: '#ffa2b8',
        acc: '#7dd3fc',
        accDark: '#38bdf8',
        innerEar: '#ffffff',
      },
      writer: {
        delayCls: 'eb-mascot-d2',
        bgTop: '#fff0eb',
        bgBot: '#ffd7c9',
        bodyTop: '#fff9f5',
        bodyBot: '#ffe0d4',
        cheek: '#ff8da6',
        acc: '#fb7185',
        accDark: '#e11d48',
      },
      strategist: {
        delayCls: 'eb-mascot-d3',
        bgTop: '#fff9e6',
        bgBot: '#ffe9b0',
        bodyTop: '#fffdf4',
        bodyBot: '#ffefbf',
        cheek: '#ff9ca6',
        acc: '#fbbf24',
        accDark: '#f59e0b',
      },
      operator: {
        delayCls: 'eb-mascot-d4',
        bgTop: '#e8fbf1',
        bgBot: '#c3f2dc',
        bodyTop: '#f3fdf7',
        bodyBot: '#c9f3dc',
        cheek: '#ffa0b2',
        acc: '#4ade80',
        accDark: '#16a34a',
      },
      assistant: {
        delayCls: 'eb-mascot-d5',
        bgTop: '#ffedf5',
        bgBot: '#ffd0e6',
        bodyTop: '#fff7fb',
        bodyBot: '#ffd7e9',
        cheek: '#ff8fb3',
        acc: '#f9a8d4',
        accDark: '#ec4899',
        innerEar: '#fff0f6',
      },
    }

    function presetSlugFromBot(bot) {
      if (!bot) return null
      const av = String(bot.avatar || '').trim().toLowerCase()
      if (av.startsWith('preset:')) {
        const s = av.slice(7).trim()
        if (MASCOT_THEMES[s]) return s
      }
      if (av === 'avatar.png' && bot.id === 'harness-builder') return 'builder'
      if (bot.id && MASCOT_THEMES[String(bot.id).toLowerCase()]) return String(bot.id).toLowerCase()
      if (bot.id === 'harness-builder' && !av.startsWith('data:')) return 'builder'
      if (bot.id === 'research-scout' && !av.startsWith('data:')) return 'researcher'
      return null
    }

    function renderMascotAccessory(slug, theme) {
      if (slug === 'builder') {
        return h(
          'g',
          { className: 'eb-mascot-acc' },
          h('path', { d: 'M 50 26 Q 52 17 55 13', stroke: theme.stem, strokeWidth: 3.6, strokeLinecap: 'round', fill: 'none' }),
          h('path', {
            d: 'M 55 4.5 L 57.5 10.2 L 63.5 12.2 L 57.5 14.2 L 55 20 L 52.5 14.2 L 46.5 12.2 L 52.5 10.2 Z',
            fill: theme.acc,
            stroke: theme.accDark,
            strokeWidth: 1,
            strokeLinejoin: 'round',
          }),
        )
      }
      if (slug === 'researcher') {
        return h(
          'g',
          { className: 'eb-mascot-acc' },
          h('circle', { cx: 30, cy: 29, r: 9.5, fill: theme.bodyBot, stroke: theme.accDark, strokeWidth: 1.4 }),
          h('circle', { cx: 30, cy: 29, r: 5, fill: theme.innerEar, opacity: 0.92 }),
          h('circle', { cx: 70, cy: 29, r: 9.5, fill: theme.bodyBot, stroke: theme.accDark, strokeWidth: 1.4 }),
          h('circle', { cx: 70, cy: 29, r: 5, fill: theme.innerEar, opacity: 0.92 }),
          h('circle', { cx: 83, cy: 22, r: 3.6, fill: '#ffffff', opacity: 0.85 }),
          h('circle', { cx: 88, cy: 15, r: 2, fill: '#ffffff', opacity: 0.72 }),
        )
      }
      if (slug === 'writer') {
        return h(
          'g',
          { className: 'eb-mascot-acc' },
          h('ellipse', { cx: 39, cy: 25, rx: 19, ry: 9.5, transform: 'rotate(-16 39 25)', fill: theme.acc }),
          h('ellipse', { cx: 37, cy: 22.5, rx: 12, ry: 4.5, transform: 'rotate(-16 37 22.5)', fill: '#ffffff', opacity: 0.25 }),
          h('path', { d: 'M 33 15.5 Q 32 10.5 34.5 9', stroke: theme.accDark, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }),
        )
      }
      if (slug === 'strategist') {
        return h(
          'g',
          { className: 'eb-mascot-acc' },
          h('path', {
            d: 'M 35 24 L 38 11 L 46 18 L 50 7 L 54 18 L 62 11 L 65 24 Z',
            fill: theme.acc,
            stroke: theme.accDark,
            strokeWidth: 1.4,
            strokeLinejoin: 'round',
          }),
          h('circle', { cx: 38, cy: 11, r: 2, fill: '#fff8dc' }),
          h('circle', { cx: 50, cy: 7, r: 2.2, fill: '#fff8dc' }),
          h('circle', { cx: 62, cy: 11, r: 2, fill: '#fff8dc' }),
        )
      }
      if (slug === 'operator') {
        return h(
          'g',
          { className: 'eb-mascot-acc' },
          h('path', { d: 'M 50 26 Q 50 18 49 14', stroke: theme.accDark, strokeWidth: 3.4, strokeLinecap: 'round', fill: 'none' }),
          h('path', { d: 'M 49 15 C 40 9, 34 15, 38 20 C 42 23, 47 20, 49 15 Z', fill: theme.acc, stroke: theme.accDark, strokeWidth: 1.2 }),
          h('path', { d: 'M 49 15 C 55 7, 65 10, 62 17 C 59 22, 52 20, 49 15 Z', fill: theme.acc, stroke: theme.accDark, strokeWidth: 1.2 }),
        )
      }
      return h(
        'g',
        { className: 'eb-mascot-acc' },
        h('ellipse', { cx: 36, cy: 20, rx: 7.5, ry: 15.5, transform: 'rotate(-14 36 20)', fill: theme.bodyTop, stroke: theme.acc, strokeWidth: 1.6 }),
        h('ellipse', { cx: 36, cy: 21, rx: 3.8, ry: 9.8, transform: 'rotate(-14 36 21)', fill: theme.acc, opacity: 0.72 }),
        h('ellipse', { cx: 64, cy: 20, rx: 7.5, ry: 15.5, transform: 'rotate(14 64 20)', fill: theme.bodyTop, stroke: theme.acc, strokeWidth: 1.6 }),
        h('ellipse', { cx: 64, cy: 21, rx: 3.8, ry: 9.8, transform: 'rotate(14 64 21)', fill: theme.acc, opacity: 0.72 }),
      )
    }

    function CuteBotMascot({ slug, size, working, compact, title }) {
      const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '')
      const safeSlug = MASCOT_THEMES[slug] ? slug : 'assistant'
      const theme = MASCOT_THEMES[safeSlug]
      const sz = size || 40
      const radius = Math.round(sz * 0.3)
      const bgId = 'eb-bg-' + safeSlug + '-' + uid
      const bodyId = 'eb-bd-' + safeSlug + '-' + uid
      const cls =
        'eb-mascot ' +
        theme.delayCls +
        (compact ? ' eb-mascot-compact' : '') +
        (working ? ' eb-mascot-working' : '')

      return h(
        'span',
        {
          className: cls,
          title: title || undefined,
          style: {
            width: sz,
            height: sz,
            borderRadius: radius,
            background: 'linear-gradient(155deg, ' + theme.bgTop + ' 0%, ' + theme.bgBot + ' 100%)',
          },
        },
        h(
          'svg',
          { viewBox: '0 0 100 100', 'aria-hidden': 'true' },
          h(
            'defs',
            null,
            h(
              'linearGradient',
              { id: bgId, x1: '0', y1: '0', x2: '1', y2: '1' },
              h('stop', { offset: '0%', stopColor: theme.bgTop }),
              h('stop', { offset: '100%', stopColor: theme.bgBot }),
            ),
            h(
              'radialGradient',
              { id: bodyId, cx: '36%', cy: '28%', r: '72%' },
              h('stop', { offset: '0%', stopColor: '#ffffff' }),
              h('stop', { offset: '34%', stopColor: theme.bodyTop }),
              h('stop', { offset: '100%', stopColor: theme.bodyBot }),
            ),
          ),
          h('rect', { width: 100, height: 100, fill: 'url(#' + bgId + ')' }),
          h('ellipse', { cx: 50, cy: 84, rx: 25, ry: 5.5, fill: '#2b2442', opacity: 0.14 }),
          h(
            'g',
            { className: 'eb-mascot-body' },
            renderMascotAccessory(safeSlug, theme),
            h('path', {
              d: 'M 19 57 C 19 34, 32 24, 50 24 C 68 24, 81 34, 81 57 C 81 74, 68 82, 50 82 C 32 82, 19 74, 19 57 Z',
              fill: 'url(#' + bodyId + ')',
              stroke: 'rgba(255,255,255,0.85)',
              strokeWidth: 2,
            }),
            h('ellipse', { cx: 36, cy: 36, rx: 10.5, ry: 4.8, transform: 'rotate(-26 36 36)', fill: '#ffffff', opacity: 0.62 }),
            h('circle', { cx: 29, cy: 43, r: 2.3, fill: '#ffffff', opacity: 0.5 }),
            h(
              'g',
              { className: 'eb-mascot-cheeks' },
              h('ellipse', { cx: 29, cy: 63.5, rx: 6.4, ry: 3.8, fill: theme.cheek }),
              h('ellipse', { cx: 71, cy: 63.5, rx: 6.4, ry: 3.8, fill: theme.cheek }),
            ),
            h(
              'g',
              { className: 'eb-mascot-eyes-open' },
              h('rect', { x: 33.5, y: 47.5, width: 11, height: 14.5, rx: 5.5, fill: '#1e1b2e' }),
              h('circle', { cx: 37.2, cy: 51.7, r: 2.7, fill: '#ffffff' }),
              h('circle', { cx: 41.3, cy: 57, r: 1.25, fill: '#ffffff', opacity: 0.92 }),
              h('rect', { x: 55.5, y: 47.5, width: 11, height: 14.5, rx: 5.5, fill: '#1e1b2e' }),
              h('circle', { cx: 59.2, cy: 51.7, r: 2.7, fill: '#ffffff' }),
              h('circle', { cx: 63.3, cy: 57, r: 1.25, fill: '#ffffff', opacity: 0.92 }),
            ),
            h(
              'g',
              { className: 'eb-mascot-eyes-happy' },
              h('path', { d: 'M 33.5 56 Q 39 48 44.5 56', stroke: '#1e1b2e', strokeWidth: 3.8, strokeLinecap: 'round', fill: 'none' }),
              h('path', { d: 'M 55.5 56 Q 61 48 66.5 56', stroke: '#1e1b2e', strokeWidth: 3.8, strokeLinecap: 'round', fill: 'none' }),
            ),
            h('path', { d: 'M 45.2 62 Q 50 66.6 54.8 62', stroke: '#1e1b2e', strokeWidth: 2.7, strokeLinecap: 'round', fill: 'none' }),
          ),
          h(
            'g',
            { className: 'eb-mascot-sparkles' },
            h('path', { d: 'M 83 25 L 85.2 30.8 L 91 33 L 85.2 35.2 L 83 41 L 80.8 35.2 L 75 33 L 80.8 30.8 Z', fill: '#fbbf24' }),
            h('path', { d: 'M 17 20 L 18.6 24 L 22.6 25.6 L 18.6 27.2 L 17 31.2 L 15.4 27.2 L 11.4 25.6 L 15.4 24 Z', fill: '#ffffff' }),
          ),
        ),
      )
    }

    function BotAvatar({ bot, size, online, working, presetSlug, compact }) {
      const sz = size || 68
      const rawAv = bot && bot.avatar ? String(bot.avatar) : ''
      const isCustomUpload = Boolean(
        bot && bot.avatarDataUrl && !presetSlug && !rawAv.startsWith('preset:') && rawAv !== 'avatar.png' && String(bot.avatarDataUrl).startsWith('data:'),
      )
      const slug = isCustomUpload ? null : presetSlug || presetSlugFromBot(bot)
      const dataUrl = bot && bot.avatarDataUrl
      const radius = Math.round(sz * 0.3)
      const dotSize = sz <= 32 ? 8 : sz <= 46 ? 10 : 12
      return h(
        'div',
        { className: 'eb-avatar-wrap' },
        slug
          ? h(CuteBotMascot, {
              slug,
              size: sz,
              working: Boolean(working),
              compact: Boolean(compact),
              title: (bot && bot.name) || undefined,
            })
          : dataUrl
            ? h('img', {
                src: dataUrl,
                alt: (bot && bot.name) || 'Bot avatar',
                className: 'eb-avatar-img',
                style: {
                  width: sz,
                  height: sz,
                  borderRadius: radius,
                  borderWidth: sz <= 32 ? 1.5 : 2.5,
                },
              })
            : h(
                'div',
                {
                  className: 'eb-badge',
                  style: {
                    background: (bot && bot.accent) || '#6366f1',
                    width: sz,
                    height: sz,
                    fontSize: Math.round(sz * 0.34),
                    borderRadius: radius,
                  },
                },
                initialsOf(bot && bot.name),
              ),
        online
          ? h('span', {
              className: 'eb-avatar-online',
              style: { width: dotSize, height: dotSize, borderWidth: sz <= 32 ? 1.5 : 2 },
            })
          : null,
      )
    }

    function detectToneId(text) {
      const s = String(text || '').trim()
      if (!s) return 'friendly'
      const hit = TONE_PRESETS.find((t) => t.id !== 'custom' && t.text === s)
      return hit ? hit.id : 'custom'
    }

    function starterPromptsForBot(bot) {
      if (!bot) return []
      if (bot.id === 'harness-builder') {
        return [
          { label: 'Build a new bot', text: GRILL_ME_PROMPT },
          { label: 'Create a workflow', text: WORKFLOW_CREATOR_PROMPT },
          { label: 'Check my bots', text: 'List all of my current bots and summarize what each one handles.' },
        ]
      }
      return [
        { label: 'Start a task', text: 'Let us work on a new task. Ask me the 1-2 quick details you need first.' },
        { label: 'Walk through your steps', text: 'Show me your exact workflow steps in plain English.' },
        { label: 'Show your skills', text: 'List your baked-in skills and connected tools in a short bullet list.' },
      ]
    }

    function friendlyBaseName(p) {
      const raw = String(p || '').replace(/\\/g, '/').trim()
      if (!raw) return 'file'
      const parts = raw.split('/').filter(Boolean)
      return parts[parts.length - 1] || raw
    }

    function safeParseArgs(block, phase) {
      if (phase === 'preparing') return {}
      if (block && block.args && typeof block.args === 'object' && !Array.isArray(block.args)) {
        return block.args
      }
      const raw = phase === 'result' ? (block && block.call ? block.call.argsRaw : null) : block ? block.argsRaw : null
      if (!raw || typeof raw !== 'string') return {}
      try {
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
      } catch {
        return {}
      }
    }

    function extractResultText(block, phase) {
      if (phase !== 'result' || !block || !Array.isArray(block.content)) return ''
      return block.content
        .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text)
        .join('\n')
        .trim()
    }

    function findBotById(bots, id) {
      if (!id) return null
      const norm = String(id).trim().toLowerCase()
      return (bots || []).find((b) => b.id === norm || (b.presetId || 'bot-' + b.id) === norm) || null
    }

    function describeWorkerTool(toolName, args, status, bots) {
      const run = status === 'running'
      const ok = status === 'ok'
      const err = status === 'error'
      const name = String(toolName || '')
      const targetFile = friendlyBaseName(args.Path || args.path || args.filePath || args.file || '')

      if (err) {
        if (name === 'bash' || name === 'pwsh') return { title: 'Background check hit a snag', badge: 'Needs review' }
        if (name.startsWith('bot_')) return { title: 'Bot step ran into a snag', badge: 'Needs review' }
        return { title: 'Could not finish this step', badge: 'Needs review' }
      }

      if (name === 'read' || name === 'read_file') {
        return { title: (run ? 'Opening ' : 'Opened ') + targetFile, badge: run ? 'Reading' : 'Done' }
      }
      if (name === 'write' || name === 'write_file') {
        return { title: (run ? 'Saving ' : 'Saved ') + targetFile, badge: run ? 'Writing' : 'Saved' }
      }
      if (name === 'edit' || name === 'edit_file' || name === 'apply_patch') {
        return { title: (run ? 'Updating ' : 'Updated ') + targetFile, badge: run ? 'Editing' : 'Updated' }
      }
      if (name === 'grep' || name === 'glob' || name === 'find' || name === 'ls' || name === 'list_dir') {
        const q = args.query || args.pattern || args.Pattern || ''
        return {
          title: q
            ? (run ? 'Searching files for "' : 'Searched files for "') + String(q).slice(0, 40) + '"'
            : (run ? 'Checking project files' : 'Checked project files'),
          badge: run ? 'Searching' : 'Done',
        }
      }
      if (name === 'web_search') {
        const q = args.query || args.q || ''
        return {
          title: q
            ? (run ? 'Searching the web for "' : 'Searched the web for "') + String(q).slice(0, 44) + '"'
            : (run ? 'Searching the web' : 'Searched the web'),
          badge: run ? 'Browsing' : 'Done',
        }
      }
      if (name === 'web_fetch') {
        const host = (() => {
          try { return new URL(String(args.url || '')).hostname.replace(/^www\./, '') } catch { return 'a webpage' }
        })()
        return { title: (run ? 'Reading ' : 'Read ') + host, badge: run ? 'Reading' : 'Done' }
      }
      if (name === 'bash' || name === 'pwsh') {
        const cmd = String(args.command || args.CommandLine || '').toLowerCase()
        if (cmd.includes('verify')) return { title: run ? 'Running quality checks' : 'Ran quality checks', badge: run ? 'Checking' : 'Done' }
        if (cmd.includes('git ')) return { title: run ? 'Checking project updates' : 'Checked project updates', badge: run ? 'Checking' : 'Done' }
        if (cmd.includes('node ') || cmd.includes('pnpm ')) return { title: run ? 'Running a workspace task' : 'Ran a workspace task', badge: run ? 'Working' : 'Done' }
        return { title: run ? 'Running a background check' : 'Finished a background check', badge: run ? 'Working' : 'Done' }
      }
      if (name === 'skill') {
        const sk = args.name || args.skill || 'a guide'
        return { title: (run ? 'Reading guide: ' : 'Read guide: ') + sk, badge: run ? 'Loading' : 'Loaded' }
      }
      if (name === 'todo_write') {
        return { title: run ? 'Updating task checklist' : 'Updated task checklist', badge: run ? 'Planning' : 'Updated' }
      }
      if (name === 'bot_list') return { title: run ? 'Checking your bot team' : 'Checked your bot team', badge: run ? 'Checking' : 'Done' }
      if (name === 'bot_inspect') {
        const b = findBotById(bots, args.botId)
        return { title: (run ? 'Checking ' : 'Checked ') + (b ? b.name : 'bot details'), badge: run ? 'Checking' : 'Done' }
      }
      if (name === 'bot_create') return { title: (run ? 'Creating bot: ' : 'Created bot: ') + (args.name || 'new bot'), badge: run ? 'Building' : 'Ready' }
      if (name === 'bot_update') {
        const b = findBotById(bots, args.botId)
        return { title: (run ? 'Updating ' : 'Updated ') + (b ? b.name : 'bot settings'), badge: run ? 'Updating' : 'Saved' }
      }
      if (name === 'bot_validate') {
        const b = findBotById(bots, args.botId)
        return { title: (run ? 'Verifying ' : 'Verified ') + (b ? b.name : 'bot checks'), badge: run ? 'Verifying' : 'Checked' }
      }
      if (name === 'bot_set_avatar') return { title: run ? 'Updating bot portrait' : 'Updated bot portrait', badge: ok ? 'Saved' : 'Working' }
      if (name === 'bot_run') {
        const b = findBotById(bots, args.botId)
        return { title: (run ? 'Teaming up with ' : 'Asked ') + (b ? b.name : 'a teammate bot'), badge: run ? 'Working' : 'Sent' }
      }
      if (name === 'bot_team_run') {
        const count = Array.isArray(args.assignments) ? args.assignments.length : 0
        return {
          title: run
            ? 'Calling ' + (count || 'multiple') + ' teammate bots together'
            : 'Started ' + (count || 'multiple') + ' bots working in parallel',
          badge: run ? 'Starting team' : 'In parallel',
        }
      }
      if (name === 'subagent' || name === 'subagent_fork' || name === 'subagent_control') {
        return { title: run ? 'Coordinating with a helper bot' : 'Helper bot updated', badge: run ? 'In parallel' : 'Done' }
      }
      if (name.startsWith('workflow_')) {
        if (name === 'workflow_list') return { title: run ? 'Checking saved workflows' : 'Checked saved workflows', badge: run ? 'Checking' : 'Done' }
        if (name === 'workflow_save') return { title: run ? 'Saving workflow blueprint' : 'Saved workflow blueprint', badge: run ? 'Saving' : 'Saved' }
        if (name === 'workflow_compile') return { title: run ? 'Checking workflow steps' : 'Verified workflow steps', badge: run ? 'Checking' : 'Valid' }
        return { title: run ? 'Reading workflow blueprint' : 'Read workflow blueprint', badge: run ? 'Reading' : 'Done' }
      }
      if (name.startsWith('memory_')) {
        if (name === 'memory_write') return { title: run ? 'Saving to memory' : 'Saved to memory', badge: run ? 'Saving' : 'Remembered' }
        if (name === 'memory_search') return { title: run ? 'Searching past chats' : 'Searched past chats', badge: run ? 'Searching' : 'Done' }
        return { title: run ? 'Checking saved memory' : 'Checked saved memory', badge: run ? 'Checking' : 'Done' }
      }
      if (name.startsWith('composio_') || name.startsWith('mcp__composio__')) {
        if (name.includes('SEARCH_SKILLS')) return { title: run ? 'Looking up app skills' : 'Found app skills', badge: run ? 'Searching' : 'Done' }
        if (name.includes('USE_SKILL')) return { title: run ? 'Pulling app skill once' : 'Loaded app skill', badge: run ? 'Loading' : 'Loaded' }
        if (name.includes('CONNECTIONS') || name === 'composio_reconnect' || name === 'composio_status') {
          return { title: run ? 'Checking connected apps' : 'Checked connected apps', badge: run ? 'Checking' : 'Done' }
        }
        return { title: run ? 'Using connected app' : 'Completed app action', badge: run ? 'Working' : 'Done' }
      }
      if (name.startsWith('browser_')) {
        return { title: run ? 'Opening web browser' : 'Web browser ready', badge: run ? 'Opening' : 'Ready' }
      }
      if (name === 'cua_run_code' || name === 'computer_use_status') {
        return { title: run ? 'Working on screen' : 'Finished screen step', badge: run ? 'On screen' : 'Done' }
      }
      if (name === 'run_code') {
        return { title: run ? 'Running a quick step' : 'Finished a quick step', badge: run ? 'Working' : 'Done' }
      }
      return { title: run ? 'Working on a step' : 'Finished a step', badge: run ? 'Working' : 'Done' }
    }

    function WorkerToolCard({ phase, toolName, block, useDisclosure }) {
      const [bots, setBots] = React.useState(cachedBotsList)
      React.useEffect(() => subscribeBotsCache(setBots), [])

      const disc = typeof useDisclosure === 'function' ? useDisclosure() : { expanded: false, toggle: () => {} }
      const args = React.useMemo(() => safeParseArgs(block, phase), [block, phase])
      const resultText = React.useMemo(() => extractResultText(block, phase), [block, phase])

      let status = 'running'
      if (phase === 'result') {
        const isStopped = Boolean(
          block && ((block.meta && typeof block.meta === 'object' && block.meta.stopped === true) || block.stopped),
        )
        if (block && block.isError) status = 'error'
        else if (isStopped) status = 'stopped'
        else status = 'ok'
      }

      const info = describeWorkerTool(toolName, args, status, bots)

      const teamItems = React.useMemo(() => {
        if (toolName === 'bot_team_run' && Array.isArray(args.assignments)) {
          return args.assignments.map((a, idx) => ({
            key: idx + ':' + (a.botId || 'bot'),
            bot: findBotById(bots, a.botId),
            label: a.botId || 'Teammate',
            task: String(a.task || '').slice(0, 90),
          }))
        }
        if (toolName === 'bot_run' && args.botId) {
          return [
            {
              key: args.botId,
              bot: findBotById(bots, args.botId),
              label: args.botId,
              task: String(args.task || '').slice(0, 90),
            },
          ]
        }
        return []
      }, [toolName, args, bots])

      const dotCls =
        'eb-tool-dot ' +
        (status === 'running'
          ? 'eb-tool-dot-running'
          : status === 'error'
            ? 'eb-tool-dot-error'
            : status === 'stopped'
              ? 'eb-tool-dot-stopped'
              : 'eb-tool-dot-ok')

      const canExpand = Boolean(resultText)

      return h(
        'div',
        { className: 'eb-tool-card' + (status === 'error' ? ' eb-tool-card-err' : '') },
        h(
          'div',
          { className: 'eb-tool-head' },
          h('span', { className: dotCls }),
          h('span', { className: 'eb-tool-title' }, info.title),
          h('span', { className: 'eb-tool-badge' }, status === 'stopped' ? 'Stopped' : info.badge),
          canExpand
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'eb-tool-toggle',
                  onClick: (e) => {
                    e.stopPropagation()
                    disc.toggle()
                  },
                },
                disc.expanded ? 'Hide' : 'Details',
              )
            : null,
        ),
        teamItems.length > 0
          ? h(
              'div',
              { className: 'eb-tool-team' },
              teamItems.map((item) =>
                h(
                  'div',
                  { key: item.key, className: 'eb-tool-mate' },
                  item.bot
                    ? h(BotAvatar, { bot: item.bot, size: 22, online: status === 'running', working: status === 'running', compact: true })
                    : h('span', { className: 'eb-tool-dot eb-tool-dot-running' }),
                  h('span', { className: 'eb-tool-mate-name' }, item.bot ? item.bot.name : item.label),
                  item.task ? h('span', { className: 'eb-tool-mate-task' }, item.task) : null,
                ),
              ),
            )
          : null,
        disc.expanded && resultText
          ? h('pre', { className: 'eb-tool-body' }, resultText.slice(0, 1800))
          : null,
      )
    }

    function createSidebarBotsPanel(ctx) {
      return function SidebarBotsPanel({ wide }) {
        const [bots, setBots] = React.useState(cachedBotsList)
        const [activeBotId, setActiveBot] = React.useState(activeBotIdCache)

        React.useEffect(() => {
          void ensureBotsLoaded(ctx)
          const off1 = subscribeBotsCache(setBots)
          const off2 = subscribeActiveBotId(setActiveBot)
          return () => {
            off1()
            off2()
          }
        }, [])

        const openBot = (bot) => {
          setActiveBotId(bot.id)
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: bot.presetId || 'bot-' + bot.id,
          })
        }

        if (!wide) {
          return bots.length > 0
            ? h(
                'div',
                { className: 'eb-side-rail' },
                bots.slice(0, 6).map((bot) =>
                  h(
                    'button',
                    {
                      key: bot.id,
                      type: 'button',
                      title: bot.name,
                      className: 'eb-rail-bot' + (activeBotId === bot.id ? ' eb-rail-bot-active' : ''),
                      onClick: () => openBot(bot),
                    },
                    h(BotAvatar, { bot, size: 28, online: false, compact: true }),
                  ),
                ),
              )
            : null
        }

        return h(
          'div',
          { className: 'eb-side-root' },
          h(
            'div',
            { className: 'eb-side-section' },
            h(
              'div',
              { className: 'eb-side-head' },
              h('span', { className: 'eb-side-label' }, 'Bots'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'eb-side-plus',
                  title: 'Create a new bot',
                  'aria-label': 'Create a new bot',
                  onClick: () => requestOpenCreateModal(ctx),
                },
                '+',
              ),
            ),
            bots.length === 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'eb-side-bot',
                    onClick: () => requestOpenCreateModal(ctx),
                  },
                  h('span', { className: 'eb-side-bot-sub' }, 'Create your first bot'),
                )
              : h(
                  'div',
                  { className: 'eb-side-list' },
                  bots.map((bot) =>
                    h(
                      'button',
                      {
                        key: bot.id,
                        type: 'button',
                        title: bot.tagline || bot.name,
                        className: 'eb-side-bot' + (activeBotId === bot.id ? ' eb-side-bot-active' : ''),
                        onClick: () => openBot(bot),
                      },
                      h(BotAvatar, { bot, size: 26, online: false, compact: true }),
                      h('span', { className: 'eb-side-bot-name' }, bot.name),
                    ),
                  ),
                ),
          ),
        )
      }
    }

    function createSessionRowBotAvatar(sCtx) {
      return function SessionRowBotAvatar({ sessionId }) {
        const [bots, setBots] = React.useState(cachedBotsList)
        React.useEffect(() => subscribeBotsCache(setBots), [])
        const bot = React.useMemo(() => {
          try {
            const list = sCtx.sessions && sCtx.sessions.list && sCtx.sessions.list.getSnapshot()
            const summary = list && list.byId && list.byId[sessionId]
            const preset = summary && summary.projectionValues && summary.projectionValues.agentPreset
            if (!preset || typeof preset !== 'string' || !preset.startsWith('bot-')) return null
            return bots.find((b) => (b.presetId || 'bot-' + b.id) === preset) || null
          } catch {
            return null
          }
        }, [bots, sessionId])
        if (!bot) return null
        const slug = presetSlugFromBot(bot)
        if (slug) {
          return h(
            'span',
            { className: 'eb-row-avatar', title: bot.name },
            h(CuteBotMascot, { slug, size: 18, compact: true, title: bot.name }),
          )
        }
        if (!bot.avatarDataUrl) return null
        return h('img', {
          src: bot.avatarDataUrl,
          alt: bot.name,
          title: bot.name,
          className: 'eb-row-avatar',
        })
      }
    }

    function createSidebarBottomMore(ctx) {
      return function SidebarBottomMore({ wide }) {
        const [open, setOpen] = React.useState(false)
        const [pos, setPos] = React.useState({ left: 12, bottom: 56 })
        const btnRef = React.useRef(null)
        const menuRef = React.useRef(null)

        React.useEffect(() => {
          if (!open) return
          const onDocClick = (e) => {
            if (btnRef.current && btnRef.current.contains(e.target)) return
            if (menuRef.current && menuRef.current.contains(e.target)) return
            setOpen(false)
          }
          const onKey = (e) => {
            if (e.key === 'Escape') setOpen(false)
          }
          window.addEventListener('pointerdown', onDocClick)
          window.addEventListener('keydown', onKey)
          return () => {
            window.removeEventListener('pointerdown', onDocClick)
            window.removeEventListener('keydown', onKey)
          }
        }, [open])

        const toggle = () => {
          if (!open && btnRef.current) {
            const r = btnRef.current.getBoundingClientRect()
            setPos({
              left: Math.max(8, Math.round(r.left)),
              bottom: Math.max(12, Math.round(window.innerHeight - r.top + 6)),
            })
          }
          setOpen(!open)
        }

        const goPanel = (panelId) => {
          setOpen(false)
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(panelId)
          }
        }

        const items = [
          {
            label: 'Manage Bots',
            desc: 'Edit mascots, skills, and safety rules',
            onClick: () => goPanel(PANEL_ID),
          },
          {
            label: 'Create a Bot',
            desc: '3-step visual builder',
            onClick: () => {
              setOpen(false)
              requestOpenCreateModal(ctx)
            },
          },
          {
            label: 'New Plain Chat',
            desc: 'Start without a specific bot',
            onClick: () => {
              setOpen(false)
              ctx.uiWorkspace.startSession()
            },
          },
          {
            label: 'Plugins',
            desc: 'Connected apps and tools',
            onClick: () => goPanel('plugins'),
          },
          {
            label: 'Automations',
            desc: 'Scheduled tasks',
            onClick: () => goPanel('schedules'),
          },
        ]

        return h(
          'div',
          { className: 'eb-more-wrap' },
          h(
            'button',
            {
              ref: btnRef,
              type: 'button',
              title: 'Manage bots, plugins, and chats',
              className: 'eb-more-btn' + (wide ? '' : ' eb-more-btn-rail'),
              onClick: toggle,
            },
            h(GridIcon, { size: 15 }),
            wide ? h('span', null, 'Manage') : null,
          ),
          open
            ? h(
                'div',
                {
                  ref: menuRef,
                  className: 'eb-more-menu',
                  style: { left: pos.left + 'px', bottom: pos.bottom + 'px' },
                },
                items.map((it) =>
                  h(
                    'button',
                    {
                      key: it.label,
                      type: 'button',
                      className: 'eb-more-item',
                      onClick: it.onClick,
                    },
                    h('span', { className: 'eb-more-item-title' }, it.label),
                    h('span', { className: 'eb-more-item-desc' }, it.desc),
                  ),
                ),
              )
            : null,
        )
      }
    }

    function BotChatDock({ useProjection, onInsertPrompt, onOpenBots }) {
      const [bots, setBots] = React.useState(cachedBotsList)
      const [dismissed, setDismissed] = React.useState(false)
      const appliedRef = React.useRef('')
      const presetId = typeof useProjection === 'function' ? useProjection('agentPreset') : undefined

      React.useEffect(() => subscribeBotsCache(setBots), [])

      const bot = React.useMemo(() => {
        if (!presetId || typeof presetId !== 'string' || !presetId.startsWith('bot-')) return null
        return bots.find((b) => (b.presetId || 'bot-' + b.id) === presetId) || null
      }, [bots, presetId])

      React.useEffect(() => {
        if (bot) setActiveBotId(bot.id)
      }, [bot])

      React.useEffect(() => {
        if (!presetId || typeof presetId !== 'string' || !presetId.startsWith('bot-')) return
        if (!pendingAutoPrompt || pendingAutoPrompt.presetId !== presetId) return
        if (Date.now() - pendingAutoPrompt.ts > 15000) {
          pendingAutoPrompt = null
          return
        }
        const key = presetId + ':' + pendingAutoPrompt.ts
        if (appliedRef.current === key) return
        const text = pendingAutoPrompt.text
        appliedRef.current = key
        pendingAutoPrompt = null
        const timer = setTimeout(() => {
          onInsertPrompt(text)
        }, 120)
        return () => clearTimeout(timer)
      }, [presetId, onInsertPrompt])

      if (!bot || dismissed) return null
      const perms = (bot.permissions && typeof bot.permissions === 'object' ? bot.permissions : {}) || {}
      const starters = starterPromptsForBot(bot)

      return h(
        'div',
        {
          className: 'eb-dock-card',
          style: {
            background:
              'linear-gradient(120deg, ' + (bot.accent || '#6366f1') + '14 0%, var(--dsw-alias-bg-layer-1, #f8f9fa) 55%)',
          },
        },
        h(
          'div',
          { className: 'eb-dock-left' },
          h(BotAvatar, { bot, size: 38, online: true }),
          h(
            'div',
            { style: { minWidth: 0 } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
              h('strong', { style: { fontSize: 13 } }, bot.name),
              h(
                'span',
                { className: 'eb-pill-meta', style: { padding: '2px 7px', fontSize: 10.5 } },
                h('span', { className: 'eb-dot', style: { background: permissionColor(perms.mode) } }),
                permissionShort(perms.mode),
              ),
            ),
            bot.tagline
              ? h('div', { className: 'eb-tk-tools', style: { fontSize: 11.5, marginTop: 1 } }, bot.tagline)
              : null,
          ),
        ),
        h(
          'div',
          { className: 'eb-dock-chips' },
          starters.map((st) =>
            h(
              'button',
              {
                key: st.label,
                type: 'button',
                className: 'eb-starter-chip',
                onClick: () => onInsertPrompt(st.text),
              },
              st.label,
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'eb-btn eb-btn-quiet eb-btn-sm',
              style: { padding: '4px 8px' },
              onClick: onOpenBots,
              title: 'Open Bots roster',
            },
            'All Bots',
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'eb-btn eb-btn-quiet eb-btn-sm',
              style: { padding: '4px 7px' },
              onClick: () => setDismissed(true),
              title: 'Hide banner',
            },
            'x',
          ),
        ),
      )
    }

    function InspectorModal({ bot, initialTab, onClose, onChat, onEdit, onValidate }) {
      const [tab, setTab] = React.useState(initialTab || 'overview')
      const [validating, setValidating] = React.useState(false)
      const [valResult, setValResult] = React.useState(null)
      const [valError, setValError] = React.useState('')
      if (!bot) return null

      const skills = Array.isArray(bot.skills) ? bot.skills : []
      const toolkits = Array.isArray(bot.toolkits) ? bot.toolkits : []
      const workflows = Array.isArray(bot.workflows) ? bot.workflows : []
      const perms = (bot.permissions && typeof bot.permissions === 'object' ? bot.permissions : {}) || {}
      const confirmList = Array.isArray(perms.requireConfirmFor) ? perms.requireConfirmFor : []
      const composioSources = Array.isArray(bot.composioSources) ? bot.composioSources : []
      const activeSkill = tab.startsWith('skill:')
        ? skills.find((s) => s.name === tab.slice(6))
        : null

      const runValidationNow = async () => {
        if (!onValidate) return
        setValidating(true)
        setValError('')
        try {
          const res = await onValidate(bot.id)
          setValResult(res)
        } catch (err) {
          setValError(err instanceof Error ? err.message : String(err))
        } finally {
          setValidating(false)
        }
      }

      return h(
        'div',
        { className: 'eb-backdrop', onClick: (e) => { if (e.target === e.currentTarget) onClose() } },
        h(
          'div',
          { className: 'eb-modal' },
          h(
            'div',
            { className: 'eb-modal-head' },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 } },
              h(BotAvatar, { bot, size: 46, online: true }),
              h(
                'div',
                { style: { minWidth: 0 } },
                h('div', { style: { fontWeight: 700, fontSize: 15.5 } }, bot.name),
                h('div', { className: 'eb-tk-tools' }, permissionLabel(perms.mode) + ' · 350k smart memory'),
              ),
            ),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Close'),
          ),
          h(
            'div',
            { className: 'eb-tabs' },
            h('button', { type: 'button', className: 'eb-tab' + (tab === 'overview' ? ' eb-tab-active' : ''), onClick: () => setTab('overview') }, 'Overview'),
            h('button', { type: 'button', className: 'eb-tab' + (tab === 'validation' ? ' eb-tab-active' : ''), onClick: () => setTab('validation') }, 'Rules & Checks'),
            h('button', { type: 'button', className: 'eb-tab' + (tab === 'toolkits' ? ' eb-tab-active' : ''), onClick: () => setTab('toolkits') }, 'Powers (' + toolkits.length + ')'),
            ...skills.map((s) =>
              h(
                'button',
                {
                  key: s.name,
                  type: 'button',
                  className: 'eb-tab' + (tab === 'skill:' + s.name ? ' eb-tab-active' : ''),
                  onClick: () => setTab('skill:' + s.name),
                },
                s.name,
              ),
            ),
          ),
          h(
            'div',
            { className: 'eb-modal-body' },
            tab === 'overview'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                  bot.tagline ? h('p', { style: { margin: 0, fontSize: 14, fontWeight: 600 } }, bot.tagline) : null,
                  workflows.length > 0
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Linked Workflows'),
                        h('div', { className: 'eb-chip-row eb-chip-row-left' }, workflows.map((wf) => h('span', { key: wf, className: 'eb-wf-chip' }, wf))),
                      )
                    : null,
                  bot.workflow ? h('div', null, h('div', { className: 'eb-section-label' }, 'How It Works'), h('pre', { className: 'eb-pre' }, bot.workflow)) : null,
                  bot.communicationStyle ? h('div', null, h('div', { className: 'eb-section-label' }, 'How It Talks'), h('pre', { className: 'eb-pre' }, bot.communicationStyle)) : null,
                  h(
                    'div',
                    null,
                    h('div', { className: 'eb-section-label' }, 'Safety Rules'),
                    h(
                      'div',
                      { className: 'eb-tk-card' },
                      h('div', { style: { fontWeight: 650, fontSize: 13 } }, permissionLabel(perms.mode)),
                      confirmList.length > 0 ? h('div', { className: 'eb-desc' }, 'Always asks before: ' + confirmList.join(', ')) : null,
                      perms.rules ? h('div', { className: 'eb-desc' }, perms.rules) : null,
                    ),
                  ),
                  composioSources.length > 0
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Baked from Composio'),
                        h('div', { className: 'eb-chip-row eb-chip-row-left' }, composioSources.map((src) => h('span', { key: src.slug, className: 'eb-pill-meta' }, src.title || src.slug))),
                      )
                    : null,
                )
              : null,
            tab === 'validation'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                    h(
                      'div',
                      null,
                      h('div', { style: { fontWeight: 650, fontSize: 14 } }, 'Quality & Safety Verification'),
                      h('div', { className: 'eb-desc' }, 'Checks skills, rules, workflows, secrets, and validator scripts.'),
                    ),
                    h('button', { type: 'button', className: 'eb-btn eb-btn-primary eb-btn-sm', disabled: validating, onClick: runValidationNow }, validating ? 'Checking...' : 'Run Checks'),
                  ),
                  valError ? h('div', { className: 'eb-error', style: { marginBottom: 0 } }, valError) : null,
                  valResult
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        h('div', { className: 'eb-val-row ' + (valResult.ok ? 'eb-val-pass' : 'eb-val-fail'), style: { fontWeight: 650 } }, h('span', null, valResult.ok ? 'ALL CHECKS PASSED' : 'NEEDS ATTENTION'), h('span', null, valResult.summary)),
                        ...(valResult.checks || []).map((c, idx) =>
                          h('div', { key: idx, className: 'eb-val-row ' + (c.ok ? 'eb-val-pass' : 'eb-val-fail') }, h('div', null, h('strong', null, (c.ok ? 'PASS' : 'FAIL') + ' · ' + c.name), h('div', { className: 'eb-desc' }, c.detail)), h('span', { className: 'eb-pill-meta' }, c.source || 'check')),
                        ),
                      )
                    : null,
                  h('div', { className: 'eb-section-label', style: { marginTop: 4 } }, 'Attached Skills'),
                  skills.length === 0
                    ? h('div', { className: 'eb-desc' }, 'No skills attached yet.')
                    : skills.map((s) =>
                        h(
                          'div',
                          { key: s.name, className: 'eb-tk-card' },
                          h('div', { className: 'eb-tk-card-top' }, s.hardEnforced ? h(ShieldIcon) : null, h('span', null, s.name), h('span', { className: 'eb-pill-meta' }, s.hardEnforced ? 'Rule-Enforced' : 'Guide')),
                          s.references && s.references.length ? h('div', { className: 'eb-tk-tools' }, 'References: ' + s.references.join(', ')) : null,
                          s.validators && s.validators.length ? h('div', { className: 'eb-tk-tools' }, 'Validators: ' + s.validators.join(', ')) : null,
                        ),
                      ),
                )
              : null,
            tab === 'toolkits'
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                  toolkits.length === 0
                    ? h('div', { className: 'eb-desc' }, 'No powers enabled.')
                    : toolkits.map((tk) =>
                        h('div', { key: tk.id, className: 'eb-tk-card' }, h('div', { className: 'eb-tk-card-top' }, h('span', { className: 'eb-tk-kind eb-kind-' + (tk.kind || 'tool') }, tk.kind || 'tool'), h('span', null, tk.label)), tk.description ? h('div', { className: 'eb-desc' }, tk.description) : null),
                      ),
                )
              : null,
            activeSkill
              ? h(
                  'div',
                  null,
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 } },
                    h('span', { className: 'eb-pill-meta' }, activeSkill.fromComposio ? 'Baked from Composio' : 'Source: ' + activeSkill.source),
                    activeSkill.hardEnforced ? h('span', { className: 'eb-pill-meta', style: { color: '#059669' } }, 'Rule-Enforced') : null,
                  ),
                  h('pre', { className: 'eb-pre' }, activeSkill.found ? activeSkill.content || '(Empty SKILL.md)' : 'SKILL.md was not found in skill folders.'),
                )
              : null,
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet', onClick: onClose }, 'Close'),
            h('div', { style: { display: 'flex', gap: 8 } }, h('button', { type: 'button', className: 'eb-btn', onClick: () => onEdit(bot) }, 'Edit'), h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: () => onChat(bot) }, 'Chat Now')),
          ),
        ),
      )
    }

    function BotBuilderModal({ mode, initialBot, availableSkills, availableWorkflows, presetAvatars, onClose, onSave }) {
      const isEdit = mode === 'edit' && Boolean(initialBot)
      const initPerms = (isEdit && initialBot.permissions) || {}
      const initStyle = isEdit ? initialBot.communicationStyle || '' : TONE_PRESETS[0].text

      const [step, setStep] = React.useState(1)
      const [selectedRole, setSelectedRole] = React.useState(isEdit ? 'custom' : '')
      const [name, setName] = React.useState(isEdit ? initialBot.name || '' : '')
      const [tagline, setTagline] = React.useState(isEdit ? initialBot.tagline || '' : '')
      const [accent, setAccent] = React.useState((isEdit && initialBot.accent) || ACCENT_PRESETS[0])
      const [avatarChoice, setAvatarChoice] = React.useState(
        (isEdit && initialBot.avatar) || (presetAvatars && presetAvatars[0] ? presetAvatars[0].id : 'preset:builder'),
      )
      const [customAvatarDataUrl, setCustomAvatarDataUrl] = React.useState('')
      const [selectedToolkits, setSelectedToolkits] = React.useState(
        isEdit && Array.isArray(initialBot.toolkits)
          ? initialBot.toolkits.map((t) => t.id)
          : ['composio', 'filesystem', 'ecom-bots'],
      )
      const [toneId, setToneId] = React.useState(detectToneId(initStyle))
      const [communicationStyle, setCommunicationStyle] = React.useState(initStyle)
      const [permMode, setPermMode] = React.useState(initPerms.mode || 'workspace-write')
      const [workflow, setWorkflow] = React.useState(isEdit ? initialBot.workflow || '' : '')
      const [selectedWorkflows, setSelectedWorkflows] = React.useState(isEdit && Array.isArray(initialBot.workflows) ? initialBot.workflows : [])
      const [confirmFor, setConfirmFor] = React.useState(
        Array.isArray(initPerms.requireConfirmFor) ? initPerms.requireConfirmFor.join(', ') : 'spending money, sending messages, deleting files, publishing live',
      )
      const [permRules, setPermRules] = React.useState(initPerms.rules || '')
      const [instructions, setInstructions] = React.useState(isEdit ? initialBot.instructions || '' : '')
      const [selectedSkills, setSelectedSkills] = React.useState(isEdit && Array.isArray(initialBot.skills) ? initialBot.skills.map((s) => s.name) : [])
      const [starterSkillName, setStarterSkillName] = React.useState('')
      const [starterSkillDesc, setStarterSkillDesc] = React.useState('')
      const [starterSkillBody, setStarterSkillBody] = React.useState('')
      const [showAdvanced, setShowAdvanced] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [err, setErr] = React.useState('')

      const toggleItem = (list, setList, value) => {
        if (list.includes(value)) setList(list.filter((x) => x !== value))
        else setList([...list, value])
      }

      const applyRoleTemplate = (tpl) => {
        setSelectedRole(tpl.id)
        setErr('')
        setName(tpl.name || '')
        setTagline(tpl.tagline || '')
        setAccent(tpl.accent)
        setCustomAvatarDataUrl('')
        setAvatarChoice(tpl.avatar)
        setSelectedToolkits(tpl.toolkits)
        setPermMode(tpl.permMode)
        setWorkflow(tpl.workflow || '')
        const tone = TONE_PRESETS.find((t) => t.id === tpl.toneId) || TONE_PRESETS[0]
        setToneId(tone.id)
        setCommunicationStyle(tone.text)
      }

      const previewAvatarUrl = React.useMemo(() => {
        if (customAvatarDataUrl) return customAvatarDataUrl
        const hit = (presetAvatars || []).find((a) => a.id === avatarChoice)
        return hit ? hit.dataUrl : (isEdit && initialBot && initialBot.avatarDataUrl) || null
      }, [customAvatarDataUrl, presetAvatars, avatarChoice, isEdit, initialBot])

      const previewPresetSlug = !customAvatarDataUrl && String(avatarChoice || '').startsWith('preset:')
        ? String(avatarChoice).slice(7).trim().toLowerCase()
        : null

      const previewBot = {
        name: name.trim() || 'Your New Bot',
        tagline: tagline.trim() || 'Pick a role or describe what it does best.',
        accent,
        avatar: customAvatarDataUrl ? undefined : avatarChoice,
        avatarDataUrl: previewAvatarUrl,
        permissions: { mode: permMode },
      }

      const handleNext = () => {
        if (step === 1 && !name.trim()) {
          setErr('Give your bot a quick name first.')
          return
        }
        setErr('')
        setStep(Math.min(3, step + 1))
      }

      const doSave = async (openChatAfter) => {
        if (!name.trim()) {
          setStep(1)
          setErr('Give your bot a quick name first.')
          return
        }
        setSaving(true)
        setErr('')
        try {
          const payload = {
            name: name.trim(),
            tagline: tagline.trim() || 'Specialist assistant bot',
            accent,
            avatar: customAvatarDataUrl ? undefined : avatarChoice,
            ...(customAvatarDataUrl ? { avatarDataUrl: customAvatarDataUrl } : {}),
            workflow: workflow.trim(),
            workflows: selectedWorkflows,
            communicationStyle: communicationStyle.trim(),
            permissions: {
              mode: permMode,
              requireConfirmFor: confirmFor.split(/[\n,]/).map((x) => x.trim()).filter(Boolean),
              rules: permRules.trim(),
            },
            agentPreset: 'standard',
            instructions: instructions.trim(),
            skills: selectedSkills,
            toolkits: PRESET_TOOLKITS.filter((tk) => selectedToolkits.includes(tk.id)),
          }
          if (!isEdit && starterSkillName.trim()) {
            payload.starterSkill = {
              name: starterSkillName.trim(),
              description: starterSkillDesc.trim() || 'Playbook for ' + name.trim(),
              body: starterSkillBody.trim() || '# Playbook\n\nAdd steps and checks here.',
            }
          }
          const saved = await onSave(payload, isEdit ? initialBot.id : null, { openChat: openChatAfter })
          if (saved !== false) onClose()
        } catch (error) {
          setErr(error instanceof Error ? error.message : String(error))
        } finally {
          setSaving(false)
        }
      }

      const stepItems = [
        { n: 1, label: 'Identity' },
        { n: 2, label: 'Powers & Tone' },
        { n: 3, label: 'Launch' },
      ]

      return h(
        'div',
        { className: 'eb-backdrop', onClick: (e) => { if (e.target === e.currentTarget) onClose() } },
        h(
          'div',
          { className: 'eb-modal eb-modal-wide' },
          h(
            'div',
            { className: 'eb-modal-head' },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' } },
              h('div', { style: { fontWeight: 700, fontSize: 16 } }, isEdit ? 'Edit Bot' : 'Create a Bot'),
              h(
                'div',
                { className: 'eb-stepper' },
                stepItems.map((it) =>
                  h(
                    'button',
                    {
                      key: it.n,
                      type: 'button',
                      className: 'eb-step-pill' + (step === it.n ? ' eb-step-active' : step > it.n ? ' eb-step-done' : ''),
                      onClick: () => {
                        if (it.n > 1 && !name.trim()) {
                          setErr('Give your bot a quick name first.')
                          return
                        }
                        setErr('')
                        setStep(it.n)
                      },
                    },
                    h('span', null, it.n + '. ' + it.label),
                  ),
                ),
              ),
            ),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Close'),
          ),
          h(
            'div',
            { className: 'eb-wizard-body' },
            h(
              'div',
              { className: 'eb-wizard-main' },
              err ? h('div', { className: 'eb-error' }, err) : null,
              step === 1
                ? h(
                    'div',
                    null,
                    !isEdit
                      ? h(
                          'div',
                          { className: 'eb-field' },
                          h('label', null, 'Start with a Role (1 click)'),
                          h(
                            'div',
                            { className: 'eb-role-grid' },
                            ROLE_TEMPLATES.map((tpl) =>
                              h(
                                'button',
                                {
                                  key: tpl.id,
                                  type: 'button',
                                  className: 'eb-role-card' + (selectedRole === tpl.id ? ' eb-role-active' : ''),
                                  onClick: () => applyRoleTemplate(tpl),
                                },
                                h('span', { className: 'eb-role-title' }, tpl.label),
                                h('span', { className: 'eb-role-desc' }, tpl.shortDesc),
                              ),
                            ),
                          ),
                        )
                      : null,
                    presetAvatars && presetAvatars.length > 0
                      ? h(
                          'div',
                          { className: 'eb-field' },
                          h('label', null, 'Cute Mascot'),
                          h(
                            'div',
                            { className: 'eb-avatar-grid' },
                            presetAvatars.map((av) =>
                              h(
                                'button',
                                {
                                  key: av.id,
                                  type: 'button',
                                  className: 'eb-avatar-opt' + (!customAvatarDataUrl && avatarChoice === av.id ? ' eb-avatar-opt-active' : ''),
                                  onClick: () => {
                                    setCustomAvatarDataUrl('')
                                    setAvatarChoice(av.id)
                                  },
                                },
                                h(CuteBotMascot, { slug: av.slug, size: 44, title: av.label }),
                                h('span', null, av.label),
                              ),
                            ),
                            h(
                              'label',
                              { className: 'eb-btn eb-btn-sm', style: { cursor: 'pointer', marginLeft: 4 } },
                              customAvatarDataUrl ? 'Uploaded' : 'Upload',
                              h('input', {
                                type: 'file',
                                accept: 'image/png,image/jpeg,image/webp',
                                style: { display: 'none' },
                                onChange: (e) => {
                                  const file = e.target.files && e.target.files[0]
                                  if (!file) return
                                  const reader = new FileReader()
                                  reader.onload = () => {
                                    const img = new Image()
                                    img.onload = () => {
                                      const canvas = document.createElement('canvas')
                                      canvas.width = 256
                                      canvas.height = 256
                                      const ctx2d = canvas.getContext('2d')
                                      const scale = Math.max(256 / img.width, 256 / img.height)
                                      const w = img.width * scale
                                      const hgt = img.height * scale
                                      ctx2d.drawImage(img, (256 - w) / 2, (256 - hgt) / 2, w, hgt)
                                      setCustomAvatarDataUrl(canvas.toDataURL('image/png'))
                                    }
                                    img.src = String(reader.result || '')
                                  }
                                  reader.readAsDataURL(file)
                                },
                              }),
                            ),
                          ),
                        )
                      : null,
                    h(
                      'div',
                      { className: 'eb-row-2' },
                      h('div', { className: 'eb-field' }, h('label', null, 'Bot Name'), h('input', { className: 'eb-input', placeholder: 'e.g. Research Scout, Ad Writer', value: name, onChange: (e) => setName(e.target.value) })),
                      h(
                        'div',
                        { className: 'eb-field' },
                        h('label', null, 'Theme Color'),
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', gap: 9, paddingTop: 7 } },
                          ACCENT_PRESETS.map((col) =>
                            h('button', {
                              key: col,
                              type: 'button',
                              title: col,
                              onClick: () => setAccent(col),
                              style: {
                                width: 24,
                                height: 24,
                                borderRadius: 999,
                                border: accent === col ? '2.5px solid var(--dsw-alias-label-primary, #111827)' : '2px solid transparent',
                                background: col,
                                cursor: 'pointer',
                              },
                            }),
                          ),
                        ),
                      ),
                    ),
                    h('div', { className: 'eb-field', style: { marginBottom: 4 } }, h('label', null, 'One-Line Job'), h('input', { className: 'eb-input', placeholder: 'What should this bot help you do best?', value: tagline, onChange: (e) => setTagline(e.target.value) })),
                  )
                : null,
              step === 2
                ? h(
                    'div',
                    null,
                    h(
                      'div',
                      { className: 'eb-field' },
                      h('label', null, 'Pick Its Powers'),
                      h(
                        'div',
                        { className: 'eb-power-grid' },
                        PRESET_TOOLKITS.map((tk) => {
                          const on = selectedToolkits.includes(tk.id)
                          return h(
                            'button',
                            { key: tk.id, type: 'button', className: 'eb-power-card' + (on ? ' eb-power-active' : ''), onClick: () => toggleItem(selectedToolkits, setSelectedToolkits, tk.id) },
                            h('div', null, h('div', { style: { fontSize: 13, fontWeight: 650 } }, tk.label), h('div', { className: 'eb-role-desc', style: { marginTop: 2 } }, tk.shortDesc)),
                            h('span', { className: 'eb-power-check' + (on ? ' eb-power-check-on' : '') }, on ? '✓' : ''),
                          )
                        }),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'eb-field' },
                      h('label', null, 'How Should It Talk?'),
                      h(
                        'div',
                        { className: 'eb-tone-row' },
                        TONE_PRESETS.map((tp) =>
                          h(
                            'button',
                            {
                              key: tp.id,
                              type: 'button',
                              className: 'eb-tone-pill' + (toneId === tp.id ? ' eb-tone-active' : ''),
                              onClick: () => {
                                setToneId(tp.id)
                                if (tp.id !== 'custom') setCommunicationStyle(tp.text)
                              },
                            },
                            tp.label,
                          ),
                        ),
                      ),
                      h('textarea', {
                        className: 'eb-textarea',
                        rows: 2,
                        style: { marginTop: 6 },
                        placeholder: 'Describe tone, brevity, and formatting rules...',
                        value: communicationStyle,
                        onChange: (e) => {
                          setCommunicationStyle(e.target.value)
                          setToneId(detectToneId(e.target.value))
                        },
                      }),
                    ),
                    h(
                      'div',
                      { className: 'eb-field', style: { marginBottom: 4 } },
                      h('label', null, 'Safety Level'),
                      h(
                        'div',
                        { className: 'eb-safety-grid' },
                        SAFETY_OPTIONS.map((opt) =>
                          h(
                            'button',
                            { key: opt.id, type: 'button', className: 'eb-role-card' + (permMode === opt.id ? ' eb-role-active' : ''), onClick: () => setPermMode(opt.id) },
                            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } }, h('span', { className: 'eb-dot', style: { background: opt.color } }), h('span', { className: 'eb-role-title' }, opt.label)),
                            h('span', { className: 'eb-role-desc' }, opt.desc),
                          ),
                        ),
                      ),
                    ),
                  )
                : null,
              step === 3
                ? h(
                    'div',
                    null,
                    h(
                      'div',
                      { className: 'eb-tk-card', style: { marginBottom: 14, gap: 8 } },
                      h('div', { style: { fontWeight: 700, fontSize: 14 } }, 'Ready to launch ' + (name.trim() || 'your bot') + '!'),
                      h('div', { className: 'eb-desc' }, 'It gets its own dedicated chat with 350k smart memory, ' + selectedToolkits.length + ' enabled powers, and ' + permissionLabel(permMode).toLowerCase() + ' safety rules.'),
                    ),
                    h('button', { type: 'button', className: 'eb-adv-toggle', onClick: () => setShowAdvanced(!showAdvanced) }, h('span', null, 'Advanced: Steps, Skills, Workflows & Rules'), h('span', { className: 'eb-tk-tools' }, showAdvanced ? 'Hide' : 'Customize')),
                    showAdvanced
                      ? h(
                          'div',
                          { className: 'eb-adv-panel' },
                          h('div', { className: 'eb-field' }, h('label', null, 'How It Works (Step-by-Step)'), h('textarea', { className: 'eb-textarea', rows: 3, value: workflow, onChange: (e) => setWorkflow(e.target.value) })),
                          h('div', { className: 'eb-field' }, h('label', null, 'Always Ask Before'), h('input', { className: 'eb-input', value: confirmFor, onChange: (e) => setConfirmFor(e.target.value) })),
                          h('div', { className: 'eb-field' }, h('label', null, 'Extra Permission Rules'), h('input', { className: 'eb-input', value: permRules, onChange: (e) => setPermRules(e.target.value) })),
                          h('div', { className: 'eb-field' }, h('label', null, 'Extra Instructions'), h('textarea', { className: 'eb-textarea', rows: 2, value: instructions, onChange: (e) => setInstructions(e.target.value) })),
                          availableSkills.length > 0
                            ? h('div', { className: 'eb-field' }, h('label', null, 'Shared Skills'), h('div', { className: 'eb-check-grid' }, availableSkills.map((sk) => h('label', { key: sk.name, className: 'eb-check-item' }, h('input', { type: 'checkbox', checked: selectedSkills.includes(sk.name), onChange: () => toggleItem(selectedSkills, setSelectedSkills, sk.name) }), h('span', { style: { fontWeight: 600 } }, sk.name)))))
                            : null,
                          availableWorkflows && availableWorkflows.length > 0
                            ? h('div', { className: 'eb-field' }, h('label', null, 'Workflow Blueprints'), h('div', { className: 'eb-check-grid' }, availableWorkflows.map((wf) => h('label', { key: wf.id, className: 'eb-check-item' }, h('input', { type: 'checkbox', checked: selectedWorkflows.includes(wf.id), onChange: () => toggleItem(selectedWorkflows, setSelectedWorkflows, wf.id) }), h('span', { style: { fontWeight: 600 } }, wf.name)))))
                            : null,
                          !isEdit
                            ? h(
                                'div',
                                { className: 'eb-field', style: { marginBottom: 0 } },
                                h('label', null, 'Create New Bot Skill (optional)'),
                                h('div', { className: 'eb-row-2' }, h('input', { className: 'eb-input', placeholder: 'skill-slug', value: starterSkillName, onChange: (e) => setStarterSkillName(e.target.value) }), h('input', { className: 'eb-input', placeholder: '1-line description', value: starterSkillDesc, onChange: (e) => setStarterSkillDesc(e.target.value) })),
                                starterSkillName.trim() ? h('textarea', { className: 'eb-textarea', rows: 3, style: { marginTop: 6 }, placeholder: 'Starter SKILL.md steps...', value: starterSkillBody, onChange: (e) => setStarterSkillBody(e.target.value) }) : null,
                              )
                            : null,
                        )
                      : null,
                  )
                : null,
            ),
            h(
              'div',
              { className: 'eb-wizard-side' },
              h('div', { className: 'eb-section-label', style: { alignSelf: 'flex-start', marginBottom: 0 } }, 'Live Preview'),
              h(
                'div',
                { className: 'eb-preview-card' },
                h(
                  'div',
                  { className: 'eb-card-hero', style: { background: 'linear-gradient(155deg, ' + accent + '26 0%, transparent 78%)' } },
                  h('span', { className: 'eb-card-safety' }, h('span', { className: 'eb-dot', style: { background: permissionColor(permMode) } }), permissionShort(permMode)),
                  h(BotAvatar, { bot: previewBot, size: 80, online: true, presetSlug: previewPresetSlug }),
                  h('div', null, h('div', { className: 'eb-card-title' }, previewBot.name), h('p', { className: 'eb-card-tagline' }, previewBot.tagline)),
                ),
                h(
                  'div',
                  { className: 'eb-card-body', style: { paddingTop: 4 } },
                  h(
                    'div',
                    { className: 'eb-chip-row' },
                    selectedToolkits.slice(0, 3).map((id) => {
                      const tk = PRESET_TOOLKITS.find((x) => x.id === id)
                      return tk ? h('span', { key: id, className: 'eb-pill-meta' }, tk.label) : null
                    }),
                    selectedToolkits.length > 3 ? h('span', { className: 'eb-pill-meta' }, '+' + (selectedToolkits.length - 3)) : null,
                  ),
                ),
              ),
              h('div', { className: 'eb-tk-tools', style: { textAlign: 'center', lineHeight: 1.4 } }, '350k smart memory included. Teams up with other bots in parallel.'),
            ),
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet', onClick: () => (step === 1 ? onClose() : setStep(step - 1)) }, step === 1 ? 'Cancel' : 'Back'),
            h(
              'div',
              { style: { display: 'flex', gap: 8 } },
              step < 3
                ? h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: handleNext }, 'Next')
                : h(
                    React.Fragment,
                    null,
                    h('button', { type: 'button', className: 'eb-btn', disabled: saving, onClick: () => doSave(false) }, saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Only'),
                    h('button', { type: 'button', className: 'eb-btn eb-btn-primary', disabled: saving, onClick: () => doSave(true) }, saving ? 'Saving...' : isEdit ? 'Save & Chat' : 'Create & Chat'),
                  ),
            ),
          ),
        ),
      )
    }

    function createBotsPage(ctx) {
      return function BotsPage() {
        const [bots, setBots] = React.useState(cachedBotsList)
        const [availableSkills, setAvailableSkills] = React.useState([])
        const [presetAvatars, setPresetAvatars] = React.useState([])
        const [availableWorkflows, setAvailableWorkflows] = React.useState([])
        const [readiness, setReadiness] = React.useState(null)
        const [hideReadiness, setHideReadiness] = React.useState(() => {
          try { return typeof localStorage !== 'undefined' && localStorage.getItem('eb-hide-readiness') === '1' } catch { return false }
        })
        const [loading, setLoading] = React.useState(cachedBotsList.length === 0)
        const [error, setError] = React.useState('')
        const [query, setQuery] = React.useState('')
        const [inspector, setInspector] = React.useState(null)
        const [formModal, setFormModal] = React.useState(null)
        const [confirmDeleteId, setConfirmDeleteId] = React.useState(null)

        const loadBots = React.useCallback(async () => {
          setError('')
          try {
            const [res, readyRes, wfRes] = await Promise.all([
              ctx.connection.rpc.call('/ecom-bots', 'list', {}),
              ctx.connection.rpc.call('/ecom-bots', 'readiness', {}).catch(() => null),
              ctx.connection.rpc.call('/ecom-workflows', 'list', {}).catch(() => null),
            ])
            if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Failed to load bots')
            const nextBots = Array.isArray(res.value.bots) ? res.value.bots : []
            setBots(nextBots)
            setBotsCache(nextBots)
            setAvailableSkills(Array.isArray(res.value.availableSkills) ? res.value.availableSkills : [])
            setPresetAvatars(Array.isArray(res.value.presetAvatars) ? res.value.presetAvatars : [])
            if (readyRes && readyRes.ok) setReadiness(readyRes.value)
            if (wfRes && wfRes.ok && Array.isArray(wfRes.value.workflows)) setAvailableWorkflows(wfRes.value.workflows)
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadBots()
          if (consumePendingOpenCreate()) setFormModal({ mode: 'create', bot: null })
          const offReset = typeof ctx.on === 'function' ? ctx.on('connection/reset', () => loadBots()) : null
          const offCreate = subscribeOpenCreate(() => {
            if (consumePendingOpenCreate()) setFormModal({ mode: 'create', bot: null })
          })
          return () => {
            if (typeof offReset === 'function') offReset()
            offCreate()
          }
        }, [loadBots])

        const handleValidateBot = async (botId) => {
          const res = await ctx.connection.rpc.call('/ecom-bots', 'validate', { botId })
          if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Validation failed')
          return res.value
        }

        const toggleHideReadiness = (hide) => {
          setHideReadiness(hide)
          try {
            if (typeof localStorage !== 'undefined') {
              if (hide) localStorage.setItem('eb-hide-readiness', '1')
              else localStorage.removeItem('eb-hide-readiness')
            }
          } catch { /* ignore */ }
        }

        const openInspector = async (botId, initialTab) => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-bots', 'get', { botId })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to inspect bot')
            return
          }
          setInspector({ bot: res.value, initialTab: initialTab || 'overview' })
        }

        const openEditor = async (bot) => {
          setError('')
          const res = await ctx.connection.rpc.call('/ecom-bots', 'get', { botId: bot.id })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to load bot for editing')
            return
          }
          setInspector(null)
          setFormModal({ mode: 'edit', bot: res.value })
        }

        const handleChat = (bot) => {
          setActiveBotId(bot.id)
          ctx.uiWorkspace.startSession(undefined, { agentPreset: bot.presetId || 'bot-' + bot.id })
          setInspector(null)
        }

        const handleBuildWithAI = () => {
          const builder = bots.find((b) => b.id === 'harness-builder')
          const presetId = (builder && builder.presetId) || 'bot-harness-builder'
          setActiveBotId('harness-builder')
          pendingAutoPrompt = { presetId, text: GRILL_ME_PROMPT, ts: Date.now() }
          ctx.uiWorkspace.startSession(undefined, { agentPreset: presetId, prompt: GRILL_ME_PROMPT, whenDraftExists: 'replace' })
        }

        const handleSaveBot = async (payload, botId, opts) => {
          const endpoint = botId ? 'update' : 'create'
          const body = botId ? { botId, patch: payload } : payload
          const res = await ctx.connection.rpc.call('/ecom-bots', endpoint, body)
          if (!res || !res.ok) throw new Error((res && res.error && res.error.message) || 'Failed to save bot')
          await loadBots()
          if (opts && opts.openChat && res.value) {
            setActiveBotId(res.value.id)
            ctx.uiWorkspace.startSession(undefined, { agentPreset: res.value.presetId || 'bot-' + res.value.id })
          }
          return true
        }

        const handleDelete = async (botId) => {
          const res = await ctx.connection.rpc.call('/ecom-bots', 'delete', { botId })
          if (!res || !res.ok) {
            setError((res && res.error && res.error.message) || 'Failed to delete bot')
            return
          }
          setConfirmDeleteId(null)
          await loadBots()
        }

        const q = query.trim().toLowerCase()
        const filtered = q
          ? bots.filter((b) => [b.name, b.id, b.tagline, ...(b.skills || []).map((s) => s.name), ...(b.toolkits || []).map((t) => t.label)].join(' ').toLowerCase().includes(q))
          : bots
        const missingItems = readiness && Array.isArray(readiness.items) ? readiness.items.filter((i) => !i.ready) : []

        return h(
          'div',
          { className: 'eb-page' },
          h(
            'div',
            { className: 'eb-wrap' },
            h(
              'div',
              { className: 'eb-header' },
              h('div', null, h('h1', { className: 'eb-title' }, 'Bots'), h('p', { className: 'eb-subtitle' }, 'Pick a bot to chat, or create a new one in seconds.')),
              h(
                'div',
                { className: 'eb-controls' },
                bots.length > 1 ? h('input', { className: 'eb-input eb-search', placeholder: 'Search bots...', value: query, onChange: (e) => setQuery(e.target.value) }) : null,
                h('button', { type: 'button', className: 'eb-btn', onClick: handleBuildWithAI }, 'Build with AI'),
                h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: () => setFormModal({ mode: 'create', bot: null }) }, '+ New Bot'),
              ),
            ),
            error ? h('div', { className: 'eb-error' }, error) : null,
            missingItems.length > 0 && !hideReadiness
              ? h(
                  'div',
                  { className: 'eb-status-strip' },
                  h('span', null, 'Optional setup remaining: ' + missingItems.map((i) => (i.id === 'composio' ? 'Connect Composio in Settings' : i.label)).join(' · ')),
                  h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', style: { padding: '2px 8px' }, onClick: () => toggleHideReadiness(true) }, 'Dismiss'),
                )
              : null,
            loading
              ? h('div', { className: 'eb-empty' }, 'Loading bots...')
              : h(
                  'div',
                  { className: 'eb-grid' },
                  filtered.map((bot) => {
                    const skills = Array.isArray(bot.skills) ? bot.skills : []
                    const workflows = Array.isArray(bot.workflows) ? bot.workflows : []
                    const toolkits = Array.isArray(bot.toolkits) ? bot.toolkits : []
                    const perms = (bot.permissions && typeof bot.permissions === 'object' ? bot.permissions : {}) || {}
                    const shownSkills = skills.slice(0, 2)
                    const extraSkills = Math.max(0, skills.length - shownSkills.length)
                    return h(
                      'div',
                      { key: bot.id, className: 'eb-card' },
                      h(
                        'div',
                        { className: 'eb-card-click', onClick: () => handleChat(bot) },
                        h(
                          'div',
                          { className: 'eb-card-hero', style: { background: 'linear-gradient(155deg, ' + (bot.accent || '#6366f1') + '24 0%, transparent 78%)' } },
                          h('span', { className: 'eb-card-safety' }, h('span', { className: 'eb-dot', style: { background: permissionColor(perms.mode) } }), permissionShort(perms.mode)),
                          h(BotAvatar, { bot, size: 74, online: true }),
                          h('div', null, h('h2', { className: 'eb-card-title' }, bot.name), bot.tagline ? h('p', { className: 'eb-card-tagline' }, bot.tagline) : null),
                        ),
                        h(
                          'div',
                          { className: 'eb-card-body' },
                          h(
                            'div',
                            { className: 'eb-chip-row' },
                            shownSkills.map((sk) =>
                              h('button', { key: sk.name, type: 'button', className: 'eb-skill-pill' + (sk.found ? '' : ' eb-skill-missing'), title: sk.description || sk.name, onClick: (e) => { e.stopPropagation(); openInspector(bot.id, 'skill:' + sk.name) } }, sk.hardEnforced ? h(ShieldIcon) : null, sk.name),
                            ),
                            extraSkills > 0 ? h('span', { className: 'eb-pill-meta' }, '+' + extraSkills) : null,
                            workflows.length > 0 ? h('span', { className: 'eb-wf-chip' }, workflows[0]) : toolkits.length > 0 ? h('span', { className: 'eb-pill-meta' }, toolkits.length + ' powers') : null,
                          ),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'eb-card-foot' },
                        h('button', { type: 'button', className: 'eb-btn eb-btn-primary eb-btn-sm', style: { flex: 1 }, onClick: () => handleChat(bot) }, 'Chat'),
                        h('button', { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openEditor(bot) }, 'Edit'),
                        h('button', { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openInspector(bot.id, 'overview') }, 'Inspect'),
                        confirmDeleteId === bot.id
                          ? h(React.Fragment, null, h('button', { type: 'button', className: 'eb-btn eb-btn-danger eb-btn-sm', onClick: () => handleDelete(bot.id) }, 'Yes'), h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: () => setConfirmDeleteId(null) }, 'No'))
                          : h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', title: 'Delete bot', onClick: () => setConfirmDeleteId(bot.id) }, 'Delete'),
                      ),
                    )
                  }),
                  !q
                    ? h(
                        'button',
                        { type: 'button', className: 'eb-card-new', onClick: () => setFormModal({ mode: 'create', bot: null }) },
                        h('span', { className: 'eb-card-new-circle' }, '+'),
                        h('strong', { style: { fontSize: 15, color: 'var(--dsw-alias-label-primary, #111827)' } }, 'Create a New Bot'),
                        h('span', { className: 'eb-desc', style: { maxWidth: 200 } }, 'Pick a role, choose its portrait, and start chatting in seconds.'),
                      )
                    : null,
                ),
          ),
          inspector ? h(InspectorModal, { bot: inspector.bot, initialTab: inspector.initialTab, onClose: () => setInspector(null), onChat: handleChat, onEdit: openEditor, onValidate: handleValidateBot }) : null,
          formModal ? h(BotBuilderModal, { mode: formModal.mode, initialBot: formModal.bot, availableSkills, availableWorkflows, presetAvatars, onClose: () => setFormModal(null), onSave: handleSaveBot }) : null,
        )
      }
    }

    const inject = ['slots', 'connection', 'uiWorkspace']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-bots: styles')
      } else {
        ensureStyles()
      }

      void ensureBotsLoaded(ctx)

      const BotsPage = createBotsPage(ctx)
      const SidebarBotsPanel = createSidebarBotsPanel(ctx)
      const SidebarBottomMore = createSidebarBottomMore(ctx)

      ctx.effect(
        () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, BotsPage)),
        'ecom-bots: main page',
      )

      // Pure-work GrokBot left sidebar: bots list on top, New Session right below.
      try {
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.session.action', () =>
              ctx.slots.register({ name: 'sidebar.session.action', id: 'ecom-sidebar-bots', order: 5 }, SidebarBotsPanel),
            ),
          'ecom-bots: sidebar bots list',
        )
      } catch {
        // Non-fatal fallback if slot changes in future DSH builds.
      }

      // Bottom-left More menu consolidating Manage Bots, Create a Bot, Plugins, and Automations.
      try {
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.footer.action', () =>
              ctx.slots.register({ name: 'sidebar.footer.action', id: 'ecom-sidebar-more', order: 10 }, SidebarBottomMore),
            ),
          'ecom-bots: bottom-left more menu',
        )
      } catch {
        // Non-fatal fallback.
      }

      // Worker-friendly plain-English tool activity cards (lowest priority shadows built-in rows).
      try {
        ctx.effect(
          () =>
            ctx.slots.inject('tool.call.toolview', function* () {
              for (const toolName of WORKER_TOOL_NAMES) {
                yield ctx.slots.register(
                  { name: 'tool.call.toolview', key: toolName, priority: -10 },
                  WorkerToolCard,
                )
              }
            }),
          'ecom-bots: worker tool activity cards',
        )
      } catch {
        // Non-fatal fallback.
      }

      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['sessions'], (sCtx) => {
            const SessionRowBotAvatar = createSessionRowBotAvatar(sCtx)
            sCtx.effect(
              () =>
                sCtx.slots.inject('sidebar.session.row.leading', () =>
                  sCtx.slots.register(
                    { name: 'sidebar.session.row.leading', id: 'ecom-session-bot-avatar', order: 5 },
                    SessionRowBotAvatar,
                  ),
                ),
              'ecom-bots: session row bot portrait',
            )

            sCtx.effect(
              () =>
                sCtx.slots.inject('conversation.input.dock', () =>
                  sCtx.slots.register(
                    {
                      name: 'conversation.input.dock',
                      id: 'ecom-bot-identity',
                      order: 5,
                      inject: (sessionId) => {
                        void ensureBotsLoaded(ctx)
                        return {
                          onInsertPrompt: (text) => {
                            const binding = sCtx.sessions && typeof sCtx.sessions.binding === 'function' ? sCtx.sessions.binding(sessionId) : undefined
                            const conv = typeof ctx.get === 'function' ? ctx.get('conversation') : undefined
                            if (binding && conv && conv.input && typeof conv.input.requestDraftInitialization === 'function') {
                              conv.input.requestDraftInitialization(binding, { prompt: text, whenDraftExists: 'replace' })
                            }
                            const ed = document.querySelector('[contenteditable="true"]')
                            if (ed && typeof ed.focus === 'function') ed.focus()
                          },
                          onOpenBots: () => {
                            const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
                            if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID)
                          },
                        }
                      },
                    },
                    BotChatDock,
                  ),
                ),
              'ecom-bots: chat identity dock',
            )
          })
        }
      } catch {
        // Optional chat dock & sidebar avatar enhancements.
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
