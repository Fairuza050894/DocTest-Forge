/**
 * Pure client-JS view generators for Enterprise V2 modules:
 * - #qa          QA Human-Behavior Automation Studio
 * - #brownfield  Authorized Brownfield URL Discovery
 * - #monitoring  Datadog-Style Post-Deploy Live Monitoring (APM)
 * Plus modal bodies for New Tenant provisioning & Simulate Incident.
 * Zero Node/DOM globals in TS source — emits ES2022 browser JS template strings.
 */

export function renderViewsV2ClientJs(): string {
  return `
const QA_PROFILE_PRESETS = {
  apac_officer: {
    key: 'apac_officer',
    labelEn: 'APAC Banking Officer',
    labelId: 'Petugas Perbankan APAC',
    humanLabel: 'APAC Settlement Officer (Desktop)',
    typingWpm: 68,
    dwellMsMin: 450,
    dwellMsMax: 1200,
    viewport: '1440x900',
    locale: 'en-SG',
    mouseJitter: 'focused',
    networkProfile: 'fiber_apac',
  },
  id_auditor: {
    key: 'id_auditor',
    labelEn: 'ID Compliance Reviewer',
    labelId: 'Pemeriksa Kepatuhan ID',
    humanLabel: 'Jakarta Compliance Auditor (VPN)',
    typingWpm: 52,
    dwellMsMin: 700,
    dwellMsMax: 2100,
    viewport: '1280x800',
    locale: 'id-ID',
    mouseJitter: 'cautious',
    networkProfile: 'corp_vpn',
  },
  mobile_approver: {
    key: 'mobile_approver',
    labelEn: 'Mobile UAT Approver',
    labelId: 'Penyetuju UAT Seluler',
    humanLabel: 'Executive Approver (4G Mobile)',
    typingWpm: 38,
    dwellMsMin: 600,
    dwellMsMax: 1800,
    viewport: '390x844',
    locale: 'id-ID',
    mouseJitter: 'natural',
    networkProfile: 'mobile_4g_id',
  },
};

function qaActionLabel(act) {
  const map = {
    navigate: 'NAV',
    hover: 'HOV',
    click: 'CLK',
    type_human: 'TYP',
    wait_dwell: 'DWL',
    assert_visual: 'AST',
  };
  return map[act] || String(act || 'STEP').slice(0, 3).toUpperCase();
}

function qaStatusBadge(st) {
  if (st === 'healed' || st === 'healed_passed') {
    return '<span class="badge badge-gold">' + icon('zap', 11) + ' ' + esc(st === 'healed' ? t('qa.healedBadge') : t('qa.healedPassedBadge')) + '</span>';
  }
  return stateBadge(st);
}

/* ==================== 05 · QA BEHAVIOR STUDIO ==================== */

function renderQaStudio() {
  const canRun = can('execution:run');
  const d = state.qaDraft;
  const journeys = state.qaJourneys || [];
  const activeJourney = journeys.find(function (j) { return j.id === state.selectedQaJourneyId; }) || journeys[0] || null;
  const steps = activeJourney && Array.isArray(activeJourney.steps) ? activeJourney.steps : [];
  const stepIdx = Math.max(0, Math.min(state.selectedQaStepIndex || 0, Math.max(0, steps.length - 1)));
  const activeStep = steps[stepIdx] || null;

  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const presetOpts = Object.keys(QA_PROFILE_PRESETS).map(function (k) {
    const pr = QA_PROFILE_PRESETS[k];
    return '<option value="' + k + '"' + (d.profilePreset === k ? ' selected' : '') + '>' + esc(state.lang === 'id' ? pr.labelId : pr.labelEn) + '</option>';
  }).join('');

  const reqOpts = '<option value="">— ' + esc(t('common.none')) + ' —</option>' +
    (state.requirements || []).map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (d.linkedRequirementId === r.id ? ' selected' : '') + '>' + esc(r.title + ' (v' + r.version + ')') + '</option>';
    }).join('');

  const composerPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('mousePointer', 15) + ' ' + esc(t('qa.composerTitle')) + '</h2>' +
        (!canRun
          ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="QA Engineer">' + esc(t('qa.switchRoleBtn')) + '</button>'
          : '<span class="badge badge-gold">' + icon('sliders', 11) + ' ' + esc(d.typingWpm) + ' WPM · ' + esc(d.dwellMsMin) + '–' + esc(d.dwellMsMax) + ' ms</span>') +
      '</div>' +
      '<div class="panel-body">' +
        (!canRun ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">' + esc(t('qa.lockNotice')) + '</div></div>' : '') +
        '<form id="form-run-qa">' +
          '<div class="form-row-3">' +
            '<div class="form-group"><label class="form-label" for="qa-title">' + esc(t('qa.journeyTitleLabel')) + '</label><input id="qa-title" class="form-input" value="' + esc(d.title) + '" placeholder="Verify QRIS dual-control approval flow" required' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group"><label class="form-label" for="qa-target-url">' + esc(t('qa.targetUrlLabel')) + '</label><input id="qa-target-url" class="form-input mono" value="' + esc(d.targetUrl) + '" placeholder="http://127.0.0.1:3001/#overview" required' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group"><label class="form-label" for="qa-req-id">' + esc(t('qa.linkedReqLabel')) + '</label><select id="qa-req-id" class="form-select"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' + reqOpts + '</select></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="qa-intent">' + esc(t('qa.intentLabel')) + '</label><textarea id="qa-intent" class="form-textarea" style="min-height:68px;" placeholder="Act as a cautious banking analyst: open the requirement drawer, inspect SHA-256 citation, trigger edit with stale check, verify confirmation toast." required' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' + esc(d.intentPrompt) + '</textarea></div>' +
          '<div class="qa-profile-bar">' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-preset">' + esc(t('qa.presetLabel')) + '</label><select id="qa-preset" class="form-select"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' + presetOpts + '</select></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-wpm">Typing WPM</label><input id="qa-wpm" class="form-input mono tnum" type="number" min="20" max="120" value="' + esc(d.typingWpm) + '"' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-dwell-min">Dwell Min (ms)</label><input id="qa-dwell-min" class="form-input mono tnum" type="number" min="100" max="5000" value="' + esc(d.dwellMsMin) + '"' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-dwell-max">Dwell Max (ms)</label><input id="qa-dwell-max" class="form-input mono tnum" type="number" min="100" max="8000" value="' + esc(d.dwellMsMax) + '"' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-viewport">Viewport</label><select id="qa-viewport" class="form-select mono"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
              ['1440x900', '1280x800', '1920x1080', '390x844'].map(function (vp) { return '<option value="' + vp + '"' + (d.viewport === vp ? ' selected' : '') + '>' + vp + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-network">Network Profile</label><select id="qa-network" class="form-select mono"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
              ['fiber_apac', 'corp_vpn', 'mobile_4g_id'].map(function (nw) { return '<option value="' + nw + '"' + (d.networkProfile === nw ? ' selected' : '') + '>' + nw + '</option>'; }).join('') +
            '</select></div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;flex-wrap:wrap;">' +
            '<div class="muted" style="font-size:12px;">Profile: <strong>' + esc(d.humanLabel) + '</strong> · Locale <span class="mono">' + esc(d.locale) + '</span> · Mouse jitter <span class="mono">' + esc(d.mouseJitter) + '</span></div>' +
            '<button type="submit" class="btn btn-primary"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
              icon(state.qaRunning ? 'refresh' : 'play', 14, state.qaRunning ? 'spin' : '') + ' ' +
              esc(state.qaRunning ? t('qa.runningBtn') : t('qa.runBtn')) +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';

  const errBanner = state.qaApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.qaApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  if (journeys.length === 0) {
    return renderPageHeader('qa', actions) + errBanner + composerPanel +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('qa.emptyTitle')) + '</div><div>' + esc(t('qa.emptyDesc')) + '</div></div></div>';
  }

  const journeyStrip =
    '<div class="qa-journey-strip">' +
      journeys.map(function (j) {
        const isAct = activeJourney && j.id === activeJourney.id;
        return '<button type="button" class="qa-journey-card' + (isAct ? ' active' : '') + '" data-action="select-qa-journey" data-id="' + esc(j.id) + '">' +
          '<div class="qa-journey-head">' +
            qaStatusBadge(j.status) +
            '<span class="mono faint tnum">' + esc(j.durationMs) + 'ms</span>' +
          '</div>' +
          '<div class="qa-journey-title">' + esc(j.title) + '</div>' +
          '<div class="qa-journey-meta mono">' +
            '<span>' + Math.round(Number(j.confidencePct || 0)) + '% conf</span>' +
            '<span>·</span>' +
            '<span>' + esc(j.selfHealedCount || 0) + ' healed</span>' +
            '<span>·</span>' +
            '<span>' + (Array.isArray(j.steps) ? j.steps.length : 0) + ' steps</span>' +
          '</div>' +
        '</button>';
      }).join('') +
    '</div>';

  const filmstrip =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('eye', 15) + ' ' + esc(t('qa.filmstripTitle')) + ' — ' + esc(activeJourney.title) + '</h2>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          qaStatusBadge(activeJourney.status) +
          '<span class="badge badge-slate mono">' + esc(activeJourney.personaProfile && activeJourney.personaProfile.viewport || '1440x900') + '</span>' +
          '<button type="button" class="hash-link" data-copy="' + esc(activeJourney.evidenceDigest) + '">SHA-256: ' + esc(shortHash(activeJourney.evidenceDigest, 10)) + '… ' + icon('copy', 10) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="qa-filmstrip">' +
          steps.map(function (st, idx) {
            const isSel = idx === stepIdx;
            const isHealed = st.status === 'healed' || Boolean(st.healedFromSelector);
            return '<button type="button" class="qa-step-card' + (isSel ? ' active' : '') + (isHealed ? ' healed' : '') + '" data-action="select-qa-step" data-idx="' + idx + '">' +
              '<div class="qa-step-top">' +
                '<span class="qa-act-pill act-' + esc(st.actionType) + '">' + esc(String(st.index || idx + 1) + ' · ' + qaActionLabel(st.actionType)) + '</span>' +
                (isHealed ? '<span class="badge badge-gold" style="padding:1px 5px;font-size:9.5px;">HEALED</span>' : '<span class="mono faint tnum" style="font-size:10px;">' + Math.round(Number(st.confidencePct || 0)) + '%</span>') +
              '</div>' +
              '<div class="qa-step-target">' + esc(st.targetLabel) + '</div>' +
              '<div class="qa-step-foot mono tnum">' +
                '<span>' + icon('clock', 10) + ' ' + esc(st.humanWaitMs) + 'ms</span>' +
                '<span>' + esc(st.durationMs) + 'ms</span>' +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

  // 3-Pane Replay Inspector
  const vpText = activeJourney.personaProfile ? activeJourney.personaProfile.viewport : '1440x900';
  const replayOverlay = activeStep
    ? (activeStep.actionType === 'click'
        ? '<div class="qa-click-pulse" aria-hidden="true"><span></span></div>'
        : activeStep.actionType === 'type_human'
          ? '<div class="qa-typing-bar mono">' + esc(activeStep.targetLabel) + '<span class="qa-cursor">|</span></div>'
          : activeStep.actionType === 'wait_dwell'
            ? '<div class="qa-dwell-banner mono">' + icon('clock', 11) + ' Human dwell: ' + esc(activeStep.humanWaitMs) + 'ms</div>'
            : activeStep.actionType === 'assert_visual'
              ? '<div class="qa-assert-badge">' + icon('verify', 12) + ' ' + esc(activeStep.assertionText) + '</div>'
              : '')
    : '';

  const paneReplay =
    '<div class="panel">' +
      '<div class="panel-header"><h3 class="panel-title">' + icon('eye', 14) + ' ' + esc(t('qa.paneReplay')) + '</h3><span class="mono faint">' + esc(vpText) + '</span></div>' +
      '<div class="panel-body">' +
        '<div class="qa-replay-screen">' +
          '<div class="qa-replay-chrome">' +
            '<div class="qa-chrome-dots"><span></span><span></span><span></span></div>' +
            '<div class="qa-chrome-url mono">' + esc(activeJourney.targetUrl) + '</div>' +
          '</div>' +
          '<div class="qa-wireframe">' +
            '<div class="qa-wf-nav"></div>' +
            '<div class="qa-wf-body">' +
              '<div class="qa-wf-sidebar"></div>' +
              '<div class="qa-wf-main">' +
                '<div class="qa-wf-row-kpi"><span></span><span></span><span></span></div>' +
                '<div class="qa-wf-card">' +
                  '<div class="qa-wf-line w60"></div>' +
                  '<div class="qa-wf-line w85"></div>' +
                  '<div class="qa-wf-cta' + (activeStep && (activeStep.actionType === 'click' || activeStep.actionType === 'hover') ? ' targeted' : '') + '">' + esc(activeStep ? activeStep.targetLabel : 'Interactive Control') + '</div>' +
                  replayOverlay +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        (activeStep ? '<div class="cell-sub" style="margin-top:10px;"><strong>Viewport note:</strong> ' + esc(activeStep.viewportNote) + '</div>' : '') +
      '</div>' +
    '</div>';

  const confPct = activeStep ? Math.round(Number(activeStep.confidencePct || 0)) : 0;
  const paneDiff =
    '<div class="panel">' +
      '<div class="panel-header"><h3 class="panel-title">' + icon('gitBranch', 14) + ' ' + esc(t('qa.paneSelector')) + '</h3>' + (activeStep ? qaStatusBadge(activeStep.status) : '') + '</div>' +
      '<div class="panel-body">' +
        (activeStep
          ? '<div class="qa-diff-box">' +
              '<div class="qa-diff-label">' + (activeStep.healedFromSelector ? 'Original Brittle Selector (Healed)' : 'Baseline Selector') + '</div>' +
              '<div class="qa-diff-old mono">' + esc(activeStep.healedFromSelector || '— No brittle fallback needed —') + '</div>' +
              '<div class="qa-diff-label" style="margin-top:10px;">Active Semantic Playwright Locator</div>' +
              '<div class="qa-diff-new mono">' + esc(activeStep.semanticSelector) + '</div>' +
            '</div>' +
            '<div style="margin-top:14px;">' +
              '<div style="display:flex;justify-content:space-between;font-size:12px;"><span>Locator Confidence</span><strong class="tnum">' + confPct + '%</strong></div>' +
              '<div class="meter-track"><div class="meter-fill' + (confPct >= 90 ? '' : confPct >= 75 ? ' warn' : ' err') + '" style="width:' + confPct + '%;"></div></div>' +
            '</div>' +
            '<div class="callout ' + (activeStep.status === 'failed' ? 'callout-err' : 'callout-ok') + '" style="margin-top:14px;margin-bottom:0;">' +
              icon(activeStep.status === 'failed' ? 'alert' : 'verify', 14) +
              '<div class="callout-body"><strong>Assertion Result</strong><div>' + esc(activeStep.assertionText) + '</div></div>' +
            '</div>' +
            '<div class="qa-metrics-row mono tnum">' +
              '<div><span class="faint">Dwell</span><strong>' + esc(activeStep.humanWaitMs) + ' ms</strong></div>' +
              '<div><span class="faint">Exec</span><strong>' + esc(activeStep.durationMs) + ' ms</strong></div>' +
              '<div><span class="faint">Action</span><strong>' + esc(activeStep.actionType) + '</strong></div>' +
            '</div>'
          : '<div class="empty-state">Select a step from the filmstrip above.</div>') +
      '</div>' +
    '</div>';

  const paneSpec =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h3 class="panel-title">' + icon('code', 14) + ' ' + esc(t('qa.paneSpec')) + '</h3>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" class="btn btn-sm" data-copy="' + esc(activeJourney.playwrightSpec) + '">' + icon('copy', 12) + ' ' + esc(t('common.copy')) + '</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="download-qa-spec" data-id="' + esc(activeJourney.id) + '">' + icon('download', 12) + ' .spec.ts</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel-body qa-spec-pane">' +
        '<pre class="telemetry-console qa-spec-code"><code>' + esc(activeJourney.playwrightSpec) + '</code></pre>' +
      '</div>' +
    '</div>';

  return renderPageHeader('qa', actions) + errBanner + composerPanel + journeyStrip + filmstrip +
    '<div class="qa-inspector-3">' + paneReplay + paneDiff + paneSpec + '</div>';
}

/* ==================== 06 · BROWNFIELD DISCOVERY ==================== */

function renderBrownfield() {
  const canWrite = can('design:write') || can('requirement:write') || can('execution:run');
  const d = state.bfDraft;
  const list = state.bfDiscoveries || [];
  const active = list.find(function (x) { return x.id === state.selectedBfId; }) || list[0] || null;

  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const authBanner =
    '<div class="callout bf-banner" role="note">' +
      icon('shieldCheck', 18) +
      '<div class="callout-body">' +
        '<div class="callout-title">' + esc(t('brownfield.bannerTitle')) + '</div>' +
        '<div>' + esc(t('brownfield.bannerDesc')) + '</div>' +
      '</div>' +
      '<span class="badge badge-gold">SSRF GUARD ACTIVE</span>' +
    '</div>';

  const formPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('radar', 15) + ' ' + esc(t('brownfield.formTitle')) + '</h2>' +
        '<button type="button" class="btn btn-sm" data-action="bf-fill-sandbox">' + icon('server', 12) + ' Self-Sandbox (127.0.0.1:3001)</button>' +
      '</div>' +
      '<div class="panel-body">' +
        '<form id="form-run-brownfield">' +
          '<div class="form-row-3">' +
            '<div class="form-group"><label class="form-label" for="bf-url">' + esc(t('brownfield.urlLabel')) + '</label><input id="bf-url" class="form-input mono" value="' + esc(d.targetUrl) + '" placeholder="http://127.0.0.1:3001" required /></div>' +
            '<div class="form-group"><label class="form-label" for="bf-label">' + esc(t('brownfield.labelLabel')) + '</label><input id="bf-label" class="form-input" value="' + esc(d.targetLabel) + '" placeholder="Core Clearing Portal" required /></div>' +
            '<div class="form-group"><label class="form-label" for="bf-auth-mode">' + esc(t('brownfield.authModeLabel')) + '</label>' +
              '<select id="bf-auth-mode" class="form-select">' +
                '<option value="self_sandbox_probe"' + (d.authMode === 'self_sandbox_probe' ? ' selected' : '') + '>Self-Sandbox Probe</option>' +
                '<option value="authorized_internal_division"' + (d.authMode === 'authorized_internal_division' ? ' selected' : '') + '>Authorized Internal Division</option>' +
                '<option value="vendor_written_consent"' + (d.authMode === 'vendor_written_consent' ? ' selected' : '') + '>Vendor Written Consent</option>' +
              '</select></div>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label" for="bf-note">' + esc(t('brownfield.attestationNoteLabel')) + '</label><input id="bf-note" class="form-input" value="' + esc(d.attestationNote) + '" placeholder="Internal authorization ref e.g. SEC-AUTH-2026-04" required /></div>' +
            '<div class="form-group" style="justify-content:center;"><label class="bf-attest-check"><input type="checkbox" id="bf-attested"' + (d.ownershipAttested ? ' checked' : '') + ' /><span>' + esc(t('brownfield.attestCheckLabel')) + '</span></label><span class="form-hint">Blocked SSRF ranges (e.g. <code>http://169.254.169.254</code>, metadata endpoints) are rejected server-side.</span></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="bf-snippet">' + esc(t('brownfield.snippetLabel')) + '</label><textarea id="bf-snippet" class="form-textarea code-input" style="min-height:84px;" placeholder="Optional OpenAPI YAML/JSON or observed HTML markup for blueprint deconstruction...">' + esc(d.observedSnippet) + '</textarea></div>' +
          '<button type="submit" class="btn btn-primary"' + (state.bfRunning ? ' disabled' : '') + '>' +
            icon(state.bfRunning ? 'refresh' : 'radar', 14, state.bfRunning ? 'spin' : '') + ' ' +
            esc(state.bfRunning ? t('brownfield.runningBtn') : t('brownfield.runBtn')) +
          '</button>' +
        '</form>' +
      '</div>' +
    '</div>';

  const errBanner = state.bfApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.bfApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  if (list.length === 0) {
    return renderPageHeader('brownfield', actions) + authBanner + errBanner + formPanel +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('brownfield.emptyTitle')) + '</div><div>' + esc(t('brownfield.emptyDesc')) + '</div></div></div>';
  }

  const strip =
    '<div class="bf-list-strip">' +
      list.map(function (item) {
        const isSel = active && item.id === active.id;
        return '<button type="button" class="bf-discovery-card' + (isSel ? ' active' : '') + '" data-action="select-bf-discovery" data-id="' + esc(item.id) + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
            '<span class="badge ' + (item.status === 'promoted' ? 'badge-ok' : 'badge-info') + '">' + esc(humanizeEnum(item.status)) + '</span>' +
            '<span class="mono tnum" style="font-weight:700;font-size:12px;">' + esc(item.securityScore) + '/100</span>' +
          '</div>' +
          '<div class="cell-title" style="margin-top:6px;">' + esc(item.targetLabel) + '</div>' +
          '<div class="mono faint" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(item.targetUrl) + '</div>' +
          '<div class="muted" style="font-size:11px;margin-top:4px;">' + (item.routes || []).length + ' routes · ' + (item.inferredRequirements || []).length + ' reqs · ' + esc(humanizeEnum(item.inspectionMode)) + '</div>' +
        '</button>';
      }).join('') +
    '</div>';

  const tab = state.bfTab || 'routes';
  const tabsBar =
    '<div class="sub-tabs" role="tablist">' +
      [
        { key: 'routes', label: t('brownfield.tabRoutes') + ' (' + (active.routes || []).length + ')' },
        { key: 'requirements', label: t('brownfield.tabReqs') + ' (' + (active.inferredRequirements || []).length + ')' },
        { key: 'blueprint', label: t('brownfield.tabBlueprint') },
        { key: 'headers', label: t('brownfield.tabHeaders') + ' (' + (active.headerChecks || []).length + ')' },
      ].map(function (tb) {
        return '<button type="button" role="tab" aria-selected="' + (tab === tb.key) + '" class="sub-tab' + (tab === tb.key ? ' active' : '') + '" data-action="bf-tab" data-tab="' + tb.key + '">' + esc(tb.label) + '</button>';
      }).join('') +
    '</div>';

  let tabBody = '';
  if (tab === 'routes') {
    tabBody = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Method</th><th>Path</th><th>Purpose</th><th>Auth</th><th>Sensitivity</th></tr></thead><tbody>' +
      (active.routes || []).map(function (rt) {
        return '<tr>' +
          '<td><span class="badge badge-accent mono">' + esc(rt.method) + '</span></td>' +
          '<td class="mono" style="font-weight:600;">' + esc(rt.path) + '</td>' +
          '<td>' + esc(rt.purpose) + '</td>' +
          '<td>' + (rt.authRequired ? '<span class="badge badge-ok">Required</span>' : '<span class="badge badge-slate">Public</span>') + '</td>' +
          '<td>' + (rt.dataSensitivity === 'regulated' ? '<span class="badge badge-gold">Regulated</span>' : '<span class="badge badge-slate">' + esc(humanizeEnum(rt.dataSensitivity)) + '</span>') + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>';
  } else if (tab === 'requirements') {
    tabBody = '<div class="panel-body"><div class="bf-req-grid">' +
      (active.inferredRequirements || []).map(function (rq) {
        return '<div class="item-card" style="margin:0;">' +
          '<div class="item-card-head"><span class="mono" style="font-weight:700;">' + esc(rq.code) + '</span><span class="badge badge-info">' + esc(humanizeEnum(rq.category)) + '</span></div>' +
          '<div style="font-weight:600;margin-bottom:4px;">' + esc(rq.title) + '</div>' +
          '<div class="muted" style="font-size:12.25px;">' + esc(rq.statement) + '</div>' +
        '</div>';
      }).join('') + '</div></div>';
  } else if (tab === 'blueprint') {
    tabBody = '<div class="panel-body">' +
      '<div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" class="btn btn-sm" data-copy="' + esc(active.architectureBlueprint) + '">' + icon('copy', 12) + ' Copy Markdown</button></div>' +
      '<div class="md-reader">' + renderMarkdownSafe(active.architectureBlueprint) + '</div>' +
    '</div>';
  } else {
    tabBody = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Header</th><th>Status</th><th>Observed</th><th>Recommendation</th></tr></thead><tbody>' +
      (active.headerChecks || []).map(function (hc) {
        const cls = hc.status === 'present' ? 'badge-ok' : hc.status === 'missing' ? 'badge-err' : 'badge-warn';
        return '<tr><td class="mono" style="font-weight:600;">' + esc(hc.header) + '</td><td><span class="badge ' + cls + '">' + esc(humanizeEnum(hc.status)) + '</span></td><td class="mono" style="font-size:11.5px;">' + esc(hc.observedValue) + '</td><td class="muted" style="font-size:12px;">' + esc(hc.recommendation) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="panel-body" style="border-top:1px solid var(--border);">' +
        '<h3 style="margin:0 0 10px;font-size:13px;font-weight:650;">Suggested QA Automation Scenarios</h3>' +
        '<div class="bf-req-grid">' +
          (active.qaScenarios || []).map(function (sc, sIdx) {
            return '<div class="item-card" style="margin:0;display:flex;flex-direction:column;gap:6px;">' +
              '<div style="font-weight:600;">' + esc(sc.title) + '</div>' +
              '<div class="mono faint" style="font-size:11px;">' + esc(sc.persona) + '</div>' +
              '<div class="muted" style="font-size:12px;flex:1;">' + esc(sc.intent) + '</div>' +
              '<div><button type="button" class="btn btn-sm" data-action="bf-send-to-qa" data-idx="' + sIdx + '">' + icon('mousePointer', 12) + ' Send to QA Studio</button></div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  const explorer =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div>' +
          '<h2 class="panel-title">' + icon('layers', 15) + ' ' + esc(active.targetLabel) + ' <span class="badge badge-slate mono">Score ' + esc(active.securityScore) + '/100</span></h2>' +
          '<div class="cell-sub mono">' + esc(active.targetUrl + ' · ' + humanizeEnum(active.authMode) + ' · ' + fmtDate(active.discoveredAt)) + '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="hash-link" data-copy="' + esc(active.evidenceDigest) + '">' + esc(shortHash(active.evidenceDigest, 10)) + '… ' + icon('copy', 10) + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="bf-promote" data-id="' + esc(active.id) + '"' + (canWrite && !state.bfPromoting ? '' : ' disabled') + '>' +
            icon(state.bfPromoting ? 'refresh' : 'checkCircle', 13, state.bfPromoting ? 'spin' : '') + ' ' +
            esc(active.status === 'promoted' ? t('brownfield.promotedBtn') + ' (' + active.promotedCount + ')' : t('brownfield.promoteBtn')) +
          '</button>' +
        '</div>' +
      '</div>' +
      tabsBar + tabBody +
    '</div>';

  return renderPageHeader('brownfield', actions) + authBanner + errBanner + formPanel + strip + explorer;
}

/* ==================== 10 · LIVE MONITORING (APM) ==================== */

function renderMonitoring() {
  const ov = state.monitoringOverview;
  const actions =
    (ov ? stateBadge(ov.overallStatus) : '') +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-new-incident"' + (ov && ov.services && ov.services.length > 0 ? '' : ' disabled') + '>' + icon('plus', 14) + ' ' + esc(t('monitoring.simulateBtn')) + '</button>';

  const errBanner = state.monitoringApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.monitoringApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  if (!ov) {
    return renderPageHeader('monitoring', actions) + errBanner +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('monitoring.emptyTitle')) + '</div><div>' + esc(t('monitoring.emptyDesc')) + '</div></div></div>';
  }

  const errTone = ov.errorRatePct >= 2 ? 'err' : ov.errorRatePct >= 0.5 ? 'warn' : 'ok';
  const availTone = ov.avgAvailabilityPct >= 99.9 ? 'ok' : ov.avgAvailabilityPct >= 99.0 ? 'warn' : 'err';
  const latTone = ov.p99Ms >= 500 ? 'err' : ov.p95Ms >= 200 ? 'warn' : 'ok';

  const kpis =
    '<div class="kpi-grid-4">' +
      '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('monitoring.kpiRps')) + '</div><div class="kpi-value tnum">' + esc(ov.totalRps) + '</div><div class="kpi-sub">req / sec across ' + (ov.services || []).length + ' services</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + errTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiError')) + '</div><div class="kpi-value tnum kpi-' + errTone + '-text">' + Number(ov.errorRatePct || 0).toFixed(2) + '%</div><div class="kpi-sub">' + esc(ov.activeIncidentsCount) + ' active incident(s)</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + availTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiAvail')) + '</div><div class="kpi-value tnum kpi-' + availTone + '-text">' + Number(ov.avgAvailabilityPct || 0).toFixed(3) + '%</div><div class="kpi-sub">SLO Target 99.95%</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + latTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiLatency')) + '</div><div class="kpi-value tnum">' + esc(ov.p95Ms) + ' / ' + esc(ov.p99Ms) + ' ms</div><div class="kpi-sub">p95 / p99 tail latency</div></div>' +
    '</div>';

  const chartsRow =
    '<div class="grid-2">' +
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">' + icon('activity', 15) + ' ' + esc(t('monitoring.chartThroughput')) + '</h2><span class="badge badge-slate mono">24 Intervals</span></div>' +
        '<div class="panel-body apm-chart-card">' + renderThroughputErrorChartSvg(ov.combinedSeries || []) + '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">' + icon('trendingUp', 15) + ' ' + esc(t('monitoring.chartLatency')) + '</h2><span class="badge badge-slate mono">p50 · p95 · p99</span></div>' +
        '<div class="panel-body apm-chart-card">' + renderLatencyPercentilesChartSvg(ov.combinedSeries || []) + '</div>' +
      '</div>' +
    '</div>';

  const servicesGrid =
    '<div class="panel">' +
      '<div class="panel-header"><h2 class="panel-title">' + icon('server', 15) + ' ' + esc(t('monitoring.servicesTitle')) + '</h2><span class="mono faint">Updated ' + esc(fmtDate(ov.generatedAt)) + '</span></div>' +
      '<div class="panel-body">' +
        '<div class="apm-services-grid">' +
          (ov.services || []).map(function (svc) {
            const tone = svc.healthStatus === 'critical' ? 'err' : svc.healthStatus === 'degraded' ? 'warn' : 'ok';
            const sparkVals = (svc.series || []).map(function (p) { return p.p95Ms; });
            return '<div class="apm-service-card tone-' + tone + '">' +
              '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
                '<div style="min-width:0;">' +
                  '<div class="cell-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(svc.serviceName) + '</div>' +
                  '<div class="mono faint" style="font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(svc.tier + ' · ' + svc.region) + '</div>' +
                '</div>' +
                '<span class="badge badge-' + tone + '">' + esc(humanizeEnum(svc.healthStatus)) + '</span>' +
              '</div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;">' +
                renderSparklineSvg(sparkVals, tone) +
                '<div style="text-align:right;" class="mono tnum">' +
                  '<div style="font-size:14px;font-weight:700;">' + esc(svc.p95Ms) + 'ms</div>' +
                  '<div class="faint" style="font-size:10px;">p95 · ' + esc(svc.rps) + ' rps</div>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);" class="tnum">' +
                '<span>Avail <strong>' + Number(svc.availabilityPct || 0).toFixed(2) + '%</strong></span>' +
                '<span>Sat <strong>' + esc(svc.saturationPct) + '%</strong></span>' +
              '</div>' +
              '<div class="meter-track" style="height:5px;margin-top:4px;"><div class="meter-fill' + (svc.saturationPct >= 85 ? ' err' : svc.saturationPct >= 65 ? ' warn' : ' accent') + '" style="width:' + Math.min(100, Number(svc.saturationPct || 0)) + '%;"></div></div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

  const incidents = ov.incidents || [];
  const incidentsPanel =
    '<div class="panel">' +
      '<div class="panel-header"><h2 class="panel-title">' + icon('shieldAlert', 15) + ' ' + esc(t('monitoring.incidentsTitle')) + '</h2><span class="mono muted">' + incidents.length + ' total · ' + ov.activeIncidentsCount + ' active</span></div>' +
      (incidents.length === 0
        ? '<div class="empty-state">No traced incidents recorded.</div>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>Severity</th><th>Incident / Error Signature</th><th>Service</th><th>Trace ID</th><th>Req Link</th><th>Status</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          incidents.map(function (inc) {
            const sevCls = inc.severity === 'sev1' ? 'badge-err' : inc.severity === 'sev2' ? 'badge-warn' : 'badge-info';
            return '<tr>' +
              '<td><span class="badge ' + sevCls + ' mono">' + esc(String(inc.severity || '').toUpperCase()) + '</span></td>' +
              '<td><div class="cell-title">' + esc(inc.code + ' · ' + inc.title) + '</div><div class="cell-sub mono">' + esc(inc.errorSignature) + '</div></td>' +
              '<td style="font-size:12px;">' + esc(inc.serviceName) + '</td>' +
              '<td><button type="button" class="hash-link" data-copy="' + esc(inc.traceId) + '">' + esc(shortHash(inc.traceId, 12)) + ' ' + icon('copy', 10) + '</button></td>' +
              '<td class="mono faint">' + (inc.linkedRequirementId ? esc(shortHash(inc.linkedRequirementId, 8)) : '—') + '</td>' +
              '<td>' + stateBadge(inc.status) + '</td>' +
              '<td><div class="cell-actions">' +
                (inc.status === 'open' ? '<button type="button" class="btn btn-sm" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="mitigating">Mitigate</button>' : '') +
                (inc.status !== 'resolved' ? '<button type="button" class="btn btn-sm btn-ok" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="resolved">Resolve</button>' : '') +
                '<button type="button" class="btn btn-sm btn-primary" data-action="incident-to-qa" data-id="' + esc(inc.id) + '" title="Generate QA Regression Journey">' + icon('mousePointer', 12) + ' QA Regression</button>' +
              '</div></td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>') +
    '</div>';

  return renderPageHeader('monitoring', actions) + errBanner + kpis + chartsRow + servicesGrid + incidentsPanel;
}
`;
}
