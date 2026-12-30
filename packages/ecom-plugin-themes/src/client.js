window.__ModuleLoader__.load({
  id: 'ecom-dsh-themes',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const SECTION_ID = 'ecom-themes'
    const STYLE_ID = 'ecom-dsh-themes-styles'
    const STORAGE_KEY = 'ecom-dsh-themes:v1'
    const ACCENT_LAYER_SOURCE = 'ecom-dsh-themes-accent'

    const THEMES = [
      {
        id: 'ecom-warm-paper',
        name: 'Warm Paper',
        description: 'Soft editorial parchment',
        colorScheme: 'light',
        tokens: {
          '--dsw-alias-bg-base': '#faf8f5',
          '--dsw-alias-bg-layer-1': '#ffffff',
          '--dsw-alias-bg-layer-2': '#f6f2eb',
          '--dsw-alias-bg-layer-3': '#ede7dc',
          '--dsw-alias-bg-overlay': '#f3efe8',
          '--dsw-alias-bg-module-platform': '#f1ece3',
          '--dsw-alias-border-l1': 'rgba(28, 25, 23, 0.08)',
          '--dsw-alias-border-l2': 'rgba(28, 25, 23, 0.14)',
          '--dsw-alias-border-l3': 'rgba(28, 25, 23, 0.18)',
          '--dsw-alias-border-l4': 'rgba(28, 25, 23, 0.24)',
          '--dsw-alias-brand-primary': '#1c1917',
          '--dsw-alias-brand-text': '#1c1917',
          '--dsw-alias-button-primary-fill': '#1c1917',
          '--dsw-alias-button-primary-hover': '#36312d',
          '--dsw-alias-card-fill': '#f5f1ea',
          '--dsw-alias-card-fill-hover': '#ece6db',
          '--dsw-alias-label-primary': '#1c1917',
          '--dsw-alias-label-secondary': '#57534e',
          '--dsw-alias-label-tertiary': '#78716c',
          '--dsw-alias-label-on-color': '#faf8f5',
          '--dsw-alias-label-primary-foreground': '#faf8f5',
          '--dsw-alias-label-primary-inverted': '#faf8f5',
          '--dsw-alias-link': '#9a5b13',
          '--dsw-alias-markdown-code-block': '#f4f0e8',
          '--dsw-alias-markdown-code-block-banner': '#ede7dc',
          '--dsw-alias-markdown-inline-code': '#f1ece3',
          '--dsw-alias-interactive-bg-hover': 'rgba(28, 25, 23, 0.06)',
          '--dsw-alias-interactive-bg-active': 'rgba(28, 25, 23, 0.11)',
          '--dsw-specific-sidebar-fill': '#f3efe8',
          '--dsw-specific-sidebar-nav-item-active': '#e7e0d5',
          '--dsw-specific-bubble': '#efeae0',
          '--dsw-specific-bubble-highlight': '#e2dacb',
          '--dsw-specific-input-major': '#ffffff',
        },
      },
      {
        id: 'ecom-cool-slate',
        name: 'Cool Slate',
        description: 'Clean blue-slate daylight',
        colorScheme: 'light',
        tokens: {
          '--dsw-alias-bg-base': '#f8fafc',
          '--dsw-alias-bg-layer-1': '#ffffff',
          '--dsw-alias-bg-layer-2': '#f1f5f9',
          '--dsw-alias-bg-layer-3': '#e2e8f0',
          '--dsw-alias-bg-overlay': '#eef2f6',
          '--dsw-alias-bg-module-platform': '#edf2f7',
          '--dsw-alias-border-l1': 'rgba(15, 23, 42, 0.08)',
          '--dsw-alias-border-l2': 'rgba(15, 23, 42, 0.14)',
          '--dsw-alias-border-l3': 'rgba(15, 23, 42, 0.18)',
          '--dsw-alias-border-l4': 'rgba(15, 23, 42, 0.24)',
          '--dsw-alias-brand-primary': '#0f172a',
          '--dsw-alias-brand-text': '#0f172a',
          '--dsw-alias-button-primary-fill': '#0f172a',
          '--dsw-alias-button-primary-hover': '#1e293b',
          '--dsw-alias-card-fill': '#f1f5f9',
          '--dsw-alias-card-fill-hover': '#e2e8f0',
          '--dsw-alias-label-primary': '#0f172a',
          '--dsw-alias-label-secondary': '#475569',
          '--dsw-alias-label-tertiary': '#64748b',
          '--dsw-alias-label-on-color': '#ffffff',
          '--dsw-alias-label-primary-foreground': '#ffffff',
          '--dsw-alias-label-primary-inverted': '#ffffff',
          '--dsw-alias-link': '#2563eb',
          '--dsw-alias-markdown-code-block': '#f1f5f9',
          '--dsw-alias-markdown-code-block-banner': '#e2e8f0',
          '--dsw-alias-markdown-inline-code': '#edf2f7',
          '--dsw-alias-interactive-bg-hover': 'rgba(15, 23, 42, 0.06)',
          '--dsw-alias-interactive-bg-active': 'rgba(15, 23, 42, 0.1)',
          '--dsw-specific-sidebar-fill': '#f1f5f9',
          '--dsw-specific-sidebar-nav-item-active': '#e2e8f0',
          '--dsw-specific-bubble': '#e8eef8',
          '--dsw-specific-bubble-highlight': '#d6e2f5',
          '--dsw-specific-input-major': '#ffffff',
        },
      },
      {
        id: 'ecom-nord-frost',
        name: 'Nord Frost',
        description: 'Calm Nordic steel light',
        colorScheme: 'light',
        tokens: {
          '--dsw-alias-bg-base': '#f4f6fa',
          '--dsw-alias-bg-layer-1': '#ffffff',
          '--dsw-alias-bg-layer-2': '#e5e9f0',
          '--dsw-alias-bg-layer-3': '#d8dee9',
          '--dsw-alias-bg-overlay': '#eaeef5',
          '--dsw-alias-bg-module-platform': '#e7ebf2',
          '--dsw-alias-border-l1': 'rgba(46, 52, 64, 0.08)',
          '--dsw-alias-border-l2': 'rgba(46, 52, 64, 0.14)',
          '--dsw-alias-border-l3': 'rgba(46, 52, 64, 0.19)',
          '--dsw-alias-border-l4': 'rgba(46, 52, 64, 0.25)',
          '--dsw-alias-brand-primary': '#3b5998',
          '--dsw-alias-brand-text': '#2e3440',
          '--dsw-alias-button-primary-fill': '#3b5998',
          '--dsw-alias-button-primary-hover': '#2f497d',
          '--dsw-alias-card-fill': '#eaeef5',
          '--dsw-alias-card-fill-hover': '#dde3ed',
          '--dsw-alias-label-primary': '#2e3440',
          '--dsw-alias-label-secondary': '#4c566a',
          '--dsw-alias-label-tertiary': '#687387',
          '--dsw-alias-label-on-color': '#ffffff',
          '--dsw-alias-label-primary-foreground': '#ffffff',
          '--dsw-alias-label-primary-inverted': '#ffffff',
          '--dsw-alias-link': '#4c6fa8',
          '--dsw-alias-markdown-code-block': '#eaeef5',
          '--dsw-alias-markdown-code-block-banner': '#dce2ec',
          '--dsw-alias-markdown-inline-code': '#e5e9f0',
          '--dsw-alias-interactive-bg-hover': 'rgba(46, 52, 64, 0.06)',
          '--dsw-alias-interactive-bg-active': 'rgba(46, 52, 64, 0.1)',
          '--dsw-specific-sidebar-fill': '#eaeef5',
          '--dsw-specific-sidebar-nav-item-active': '#d8dee9',
          '--dsw-specific-bubble': '#e2eaf6',
          '--dsw-specific-bubble-highlight': '#cfddf0',
          '--dsw-specific-input-major': '#ffffff',
        },
      },
      {
        id: 'ecom-midnight-obsidian',
        name: 'Midnight Obsidian',
        description: 'Deep monochrome dark',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#0b0d12',
          '--dsw-alias-bg-layer-1': '#151923',
          '--dsw-alias-bg-layer-2': '#1b202d',
          '--dsw-alias-bg-layer-3': '#232939',
          '--dsw-alias-bg-overlay': '#1c2230',
          '--dsw-alias-bg-module-platform': '#171c27',
          '--dsw-alias-border-l1': 'rgba(255, 255, 255, 0.08)',
          '--dsw-alias-border-l2': 'rgba(255, 255, 255, 0.14)',
          '--dsw-alias-border-l3': 'rgba(255, 255, 255, 0.19)',
          '--dsw-alias-border-l4': 'rgba(255, 255, 255, 0.25)',
          '--dsw-alias-brand-primary': '#f1f5f9',
          '--dsw-alias-brand-text': '#f1f5f9',
          '--dsw-alias-button-primary-fill': '#f1f5f9',
          '--dsw-alias-button-primary-hover': '#dbe4f0',
          '--dsw-alias-card-fill': '#141822',
          '--dsw-alias-card-fill-hover': '#1b202d',
          '--dsw-alias-label-primary': '#f1f5f9',
          '--dsw-alias-label-secondary': '#a8b3c7',
          '--dsw-alias-label-tertiary': '#7d89a0',
          '--dsw-alias-label-on-color': '#0b0d12',
          '--dsw-alias-label-primary-foreground': '#0b0d12',
          '--dsw-alias-label-primary-inverted': '#0b0d12',
          '--dsw-alias-link': '#60a5fa',
          '--dsw-alias-markdown-code-block': '#10131b',
          '--dsw-alias-markdown-code-block-banner': '#161b26',
          '--dsw-alias-markdown-inline-code': '#1a202c',
          '--dsw-alias-interactive-bg-hover': 'rgba(255, 255, 255, 0.07)',
          '--dsw-alias-interactive-bg-active': 'rgba(255, 255, 255, 0.12)',
          '--dsw-specific-sidebar-fill': '#11141c',
          '--dsw-specific-sidebar-nav-item-active': '#1e2433',
          '--dsw-specific-bubble': '#1a2234',
          '--dsw-specific-bubble-highlight': '#24304a',
          '--dsw-specific-input-major': '#131722',
        },
      },
      {
        id: 'ecom-tokyo-night',
        name: 'Tokyo Night',
        description: 'Indigo night + blue accent',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#1a1b26',
          '--dsw-alias-bg-layer-1': '#1f2335',
          '--dsw-alias-bg-layer-2': '#24283b',
          '--dsw-alias-bg-layer-3': '#2f3549',
          '--dsw-alias-bg-overlay': '#24283b',
          '--dsw-alias-bg-module-platform': '#222638',
          '--dsw-alias-border-l1': 'rgba(192, 202, 245, 0.09)',
          '--dsw-alias-border-l2': 'rgba(192, 202, 245, 0.16)',
          '--dsw-alias-border-l3': 'rgba(192, 202, 245, 0.22)',
          '--dsw-alias-border-l4': 'rgba(192, 202, 245, 0.28)',
          '--dsw-alias-brand-primary': '#7aa2f7',
          '--dsw-alias-brand-text': '#c0caf5',
          '--dsw-alias-button-primary-fill': '#7aa2f7',
          '--dsw-alias-button-primary-hover': '#89b4fa',
          '--dsw-alias-card-fill': '#1f2335',
          '--dsw-alias-card-fill-hover': '#292e42',
          '--dsw-alias-label-primary': '#c0caf5',
          '--dsw-alias-label-secondary': '#9aa5ce',
          '--dsw-alias-label-tertiary': '#737aa2',
          '--dsw-alias-label-on-color': '#15161e',
          '--dsw-alias-label-primary-foreground': '#15161e',
          '--dsw-alias-label-primary-inverted': '#15161e',
          '--dsw-alias-link': '#7dcfff',
          '--dsw-alias-markdown-code-block': '#16161e',
          '--dsw-alias-markdown-code-block-banner': '#1e202e',
          '--dsw-alias-markdown-inline-code': '#24283b',
          '--dsw-alias-interactive-bg-hover': 'rgba(192, 202, 245, 0.08)',
          '--dsw-alias-interactive-bg-active': 'rgba(192, 202, 245, 0.14)',
          '--dsw-specific-sidebar-fill': '#16161e',
          '--dsw-specific-sidebar-nav-item-active': '#292e42',
          '--dsw-specific-bubble': '#242c44',
          '--dsw-specific-bubble-highlight': '#2f3a59',
          '--dsw-specific-input-major': '#1f2335',
        },
      },
      {
        id: 'ecom-catppuccin-mocha',
        name: 'Catppuccin Mocha',
        description: 'Soft lavender-slate dark',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#1e1e2e',
          '--dsw-alias-bg-layer-1': '#242437',
          '--dsw-alias-bg-layer-2': '#313244',
          '--dsw-alias-bg-layer-3': '#45475a',
          '--dsw-alias-bg-overlay': '#313244',
          '--dsw-alias-bg-module-platform': '#28283c',
          '--dsw-alias-border-l1': 'rgba(205, 214, 244, 0.09)',
          '--dsw-alias-border-l2': 'rgba(205, 214, 244, 0.16)',
          '--dsw-alias-border-l3': 'rgba(205, 214, 244, 0.22)',
          '--dsw-alias-border-l4': 'rgba(205, 214, 244, 0.28)',
          '--dsw-alias-brand-primary': '#cba6f7',
          '--dsw-alias-brand-text': '#cdd6f4',
          '--dsw-alias-button-primary-fill': '#cba6f7',
          '--dsw-alias-button-primary-hover': '#d7b9fa',
          '--dsw-alias-card-fill': '#26263a',
          '--dsw-alias-card-fill-hover': '#313244',
          '--dsw-alias-label-primary': '#cdd6f4',
          '--dsw-alias-label-secondary': '#bac2de',
          '--dsw-alias-label-tertiary': '#9399b2',
          '--dsw-alias-label-on-color': '#181825',
          '--dsw-alias-label-primary-foreground': '#181825',
          '--dsw-alias-label-primary-inverted': '#181825',
          '--dsw-alias-link': '#89b4fa',
          '--dsw-alias-markdown-code-block': '#181825',
          '--dsw-alias-markdown-code-block-banner': '#202030',
          '--dsw-alias-markdown-inline-code': '#313244',
          '--dsw-alias-interactive-bg-hover': 'rgba(205, 214, 244, 0.08)',
          '--dsw-alias-interactive-bg-active': 'rgba(205, 214, 244, 0.14)',
          '--dsw-specific-sidebar-fill': '#181825',
          '--dsw-specific-sidebar-nav-item-active': '#313244',
          '--dsw-specific-bubble': '#2b2a42',
          '--dsw-specific-bubble-highlight': '#383656',
          '--dsw-specific-input-major': '#242437',
        },
      },
      {
        id: 'ecom-espresso',
        name: 'Espresso Dark',
        description: 'Warm cocoa + amber accent',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#171412',
          '--dsw-alias-bg-layer-1': '#1e1a17',
          '--dsw-alias-bg-layer-2': '#26211d',
          '--dsw-alias-bg-layer-3': '#322b26',
          '--dsw-alias-bg-overlay': '#28221e',
          '--dsw-alias-bg-module-platform': '#211c19',
          '--dsw-alias-border-l1': 'rgba(237, 232, 227, 0.09)',
          '--dsw-alias-border-l2': 'rgba(237, 232, 227, 0.16)',
          '--dsw-alias-border-l3': 'rgba(237, 232, 227, 0.22)',
          '--dsw-alias-border-l4': 'rgba(237, 232, 227, 0.28)',
          '--dsw-alias-brand-primary': '#d99b52',
          '--dsw-alias-brand-text': '#ede8e3',
          '--dsw-alias-button-primary-fill': '#d99b52',
          '--dsw-alias-button-primary-hover': '#e4ae6c',
          '--dsw-alias-card-fill': '#1f1b18',
          '--dsw-alias-card-fill-hover': '#2a2420',
          '--dsw-alias-label-primary': '#ede8e3',
          '--dsw-alias-label-secondary': '#bfb6ad',
          '--dsw-alias-label-tertiary': '#8f857c',
          '--dsw-alias-label-on-color': '#171412',
          '--dsw-alias-label-primary-foreground': '#171412',
          '--dsw-alias-label-primary-inverted': '#171412',
          '--dsw-alias-link': '#e3a862',
          '--dsw-alias-markdown-code-block': '#14110f',
          '--dsw-alias-markdown-code-block-banner': '#1b1714',
          '--dsw-alias-markdown-inline-code': '#26211d',
          '--dsw-alias-interactive-bg-hover': 'rgba(237, 232, 227, 0.08)',
          '--dsw-alias-interactive-bg-active': 'rgba(237, 232, 227, 0.14)',
          '--dsw-specific-sidebar-fill': '#120f0d',
          '--dsw-specific-sidebar-nav-item-active': '#2a2420',
          '--dsw-specific-bubble': '#2a231c',
          '--dsw-specific-bubble-highlight': '#382e25',
          '--dsw-specific-input-major': '#1e1a17',
        },
      },
      {
        id: 'ecom-forest-sage',
        name: 'Forest Sage',
        description: 'Deep slate + soft sage',
        colorScheme: 'dark',
        tokens: {
          '--dsw-alias-bg-base': '#111714',
          '--dsw-alias-bg-layer-1': '#17201b',
          '--dsw-alias-bg-layer-2': '#1f2b25',
          '--dsw-alias-bg-layer-3': '#2a3830',
          '--dsw-alias-bg-overlay': '#1f2b25',
          '--dsw-alias-bg-module-platform': '#19231d',
          '--dsw-alias-border-l1': 'rgba(228, 237, 232, 0.09)',
          '--dsw-alias-border-l2': 'rgba(228, 237, 232, 0.16)',
          '--dsw-alias-border-l3': 'rgba(228, 237, 232, 0.22)',
          '--dsw-alias-border-l4': 'rgba(228, 237, 232, 0.28)',
          '--dsw-alias-brand-primary': '#68b684',
          '--dsw-alias-brand-text': '#e4ede8',
          '--dsw-alias-button-primary-fill': '#68b684',
          '--dsw-alias-button-primary-hover': '#7ec697',
          '--dsw-alias-card-fill': '#17201b',
          '--dsw-alias-card-fill-hover': '#212e27',
          '--dsw-alias-label-primary': '#e4ede8',
          '--dsw-alias-label-secondary': '#a9bdb2',
          '--dsw-alias-label-tertiary': '#7d9488',
          '--dsw-alias-label-on-color': '#0d1210',
          '--dsw-alias-label-primary-foreground': '#0d1210',
          '--dsw-alias-label-primary-inverted': '#0d1210',
          '--dsw-alias-link': '#7fd19e',
          '--dsw-alias-markdown-code-block': '#0e1411',
          '--dsw-alias-markdown-code-block-banner': '#151d19',
          '--dsw-alias-markdown-inline-code': '#1f2b25',
          '--dsw-alias-interactive-bg-hover': 'rgba(228, 237, 232, 0.08)',
          '--dsw-alias-interactive-bg-active': 'rgba(228, 237, 232, 0.14)',
          '--dsw-specific-sidebar-fill': '#0d1210',
          '--dsw-specific-sidebar-nav-item-active': '#212e27',
          '--dsw-specific-bubble': '#1b2922',
          '--dsw-specific-bubble-highlight': '#26382f',
          '--dsw-specific-input-major': '#161f1a',
        },
      },
    ]

    const ACCENTS = [
      { id: 'default', label: 'Theme Default', swatch: 'linear-gradient(135deg, #94a3b8, #334155)', tokens: null },
      {
        id: 'deepseek-blue',
        label: 'DeepSeek Blue',
        swatch: '#4176e6',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#4176e6', dark: '#5686fe' },
          '--dsw-alias-button-primary-fill': { light: '#4176e6', dark: '#5686fe' },
          '--dsw-alias-button-primary-hover': { light: '#3162cf', dark: '#7098ff' },
          '--dsw-alias-link': { light: '#2f62d4', dark: '#7aaaff' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#0b1020' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#0b1020' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#0b1020' },
        },
      },
      {
        id: 'indigo',
        label: 'Indigo',
        swatch: '#4f46e5',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#4f46e5', dark: '#818cf8' },
          '--dsw-alias-button-primary-fill': { light: '#4f46e5', dark: '#818cf8' },
          '--dsw-alias-button-primary-hover': { light: '#4338ca', dark: '#9aa3fa' },
          '--dsw-alias-link': { light: '#4f46e5', dark: '#a5b4fc' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#0f1024' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#0f1024' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#0f1024' },
        },
      },
      {
        id: 'amber',
        label: 'Amber',
        swatch: '#b45309',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#b45309', dark: '#f59e0b' },
          '--dsw-alias-button-primary-fill': { light: '#b45309', dark: '#f59e0b' },
          '--dsw-alias-button-primary-hover': { light: '#92400e', dark: '#fbbf24' },
          '--dsw-alias-link': { light: '#b45309', dark: '#fbbf24' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#1c1204' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#1c1204' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#1c1204' },
        },
      },
      {
        id: 'emerald',
        label: 'Emerald',
        swatch: '#047857',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#047857', dark: '#34d399' },
          '--dsw-alias-button-primary-fill': { light: '#047857', dark: '#34d399' },
          '--dsw-alias-button-primary-hover': { light: '#065f46', dark: '#6ee7b7' },
          '--dsw-alias-link': { light: '#047857', dark: '#6ee7b7' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#061f16' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#061f16' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#061f16' },
        },
      },
      {
        id: 'rose',
        label: 'Rose',
        swatch: '#be123c',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#be123c', dark: '#fb7185' },
          '--dsw-alias-button-primary-fill': { light: '#be123c', dark: '#fb7185' },
          '--dsw-alias-button-primary-hover': { light: '#9f1239', dark: '#fda4af' },
          '--dsw-alias-link': { light: '#be123c', dark: '#fda4af' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#240810' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#240810' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#240810' },
        },
      },
      {
        id: 'mono',
        label: 'Monochrome',
        swatch: '#111827',
        tokens: {
          '--dsw-alias-brand-primary': { light: '#111827', dark: '#f3f4f6' },
          '--dsw-alias-button-primary-fill': { light: '#111827', dark: '#f3f4f6' },
          '--dsw-alias-button-primary-hover': { light: '#27272a', dark: '#e5e7eb' },
          '--dsw-alias-link': { light: '#111827', dark: '#f3f4f6' },
          '--dsw-alias-label-on-color': { light: '#ffffff', dark: '#09090b' },
          '--dsw-alias-label-primary-foreground': { light: '#ffffff', dark: '#09090b' },
          '--dsw-alias-label-primary-inverted': { light: '#ffffff', dark: '#09090b' },
        },
      },
    ]

    const CSS = `
      .eth-root {
        display: flex;
        flex-direction: column;
        gap: 16px;
        color: var(--dsw-alias-label-primary, #111827);
        font-family: inherit;
      }
      .eth-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .eth-title {
        font-size: 18px;
        font-weight: 650;
        margin: 0;
        letter-spacing: -0.01em;
      }
      .eth-sub {
        margin: 3px 0 0;
        font-size: 13px;
        color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .eth-group-title {
        font-size: 12px;
        font-weight: 650;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        margin: 0 0 8px;
      }
      .eth-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
        gap: 10px;
      }
      .eth-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border-radius: var(--dsw-radius-lg, 14px);
        border: 1.5px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.12));
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        color: inherit;
        text-align: left;
        cursor: pointer;
        transition: border-color 0.14s ease, transform 0.14s ease;
      }
      .eth-card:hover {
        border-color: var(--dsw-alias-label-secondary, #6b7280);
      }
      .eth-card-active {
        border-color: var(--dsw-alias-brand-primary, #111827);
        box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary, #111827);
      }
      .eth-preview {
        width: 100%;
        height: 68px;
        border-radius: 9px;
        overflow: hidden;
        display: flex;
        border: 1px solid rgba(128,128,128,0.18);
      }
      .eth-preview-side {
        width: 28%;
        padding: 7px 6px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .eth-preview-main {
        flex: 1;
        padding: 8px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .eth-bar {
        height: 5px;
        border-radius: 999px;
      }
      .eth-card-name {
        font-size: 13px;
        font-weight: 620;
        line-height: 1.2;
      }
      .eth-card-desc {
        font-size: 11.5px;
        color: var(--dsw-alias-label-tertiary, #6b7280);
        line-height: 1.25;
      }
      .eth-surface {
        background: var(--dsw-alias-bg-layer-1, #f9fafb);
        border: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,0.08));
        border-radius: var(--dsw-radius-xl, 14px);
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .eth-swatch-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .eth-swatch-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
      }
      .eth-swatch-btn-active {
        border-color: var(--dsw-alias-brand-primary, #111827);
        box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary, #111827);
      }
      .eth-swatch-dot {
        width: 12px;
        height: 12px;
        border-radius: 999px;
        border: 1px solid rgba(128,128,128,0.28);
        flex-shrink: 0;
      }
      .eth-btn {
        padding: 6px 12px;
        border-radius: var(--dsw-radius-md, 10px);
        border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,0.14));
        background: var(--dsw-alias-bg-base, #ffffff);
        color: var(--dsw-alias-label-primary, #111827);
        font-size: 12.5px;
        font-weight: 550;
        cursor: pointer;
        flex-shrink: 0;
      }
      .eth-btn:hover {
        background: var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,0.05));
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

    function readSaved() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (!raw) return { themeId: '', accentId: 'default' }
        const parsed = JSON.parse(raw)
        return {
          themeId: typeof parsed.themeId === 'string' ? parsed.themeId : '',
          accentId: typeof parsed.accentId === 'string' ? parsed.accentId : 'default',
        }
      } catch {
        return { themeId: '', accentId: 'default' }
      }
    }

    function writeSaved(next) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
    }

    function ThemesIcon(props) {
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
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('circle', { cx: 9, cy: 10, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 13.5, cy: 8.5, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 15.5, cy: 12.5, r: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 10.5, cy: 15, r: 1.2, fill: 'currentColor', stroke: 'none' }),
      )
    }

    function renderMiniPreview(spec) {
      return h(
        'div',
        { className: 'eth-preview' },
        h(
          'div',
          { className: 'eth-preview-side', style: { background: spec.sidebar } },
          h('div', { className: 'eth-bar', style: { background: spec.label, opacity: 0.45, width: '75%' } }),
          h('div', { className: 'eth-bar', style: { background: spec.label, opacity: 0.2, width: '90%' } }),
          h('div', { className: 'eth-bar', style: { background: spec.label, opacity: 0.2, width: '65%' } }),
        ),
        h(
          'div',
          { className: 'eth-preview-main', style: { background: spec.base } },
          h('div', { className: 'eth-bar', style: { background: spec.bubble, height: 12, width: '68%', alignSelf: 'flex-end' } }),
          h('div', { style: { display: 'flex', gap: 5, alignItems: 'center' } },
            h('div', { className: 'eth-bar', style: { background: spec.label, opacity: 0.22, flex: 1, height: 8 } }),
            h('div', { style: { width: 16, height: 8, borderRadius: 999, background: spec.accent } }),
          ),
        ),
      )
    }

    function createThemeManager(ctx) {
      let disposeAccent = null

      const applyAccent = (accentId) => {
        if (typeof disposeAccent === 'function') {
          disposeAccent()
          disposeAccent = null
        }
        const entry = ACCENTS.find((a) => a.id === accentId)
        if (entry && entry.tokens && typeof ctx.theme.overrideTokens === 'function') {
          disposeAccent = ctx.theme.overrideTokens(ACCENT_LAYER_SOURCE, entry.tokens)
        }
      }

      const selectTheme = (themeId) => {
        const saved = readSaved()
        const nextThemeId = themeId === 'system' || themeId === 'light' || themeId === 'dark' ? themeId : themeId
        ctx.theme.setTheme(nextThemeId)
        writeSaved({ themeId: nextThemeId, accentId: saved.accentId || 'default' })
      }

      const selectAccent = (accentId) => {
        const saved = readSaved()
        applyAccent(accentId)
        writeSaved({ themeId: saved.themeId || '', accentId })
      }

      const resetAll = () => {
        applyAccent('default')
        ctx.theme.setTheme('system')
        writeSaved({ themeId: '', accentId: 'default' })
      }

      return { applyAccent, selectTheme, selectAccent, resetAll, cleanup: () => { if (disposeAccent) disposeAccent() } }
    }

    function createThemesSection(ctx, manager) {
      const BUILTIN_CARDS = [
        {
          id: 'system',
          name: 'Stock System',
          description: 'Follow OS light/dark',
          preview: { base: '#ffffff', sidebar: '#f5f6f7', bubble: '#edf3fe', label: '#0f1115', accent: '#4176e6' },
        },
        {
          id: 'light',
          name: 'Stock Light',
          description: 'Official DSH light',
          preview: { base: '#ffffff', sidebar: '#f5f6f7', bubble: '#edf3fe', label: '#0f1115', accent: '#0f1115' },
        },
        {
          id: 'dark',
          name: 'Stock Dark',
          description: 'Official DSH dark',
          preview: { base: '#151517', sidebar: '#1b1b1c', bubble: '#283142', label: '#f9fafb', accent: '#f9fafb' },
        },
      ]

      return function ThemesSection() {
        const [snap, setSnap] = React.useState(() => ctx.theme.getTheme())
        const [accentId, setAccentId] = React.useState(() => readSaved().accentId || 'default')

        React.useEffect(() => {
          setSnap(ctx.theme.getTheme())
          if (typeof ctx.on === 'function') {
            return ctx.on('theme/change', (next) => setSnap(next))
          }
          return undefined
        }, [])

        const activePref = snap && snap.preference ? snap.preference : 'system'
        const lightThemes = THEMES.filter((t) => t.colorScheme === 'light')
        const darkThemes = THEMES.filter((t) => t.colorScheme === 'dark')

        const renderCustomCard = (t) => {
          const isActive = activePref === t.id
          return h(
            'button',
            {
              key: t.id,
              type: 'button',
              className: 'eth-card' + (isActive ? ' eth-card-active' : ''),
              'aria-pressed': isActive,
              onClick: () => manager.selectTheme(t.id),
            },
            renderMiniPreview({
              base: t.tokens['--dsw-alias-bg-base'],
              sidebar: t.tokens['--dsw-specific-sidebar-fill'],
              bubble: t.tokens['--dsw-specific-bubble'],
              label: t.tokens['--dsw-alias-label-primary'],
              accent: t.tokens['--dsw-alias-brand-primary'],
            }),
            h('span', { className: 'eth-card-name' }, t.name),
            h('span', { className: 'eth-card-desc' }, t.description),
          )
        }

        return h(
          'div',
          { className: 'eth-root' },
          h(
            'div',
            { className: 'eth-head' },
            h(
              'div',
              null,
              h('h2', { className: 'eth-title' }, 'Themes'),
              h(
                'p',
                { className: 'eth-sub' },
                'Native high-contrast palettes built on DSH semantic tokens. Zero CSS hacks or broken layouts.',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'eth-btn',
                onClick: () => {
                  manager.resetAll()
                  setAccentId('default')
                },
              },
              'Reset Default',
            ),
          ),
          h(
            'div',
            { className: 'eth-surface' },
            h('div', { className: 'eth-group-title', style: { marginBottom: 0 } }, 'Accent Color'),
            h(
              'div',
              { className: 'eth-swatch-row' },
              ACCENTS.map((acc) => {
                const active = accentId === acc.id
                return h(
                  'button',
                  {
                    key: acc.id,
                    type: 'button',
                    className: 'eth-swatch-btn' + (active ? ' eth-swatch-btn-active' : ''),
                    'aria-pressed': active,
                    onClick: () => {
                      setAccentId(acc.id)
                      manager.selectAccent(acc.id)
                    },
                  },
                  h('span', { className: 'eth-swatch-dot', style: { background: acc.swatch } }),
                  acc.label,
                )
              }),
            ),
          ),
          h(
            'div',
            null,
            h('h3', { className: 'eth-group-title' }, 'Built-In'),
            h(
              'div',
              { className: 'eth-grid' },
              BUILTIN_CARDS.map((b) => {
                const isActive = activePref === b.id
                return h(
                  'button',
                  {
                    key: b.id,
                    type: 'button',
                    className: 'eth-card' + (isActive ? ' eth-card-active' : ''),
                    'aria-pressed': isActive,
                    onClick: () => manager.selectTheme(b.id),
                  },
                  renderMiniPreview(b.preview),
                  h('span', { className: 'eth-card-name' }, b.name),
                  h('span', { className: 'eth-card-desc' }, b.description),
                )
              }),
            ),
          ),
          h(
            'div',
            null,
            h('h3', { className: 'eth-group-title' }, 'Light Themes'),
            h('div', { className: 'eth-grid' }, lightThemes.map(renderCustomCard)),
          ),
          h(
            'div',
            null,
            h('h3', { className: 'eth-group-title' }, 'Dark Themes'),
            h('div', { className: 'eth-grid' }, darkThemes.map(renderCustomCard)),
          ),
        )
      }
    }

    const inject = ['slots', 'theme']

    function apply(ctx) {
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => ensureStyles(), 'ecom-themes: styles')
      } else {
        ensureStyles()
      }

      const manager = createThemeManager(ctx)

      ctx.effect(() => {
        const disposers = []
        for (const t of THEMES) {
          try {
            disposers.push(ctx.theme.register(t))
          } catch {
            // already registered during HMR reload
          }
        }

        const saved = readSaved()
        if (saved.accentId && saved.accentId !== 'default') {
          manager.applyAccent(saved.accentId)
        }
        if (saved.themeId && saved.themeId.startsWith('ecom-')) {
          try {
            ctx.theme.setTheme(saved.themeId)
          } catch {
            // ignore missing theme
          }
          // Re-assert once during early boot if Host settings adopt() reverts custom theme id.
          const bootUntil = Date.now() + 2500
          let reasserted = false
          const off =
            typeof ctx.on === 'function'
              ? ctx.on('theme/change', (snap) => {
                  if (reasserted || Date.now() > bootUntil) return
                  if (snap && snap.preference !== saved.themeId && (snap.preference === 'system' || snap.preference === 'light' || snap.preference === 'dark')) {
                    reasserted = true
                    try {
                      ctx.theme.setTheme(saved.themeId)
                    } catch {
                      // ignore
                    }
                  }
                })
              : null
          if (typeof off === 'function') disposers.push(off)
        }

        return () => {
          manager.cleanup()
          for (const d of disposers) {
            if (typeof d === 'function') d()
          }
        }
      }, 'ecom-themes: register palettes')

      const ThemesSection = createThemesSection(ctx, manager)

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section', () =>
            ctx.slots.register(
              {
                name: 'settings.section',
                id: SECTION_ID,
                order: 68,
                label: () => 'Themes',
              },
              ThemesSection,
            ),
          ),
        'ecom-themes: settings section',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('settings.section.icon', () =>
            ctx.slots.register(
              {
                name: 'settings.section.icon',
                id: SECTION_ID,
              },
              ThemesIcon,
            ),
          ),
        'ecom-themes: settings icon',
      )
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
