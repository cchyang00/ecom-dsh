import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT_DIR } from './_lib.mjs'

const REPO_URL = 'https://github.com/cchyang00/ecom-dsh'
const INDEX_URL = 'https://raw.githubusercontent.com/cchyang00/ecom-dsh/main/index.json'

const PLUGIN_SPECS = [
  {
    dir: 'packages/ecom-plugin-composio',
    title: 'Composio',
    category: 'connectors',
    labels: ['official', 'oauth', 'no-build'],
    keywords: ['composio', 'oauth', 'shopify', 'meta-ads', 'gmail', 'drive', 'skills', 'mcp'],
  },
  {
    dir: 'packages/ecom-plugin-browser',
    title: 'Persistent Agent Browser',
    category: 'automation',
    labels: ['official', 'no-build'],
    keywords: ['browser', 'chrome', 'cdp', 'chrome-devtools-mcp', 'chrome-devtools', 'agent-browser', 'google-flow', 'persistent'],
  },
  {
    dir: 'packages/ecom-workflows',
    title: 'Visual Workflows',
    category: 'automation',
    labels: ['official', 'no-build'],
    keywords: ['workflows', 'n8n', 'mind-map', 'automation', 'antigravity', 'codex', 'composio'],
  },
  {
    dir: 'packages/ecom-plugin-antigravity',
    title: 'Antigravity Connector (CLI + ACP)',
    category: 'models',
    labels: ['official', 'no-build'],
    keywords: ['antigravity', 'agy', 'acp', 'gemini', 'neon', 'carbon', 'orchestrator', 'subagent'],
  },
  {
    dir: 'packages/ecom-plugin-codex',
    title: 'Codex Connector',
    category: 'models',
    labels: ['official', 'no-build'],
    keywords: ['codex', 'openai', 'cli', 'review', 'resume', 'subagent'],
  },
  {
    dir: 'packages/ecom-plugin-themes',
    title: 'Designer Themes',
    category: 'appearance',
    labels: ['official', 'no-build'],
    keywords: ['themes', 'dark-mode', 'light-mode', 'tokyo-night', 'catppuccin', 'accent', 'palette'],
  },
  {
    dir: 'packages/ecom-plugin-compaction',
    title: 'Smart Auto-Compaction',
    category: 'performance',
    labels: ['official', 'no-build'],
    keywords: ['compaction', 'tokens', 'context', 'pruner', 'memory', 'efficiency', '350k'],
  },
]

function svgDataUrl(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
}

const CAT_ICONS = {
  marketplace: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#0f172a"/><rect x="14" y="14" width="16" height="16" rx="4" fill="#38bdf8"/><rect x="34" y="14" width="16" height="16" rx="4" fill="#818cf8"/><rect x="14" y="34" width="16" height="16" rx="4" fill="#a78bfa"/><rect x="34" y="34" width="16" height="16" rx="4" fill="#e2e8f0"/></svg>',
  ),
  upgrader: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#18181b"/><path d="M32 45V20M21 30l11-11 11 11" fill="none" stroke="#f4f4f5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ),
  models: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#171717"/><circle cx="32" cy="32" r="14" fill="none" stroke="#e5e5e5" stroke-width="3.5"/><circle cx="32" cy="32" r="5" fill="#38bdf8"/></svg>',
  ),
  memory: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#1e293b"/><rect x="16" y="17" width="32" height="8" rx="3" fill="#e2e8f0"/><rect x="16" y="28" width="32" height="8" rx="3" fill="#94a3b8"/><rect x="16" y="39" width="22" height="8" rx="3" fill="#64748b"/></svg>',
  ),
  appearance: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#1e1e2e"/><rect x="15" y="17" width="34" height="30" rx="6" fill="none" stroke="#cdd6f4" stroke-width="3.5"/><line x1="15" y1="27" x2="49" y2="27" stroke="#89b4fa" stroke-width="3.5"/></svg>',
  ),
  performance: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#0f172a"/><rect x="14" y="34" width="8" height="16" rx="2" fill="#38bdf8"/><rect x="28" y="22" width="8" height="28" rx="2" fill="#818cf8"/><rect x="42" y="14" width="8" height="36" rx="2" fill="#a78bfa"/></svg>',
  ),
  remote: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#18181b"/><rect x="21" y="12" width="22" height="40" rx="5" fill="none" stroke="#e4e4e7" stroke-width="3.5"/><circle cx="32" cy="44" r="2.5" fill="#e4e4e7"/></svg>',
  ),
  automation: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#171717"/><circle cx="32" cy="20" r="6" fill="#f5f5f5"/><circle cx="19" cy="41" r="5" fill="#a3a3a3"/><circle cx="45" cy="41" r="5" fill="#a3a3a3"/><path d="M29 25l-7 11M35 25l7 11" stroke="#737373" stroke-width="3" stroke-linecap="round"/></svg>',
  ),
  community: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="16" fill="#18181b"/><rect x="13" y="14" width="38" height="36" rx="6" fill="none" stroke="#e4e4e7" stroke-width="3.5"/><line x1="36" y1="14" x2="36" y2="50" stroke="#e4e4e7" stroke-width="3.5"/><rect x="40" y="21" width="7" height="4" rx="1.5" fill="#94a3b8"/><rect x="40" y="29" width="7" height="4" rx="1.5" fill="#94a3b8"/></svg>',
  ),
}

// All entries verified live via `dsh plugin add` + `--dump-config` on stock @deepseek-ai/dsh@0.4.0-rc.2.
const COMMUNITY_PICKS = [
  // Plugin Library & Lifecycle (featured)
  {
    name: 'dsh-plugin',
    version: '2.6.0',
    title: 'DSH Plugin Library (dsh-plugin.org)',
    description:
      'In-app community plugin marketplace for DeepSeek Harness: browse, search, and install 6,000+ verified npm plugins out of 23,000+ indexed without leaving DSH.',
    author: 'DSH Plugin Hub contributors',
    homepage: 'https://dsh-plugin.org',
    repository: { url: 'https://github.com/dshplugin/dsh-plugin-hub' },
    category: 'marketplace',
    labels: ['community', 'featured'],
    keywords: ['marketplace', 'library', 'hub', 'discover', 'install', 'dsh-plugin'],
    icon: CAT_ICONS.marketplace,
  },
  {
    name: 'dsh-plugin-upgrader',
    version: '1.13.1',
    title: 'Plugin Upgrader & Rollback',
    description:
      'Upgrade installed plugins straight from the Plugins page with version history, rollback, live pnpm progress, and confirmed multi-select uninstall.',
    author: 'zuwenyin',
    homepage: 'https://github.com/zuwenyin/dsh-plugin-upgrader#readme',
    repository: { url: 'https://github.com/zuwenyin/dsh-plugin-upgrader' },
    engines: { dsh: '>=0.2.1-rc.3 <0.5.0-0' },
    category: 'marketplace',
    labels: ['community', 'featured'],
    keywords: ['upgrade', 'rollback', 'plugins', 'versions', 'manager'],
    icon: CAT_ICONS.upgrader,
  },

  // Thinking, Vision & Search
  {
    name: 'dsh-thinking-levels',
    version: '4.17.27',
    title: 'Thinking Levels (Auto Effort)',
    description:
      'Per-turn reasoning_effort control for DeepSeek Harness with automatic thinking-level adjustment across tool rounds.',
    author: 'drscrewdriver',
    homepage: 'https://github.com/drscrewdriver/dsh-thinking-levels#readme',
    repository: { url: 'https://github.com/drscrewdriver/dsh-thinking-levels' },
    engines: { dsh: '>=0.1.0-rc.8 <0.5.0-0' },
    category: 'models',
    labels: ['community'],
    keywords: ['thinking', 'reasoning', 'effort', 'auto', 'tokens'],
    icon: CAT_ICONS.models,
  },
  {
    name: 'dsh-vision-router',
    version: '3.8.2',
    title: 'Vision Router',
    description:
      'Gives text-only DeepSeek Harness models eyes with a built-in free vision chain and pixel-level image inspection tools.',
    author: 'ysr666',
    homepage: 'https://github.com/ysr666/dsh-vision-router',
    repository: { url: 'https://github.com/ysr666/dsh-vision-router' },
    engines: { dsh: '>=0.2.1-rc.5 <0.3.1-0 || >=0.4.0-alpha.1 <0.4.1-0' },
    category: 'models',
    labels: ['community'],
    keywords: ['vision', 'images', 'ocr', 'screenshots', 'multimodal'],
    icon: CAT_ICONS.models,
  },
  {
    name: 'dsh-free-search',
    version: '1.7.6',
    title: 'Free Multi-Engine Search',
    description:
      'Keyless multi-engine web search across 39 engines (21 require no API key) so agents can search without paid search keys.',
    author: 'DDDMUC',
    homepage: 'https://github.com/DDDMUC/dsh-free-search#readme',
    repository: { url: 'https://github.com/DDDMUC/dsh-free-search' },
    engines: { dsh: '>=0.2.1-rc.2 <0.5.0-0' },
    category: 'connectors',
    labels: ['community'],
    keywords: ['search', 'web', 'free', 'keyless', 'duckduckgo', 'bing'],
    icon: CAT_ICONS.marketplace,
  },
  {
    name: '@liustack/modlens',
    version: '3.28.1',
    title: 'ModLens Auto Vision',
    description:
      'Automatic paste-to-vision for text-only models (DeepSeek, GLM) powered by your free Antigravity CLI with structured OCR and layout analysis.',
    author: 'Leon Liu',
    homepage: 'https://github.com/liustack/modlens#readme',
    repository: { url: 'https://github.com/liustack/modlens' },
    category: 'models',
    labels: ['community', 'featured'],
    keywords: ['vision', 'images', 'ocr', 'screenshots', 'antigravity', 'auto'],
    icon: CAT_ICONS.models,
  },
  {
    name: '@liustack/modsearch',
    version: '5.10.19',
    title: 'ModSearch Free Web & X Search',
    description:
      'Zero-config keyless web search, X (Twitter) search, and single-page fetch with automatic failover across Firecrawl, Parallel, Keenable, You.com, and more.',
    author: 'Leon Liu',
    homepage: 'https://github.com/liustack/modsearch#readme',
    repository: { url: 'https://github.com/liustack/modsearch' },
    category: 'connectors',
    labels: ['community', 'featured'],
    keywords: ['search', 'web', 'twitter', 'x', 'free', 'keyless'],
    icon: CAT_ICONS.marketplace,
  },
  {
    name: 'dsh-video-lens',
    version: '0.3.2',
    title: 'Video Lens (Frame + Audio)',
    description:
      'Gives text-only agents eyes and ears on local video files with fast ffprobe metadata, scene-aware frame sampling, and audio transcript support.',
    author: 'dundunhan',
    homepage: 'https://github.com/dundunhan/dsh-video-lens',
    repository: { url: 'https://github.com/dundunhan/dsh-video-lens' },
    category: 'models',
    labels: ['community', 'featured'],
    keywords: ['video', 'frames', 'audio', 'ffprobe', 'creative', 'review'],
    icon: CAT_ICONS.models,
  },

  // Memory, Self-Evolution & Safety Rollback
  {
    name: 'dsh-mnemon',
    version: '1.0.11',
    title: 'Mnemon Layered Memory',
    description:
      'Composable layered memory for DeepSeek Harness combining runtime memory, project documents, switchable memory spaces, and self-evolving skills.',
    author: 'omdsh-dev',
    homepage: 'https://github.com/omdsh-dev/dsh-mnemon#readme',
    repository: { url: 'https://github.com/omdsh-dev/dsh-mnemon' },
    engines: { dsh: '>=0.2.0-rc.2 <0.2.1-0 || >=0.2.1-rc.1 <0.3.0-0 || >=0.3.0-alpha.1 <0.4.0-0 || 0.4.0-alpha.1 || 0.4.0-rc.1 || 0.4.0-rc.2 || 0.4.1-alpha.1' },
    category: 'memory',
    labels: ['community', 'featured'],
    keywords: ['memory', 'context', 'project', 'layered', 'recall', 'skills'],
    icon: CAT_ICONS.memory,
  },
  {
    name: 'dsh-memory-evolve',
    version: '0.1.0',
    title: 'Memory Evolve',
    description:
      'Layered global, user, project, git branch, and daily memory paired with automatic experience capture and skill self-evolution.',
    author: 'csyangwen',
    homepage: 'https://github.com/csyangwen/dsh-memory-evolve',
    repository: { url: 'https://github.com/csyangwen/dsh-memory-evolve' },
    category: 'memory',
    labels: ['community'],
    keywords: ['memory', 'self-improve', 'evolve', 'skills', 'learning'],
    icon: CAT_ICONS.memory,
  },
  {
    name: 'dsh-deja',
    version: '0.26.3',
    title: 'Deja-Vu Session Recall',
    description:
      'Local zero-cloud MCP memory and session history search across DSH, Codex, Claude Code, Cursor, OpenCode, and Gemini CLI.',
    author: 'vshulcz',
    homepage: 'https://github.com/vshulcz/deja-vu',
    repository: { url: 'https://github.com/vshulcz/deja-vu' },
    engines: { dsh: '>=0.2.0-rc.2' },
    category: 'memory',
    labels: ['community'],
    keywords: ['memory', 'search', 'history', 'recall', 'mcp', 'local'],
    icon: CAT_ICONS.memory,
  },
  {
    name: '@goodandready/dsh-time-machine',
    version: '0.1.39',
    title: 'Time Machine Checkpoints',
    description:
      'Smart workspace checkpoints, safety guards, and instant rollback before risky edits or long agent runs.',
    author: 'GooDAnDReaDY',
    homepage: 'https://github.com/GooDAnDReaDY/dsh-time-machine#readme',
    repository: { url: 'https://github.com/GooDAnDReaDY/dsh-time-machine' },
    engines: { dsh: '>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0' },
    category: 'memory',
    labels: ['community'],
    keywords: ['checkpoint', 'rollback', 'safety', 'backup', 'undo'],
    icon: CAT_ICONS.memory,
  },
  {
    name: 'dsh-rewind-plugin',
    version: '0.30.2',
    title: 'In-Window Rewind (/rewind)',
    description:
      'Claude Code style in-window conversation rewind to any earlier message with optional workspace file restore and zero forking.',
    author: 'SiriLee',
    homepage: 'https://github.com/SiriLee/dsh-rewind#readme',
    repository: { url: 'https://github.com/SiriLee/dsh-rewind' },
    engines: { dsh: '>=0.4.0-rc.1 <0.5.0-0' },
    category: 'memory',
    labels: ['community', 'featured'],
    keywords: ['rewind', 'undo', 'rollback', 'safety', 'restore'],
    icon: CAT_ICONS.memory,
  },

  // Context, UI, Interactive Rendering & Skills
  {
    name: 'dsh-context',
    version: '0.101.3',
    title: 'DSH Context Inspector',
    description:
      'Live context usage dashboard, token trends, file activity, and /context command to see exactly what fills every conversation.',
    author: 'bowenliang123',
    homepage: 'https://github.com/bowenliang123/dsh-context',
    repository: { url: 'https://github.com/bowenliang123/dsh-context' },
    engines: { dsh: '>=0.4.0-rc.1' },
    category: 'performance',
    labels: ['community', 'featured'],
    keywords: ['context', 'tokens', 'dashboard', 'inspector', 'dsh-plugin'],
    icon: CAT_ICONS.performance,
  },
  {
    name: 'dsh-cost-meter',
    version: '1.9.143',
    title: 'Cost Meter & Quota Tracker',
    description:
      'Real-time per-session and daily token spend, budgets, balances, coding plan quotas, and peak/off-peak pricing alerts.',
    author: 'Han-1413141',
    homepage: 'https://github.com/Han-1413141/dsh-cost-meter#readme',
    repository: { url: 'https://github.com/Han-1413141/dsh-cost-meter' },
    category: 'performance',
    labels: ['community', 'featured'],
    keywords: ['cost', 'spend', 'budget', 'quota', 'tokens', 'meter'],
    icon: CAT_ICONS.performance,
  },
  {
    name: 'dsh-client-auto-continue',
    version: '0.24.3',
    title: 'Auto-Continue on Interrupts',
    description:
      'Host-side recovery that automatically resumes turns interrupted by 429 rate limits, timeouts, transient 5xx errors, or restarts.',
    author: 'HsiangNianian',
    homepage: 'https://github.com/HsiangNianian/dsh-auto-continue',
    repository: { url: 'https://github.com/HsiangNianian/dsh-auto-continue' },
    engines: { dsh: '>=0.1.0-rc.7' },
    category: 'automation',
    labels: ['community', 'featured'],
    keywords: ['auto-continue', 'retry', 'resume', '429', 'long-running'],
    icon: CAT_ICONS.automation,
  },
  {
    name: 'dsh-config-manager',
    version: '0.20.0',
    title: 'Config Manager (Backup & Sync)',
    description:
      'One-click backup, restore, export, import, and cross-PC migration for your DeepSeek Harness plugins, MCP servers, and skills.',
    author: 'xiajiajun516',
    homepage: 'https://github.com/xiajiajun516/dsh-config-manager#readme',
    repository: { url: 'https://github.com/xiajiajun516/dsh-config-manager' },
    engines: { dsh: '>=0.1.0-rc.6 <0.5.0-0' },
    category: 'marketplace',
    labels: ['community', 'featured'],
    keywords: ['backup', 'restore', 'export', 'import', 'sync', 'migration'],
    icon: CAT_ICONS.marketplace,
  },
  {
    name: 'dsh-plugin-context-mode',
    version: '1.0.2',
    title: 'Context Mode (FTS5 Index)',
    description:
      'SQLite FTS5 indexing, bounded execution, and context window protection for large repositories and long sessions.',
    author: 'Phillip Webber',
    homepage: 'https://github.com/Domush/dsh-plugin-context-mode#readme',
    repository: { url: 'https://github.com/Domush/dsh-plugin-context-mode' },
    category: 'performance',
    labels: ['community'],
    keywords: ['context', 'fts5', 'indexing', 'tokens', 'compression'],
    icon: CAT_ICONS.performance,
  },
  {
    name: 'dsh-better-sidebar',
    version: '0.37.0',
    title: 'Better Sidebar Workbench',
    description:
      'Upgrades the right sidebar into an editable file, terminal, Git, and subagent workbench with one-click fallback to official tabs.',
    author: 'omdsh-dev',
    homepage: 'https://github.com/omdsh-dev/dsh-better-sidebar',
    repository: { url: 'https://github.com/omdsh-dev/dsh-better-sidebar' },
    engines: { dsh: '>=0.4.0-rc.1 <0.5.0' },
    category: 'community',
    labels: ['community'],
    keywords: ['sidebar', 'workbench', 'terminal', 'git', 'files', 'dsh-plugin'],
    icon: CAT_ICONS.community,
  },
  {
    name: '@changfenhuang/dsh-genui',
    version: '0.23.0',
    title: 'GenUI Inline Widgets',
    description:
      'Renders interactive charts, plots, forms, calculators, Mermaid diagrams, and 3D widgets inline inside DeepSeek Harness replies.',
    author: 'omdsh-dev',
    homepage: 'https://github.com/omdsh-dev/dsh-genui',
    repository: { url: 'https://github.com/omdsh-dev/dsh-genui' },
    engines: { dsh: '^0.2.0-rc.1 <0.2.3-alpha.1 || ^0.2.1-alpha.1 <0.2.3-alpha.1 || ^0.2.2-alpha.2 <0.2.3-alpha.1 || ^0.2.3-alpha.2 || ^0.3.0-alpha.1 <0.4.0-0 || >=0.4.0-alpha.1 <0.4.1-0' },
    category: 'appearance',
    labels: ['community', 'featured'],
    keywords: ['genui', 'charts', 'widgets', 'interactive', 'mermaid', 'dashboards'],
    icon: CAT_ICONS.appearance,
  },
  {
    name: 'dsh-tidy-display',
    version: '0.9.104',
    title: 'Tidy Display Reading View',
    description:
      'Cleans up DeepSeek Harness responses with a calm reading view, message rail, and polished rich-text formatting.',
    author: 'drscrewdriver',
    homepage: 'https://github.com/drscrewdriver/dsh-tidy-display#readme',
    repository: { url: 'https://github.com/drscrewdriver/dsh-tidy-display' },
    engines: { dsh: '>=0.1.0-rc.2 <0.5.0-0' },
    category: 'appearance',
    labels: ['community'],
    keywords: ['display', 'reading', 'clean', 'ui', 'typography'],
    icon: CAT_ICONS.appearance,
  },
  {
    name: 'dsh-claude-style',
    version: '0.25.0',
    title: 'Claude Desktop Style Theme',
    description:
      'Claude Code Desktop visual style and warm ivory/dark aesthetic overhaul for DeepSeek Harness web GUI.',
    author: 'Nwflower',
    homepage: 'https://github.com/Nwflower/dsh-claude-style#readme',
    repository: { url: 'https://github.com/Nwflower/dsh-claude-style' },
    category: 'appearance',
    labels: ['community'],
    keywords: ['theme', 'claude', 'ivory', 'dark', 'style'],
    icon: CAT_ICONS.appearance,
  },
  {
    name: 'dsh-plugin-message-history',
    version: '1.0.6',
    title: 'Prompt Message History',
    description:
      'Persistent arrow-key navigation through your past prompts right inside the DeepSeek Harness composer.',
    author: 'Domush',
    homepage: 'https://github.com/Domush/dsh-plugin-message-history#readme',
    repository: { url: 'https://github.com/Domush/dsh-plugin-message-history' },
    category: 'appearance',
    labels: ['community'],
    keywords: ['history', 'keyboard', 'composer', 'arrows', 'ux'],
    icon: CAT_ICONS.appearance,
  },
  {
    name: '@michengai/dsh-skills-manager',
    version: '1.5.30',
    title: 'Skills Manager',
    description:
      'Load, organize, inspect, and safely manage local Agent Skills from one clean interface inside DeepSeek Harness.',
    author: 'MichengAI',
    homepage: 'https://github.com/MichengAI/dsh-skills-manager#readme',
    repository: { url: 'https://github.com/MichengAI/dsh-skills-manager' },
    engines: { dsh: '>=0.2.2-rc.1 <0.5.0-0' },
    category: 'automation',
    labels: ['community'],
    keywords: ['skills', 'manager', 'library', 'local', 'agents'],
    icon: CAT_ICONS.automation,
  },

  // Remote Access, Alerts, Automation, Subagents & Native Speed
  {
    name: 'dsh-pocket',
    version: '2.16.4',
    title: 'DSH Pocket (Phone Remote)',
    description:
      'Scan a QR code from your phone to control and monitor your computer DeepSeek Harness session over LAN or secure relay.',
    author: 'shaobeichen',
    homepage: 'https://github.com/shaobeichen/dsh-pocket',
    repository: { url: 'https://github.com/shaobeichen/dsh-pocket' },
    category: 'remote',
    labels: ['community', 'featured'],
    keywords: ['mobile', 'phone', 'qr', 'remote', 'sync'],
    icon: CAT_ICONS.remote,
  },
  {
    name: '@xmanrui/dsh-im',
    version: '5.16.2',
    title: 'IM Channel Bridge',
    description:
      'Connect Telegram, WhatsApp, Slack, Discord, WeChat, Lark, DingTalk, QQ, and Matrix bots directly to DeepSeek Harness.',
    author: 'xmanrui',
    homepage: 'https://github.com/xmanrui/dsh-im#readme',
    repository: { url: 'https://github.com/xmanrui/dsh-im' },
    category: 'remote',
    labels: ['community'],
    keywords: ['telegram', 'whatsapp', 'slack', 'discord', 'im', 'chat'],
    icon: CAT_ICONS.remote,
  },
  {
    name: '@goodandready/dsh-plugin-notify',
    version: '0.4.19',
    title: 'Turn Notifications & Chimes',
    description:
      'Audio chimes, cross-session toasts, desktop push notifications, IM webhooks, and PWA alerts when long tasks finish.',
    author: 'GooDAnDReaDY',
    homepage: 'https://github.com/GooDAnDReaDY/dsh-plugin-notify#readme',
    repository: { url: 'https://github.com/GooDAnDReaDY/dsh-plugin-notify' },
    engines: { dsh: '>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0' },
    category: 'remote',
    labels: ['community'],
    keywords: ['notify', 'alerts', 'push', 'audio', 'webhooks'],
    icon: CAT_ICONS.remote,
  },
  {
    name: '@michengai/dsh-automation',
    version: '1.2.6',
    title: 'Scheduled Automations',
    description:
      'Schedule and run recurring coding or operations tasks automatically in isolated DeepSeek Harness sessions.',
    author: 'MichengAI',
    homepage: 'https://github.com/MichengAI/dsh-automation#readme',
    repository: { url: 'https://github.com/MichengAI/dsh-automation' },
    engines: { dsh: '>=0.2.2-rc.1 <0.5.0-0' },
    category: 'automation',
    labels: ['community'],
    keywords: ['schedule', 'cron', 'automation', 'tasks', 'background'],
    icon: CAT_ICONS.automation,
  },
  {
    name: '@aiwayds/dsh-subagent-registry',
    version: '0.31.0',
    title: 'Custom Subagent Registry',
    description:
      'Register ~/.dsh/agents/*.md markdown specialists as callable DeepSeek Harness subagents with background dispatch and follow-ups.',
    author: 'fliu56',
    homepage: 'https://github.com/fan56/dsh-subagent-registry',
    repository: { url: 'https://github.com/fan56/dsh-subagent-registry' },
    category: 'automation',
    labels: ['community'],
    keywords: ['subagents', 'custom', 'agents', 'markdown', 'delegation'],
    icon: CAT_ICONS.automation,
  },
  {
    name: '@nanmicoder/dsh-agent-teams',
    version: '0.1.34',
    title: 'Agent Teams',
    description:
      'Multi-agent team collaboration (captain, members, task dependencies, messaging) driven by natural language with a live tree monitor.',
    author: 'nanmicoder',
    homepage: 'https://github.com/nanmicoder/dsh-agent-teams',
    repository: { url: 'https://github.com/nanmicoder/dsh-agent-teams' },
    engines: { dsh: '>=0.1.2-alpha.2' },
    category: 'automation',
    labels: ['community', 'featured'],
    keywords: ['multi-agent', 'teams', 'swarm', 'orchestration', 'dsh-plugin'],
    icon: CAT_ICONS.automation,
  },
  {
    name: 'dsh-ops',
    version: '0.5.13',
    title: 'DSH Native Ops Tools',
    description:
      'Fast native file and PTC runtime tools tuned for DeepSeek Harness on Windows x64, macOS arm64, and Linux x64.',
    author: 'T-Auto',
    homepage: 'https://github.com/T-Auto/dsh-ops#readme',
    repository: { url: 'https://github.com/T-Auto/dsh-ops' },
    engines: { dsh: '>=0.4.0-rc.1' },
    category: 'performance',
    labels: ['community'],
    keywords: ['windows', 'native', 'fast', 'files', 'shell', 'ops'],
    icon: CAT_ICONS.performance,
  },
]

function parseArgs(argv) {
  let commit = ''
  let timestamp = 0
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    if (a === '--commit' && argv[i + 1]) commit = String(argv[++i]).trim()
    else if (a === '--timestamp' && argv[i + 1]) timestamp = Number(argv[++i])
  }
  if (!commit) {
    commit = execSync('git rev-parse HEAD', { cwd: ROOT_DIR, encoding: 'utf8' }).trim()
  }
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`Invalid commit SHA "${commit}". Expected a 40-char lowercase hex SHA.`)
  }
  if (!Number.isInteger(timestamp) || timestamp <= 0) {
    timestamp = Math.floor(Date.now() / 1000)
  }
  return { commit, timestamp }
}

function loadMarketIndexModule() {
  const pnpmDir = path.join(ROOT_DIR, 'node_modules', '.pnpm')
  const match = fs.readdirSync(pnpmDir).find((d) => d.startsWith('@deepseek-ai+dsh-plugin-market-index@'))
  if (!match) {
    const allDirs = fs.readdirSync(pnpmDir).filter((d) => d.startsWith('@deepseek-ai+dsh-plugin-mar'))
    for (const dir of allDirs) {
      const candidate = path.join(
        pnpmDir,
        dir,
        'node_modules',
        '@deepseek-ai',
        'dsh-plugin-market-index',
        'lib',
        'index.js',
      )
      if (fs.existsSync(candidate)) {
        return candidate
      }
    }
    throw new Error('Could not locate @deepseek-ai/dsh-plugin-market-index in node_modules/.pnpm.')
  }
  return path.join(
    pnpmDir,
    match,
    'node_modules',
    '@deepseek-ai',
    'dsh-plugin-market-index',
    'lib',
    'index.js',
  )
}

function readIconDataUrl(pkgDir) {
  const iconPath = path.join(pkgDir, 'icon.svg')
  if (!fs.existsSync(iconPath)) {
    throw new Error(`Missing icon.svg in ${pkgDir}`)
  }
  const svgBuf = fs.readFileSync(iconPath)
  if (svgBuf.length === 0 || svgBuf.length > 32 * 1024) {
    throw new Error(`icon.svg in ${pkgDir} must be non-empty and <= 32 KiB.`)
  }
  return `data:image/svg+xml;base64,${svgBuf.toString('base64')}`
}

async function main() {
  const { commit, timestamp } = parseArgs(process.argv.slice(2))

  const gitPlugins = PLUGIN_SPECS.map((spec) => {
    const absDir = path.join(ROOT_DIR, spec.dir)
    const pkgPath = path.join(absDir, 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    if (pkg.scripts && pkg.scripts.prepare) {
      throw new Error(`${pkg.name} must not define a prepare script (keeps Git install zero-build).`)
    }
    if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
      throw new Error(`${pkg.name} must stay zero-dependency for clean 1-click Git installs.`)
    }
    const versionEntry = {
      version: pkg.version,
      publishTimestamp: timestamp,
      source: {
        type: 'git',
        url: REPO_URL,
        commit,
        path: spec.dir,
      },
      ...(pkg.engines?.dsh ? { engines: { dsh: pkg.engines.dsh } } : {}),
    }
    return {
      name: pkg.name,
      title: spec.title,
      description: pkg.description,
      icon: readIconDataUrl(absDir),
      author: pkg.author || 'cchyang00',
      homepage: pkg.homepage || `${REPO_URL}/tree/main/${spec.dir}`,
      repository: {
        url: REPO_URL,
        directory: spec.dir,
      },
      metadata: {
        category: spec.category,
        keywords: spec.keywords,
        labels: spec.labels,
      },
      versions: [versionEntry],
    }
  })

  const npmPlugins = COMMUNITY_PICKS.map((pick) => ({
    name: pick.name,
    title: pick.title,
    description: pick.description,
    icon: pick.icon,
    author: pick.author,
    homepage: pick.homepage,
    repository: pick.repository,
    metadata: {
      category: pick.category || 'community',
      keywords: pick.keywords,
      labels: pick.labels || ['community'],
    },
    versions: [
      {
        version: pick.version,
        publishTimestamp: timestamp,
        source: { type: 'npm' },
        ...(pick.engines ? { engines: pick.engines } : {}),
      },
    ],
  }))

  const indexDoc = {
    format: 1,
    title: 'Ecom DSH Plugin Pack',
    description:
      `Lean zero-build plugin pack for official DeepSeek Harness 0.4.x plus the dsh-plugin.org in-app marketplace library and ${COMMUNITY_PICKS.length} live-verified community picks (including the 13-plugin Node 22 Auto Pack).`,
    metadata: {
      categories: {
        marketplace: { title: 'Plugin Library' },
        connectors: { title: 'Connectors' },
        models: { title: 'Models & AI' },
        automation: { title: 'Automation' },
        memory: { title: 'Memory & Safety' },
        appearance: { title: 'Appearance' },
        performance: { title: 'Context & Speed' },
        remote: { title: 'Remote & Alerts' },
        community: { title: 'Community Picks' },
      },
      labels: {
        official: { title: 'Official' },
        oauth: { title: '1-Click OAuth' },
        'no-build': { title: 'Zero Build' },
        featured: { title: 'Recommended' },
        community: { title: 'dsh-plugin.org' },
      },
    },
    plugins: [...gitPlugins, ...npmPlugins],
  }

  const validatorPath = loadMarketIndexModule()
  const { parseMarketIndex, marketInstallTarget } = await import(pathToFileURL(validatorPath).href)
  const validated = parseMarketIndex(indexDoc, INDEX_URL)

  for (const p of validated.plugins) {
    const v = p.versions[0]
    const target = marketInstallTarget(p.name, v)
    if (v.source.type === 'git' && !target.spec.includes(commit)) {
      throw new Error(`Install spec for ${p.name} did not include commit ${commit}`)
    }
    if (v.source.type === 'npm' && target.spec !== `${p.name}@${v.version}`) {
      throw new Error(`Unexpected npm spec for ${p.name}: ${target.spec}`)
    }
  }

  const outPath = path.join(ROOT_DIR, 'index.json')
  fs.writeFileSync(outPath, JSON.stringify(indexDoc, null, 2) + '\n', 'utf8')
  console.log(`Wrote & validated ${outPath}`)
  console.log(`Commit: ${commit}`)
  console.log(`Git Plugins (${gitPlugins.length}): ${gitPlugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
  console.log(`Community Picks (${npmPlugins.length}): ${npmPlugins.map((p) => `${p.name}@${p.versions[0].version}`).join(', ')}`)
}

await main()
