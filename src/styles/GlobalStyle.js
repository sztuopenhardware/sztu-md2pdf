import { createGlobalStyle } from "styled-components";

const GlobalStyle = createGlobalStyle`
  * {
    box-sizing: border-box;
  }

  [hidden] {
    display: none !important;
  }

  :root {
    color-scheme: light dark;
    --bg: #FAFAFC;
    --surface: #FFFFFF;
    --surface-soft: #F5F6FA;
    --surface-bar: #FAFBFD;
    --header-bg: rgba(255, 255, 255, 0.86);
    --header-border: #EBECF0;
    --primary: #4A74FB;
    --primary-hover: #3660EA;
    --primary-soft: #EEF2FF;
    --primary-soft-border: #D7E2FF;
    --ink: #131523;
    --ink-navy: #00054B;
    --ink-body: #333752;
    --muted: #72759C;
    --line: #E6E9F4;
    --line-strong: #D7DBEC;
    --hover-border: #BFC7E3;
    --select-border: #DCE2F7;
    --shadow-soft: 0 2px 10px rgba(0, 5, 75, 0.04);
    --radio-track-bg: #EEF2FF;
    --radio-track-border: #DCE5FE;
    --radio-checked-bg: #FFFFFF;
    --radio-checked-border: #C8D7FE;
    --radio-checked-shadow: 0 2px 10px rgba(0, 5, 75, 0.1);
    --pill-bg: #F1F4FD;
    --pill-border: #DCE5FE;
    --pill-shadow: inset 0 1px 4px rgba(0, 5, 75, 0.08);
    --pill-text: #5A6082;
    --pill-text-active: #00054B;
    --pill-text-hover: #2563EB;
    --pill-ind-start: #7DD3FC;
    --pill-ind-mid: #38BDF8;
    --pill-ind-end: #5AA9FF;
    --pill-ind-glow: 0 1px 8px rgba(56, 189, 248, 0.45);
    --pill-btn-bg: #FFFFFF;
    --pill-btn-fg: #0F172A;
    --pill-btn-border: #D9E1F5;
    --pill-btn-shadow: 0 2px 8px rgba(0, 5, 75, 0.07);
    --pill-btn-hover-bg: #FFFFFF;
    --pill-btn-hover-border: #B8C9FB;
    --pill-btn-hover-shadow: 0 10px 20px rgba(74, 116, 251, 0.18);
    --pill-btn-active-shadow: 0 5px 10px rgba(74, 116, 251, 0.16);
    --pill-btn-halo: rgba(74, 116, 251, 0.26);
    --tag-soon-bg: #FFF5EB;
    --tag-soon-fg: #C45A1A;
    --tag-soon-border: #FAD7B8;
    --glass-bg: rgba(255, 255, 255, 0.84);
    --glass-border: rgba(255, 255, 255, 0.72);
    --danger: #E0473C;
    font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
    color: var(--ink);
    background: var(--bg);
    font-size: 16px;
  }

  :root:has(> head > meta[name="color-scheme"][content="dark"]) {
    color-scheme: dark;
  }

  :root:has(> head > meta[name="color-scheme"][content="light"]) {
    color-scheme: light;
  }

  html[data-theme="light"] {
    color-scheme: light;
  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #121212;
      --surface: rgba(20, 21, 24, 0.96);
      --surface-soft: #1f2127;
      --surface-bar: #18191d;
      --header-bg: rgba(18, 20, 28, 0.84);
      --header-border: rgba(255, 255, 255, 0.1);
      --primary: #6E8FFB;
      --primary-hover: #8AA4FC;
      --primary-soft: rgba(74, 116, 251, 0.16);
      --primary-soft-border: rgba(110, 143, 251, 0.35);
      --ink: #ECEEF8;
      --ink-navy: #F3F5FF;
      --ink-body: #CBD0E6;
      --muted: #9AA0C2;
      --line: rgba(255, 255, 255, 0.1);
      --line-strong: rgba(255, 255, 255, 0.18);
      --hover-border: rgba(110, 143, 251, 0.5);
      --select-border: rgba(110, 143, 251, 0.35);
      --shadow-soft: 0 8px 28px rgba(0, 0, 0, 0.35);
      --radio-track-bg: rgba(255, 255, 255, 0.08);
      --radio-track-border: rgba(255, 255, 255, 0.14);
      --radio-checked-bg: #2A314A;
      --radio-checked-border: rgba(110, 143, 251, 0.5);
      --radio-checked-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
      --pill-bg: #1A1A1A;
      --pill-border: rgba(255, 255, 255, 0.12);
      --pill-shadow: inset 0 0 16px rgba(0, 0, 0, 0.72);
      --pill-text: #B8BDD8;
      --pill-text-active: #FFFFFF;
      --pill-text-hover: #C084FC;
      --pill-ind-start: #E879F9;
      --pill-ind-mid: #A855F7;
      --pill-ind-end: #7C3AED;
      --pill-ind-glow: 0 0 12px rgba(168, 85, 247, 0.6);
      --pill-btn-bg: #242731;
      --pill-btn-fg: #F3F5FF;
      --pill-btn-border: rgba(255, 255, 255, 0.16);
      --pill-btn-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
      --pill-btn-hover-bg: #2E3240;
      --pill-btn-hover-border: rgba(168, 85, 247, 0.55);
      --pill-btn-hover-shadow: 0 10px 22px rgba(0, 0, 0, 0.55), 0 0 12px rgba(168, 85, 247, 0.22);
      --pill-btn-active-shadow: 0 5px 10px rgba(0, 0, 0, 0.45);
      --pill-btn-halo: rgba(168, 85, 247, 0.35);
      --tag-soon-bg: rgba(255, 165, 92, 0.15);
      --tag-soon-fg: #FFB273;
      --tag-soon-border: rgba(255, 165, 92, 0.35);
      --glass-bg: rgba(26, 29, 41, 0.86);
      --glass-border: rgba(255, 255, 255, 0.1);
      --danger: #F06A60;
    }
  }

  html[data-theme="dark"] {
    color-scheme: dark;
    --bg: #121212;
    --surface: rgba(20, 21, 24, 0.96);
    --surface-soft: #1f2127;
    --surface-bar: #18191d;
    --header-bg: rgba(18, 20, 28, 0.84);
    --header-border: rgba(255, 255, 255, 0.1);
    --primary: #6E8FFB;
    --primary-hover: #8AA4FC;
    --primary-soft: rgba(74, 116, 251, 0.16);
    --primary-soft-border: rgba(110, 143, 251, 0.35);
    --ink: #ECEEF8;
    --ink-navy: #F3F5FF;
    --ink-body: #CBD0E6;
    --muted: #9AA0C2;
    --line: rgba(255, 255, 255, 0.1);
    --line-strong: rgba(255, 255, 255, 0.18);
    --hover-border: rgba(110, 143, 251, 0.5);
    --select-border: rgba(110, 143, 251, 0.35);
    --shadow-soft: 0 8px 28px rgba(0, 0, 0, 0.35);
    --radio-track-bg: rgba(255, 255, 255, 0.08);
    --radio-track-border: rgba(255, 255, 255, 0.14);
    --radio-checked-bg: #2A314A;
    --radio-checked-border: rgba(110, 143, 251, 0.5);
    --radio-checked-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    --pill-bg: #1A1A1A;
    --pill-border: rgba(255, 255, 255, 0.12);
    --pill-shadow: inset 0 0 16px rgba(0, 0, 0, 0.72);
    --pill-text: #B8BDD8;
    --pill-text-active: #FFFFFF;
    --pill-text-hover: #C084FC;
    --pill-ind-start: #E879F9;
    --pill-ind-mid: #A855F7;
    --pill-ind-end: #7C3AED;
    --pill-ind-glow: 0 0 12px rgba(168, 85, 247, 0.6);
    --pill-btn-bg: #242731;
    --pill-btn-fg: #F3F5FF;
    --pill-btn-border: rgba(255, 255, 255, 0.16);
    --pill-btn-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
    --pill-btn-hover-bg: #2E3240;
    --pill-btn-hover-border: rgba(168, 85, 247, 0.55);
    --pill-btn-hover-shadow: 0 10px 22px rgba(0, 0, 0, 0.55), 0 0 12px rgba(168, 85, 247, 0.22);
    --pill-btn-active-shadow: 0 5px 10px rgba(0, 0, 0, 0.45);
    --pill-btn-halo: rgba(168, 85, 247, 0.35);
    --tag-soon-bg: rgba(255, 165, 92, 0.15);
    --tag-soon-fg: #FFB273;
    --tag-soon-border: rgba(255, 165, 92, 0.35);
    --glass-bg: rgba(26, 29, 41, 0.86);
    --glass-border: rgba(255, 255, 255, 0.1);
    --danger: #F06A60;
  }

  body {
    margin: 0;
    background: transparent;
    color: var(--ink);
    -webkit-font-smoothing: antialiased;
  }

  .visually-hidden:where(:not(:focus-within, :active)) {
    position: absolute !important;
    clip-path: inset(50%) !important;
    overflow: hidden !important;
    width: 1px !important;
    height: 1px !important;
    margin: -1px !important;
    padding: 0 !important;
    border: 0 !important;
    white-space: nowrap !important;
  }

  .skip-link:focus-visible {
    position: fixed;
    top: 10px;
    left: 10px;
    z-index: 100;
    padding: 8px 14px;
    border-radius: 8px;
    background: var(--primary);
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    box-shadow: 0 6px 18px rgba(0, 5, 75, 0.24);
  }

  dialog[data-mwg-dialog]:modal {
    overscroll-behavior: contain;
  }

  dialog[data-mwg-dialog]::backdrop {
    overflow: hidden;
    overscroll-behavior: contain;
    opacity: 0;
    transition-property: opacity, display, overlay;
    transition-duration: 0.22s;
    transition-timing-function: ease-out;
    transition-behavior: allow-discrete;
  }

  dialog[data-mwg-dialog][open]::backdrop {
    opacity: 1;
  }

  @starting-style {
    dialog[data-mwg-dialog][open]::backdrop {
      opacity: 0;
    }
  }

  dialog[data-mwg-dialog] {
    opacity: 0;
    transition-property: opacity, transform, display, overlay;
    transition-duration: 0.22s;
    transition-timing-function: ease-out;
    transition-behavior: allow-discrete;
  }

  dialog[data-mwg-dialog][open] {
    opacity: 1;
  }

  @starting-style {
    dialog[data-mwg-dialog][open] {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    dialog[data-mwg-dialog] {
      transform: scale(0.96);
    }

    dialog[data-mwg-dialog][open] {
      transform: scale(1);
    }

    @starting-style {
      dialog[data-mwg-dialog][open] {
        transform: scale(0.96);
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    dialog[data-mwg-dialog],
    dialog[data-mwg-dialog]::backdrop {
      transition-duration: 0.08s;
    }
  }

  button,
  .button,
  select {
    font: inherit;
    font-size: 14px;
    cursor: pointer;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    border-radius: 10px;
    padding: 7px 13px;
    text-decoration: none;
    transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  }

  button:hover:not(:disabled),
  .button:hover:not(:disabled) {
    background: var(--surface-soft);
    border-color: var(--hover-border);
  }

  html[data-theme="dark"] select option {
    background: #1b1e2b;
    color: #eceef8;
  }

  button:disabled,
  select:disabled {
    opacity: 0.56;
    cursor: not-allowed;
  }

  button:focus-visible,
  .button:focus-visible,
  select:focus-visible,
  textarea:focus-visible,
  a:focus-visible {
    outline: 3px solid rgba(74, 116, 251, 0.32);
    outline-offset: 2px;
  }
`;

export default GlobalStyle;
