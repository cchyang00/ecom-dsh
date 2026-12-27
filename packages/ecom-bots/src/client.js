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
      {
        id: 'google-flow-creative',
        label: 'Google Flow Creative',
        shortDesc: 'Generates images and videos in Google Flow via browser',
        kind: 'cli',
        tools: [
          'creative_flow_status',
          'creative_flow_open',
          'creative_stage_upload',
          'creative_cleanup_temp',
          'creative_ingest_downloads',
          'creative_flow_cooldown',
        ],
        description: 'Subscription image/video generation via Persistent Browser (CDP 9355) with temp upload and Downloads ingest',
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
      'Let us build a new specialist bot together. Run the fast 5-question Grill Me interview (role and name, Global vs Project-Only scope, pull Composio skills once, exact steps and tone, and permission rules) and build the bot for me.'

    const TEAM_PLAYBOOK_PROMPT =
      'Let us design a reusable subagent team playbook for this project. Ask me the goal, which specialist bots should work in parallel on disjoint file lanes, and which bot should run Stage 2 independent verification against SSOT.md.'

    const WORKFLOW_CREATOR_PROMPT =
      'Let us design a multi-bot workflow together using the workflow-creator skill. Run the fast 4-question interview (outcome and trigger, which bots run together in parallel, which tools and browser or screen actions are needed, and checks or approval pause points) and save the workflow blueprint for me.'

    const TEAMWORK_PROMPT =
      '/teamwork Split this big task across parallel specialist bots or helpers with clear ownership and an independent verification pass.'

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
      'bot_attach_project',
      'bot_team_playbook',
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
      'creative_flow_status',
      'creative_flow_open',
      'creative_stage_upload',
      'creative_cleanup_temp',
      'creative_ingest_downloads',
      'creative_flow_cooldown',
      'creative_gallery_list',
      'creative_review_decision',
      'creative_finish_video',
      'creative_generate_api',
      'creative_tts',
      'ecom_workspace_list',
      'ecom_workspace_create',
      'ecom_workspace_switch',
      'ecom_ssot_read',
      'ecom_ssot_update',
      'checkpoint_list',
      'checkpoint_create',
      'checkpoint_undo',
      'safety_guard_status',
      'routine_list',
      'routine_save',
      'routine_toggle',
      'routine_run_now',
      'cua_run_code',
      'computer_use_status',
    ]

    let cachedBotsList = []
    let cachedProjectsMap = {}
    let cachedPlaybooksList = []
    const cacheListeners = new Set()
    let activeBotIdCache = ''
    const activeBotListeners = new Set()
    let pendingAutoPrompt = null
    let pendingOpenCreate = false
    const openCreateListeners = new Set()
    let inFlightBotsLoad = null

    function setBotsCache(list, projectsMap, playbooksList) {
      cachedBotsList = Array.isArray(list) ? list : []
      if (projectsMap && typeof projectsMap === 'object') cachedProjectsMap = projectsMap
      if (Array.isArray(playbooksList)) cachedPlaybooksList = playbooksList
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
            setBotsCache(res.value.bots, res.value.projects, res.value.playbooks)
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
/* In Bots mode, hide the Workspaces section so the left sidebar becomes a pure GrokBot roster. */
html[data-ecom-side-mode='bots'] [data-slot='sidebar.workspaces'] {
  display: none !important;
}
.eb-seg {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
  padding: 2px;
  margin: 0 2px 8px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.1));
  box-sizing: border-box;
}
.eb-seg-btn {
  padding: 5px 8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
}
.eb-seg-btn-on {
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.eb-scope-pill {
  font-size: 9.5px;
  font-weight: 650;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(99, 102, 241, 0.1);
  color: #4f46e5;
  flex-shrink: 0;
}
.eb-scope-pill-proj {
  background: rgba(16, 185, 129, 0.12);
  color: #047857;
}
.eb-attach-backdrop {
  position: fixed;
  inset: 0;
  z-index: 12500;
  background: rgba(15, 23, 42, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.eb-attach-modal {
  width: 100%;
  max-width: 440px;
  border-radius: 16px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.12));
  box-shadow: 0 22px 54px rgba(0,0,0,0.22);
  overflow: hidden;
}
.eb-attach-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
  cursor: pointer;
}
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

/* Animated real Nano Banana vinyl-toy bot portraits */
.eb-avatar-img {
  display: block;
  object-fit: cover;
  border: 2px solid rgba(255, 255, 255, 0.94);
  box-shadow: 0 5px 16px rgba(30, 27, 46, 0.12);
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.22s ease;
  will-change: transform;
}
.eb-avatar-compact {
  box-shadow: 0 1px 4px rgba(30, 27, 46, 0.12);
  border-width: 1.5px;
}
.eb-avatar-float {
  animation: eb-img-float 4s ease-in-out infinite;
}
.eb-avatar-d0 { animation-delay: 0s; }
.eb-avatar-d1 { animation-delay: -0.7s; }
.eb-avatar-d2 { animation-delay: -1.4s; }
.eb-avatar-d3 { animation-delay: -2.1s; }
.eb-avatar-d4 { animation-delay: -2.8s; }
.eb-avatar-d5 { animation-delay: -3.4s; }
.eb-avatar-working {
  animation: eb-img-work 0.85s ease-in-out infinite;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.28), 0 8px 20px rgba(77, 107, 254, 0.24);
}
.eb-side-bot:hover .eb-avatar-img,
.eb-card:hover .eb-avatar-img,
.eb-avatar-opt:hover .eb-avatar-img,
.eb-hero-bot:hover .eb-avatar-img,
.eb-avatar-img:hover {
  transform: translateY(-2px) rotate(-2.5deg) scale(1.06);
  box-shadow: 0 10px 24px rgba(30, 27, 46, 0.18);
}
@keyframes eb-img-float {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-2px) scale(1.015); }
}
@keyframes eb-img-work {
  0%, 100% { transform: translateY(0px) scale(1.02, 0.98); }
  45% { transform: translateY(-4px) scale(0.98, 1.03); }
}
@media (prefers-reduced-motion: reduce) {
  .eb-avatar-float,
  .eb-avatar-working {
    animation: none !important;
  }
}

/* Clean modern GrokBot Chat UI: strip developer chrome & elevate the workspace */
[class*='wSkVaW_tabs'],
[class*='_viewTabs'],
[class*='_viewsMoreAnchor'],
[class*='_viewsMore'] {
  display: none !important;
}
[data-slot='conversation.composer.dock'],
button[aria-label*='context used'] {
  display: none !important;
}
[class*='Q51KRG_root'],
button[aria-label^='Usage '] {
  display: none !important;
}
button[aria-label^='Context injection'] {
  display: none !important;
}
[class*='pXSMma_root']:has(.eb-hero-wrap) [class*='pXSMma_headline'],
[data-conversation-region='chat']:has(.eb-hero-wrap) [class*='pXSMma_headline'] {
  display: none !important;
}
[data-content-phase='active'] .eb-hero-wrap {
  display: none !important;
}
[class*='_headerActions'] button,
[class*='_headerUtilities'] button {
  opacity: 0.45;
  transition: opacity 0.15s ease;
}
[class*='_headerActions'] button:hover,
[class*='_headerUtilities'] button:hover {
  opacity: 1;
}
[data-conversation-region='chat'] {
  background: var(--dsw-alias-bg-base, #fcfcfd);
}
[data-slot='conversation.composer.bar'] {
  border-radius: 22px !important;
  border: 1px solid rgba(17, 24, 39, 0.09) !important;
  background: var(--dsw-alias-bg-base, #ffffff) !important;
  box-shadow: 0 8px 28px rgba(17, 24, 39, 0.06), 0 1px 3px rgba(17, 24, 39, 0.04) !important;
  transition: box-shadow 0.18s ease, border-color 0.18s ease !important;
}
[data-slot='conversation.composer.bar']:focus-within {
  border-color: rgba(77, 107, 254, 0.36) !important;
  box-shadow: 0 12px 34px rgba(77, 107, 254, 0.1), 0 2px 6px rgba(17, 24, 39, 0.04) !important;
}
[class*='Sixlwa_userRow'] [class*='bubble'],
[class*='_userStack'] > div:first-child {
  border-radius: 18px !important;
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
.eb-avatar-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  align-items: start;
}
.eb-avatar-opt {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 5px 4px;
  border-radius: 14px;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 10.5px;
  font-weight: 600;
  font-family: inherit;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.eb-avatar-opt:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-avatar-opt-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(77, 107, 254, 0.08);
}
.eb-avatar-opt img {
  width: 50px;
  height: 50px;
  border-radius: 13px;
  object-fit: cover;
  display: block;
}
.eb-avatar-used-dot {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #9ca3af;
  border: 1.5px solid #ffffff;
}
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
.eb-hero-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  padding: 12px 16px 22px;
  max-width: 560px;
  margin: 0 auto;
}
.eb-hero-bot {
  position: relative;
  display: inline-flex;
  padding: 5px;
  border-radius: 28px;
  box-shadow: 0 12px 32px rgba(30, 27, 46, 0.1);
}
.eb-hero-name {
  margin: 2px 0 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-hero-tagline {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary, #6b7280);
  max-width: 440px;
}
.eb-hero-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}
.eb-starter-chip {
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid rgba(17, 24, 39, 0.1);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 2px 8px rgba(17, 24, 39, 0.04);
  transition: transform 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
}
.eb-starter-chip:hover {
  transform: translateY(-1px);
  border-color: rgba(77, 107, 254, 0.35);
  box-shadow: 0 6px 16px rgba(77, 107, 254, 0.1);
}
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

    function avatarDelayClass(bot) {
      const s = String((bot && (bot.id || bot.name)) || '')
      let hVal = 0
      for (let i = 0; i < s.length; i += 1) hVal = (hVal * 31 + s.charCodeAt(i)) >>> 0
      return 'eb-avatar-d' + (hVal % 6)
    }

    function BotAvatar({ bot, size, online, working, compact }) {
      const sz = size || 68
      const dataUrl = bot && bot.avatarDataUrl
      const radius = Math.round(sz * 0.28)
      const dotSize = sz <= 32 ? 8 : sz <= 46 ? 10 : 12
      const imgCls =
        'eb-avatar-img ' +
        avatarDelayClass(bot) +
        (compact ? ' eb-avatar-compact' : '') +
        (working ? ' eb-avatar-working' : ' eb-avatar-float')
      return h(
        'div',
        { className: 'eb-avatar-wrap' },
        dataUrl
          ? h('img', {
              src: dataUrl,
              alt: (bot && bot.name) || 'Bot avatar',
              className: imgCls,
              style: {
                width: sz,
                height: sz,
                borderRadius: radius,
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
          { label: 'Build a team playbook', text: TEAM_PLAYBOOK_PROMPT },
          { label: 'Run /teamwork', text: TEAMWORK_PROMPT },
        ]
      }
      if (bot.id === 'creative-director') {
        return [
          { label: 'Check Flow status', text: 'Check Google Flow status and show me my current creatives in Creative Studio.' },
          { label: 'Draft 3 ad hooks', text: 'Read our active product SSOT.md and draft 3 crisp video ad hooks with visual directions.' },
          { label: 'Master a 9:16 video', text: 'List raw clips in creatives/drafts/ and help me master the best one into a 9:16 Meta MP4.' },
        ]
      }
      if (bot.id === 'media-buyer-auditor') {
        return [
          { label: 'Run morning audit', text: 'Read our active product SSOT.md targets and prepare a morning ad audit checklist.' },
          { label: 'Flag bleeders', text: 'Check connected ad accounts for spend with weak return and flag what needs attention.' },
          { label: 'Compare vs SSOT', text: 'Summarize our target CPA and ROAS from SSOT.md so we know our break-even lines.' },
        ]
      }
      if (bot.id === 'store-support-ops') {
        return [
          { label: 'Daily store digest', text: 'Check today\'s store status, open orders, and anything urgent needing my approval.' },
          { label: 'Draft a customer reply', text: 'Help me draft a calm, clear customer support reply that matches our SSOT.md policy.' },
          { label: 'Check product SSOT', text: 'Read our active product SSOT.md and STATUS.md and list our next open steps.' },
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
      if (name === 'bot_attach_project') {
        return { title: args.attached === false ? 'Detaching bot from project' : 'Attaching bot to project', badge: run ? 'Updating' : 'Saved' }
      }
      if (name === 'bot_team_playbook') {
        return { title: args.action === 'save' ? 'Saving team playbook' : 'Checking team playbooks', badge: run ? 'Working' : 'Done' }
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
      if (name.startsWith('creative_')) {
        if (name === 'creative_flow_status') return { title: run ? 'Checking Google Flow status' : 'Checked Google Flow status', badge: run ? 'Checking' : 'Done' }
        if (name === 'creative_flow_open') return { title: run ? 'Opening Google Flow' : 'Google Flow ready', badge: run ? 'Opening' : 'Ready' }
        if (name === 'creative_stage_upload') return { title: run ? 'Preparing file for upload' : 'File ready to upload', badge: run ? 'Preparing' : 'Staged' }
        if (name === 'creative_cleanup_temp') return { title: run ? 'Cleaning temporary uploads' : 'Cleaned temporary uploads', badge: run ? 'Cleaning' : 'Done' }
        if (name === 'creative_ingest_downloads') return { title: run ? 'Saving downloaded creatives' : 'Saved downloaded creatives', badge: run ? 'Saving' : 'Saved' }
        if (name === 'creative_flow_cooldown') return { title: run ? 'Checking Flow pacing' : 'Checked Flow pacing', badge: run ? 'Checking' : 'Safe' }
        if (name === 'creative_gallery_list') return { title: run ? 'Checking Creative Studio' : 'Checked Creative Studio', badge: run ? 'Checking' : 'Done' }
        if (name === 'creative_review_decision') return { title: run ? 'Updating creative review' : 'Updated creative stage', badge: run ? 'Moving' : 'Updated' }
        if (name === 'creative_finish_video') return { title: run ? 'Mastering 9:16 Meta video' : 'Mastered 9:16 Meta video', badge: run ? 'Rendering' : 'Ready' }
        if (name === 'creative_generate_api') return { title: run ? 'Generating via API credits' : 'Generated via API credits', badge: run ? 'Generating' : 'Done' }
        if (name === 'creative_tts') return { title: run ? 'Creating voiceover audio' : 'Created voiceover audio', badge: run ? 'Recording' : 'Ready' }
        return { title: run ? 'Running creative step' : 'Finished creative step', badge: run ? 'Working' : 'Done' }
      }
      if (name.startsWith('ecom_workspace_') || name.startsWith('ecom_ssot_')) {
        if (name === 'ecom_workspace_list') return { title: run ? 'Checking store workspaces' : 'Checked store workspaces', badge: run ? 'Checking' : 'Done' }
        if (name === 'ecom_workspace_create') return { title: run ? 'Creating product workspace' : 'Created product workspace', badge: run ? 'Creating' : 'Ready' }
        if (name === 'ecom_workspace_switch') return { title: run ? 'Switching active product' : 'Switched active product', badge: run ? 'Switching' : 'Active' }
        if (name === 'ecom_ssot_read') return { title: run ? 'Reading product SSOT' : 'Read product SSOT', badge: run ? 'Reading' : 'Loaded' }
        return { title: run ? 'Updating product SSOT' : 'Updated product SSOT', badge: run ? 'Saving' : 'Saved' }
      }
      if (name.startsWith('checkpoint_')) {
        if (name === 'checkpoint_undo') return { title: run ? 'Undoing previous edit' : 'Rewound previous edit', badge: run ? 'Rewinding' : 'Restored' }
        if (name === 'checkpoint_create') return { title: run ? 'Saving safety checkpoint' : 'Saved safety checkpoint', badge: run ? 'Saving' : 'Safe' }
        return { title: run ? 'Checking undo history' : 'Checked undo history', badge: run ? 'Checking' : 'Done' }
      }
      if (name === 'safety_guard_status') {
        return { title: run ? 'Checking spend cap & approvals' : 'Checked spend cap & approvals', badge: run ? 'Checking' : 'Safe' }
      }
      if (name.startsWith('routine_')) {
        if (name === 'routine_run_now') return { title: run ? 'Running scheduled routine' : 'Triggered routine', badge: run ? 'Running' : 'Sent' }
        if (name === 'routine_save') return { title: run ? 'Saving routine schedule' : 'Saved routine schedule', badge: run ? 'Saving' : 'Saved' }
        if (name === 'routine_toggle') return { title: run ? 'Updating routine switch' : 'Updated routine switch', badge: run ? 'Updating' : 'Done' }
        return { title: run ? 'Checking routines' : 'Checked routines', badge: run ? 'Checking' : 'Done' }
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
              toolName === 'bot_team_run' && args.reviewBy
                ? h(
                    'div',
                    { className: 'eb-tool-mate', style: { borderStyle: 'dashed' } },
                    h(ShieldIcon),
                    h('span', { className: 'eb-tool-mate-name' }, 'Stage 2 Verify:'),
                    h('span', { className: 'eb-tool-mate-task' }, (findBotById(bots, args.reviewBy) || { name: args.reviewBy }).name),
                  )
                : null,
            )
          : null,
        disc.expanded && resultText
          ? h('pre', { className: 'eb-tool-body' }, resultText.slice(0, 1800))
          : null,
      )
    }

    function normalizeProjKey(p) {
      const s = String(p || '').replace(/\\/g, '/').replace(/\/+$/, '')
      return s.toLowerCase()
    }

    function getActiveWorkspaceFromCtx(ctx) {
      try {
        const wsSvc = typeof ctx.get === 'function' ? ctx.get('workspaces') : null
        const snap = wsSvc && wsSvc.list && typeof wsSvc.list.getSnapshot === 'function' ? wsSvc.list.getSnapshot() : null
        const raw = snap && Array.isArray(snap.workspaces) ? snap.workspaces : snap && snap.byId ? Object.values(snap.byId) : []
        if (!raw.length) return null
        const first = raw[0]
        const p = first.path || first.cwd || ''
        const title = first.title || (p ? String(p).replace(/[/\\]+$/, '').split(/[/\\]/).pop() : 'Project')
        return { workspaceId: first.workspaceId || first.id, path: p, title }
      } catch {
        return null
      }
    }

    function AttachBotsModal({ project, bots, onClose, onToggleAttach, onBuildForProject }) {
      const pKey = project && project.path ? normalizeProjKey(project.path) : ''
      const rec = React.useMemo(() => {
        if (!pKey) return { attachedBotIds: [] }
        for (const [k, v] of Object.entries(cachedProjectsMap || {})) {
          if (normalizeProjKey(v && v.projectPath ? v.projectPath : k) === pKey) return v
        }
        return { attachedBotIds: [] }
      }, [pKey, bots])
      const attachedSet = new Set(Array.isArray(rec.attachedBotIds) ? rec.attachedBotIds : [])

      return h(
        'div',
        { className: 'eb-attach-backdrop', onClick: (e) => { if (e.target === e.currentTarget) onClose() } },
        h(
          'div',
          { className: 'eb-attach-modal' },
          h(
            'div',
            { className: 'eb-modal-head' },
            h(
              'div',
              null,
              h('div', { style: { fontWeight: 700, fontSize: 15 } }, 'Team for ' + ((project && project.title) || 'Project')),
              h('div', { className: 'eb-tk-tools' }, 'Attach existing global bots, or build a project-only bot in chat.'),
            ),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Done'),
          ),
          h(
            'div',
            { className: 'eb-modal-body', style: { display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340 } },
            bots.map((bot) => {
              const isProjOwned = bot.scope === 'project' && bot.projectPath && normalizeProjKey(bot.projectPath) === pKey
              const checked = isProjOwned || attachedSet.has(bot.id) || (bot.id === 'harness-builder' && attachedSet.size === 0)
              return h(
                'label',
                { key: bot.id, className: 'eb-attach-row' },
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 } },
                  h(BotAvatar, { bot, size: 28, online: false, compact: true }),
                  h(
                    'div',
                    { style: { minWidth: 0 } },
                    h('div', { style: { fontSize: 13, fontWeight: 600 } }, bot.name),
                    h('div', { className: 'eb-tk-tools' }, isProjOwned ? 'Project-only bot' : bot.scope === 'builtin' ? 'Built-in' : 'Global bot'),
                  ),
                ),
                h('input', {
                  type: 'checkbox',
                  checked,
                  disabled: isProjOwned,
                  onChange: (e) => onToggleAttach(bot.id, e.target.checked),
                }),
              )
            }),
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('span', { className: 'eb-tk-tools' }, 'Custom bots stay outside Git.'),
            h('button', { type: 'button', className: 'eb-btn eb-btn-primary eb-btn-sm', onClick: onBuildForProject }, 'Build Bot in Chat'),
          ),
        ),
      )
    }

    function createSidebarBotsPanel(ctx) {
      return function SidebarBotsPanel({ wide }) {
        const [bots, setBots] = React.useState(cachedBotsList)
        const [activeBotId, setActiveBot] = React.useState(activeBotIdCache)
        const [showAttach, setShowAttach] = React.useState(false)
        const [activeProj, setActiveProj] = React.useState(() => getActiveWorkspaceFromCtx(ctx))
        const [sideMode, setSideMode] = React.useState(() => {
          try {
            return typeof localStorage !== 'undefined' && localStorage.getItem('eb-side-mode') === 'bots'
              ? 'bots'
              : 'projects'
          } catch {
            return 'projects'
          }
        })

        React.useEffect(() => {
          if (typeof document !== 'undefined') {
            document.documentElement.dataset.ecomSideMode = sideMode
          }
          try {
            if (typeof localStorage !== 'undefined') localStorage.setItem('eb-side-mode', sideMode)
          } catch { /* ignore */ }
        }, [sideMode])

        React.useEffect(() => {
          void ensureBotsLoaded(ctx)
          const off1 = subscribeBotsCache(setBots)
          const off2 = subscribeActiveBotId(setActiveBot)
          const pollWs = setInterval(() => {
            const next = getActiveWorkspaceFromCtx(ctx)
            if (next && (!activeProj || next.workspaceId !== activeProj.workspaceId)) {
              setActiveProj(next)
            }
          }, 2500)
          return () => {
            off1()
            off2()
            clearInterval(pollWs)
          }
        }, [activeProj])

        const openBot = (bot, useWorkspace) => {
          setActiveBotId(bot.id)
          const wsId = useWorkspace && activeProj ? activeProj.workspaceId : undefined
          ctx.uiWorkspace.startSession(wsId, {
            agentPreset: bot.presetId || 'bot-' + bot.id,
          })
        }

        const startBuildInChat = (forProject) => {
          setShowAttach(false)
          const builder = bots.find((b) => b.id === 'harness-builder')
          const presetId = (builder && builder.presetId) || 'bot-harness-builder'
          const prompt = forProject && activeProj
            ? 'Let us build a new specialist bot for project "' + activeProj.title + '" (path: ' + activeProj.path + '). Ask me the quick 5 questions, pull Composio skills once, and save it with scope: "project" and projectPath set to that folder.'
            : GRILL_ME_PROMPT
          setActiveBotId('harness-builder')
          pendingAutoPrompt = { presetId, text: prompt, ts: Date.now() }
          ctx.uiWorkspace.startSession(forProject && activeProj ? activeProj.workspaceId : undefined, {
            agentPreset: presetId,
            prompt,
            whenDraftExists: 'replace',
          })
        }

        const toggleAttach = async (botId, attached) => {
          if (!activeProj || !activeProj.path) return
          const res = await ctx.connection.rpc.call('/ecom-bots', 'project.attach', {
            projectPath: activeProj.path,
            botId,
            attached,
          })
          if (res && res.ok) {
            await ensureBotsLoaded(ctx, { force: true })
          }
        }

        const visibleTeamBots = React.useMemo(() => {
          if (sideMode === 'bots' || !activeProj || !activeProj.path) return bots
          const pKey = normalizeProjKey(activeProj.path)
          let attachedIds = []
          for (const [k, v] of Object.entries(cachedProjectsMap || {})) {
            if (normalizeProjKey(v && v.projectPath ? v.projectPath : k) === pKey) {
              attachedIds = Array.isArray(v.attachedBotIds) ? v.attachedBotIds : []
              break
            }
          }
          const attachedSet = new Set(attachedIds)
          const matched = bots.filter(
            (b) => (b.scope === 'project' && b.projectPath && normalizeProjKey(b.projectPath) === pKey) || attachedSet.has(b.id),
          )
          if (matched.length > 0) return matched
          const builder = bots.find((b) => b.id === 'harness-builder')
          return builder ? [builder] : bots.slice(0, 1)
        }, [bots, sideMode, activeProj])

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
                      onClick: () => openBot(bot, sideMode === 'projects'),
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
            { className: 'eb-seg', role: 'tablist', 'aria-label': 'Sidebar view' },
            h(
              'button',
              {
                type: 'button',
                role: 'tab',
                'aria-selected': sideMode === 'projects',
                className: 'eb-seg-btn' + (sideMode === 'projects' ? ' eb-seg-btn-on' : ''),
                onClick: () => setSideMode('projects'),
              },
              'Projects',
            ),
            h(
              'button',
              {
                type: 'button',
                role: 'tab',
                'aria-selected': sideMode === 'bots',
                className: 'eb-seg-btn' + (sideMode === 'bots' ? ' eb-seg-btn-on' : ''),
                onClick: () => setSideMode('bots'),
              },
              'Bots',
            ),
          ),
          h(
            'div',
            { className: 'eb-side-section' },
            h(
              'div',
              { className: 'eb-side-head' },
              h(
                'span',
                { className: 'eb-side-label' },
                sideMode === 'projects' ? (activeProj ? activeProj.title + ' Team' : 'Team') : 'All Bots',
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'eb-side-plus',
                  title: sideMode === 'projects' ? 'Attach bots or build a bot for this project' : 'Build a new bot in chat',
                  'aria-label': sideMode === 'projects' ? 'Attach bots' : 'Build a new bot',
                  onClick: () => (sideMode === 'projects' ? setShowAttach(true) : startBuildInChat(false)),
                },
                '+',
              ),
            ),
            h(
              'div',
              { className: 'eb-side-list' },
              visibleTeamBots.map((bot) =>
                h(
                  'button',
                  {
                    key: bot.id,
                    type: 'button',
                    title: bot.tagline || bot.name,
                    className: 'eb-side-bot' + (activeBotId === bot.id ? ' eb-side-bot-active' : ''),
                    onClick: () => openBot(bot, sideMode === 'projects'),
                  },
                  h(BotAvatar, { bot, size: 26, online: false, compact: true }),
                  h('span', { className: 'eb-side-bot-name' }, bot.name),
                  sideMode === 'bots' && bot.scope !== 'builtin'
                    ? h(
                        'span',
                        { className: 'eb-scope-pill' + (bot.scope === 'project' ? ' eb-scope-pill-proj' : '') },
                        bot.scope === 'project' ? 'Project' : 'Global',
                      )
                    : null,
                ),
              ),
              sideMode === 'bots'
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'eb-side-bot',
                      style: { opacity: 0.78, marginTop: 4 },
                      onClick: () => startBuildInChat(false),
                    },
                    h('span', { className: 'eb-side-bot-sub' }, '+ Build a custom bot in chat'),
                  )
                : null,
            ),
          ),
          showAttach
            ? h(AttachBotsModal, {
                project: activeProj,
                bots,
                onClose: () => setShowAttach(false),
                onToggleAttach: toggleAttach,
                onBuildForProject: () => startBuildInChat(true),
              })
            : null,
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
        if (!bot || !bot.avatarDataUrl) return null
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
        const [pendingApprovals, setPendingApprovals] = React.useState(0)
        const [pos, setPos] = React.useState({ left: 12, bottom: 56 })
        const btnRef = React.useRef(null)
        const menuRef = React.useRef(null)

        React.useEffect(() => {
          const onPending = (ev) => {
            const count = ev && ev.detail ? Number(ev.detail.count) || 0 : 0
            setPendingApprovals(count)
          }
          if (typeof window !== 'undefined') {
            window.addEventListener('ecom-ops-pending', onPending)
            return () => window.removeEventListener('ecom-ops-pending', onPending)
          }
          return undefined
        }, [])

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
            label: 'Store Workspaces (SSOT)',
            desc: 'Manage stores, products & SSOT.md',
            onClick: () => goPanel('ecom-stores'),
          },
          {
            label: 'Creative Studio',
            desc: 'Review clips, Approve/Reroll & 9:16 finish',
            onClick: () => goPanel('ecom-creative-studio'),
          },
          {
            label: 'Routines',
            desc: 'Scheduled checks & alert channels',
            onClick: () => goPanel('ecom-routines'),
          },
          {
            label: pendingApprovals > 0 ? 'Approvals & Undo (' + pendingApprovals + ')' : 'Approvals & Undo',
            desc: 'Spend caps, approvals & 1-click rewind',
            onClick: () => goPanel('ecom-safety'),
          },
          {
            label: 'Setup & Remote QR',
            desc: '4-step setup & phone QR pairing',
            onClick: () => goPanel('ecom-onboarding'),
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
        ]

        return h(
          'div',
          { className: 'eb-more-wrap' },
          h(
            'button',
            {
              ref: btnRef,
              type: 'button',
              title: 'Manage bots, creative studio, routines, and approvals',
              className: 'eb-more-btn' + (wide ? '' : ' eb-more-btn-rail'),
              onClick: toggle,
            },
            h(GridIcon, { size: 15 }),
            wide ? h('span', null, 'Manage') : null,
            pendingApprovals > 0
              ? h('span', {
                  style: {
                    width: 7,
                    height: 7,
                    borderRadius: 999,
                    background: '#dc2626',
                    display: 'inline-block',
                    marginLeft: wide ? 2 : 0,
                  },
                  title: pendingApprovals + ' pending approval(s)',
                })
              : null,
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

    function BotChatDock({ useProjection, onInsertPrompt }) {
      const [bots, setBots] = React.useState(cachedBotsList)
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

      if (!bot) return null
      const starters = starterPromptsForBot(bot)

      return h(
        'div',
        { className: 'eb-hero-wrap' },
        h(
          'div',
          {
            className: 'eb-hero-bot',
            style: { background: 'linear-gradient(155deg, ' + (bot.accent || '#6366f1') + '22 0%, rgba(255,255,255,0.92) 100%)' },
          },
          h(BotAvatar, { bot, size: 84, online: false }),
        ),
        h('h2', { className: 'eb-hero-name' }, bot.name),
        bot.tagline ? h('p', { className: 'eb-hero-tagline' }, bot.tagline) : null,
        h(
          'div',
          { className: 'eb-hero-chips' },
          starters.slice(0, 3).map((st) =>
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

      const usedAvatarSet = React.useMemo(() => {
        const s = new Set()
        for (const b of cachedBotsList) {
          if (isEdit && initialBot && b.id === initialBot.id) continue
          if (b && typeof b.avatar === 'string' && b.avatar.startsWith('preset:')) {
            s.add(b.avatar.toLowerCase())
          }
        }
        return s
      }, [isEdit, initialBot])

      const defaultNewAvatar = React.useMemo(() => {
        const list = presetAvatars || []
        const free = list.find((a) => !usedAvatarSet.has(String(a.id).toLowerCase()))
        return free ? free.id : (list[0] ? list[0].id : 'preset:builder')
      }, [presetAvatars, usedAvatarSet])

      const [step, setStep] = React.useState(1)
      const [selectedRole, setSelectedRole] = React.useState(isEdit ? 'custom' : '')
      const [name, setName] = React.useState(isEdit ? initialBot.name || '' : '')
      const [tagline, setTagline] = React.useState(isEdit ? initialBot.tagline || '' : '')
      const [accent, setAccent] = React.useState((isEdit && initialBot.accent) || ACCENT_PRESETS[0])
      const [avatarChoice, setAvatarChoice] = React.useState(
        (isEdit && initialBot.avatar) || defaultNewAvatar,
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
        if (!usedAvatarSet.has(String(tpl.avatar || '').toLowerCase())) {
          setAvatarChoice(tpl.avatar)
        } else {
          setAvatarChoice(defaultNewAvatar)
        }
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
                          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } }, h('label', null, 'Cute Bot Library (' + presetAvatars.length + ')'), h('label', { className: 'eb-btn eb-btn-sm', style: { cursor: 'pointer', padding: '3px 10px', fontSize: 11 } }, customAvatarDataUrl ? 'Custom Uploaded' : 'Upload Custom', h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', style: { display: 'none' }, onChange: (e) => { const file = e.target.files && e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const img = new Image(); img.onload = () => { const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256; const ctx2d = canvas.getContext('2d'); const scale = Math.max(256 / img.width, 256 / img.height); const w = img.width * scale; const hgt = img.height * scale; ctx2d.drawImage(img, (256 - w) / 2, (256 - hgt) / 2, w, hgt); setCustomAvatarDataUrl(canvas.toDataURL('image/png')) }; img.src = String(reader.result || '') }; reader.readAsDataURL(file) } }))),
                          h(
                            'div',
                            { className: 'eb-avatar-grid' },
                            presetAvatars.map((av) => {
                              const taken = usedAvatarSet.has(String(av.id).toLowerCase())
                              return h(
                                'button',
                                {
                                  key: av.id,
                                  type: 'button',
                                  title: taken ? av.label + ' (in use)' : av.label + ' (available)',
                                  className: 'eb-avatar-opt' + (!customAvatarDataUrl && avatarChoice === av.id ? ' eb-avatar-opt-active' : ''),
                                  onClick: () => {
                                    setCustomAvatarDataUrl('')
                                    setAvatarChoice(av.id)
                                  },
                                },
                                taken ? h('span', { className: 'eb-avatar-used-dot', title: 'Already used by another bot' }) : null,
                                h('img', { src: av.dataUrl, alt: av.label }),
                                h('span', null, av.label),
                              )
                            }),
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
                  h(BotAvatar, { bot: previewBot, size: 80, online: true }),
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
                h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: handleBuildWithAI }, 'Build in Chat'),
                h('button', { type: 'button', className: 'eb-btn', onClick: () => setFormModal({ mode: 'create', bot: null }) }, '+ Quick Form'),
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
