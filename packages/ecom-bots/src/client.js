window.__ModuleLoader__.load({
  id: 'ecom-dsh-bots',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    let primitives = {}
    try {
      primitives = require('@deepseek-ai/dsh-client-ui-primitives/client') || {}
    } catch (_err) {
      primitives = {}
    }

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
        label: 'Manage Bots',
        shortDesc: 'Creates, edits, validates, and runs other bots',
        kind: 'tool',
        tools: ['bot_list', 'bot_inspect', 'bot_run', 'bot_create'],
        description: 'Builds and coordinates specialist bots',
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
        toolkits: ['composio', 'persistent-browser', 'filesystem'],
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
        toolkits: ['composio', 'filesystem'],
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
        toolkits: ['composio', 'persistent-browser', 'filesystem'],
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
        toolkits: ['composio', 'filesystem', 'shell'],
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
        toolkits: ['composio', 'filesystem'],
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

    const ACCENT_PRESETS = [
      '#6366f1',
      '#0284c7',
      '#059669',
      '#d97706',
      '#e11d48',
      '#7c3aed',
    ]

    const SAFETY_OPTIONS = [
      {
        id: 'read-only',
        label: 'Read Only',
        badge: 'Safest',
        desc: 'Reads and plans only. Never edits files or sends anything.',
        color: '#059669',
      },
      {
        id: 'workspace-write',
        label: 'Workspace Write',
        badge: 'Recommended',
        desc: 'Saves drafts and edits project files. Asks before risky actions.',
        color: '#4d6bfe',
      },
      {
        id: 'full-with-confirm',
        label: 'Full + Ask First',
        badge: 'Power',
        desc: 'Uses all enabled tools and pauses before live or paid actions.',
        color: '#d97706',
      },
    ]

    const GRILL_ME_PROMPT =
      'Let us build a new specialist bot together. Run the fast 5-question Grill Me interview (role and name, pull Composio skills once, how it works and toolkits, how it talks, and permission rules) and build the bot for me.'

    let cachedBotsList = []
    const cacheListeners = new Set()
    let pendingAutoPrompt = null
    let inFlightBotsLoad = null

    function setBotsCache(list) {
      cachedBotsList = Array.isArray(list) ? list : []
      for (const fn of cacheListeners) {
        try {
          fn(cachedBotsList)
        } catch {
          // ignore listener errors
        }
      }
    }

    function subscribeBotsCache(fn) {
      cacheListeners.add(fn)
      return () => cacheListeners.delete(fn)
    }

    function ensureBotsLoaded(ctx) {
      if (cachedBotsList.length > 0) return Promise.resolve(cachedBotsList)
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
.eb-page {
  height: 100%;
  overflow-y: auto;
  padding: 28px 28px 56px;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
}
.eb-wrap {
  max-width: 1020px;
  margin: 0 auto;
}
.eb-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}
.eb-title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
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
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.eb-input::placeholder, .eb-textarea::placeholder {
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}
.eb-input:focus, .eb-textarea:focus, .eb-select:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.12);
}
.eb-search {
  width: 210px;
  border-radius: 999px;
  padding: 7px 14px;
}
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
  transition: background 0.14s ease, border-color 0.14s ease, transform 0.12s ease, opacity 0.14s ease;
  white-space: nowrap;
}
.eb-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));
}
.eb-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.eb-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.eb-btn-quiet {
  background: transparent;
  border-color: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-btn-quiet:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-btn-primary {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
}
.eb-btn-primary:hover:not(:disabled) {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  opacity: 0.92;
}
.eb-btn-danger {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  border-color: rgba(220, 38, 38, 0.35);
  background: transparent;
}
.eb-btn-danger:hover:not(:disabled) {
  background: rgba(220, 38, 38, 0.08);
}
.eb-btn-sm {
  padding: 5px 12px;
  font-size: 12px;
}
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
  color: var(--dsw-alias-label-primary, #111827);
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
.eb-card-click {
  display: flex;
  flex-direction: column;
  flex: 1;
  cursor: pointer;
}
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
  background: rgba(255, 255, 255, 0.78);
  border: 1px solid rgba(0, 0, 0, 0.07);
  color: #374151;
  backdrop-filter: blur(6px);
}
.eb-card-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 0 18px 14px;
  flex: 1;
}
.eb-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.eb-avatar-img {
  display: block;
  object-fit: cover;
  border: 3px solid rgba(255, 255, 255, 0.95);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.14);
}
.eb-avatar-online {
  position: absolute;
  right: 1px;
  bottom: 1px;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #10b981;
  border: 2.5px solid #ffffff;
}
.eb-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 700;
  flex-shrink: 0;
  border: 3px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.12);
}
.eb-card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--dsw-alias-label-primary, #111827);
}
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
.eb-chip-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.eb-chip-row-left {
  justify-content: flex-start;
}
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
  transition: border-color 0.14s ease;
}
.eb-skill-pill:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-skill-missing {
  border-color: var(--dsw-alias-state-error-primary, #dc2626);
  color: var(--dsw-alias-state-error-primary, #dc2626);
}
.eb-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  display: inline-block;
  flex-shrink: 0;
}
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
  min-height: 280px;
  padding: 24px;
  border-radius: 22px;
  border: 1.5px dashed var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.3));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
  font-family: inherit;
}
.eb-card-new:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.04);
  color: var(--dsw-alias-label-primary, #111827);
  transform: translateY(-2px);
}
.eb-card-new-circle {
  width: 56px;
  height: 56px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 500;
  background: rgba(77, 107, 254, 0.1);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-error {
  padding: 10px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
  border: 1px solid rgba(220, 38, 38, 0.3);
  background: rgba(220, 38, 38, 0.07);
  color: var(--dsw-alias-state-error-primary, #dc2626);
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
.eb-modal-wide {
  max-width: 900px;
}
.eb-modal-head {
  padding: 16px 22px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.eb-stepper {
  display: flex;
  align-items: center;
  gap: 6px;
}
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
.eb-step-pill:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.eb-step-active {
  background: rgba(77, 107, 254, 0.11);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-step-done {
  color: #059669;
}
.eb-wizard-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 268px;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.eb-wizard-main {
  padding: 20px 22px;
  overflow-y: auto;
}
.eb-wizard-side {
  padding: 20px 18px;
  border-left: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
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
.eb-modal-body {
  padding: 20px 22px;
  overflow-y: auto;
  flex: 1;
}
.eb-modal-foot {
  padding: 13px 22px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.eb-role-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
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
  transition: border-color 0.14s ease, background 0.14s ease;
}
.eb-role-card:hover {
  border-color: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.35));
}
.eb-role-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.07);
}
.eb-role-title {
  font-size: 12.5px;
  font-weight: 650;
}
.eb-role-desc {
  font-size: 11px;
  line-height: 1.3;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-avatar-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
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
  border-radius: 11px;
  object-fit: cover;
  display: block;
}
.eb-power-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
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
  transition: border-color 0.14s ease, background 0.14s ease;
}
.eb-power-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.07);
}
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
.eb-power-check-on {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
}
.eb-safety-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.eb-tone-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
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
.eb-tone-active {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.09);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.eb-section-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  margin-bottom: 6px;
}
.eb-field {
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.eb-field label {
  font-size: 12px;
  font-weight: 650;
  color: var(--dsw-alias-label-primary, #111827);
}
.eb-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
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
.eb-check-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 8px;
}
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
.eb-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 20px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
}
.eb-tab {
  padding: 8px 12px;
  font-size: 12.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  border-bottom: 2px solid transparent;
}
.eb-tab-active {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-bottom-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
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
  color: var(--dsw-alias-label-primary, #111827);
  margin: 0;
}
.eb-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.eb-tk-card {
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.eb-tk-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}
.eb-tk-tools {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
}
.eb-val-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-layer-1, #f8f9fa);
  font-size: 12.5px;
}
.eb-val-pass {
  border-color: rgba(16, 185, 129, 0.3);
  background: rgba(16, 185, 129, 0.06);
}
.eb-val-fail {
  border-color: rgba(220, 38, 38, 0.3);
  background: rgba(220, 38, 38, 0.06);
}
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
.eb-dock-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.eb-dock-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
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
  transition: border-color 0.14s ease, background 0.14s ease;
}
.eb-starter-chip:hover {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  background: rgba(77, 107, 254, 0.06);
}
.eb-tk-kind {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.eb-kind-mcp { color: #10b981; }
.eb-kind-cli { color: #d97706; }
.eb-kind-tool { color: #4d6bfe; }
@media (max-width: 780px) {
  .eb-wizard-body { grid-template-columns: 1fr; }
  .eb-wizard-side { display: none; }
  .eb-role-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .eb-safety-grid { grid-template-columns: 1fr; }
  .eb-power-grid { grid-template-columns: 1fr; }
  .eb-row-2 { grid-template-columns: 1fr; }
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

    function FallbackBotIcon({ size }) {
      const s = size || 18
      return h(
        'svg',
        {
          width: s,
          height: s,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('rect', { x: 4, y: 7, width: 16, height: 12, rx: 3 }),
        h('circle', { cx: 9.5, cy: 13, r: 1.2 }),
        h('circle', { cx: 14.5, cy: 13, r: 1.2 }),
        h('path', { d: 'M12 7V4' }),
        h('circle', { cx: 12, cy: 3, r: 1 }),
      )
    }

    function BotsIcon(props) {
      const size = props && props.size ? props.size : 18
      if (typeof primitives.IconAgentsOutlineRegular === 'function') {
        return h(primitives.IconAgentsOutlineRegular, { size })
      }
      return h(FallbackBotIcon, { size })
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

    function BotAvatar({ bot, size, online }) {
      const sz = size || 68
      const dataUrl = bot && bot.avatarDataUrl
      const radius = Math.round(sz * 0.28)
      return h(
        'div',
        { className: 'eb-avatar-wrap' },
        dataUrl
          ? h('img', {
              src: dataUrl,
              alt: (bot && bot.name) || 'Bot avatar',
              className: 'eb-avatar-img',
              style: { width: sz, height: sz, borderRadius: radius },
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
        online ? h('span', { className: 'eb-avatar-online' }) : null,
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
          { label: 'Check my bots', text: 'List all of my current bots and summarize what each one handles.' },
          { label: 'What can you do?', text: 'In 3 short lines, tell me what you can build and verify for me.' },
        ]
      }
      return [
        { label: 'Start a task', text: 'Let us work on a new task. Ask me the 1-2 quick details you need first.' },
        { label: 'Walk through your steps', text: 'Show me your exact workflow steps in plain English.' },
        { label: 'Show your skills', text: 'List your baked-in skills and connected tools in a short bullet list.' },
      ]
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
        {
          className: 'eb-backdrop',
          onClick: (e) => {
            if (e.target === e.currentTarget) onClose()
          },
        },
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
                h(
                  'div',
                  { className: 'eb-tk-tools' },
                  permissionLabel(perms.mode) + ' · 350k smart memory',
                ),
              ),
            ),
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet eb-btn-sm', onClick: onClose }, 'Close'),
          ),
          h(
            'div',
            { className: 'eb-tabs' },
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'overview' ? ' eb-tab-active' : ''),
                onClick: () => setTab('overview'),
              },
              'Overview',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'validation' ? ' eb-tab-active' : ''),
                onClick: () => setTab('validation'),
              },
              'Rules & Checks',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eb-tab' + (tab === 'toolkits' ? ' eb-tab-active' : ''),
                onClick: () => setTab('toolkits'),
              },
              'Powers (' + toolkits.length + ')',
            ),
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
                        h(
                          'div',
                          { className: 'eb-chip-row eb-chip-row-left' },
                          workflows.map((wf) => h('span', { key: wf, className: 'eb-wf-chip' }, wf)),
                        ),
                      )
                    : null,
                  bot.workflow
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'How It Works'),
                        h('pre', { className: 'eb-pre' }, bot.workflow),
                      )
                    : null,
                  bot.communicationStyle
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'How It Talks'),
                        h('pre', { className: 'eb-pre' }, bot.communicationStyle),
                      )
                    : null,
                  h(
                    'div',
                    null,
                    h('div', { className: 'eb-section-label' }, 'Safety Rules'),
                    h(
                      'div',
                      { className: 'eb-tk-card' },
                      h('div', { style: { fontWeight: 650, fontSize: 13 } }, permissionLabel(perms.mode)),
                      confirmList.length > 0
                        ? h('div', { className: 'eb-desc' }, 'Always asks before: ' + confirmList.join(', '))
                        : null,
                      perms.rules ? h('div', { className: 'eb-desc' }, perms.rules) : null,
                    ),
                  ),
                  composioSources.length > 0
                    ? h(
                        'div',
                        null,
                        h('div', { className: 'eb-section-label' }, 'Baked from Composio'),
                        h(
                          'div',
                          { className: 'eb-chip-row eb-chip-row-left' },
                          composioSources.map((src) =>
                            h('span', { key: src.slug, className: 'eb-pill-meta' }, src.title || src.slug),
                          ),
                        ),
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
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn eb-btn-primary eb-btn-sm',
                        disabled: validating,
                        onClick: runValidationNow,
                      },
                      validating ? 'Checking...' : 'Run Checks',
                    ),
                  ),
                  valError ? h('div', { className: 'eb-error', style: { marginBottom: 0 } }, valError) : null,
                  valResult
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        h(
                          'div',
                          {
                            className: 'eb-val-row ' + (valResult.ok ? 'eb-val-pass' : 'eb-val-fail'),
                            style: { fontWeight: 650 },
                          },
                          h('span', null, valResult.ok ? 'ALL CHECKS PASSED' : 'NEEDS ATTENTION'),
                          h('span', null, valResult.summary),
                        ),
                        ...(valResult.checks || []).map((c, idx) =>
                          h(
                            'div',
                            { key: idx, className: 'eb-val-row ' + (c.ok ? 'eb-val-pass' : 'eb-val-fail') },
                            h(
                              'div',
                              null,
                              h('strong', null, (c.ok ? 'PASS' : 'FAIL') + ' · ' + c.name),
                              h('div', { className: 'eb-desc' }, c.detail),
                            ),
                            h('span', { className: 'eb-pill-meta' }, c.source || 'check'),
                          ),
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
                          h(
                            'div',
                            { className: 'eb-tk-card-top' },
                            s.hardEnforced ? h(ShieldIcon) : null,
                            h('span', null, s.name),
                            h('span', { className: 'eb-pill-meta' }, s.hardEnforced ? 'Rule-Enforced' : 'Guide'),
                          ),
                          s.references && s.references.length
                            ? h('div', { className: 'eb-tk-tools' }, 'References: ' + s.references.join(', '))
                            : null,
                          s.validators && s.validators.length
                            ? h('div', { className: 'eb-tk-tools' }, 'Validators: ' + s.validators.join(', '))
                            : null,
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
                        h(
                          'div',
                          { key: tk.id, className: 'eb-tk-card' },
                          h(
                            'div',
                            { className: 'eb-tk-card-top' },
                            h('span', { className: 'eb-tk-kind eb-kind-' + (tk.kind || 'tool') }, tk.kind || 'tool'),
                            h('span', null, tk.label),
                          ),
                          tk.description ? h('div', { className: 'eb-desc' }, tk.description) : null,
                        ),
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
                    h(
                      'span',
                      { className: 'eb-pill-meta' },
                      activeSkill.fromComposio ? 'Baked from Composio' : 'Source: ' + activeSkill.source,
                    ),
                    activeSkill.hardEnforced
                      ? h('span', { className: 'eb-pill-meta', style: { color: '#059669' } }, 'Rule-Enforced')
                      : null,
                  ),
                  h(
                    'pre',
                    { className: 'eb-pre' },
                    activeSkill.found
                      ? activeSkill.content || '(Empty SKILL.md)'
                      : 'SKILL.md was not found in skill folders.',
                  ),
                )
              : null,
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h('button', { type: 'button', className: 'eb-btn eb-btn-quiet', onClick: onClose }, 'Close'),
            h(
              'div',
              { style: { display: 'flex', gap: 8 } },
              h('button', { type: 'button', className: 'eb-btn', onClick: () => onEdit(bot) }, 'Edit'),
              h('button', { type: 'button', className: 'eb-btn eb-btn-primary', onClick: () => onChat(bot) }, 'Chat Now'),
            ),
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
          : ['composio', 'filesystem'],
      )
      const [toneId, setToneId] = React.useState(detectToneId(initStyle))
      const [communicationStyle, setCommunicationStyle] = React.useState(initStyle)
      const [permMode, setPermMode] = React.useState(initPerms.mode || 'workspace-write')
      const [workflow, setWorkflow] = React.useState(isEdit ? initialBot.workflow || '' : '')
      const [selectedWorkflows, setSelectedWorkflows] = React.useState(
        isEdit && Array.isArray(initialBot.workflows) ? initialBot.workflows : [],
      )
      const [confirmFor, setConfirmFor] = React.useState(
        Array.isArray(initPerms.requireConfirmFor)
          ? initPerms.requireConfirmFor.join(', ')
          : 'spending money, sending messages, deleting files, publishing live',
      )
      const [permRules, setPermRules] = React.useState(initPerms.rules || '')
      const [instructions, setInstructions] = React.useState(isEdit ? initialBot.instructions || '' : '')
      const [selectedSkills, setSelectedSkills] = React.useState(
        isEdit && Array.isArray(initialBot.skills) ? initialBot.skills.map((s) => s.name) : [],
      )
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
        if (tpl.name) setName(tpl.name)
        else setName('')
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

      const previewBot = {
        name: name.trim() || 'Your New Bot',
        tagline: tagline.trim() || 'Pick a role or describe what it does best.',
        accent,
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
              requireConfirmFor: confirmFor
                .split(/[\n,]/)
                .map((x) => x.trim())
                .filter(Boolean),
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
              description: starterSkillDesc.trim() || ('Playbook for ' + name.trim()),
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
        {
          className: 'eb-backdrop',
          onClick: (e) => {
            if (e.target === e.currentTarget) onClose()
          },
        },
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
                      className:
                        'eb-step-pill' +
                        (step === it.n ? ' eb-step-active' : step > it.n ? ' eb-step-done' : ''),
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
                          h('label', null, 'Portrait'),
                          h(
                            'div',
                            { className: 'eb-avatar-grid' },
                            presetAvatars.map((av) =>
                              h(
                                'button',
                                {
                                  key: av.id,
                                  type: 'button',
                                  className:
                                    'eb-avatar-opt' +
                                    (!customAvatarDataUrl && avatarChoice === av.id ? ' eb-avatar-opt-active' : ''),
                                  onClick: () => {
                                    setCustomAvatarDataUrl('')
                                    setAvatarChoice(av.id)
                                  },
                                },
                                h('img', { src: av.dataUrl, alt: av.label }),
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
                      h(
                        'div',
                        { className: 'eb-field' },
                        h('label', null, 'Bot Name'),
                        h('input', {
                          className: 'eb-input',
                          placeholder: 'e.g. Research Scout, Ad Writer',
                          value: name,
                          onChange: (e) => setName(e.target.value),
                        }),
                      ),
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
                    h(
                      'div',
                      { className: 'eb-field', style: { marginBottom: 4 } },
                      h('label', null, 'One-Line Job'),
                      h('input', {
                        className: 'eb-input',
                        placeholder: 'What should this bot help you do best?',
                        value: tagline,
                        onChange: (e) => setTagline(e.target.value),
                      }),
                    ),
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
                            {
                              key: tk.id,
                              type: 'button',
                              className: 'eb-power-card' + (on ? ' eb-power-active' : ''),
                              onClick: () => toggleItem(selectedToolkits, setSelectedToolkits, tk.id),
                            },
                            h(
                              'div',
                              null,
                              h('div', { style: { fontSize: 13, fontWeight: 650 } }, tk.label),
                              h('div', { className: 'eb-role-desc', style: { marginTop: 2 } }, tk.shortDesc),
                            ),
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
                        SAFETY_OPTIONS.map((opt) => {
                          const on = permMode === opt.id
                          return h(
                            'button',
                            {
                              key: opt.id,
                              type: 'button',
                              className: 'eb-role-card' + (on ? ' eb-role-active' : ''),
                              onClick: () => setPermMode(opt.id),
                            },
                            h(
                              'div',
                              { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                              h('span', { className: 'eb-dot', style: { background: opt.color } }),
                              h('span', { className: 'eb-role-title' }, opt.label),
                            ),
                            h('span', { className: 'eb-role-desc' }, opt.desc),
                          )
                        }),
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
                      h(
                        'div',
                        { className: 'eb-desc' },
                        'It gets its own dedicated chat with 350k smart memory, ' +
                          selectedToolkits.length +
                          ' enabled powers, and ' +
                          permissionLabel(permMode).toLowerCase() +
                          ' safety rules.',
                      ),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-adv-toggle',
                        onClick: () => setShowAdvanced(!showAdvanced),
                      },
                      h('span', null, 'Advanced: Steps, Skills, Workflows & Rules'),
                      h('span', { className: 'eb-tk-tools' }, showAdvanced ? 'Hide' : 'Customize'),
                    ),
                    showAdvanced
                      ? h(
                          'div',
                          { className: 'eb-adv-panel' },
                          h(
                            'div',
                            { className: 'eb-field' },
                            h('label', null, 'How It Works (Step-by-Step)'),
                            h('textarea', {
                              className: 'eb-textarea',
                              rows: 3,
                              placeholder: '1. Pull facts first. 2. Follow skills. 3. Verify output...',
                              value: workflow,
                              onChange: (e) => setWorkflow(e.target.value),
                            }),
                          ),
                          h(
                            'div',
                            { className: 'eb-field' },
                            h('label', null, 'Always Ask Before'),
                            h('input', {
                              className: 'eb-input',
                              placeholder: 'spending money, sending messages, deleting files',
                              value: confirmFor,
                              onChange: (e) => setConfirmFor(e.target.value),
                            }),
                          ),
                          h(
                            'div',
                            { className: 'eb-field' },
                            h('label', null, 'Extra Permission Rules'),
                            h('input', {
                              className: 'eb-input',
                              placeholder: 'e.g. Never touch live storefronts or print API keys.',
                              value: permRules,
                              onChange: (e) => setPermRules(e.target.value),
                            }),
                          ),
                          h(
                            'div',
                            { className: 'eb-field' },
                            h('label', null, 'Extra Instructions'),
                            h('textarea', {
                              className: 'eb-textarea',
                              rows: 2,
                              placeholder: 'Any extra rules loaded into this bot chat...',
                              value: instructions,
                              onChange: (e) => setInstructions(e.target.value),
                            }),
                          ),
                          availableSkills.length > 0
                            ? h(
                                'div',
                                { className: 'eb-field' },
                                h('label', null, 'Shared Skills'),
                                h(
                                  'div',
                                  { className: 'eb-check-grid' },
                                  availableSkills.map((sk) =>
                                    h(
                                      'label',
                                      { key: sk.name, className: 'eb-check-item' },
                                      h('input', {
                                        type: 'checkbox',
                                        checked: selectedSkills.includes(sk.name),
                                        onChange: () => toggleItem(selectedSkills, setSelectedSkills, sk.name),
                                      }),
                                      h('span', { style: { fontWeight: 600 } }, sk.name),
                                    ),
                                  ),
                                ),
                              )
                            : null,
                          availableWorkflows && availableWorkflows.length > 0
                            ? h(
                                'div',
                                { className: 'eb-field' },
                                h('label', null, 'Mind-Map Workflows'),
                                h(
                                  'div',
                                  { className: 'eb-check-grid' },
                                  availableWorkflows.map((wf) =>
                                    h(
                                      'label',
                                      { key: wf.id, className: 'eb-check-item' },
                                      h('input', {
                                        type: 'checkbox',
                                        checked: selectedWorkflows.includes(wf.id),
                                        onChange: () => toggleItem(selectedWorkflows, setSelectedWorkflows, wf.id),
                                      }),
                                      h('span', { style: { fontWeight: 600 } }, wf.name),
                                    ),
                                  ),
                                ),
                              )
                            : null,
                          !isEdit
                            ? h(
                                'div',
                                { className: 'eb-field', style: { marginBottom: 0 } },
                                h('label', null, 'Create New Bot Skill (optional)'),
                                h(
                                  'div',
                                  { className: 'eb-row-2' },
                                  h('input', {
                                    className: 'eb-input',
                                    placeholder: 'skill-slug',
                                    value: starterSkillName,
                                    onChange: (e) => setStarterSkillName(e.target.value),
                                  }),
                                  h('input', {
                                    className: 'eb-input',
                                    placeholder: '1-line description',
                                    value: starterSkillDesc,
                                    onChange: (e) => setStarterSkillDesc(e.target.value),
                                  }),
                                ),
                                starterSkillName.trim()
                                  ? h('textarea', {
                                      className: 'eb-textarea',
                                      rows: 3,
                                      style: { marginTop: 6 },
                                      placeholder: 'Starter SKILL.md steps...',
                                      value: starterSkillBody,
                                      onChange: (e) => setStarterSkillBody(e.target.value),
                                    })
                                  : null,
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
                  {
                    className: 'eb-card-hero',
                    style: {
                      background: 'linear-gradient(155deg, ' + accent + '26 0%, transparent 78%)',
                    },
                  },
                  h('span', { className: 'eb-card-safety' },
                    h('span', { className: 'eb-dot', style: { background: permissionColor(permMode) } }),
                    permissionShort(permMode),
                  ),
                  h(BotAvatar, { bot: previewBot, size: 78, online: true }),
                  h(
                    'div',
                    null,
                    h('div', { className: 'eb-card-title' }, previewBot.name),
                    h('p', { className: 'eb-card-tagline' }, previewBot.tagline),
                  ),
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
                    selectedToolkits.length > 3
                      ? h('span', { className: 'eb-pill-meta' }, '+' + (selectedToolkits.length - 3))
                      : null,
                  ),
                  selectedWorkflows.length > 0
                    ? h(
                        'div',
                        { className: 'eb-chip-row' },
                        selectedWorkflows.slice(0, 2).map((wf) => h('span', { key: wf, className: 'eb-wf-chip' }, wf)),
                      )
                    : null,
                ),
              ),
              h(
                'div',
                { className: 'eb-tk-tools', style: { textAlign: 'center', lineHeight: 1.4 } },
                '350k smart memory included. Pulls Composio skills once, never bloats chat.',
              ),
            ),
          ),
          h(
            'div',
            { className: 'eb-modal-foot' },
            h(
              'button',
              {
                type: 'button',
                className: 'eb-btn eb-btn-quiet',
                onClick: () => (step === 1 ? onClose() : setStep(step - 1)),
              },
              step === 1 ? 'Cancel' : 'Back',
            ),
            h(
              'div',
              { style: { display: 'flex', gap: 8 } },
              step < 3
                ? h(
                    'button',
                    { type: 'button', className: 'eb-btn eb-btn-primary', onClick: handleNext },
                    'Next',
                  )
                : h(
                    React.Fragment,
                    null,
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn',
                        disabled: saving,
                        onClick: () => doSave(false),
                      },
                      saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save Only',
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'eb-btn eb-btn-primary',
                        disabled: saving,
                        onClick: () => doSave(true),
                      },
                      saving ? 'Saving...' : isEdit ? 'Save & Chat' : 'Create & Chat',
                    ),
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
          try {
            return typeof localStorage !== 'undefined' && localStorage.getItem('eb-hide-readiness') === '1'
          } catch {
            return false
          }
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
            if (!res || !res.ok) {
              throw new Error((res && res.error && res.error.message) || 'Failed to load bots')
            }
            const nextBots = Array.isArray(res.value.bots) ? res.value.bots : []
            setBots(nextBots)
            setBotsCache(nextBots)
            setAvailableSkills(Array.isArray(res.value.availableSkills) ? res.value.availableSkills : [])
            setPresetAvatars(Array.isArray(res.value.presetAvatars) ? res.value.presetAvatars : [])
            if (readyRes && readyRes.ok) setReadiness(readyRes.value)
            if (wfRes && wfRes.ok && Array.isArray(wfRes.value.workflows)) {
              setAvailableWorkflows(wfRes.value.workflows)
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => {
          loadBots()
          const off = typeof ctx.on === 'function' ? ctx.on('connection/reset', () => loadBots()) : null
          return () => {
            if (typeof off === 'function') off()
          }
        }, [loadBots])

        const handleValidateBot = async (botId) => {
          const res = await ctx.connection.rpc.call('/ecom-bots', 'validate', { botId })
          if (!res || !res.ok) {
            throw new Error((res && res.error && res.error.message) || 'Validation failed')
          }
          return res.value
        }

        const toggleHideReadiness = (hide) => {
          setHideReadiness(hide)
          try {
            if (typeof localStorage !== 'undefined') {
              if (hide) localStorage.setItem('eb-hide-readiness', '1')
              else localStorage.removeItem('eb-hide-readiness')
            }
          } catch {
            // ignore storage errors
          }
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
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: bot.presetId || 'bot-' + bot.id,
          })
          setInspector(null)
        }

        const handleBuildWithAI = () => {
          const builder = bots.find((b) => b.id === 'harness-builder')
          const presetId = (builder && builder.presetId) || 'bot-harness-builder'
          pendingAutoPrompt = {
            presetId,
            text: GRILL_ME_PROMPT,
            ts: Date.now(),
          }
          ctx.uiWorkspace.startSession(undefined, {
            agentPreset: presetId,
            prompt: GRILL_ME_PROMPT,
            whenDraftExists: 'replace',
          })
        }

        const handleSaveBot = async (payload, botId, opts) => {
          const endpoint = botId ? 'update' : 'create'
          const body = botId ? { botId, patch: payload } : payload
          const res = await ctx.connection.rpc.call('/ecom-bots', endpoint, body)
          if (!res || !res.ok) {
            throw new Error((res && res.error && res.error.message) || 'Failed to save bot')
          }
          await loadBots()
          if (opts && opts.openChat && res.value) {
            const presetId = res.value.presetId || 'bot-' + res.value.id
            ctx.uiWorkspace.startSession(undefined, { agentPreset: presetId })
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
          ? bots.filter((b) => {
              const hay = [
                b.name,
                b.id,
                b.tagline,
                ...(b.skills || []).map((s) => s.name),
                ...(b.toolkits || []).map((t) => t.label),
              ]
                .join(' ')
                .toLowerCase()
              return hay.includes(q)
            })
          : bots

        const missingItems =
          readiness && Array.isArray(readiness.items)
            ? readiness.items.filter((i) => !i.ready)
            : []

        return h(
          'div',
          { className: 'eb-page' },
          h(
            'div',
            { className: 'eb-wrap' },
            h(
              'div',
              { className: 'eb-header' },
              h(
                'div',
                null,
                h('h1', { className: 'eb-title' }, 'Bots'),
                h('p', { className: 'eb-subtitle' }, 'Pick a bot to chat, or create a new one in seconds.'),
              ),
              h(
                'div',
                { className: 'eb-controls' },
                bots.length > 1
                  ? h('input', {
                      className: 'eb-input eb-search',
                      placeholder: 'Search bots...',
                      value: query,
                      onChange: (e) => setQuery(e.target.value),
                    })
                  : null,
                h(
                  'button',
                  { type: 'button', className: 'eb-btn', onClick: handleBuildWithAI },
                  'Build with AI',
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'eb-btn eb-btn-primary',
                    onClick: () => setFormModal({ mode: 'create', bot: null }),
                  },
                  '+ New Bot',
                ),
              ),
            ),
            error ? h('div', { className: 'eb-error' }, error) : null,
            missingItems.length > 0 && !hideReadiness
              ? h(
                  'div',
                  { className: 'eb-status-strip' },
                  h(
                    'span',
                    null,
                    'Optional setup remaining: ' +
                      missingItems
                        .map((i) =>
                          i.id === 'composio'
                            ? 'Connect Composio in Settings'
                            : i.label,
                        )
                        .join(' · '),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'eb-btn eb-btn-quiet eb-btn-sm',
                      style: { padding: '2px 8px' },
                      onClick: () => toggleHideReadiness(true),
                    },
                    'Dismiss',
                  ),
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
                          {
                            className: 'eb-card-hero',
                            style: {
                              background:
                                'linear-gradient(155deg, ' +
                                (bot.accent || '#6366f1') +
                                '24 0%, transparent 78%)',
                            },
                          },
                          h(
                            'span',
                            { className: 'eb-card-safety' },
                            h('span', { className: 'eb-dot', style: { background: permissionColor(perms.mode) } }),
                            permissionShort(perms.mode),
                          ),
                          h(BotAvatar, { bot, size: 74, online: true }),
                          h(
                            'div',
                            null,
                            h('h2', { className: 'eb-card-title' }, bot.name),
                            bot.tagline ? h('p', { className: 'eb-card-tagline' }, bot.tagline) : null,
                          ),
                        ),
                        h(
                          'div',
                          { className: 'eb-card-body' },
                          h(
                            'div',
                            { className: 'eb-chip-row' },
                            shownSkills.map((sk) =>
                              h(
                                'button',
                                {
                                  key: sk.name,
                                  type: 'button',
                                  className: 'eb-skill-pill' + (sk.found ? '' : ' eb-skill-missing'),
                                  title: sk.description || sk.name,
                                  onClick: (e) => {
                                    e.stopPropagation()
                                    openInspector(bot.id, 'skill:' + sk.name)
                                  },
                                },
                                sk.hardEnforced ? h(ShieldIcon) : null,
                                sk.name,
                              ),
                            ),
                            extraSkills > 0
                              ? h('span', { className: 'eb-pill-meta' }, '+' + extraSkills)
                              : null,
                            workflows.length > 0
                              ? h('span', { className: 'eb-wf-chip' }, workflows[0])
                              : toolkits.length > 0
                                ? h('span', { className: 'eb-pill-meta' }, toolkits.length + ' powers')
                                : null,
                          ),
                        ),
                      ),
                      h(
                        'div',
                        { className: 'eb-card-foot' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'eb-btn eb-btn-primary eb-btn-sm',
                            style: { flex: 1 },
                            onClick: () => handleChat(bot),
                          },
                          'Chat',
                        ),
                        h(
                          'button',
                          { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openEditor(bot) },
                          'Edit',
                        ),
                        h(
                          'button',
                          { type: 'button', className: 'eb-btn eb-btn-sm', onClick: () => openInspector(bot.id, 'overview') },
                          'Inspect',
                        ),
                        confirmDeleteId === bot.id
                          ? h(
                              React.Fragment,
                              null,
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'eb-btn eb-btn-danger eb-btn-sm',
                                  onClick: () => handleDelete(bot.id),
                                },
                                'Yes',
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'eb-btn eb-btn-quiet eb-btn-sm',
                                  onClick: () => setConfirmDeleteId(null),
                                },
                                'No',
                              ),
                            )
                          : h(
                              'button',
                              {
                                type: 'button',
                                className: 'eb-btn eb-btn-quiet eb-btn-sm',
                                title: 'Delete bot',
                                onClick: () => setConfirmDeleteId(bot.id),
                              },
                              'Delete',
                            ),
                      ),
                    )
                  }),
                  !q
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'eb-card-new',
                          onClick: () => setFormModal({ mode: 'create', bot: null }),
                        },
                        h('span', { className: 'eb-card-new-circle' }, '+'),
                        h('strong', { style: { fontSize: 15, color: 'var(--dsw-alias-label-primary, #111827)' } }, 'Create a New Bot'),
                        h('span', { className: 'eb-desc', style: { maxWidth: 200 } }, 'Pick a role, choose its portrait, and start chatting in seconds.'),
                      )
                    : null,
                ),
          ),
          inspector
            ? h(InspectorModal, {
                bot: inspector.bot,
                initialTab: inspector.initialTab,
                onClose: () => setInspector(null),
                onChat: handleChat,
                onEdit: openEditor,
                onValidate: handleValidateBot,
              })
            : null,
          formModal
            ? h(BotBuilderModal, {
                mode: formModal.mode,
                initialBot: formModal.bot,
                availableSkills,
                availableWorkflows,
                presetAvatars,
                onClose: () => setFormModal(null),
                onSave: handleSaveBot,
              })
            : null,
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

      const BotsPage = createBotsPage(ctx)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register(
              {
                name: 'main',
                key: PANEL_ID,
              },
              BotsPage,
            ),
          ),
        'ecom-bots: main page',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 5,
                label: () => 'Bots',
              },
              BotsIcon,
            ),
          ),
        'ecom-bots: sidebar entry',
      )

      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['sessions'], (sCtx) => {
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
                            const binding =
                              sCtx.sessions && typeof sCtx.sessions.binding === 'function'
                                ? sCtx.sessions.binding(sessionId)
                                : undefined
                            const conv = typeof ctx.get === 'function' ? ctx.get('conversation') : undefined
                            if (
                              binding &&
                              conv &&
                              conv.input &&
                              typeof conv.input.requestDraftInitialization === 'function'
                            ) {
                              conv.input.requestDraftInitialization(binding, {
                                prompt: text,
                                whenDraftExists: 'replace',
                              })
                            }
                            const ed = document.querySelector('[contenteditable="true"]')
                            if (ed && typeof ed.focus === 'function') ed.focus()
                          },
                          onOpenBots: () => {
                            const layout = typeof ctx.get === 'function' ? ctx.get('layout') : undefined
                            if (layout && typeof layout.selectPanel === 'function') {
                              layout.selectPanel(PANEL_ID)
                            }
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
        // Optional chat dock enhancement; Bots page remains usable without it.
      }
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
