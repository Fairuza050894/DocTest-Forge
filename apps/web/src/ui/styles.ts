/**
 * Sovereign Daylight (default light) & Executive Midnight ([data-theme="dark"]).
 * Precision enterprise boardroom design system — zero gradients, zero neon,
 * strict hairline borders, symmetric equal-height grids, WCAG 2.2 AA contrast.
 */
export function renderStylesheet(): string {
  return `/* DocTest Forge — Design System Tokens */
:root,
[data-theme="light"] {
  --bg-canvas: #F6F7F9;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F0F2F5;
  --bg-hover: #F5F7FA;
  --bg-selected: #EEF4FF;
  --bg-code: #F8FAFC;
  --bg-sidebar: #FFFFFF;
  --bg-topbar: #FFFFFF;
  --bg-backdrop: rgba(11, 18, 32, 0.36);

  --border: #E2E6ED;
  --border-strong: #CBD2DC;
  --border-focus: #175CD3;

  --text-primary: #0B1220;
  --text-secondary: #475467;
  --text-muted: #667085;
  --text-inverse: #FFFFFF;

  --accent: #0F3D7A;
  --accent-bright: #175CD3;
  --accent-hover: #0B2E5E;
  --accent-soft: #EFF4FF;
  --accent-border: #B2CCFF;

  --gold: #8A6116;
  --gold-soft: #FDF8EC;
  --gold-border: #E8D2A2;

  --ok-text: #067647;
  --ok-bar: #12B76A;
  --ok-bg: #ECFDF3;
  --ok-border: #ABEFC6;

  --warn-text: #B54708;
  --warn-bar: #D97706;
  --warn-bg: #FFFAEB;
  --warn-border: #FEDF89;

  --err-text: #B42318;
  --err-bar: #D92D20;
  --err-bg: #FEF3F2;
  --err-border: #FECDCA;

  --slate-text: #344054;
  --slate-bg: #F2F4F7;
  --slate-border: #D0D5DD;

  --info-text: #175CD3;
  --info-bg: #EFF8FF;
  --info-border: #B2DDFF;

  --term-bg: #0F172A;
  --term-border: #1E293B;
  --term-header: #111B2E;
  --term-text: #E2E8F0;
  --term-muted: #94A3B8;
  --term-ok: #34D399;
  --term-warn: #FBBF24;
  --term-err: #F87171;
  --term-accent: #60A5FA;

  --select-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23475467' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");

  --shadow-sm: 0 1px 2px rgba(16, 24, 40, 0.05);
  --shadow-md: 0 6px 16px rgba(16, 24, 40, 0.08), 0 1px 2px rgba(16, 24, 40, 0.04);
  --shadow-drawer: -8px 0 28px rgba(11, 18, 32, 0.12);
}

[data-theme="dark"] {
  --bg-canvas: #0B0F17;
  --bg-surface: #111827;
  --bg-subtle: #182233;
  --bg-hover: #1A2436;
  --bg-selected: #17253D;
  --bg-code: #0D131F;
  --bg-sidebar: #0E1420;
  --bg-topbar: #0E1420;
  --bg-backdrop: rgba(0, 0, 0, 0.64);

  --border: #1F2937;
  --border-strong: #334155;
  --border-focus: #3B82F6;

  --text-primary: #F3F4F6;
  --text-secondary: #9CA3AF;
  --text-muted: #6B7280;
  --text-inverse: #0B0F17;

  --accent: #3B82F6;
  --accent-bright: #60A5FA;
  --accent-hover: #2563EB;
  --accent-soft: #132138;
  --accent-border: #1E3A5F;

  --gold: #D4A84F;
  --gold-soft: #261E0F;
  --gold-border: #5C461B;

  --ok-text: #6CE9A6;
  --ok-bar: #32D583;
  --ok-bg: #052E1C;
  --ok-border: #0F5132;

  --warn-text: #FEC84B;
  --warn-bar: #FDB022;
  --warn-bg: #332004;
  --warn-border: #5C3A06;

  --err-text: #FDA29B;
  --err-bar: #F97066;
  --err-bg: #36100E;
  --err-border: #631F1B;

  --slate-text: #D1D5DB;
  --slate-bg: #1F2937;
  --slate-border: #374151;

  --info-text: #84CAFF;
  --info-bg: #10243C;
  --info-border: #1D4068;

  --term-bg: #060A12;
  --term-border: #1E293B;
  --term-header: #0B1220;
  --term-text: #E2E8F0;
  --term-muted: #94A3B8;
  --term-ok: #34D399;
  --term-warn: #FBBF24;
  --term-err: #F87171;
  --term-accent: #60A5FA;

  --select-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%239CA3AF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");

  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.35);
  --shadow-md: 0 8px 22px rgba(0, 0, 0, 0.48);
  --shadow-drawer: -8px 0 32px rgba(0, 0, 0, 0.6);
}

:root {
  --font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --radius-sm: 4px;
  --radius-md: 6px;
  --control-h: 34px;
  --topbar-h: 58px;
  --sidebar-w: 278px;
}

@keyframes dtf-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.42; }
}
@keyframes dtf-spin {
  to { transform: rotate(360deg); }
}

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 13.5px;
  line-height: 1.48;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

a { color: var(--accent-bright); text-decoration: none; }
a:hover { text-decoration: underline; }

button, input, select, textarea {
  font-family: inherit;
  font-size: 13px;
  color: var(--text-primary);
}

:focus-visible {
  outline: 2px solid var(--border-focus);
  outline-offset: 2px;
}

.skip-link {
  position: fixed;
  top: -100px;
  left: 12px;
  z-index: 9999;
  background: var(--accent);
  color: #FFFFFF;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  font-weight: 600;
  font-size: 13px;
}
.skip-link:focus { top: 10px; }

.mono { font-family: var(--font-mono); font-size: 12px; }
.tnum { font-variant-numeric: tabular-nums; }
.muted { color: var(--text-secondary); }
.faint { color: var(--text-muted); }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.icon { display: inline-block; flex-shrink: 0; vertical-align: middle; }
.spin { animation: dtf-spin 0.9s linear infinite; }

/* App Shell */
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--topbar-h);
  background: var(--bg-topbar);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 18px;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-shrink: 0;
}

/* Higher specificity than .btn so desktop hides hamburger strictly */
.btn.mobile-menu-btn { display: none; }

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  font-weight: 650;
  font-size: 14px;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  white-space: nowrap;
  padding-right: 6px;
}
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: #FFFFFF;
}
.posture-chip {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
  padding: 3px 7px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent);
  border: 1px solid var(--accent-border);
  white-space: nowrap;
}

.topbar-selectors {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
  justify-content: center;
}

.selector-group {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.selector-label {
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  white-space: nowrap;
}

.selector-select,
.form-select {
  appearance: none;
  -webkit-appearance: none;
  height: var(--control-h);
  padding: 0 30px 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background-color: var(--bg-surface);
  background-image: var(--select-chevron);
  background-repeat: no-repeat;
  background-position: right 9px center;
  background-size: 14px 14px;
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.2;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition: border-color 0.12s, background-color 0.12s;
}
.selector-select {
  max-width: 210px;
  min-width: 126px;
  text-overflow: ellipsis;
}
.selector-select:hover,
.form-select:hover:not(:disabled) { border-color: var(--border-strong); }
.selector-select:focus,
.form-select:focus { border-color: var(--border-focus); outline: none; }
.selector-select.persona-select { max-width: 256px; min-width: 170px; }
.selector-select.compact-select { height: 30px; min-width: 122px; font-size: 12px; }
.form-select { width: 100%; }
.form-select:disabled { opacity: 0.56; cursor: not-allowed; background-color: var(--bg-subtle); }

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.seg-toggle {
  display: inline-flex;
  align-items: center;
  height: var(--control-h);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-subtle);
  padding: 2px;
  gap: 2px;
}
.seg-toggle button {
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s;
}
.seg-toggle button:hover { color: var(--text-primary); }
.seg-toggle button.active {
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-sm);
}

/* Case Study Ribbon (Collapsed default) & 9-Stage A–I Stepper (Expanded) */
.case-ribbon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 36px;
  padding: 0 18px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  font-size: 12px;
}
.case-ribbon-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--text-secondary);
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ok-bar);
  flex-shrink: 0;
}
.status-dot.warn { background: var(--warn-bar); }
.status-dot.err { background: var(--err-bar); }
.status-dot.accent { background: var(--accent-bright); }
.status-dot.pulse { animation: dtf-pulse 1.1s ease-in-out infinite; }
.case-ribbon-title {
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.case-ribbon-stage {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  white-space: nowrap;
}

.tour-bar {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  padding: 10px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tour-steps {
  display: grid;
  grid-template-columns: repeat(9, minmax(100px, 1fr));
  gap: 6px;
  overflow-x: auto;
}
.tour-step {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
  min-width: 0;
}
.tour-step:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.tour-step.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--text-primary);
}
.tour-step.done { border-color: var(--ok-border); }
.tour-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-primary);
  flex-shrink: 0;
}
.tour-step.active .tour-badge {
  background: var(--accent);
  border-color: var(--accent);
  color: #FFFFFF;
}
.tour-step.done .tour-badge {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok-text);
}
.tour-step-title {
  font-size: 11.25px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tour-detail {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 11px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  font-size: 12.25px;
  flex-wrap: wrap;
}
.tour-detail-text { color: var(--text-secondary); flex: 1; min-width: 220px; }
.tour-detail-text strong { color: var(--text-primary); }
.tour-detail-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

/* Body Split */
.workspace-body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.sidebar {
  width: var(--sidebar-w);
  flex-shrink: 0;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.nav-section-label {
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  padding: 6px 10px 5px;
}
.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 0.1s, color 0.1s, border-color 0.1s;
}
.nav-item:hover { background: var(--bg-hover); color: var(--text-primary); }
.nav-item.active {
  background: var(--accent-soft);
  color: var(--accent);
  border-color: var(--accent-border);
  font-weight: 600;
}
.nav-num {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  width: 19px;
  flex-shrink: 0;
}
.nav-item.active .nav-num { color: var(--accent); }
.nav-label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nav-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}
.nav-count.warn {
  background: var(--warn-bg);
  color: var(--warn-text);
  border: 1px solid var(--warn-border);
}
.nav-count.err {
  background: var(--err-bg);
  color: var(--err-text);
  border: 1px solid var(--err-border);
}
.nav-item.active .nav-count {
  background: var(--bg-surface);
  color: var(--accent);
}

.sidebar-footer {
  margin-top: auto;
  padding: 12px 10px 4px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--text-muted);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.main-content {
  flex: 1;
  min-width: 0;
  padding: 22px 26px 40px;
  max-width: 1520px;
}

/* Page Header */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.page-title-row { display: flex; align-items: center; gap: 10px; }
.page-code {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  padding: 2px 7px;
  border-radius: var(--radius-sm);
}
.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}
.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
}
.page-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--control-h);
  padding: 0 13px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 12.5px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: var(--shadow-sm);
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}
.btn:hover:not(:disabled) { background: var(--bg-hover); border-color: var(--border-strong); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #FFFFFF;
}
.btn-primary:hover:not(:disabled) { background: var(--accent-hover); border-color: var(--accent-hover); }
.btn-ok {
  background: var(--ok-bg);
  border-color: var(--ok-border);
  color: var(--ok-text);
}
.btn-ok:hover:not(:disabled) { background: var(--ok-border); }
.btn-danger {
  background: var(--err-bg);
  border-color: var(--err-border);
  color: var(--err-text);
}
.btn-danger:hover:not(:disabled) { background: var(--err-border); }
.btn-ghost {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
  color: var(--text-secondary);
}
.btn-ghost:hover:not(:disabled) { background: var(--bg-hover); color: var(--text-primary); }
.btn-sm { height: 28px; padding: 0 10px; font-size: 12px; }
.btn-icon { width: var(--control-h); padding: 0; }
.btn-icon.btn-sm { width: 28px; }

/* Panels & Cards */
.panel {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  min-width: 0;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}
.panel-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}
.panel-body { padding: 16px; }
.panel + .panel { margin-top: 16px; }
.panel + .grid-2,
.grid-2 + .panel,
.grid-2 + .grid-2 { margin-top: 16px; }

/* Executive Session Strip */
.exec-session-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-sm);
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.exec-session-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 240px;
}
.exec-session-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.exec-session-meta {
  font-size: 12px;
  color: var(--text-secondary);
}
.quick-roles {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.quick-roles-label {
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-right: 2px;
}

/* Role Banner (RBAC Matrix tab) */
.role-banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 13px 16px;
  border: 1px solid var(--accent-border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.role-banner-main { display: flex; flex-direction: column; gap: 4px; min-width: 240px; flex: 1; }
.role-banner-title { font-size: 13.5px; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.role-banner-meta { font-size: 12.25px; color: var(--text-secondary); }
.role-caps { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }

/* Alert Banner */
.callout {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  font-size: 12.75px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.callout-ok { background: var(--ok-bg); border-color: var(--ok-border); color: var(--ok-text); }
.callout-warn { background: var(--warn-bg); border-color: var(--warn-border); color: var(--warn-text); }
.callout-err { background: var(--err-bg); border-color: var(--err-border); color: var(--err-text); }
.callout-info { background: var(--info-bg); border-color: var(--info-border); color: var(--info-text); }
.callout-body { flex: 1; min-width: 200px; }
.callout-title { font-weight: 600; margin-bottom: 2px; }

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.badge-ok { background: var(--ok-bg); color: var(--ok-text); border-color: var(--ok-border); }
.badge-warn { background: var(--warn-bg); color: var(--warn-text); border-color: var(--warn-border); }
.badge-err { background: var(--err-bg); color: var(--err-text); border-color: var(--err-border); }
.badge-slate { background: var(--slate-bg); color: var(--slate-text); border-color: var(--slate-border); }
.badge-info { background: var(--info-bg); color: var(--info-text); border-color: var(--info-border); }
.badge-accent { background: var(--accent-soft); color: var(--accent); border-color: var(--accent-border); }
.badge-gold { background: var(--gold-soft); color: var(--gold); border-color: var(--gold-border); }
.badge-mono { font-family: var(--font-mono); font-size: 10.5px; font-weight: 500; }

/* Symmetric KPI Grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.kpi-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.kpi-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.kpi-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-top: 2px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 13px 14px;
  min-height: 118px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}
.kpi-card.kpi-compact { min-height: 92px; }
.kpi-card.kpi-ok { border-top-color: var(--ok-bar); }
.kpi-card.kpi-warn { border-top-color: var(--warn-bar); }
.kpi-card.kpi-err { border-top-color: var(--err-bar); }
.kpi-card.kpi-accent { border-top-color: var(--accent); }
.kpi-label {
  font-size: 10.75px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.045em;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kpi-value {
  font-size: 21px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kpi-value.kpi-ok-text { color: var(--ok-text); }
.kpi-value.kpi-warn-text { color: var(--warn-text); }
.kpi-value.kpi-err-text { color: var(--err-text); }
.kpi-value.kpi-accent-text { color: var(--accent); }
.kpi-sub {
  font-size: 11.75px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Symmetric 2x5 10-Stage Orchestration Pipeline */
.pipeline {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}
.pipe-node {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  min-height: 86px;
  padding: 10px 10px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s;
  min-width: 0;
}
.pipe-node:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.pipe-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.pipe-step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  color: var(--accent);
  white-space: nowrap;
}
.pipe-title {
  font-size: 12px;
  font-weight: 650;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pipe-metric {
  font-size: 10.75px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pipe-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 10.5px;
  color: var(--text-muted);
  border-top: 1px solid var(--border);
  padding-top: 6px;
}
.pipe-foot span {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ROI Efficiency Bars */
.roi-bar-cell { min-width: 150px; }
.roi-bar-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}
.roi-bar-track {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: var(--bg-subtle);
  overflow: hidden;
  min-width: 72px;
}
.roi-bar-fill {
  height: 100%;
  border-radius: 3px;
  background: var(--accent);
}
.roi-bar-fill.high { background: var(--ok-bar); }

/* Progress Bar (Security / Sync) */
.meter-track {
  width: 100%;
  height: 7px;
  border-radius: 3px;
  background: var(--bg-subtle);
  overflow: hidden;
  margin-top: 6px;
}
.meter-fill {
  height: 100%;
  border-radius: 3px;
  background: var(--ok-bar);
  transition: width 0.25s ease;
}
.meter-fill.warn { background: var(--warn-bar); }
.meter-fill.err { background: var(--err-bar); }
.meter-fill.accent { background: var(--accent); }

/* Pre-Flight 5-Point Bar */
.preflight-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}
.preflight-pill {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
  min-width: 0;
}
.preflight-pill:hover { border-color: var(--accent); background: var(--bg-hover); }
.preflight-pill.ok { border-left: 3px solid var(--ok-bar); }
.preflight-pill.warn { border-left: 3px solid var(--warn-bar); }
.preflight-pill.err { border-left: 3px solid var(--err-bar); }
.preflight-meta { min-width: 0; }
.preflight-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.preflight-sub {
  font-size: 11px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Selectable Test Case Scope Chips */
.case-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 6px;
}
.case-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
}
.case-chip:hover { border-color: var(--border-strong); color: var(--text-primary); }
.case-chip.selected {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--text-primary);
}
.case-chip input[type="checkbox"] {
  accent-color: var(--accent);
  width: 14px;
  height: 14px;
  margin: 0;
  cursor: pointer;
}

/* Orchestration 6-Stage Autopilot & Red Team 6-Vector Steppers */
.orch-stepper {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  margin: 14px 0 12px;
}
.probe-stepper {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  margin: 12px 0 10px;
}
.orch-step {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  font-size: 11.75px;
  color: var(--text-muted);
  min-width: 0;
  transition: border-color 0.18s, background 0.18s, color 0.18s;
}
.orch-step.running {
  border-color: var(--accent-bright);
  background: var(--accent-soft);
  color: var(--text-primary);
}
.orch-step.done {
  border-color: var(--ok-border);
  background: var(--ok-bg);
  color: var(--ok-text);
}
.orch-step.warn {
  border-color: var(--warn-border);
  background: var(--warn-bg);
  color: var(--warn-text);
}
.orch-step-num {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  flex-shrink: 0;
}
.orch-step.running .orch-step-num {
  border-color: var(--accent-bright);
  color: var(--accent-bright);
}
.orch-step.done .orch-step-num {
  border-color: var(--ok-border);
  background: var(--ok-bar);
  color: #FFFFFF;
}
.orch-step-label {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Telemetry Terminal */
.telemetry-console {
  border: 1px solid var(--term-border);
  border-radius: var(--radius-md);
  background: var(--term-bg);
  overflow: hidden;
  font-family: var(--font-mono);
}
.telemetry-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 12px;
  background: var(--term-header);
  border-bottom: 1px solid var(--term-border);
  color: var(--term-muted);
  font-size: 11px;
  font-weight: 600;
}
.telemetry-body {
  padding: 10px 12px;
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.75px;
  line-height: 1.48;
  color: var(--term-text);
}
.log-line { display: flex; gap: 10px; word-break: break-word; }
.log-ts { color: var(--term-muted); flex-shrink: 0; }
.log-tag { font-weight: 700; flex-shrink: 0; min-width: 58px; }
.log-tag.ok { color: var(--term-ok); }
.log-tag.info { color: var(--term-accent); }
.log-tag.warn { color: var(--term-warn); }
.log-tag.err { color: var(--term-err); }

/* Filter Bar */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
  flex-wrap: wrap;
}
.pill-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pill {
  height: 29px;
  padding: 0 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.1s, background 0.1s, color 0.1s;
}
.pill:hover { border-color: var(--border-strong); color: var(--text-primary); }
.pill.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #FFFFFF;
}
.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.search-wrap .icon {
  position: absolute;
  left: 9px;
  color: var(--text-muted);
  pointer-events: none;
}
.search-input {
  height: 30px;
  padding: 0 10px 0 30px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  min-width: 220px;
}
.search-input:focus { background: var(--bg-surface); border-color: var(--border-focus); outline: none; }

/* Tables */
.table-wrap { width: 100%; overflow-x: auto; }
table.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.75px;
}
table.data-table th {
  position: sticky;
  top: 0;
  text-align: left;
  padding: 9px 12px;
  font-size: 10.75px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.045em;
  color: var(--text-muted);
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}
table.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
  color: var(--text-primary);
}
table.data-table tbody tr:last-child td { border-bottom: 0; }
table.data-table tbody tr:hover { background: var(--bg-hover); }
table.data-table tbody tr.clickable { cursor: pointer; }
table.data-table tbody tr.row-active { background: var(--bg-selected); }
.cell-title { font-weight: 600; color: var(--text-primary); }
.cell-sub { font-size: 11.75px; color: var(--text-secondary); margin-top: 2px; }
.cell-actions { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; white-space: nowrap; }

/* RBAC Permission Matrix */
.matrix-table { border-collapse: collapse; width: 100%; font-size: 11.5px; }
.matrix-table th, .matrix-table td {
  border: 1px solid var(--border);
  padding: 5px 5px;
  text-align: center;
}
.matrix-table thead th {
  background: var(--bg-subtle);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 9.75px;
  font-weight: 600;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  height: 116px;
  vertical-align: middle;
  padding: 6px 3px;
}
.matrix-table thead th.role-col {
  writing-mode: horizontal-tb;
  transform: none;
  text-align: left;
  padding: 8px 12px;
  font-family: var(--font-sans);
  font-size: 11px;
  text-transform: uppercase;
  min-width: 196px;
}
.matrix-table td.role-cell {
  text-align: left;
  padding: 7px 12px;
  font-weight: 600;
  white-space: nowrap;
}
.matrix-table tr.matrix-row { cursor: pointer; }
.matrix-table tr.matrix-row:hover td { background: var(--bg-hover); }
.matrix-table tr.matrix-row.active td { background: var(--bg-selected); }
.matrix-table tr.matrix-row.active td.role-cell { color: var(--accent); }
.tick-on { color: var(--ok-text); font-weight: 700; }
.tick-off { color: var(--border-strong); }

/* Hash Chain Visualization */
.hash-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-code);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 3px 7px;
  white-space: nowrap;
  cursor: pointer;
}
.hash-link:hover { border-color: var(--border-strong); color: var(--text-primary); }
.hash-link .hash-hi { color: var(--text-primary); font-weight: 600; }

/* Code / Spec Block */
.code-block {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.5;
  background: var(--bg-code);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 12px;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
  color: var(--text-primary);
}

/* Equal-Height Split Grids */
.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
  margin-bottom: 16px;
}
.grid-2 > .panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  margin-top: 0;
}
.grid-2 > .panel > .panel-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.grid-2 > .panel > .table-wrap {
  flex: 1;
}

/* Forms */
.form-group { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
.form-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.form-row-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.form-label { font-size: 12px; font-weight: 600; color: var(--text-primary); }
.form-hint { font-size: 11.5px; color: var(--text-muted); }
.form-input, .form-textarea {
  width: 100%;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-primary);
}
.form-input { height: var(--control-h); }
.form-input:disabled, .form-textarea:disabled { opacity: 0.56; cursor: not-allowed; background: var(--bg-subtle); }
.form-input:focus, .form-textarea:focus {
  border-color: var(--border-focus);
  outline: none;
}
.form-textarea { padding: 8px 10px; min-height: 92px; resize: vertical; line-height: 1.45; }
.form-textarea.code-input { font-family: var(--font-mono); font-size: 12px; min-height: 165px; }

/* Drawers & Modals */
.overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: var(--bg-backdrop);
  display: flex;
  justify-content: flex-end;
}
.overlay.modal-overlay {
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.drawer {
  width: min(720px, 100vw);
  height: 100vh;
  background: var(--bg-surface);
  border-left: 1px solid var(--border);
  box-shadow: var(--shadow-drawer);
  display: flex;
  flex-direction: column;
}
.modal {
  width: min(600px, 100%);
  max-height: calc(100vh - 40px);
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
}
.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
}
.dialog-title { margin: 0; font-size: 15px; font-weight: 650; color: var(--text-primary); }
.dialog-body { padding: 16px 18px; overflow-y: auto; flex: 1; }
.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  background: var(--bg-subtle);
  flex-wrap: wrap;
}

/* Safe Markdown Reader */
.md-reader {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  padding: 18px 20px;
  font-size: 13px;
  line-height: 1.62;
  color: var(--text-primary);
}
.md-reader h1 { font-size: 18px; font-weight: 650; margin: 0 0 10px; padding-bottom: 8px; border-bottom: 1px solid var(--border); letter-spacing: -0.02em; }
.md-reader h2 { font-size: 15px; font-weight: 650; margin: 18px 0 8px; color: var(--accent); }
.md-reader h3 { font-size: 13.5px; font-weight: 600; margin: 14px 0 6px; color: var(--text-primary); }
.md-reader p { margin: 0 0 10px; color: var(--text-secondary); }
.md-reader ul, .md-reader ol { margin: 6px 0 12px; padding-left: 20px; color: var(--text-secondary); }
.md-reader li { margin-bottom: 4px; }
.md-reader blockquote {
  margin: 10px 0;
  padding: 8px 12px;
  border-left: 3px solid var(--accent);
  background: var(--bg-surface);
  color: var(--text-secondary);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}
.md-reader hr { border: 0; border-top: 1px solid var(--border); margin: 14px 0; }
.md-reader code {
  font-family: var(--font-mono);
  font-size: 11.75px;
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--bg-subtle);
  color: var(--text-primary);
}
.md-reader pre.code-block { margin: 10px 0; background: var(--bg-surface); }
.md-reader pre.code-block code { padding: 0; background: transparent; }
.md-table-wrap {
  margin: 10px 0 14px;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
}
.md-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.md-table th {
  text-align: left;
  padding: 7px 10px;
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--border);
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
}
.md-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--text-primary);
  vertical-align: top;
}
.md-table tbody tr:last-child td { border-bottom: 0; }

/* Chunk & Link Items inside Drawer */
.item-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  background: var(--bg-canvas);
  margin-bottom: 8px;
}
.item-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}
.item-card-text {
  font-size: 12.25px;
  color: var(--text-primary);
  white-space: pre-wrap;
  word-break: break-word;
}

/* Artifact chips in RTM */
.rtm-links { display: flex; flex-direction: column; gap: 5px; }
.rtm-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  font-size: 12px;
  flex-wrap: wrap;
}
.rtm-chip.stale { border-color: var(--warn-border); background: var(--warn-bg); }
.rtm-chip-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
.rtm-chip-title { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Manual Layout */
.manual-layout {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.manual-toc {
  position: sticky;
  top: 74px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 12px;
  max-height: calc(100vh - 98px);
  overflow-y: auto;
}
.toc-item {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  text-align: left;
  cursor: pointer;
  font-size: 12.25px;
  margin-top: 2px;
}
.toc-item:hover { background: var(--bg-hover); color: var(--text-primary); }
.toc-item.active { background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent); font-weight: 600; }
.toc-num { font-family: var(--font-mono); font-size: 11px; color: var(--text-muted); margin-top: 1px; }
.manual-article {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 24px 28px;
}
.manual-article h2 { margin: 0 0 6px; font-size: 20px; font-weight: 650; letter-spacing: -0.02em; }
.manual-article h3 { margin: 22px 0 8px; font-size: 15px; font-weight: 600; color: var(--text-primary); border-top: 1px solid var(--border); padding-top: 14px; }
.manual-article p { margin: 0 0 10px; color: var(--text-secondary); font-size: 13.5px; line-height: 1.62; }
.manual-article ul { margin: 6px 0 12px; padding-left: 20px; color: var(--text-secondary); }
.manual-article li { margin-bottom: 5px; line-height: 1.5; }
.manual-svg-box {
  margin: 12px 0;
  padding: 12px;
  background: var(--bg-canvas);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  overflow-x: auto;
}
.manual-svg-box svg { max-width: 100%; height: auto; display: block; }

/* Toasts */
.toast-container {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 120;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: min(420px, calc(100vw - 36px));
}
.toast {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 13px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-md);
  font-size: 12.75px;
}
.toast-ok { border-left: 3px solid var(--ok-bar); }
.toast-warn { border-left: 3px solid var(--warn-bar); }
.toast-err { border-left: 3px solid var(--err-bar); }
.toast-info { border-left: 3px solid var(--accent); }
.toast-content { flex: 1; min-width: 0; }
.toast-title { font-weight: 600; }
.toast-msg { font-size: 12px; color: var(--text-secondary); margin-top: 2px; word-break: break-word; }

/* Empty / Loading */
.empty-state {
  padding: 36px 20px;
  text-align: center;
  color: var(--text-secondary);
  font-size: 13px;
  margin: auto 0;
}
.empty-state-title { font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-secondary);
}

/* Enterprise V2: Diagrams, Sub-Tabs, QA Studio, Brownfield, APM */
.sub-tabs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px 0;
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
  overflow-x: auto;
}
.sub-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12.5px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
  position: relative;
  top: 1px;
}
.sub-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
.sub-tab.active {
  background: var(--bg-surface);
  color: var(--accent);
  border-color: var(--border);
  border-bottom: 1px solid var(--bg-surface);
  font-weight: 600;
}

.diagram-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
  flex-wrap: wrap;
}
.diagram-canvas {
  padding: 14px;
  background: var(--bg-canvas);
  overflow-x: auto;
}
.dtf-diagram-svg {
  width: 100%;
  min-width: 720px;
  height: auto;
  display: block;
}

/* QA Behavior Studio */
.qa-mode-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}
.qa-mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.qa-mode-pill:hover { border-color: var(--accent-border); color: var(--text-primary); background: var(--bg-hover); }
.qa-mode-pill.active { border-color: var(--accent); background: var(--accent); color: var(--text-inverse); }
.qa-mode-pill .qa-mode-code {
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--bg-surface);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}
.qa-mode-pill.active .qa-mode-code {
  background: rgba(255, 255, 255, 0.16);
  color: var(--text-inverse);
  border-color: rgba(255, 255, 255, 0.28);
}
.qa-preset-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
  padding: 8px 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.qa-preset-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin-right: 4px; }
.qa-dom-collapse { margin-bottom: 12px; }
.qa-dom-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 550;
  color: var(--text-secondary);
  cursor: pointer;
}
.qa-dom-toggle:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }

.qa-profile-bar {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  padding: 10px 12px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.qa-journey-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
  max-height: 196px;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
}
.qa-journey-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
  min-width: 0;
}
.qa-journey-card:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.qa-journey-card.active { border-color: var(--accent); background: var(--accent-soft); box-shadow: var(--shadow-sm); }
.qa-journey-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
.qa-journey-title { font-size: 13px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qa-journey-meta { display: flex; gap: 5px; font-size: 10.5px; color: var(--text-secondary); flex-wrap: wrap; align-items: center; }

.qa-telemetry-strip {
  display: grid;
  grid-template-columns: 1.1fr 1.35fr 0.9fr 1.15fr 1fr;
  gap: 10px;
  margin-bottom: 14px;
  align-items: stretch;
}
.qa-tel-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  min-width: 0;
}
.qa-tel-label { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.qa-tel-value { font-size: 13px; font-weight: 700; color: var(--text-primary); }
.qa-tel-sub { font-size: 10.5px; color: var(--text-secondary); }
.qa-tel-action { align-items: flex-start; justify-content: center; }

.qa-filmstrip {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  padding-bottom: 2px;
}
@media (max-width: 1120px) {
  .qa-filmstrip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .qa-filmstrip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.qa-step-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  min-height: 92px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color 0.12s, background 0.12s;
}
.qa-step-card:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.qa-step-card.healed { border-top: 2px solid var(--gold); }
.qa-step-card.failed { border-top: 2px solid var(--err-bar); }
.qa-step-card.active { border-color: var(--accent); background: var(--accent-soft); box-shadow: var(--shadow-sm); }
.qa-step-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.qa-act-pill {
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  white-space: nowrap;
}
.qa-act-pill.act-click { color: var(--accent); border-color: var(--accent-border); background: var(--accent-soft); }
.qa-act-pill.act-type_human { color: var(--info-text); border-color: var(--info-border); background: var(--info-bg); }
.qa-act-pill.act-assert_visual { color: var(--ok-text); border-color: var(--ok-border); background: var(--ok-bg); }
.qa-act-pill.act-double_click_race { color: var(--err-text); border-color: var(--err-border); background: var(--err-bg); }
.qa-act-pill.act-keyboard_tab { color: var(--gold); border-color: var(--gold-border); background: var(--gold-soft); }
.qa-act-pill.act-paste_boundary { color: var(--warn-text); border-color: var(--warn-border); background: var(--warn-bg); }
.qa-act-pill.act-back_nav_probe { color: var(--slate-text); border-color: var(--slate-border); background: var(--slate-bg); }
.qa-act-pill.act-network_throttle { color: var(--warn-text); border-color: var(--warn-border); background: var(--warn-bg); }
.qa-step-target { font-size: 12px; font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qa-step-foot { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--text-muted); }

.qa-inspector-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-top: 16px;
  align-items: stretch;
}
.qa-inspector-3 > .panel { height: 100%; display: flex; flex-direction: column; margin-top: 0; }
.qa-inspector-3 > .panel > .panel-body { flex: 1; display: flex; flex-direction: column; }

.qa-replay-screen {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-canvas);
}
.qa-replay-chrome {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: var(--bg-subtle);
  border-bottom: 1px solid var(--border);
}
.qa-chrome-dots { display: flex; gap: 4px; }
.qa-chrome-dots span { width: 7px; height: 7px; border-radius: 50%; background: var(--border-strong); }
.qa-chrome-url {
  flex: 1;
  font-size: 10px;
  color: var(--text-secondary);
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 3px;
  padding: 2px 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qa-wireframe { position: relative; padding: 10px; min-height: 186px; display: flex; flex-direction: column; gap: 8px; }
.qa-wf-nav { height: 12px; border-radius: 2px; background: var(--border); }
.qa-wf-body { display: grid; grid-template-columns: 44px 1fr; gap: 8px; flex: 1; }
.qa-wf-sidebar { border-radius: 3px; background: var(--bg-subtle); border: 1px solid var(--border); }
.qa-wf-main { display: flex; flex-direction: column; gap: 8px; }
.qa-wf-row-kpi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.qa-wf-row-kpi span { height: 22px; border-radius: 3px; background: var(--bg-surface); border: 1px solid var(--border); }
.qa-wf-card {
  position: relative;
  flex: 1;
  padding: 12px;
  border-radius: 4px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 7px;
  justify-content: center;
  overflow: hidden;
}
.qa-wf-line { height: 7px; border-radius: 2px; background: var(--bg-subtle); }
.qa-wf-line.w60 { width: 60%; }
.qa-wf-line.w85 { width: 85%; }
.qa-wf-cta {
  position: relative;
  z-index: 2;
  margin-top: 6px;
  padding: 5px 10px;
  border-radius: 3px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-strong);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  width: fit-content;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qa-wf-cta.targeted { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
.qa-wf-cta.focused { background: var(--gold-soft); border-color: var(--gold); color: var(--gold); outline: 2px solid var(--gold); outline-offset: 2px; }
.qa-wf-cta.raced { background: var(--err-bg); border-color: var(--err-bar); color: var(--err-text); }
.qa-svg-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}
.qa-trap-footer {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: auto;
  padding-top: 10px;
}
.qa-trap-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 3px;
  border: 1px solid var(--border);
  background: var(--bg-canvas);
  font-size: 10.5px;
  color: var(--text-secondary);
  word-break: break-word;
}
.qa-trap-line.err { background: var(--err-bg); border-color: var(--err-border); color: var(--err-text); }
.qa-trap-line.warn { background: var(--warn-bg); border-color: var(--warn-border); color: var(--warn-text); }
.qa-trap-tag { font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; flex-shrink: 0; font-size: 9.5px; }
@keyframes dtf-ring {
  0% { transform: scale(0.75); opacity: 0.9; }
  100% { transform: scale(1.65); opacity: 0; }
}
.qa-click-pulse {
  position: absolute;
  right: 22px;
  bottom: 18px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(23, 92, 211, 0.25);
  border: 2px solid var(--accent-bright);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}
.qa-click-pulse span {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid var(--accent-bright);
  animation: dtf-ring 1.5s ease-out infinite;
}
.qa-typing-bar, .qa-dwell-banner, .qa-assert-badge {
  position: relative;
  z-index: 2;
  margin-top: 4px;
  font-size: 10.5px;
  padding: 4px 7px;
  border-radius: 3px;
  width: fit-content;
  max-width: 100%;
}
.qa-typing-bar { background: var(--info-bg); border: 1px solid var(--info-border); color: var(--info-text); }
.qa-cursor { animation: dtf-pulse 0.9s steps(1) infinite; font-weight: 700; margin-left: 2px; }
.qa-dwell-banner { background: var(--warn-bg); border: 1px solid var(--warn-border); color: var(--warn-text); display: inline-flex; align-items: center; gap: 5px; }
.qa-assert-badge { background: var(--ok-bg); border: 1px solid var(--ok-border); color: var(--ok-text); display: inline-flex; align-items: center; gap: 5px; }

.qa-matrix-list { display: flex; flex-direction: column; gap: 7px; }
.qa-matrix-row {
  padding: 7px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
}
.qa-matrix-row.is-selected { border-color: var(--ok-border); background: var(--ok-bg); }
.qa-matrix-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
.qa-matrix-strat { font-size: 11px; font-weight: 700; color: var(--text-primary); }
.qa-matrix-expr { font-size: 10.5px; color: var(--text-secondary); word-break: break-all; margin-bottom: 4px; }
.qa-matrix-bar-row { display: flex; align-items: center; gap: 8px; }
.qa-matrix-bar-row .meter-track { flex: 1; height: 4px; margin: 0; }
.qa-a11y-note {
  margin-top: 8px;
  padding: 7px 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--gold-border);
  background: var(--gold-soft);
  color: var(--text-primary);
  font-size: 11.25px;
}

.qa-anomaly-stack { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border-bottom: 1px solid var(--border); background: var(--bg-subtle); max-height: 210px; overflow-y: auto; }
.qa-anomaly-card { padding: 8px 10px; border: 1px solid var(--border); border-left: 3px solid var(--warn-bar); border-radius: 4px; background: var(--bg-surface); }
.qa-anomaly-card.sev-critical, .qa-anomaly-card.sev-high { border-left-color: var(--err-bar); }
.qa-anomaly-card.sev-low, .qa-anomaly-card.sev-info { border-left-color: var(--accent-bright); }
.qa-anomaly-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; flex-wrap: wrap; }
.qa-anomaly-title { font-size: 11.5px; font-weight: 650; color: var(--text-primary); }
.qa-anomaly-detail { font-size: 11px; color: var(--text-secondary); margin-bottom: 3px; }
.qa-anomaly-fix { font-size: 10.5px; color: var(--ok-text); }

.qa-diff-box { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px; background: var(--bg-canvas); }
.qa-diff-label { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin-bottom: 4px; }
.qa-diff-old { padding: 6px 8px; border-radius: 3px; background: var(--err-bg); border: 1px solid var(--err-border); color: var(--err-text); font-size: 11px; word-break: break-all; }
.qa-diff-new { padding: 6px 8px; border-radius: 3px; background: var(--ok-bg); border: 1px solid var(--ok-border); color: var(--ok-text); font-size: 11px; word-break: break-all; }
.qa-metrics-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: auto; padding-top: 12px; font-size: 11px; }
.qa-metrics-row > div { display: flex; flex-direction: column; padding: 6px 8px; border: 1px solid var(--border); border-radius: 3px; background: var(--bg-canvas); }
.qa-spec-pane { padding: 0; display: flex; flex-direction: column; }
.qa-spec-code { margin: 0; padding: 12px; border: 0; border-radius: 0; font-size: 11px; line-height: 1.48; max-height: 310px; overflow: auto; color: var(--term-text); white-space: pre; flex: 1; }

/* Brownfield Discovery */
.bf-banner { background: var(--gold-soft); border-color: var(--gold-border); color: var(--text-primary); border-left: 3px solid var(--gold); }
.bf-banner .callout-title { color: var(--gold); }
.bf-preset-group { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.bf-preset-gold {
  background: var(--gold-soft);
  border-color: var(--gold-border);
  color: var(--gold);
  font-weight: 600;
}
.bf-preset-gold:hover:not(:disabled) {
  background: var(--gold-soft);
  border-color: var(--gold);
  color: var(--gold);
}
.bf-form-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
}
.bf-pipeline-hint {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.bf-prov-pill {
  font-size: 10px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
}
.bf-fulltest-banner {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
  margin-bottom: 14px;
  border: 1px solid var(--ok-border);
  border-left: 4px solid var(--ok-bar);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-sm);
}
.bf-fulltest-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.bf-fulltest-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.bf-fulltest-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 650;
  color: var(--ok-text);
}
.bf-fulltest-sub {
  margin-top: 3px;
  font-size: 12px;
  color: var(--text-secondary);
}
.bf-fulltest-stats {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
}
.bf-fulltest-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  min-width: 0;
}
.bf-fulltest-stat-label {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--text-muted);
}
.bf-fulltest-stat-val {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}
.bf-fulltest-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
}
.bf-explorer-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 3px;
}
.diagram-pill-truncate {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bf-attest-check { display: flex; align-items: flex-start; gap: 8px; font-size: 12.25px; font-weight: 550; cursor: pointer; }
.bf-attest-check input[type="checkbox"] { accent-color: var(--accent); margin-top: 2px; width: 15px; height: 15px; flex-shrink: 0; }
.bf-list-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
.bf-discovery-card {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  text-align: left;
  cursor: pointer;
  min-width: 0;
}
.bf-discovery-card:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.bf-discovery-card.active { border-color: var(--accent); background: var(--accent-soft); }
.bf-verdict-banner {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 14px;
  padding: 14px 16px;
  margin-bottom: 14px;
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  align-items: center;
}
.bf-verdict-banner.verdict-takeover_ready { border-left-color: var(--ok-bar); }
.bf-verdict-banner.verdict-conditional_remediation { border-left-color: var(--warn-bar); }
.bf-verdict-banner.verdict-reject_vendor_handover { border-left-color: var(--err-bar); }
.bf-verdict-overall { display: flex; flex-direction: column; gap: 5px; }
.bf-verdict-score { font-size: 28px; font-weight: 700; line-height: 1.05; color: var(--text-primary); }
.bf-scorecard-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.bf-score-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  min-width: 0;
}
.bf-score-title { font-size: 10.5px; font-weight: 600; color: var(--text-secondary); line-height: 1.25; }
.bf-score-num { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.bf-smells-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.bf-smell-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  border: 1px solid var(--border);
  border-left: 3px solid var(--warn-bar);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
}
.bf-smell-card.sev-critical, .bf-smell-card.sev-high { border-left-color: var(--err-bar); }
.bf-smell-evidence {
  padding: 6px 8px;
  border-radius: 3px;
  background: var(--bg-code);
  border: 1px solid var(--border);
  font-size: 11px;
  color: var(--text-primary);
  word-break: break-word;
}
.bf-smell-action { font-size: 11.75px; color: var(--ok-text); }
.bf-code-viewer {
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--term-border);
  background: var(--term-bg);
  color: var(--term-text);
  font-size: 11.5px;
  line-height: 1.5;
  max-height: 390px;
  overflow: auto;
  white-space: pre;
}
.bf-req-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }

/* APM Monitoring */
.apm-chart-card { padding: 12px 14px; }
.apm-chart-svg { width: 100%; height: auto; display: block; }
.apm-services-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.apm-service-card {
  display: flex;
  flex-direction: column;
  padding: 12px 13px;
  border: 1px solid var(--border);
  border-top: 2px solid var(--ok-bar);
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  min-width: 0;
  width: 100%;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s, box-shadow 0.14s;
}
.apm-service-card:hover { border-color: var(--accent-border); background: var(--bg-hover); }
.apm-service-card.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  box-shadow: var(--shadow-sm);
}
.apm-service-card.tone-warn { border-top-color: var(--warn-bar); }
.apm-service-card.tone-err { border-top-color: var(--err-bar); }
.apm-svc-title {
  font-size: 12.75px;
  font-weight: 650;
  color: var(--text-primary);
  line-height: 1.28;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: normal;
}
.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.live-pill.on {
  border-color: var(--ok-border);
  background: var(--ok-bg);
  color: var(--ok-text);
}
.qa-suite-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}
.qa-suite-progress {
  padding: 10px 14px;
  margin-bottom: 14px;
  border: 1px solid var(--accent-border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-md);
  background: var(--accent-soft);
}
.bf-erd-inline {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  margin-bottom: 12px;
}
.exec-bottom-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}
.exec-summary-box {
  margin: 12px 16px 16px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.exec-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  gap: 8px;
}
@media (max-width: 1120px) {
  .exec-bottom-grid { grid-template-columns: 1fr; }
  .qa-suite-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.apm-spark { display: block; flex-shrink: 0; }
.docs-pub-table th, .docs-pub-table td { padding: 8px 5px; font-size: 11px; }
.docs-pub-table th:first-child, .docs-pub-table td:first-child { min-width: 170px; max-width: 220px; white-space: normal; }
.docs-pub-table td:not(:first-child) { white-space: nowrap; }
.docs-pub-table .btn-sm { padding: 4px 6px; font-size: 10.5px; }
.docs-pub-table .row-actions { gap: 4px; flex-wrap: nowrap; }
.docs-pub-table .hash-chip { max-width: 80px; overflow: hidden; text-overflow: ellipsis; padding: 2px 5px; font-size: 10px; }

/* Security CVSS pill */
.cvss-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border: 1px solid var(--border);
}
.cvss-high { background: var(--err-bg); color: var(--err-text); border-color: var(--err-border); }
.cvss-med { background: var(--warn-bg); color: var(--warn-text); border-color: var(--warn-border); }
.cvss-low { background: var(--ok-bg); color: var(--ok-text); border-color: var(--ok-border); }

/* Authenticated Deep Crawler & Exploration Matrix */
.bf-auth-box {
  margin: 10px 0 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
}
.bf-auth-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.bf-auth-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.25px;
  font-weight: 700;
  color: var(--text-primary);
}
.bf-auth-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 550;
  color: var(--text-primary);
  cursor: pointer;
}
.bf-exp-strip {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
}
.bf-exp-tile {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  min-width: 0;
}
.bf-exp-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-faint);
  font-weight: 600;
}
.bf-exp-val {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* Investor Funding & ROI Simulator */
.roi-proof-bar {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 14px;
  padding: 10px 12px;
  border: 1px solid var(--ok-border);
  border-radius: var(--radius-sm);
  background: var(--ok-bg);
}
.roi-proof-item {
  min-width: 0;
  border-right: 1px solid var(--border);
  padding-right: 8px;
}
.roi-proof-item:last-child { border-right: none; padding-right: 0; }
.roi-proof-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  font-weight: 600;
}
.roi-proof-val {
  font-size: 15px;
  font-weight: 750;
  color: var(--text-primary);
  margin-top: 1px;
  font-variant-numeric: tabular-nums;
}
.roi-sim-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
}
.roi-ctrl-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.roi-ctrl-label {
  font-size: 11px;
  font-weight: 650;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-right: 2px;
}
.roi-disclaimer {
  margin-top: 10px;
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.45;
}
@media (max-width: 1320px) {
  .bf-exp-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .roi-proof-bar { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 960px) {
  .bf-exp-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .roi-proof-bar { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .roi-proof-item { border-right: none; padding-right: 0; }
}

/* Universal Enterprise Pagination & Compact Control Bars */
.dtf-pager-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-top: 1px solid var(--border);
  background: var(--bg-subtle);
  font-size: 11.75px;
  color: var(--text-secondary);
}
.dtf-pager-info strong { color: var(--text-primary); font-weight: 700; }
.dtf-pager-right {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.dtf-pager-size {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-muted);
}
.dtf-pager-select {
  height: 26px;
  padding: 0 22px 0 7px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
}
.dtf-pager-btns {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.dtf-page-btn {
  min-width: 26px;
  height: 26px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.dtf-page-btn:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}
.dtf-page-btn.active {
  border-color: var(--accent);
  background: var(--accent);
  color: #FFFFFF;
}
.dtf-page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.dtf-page-ellipsis {
  padding: 0 3px;
  color: var(--text-faint);
  font-family: var(--font-mono);
  font-size: 11px;
}
.dtf-compact-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 11px 14px;
  margin-bottom: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
}
.dtf-compact-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
}
.dtf-compact-target {
  font-size: 13px;
  font-weight: 650;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 320px;
}
.dtf-compact-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.dtf-table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
}
.dtf-search-input {
  height: 28px;
  width: 220px;
  max-width: 100%;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-size: 12px;
}
.dtf-search-input:focus {
  outline: 2px solid var(--accent-soft);
  border-color: var(--accent);
}
.rea-trace-box {
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
  padding: 8px 16px;
}
.rea-trace-box summary {
  cursor: pointer;
  font-size: 11.5px;
  font-weight: 650;
  color: var(--text-secondary);
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
}
.rea-trace-list {
  margin: 8px 0 2px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  max-height: 180px;
  overflow-y: auto;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-secondary);
}
.rea-trace-item { padding: 1px 0; border-bottom: 1px dashed var(--border); }
.rea-trace-item:last-child { border-bottom: 0; }
tr.row-active-bf td { background: var(--accent-soft); }
tr.row-active-bf td:first-child { box-shadow: inset 3px 0 0 var(--accent); }
.bf-step-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 11.5px;
  color: var(--text-secondary);
}
@media (max-width: 1320px) {
  .pipeline { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

.bf-exp-table th, .bf-exp-table td {
  padding: 7px 8px;
  font-size: 11.5px;
  white-space: nowrap;
}
.bf-exp-table .bf-col-route {
  max-width: 195px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bf-exp-table .bf-col-title {
  max-width: 145px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bf-exp-table .bf-col-final {
  max-width: 145px;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* Testaccino-Simple QA & Brownfield Redesign */
.dtf-tpl-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
  padding: 8px 10px;
  background: var(--bg-subtle);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.dtf-tpl-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-right: 4px;
}
.dtf-tpl-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
}
.dtf-tpl-chip:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}
.dtf-tpl-chip:disabled { opacity: 0.5; cursor: not-allowed; }
.dtf-seg-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dtf-seg-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}
.dtf-seg-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  gap: 2px;
  flex-wrap: wrap;
}
.dtf-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: calc(var(--radius-sm) - 1px);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
}
.dtf-seg-btn:hover { color: var(--text-primary); background: var(--bg-hover); }
.dtf-seg-btn.active {
  background: var(--accent);
  color: var(--text-inverse);
  font-weight: 600;
}
.qa-run-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 4px;
}
.qa-inline-auth {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
}
.qa-saved-auth-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 12px;
  border: 1px solid var(--ok-border);
  border-radius: var(--radius-sm);
  background: var(--ok-bg);
  color: var(--ok-text);
  font-size: 12px;
  font-weight: 550;
}
.dtf-adv-box {
  margin-top: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
}
.dtf-adv-box > summary {
  cursor: pointer;
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
  list-style: none;
  user-select: none;
}
.dtf-adv-box > summary:hover { color: var(--text-primary); }
.dtf-adv-box[open] > summary { border-bottom: 1px solid var(--border); color: var(--accent); }
.dtf-adv-body { padding: 12px; }
.qa-report-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-surface);
}
.qa-report-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.qa-mini-stat {
  display: flex;
  flex-direction: column;
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  min-width: 76px;
}
.qa-mini-stat span {
  font-size: 9.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.qa-mini-stat strong {
  font-size: 13px;
  color: var(--text-primary);
}
.qa-split-replay {
  display: grid;
  grid-template-columns: minmax(270px, 0.92fr) minmax(0, 1.38fr);
  min-height: 360px;
}
.qa-steps-col {
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  background: var(--bg-canvas);
}
.qa-steps-list {
  display: flex;
  flex-direction: column;
  padding: 8px;
  gap: 5px;
  flex: 1;
}
.qa-step-row {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s;
}
.qa-step-row:hover { border-color: var(--border-strong); background: var(--bg-hover); }
.qa-step-row.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  box-shadow: inset 3px 0 0 var(--accent);
}
.qa-step-row.is-failed { border-left: 3px solid var(--err-bar); }
.qa-step-row.is-healed { border-left: 3px solid var(--gold); }
.qa-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}
.qa-dot.ok { background: var(--ok-bg); color: var(--ok-text); border: 1px solid var(--ok-border); }
.qa-dot.warn { background: var(--gold-soft); color: var(--gold); border: 1px solid var(--gold-border); }
.qa-dot.err { background: var(--err-bg); color: var(--err-text); border: 1px solid var(--err-border); }
.qa-step-row-main { flex: 1; min-width: 0; }
.qa-step-row-title { font-size: 12.25px; font-weight: 600; color: var(--text-primary); }
.qa-step-row-sub { font-size: 11px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qa-step-detail {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.qa-step-explain {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.qa-heal-note {
  padding: 8px 11px;
  border: 1px solid var(--gold-border);
  border-radius: var(--radius-sm);
  background: var(--gold-soft);
  color: var(--text-primary);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.qa-match-note {
  padding: 8px 11px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.qa-health-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.qa-code-split {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.35fr);
  gap: 16px;
  align-items: start;
}
@media (max-width: 1120px) {
  .qa-split-replay, .qa-code-split, .qa-inline-auth { grid-template-columns: 1fr; }
  .qa-steps-col { border-right: 0; border-bottom: 1px solid var(--border); }
  .qa-health-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .status-dot.pulse, .spin, .qa-click-pulse span, .qa-cursor { animation: none; }
  * { transition-duration: 0.01ms !important; }
}

/* Responsive */
@media (max-width: 1320px) {
  .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .preflight-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .qa-profile-bar { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .qa-telemetry-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .bf-verdict-banner { grid-template-columns: 1fr; }
  .bf-scorecard-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .bf-fulltest-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .bf-pipeline-hint { margin-left: 0; flex-basis: 100%; }
  .apm-services-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .qa-journey-strip, .bf-list-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .selector-label { display: none; }
}
@media (max-width: 1120px) {
  .pipeline { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .orch-stepper { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .grid-2 { grid-template-columns: 1fr; }
  .qa-inspector-3 { grid-template-columns: 1fr; }
  .qa-telemetry-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bf-scorecard-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bf-fulltest-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bf-smells-grid { grid-template-columns: 1fr; }
  .bf-req-grid { grid-template-columns: 1fr; }
  .form-row-3 { grid-template-columns: 1fr; }
  .manual-layout { grid-template-columns: 1fr; }
  .manual-toc { position: static; max-height: 260px; }
  .kpi-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 960px) {
  .btn.mobile-menu-btn { display: inline-flex; }
  .posture-chip { display: none; }
  .topbar { flex-wrap: wrap; height: auto; padding: 8px 12px; }
  .topbar-selectors { order: 3; flex-basis: 100%; justify-content: flex-start; overflow-x: auto; padding-bottom: 2px; }
  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 70;
    transform: translateX(-100%);
    transition: transform 0.18s ease;
    box-shadow: var(--shadow-drawer);
  }
  .sidebar.open { transform: translateX(0); }
  .sidebar-backdrop {
    position: fixed;
    inset: 0;
    z-index: 65;
    background: var(--bg-backdrop);
  }
  .main-content { padding: 14px 14px 28px; }
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .preflight-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pipeline { grid-template-columns: 1fr; }
  .probe-stepper { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* ==================== QA 8-TYPE MATRIX, LOAD CHART & LIVE EXECUTION STREAM ==================== */
.qa-type-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  background: var(--bg-subtle);
}
.qa-type-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}
.qa-type-chip:hover { border-color: var(--accent-border); color: var(--text-primary); }
.qa-type-chip.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #FFFFFF;
}
.qa-type-chip .qa-chip-cnt {
  font-family: var(--font-mono);
  font-size: 10px;
  padding: 0 5px;
  border-radius: 3px;
  background: rgba(15, 23, 42, 0.08);
}
.qa-type-chip.active .qa-chip-cnt {
  background: rgba(255, 255, 255, 0.2);
  color: #FFFFFF;
}

.qa-live-theater {
  background: #0B1220;
  border: 1px solid #1E293B;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 16px;
  box-shadow: 0 8px 24px rgba(11, 18, 32, 0.18);
  color: #E2E8F0;
}
.qa-live-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: #0F172A;
  border-bottom: 1px solid #1E293B;
  flex-wrap: wrap;
}
.qa-live-head-left {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
}
.qa-live-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.qa-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #10B981;
  flex-shrink: 0;
}
.qa-live-dot.active {
  animation: qa-dot-pulse 1.8s ease-in-out infinite;
}
.qa-live-dot.err { background: #EF4444; }
.qa-live-dot.sealed { background: #38BDF8; animation: none; }
@keyframes qa-dot-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.qa-live-status-lbl {
  font-family: var(--font-mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #E2E8F0;
}
.qa-live-title {
  font-size: 13px;
  font-weight: 600;
  color: #F8FAFC;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 380px;
}
.qa-live-pill {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  background: #1E293B;
  border: 1px solid #334155;
  color: #CBD5E1;
}
.qa-live-pill.accent {
  background: rgba(37, 99, 235, 0.2);
  border-color: rgba(59, 130, 246, 0.45);
  color: #93C5FD;
}
.qa-live-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 5px;
  border: 1px solid #334155;
  background: #1E293B;
  color: #E2E8F0;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}
.qa-live-btn:hover { background: #334155; border-color: #475569; }
.qa-live-bar {
  height: 3px;
  width: 100%;
  background: #1E293B;
  overflow: hidden;
}
.qa-live-bar-fill {
  height: 100%;
  background: #2563EB;
  transition: width 0.28s ease;
}
.qa-live-bar-fill.ok { background: #10B981; }
.qa-live-bar-fill.err { background: #EF4444; }
.qa-live-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 0;
}
.qa-live-stage {
  padding: 14px;
  border-right: 1px solid #1E293B;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.qa-live-viewport {
  border: 1px solid #1E293B;
  border-radius: 6px;
  background: #0F172A;
  overflow: hidden;
}
.qa-live-chrome {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: #111827;
  border-bottom: 1px solid #1E293B;
  font-family: var(--font-mono);
  font-size: 10px;
  color: #94A3B8;
}
.qa-live-dots { display: inline-flex; gap: 4px; }
.qa-live-dots span { width: 6px; height: 6px; border-radius: 999px; background: #334155; }
.qa-live-canvas {
  position: relative;
  height: 152px;
  padding: 14px;
  background: #0B1220;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.qa-live-wf-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.qa-live-wf-block {
  height: 22px;
  border-radius: 4px;
  background: #131C2E;
  border: 1px solid #1E293B;
}
.qa-live-wf-main {
  flex: 1;
  border-radius: 5px;
  background: #131C2E;
  border: 1px solid #1E293B;
  padding: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.qa-live-wf-line { height: 7px; border-radius: 3px; background: #1E293B; }
.qa-live-focus {
  position: absolute;
  border: 1.5px solid #3B82F6;
  background: rgba(37, 99, 235, 0.14);
  border-radius: 5px;
  transition: left 0.32s ease, top 0.32s ease, width 0.32s ease, height 0.32s ease, border-color 0.2s ease;
  pointer-events: none;
}
.qa-live-focus.ok { border-color: #10B981; background: rgba(16, 185, 129, 0.12); }
.qa-live-focus.warn { border-color: #F59E0B; background: rgba(245, 158, 11, 0.14); }
.qa-live-focus.err { border-color: #EF4444; background: rgba(239, 68, 68, 0.14); }
.qa-live-cursor {
  position: absolute;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: #F8FAFC;
  border: 2px solid #2563EB;
  transition: left 0.32s ease, top 0.32s ease;
  pointer-events: none;
}
.qa-live-assert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 5px;
  background: #0F172A;
  border: 1px solid #1E293B;
  font-size: 11.5px;
  color: #CBD5E1;
}
.qa-live-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.qa-live-kpi {
  padding: 8px 10px;
  border-radius: 5px;
  background: #0F172A;
  border: 1px solid #1E293B;
}
.qa-live-kpi-lbl {
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.05em;
  color: #64748B;
  text-transform: uppercase;
}
.qa-live-kpi-val {
  font-family: var(--font-mono);
  font-size: 14px;
  font-weight: 700;
  color: #F8FAFC;
  margin-top: 2px;
}
.qa-live-log {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 252px;
  overflow-y: auto;
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.48;
  background: #080E1A;
}
.qa-live-log-row {
  display: grid;
  grid-template-columns: 58px 54px minmax(0, 1fr);
  gap: 8px;
  align-items: baseline;
  color: #CBD5E1;
}
.qa-live-log-ts { color: #64748B; font-size: 10px; }
.qa-live-log-tag {
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 4px;
  border-radius: 3px;
  text-align: center;
  background: #1E293B;
  color: #93C5FD;
}
.qa-live-log-tag.ok { background: rgba(16, 185, 129, 0.16); color: #6EE7B7; }
.qa-live-log-tag.warn { background: rgba(245, 158, 11, 0.16); color: #FCD34D; }
.qa-live-log-tag.err { background: rgba(239, 68, 68, 0.16); color: #FCA5A5; }
.qa-live-log-tag.seal { background: rgba(56, 189, 248, 0.18); color: #7DD3FC; }

.qa-load-panel {
  border-bottom: 1px solid var(--border);
  padding: 14px 16px;
  background: var(--bg-subtle);
}
.qa-load-kpis {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}
.qa-load-kpi {
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-surface);
}
.qa-load-kpi-lbl {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  font-weight: 600;
}
.qa-load-kpi-val {
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-top: 2px;
}
.qa-load-kpi-sub {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
}
@media (max-width: 1100px) {
  .qa-live-grid { grid-template-columns: 1fr; }
  .qa-live-stage { border-right: none; border-bottom: 1px solid #1E293B; }
  .qa-load-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .qa-live-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`;
}
