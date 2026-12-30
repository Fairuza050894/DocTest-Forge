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
    double_click_race: 'DBL-RACE',
    keyboard_tab: 'TAB',
    paste_boundary: 'PASTE',
    back_nav_probe: 'BACK',
    network_throttle: '4G',
    api_assert: 'API',
    load_ramp: 'LOAD',
  };
  return map[act] || String(act || 'STEP').slice(0, 4).toUpperCase();
}

const QA_BEHAVIOR_MODES = [
  { key: 'smoke_regression', code: 'SMOKE', labelKey: 'qa.modeSmoke', badgeCls: 'badge-ok' },
  { key: 'standard_journey', code: 'E2E', labelKey: 'qa.modeStandard', badgeCls: 'badge-info' },
  { key: 'api_contract', code: 'API', labelKey: 'qa.modeApi', badgeCls: 'badge-info' },
  { key: 'load_performance', code: 'LOAD', labelKey: 'qa.modeLoad', badgeCls: 'badge-gold' },
  { key: 'adversarial_monkey', code: 'STRESS', labelKey: 'qa.modeMonkey', badgeCls: 'badge-err' },
  { key: 'slow_network_chaos', code: '4G', labelKey: 'qa.modeSlow4g', badgeCls: 'badge-warn' },
  { key: 'accessibility_keyboard', code: 'WCAG', labelKey: 'qa.modeA11y', badgeCls: 'badge-gold' },
  { key: 'exploratory_crawler', code: 'CRAWL', labelKey: 'qa.modeExplorer', badgeCls: 'badge-slate' },
];

const QA_CASE_PRESETS = {
  self_healing_checkout: {
    labelKey: 'qa.caseCheckout',
    behaviorMode: 'standard_journey',
    profilePreset: 'apac_officer',
    title: 'Self-Healing Checkout Approval',
    targetUrl: 'http://127.0.0.1:3001/#overview',
    intentPrompt: 'Navigate as an APAC banking officer, locate renamed checkout approval button via semantic fallback, verify SHA-256 citation pill, and assert clean settlement confirmation.',
    observedDomSnippet: '<form data-testid="checkout-form"><label for="ref-id">Settlement Ref</label><input id="ref-id" name="ref" type="text" /><button type="submit" aria-label="Approve Settlement Batch">Approve Batch</button></form>',
  },
  vendor_double_click: {
    labelKey: 'qa.caseDoubleClick',
    behaviorMode: 'adversarial_monkey',
    profilePreset: 'apac_officer',
    title: 'Vendor 135ms Double-Click Race Bug',
    targetUrl: 'http://127.0.0.1:3001/#execution',
    intentPrompt: 'Fire rapid 135ms double-click on submit button, paste boundary payloads (emojis + SQL metacharacters), probe browser Back navigation after submit, and verify Idempotency-Key deduplication.',
    observedDomSnippet: '<form action="/transfer.php" method="POST"><input type="text" name="amt" placeholder="Amount" /><button id="btn_kirim_2" onclick="submitPay()">Kirim Transfer</button></form>',
  },
  focus_trap_audit: {
    labelKey: 'qa.caseFocusTrap',
    behaviorMode: 'accessibility_keyboard',
    profilePreset: 'id_auditor',
    title: 'Keyboard Focus-Trap & Escape Audit',
    targetUrl: 'http://127.0.0.1:3001/#requirements',
    intentPrompt: 'Tab sequentially through navigation, modal triggers, and drawer controls without mouse input. Verify visible focus rings, Escape dismissal, ARIA labels, and zero keyboard focus traps.',
    observedDomSnippet: '<div role="dialog" class="vendor-modal"><div class="close-x" onclick="hideModal()">X</div><input type="text" placeholder="Search code" /><button id="okBtn">OK</button></div>',
  },
};

const BF_LEGACY_HTML_DUMP = [
  '<!-- Resigned vendor handover dump: transfer.php (no README / no OpenAPI) -->',
  '<!DOCTYPE html>',
  '<html lang="id"><head><title>Portal Kliring v1.2</title>',
  '<script src="http://cdn.legacy-vendor.example/jquery-1.12.4.min.js"></script>',
  '</head><body>',
  '<div class="hdr"><span onclick="goHome()">Menu Utama</span></div>',
  '<form id="frmTrf" action="/api/transfer_exec.php" method="POST">',
  '  <input type="text" name="acct_no" placeholder="No Rekening" />',
  '  <input type="text" name="amount" />',
  '  <input type="password" name="pin_code" />',
  '  <button type="button" id="btn_kirim_2" onclick="kirimDana();return false;">Kirim</button>',
  '</form>',
  '<script>',
  '  function kirimDana() {',
  '    var tok = localStorage.getItem("jwt");',
  '    $.ajax({ url: "/api/transfer_exec.php", method: "POST", headers: { Authorization: "Bearer " + tok }, data: $("#frmTrf").serialize(), success: function (r) { eval(r.nextAction); } });',
  '  }',
  '</script>',
  '</body></html>',
].join('\\n');

const BF_SLOPPY_HAR_DUMP = JSON.stringify({
  log: {
    version: '1.2',
    creator: { name: 'VendorBrowserCapture', version: '2026.1' },
    entries: [
      {
        startedDateTime: '2026-12-20T04:12:08.112Z',
        time: 1840,
        request: {
          method: 'GET',
          url: 'https://vendor-settlement.example.com/api/v1/settlements?limit=5000',
          headers: [{ name: 'Accept', value: 'application/json' }],
        },
        response: {
          status: 200,
          headers: [
            { name: 'Access-Control-Allow-Origin', value: '*' },
            { name: 'Content-Type', value: 'application/json' },
          ],
          content: {
            mimeType: 'application/json',
            text: '{"ok":true,"rows":5000,"note":"full table scan without index"}',
          },
        },
      },
      {
        startedDateTime: '2026-12-20T04:12:11.045Z',
        time: 412,
        request: {
          method: 'POST',
          url: 'https://vendor-settlement.example.com/api/v1/transfers',
          headers: [
            { name: 'Content-Type', value: 'application/json' },
            { name: 'Origin', value: 'https://portal.vendor-settlement.example.com' },
          ],
          postData: { text: '{"amount":250000,"to":"004192881"}' },
        },
        response: {
          status: 200,
          headers: [
            { name: 'Access-Control-Allow-Origin', value: '*' },
            { name: 'Content-Type', value: 'application/json' },
          ],
          content: {
            mimeType: 'application/json',
            text: '{"ok":false,"error":"SQLSTATE[23505]: duplicate key value violates unique constraint transfers_pkey"}',
          },
        },
      },
    ],
  },
}, null, 2);

const BF_CASE_PRESETS = {
  mobospace: {
    targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id',
    targetLabel: 'MoboSpace Control Tower v2.0 (Pancaran REA Auth)',
    artifactKind: 'live_sandbox_crawl',
    authMode: 'authorized_internal_division',
    ownershipAttested: true,
    attestationNote: 'BOARD-DEMO-REA-AUTH-2026',
    observedSnippet: '',
    enableDeepBrowserCrawl: true,
    authStrategy: 'workspace_env',
    authLoginAsRole: 'Pancaran',
    enableReaExploration: true,
    maxPagesToExplore: 50,
  },
  sandbox: {
    targetUrl: 'http://127.0.0.1:3001',
    targetLabel: 'DocTest Forge Self-Sandbox',
    artifactKind: 'live_sandbox_crawl',
    authMode: 'self_sandbox_probe',
    ownershipAttested: true,
    attestationNote: 'SELF-SANDBOX-LOCAL-2026',
    observedSnippet: '',
  },
  legacy_html: {
    targetUrl: 'https://legacy-clearing.example.com/transfer.php',
    targetLabel: 'Legacy PHP/jQuery Clearing Portal',
    artifactKind: 'html_dom',
    authMode: 'authorized_internal_division',
    ownershipAttested: true,
    attestationNote: 'INTERNAL-HANDOVER-HTML-2026',
    observedSnippet: BF_LEGACY_HTML_DUMP,
  },
  sloppy_har: {
    targetUrl: 'https://vendor-settlement.example.com/api/v1/transfers',
    targetLabel: 'Vendor Settlement HAR Capture',
    artifactKind: 'har_trace',
    authMode: 'vendor_written_consent',
    ownershipAttested: true,
    attestationNote: 'VENDOR-AUDIT-HAR-2026-09',
    observedSnippet: BF_SLOPPY_HAR_DUMP,
  },
};

function pickDefaultQaStepIndex(journey) {
  const steps = journey && Array.isArray(journey.steps) ? journey.steps : [];
  if (steps.length === 0) return 0;
  const failedIdx = steps.findIndex(function (s) { return s.status === 'failed'; });
  if (failedIdx >= 0) return failedIdx;
  const healedIdx = steps.findIndex(function (s) { return s.status === 'healed' || Boolean(s.healedFromSelector); });
  return healedIdx >= 0 ? healedIdx : 0;
}

function qaModeMeta(modeKey) {
  return QA_BEHAVIOR_MODES.find(function (m) { return m.key === modeKey; }) || QA_BEHAVIOR_MODES[0];
}

function qaStatusBadge(st) {
  if (st === 'healed' || st === 'healed_passed') {
    return '<span class="badge badge-gold">' + icon('zap', 11) + ' ' + esc(st === 'healed' ? t('qa.healedBadge') : t('qa.healedPassedBadge')) + '</span>';
  }
  return stateBadge(st);
}

function qaLocatorStrategyLabel(strat) {
  const s = String(strat || '').toLowerCase();
  if (s === 'aria_role' || s === 'role' || s === 'getbyrole') return 'ARIA Role';
  if (s === 'label' || s === 'aria_label' || s === 'getbylabel') return 'Label';
  if (s === 'data_testid' || s === 'test_id' || s === 'testid' || s === 'getbytestid') return 'data-testid';
  if (s === 'css_xpath' || s === 'css' || s === 'xpath' || s === 'legacy_css') return 'CSS / XPath';
  return humanizeEnum(strat || 'locator');
}

function qaLocatorStatusBadge(st) {
  const s = String(st || '').toLowerCase();
  if (s === 'selected' || s === 'primary' || s === 'matched') return '<span class="badge badge-ok">Selected</span>';
  if (s === 'fallback' || s === 'available') return '<span class="badge badge-info">Fallback</span>';
  if (s === 'missing' || s === 'absent') return '<span class="badge badge-warn">Missing</span>';
  if (s === 'brittle' || s === 'broken' || s === 'unstable') return '<span class="badge badge-err">Brittle</span>';
  return '<span class="badge badge-slate">' + esc(humanizeEnum(st || 'unknown')) + '</span>';
}

function bfVerdictMeta(verdict, fallbackScore) {
  let v = verdict;
  if (!v) {
    const sc = Number(fallbackScore || 0);
    v = sc >= 80 ? 'takeover_ready' : sc >= 55 ? 'conditional_remediation' : 'reject_vendor_handover';
  }
  if (v === 'takeover_ready') return { key: 'takeover_ready', label: t('brownfield.verdictReady'), badgeCls: 'badge-ok' };
  if (v === 'reject_vendor_handover') return { key: 'reject_vendor_handover', label: t('brownfield.verdictReject'), badgeCls: 'badge-err' };
  return { key: 'conditional_remediation', label: t('brownfield.verdictConditional'), badgeCls: 'badge-warn' };
}

function bfProvenanceMeta(inspectionMode) {
  if (inspectionMode === 'live_safe_get_sandbox') {
    return { label: t('brownfield.provLiveHttps'), badgeCls: 'badge-ok bf-prov-pill', ic: 'shieldCheck' };
  }
  return { label: t('brownfield.provOfflineParse'), badgeCls: 'badge-slate bf-prov-pill', ic: 'code' };
}

function renderQaReplaySvgOverlay(activeStep) {
  if (!activeStep) return '';
  const act = activeStep.actionType;
  if (act === 'double_click_race') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M22,18 C75,20 110,72 152,78" fill="none" stroke="var(--err-bar)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.75"/>' +
      '<circle cx="66" cy="34" r="2.2" fill="var(--err-bar)" opacity="0.7"/>' +
      '<circle cx="112" cy="64" r="2.2" fill="var(--err-bar)" opacity="0.8"/>' +
      '<circle cx="152" cy="78" r="10" fill="none" stroke="var(--err-bar)" stroke-width="1.6" opacity="0.9"/>' +
      '<circle cx="152" cy="78" r="18" fill="none" stroke="var(--err-bar)" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.75"/>' +
      '<circle cx="152" cy="78" r="26" fill="none" stroke="var(--warn-bar)" stroke-width="1" opacity="0.45"/>' +
      '<rect x="180" y="64" width="84" height="19" rx="3" fill="var(--err-bg)" stroke="var(--err-border)"/>' +
      '<text x="222" y="77" text-anchor="middle" font-size="9" font-family="ui-monospace,monospace" font-weight="700" fill="var(--err-text)">2x · 135ms</text>' +
    '</svg>';
  }
  if (act === 'keyboard_tab') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="8" y="60" width="168" height="34" rx="4" fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="5 3"/>' +
      '<rect x="182" y="64" width="86" height="19" rx="3" fill="var(--gold-soft)" stroke="var(--gold-border)"/>' +
      '<text x="225" y="77" text-anchor="middle" font-size="9" font-family="ui-monospace,monospace" font-weight="700" fill="var(--gold)">TAB → FOCUS</text>' +
    '</svg>';
  }
  if (act === 'back_nav_probe') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M210,32 C160,12 108,14 68,42" fill="none" stroke="var(--accent-bright)" stroke-width="1.6" stroke-dasharray="4 3"/>' +
      '<polyline points="72,30 66,43 80,44" fill="none" stroke="var(--accent-bright)" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<rect x="176" y="18" width="90" height="18" rx="3" fill="var(--info-bg)" stroke="var(--info-border)"/>' +
      '<text x="221" y="30" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--info-text)">BACK PROBE</text>' +
    '</svg>';
  }
  if (act === 'network_throttle') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline points="170,34 185,34 192,20 202,44 212,26 220,34 256,34" fill="none" stroke="var(--warn-bar)" stroke-width="1.6"/>' +
      '<rect x="166" y="52" width="98" height="18" rx="3" fill="var(--warn-bg)" stroke="var(--warn-border)"/>' +
      '<text x="215" y="64" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--warn-text)">SLOW 4G CHAOS</text>' +
    '</svg>';
  }
  if (act === 'paste_boundary') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M18,24 C64,26 98,42 132,70" fill="none" stroke="var(--warn-bar)" stroke-width="1.4" stroke-dasharray="4 3"/>' +
      '<rect x="158" y="18" width="110" height="18" rx="3" fill="var(--warn-bg)" stroke="var(--warn-border)"/>' +
      '<text x="213" y="30" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--warn-text)">BOUNDARY PASTE</text>' +
    '</svg>';
  }
  if (act === 'load_ramp') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="26" y="78" width="42" height="24" rx="2" fill="var(--accent-soft)" stroke="var(--accent-border)"/>' +
      '<rect x="82" y="56" width="42" height="46" rx="2" fill="var(--accent-soft)" stroke="var(--accent-border)"/>' +
      '<rect x="138" y="24" width="42" height="78" rx="2" fill="var(--gold-soft)" stroke="var(--gold-border)"/>' +
      '<rect x="194" y="64" width="42" height="38" rx="2" fill="var(--accent-soft)" stroke="var(--accent-border)"/>' +
      '<line x1="16" y1="36" x2="260" y2="36" stroke="var(--ok-bar)" stroke-width="1.2" stroke-dasharray="4 3"/>' +
      '<rect x="176" y="10" width="90" height="17" rx="3" fill="var(--info-bg)" stroke="var(--info-border)"/>' +
      '<text x="221" y="22" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--info-text)">VU RAMP · k6</text>' +
    '</svg>';
  }
  if (act === 'api_assert') {
    return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="14" y="22" width="76" height="24" rx="4" fill="var(--info-bg)" stroke="var(--info-border)"/>' +
      '<text x="52" y="37" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--info-text)">REQ JSON</text>' +
      '<line x1="90" y1="34" x2="178" y2="34" stroke="var(--accent-bright)" stroke-width="1.6" stroke-dasharray="4 3"/>' +
      '<rect x="180" y="22" width="84" height="24" rx="4" fill="var(--ok-bg)" stroke="var(--ok-border)"/>' +
      '<text x="222" y="37" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" font-weight="700" fill="var(--ok-text)">200 SCHEMA</text>' +
    '</svg>';
  }
  return '<svg class="qa-svg-overlay" viewBox="0 0 280 120" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M18,18 C64,26 96,60 144,74" fill="none" stroke="var(--accent-bright)" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.72"/>' +
    '<circle cx="52" cy="30" r="2" fill="var(--accent-bright)" opacity="0.65"/>' +
    '<circle cx="96" cy="54" r="2" fill="var(--accent-bright)" opacity="0.75"/>' +
    '<circle cx="144" cy="74" r="4" fill="var(--accent-bright)" opacity="0.9"/>' +
  '</svg>';
}

function fmtDurationHuman(ms) {
  const v = Number(ms || 0);
  if (v <= 0) return '0ms';
  if (v < 1000) return Math.round(v) + 'ms';
  return (v / 1000).toFixed(1) + 's';
}

function qaHumanActionVerb(act) {
  const isId = state.lang === 'id';
  const map = isId
    ? {
        navigate: 'Buka Halaman',
        hover: 'Arahkan Kursor',
        click: 'Klik Tombol',
        type_human: 'Ketik Input',
        wait_dwell: 'Baca & Jeda',
        assert_visual: 'Verifikasi Layar',
        double_click_race: 'Klik Ganda',
        keyboard_tab: 'Navigasi Tab',
        paste_boundary: 'Tempel Teks',
        back_nav_probe: 'Tombol Kembali',
        network_throttle: 'Simulasi 4G',
        api_assert: 'Asersi API',
        load_ramp: 'Beban VU (k6)',
      }
    : {
        navigate: 'Open Page',
        hover: 'Hover',
        click: 'Click',
        type_human: 'Type Input',
        wait_dwell: 'Pause & Read',
        assert_visual: 'Verify Screen',
        double_click_race: 'Double-Click',
        keyboard_tab: 'Keyboard Tab',
        paste_boundary: 'Paste Test',
        back_nav_probe: 'Browser Back',
        network_throttle: 'Slow 4G',
        api_assert: 'API Assert',
        load_ramp: 'Load Ramp (k6)',
      };
  return map[act] || humanizeEnum(act || 'step');
}

function qaHumanResultBadge(st, healedCount) {
  if (st === 'failed') {
    return '<span class="badge badge-err">✕ ' + esc(state.lang === 'id' ? 'Bug Ditemukan' : 'Bug Found') + '</span>';
  }
  if ((st === 'healed' || st === 'healed_passed') && (healedCount === undefined || Number(healedCount) > 0)) {
    return '<span class="badge badge-gold">' + icon('zap', 11) + ' ' + esc(state.lang === 'id' ? 'Auto-Healed' : 'Auto-Healed') + '</span>';
  }
  return '<span class="badge badge-ok">✓ ' + esc(state.lang === 'id' ? 'Lulus' : 'Passed') + '</span>';
}

function renderQaLoadChartSvg(lm, revealedCount, darkTheme) {
  const stages = lm && Array.isArray(lm.stages) ? lm.stages : [];
  if (stages.length === 0) return '';
  const shown = revealedCount === null || revealedCount === undefined ? stages.length : Math.max(0, Math.min(stages.length, revealedCount));
  const w = 520;
  const h = 152;
  const padL = 42;
  const padR = 40;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVu = Math.max(10, ...stages.map(function (s) { return Number(s.virtualUsers || 1); }));
  const sloMs = Number(lm.sloTargetP95Ms || 350);
  const maxMs = Math.max(sloMs * 1.25, 100, ...stages.map(function (s) { return Number(s.p95Ms || 0); }));
  const slotW = plotW / stages.length;
  const barW = Math.min(54, slotW * 0.52);
  const bg = darkTheme ? '#0B1220' : 'var(--bg-surface)';
  const gridCol = darkTheme ? '#1E293B' : 'var(--border)';
  const lblCol = darkTheme ? '#94A3B8' : 'var(--text-muted)';
  const barFill = darkTheme ? 'rgba(37, 99, 235, 0.35)' : 'var(--accent-soft)';
  const barStroke = darkTheme ? '#3B82F6' : 'var(--accent)';
  const lineCol = darkTheme ? '#38BDF8' : '#0F3D7A';
  const sloY = padT + plotH - (sloMs / maxMs) * plotH;

  let bars = '';
  const pts = [];
  let labels = '';
  stages.forEach(function (st, idx) {
    const cx = padL + idx * slotW + slotW / 2;
    const shortLbl = String(st.stageLabel || ('S' + (idx + 1))).split('·')[0].trim();
    labels += '<text x="' + cx.toFixed(1) + '" y="' + (h - 9) + '" text-anchor="middle" font-size="9.5" fill="' + lblCol + '">' + esc(shortLbl) + ' (' + esc(st.virtualUsers) + ' VU)</text>';
    if (idx < shown) {
      const bh = Math.max(4, (Number(st.virtualUsers || 1) / maxVu) * plotH);
      const by = padT + plotH - bh;
      const py = padT + plotH - (Number(st.p95Ms || 0) / maxMs) * plotH;
      const isHot = Number(st.p95Ms || 0) > sloMs;
      bars += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="3" fill="' + (isHot ? 'rgba(239,68,68,0.32)' : barFill) + '" stroke="' + (isHot ? '#EF4444' : barStroke) + '" stroke-width="1"/>';
      pts.push({ x: cx, y: py, ms: st.p95Ms, rps: st.rps, isHot: isHot });
    }
  });
  let poly = '';
  if (pts.length >= 2) {
    poly = '<polyline points="' + pts.map(function (pt) { return pt.x.toFixed(1) + ',' + pt.y.toFixed(1); }).join(' ') + '" fill="none" stroke="' + lineCol + '" stroke-width="2" stroke-linejoin="round"/>';
  }
  const dots = pts.map(function (pt) {
    return '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="3.5" fill="' + (pt.isHot ? '#EF4444' : lineCol) + '" stroke="' + bg + '" stroke-width="1.2"/>' +
      '<text x="' + pt.x.toFixed(1) + '" y="' + Math.max(11, pt.y - 7).toFixed(1) + '" text-anchor="middle" font-family="ui-monospace,monospace" font-size="9" font-weight="700" fill="' + (pt.isHot ? '#EF4444' : (darkTheme ? '#E2E8F0' : 'var(--text-primary)')) + '">' + esc(pt.ms) + 'ms</text>';
  }).join('');

  return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="display:block;background:' + bg + ';border-radius:6px;border:1px solid ' + gridCol + ';" role="img" aria-label="Load test VU ramp and p95 latency chart">' +
    '<line x1="' + padL + '" y1="' + padT + '" x2="' + (w - padR) + '" y2="' + padT + '" stroke="' + gridCol + '" stroke-width="0.8"/>' +
    '<line x1="' + padL + '" y1="' + (padT + plotH / 2).toFixed(1) + '" x2="' + (w - padR) + '" y2="' + (padT + plotH / 2).toFixed(1) + '" stroke="' + gridCol + '" stroke-width="0.8"/>' +
    '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (w - padR) + '" y2="' + (padT + plotH) + '" stroke="' + gridCol + '" stroke-width="1"/>' +
    '<line x1="' + padL + '" y1="' + sloY.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + sloY.toFixed(1) + '" stroke="#10B981" stroke-width="1.1" stroke-dasharray="4 3"/>' +
    '<text x="' + (w - padR + 4) + '" y="' + (sloY + 3).toFixed(1) + '" font-family="ui-monospace,monospace" font-size="8.5" fill="#10B981">SLO</text>' +
    '<text x="' + (padL - 5) + '" y="' + (padT + 4) + '" text-anchor="end" font-family="ui-monospace,monospace" font-size="8.5" fill="' + lblCol + '">' + esc(maxVu) + 'u</text>' +
    '<text x="' + (padL - 5) + '" y="' + (padT + plotH) + '" text-anchor="end" font-family="ui-monospace,monospace" font-size="8.5" fill="' + lblCol + '">0</text>' +
    bars + poly + dots + labels +
  '</svg>';
}

function renderQaLiveStreamTheater(activeJourney) {
  const ls = state.qaLiveStream;
  if (!ls || !ls.open) return '';
  const modeMeta = qaModeMeta(ls.behaviorMode || 'standard_journey');
  const totalSteps = Math.max(1, Number(ls.totalSteps || 5));
  const curIdx = Math.max(0, Math.min(totalSteps, Number(ls.currentStep || 0)));
  const pct = ls.sealed ? 100 : Math.min(98, Math.round((curIdx / totalSteps) * 100));
  const dotCls = ls.error ? 'err' : ls.sealed ? 'sealed' : 'active';
  const barCls = ls.error ? 'err' : ls.sealed ? 'ok' : '';
  const statusLbl = ls.error ? 'FAILED' : ls.sealed ? 'STREAM SEALED' : 'LIVE STREAM';
  const elapsedSec = ((Number(ls.elapsedMs || 0)) / 1000).toFixed(1) + 's';
  const curStep = ls.activeStep || null;
  const isLoad = ls.behaviorMode === 'load_performance';
  const lm = ls.loadMetrics || null;
  const stagesCount = lm && Array.isArray(lm.stages) ? lm.stages.length : 0;
  const activeStageIdx = stagesCount > 0 ? Math.max(0, Math.min(stagesCount - 1, curIdx - 1)) : 0;
  const activeStage = stagesCount > 0 ? lm.stages[activeStageIdx] : null;
  const revealedLoadStages = ls.sealed ? stagesCount : Math.min(stagesCount, curIdx);

  const focusSpots = [
    { l: '6%', t: '12%', w: '88%', h: '20%' },
    { l: '6%', t: '40%', w: '28%', h: '48%' },
    { l: '38%', t: '40%', w: '56%', h: '26%' },
    { l: '38%', t: '70%', w: '32%', h: '20%' },
    { l: '72%', t: '70%', w: '22%', h: '20%' },
  ];
  const sp = focusSpots[(curIdx > 0 ? curIdx - 1 : 0) % focusSpots.length];
  const fTone = curStep && curStep.status === 'failed' ? 'err' : (curStep && (curStep.status === 'healed' || curStep.healedFromSelector) ? 'warn' : (ls.sealed ? 'ok' : ''));
  const cursorLeft = (parseFloat(sp.l) + parseFloat(sp.w) * 0.68).toFixed(1) + '%';
  const cursorTop = (parseFloat(sp.t) + parseFloat(sp.h) * 0.56).toFixed(1) + '%';

  let stageHtml = '';
  if (isLoad && lm) {
    stageHtml =
      renderQaLoadChartSvg(lm, revealedLoadStages, true) +
      '<div class="qa-live-kpis">' +
        '<div class="qa-live-kpi"><div class="qa-live-kpi-lbl">Virtual Users</div><div class="qa-live-kpi-val tnum">' + esc(activeStage ? activeStage.virtualUsers : lm.peakVirtualUsers) + ' VU</div></div>' +
        '<div class="qa-live-kpi"><div class="qa-live-kpi-lbl">Throughput</div><div class="qa-live-kpi-val tnum">' + esc(activeStage ? activeStage.rps : lm.peakRps) + ' RPS</div></div>' +
        '<div class="qa-live-kpi"><div class="qa-live-kpi-lbl">p95 / p99</div><div class="qa-live-kpi-val tnum">' + esc(activeStage ? (activeStage.p95Ms + ' / ' + activeStage.p99Ms + 'ms') : (lm.p95Ms + ' / ' + lm.p99Ms + 'ms')) + '</div></div>' +
        '<div class="qa-live-kpi"><div class="qa-live-kpi-lbl">Error Rate</div><div class="qa-live-kpi-val tnum" style="color:' + ((activeStage ? activeStage.errorRatePct : lm.errorRatePct) > 0.5 ? '#FCA5A5' : '#6EE7B7') + ';">' + esc(activeStage ? activeStage.errorRatePct : lm.errorRatePct) + '%</div></div>' +
      '</div>';
  } else {
    stageHtml =
      '<div class="qa-live-viewport">' +
        '<div class="qa-live-chrome">' +
          '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
            '<span class="qa-live-dots"><span></span><span></span><span></span></span>' +
            '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px;">' + esc(ls.targetUrl || 'http://127.0.0.1:3001') + '</span>' +
          '</div>' +
          '<span>' + esc(curStep ? qaActionLabel(curStep.actionType) : (ls.running ? 'INIT' : 'READY')) + '</span>' +
        '</div>' +
        '<div class="qa-live-canvas">' +
          '<div class="qa-live-wf-row"><div class="qa-live-wf-block"></div><div class="qa-live-wf-block"></div><div class="qa-live-wf-block"></div></div>' +
          '<div class="qa-live-wf-main">' +
            '<div class="qa-live-wf-line" style="width:48%;"></div>' +
            '<div class="qa-live-wf-line" style="width:78%;"></div>' +
            '<div class="qa-live-wf-line" style="width:62%;"></div>' +
            '<div style="font-family:var(--font-mono);font-size:10.5px;color:#93C5FD;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(curStep ? curStep.targetLabel : (ls.phaseText || 'Preparing isolated execution session…')) + '</div>' +
          '</div>' +
          '<div class="qa-live-focus ' + fTone + '" style="left:' + sp.l + ';top:' + sp.t + ';width:' + sp.w + ';height:' + sp.h + ';"></div>' +
          '<div class="qa-live-cursor" style="left:' + cursorLeft + ';top:' + cursorTop + ';"></div>' +
        '</div>' +
      '</div>' +
      '<div class="qa-live-assert">' +
        '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">' + esc(curStep ? curStep.assertionText : (ls.digest ? ('Sealed SHA-256: ' + shortHash(ls.digest, 18) + '…') : (ls.phaseText || 'Dispatching checks against target…'))) + '</span>' +
        '<span class="qa-live-pill">' + esc(curStep ? (Math.round(Number(curStep.confidencePct || 98)) + '%') : (ls.sealed ? 'SEALED' : 'LIVE')) + '</span>' +
      '</div>';
  }

  const logRows = (ls.logs || []).slice(-18).map(function (entry) {
    return '<div class="qa-live-log-row">' +
      '<span class="qa-live-log-ts">' + esc(entry.ts) + '</span>' +
      '<span class="qa-live-log-tag ' + esc(entry.lvl || '') + '">' + esc(entry.tag) + '</span>' +
      '<span>' + esc(entry.msg) + '</span>' +
    '</div>';
  }).join('');

  const replayId = ls.journeyId || (activeJourney ? activeJourney.id : '');
  return '<div class="qa-live-theater" role="region" aria-label="Live QA Execution Stream">' +
    '<div class="qa-live-head">' +
      '<div class="qa-live-head-left">' +
        '<span class="qa-live-dot ' + dotCls + '"></span>' +
        '<span class="qa-live-status-lbl">' + esc(statusLbl) + '</span>' +
        '<span class="qa-live-pill accent">' + esc(modeMeta.code) + '</span>' +
        (ls.suiteLabel ? '<span class="qa-live-pill">' + esc(ls.suiteLabel) + '</span>' : '') +
        '<span class="qa-live-title">' + esc(ls.title || 'Live Automation Run') + '</span>' +
      '</div>' +
      '<div class="qa-live-head-right">' +
        '<span class="qa-live-pill tnum">' + esc(elapsedSec) + '</span>' +
        '<span class="qa-live-pill tnum">' + esc(curIdx + ' / ' + totalSteps) + '</span>' +
        (ls.sealed && replayId ? '<button type="button" class="qa-live-btn" data-action="qa-replay-live" data-id="' + esc(replayId) + '">▶ Replay</button>' : '') +
        '<button type="button" class="qa-live-btn" data-action="qa-close-live">Close</button>' +
      '</div>' +
    '</div>' +
    '<div class="qa-live-bar"><div class="qa-live-bar-fill ' + barCls + '" style="width:' + pct + '%;"></div></div>' +
    '<div class="qa-live-grid">' +
      '<div class="qa-live-stage">' + stageHtml + '</div>' +
      '<div class="qa-live-log" id="qa-live-log-body">' + (logRows || '<div class="qa-live-log-row"><span class="qa-live-log-ts">--:--</span><span class="qa-live-log-tag">INIT</span><span>Streaming telemetry ready…</span></div>') + '</div>' +
    '</div>' +
  '</div>';
}

/* ==================== 05 · QA BEHAVIOR STUDIO (FULL 8-TYPE MATRIX + LIVE STREAM) ==================== */

function renderQaStudio() {
  const canRun = can('execution:run');
  const d = state.qaDraft;
  const ctx = getProjectDomainContext();
  const isId = state.lang === 'id';
  const journeys = state.qaJourneys || [];
  const activeJourney = journeys.find(function (j) { return j.id === state.selectedQaJourneyId; }) || journeys[0] || null;
  const steps = activeJourney && Array.isArray(activeJourney.steps) ? activeJourney.steps : [];
  const stepIdx = Math.max(0, Math.min(state.selectedQaStepIndex || 0, Math.max(0, steps.length - 1)));
  const activeStep = steps[stepIdx] || null;
  const activeMode = d.behaviorMode || 'standard_journey';
  const authStrat = d.authStrategy || 'none';
  const safeAuthStrat = (authStrat === 'workspace_env' && !ctx.allowWorkspaceEnv) ? 'none' : authStrat;

  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const tplChipsHtml = (ctx.qaTemplates || []).map(function (tpl) {
    return '<button type="button" class="dtf-tpl-chip" data-action="qa-apply-tpl" data-tpl="' + esc(tpl.id) + '"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
      icon('zap', 11) + ' ' + esc(tpl.label) +
    '</button>';
  }).join('');

  const modePills =
    '<div class="qa-mode-bar" role="group" aria-label="' + esc(t('qa.modeLabel')) + '">' +
      QA_BEHAVIOR_MODES.map(function (m) {
        const isAct = activeMode === m.key;
        return '<button type="button" class="qa-mode-pill' + (isAct ? ' active' : '') + '" data-action="qa-select-mode" data-mode="' + esc(m.key) + '"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
          '<span>' + esc(t(m.labelKey)) + '</span>' +
        '</button>';
      }).join('') +
    '</div>';

  const presetOpts = Object.keys(QA_PROFILE_PRESETS).map(function (k) {
    const pr = QA_PROFILE_PRESETS[k];
    return '<option value="' + k + '"' + (d.profilePreset === k ? ' selected' : '') + '>' + esc(isId ? pr.labelId : pr.labelEn) + '</option>';
  }).join('');

  const reqOpts = '<option value="">— ' + esc(t('common.none')) + ' —</option>' +
    (state.requirements || []).map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (d.linkedRequirementId === r.id ? ' selected' : '') + '>' + esc(r.title + ' (v' + r.version + ')') + '</option>';
    }).join('');

  const authToggleBar =
    '<div class="dtf-seg-wrap">' +
      '<span class="dtf-seg-label">' + esc(isId ? 'Login:' : 'Login:') + '</span>' +
      '<div class="dtf-seg-group" role="group" aria-label="Login mode">' +
        '<button type="button" class="dtf-seg-btn' + (safeAuthStrat === 'none' ? ' active' : '') + '" data-action="qa-set-auth" data-auth="none">' + esc(isId ? 'Tanpa Login' : 'No Login') + '</button>' +
        '<button type="button" class="dtf-seg-btn' + (safeAuthStrat === 'form_login' ? ' active' : '') + '" data-action="qa-set-auth" data-auth="form_login">' + esc(isId ? 'Pakai Akun Tes' : 'With Test Account') + '</button>' +
        (ctx.allowWorkspaceEnv
          ? '<button type="button" class="dtf-seg-btn' + (safeAuthStrat === 'workspace_env' ? ' active' : '') + '" data-action="qa-set-auth" data-auth="workspace_env">' + icon('shieldCheck', 11) + ' ' + esc(isId ? 'Akun Pancaran Tersimpan' : 'Saved Pancaran Account') + '</button>'
          : '') +
      '</div>' +
    '</div>';

  const inlineAuthFields = safeAuthStrat === 'form_login'
    ? '<div class="qa-inline-auth">' +
        '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-user">' + esc(isId ? 'Username / User ID' : 'Username / User ID') + '</label><input id="qa-auth-user" class="form-input" autocomplete="off" value="' + esc(d.authUsername || '') + '" placeholder="qa.user@company.co.id" /></div>' +
        '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-pass">' + esc(isId ? 'Password (tidak disimpan)' : 'Password (never stored)') + '</label><input id="qa-auth-pass" type="password" class="form-input" autocomplete="new-password" value="' + esc(d.authPassword || '') + '" /></div>' +
        '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-role-tab">' + esc(isId ? 'Tab / Peran (opsional)' : 'Role Tab (optional)') + '</label><input id="qa-auth-role-tab" class="form-input" value="' + esc(d.authLoginAsRole || '') + '" placeholder="Internal / Admin" /></div>' +
      '</div>'
    : safeAuthStrat === 'workspace_env' && ctx.allowWorkspaceEnv
      ? '<div class="qa-saved-auth-pill">' +
          icon('shieldCheck', 14) +
          '<span>' + esc(isId ? 'Menggunakan akun Pancaran tersimpan (origin-locked test-mobo.env · Peran: ' + (d.authLoginAsRole || 'Pancaran') + ' · Kredensial tidak pernah disimpan di database).' : 'Using origin-locked saved Pancaran account (test-mobo.env · Role: ' + (d.authLoginAsRole || 'Pancaran') + ' · Zero database credential storage).') + '</span>' +
        '</div>'
      : safeAuthStrat === 'cookie_header'
        ? '<div class="qa-inline-auth" style="grid-template-columns:1fr;"><div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-cookie">' + esc(t('brownfield.authCookieLabel')) + '</label><input id="qa-auth-cookie" type="password" class="form-input mono" autocomplete="off" value="' + esc(d.authCookie || '') + '" placeholder="session=..." /></div></div>'
        : safeAuthStrat === 'bearer_token'
          ? '<div class="qa-inline-auth" style="grid-template-columns:1fr;"><div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-bearer">' + esc(t('brownfield.authBearerLabel')) + '</label><input id="qa-auth-bearer" type="password" class="form-input mono" autocomplete="off" value="' + esc(d.authBearer || '') + '" placeholder="eyJ..." /></div></div>'
          : '';

  const composerPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;">' + icon('mousePointer', 15) + ' ' + esc(t('qa.composerTitle')) + '</h2>' +
          '<span class="badge badge-slate mono" style="font-size:10px;">' + esc(ctx.badge) + '</span>' +
        '</div>' +
        (journeys.length > 0
          ? '<button type="button" class="btn btn-sm" data-action="qa-toggle-composer">' + icon('x', 12) + ' ' + esc(t('common.close')) + '</button>'
          : (!canRun ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="QA Engineer">' + esc(t('qa.switchRoleBtn')) + '</button>' : '')) +
      '</div>' +
      '<div class="panel-body">' +
        (!canRun ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">' + esc(t('qa.lockNotice')) + '</div></div>' : '') +
        '<div class="dtf-tpl-bar"><span class="dtf-tpl-label">' + esc(t('qa.presetCaseLabel')) + ':</span>' + tplChipsHtml + '</div>' +
        '<form id="form-run-qa">' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label" for="qa-target-url">' + esc(t('qa.targetUrlLabel')) + '</label><input id="qa-target-url" class="form-input mono" value="' + esc(d.targetUrl || ctx.defaultUrl) + '" placeholder="https://..." required' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group"><label class="form-label" for="qa-title">' + esc(t('qa.journeyTitleLabel')) + '</label><input id="qa-title" class="form-input" value="' + esc(d.title || ctx.defaultQaTitle) + '" placeholder="' + esc(ctx.defaultQaTitle) + '" required' + (canRun && !state.qaRunning ? '' : ' disabled') + ' /></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="qa-intent">' + esc(t('qa.intentLabel')) + '</label><textarea id="qa-intent" class="form-textarea" style="min-height:62px;" placeholder="' + esc(ctx.defaultQaPrompt) + '" required' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' + esc(d.intentPrompt || ctx.defaultQaPrompt) + '</textarea></div>' +
          '<div class="qa-run-row">' +
            authToggleBar +
            '<button type="submit" class="btn btn-primary"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
              icon(state.qaRunning ? 'refresh' : 'play', 14, state.qaRunning ? 'spin' : '') + ' ' +
              esc(state.qaRunning ? t('qa.runningBtn') : t('qa.runBtn')) +
            '</button>' +
          '</div>' +
          inlineAuthFields +
          '<details class="dtf-adv-box">' +
            '<summary>' + icon('sliders', 12) + ' ' + esc(isId ? 'Opsi Lanjutan (Opsional) — Gaya Uji, Perangkat, API & Selektor' : 'Advanced Test Options (Optional) — Test Style, Device & Selectors') + '</summary>' +
            '<div class="dtf-adv-body">' +
              '<div style="margin-bottom:8px;"><div class="form-label" style="margin-bottom:6px;">' + esc(t('qa.modeLabel')) + '</div>' + modePills + '</div>' +
              '<div class="form-row-3" style="margin-bottom:10px;">' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-auth-strategy">' + esc(isId ? 'Strategi Autentikasi' : 'Auth Strategy') + '</label>' +
                  '<select id="qa-auth-strategy" class="form-select"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' +
                    '<option value="none"' + (safeAuthStrat === 'none' ? ' selected' : '') + '>' + esc(isId ? 'Tanpa Login (Publik)' : 'No Login (Public)') + '</option>' +
                    (ctx.allowWorkspaceEnv ? '<option value="workspace_env"' + (safeAuthStrat === 'workspace_env' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyWorkspaceEnv')) + '</option>' : '') +
                    '<option value="form_login"' + (safeAuthStrat === 'form_login' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyForm')) + '</option>' +
                    '<option value="cookie_header"' + (safeAuthStrat === 'cookie_header' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyCookie')) + '</option>' +
                    '<option value="bearer_token"' + (safeAuthStrat === 'bearer_token' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyBearer')) + '</option>' +
                  '</select></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-max-pages">' + esc(t('brownfield.authMaxPagesLabel')) + '</label><input id="qa-max-pages" type="number" min="1" max="60" class="form-input mono tnum" value="' + esc(d.maxPagesToExplore || 6) + '" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-req-id">' + esc(t('qa.linkedReqLabel')) + '</label><select id="qa-req-id" class="form-select">' + reqOpts + '</select></div>' +
              '</div>' +
              '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<label class="bf-auth-check"><input type="checkbox" id="qa-deep-crawl"' + (d.enableDeepBrowserCrawl ? ' checked' : '') + ' /><span>' + esc(t('brownfield.authDeepCrawlLabel')) + '</span></label>' +
                '<label class="bf-auth-check"><input type="checkbox" id="qa-rea-loop"' + (d.enableReaExploration !== false ? ' checked' : '') + ' /><span>' + esc(t('brownfield.authReaLoopLabel')) + '</span></label>' +
              '</div>' +
              '<div class="qa-profile-bar" style="margin-bottom:10px;">' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-preset">' + esc(t('qa.presetLabel')) + '</label><select id="qa-preset" class="form-select">' + presetOpts + '</select></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-wpm">WPM</label><input id="qa-wpm" class="form-input mono tnum" type="number" min="20" max="120" value="' + esc(d.typingWpm) + '" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-dwell-min">Dwell Min (ms)</label><input id="qa-dwell-min" class="form-input mono tnum" type="number" min="100" max="5000" value="' + esc(d.dwellMsMin) + '" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-dwell-max">Dwell Max (ms)</label><input id="qa-dwell-max" class="form-input mono tnum" type="number" min="100" max="8000" value="' + esc(d.dwellMsMax) + '" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-viewport">Viewport</label><select id="qa-viewport" class="form-select mono">' +
                  ['1440x900', '1280x800', '1920x1080', '390x844'].map(function (vp) { return '<option value="' + vp + '"' + (d.viewport === vp ? ' selected' : '') + '>' + vp + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-network">Network</label><select id="qa-network" class="form-select mono">' +
                  ['fiber_apac', 'corp_vpn', 'mobile_4g_id'].map(function (nw) { return '<option value="' + nw + '"' + (d.networkProfile === nw ? ' selected' : '') + '>' + nw + '</option>'; }).join('') +
                '</select></div>' +
              '</div>' +
              '<div class="form-group" style="margin:0;"><label class="form-label" for="qa-dom-snippet">' + esc(t('qa.domSnippetLabel')) + '</label>' +
                '<textarea id="qa-dom-snippet" class="form-textarea code-input" style="min-height:60px;" placeholder="' + esc(t('qa.domSnippetPlaceholder')) + '">' + esc(d.observedDomSnippet || '') + '</textarea></div>' +
            '</div>' +
          '</details>' +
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

  const qaLauncher = !state.qaComposerOpen
    ? '<div class="dtf-compact-bar">' +
        '<div class="dtf-compact-left">' +
          '<span class="badge badge-accent">' + esc(ctx.badge) + '</span>' +
          '<span style="font-size:12.5px;color:var(--text-secondary);font-weight:500;">' + esc(isId ? 'Template cepat:' : 'Quick start:') + '</span>' +
          tplChipsHtml +
        '</div>' +
        '<div class="dtf-compact-actions">' +
          '<button type="button" class="btn btn-sm" data-action="download-qa-full-suite" title="Download combined Playwright suite">' + icon('download', 12) + ' ' + esc(isId ? 'Unduh Suite (.spec.ts)' : 'Export Suite') + '</button>' +
          '<button type="button" class="btn btn-sm" data-action="qa-run-full-suite"' + (canRun && !state.qaRunning ? '' : ' disabled') + '>' + icon(state.qaSuiteProgress && !state.qaSuiteProgress.done ? 'refresh' : 'zap', 12, state.qaSuiteProgress && !state.qaSuiteProgress.done ? 'spin' : '') + ' ' + esc(state.qaSuiteProgress && !state.qaSuiteProgress.done ? (state.qaSuiteProgress.current + '/' + state.qaSuiteProgress.total + ' ' + state.qaSuiteProgress.label) : (isId ? 'Jalankan Suite 6-Jenis' : 'Run Full 6-Type Suite')) + '</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="qa-toggle-composer"' + (canRun ? '' : ' disabled') + '>' + icon('plus', 12) + ' ' + esc(isId ? 'Buat Tes Baru' : 'New Test') + '</button>' +
        '</div>' +
      '</div>'
    : composerPanel;

  const qaSuiteProgHtml = state.qaSuiteProgress && !state.qaSuiteProgress.done
    ? '<div class="qa-suite-progress" role="status">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;">' +
          '<strong>' + icon('refresh', 13, 'spin') + ' ' + esc(isId ? 'Menjalankan Full 6-Type QA Suite: ' : 'Running Full 6-Type QA Automation Suite: ') + esc(state.qaSuiteProgress.label) + '</strong>' +
          '<span class="mono tnum">' + esc(state.qaSuiteProgress.current) + ' / ' + esc(state.qaSuiteProgress.total) + '</span>' +
        '</div>' +
        '<div class="meter-track" style="height:6px;margin:6px 0 0;"><div class="meter-fill" style="width:' + Math.round((state.qaSuiteProgress.current / Math.max(1, state.qaSuiteProgress.total)) * 100) + '%;"></div></div>' +
      '</div>'
    : '';

  const qaLiveHtml = renderQaLiveStreamTheater(activeJourney);

  const qaPassedRuns = journeys.filter(function (j) { return j.status !== 'failed'; }).length;
  const qaPassRate = journeys.length > 0 ? Math.round((qaPassedRuns / journeys.length) * 100) : 0;
  const qaHealedSum = journeys.reduce(function (acc, j) { return acc + Number(j.selfHealedCount || 0); }, 0);
  const qaBugsSum = journeys.reduce(function (acc, j) {
    return acc + (j.forensics && Array.isArray(j.forensics.anomalies) ? j.forensics.anomalies.length : (j.status === 'failed' ? 1 : 0));
  }, 0);
  const qaSuiteKpis =
    '<div class="qa-suite-kpis">' +
      '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(isId ? 'Total Run Otomatis' : 'Automated Runs') + '</div><div class="kpi-value tnum">' + journeys.length + '</div><div class="kpi-sub">' + esc(isId ? 'Skenario aktif di proyek' : 'Active project scenarios') + '</div></div>' +
      '<div class="kpi-card kpi-compact ' + (qaPassRate >= 80 ? 'kpi-ok' : 'kpi-warn') + '"><div class="kpi-label">' + esc(isId ? 'Tingkat Kelulusan' : 'Suite Pass Rate') + '</div><div class="kpi-value tnum ' + (qaPassRate >= 80 ? 'kpi-ok-text' : 'kpi-warn-text') + '">' + qaPassRate + '%</div><div class="kpi-sub">' + qaPassedRuns + ' / ' + journeys.length + ' ' + esc(isId ? 'lulus / healed' : 'passed / healed') + '</div></div>' +
      '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(isId ? 'Selektor Auto-Healed' : 'Auto-Healed Selectors') + '</div><div class="kpi-value tnum">' + qaHealedSum + '</div><div class="kpi-sub">' + esc(isId ? 'Pemulihan lokator 4-strategi' : '4-strategy locator recovery') + '</div></div>' +
      '<div class="kpi-card kpi-compact ' + (qaBugsSum > 0 ? 'kpi-err' : 'kpi-ok') + '"><div class="kpi-label">' + esc(isId ? 'Bug / Anomali' : 'Bugs Caught') + '</div><div class="kpi-value tnum ' + (qaBugsSum > 0 ? 'kpi-err-text' : 'kpi-ok-text') + '">' + qaBugsSum + '</div><div class="kpi-sub">' + esc(isId ? 'Siap eskalasi ke Red Team' : 'Ready to escalate to RT') + '</div></div>' +
    '</div>';

  const qaModeFilter = state.qaModeFilter || 'all';
  const filteredJourneys = qaModeFilter === 'all'
    ? journeys
    : journeys.filter(function (j) { return (j.behaviorMode || 'standard_journey') === qaModeFilter; });
  const qaTypeStrip =
    '<div class="qa-type-strip" role="group" aria-label="Filter QA automation types">' +
      '<button type="button" class="qa-type-chip' + (qaModeFilter === 'all' ? ' active' : '') + '" data-action="qa-filter-mode" data-mode="all">' +
        '<span>' + esc(isId ? 'Semua Jenis' : 'All Types') + '</span><span class="qa-chip-cnt">' + journeys.length + '</span>' +
      '</button>' +
      QA_BEHAVIOR_MODES.map(function (m) {
        const cnt = journeys.filter(function (j) { return (j.behaviorMode || 'standard_journey') === m.key; }).length;
        return '<button type="button" class="qa-type-chip' + (qaModeFilter === m.key ? ' active' : '') + '" data-action="qa-filter-mode" data-mode="' + esc(m.key) + '">' +
          '<span>' + esc(m.code) + '</span><span class="qa-chip-cnt">' + cnt + '</span>' +
        '</button>';
      }).join('') +
    '</div>';
  const qaRunsPg = paginateItems('qa_runs', filteredJourneys, 5, function (j, q) {
    return (j.title + ' ' + j.targetUrl + ' ' + (j.behaviorMode || '') + ' ' + j.status).toLowerCase().indexOf(q) !== -1;
  });
  const journeyStrip =
    '<div class="panel">' +
      '<div class="dtf-table-toolbar">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;">' + icon('activity', 14) + ' ' + esc(isId ? 'Riwayat Pengujian' : 'Test Runs') + '</h2>' +
          '<span class="badge badge-slate mono tnum">' + filteredJourneys.length + ' / ' + journeys.length + '</span>' +
        '</div>' +
        renderPagerSearch('qa_runs', qaRunsPg.search, isId ? 'Cari pengujian…' : 'Filter tests…') +
      '</div>' +
      qaTypeStrip +
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(isId ? 'Skenario & Website' : 'Test Scenario & URL') + '</th>' +
        '<th>' + esc(isId ? 'Gaya Uji' : 'Test Style') + '</th>' +
        '<th>' + esc(isId ? 'Hasil' : 'Result') + '</th>' +
        '<th>' + esc(isId ? 'Langkah' : 'Steps') + '</th>' +
        '<th>' + esc(isId ? 'Durasi' : 'Time') + '</th>' +
        '<th>' + esc(isId ? 'Bug' : 'Bugs') + '</th>' +
      '</tr></thead><tbody>' +
        qaRunsPg.slice.map(function (j) {
          const isAct = activeJourney && j.id === activeJourney.id;
          const mm = qaModeMeta(j.behaviorMode || 'standard_journey');
          const anCount = j.forensics && Array.isArray(j.forensics.anomalies) ? j.forensics.anomalies.length : 0;
          const stLen = Array.isArray(j.steps) ? j.steps.length : 0;
          return '<tr class="clickable' + (isAct ? ' row-active-bf' : '') + '" data-action="select-qa-journey" data-id="' + esc(j.id) + '">' +
            '<td><div class="cell-title">' + esc(j.title) + '</div><div class="cell-sub mono">' + esc(String(j.targetUrl || '').slice(0, 72)) + '</div></td>' +
            '<td><span class="badge badge-slate">' + esc(t(mm.labelKey)) + '</span></td>' +
            '<td>' + qaHumanResultBadge(j.status, j.selfHealedCount) + '</td>' +
            '<td class="mono tnum">' + stLen + '</td>' +
            '<td class="mono tnum">' + esc(fmtDurationHuman(j.durationMs)) + '</td>' +
            '<td class="mono tnum">' + (anCount > 0 ? '<span class="badge badge-err">' + anCount + '</span>' : '<span class="faint">0</span>') + '</td>' +
          '</tr>';
        }).join('') +
      '</tbody></table></div>' +
      renderPaginationBar('qa_runs', qaRunsPg, [5, 10, 20]) +
    '</div>';

  // Unified Testaccino-Style Active Test Report Card
  const fx = activeJourney.forensics || null;
  const activeModeMeta = qaModeMeta(activeJourney.behaviorMode || 'standard_journey');
  const anomalies = fx && Array.isArray(fx.anomalies) ? fx.anomalies : [];
  const domScore = fx && typeof fx.domTestabilityScore === 'number' ? Math.round(fx.domTestabilityScore) : Math.round(Number(activeJourney.confidencePct || 0));
  const fallbackStepLoad = steps[0] && steps[0].durationMs
    ? Number(steps[0].durationMs)
    : Math.round(Number(activeJourney.durationMs || 0) / Math.max(1, steps.length));
  const lcpHuman = fx && fx.lcpMs !== undefined
    ? fmtDurationHuman(fx.lcpMs)
    : (fallbackStepLoad > 0 ? fmtDurationHuman(fallbackStepLoad) : '—');
  const clsText = fx && fx.clsScore !== undefined ? Number(fx.clsScore).toFixed(2) : '—';
  const inpHuman = fx && fx.inpMs !== undefined ? fmtDurationHuman(fx.inpMs) : '—';
  const cErr = fx && fx.consoleErrorsCount !== undefined ? Number(fx.consoleErrorsCount) : 0;
  const nErr = fx && fx.networkFailuresCount !== undefined ? Number(fx.networkFailuresCount) : 0;
  const aErr = fx && fx.a11yViolationsCount !== undefined ? Number(fx.a11yViolationsCount) : 0;
  const passedStepsCount = steps.filter(function (s) { return s.status !== 'failed'; }).length;
  const healedTotal = Number(activeJourney.selfHealedCount || 0);
  const reportTab = state.qaReportTab || 'steps';

  const reportHeader =
    '<div class="qa-report-head">' +
      '<div style="min-width:0;flex:1;">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;font-size:15px;">' + esc(activeJourney.title) + '</h2>' +
          qaHumanResultBadge(activeJourney.status, healedTotal) +
          '<span class="badge badge-slate">' + esc(t(activeModeMeta.labelKey)) + '</span>' +
        '</div>' +
        '<div class="cell-sub mono" style="margin-top:4px;">' + esc(activeJourney.targetUrl) + '</div>' +
      '</div>' +
      '<div class="qa-report-stats">' +
        '<div class="qa-mini-stat"><span>' + esc(isId ? 'Langkah Lulus' : 'Steps Passed') + '</span><strong class="mono tnum">' + passedStepsCount + '/' + steps.length + '</strong></div>' +
        '<div class="qa-mini-stat"><span>' + esc(isId ? 'Kecepatan' : 'Load Speed') + '</span><strong class="mono tnum">' + esc(lcpHuman) + '</strong></div>' +
        '<div class="qa-mini-stat"><span>' + esc(isId ? 'Auto-Healed' : 'Auto-Healed') + '</span><strong class="mono tnum">' + healedTotal + '</strong></div>' +
        '<div class="qa-mini-stat"><span>' + esc(isId ? 'Bug' : 'Bugs') + '</span><strong class="mono tnum" style="color:' + (anomalies.length > 0 ? 'var(--err-text)' : 'var(--ok-text)') + ';">' + anomalies.length + '</strong></div>' +
        '<button type="button" class="btn btn-sm" data-action="qa-replay-live" data-id="' + esc(activeJourney.id) + '" title="Replay steps inside Live Execution Stream">▶ ' + esc(isId ? 'Live Stream' : 'Live Replay') + '</button>' +
        (fx && fx.loadMetrics ? '<button type="button" class="btn btn-sm" data-action="download-qa-k6" data-id="' + esc(activeJourney.id) + '" title="Download Grafana k6 load test script">' + icon('download', 12) + ' .k6.js</button>' : '') +
        '<button type="button" class="btn btn-sm" data-action="download-qa-spec" data-id="' + esc(activeJourney.id) + '">' + icon('download', 12) + ' .spec.ts</button>' +
        (anomalies.length > 0 || activeJourney.status === 'failed'
          ? '<button type="button" class="btn btn-sm btn-primary" data-action="qa-escalate" data-id="' + esc(activeJourney.id) + '"' + (canRun && !state.qaEscalating ? '' : ' disabled') + '>' +
              icon(state.qaEscalating ? 'refresh' : 'shieldAlert', 12, state.qaEscalating ? 'spin' : '') + ' ' +
              esc(state.qaEscalating ? t('qa.escalatingBtn') : t('qa.escalateBtn')) +
            '</button>'
          : '') +
      '</div>' +
    '</div>';

  const reportTabs =
    '<div class="sub-tabs" role="tablist">' +
      [
        { key: 'steps', label: (isId ? 'Putar Ulang Langkah' : 'Step-by-Step Replay') + ' (' + steps.length + ')' },
        { key: 'health', label: (isId ? 'Bug & Kesehatan Halaman' : 'Bugs & Page Health') + ' (' + anomalies.length + ')' },
        { key: 'code', label: isId ? 'Kode Playwright & Selektor' : 'Playwright Code & Selectors' },
      ].map(function (tb) {
        return '<button type="button" role="tab" aria-selected="' + (reportTab === tb.key) + '" class="sub-tab' + (reportTab === tb.key ? ' active' : '') + '" data-action="qa-report-tab" data-tab="' + tb.key + '">' + esc(tb.label) + '</button>';
      }).join('') +
    '</div>';

  let reportBody = '';
  if (reportTab === 'steps') {
    const stepsPg = paginateItems('qa_steps', steps, 8, null);
    const stepPageOffset = (stepsPg.page - 1) * stepsPg.pageSize;
    const netCall = activeStep && activeStep.networkCall ? String(activeStep.networkCall) : '';
    const conSig = activeStep && activeStep.consoleSignal ? String(activeStep.consoleSignal) : '';
    const netErrTone = /\\b(4\\d\\d|5\\d\\d|timeout|abort|fail|sqlstate|dup)/i.test(netCall);
    const conErrTone = !/^\\s*0\\b/i.test(conSig) && !/\\b0\\s+(transport|console|runtime|schema|header|error)/i.test(conSig) && /error|exception|uncaught|trap|fail|csp|cors|breach|drift/i.test(conSig);
    const confPct = activeStep ? Math.round(Number(activeStep.confidencePct || 0)) : 0;
    const vpText = activeJourney.personaProfile ? activeJourney.personaProfile.viewport : '1440x900';
    const ctaExtraCls = activeStep
      ? (activeStep.actionType === 'keyboard_tab'
          ? ' focused'
          : activeStep.actionType === 'double_click_race'
            ? ' raced'
            : (activeStep.actionType === 'click' || activeStep.actionType === 'hover')
              ? ' targeted'
              : '')
      : '';
    const replayOverlay = activeStep
      ? (activeStep.actionType === 'click'
          ? '<div class="qa-click-pulse" aria-hidden="true"><span></span></div>'
          : activeStep.actionType === 'type_human'
            ? '<div class="qa-typing-bar mono">' + esc(activeStep.targetLabel) + '<span class="qa-cursor">|</span></div>'
            : activeStep.actionType === 'wait_dwell'
              ? '<div class="qa-dwell-banner mono">' + icon('clock', 11) + ' ' + esc(fmtDurationHuman(activeStep.humanWaitMs)) + '</div>'
              : activeStep.actionType === 'assert_visual'
                ? '<div class="qa-assert-badge">' + icon('verify', 12) + ' ' + esc(activeStep.assertionText) + '</div>'
                : '')
      : '';

    const leftList =
      '<div class="qa-steps-col">' +
        '<div class="qa-steps-list">' +
          stepsPg.slice.map(function (st, localIdx) {
            const idx = stepPageOffset + localIdx;
            const isSel = idx === stepIdx;
            const isFailed = st.status === 'failed';
            const isHealed = !isFailed && (st.status === 'healed' || Boolean(st.healedFromSelector));
            const iconBadge = isFailed
              ? '<span class="qa-dot err">✕</span>'
              : isHealed
                ? '<span class="qa-dot warn">⚡</span>'
                : '<span class="qa-dot ok">✓</span>';
            return '<button type="button" class="qa-step-row' + (isSel ? ' active' : '') + (isFailed ? ' is-failed' : isHealed ? ' is-healed' : '') + '" data-action="select-qa-step" data-idx="' + idx + '">' +
              iconBadge +
              '<div class="qa-step-row-main">' +
                '<div class="qa-step-row-title">' + esc(String(st.index || idx + 1) + '. ' + qaHumanActionVerb(st.actionType)) + '</div>' +
                '<div class="qa-step-row-sub">' + esc(st.targetLabel) + '</div>' +
              '</div>' +
              '<span class="mono faint tnum" style="font-size:10.5px;flex-shrink:0;">' + esc(fmtDurationHuman(st.durationMs)) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        (steps.length > 8 ? renderPaginationBar('qa_steps', stepsPg, [8, 16, 32]) : '') +
      '</div>';

    const rightDetail = !activeStep
      ? '<div class="empty-state">Select a step to inspect details.</div>'
      : '<div class="qa-step-detail">' +
          '<div class="qa-replay-screen">' +
            '<div class="qa-replay-chrome">' +
              '<div class="qa-chrome-dots"><span></span><span></span><span></span></div>' +
              '<div class="qa-chrome-url mono">' + esc(activeJourney.targetUrl) + '</div>' +
              '<span class="mono faint" style="font-size:10px;">' + esc(vpText) + '</span>' +
            '</div>' +
            '<div class="qa-wireframe">' +
              '<div class="qa-wf-nav"></div>' +
              '<div class="qa-wf-body">' +
                '<div class="qa-wf-sidebar"></div>' +
                '<div class="qa-wf-main">' +
                  '<div class="qa-wf-row-kpi"><span></span><span></span><span></span></div>' +
                  '<div class="qa-wf-card">' +
                    renderQaReplaySvgOverlay(activeStep) +
                    '<div class="qa-wf-line w60"></div>' +
                    '<div class="qa-wf-line w85"></div>' +
                    '<div class="qa-wf-cta' + ctaExtraCls + '">' + esc(activeStep.targetLabel) + '</div>' +
                    replayOverlay +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="qa-step-explain">' +
            '<div class="callout ' + (activeStep.status === 'failed' ? 'callout-err' : 'callout-ok') + '" style="margin:0;">' +
              icon(activeStep.status === 'failed' ? 'alert' : 'verify', 14) +
              '<div class="callout-body"><strong>' + esc(isId ? 'Hasil Langkah ' + (activeStep.index || stepIdx + 1) : 'Step ' + (activeStep.index || stepIdx + 1) + ' Result') + '</strong><div>' + esc(activeStep.assertionText) + '</div></div>' +
            '</div>' +
            (activeStep.healedFromSelector
              ? '<div class="qa-heal-note"><strong>' + icon('zap', 12) + ' ' + esc(isId ? 'Selektor Diperbaiki Otomatis:' : 'Auto-Healed Selector:') + '</strong> ' +
                  esc(isId ? 'Selektor lama' : 'Old selector') + ' <code class="mono">' + esc(activeStep.healedFromSelector) + '</code> → ' +
                  esc(isId ? 'berhasil cocok ke' : 'matched') + ' <code class="mono">' + esc(activeStep.semanticSelector) + '</code> (' + confPct + '%)</div>'
              : '<div class="qa-match-note">' + icon('verify', 12) + ' <strong>' + esc(isId ? 'Elemen Ditemukan:' : 'Element Matched:') + '</strong> <code class="mono">' + esc(activeStep.semanticSelector) + '</code> (' + confPct + '% ' + esc(isId ? 'keyakinan' : 'confidence') + ')</div>') +
            '<div class="qa-trap-footer mono" style="padding-top:0;margin-top:0;">' +
              '<div class="qa-trap-line' + (netErrTone ? ' err' : '') + '"><span class="qa-trap-tag">' + esc(t('qa.networkTrapLabel')) + '</span><span>' + esc(netCall || (isId ? 'Aman (tidak ada request gagal)' : 'Clean (no failed requests)')) + '</span></div>' +
              '<div class="qa-trap-line' + (conErrTone ? ' err' : '') + '"><span class="qa-trap-tag">' + esc(t('qa.consoleTrapLabel')) + '</span><span>' + esc(conSig || (isId ? '0 error konsol' : '0 console errors')) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';

    reportBody = '<div class="qa-split-replay">' + leftList + rightDetail + '</div>';
  } else if (reportTab === 'health') {
    const healthGrid =
      '<div class="qa-health-grid">' +
        '<div class="qa-tel-tile"><div class="qa-tel-label">' + esc(t('qa.vitalsLabel')) + '</div><div class="qa-tel-value mono tnum">' + esc(lcpHuman) + ' · ' + esc(clsText) + ' · ' + esc(inpHuman) + '</div><div class="qa-tel-sub">Core Web Vitals</div></div>' +
        '<div class="qa-tel-tile"><div class="qa-tel-label">' + esc(t('qa.testabilityLabel')) + '</div><div class="qa-tel-value mono tnum">' + esc(domScore) + '/100</div><div class="meter-track" style="height:4px;margin:0;"><div class="meter-fill' + (domScore >= 80 ? '' : domScore >= 55 ? ' warn' : ' err') + '" style="width:' + Math.min(100, Math.max(0, domScore)) + '%;"></div></div></div>' +
        '<div class="qa-tel-tile"><div class="qa-tel-label">' + esc(t('qa.trapsLabel')) + '</div><div class="qa-tel-value mono tnum">' + cErr + ' console · ' + nErr + ' API</div><div class="qa-tel-sub">' + esc(cErr + nErr === 0 ? (isId ? 'Tidak ada error runtime' : 'Zero runtime errors') : (isId ? 'Perlu diperiksa' : 'Needs attention')) + '</div></div>' +
        '<div class="qa-tel-tile"><div class="qa-tel-label">Accessibility (WCAG)</div><div class="qa-tel-value mono tnum">' + aErr + ' ' + esc(isId ? 'isu' : 'issues') + '</div><div class="qa-tel-sub">' + esc(aErr === 0 ? (isId ? 'Keyboard & label aman' : 'Keyboard & labels clean') : (isId ? 'Cek fokus & ARIA' : 'Check focus & ARIA')) + '</div></div>' +
      '</div>';

    const bugsList = anomalies.length === 0
      ? '<div class="callout callout-ok" style="margin:0;">' + icon('checkCircle', 16) + '<div class="callout-body"><strong>' + esc(isId ? 'Semua pemeriksaan sehat — 0 bug terdeteksi' : 'All checks healthy — 0 bugs detected') + '</strong><div>' + esc(isId ? 'Pengujian selesai tanpa error konsol, API gagal, atau masalah klik ganda.' : 'This test completed with zero console errors, failed APIs, or race-condition defects.') + '</div></div></div>'
      : '<div style="display:flex;flex-direction:column;gap:8px;">' +
          anomalies.map(function (an) {
            const sev = String(an.severity || 'medium').toLowerCase();
            const sevCls = (sev === 'critical' || sev === 'high') ? 'badge-err' : sev === 'medium' ? 'badge-warn' : 'badge-info';
            return '<div class="qa-anomaly-card sev-' + esc(sev) + '">' +
              '<div class="qa-anomaly-head">' +
                '<span class="badge ' + sevCls + ' mono" style="font-size:9.5px;padding:1px 5px;">' + esc(sev.toUpperCase()) + '</span>' +
                '<span class="mono faint" style="font-size:10px;">' + esc((an.code ? an.code + ' · ' : '') + humanizeEnum(an.category || 'runtime')) + '</span>' +
              '</div>' +
              '<div class="qa-anomaly-title">' + esc(an.title) + '</div>' +
              '<div class="qa-anomaly-detail">' + esc(an.detail) + '</div>' +
              (an.remediation ? '<div class="qa-anomaly-fix"><strong>' + esc(isId ? 'Saran Perbaikan:' : 'Recommended Fix:') + '</strong> ' + esc(an.remediation) + '</div>' : '') +
            '</div>';
          }).join('') +
        '</div>';

    reportBody = '<div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">' + healthGrid + bugsList + '</div>';
  } else {
    const candidates = activeStep && Array.isArray(activeStep.locatorCandidates) ? activeStep.locatorCandidates : [];
    const locBlock = candidates.length > 0
      ? '<div class="qa-matrix-list">' +
          candidates.map(function (c) {
            const cPct = Math.round(Number(c.confidencePct || 0));
            const isSelCand = String(c.status || '').toLowerCase() === 'selected';
            return '<div class="qa-matrix-row' + (isSelCand ? ' is-selected' : '') + '">' +
              '<div class="qa-matrix-head"><span class="qa-matrix-strat">' + esc(qaLocatorStrategyLabel(c.strategy)) + '</span>' + qaLocatorStatusBadge(c.status) + '</div>' +
              '<div class="qa-matrix-expr mono">' + esc(c.expression) + '</div>' +
              '<div class="qa-matrix-bar-row"><div class="meter-track"><div class="meter-fill' + (cPct >= 85 ? '' : cPct >= 60 ? ' warn' : ' err') + '" style="width:' + Math.min(100, Math.max(0, cPct)) + '%;"></div></div><span class="mono tnum" style="font-size:10.5px;font-weight:700;min-width:34px;text-align:right;">' + cPct + '%</span></div>' +
            '</div>';
          }).join('') +
        '</div>'
      : '<div class="qa-diff-box"><div class="qa-diff-label">Active Playwright Locator</div><div class="qa-diff-new mono">' + esc(activeStep ? activeStep.semanticSelector : '—') + '</div></div>';

    reportBody =
      '<div class="panel-body">' +
        '<div class="qa-code-split">' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
              '<strong style="font-size:12.5px;">' + esc(t('qa.locatorMatrixTitle')) + ' (Step ' + esc(activeStep ? (activeStep.index || stepIdx + 1) : 1) + ')</strong>' +
              '<button type="button" class="hash-link" data-copy="' + esc(activeJourney.evidenceDigest) + '">SHA-256: ' + esc(shortHash(activeJourney.evidenceDigest, 10)) + '… ' + icon('copy', 10) + '</button>' +
            '</div>' +
            locBlock +
          '</div>' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
              '<strong style="font-size:12.5px;">Playwright Test Code (.spec.ts)</strong>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="btn btn-sm" data-copy="' + esc(activeJourney.playwrightSpec) + '">' + icon('copy', 12) + ' ' + esc(t('common.copy')) + '</button>' +
                '<button type="button" class="btn btn-sm btn-primary" data-action="download-qa-spec" data-id="' + esc(activeJourney.id) + '">' + icon('download', 12) + ' .spec.ts</button>' +
              '</div>' +
            '</div>' +
            '<pre class="telemetry-console qa-spec-code" style="border-radius:var(--radius-sm);border:1px solid var(--border);"><code>' + esc(activeJourney.playwrightSpec) + '</code></pre>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  const loadPanel = fx && fx.loadMetrics
    ? (function () {
        const lm = fx.loadMetrics;
        const kindBadge = lm.executionKind === 'measured_loopback_probe'
          ? '<span class="badge badge-ok">Measured Loopback Probe</span>'
          : '<span class="badge badge-info">Modeled SLO Profile · k6 Ready</span>';
        return '<div class="qa-load-panel">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<strong style="font-size:13px;">' + esc(isId ? 'Profil Beban & Performa (VU Ramp · RPS · p50/p95/p99)' : 'Load & Performance Telemetry (VU Ramp · RPS · p50/p95/p99)') + '</strong>' +
              kindBadge +
              '<span class="badge ' + (lm.sloPassed ? 'badge-ok' : 'badge-err') + '">' + esc(lm.sloPassed ? 'SLO PASSED' : 'SLO BREACHED') + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="download-qa-k6" data-id="' + esc(activeJourney.id) + '">' + icon('download', 12) + ' Export Grafana .k6.js</button>' +
          '</div>' +
          '<div class="qa-load-kpis">' +
            '<div class="qa-load-kpi"><div class="qa-load-kpi-lbl">Peak VUs</div><div class="qa-load-kpi-val tnum">' + esc(lm.peakVirtualUsers) + '</div><div class="qa-load-kpi-sub">' + esc(lm.totalRequests) + ' total reqs</div></div>' +
            '<div class="qa-load-kpi"><div class="qa-load-kpi-lbl">Peak / Avg RPS</div><div class="qa-load-kpi-val tnum">' + esc(lm.peakRps) + '</div><div class="qa-load-kpi-sub">avg ' + esc(lm.avgRps) + ' req/s</div></div>' +
            '<div class="qa-load-kpi"><div class="qa-load-kpi-lbl">p50 / p95 / p99</div><div class="qa-load-kpi-val tnum" style="font-size:14px;">' + esc(lm.p50Ms + ' / ' + lm.p95Ms + ' / ' + lm.p99Ms + 'ms') + '</div><div class="qa-load-kpi-sub">target p95 &lt; ' + esc(lm.sloTargetP95Ms) + 'ms</div></div>' +
            '<div class="qa-load-kpi"><div class="qa-load-kpi-lbl">Error Rate</div><div class="qa-load-kpi-val tnum" style="color:' + (lm.errorRatePct >= 1 ? 'var(--err-text)' : 'var(--ok-text)') + ';">' + esc(lm.errorRatePct) + '%</div><div class="qa-load-kpi-sub">budget &lt; 1.0%</div></div>' +
            '<div class="qa-load-kpi"><div class="qa-load-kpi-lbl">Apdex Score</div><div class="qa-load-kpi-val tnum">' + esc(Number(lm.apdexScore).toFixed(2)) + '</div><div class="qa-load-kpi-sub">' + esc(lm.sloPassed ? 'Healthy throughput' : 'Needs tuning') + '</div></div>' +
          '</div>' +
          renderQaLoadChartSvg(lm, null, false) +
        '</div>';
      })()
    : '';
  const reportCard = '<div class="panel">' + reportHeader + loadPanel + reportTabs + reportBody + '</div>';
  return renderPageHeader('qa', actions) + errBanner + qaLauncher + qaSuiteProgHtml + qaLiveHtml + qaSuiteKpis + journeyStrip + reportCard;
}

/* ==================== 06 · BROWNFIELD DISCOVERY (PROJECT-SCOPED & CLEAN) ==================== */

function renderBrownfield() {
  const canWrite = can('design:write') || can('requirement:write') || can('execution:run');
  const d = state.bfDraft;
  const ctx = getProjectDomainContext();
  const isId = state.lang === 'id';
  const list = state.bfDiscoveries || [];
  const active = list.find(function (x) { return x.id === state.selectedBfId; }) || list[0] || null;
  const sourceMode = state.bfSourceMode === 'paste' ? 'paste' : 'url';
  const bfAuthStrat = d.authStrategy || 'none';
  const safeBfAuth = (bfAuthStrat === 'workspace_env' && !ctx.allowWorkspaceEnv) ? 'none' : bfAuthStrat;

  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const bfTplChips = (ctx.bfTemplates || []).map(function (tpl) {
    return '<button type="button" class="dtf-tpl-chip" data-action="bf-apply-tpl" data-tpl="' + esc(tpl.id) + '">' +
      icon(tpl.sourceMode === 'paste' ? 'code' : 'globe', 11) + ' ' + esc(tpl.label) +
    '</button>';
  }).join('');

  const bfAuthToggle =
    '<div class="dtf-seg-wrap">' +
      '<span class="dtf-seg-label">' + esc(isId ? 'Akses:' : 'Access:') + '</span>' +
      '<div class="dtf-seg-group" role="group" aria-label="Scan access mode">' +
        '<button type="button" class="dtf-seg-btn' + (safeBfAuth === 'none' ? ' active' : '') + '" data-action="bf-set-auth" data-auth="none">' + esc(isId ? 'Scan Publik' : 'Public Scan') + '</button>' +
        '<button type="button" class="dtf-seg-btn' + (safeBfAuth === 'form_login' ? ' active' : '') + '" data-action="bf-set-auth" data-auth="form_login">' + esc(isId ? 'Login Akun' : 'Login with Account') + '</button>' +
        (ctx.allowWorkspaceEnv
          ? '<button type="button" class="dtf-seg-btn' + (safeBfAuth === 'workspace_env' ? ' active' : '') + '" data-action="bf-set-auth" data-auth="workspace_env">' + icon('shieldCheck', 11) + ' ' + esc(isId ? 'Akun Pancaran Tersimpan' : 'Saved Pancaran Account') + '</button>'
          : '') +
      '</div>' +
    '</div>';

  const bfInlineAuth = sourceMode === 'url'
    ? (safeBfAuth === 'form_login'
        ? '<div class="qa-inline-auth">' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-user">' + esc(t('brownfield.authUserLabel')) + '</label><input id="bf-auth-user" class="form-input" autocomplete="off" value="' + esc(d.authUsername || '') + '" placeholder="user@company.co.id" /></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-pass">' + esc(t('brownfield.authPassLabel')) + '</label><input id="bf-auth-pass" type="password" class="form-input" autocomplete="new-password" value="' + esc(d.authPassword || '') + '" /></div>' +
            '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-role-tab">' + esc(t('brownfield.authRoleTabLabel')) + '</label><input id="bf-auth-role-tab" class="form-input" value="' + esc(d.authLoginAsRole || '') + '" placeholder="Internal / Admin" /></div>' +
          '</div>'
        : safeBfAuth === 'workspace_env' && ctx.allowWorkspaceEnv
          ? '<div class="qa-saved-auth-pill">' +
              icon('shieldCheck', 14) +
              '<span>' + esc(isId ? 'Menggunakan akun Pancaran tersimpan (origin-locked test-mobo.env · Peran: ' + (d.authLoginAsRole || 'Pancaran') + ' · Tidak pernah disimpan di DB).' : 'Using origin-locked saved Pancaran account (test-mobo.env · Role: ' + (d.authLoginAsRole || 'Pancaran') + ' · Never stored in DB).') + '</span>' +
            '</div>'
          : safeBfAuth === 'cookie_header'
            ? '<div class="qa-inline-auth" style="grid-template-columns:1fr;"><div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-cookie">' + esc(t('brownfield.authCookieLabel')) + '</label><input id="bf-auth-cookie" type="password" class="form-input mono" autocomplete="off" value="' + esc(d.authCookie || '') + '" placeholder="session=abc; csrf=xyz" /></div></div>'
            : safeBfAuth === 'bearer_token'
              ? '<div class="qa-inline-auth" style="grid-template-columns:1fr;"><div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-bearer">' + esc(t('brownfield.authBearerLabel')) + '</label><input id="bf-auth-bearer" type="password" class="form-input mono" autocomplete="off" value="' + esc(d.authBearer || '') + '" placeholder="eyJ..." /></div></div>'
              : '')
    : '';

  const formPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;">' + icon('radar', 15) + ' ' + esc(t('brownfield.formTitle')) + '</h2>' +
          '<span class="badge badge-gold mono" style="font-size:10px;">SSRF GUARD</span>' +
        '</div>' +
        (list.length > 0
          ? '<button type="button" class="btn btn-sm" data-action="bf-toggle-composer">' + icon('x', 11) + ' ' + esc(t('common.close')) + '</button>'
          : '') +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="dtf-tpl-bar">' +
          '<div class="dtf-seg-group" role="group" aria-label="Scanner input mode">' +
            '<button type="button" class="dtf-seg-btn' + (sourceMode === 'url' ? ' active' : '') + '" data-action="bf-source-mode" data-mode="url">' + icon('globe', 11) + ' ' + esc(isId ? 'Scan URL Website Aktif' : 'Scan Live Website URL') + '</button>' +
            '<button type="button" class="dtf-seg-btn' + (sourceMode === 'paste' ? ' active' : '') + '" data-action="bf-source-mode" data-mode="paste">' + icon('code', 11) + ' ' + esc(isId ? 'Tempel HTML / HAR / OpenAPI' : 'Paste Legacy HTML / HAR / OpenAPI') + '</button>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;">' + bfTplChips + '</div>' +
        '</div>' +
        '<form id="form-run-brownfield">' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label" for="bf-url">' + esc(t('brownfield.urlLabel')) + '</label><input id="bf-url" class="form-input mono" value="' + esc(d.targetUrl || ctx.defaultBfUrl) + '" placeholder="https://..." required /></div>' +
            '<div class="form-group"><label class="form-label" for="bf-label">' + esc(t('brownfield.labelLabel')) + '</label><input id="bf-label" class="form-input" value="' + esc(d.targetLabel || ctx.defaultBfLabel) + '" placeholder="' + esc(ctx.defaultBfLabel) + '" required /></div>' +
          '</div>' +
          (sourceMode === 'paste'
            ? '<div class="form-group"><label class="form-label" for="bf-artifact-kind">' + esc(t('brownfield.artifactKindLabel')) + '</label>' +
                '<select id="bf-artifact-kind" class="form-select" style="max-width:260px;">' +
                  '<option value="html_dom"' + (d.artifactKind === 'html_dom' ? ' selected' : '') + '>' + esc(t('brownfield.kindHtmlDom')) + '</option>' +
                  '<option value="har_trace"' + (d.artifactKind === 'har_trace' ? ' selected' : '') + '>' + esc(t('brownfield.kindHarTrace')) + '</option>' +
                  '<option value="openapi_spec"' + (d.artifactKind === 'openapi_spec' ? ' selected' : '') + '>' + esc(t('brownfield.kindOpenApi')) + '</option>' +
                  '<option value="curl_script"' + (d.artifactKind === 'curl_script' ? ' selected' : '') + '>' + esc(t('brownfield.kindCurlScript')) + '</option>' +
                  '<option value=""' + (!d.artifactKind ? ' selected' : '') + '>' + esc(t('brownfield.kindAuto')) + '</option>' +
                '</select></div>' +
              '<div class="form-group"><label class="form-label" for="bf-snippet">' + esc(t('brownfield.snippetLabel')) + '</label><textarea id="bf-snippet" class="form-textarea code-input" style="min-height:96px;" placeholder="Paste HTML/jQuery, HAR JSON, OpenAPI YAML/JSON, or cURL...">' + esc(d.observedSnippet || '') + '</textarea></div>'
            : bfAuthToggle + bfInlineAuth) +
          '<div class="qa-run-row" style="margin-top:12px;">' +
            '<label class="bf-attest-check"><input type="checkbox" id="bf-attested"' + (d.ownershipAttested ? ' checked' : '') + ' /><span>' + esc(t('brownfield.attestCheckLabel')) + '</span></label>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
              '<button type="submit" class="btn btn-sm"' + (state.bfRunning || state.bfPromoting || state.bfFullTesting ? ' disabled' : '') + '>' +
                icon(state.bfRunning && !state.bfFullTesting ? 'refresh' : 'radar', 13, state.bfRunning && !state.bfFullTesting ? 'spin' : '') + ' ' +
                esc(state.bfRunning && !state.bfFullTesting ? t('brownfield.runningBtn') : t('brownfield.runBtn')) +
              '</button>' +
              '<button type="button" class="btn btn-primary" data-action="bf-crawl-full-test"' + (canWrite && !state.bfRunning && !state.bfPromoting && !state.bfFullTesting ? '' : ' disabled' + (!canWrite ? ' title="' + esc(t('common.requiresRole') + ': design:write') + '"' : '')) + '>' +
                icon(state.bfFullTesting ? 'refresh' : 'zap', 14, state.bfFullTesting ? 'spin' : '') + ' ' +
                esc(state.bfFullTesting ? t('brownfield.crawlFullTestRunningBtn') : t('brownfield.crawlFullTestBtn')) +
              '</button>' +
            '</div>' +
          '</div>' +
          '<details class="dtf-adv-box">' +
            '<summary>' + icon('sliders', 12) + ' ' + esc(isId ? 'Opsi Scan Lanjutan (Opsional) — Batas Halaman, Izin & Selektor Login' : 'Advanced Scan Settings (Optional) — Max Pages, Authorization & Selectors') + '</summary>' +
            '<div class="dtf-adv-body">' +
              '<div class="form-row-3" style="margin-bottom:10px;">' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-max-pages">' + esc(t('brownfield.authMaxPagesLabel')) + '</label><input id="bf-max-pages" type="number" min="1" max="60" class="form-input mono tnum" value="' + esc(d.maxPagesToExplore || 10) + '" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-mode">' + esc(t('brownfield.authModeLabel')) + '</label>' +
                  '<select id="bf-auth-mode" class="form-select">' +
                    '<option value="self_sandbox_probe"' + (d.authMode === 'self_sandbox_probe' ? ' selected' : '') + '>Self-Sandbox Probe</option>' +
                    '<option value="authorized_internal_division"' + (d.authMode === 'authorized_internal_division' ? ' selected' : '') + '>Authorized Internal Division</option>' +
                    '<option value="vendor_written_consent"' + (d.authMode === 'vendor_written_consent' ? ' selected' : '') + '>Vendor Written Consent</option>' +
                  '</select></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-note">' + esc(t('brownfield.attestationNoteLabel')) + '</label><input id="bf-note" class="form-input" value="' + esc(d.attestationNote || ctx.defaultAttestNote) + '" required /></div>' +
              '</div>' +
              '<div class="form-row-3" style="margin-bottom:10px;">' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-strategy">' + esc(t('brownfield.authStrategyLabel')) + '</label>' +
                  '<select id="bf-auth-strategy" class="form-select">' +
                    '<option value="none"' + (safeBfAuth === 'none' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyNone')) + '</option>' +
                    (ctx.allowWorkspaceEnv ? '<option value="workspace_env"' + (safeBfAuth === 'workspace_env' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyWorkspaceEnv')) + '</option>' : '') +
                    '<option value="form_login"' + (safeBfAuth === 'form_login' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyForm')) + '</option>' +
                    '<option value="cookie_header"' + (safeBfAuth === 'cookie_header' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyCookie')) + '</option>' +
                    '<option value="bearer_token"' + (safeBfAuth === 'bearer_token' ? ' selected' : '') + '>' + esc(t('brownfield.authStrategyBearer')) + '</option>' +
                  '</select></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-login-url">' + esc(t('brownfield.authLoginUrlLabel')) + '</label><input id="bf-auth-login-url" class="form-input mono" value="' + esc(d.authLoginUrl || '') + '" placeholder="/login" /></div>' +
                '<div class="form-group" style="margin:0;"><label class="form-label" for="bf-auth-user-sel">Username Selector (optional)</label><input id="bf-auth-user-sel" class="form-input mono" value="' + esc(d.authUsernameSelector || '') + '" placeholder="#username" /></div>' +
              '</div>' +
              '<div style="display:flex;gap:18px;flex-wrap:wrap;">' +
                '<label class="bf-auth-check"><input type="checkbox" id="bf-deep-crawl"' + (d.enableDeepBrowserCrawl !== false ? ' checked' : '') + ' /><span>' + esc(t('brownfield.authDeepCrawlLabel')) + '</span></label>' +
                '<label class="bf-auth-check"><input type="checkbox" id="bf-rea-loop"' + (d.enableReaExploration !== false ? ' checked' : '') + ' /><span>' + esc(t('brownfield.authReaLoopLabel')) + '</span></label>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</form>' +
      '</div>' +
    '</div>';

  const errBanner = state.bfApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.bfApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  if (list.length === 0) {
    return renderPageHeader('brownfield', actions) + errBanner + formPanel +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('brownfield.emptyTitle')) + '</div><div>' + esc(t('brownfield.emptyDesc')) + '</div></div></div>';
  }

  const bfRunsPg = paginateItems('bf_runs', list, 5, function (item, q) {
    return (item.targetLabel + ' ' + item.targetUrl + ' ' + (item.handoverVerdict || '')).toLowerCase().indexOf(q) !== -1;
  });
  const bfCompactBar = !state.bfComposerOpen
    ? '<div class="dtf-compact-bar">' +
        '<div class="dtf-compact-left">' +
          '<span class="badge badge-gold mono" style="font-size:9.5px;">' + esc(ctx.badge) + ' · SSRF GUARD</span>' +
          '<span class="dtf-compact-target">' + esc(d.targetLabel || ctx.defaultBfLabel) + '</span>' +
          '<span class="mono faint" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;">' + esc(d.targetUrl || ctx.defaultBfUrl) + '</span>' +
        '</div>' +
        '<div class="dtf-compact-actions">' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="bf-crawl-full-test"' + (canWrite && !state.bfRunning && !state.bfPromoting && !state.bfFullTesting ? '' : ' disabled') + '>' + icon(state.bfFullTesting ? 'refresh' : 'play', 12, state.bfFullTesting ? 'spin' : '') + ' ' + esc(state.bfFullTesting ? t('brownfield.crawlFullTestRunningBtn') : t('brownfield.crawlFullTestBtn')) + '</button>' +
          '<button type="button" class="btn btn-sm" data-action="bf-toggle-composer">' + icon('plus', 12) + ' ' + esc(isId ? 'Scan Baru / Tempel Kode' : 'Scan Website / Paste Code') + '</button>' +
        '</div>' +
      '</div>'
    : formPanel;

  const strip =
    '<div class="panel">' +
      '<div class="dtf-table-toolbar">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;">' + icon('radar', 14) + ' Discovery &amp; Takeover Runs</h2>' +
          '<span class="badge badge-slate mono tnum">' + list.length + '</span>' +
        '</div>' +
        renderPagerSearch('bf_runs', bfRunsPg.search, 'Filter targets…') +
      '</div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>Target</th><th>Engine / Mode</th><th>Verdict</th><th>Score</th><th>Routes</th><th>Pages</th><th>Captured</th>' +
      '</tr></thead><tbody>' +
      bfRunsPg.slice.map(function (item) {
        const isSel = active && item.id === active.id;
        const scObj = item.forensics && item.forensics.scorecard ? item.forensics.scorecard : null;
        const dispScore = scObj ? Math.round(Number(scObj.overallScore || 0)) : Math.round(Number(item.securityScore || 0));
        const vm = bfVerdictMeta(item.handoverVerdict, dispScore);
        const expObj = item.forensics && item.forensics.exploration ? item.forensics.exploration : null;
        const engText = expObj ? (expObj.engine === 'cdp_chromium' ? (expObj.authenticated ? 'CDP AUTH' : 'CDP') : expObj.engine === 'http_cookie_jar' ? 'HTTP' : 'STATIC') : humanizeEnum(item.artifactKind || item.inspectionMode);
        return '<tr class="clickable' + (isSel ? ' row-active-bf' : '') + '" data-action="select-bf-discovery" data-id="' + esc(item.id) + '">' +
          '<td><div class="cell-title">' + esc(item.targetLabel) + '</div><div class="cell-sub mono">' + esc(item.targetUrl) + '</div></td>' +
          '<td><span class="badge ' + (expObj && expObj.authenticated ? 'badge-ok' : 'badge-slate') + ' mono">' + esc(engText) + '</span></td>' +
          '<td><span class="badge ' + vm.badgeCls + '">' + esc(vm.label) + '</span></td>' +
          '<td class="mono tnum" style="font-weight:700;">' + dispScore + '/100</td>' +
          '<td class="mono tnum">' + (item.routes || []).length + '</td>' +
          '<td class="mono tnum">' + (expObj ? expObj.pagesExploredCount : 0) + '</td>' +
          '<td class="mono faint" style="white-space:nowrap;">' + esc(fmtDate(item.discoveredAt)) + '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>' +
      renderPaginationBar('bf_runs', bfRunsPg, [5, 10, 20]) +
    '</div>';

  // Handover Verdict Banner & 5-Axis Readiness Scorecard
  const fx = active.forensics || null;
  const sc = fx && fx.scorecard ? fx.scorecard : null;
  const overallScore = sc ? Math.round(Number(sc.overallScore || 0)) : Math.round(Number(active.securityScore || 0));
  const vMeta = bfVerdictMeta(active.handoverVerdict, overallScore);
  const provMeta = bfProvenanceMeta(active.inspectionMode);
  const forensicPdfUrl = '/api/v1/brownfield-discoveries/' + encodeURIComponent(active.id) + '/forensic-dossier.pdf';
  const erdDdlForBanner = fx && fx.synthesizedErdDdl ? String(fx.synthesizedErdDdl) : '';
  const fts = state.lastFullTestSummary && state.lastFullTestSummary.discoveryId === active.id ? state.lastFullTestSummary : null;
  const fullTestBanner = fts
    ? '<div class="bf-fulltest-banner" role="status">' +
        '<div class="bf-fulltest-head">' +
          '<div style="min-width:0;">' +
            '<div class="bf-fulltest-title-row">' +
              '<span class="badge badge-ok">' + icon('checkCircle', 11) + ' VERIFIED</span>' +
              '<h3 class="bf-fulltest-title">' + esc(t('brownfield.fullTestBannerTitle')) + '</h3>' +
              '<span class="badge ' + provMeta.badgeCls + '">' + icon(provMeta.ic, 10) + ' ' + esc(provMeta.label) + '</span>' +
            '</div>' +
            '<div class="bf-fulltest-sub">' + esc(fts.targetLabel) + ' · <span class="mono tnum">' + esc(fts.overallScore) + '/100</span> — ' + esc(t('brownfield.fullTestBannerSub')) + '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="bf-dismiss-summary" aria-label="' + esc(t('brownfield.dismissBtn')) + '">' + icon('x', 13) + ' ' + esc(t('brownfield.dismissBtn')) + '</button>' +
        '</div>' +
        '<div class="bf-fulltest-stats">' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statRoutes')) + '</span><span class="bf-fulltest-stat-val mono">' + esc(fts.routesCount) + '</span></div>' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statReqs')) + '</span><span class="bf-fulltest-stat-val mono">' + esc(fts.requirementsCreated) + '</span></div>' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statOpenApi')) + '</span><span class="bf-fulltest-stat-val mono">' + (fts.openApiArtifactCreated ? 'Created' : 'Synced') + '</span></div>' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statErd')) + '</span><span class="bf-fulltest-stat-val mono">' + (fts.erdArtifactCreated ? 'Created' : 'Synced') + '</span></div>' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statQa')) + '</span><span class="bf-fulltest-stat-val mono">' + esc(fts.qaJourneysCreated) + '</span></div>' +
          '<div class="bf-fulltest-stat"><span class="bf-fulltest-stat-label">' + esc(t('brownfield.statSecurity')) + '</span><span class="bf-fulltest-stat-val mono">' + esc(fts.securityFindingsCreated) + '</span></div>' +
        '</div>' +
        '<div class="bf-fulltest-links">' +
          (erdDdlForBanner
            ? '<button type="button" class="btn btn-sm btn-primary" data-action="bf-visualize-erd" data-id="' + esc(active.id) + '">' + icon('database', 12) + ' ' + esc(t('brownfield.jumpLiveErdBtn')) + '</button>'
            : '<button type="button" class="btn btn-sm btn-primary" data-action="bf-open-design-erd">' + icon('database', 12) + ' ' + esc(t('brownfield.jumpLiveErdBtn')) + '</button>') +
          '<button type="button" class="btn btn-sm" data-action="nav" data-view="qa">' + icon('mousePointer', 12) + ' ' + esc(t('brownfield.jumpQaSuiteBtn')) + '</button>' +
          '<button type="button" class="btn btn-sm" data-action="nav" data-view="security">' + icon('shieldAlert', 12) + ' ' + esc(t('brownfield.jumpSecurityBtn')) + '</button>' +
          '<a class="btn btn-sm" href="' + esc(forensicPdfUrl) + '" download>' + icon('filePdf', 12) + ' ' + esc(t('brownfield.jumpForensicPdfBtn')) + '</a>' +
        '</div>' +
      '</div>'
    : '';
  const scoreAxes = [
    { label: t('brownfield.scoreApiClarity'), value: sc ? Math.round(Number(sc.apiClarityScore || 0)) : Math.min(100, (active.routes || []).length * 15) },
    { label: t('brownfield.scoreDomTestability'), value: sc ? Math.round(Number(sc.domTestabilityScore || 0)) : null },
    { label: t('brownfield.scoreSecurityHygiene'), value: sc ? Math.round(Number(sc.securityHygieneScore || 0)) : Math.round(Number(active.securityScore || 0)) },
    { label: t('brownfield.scoreResilience'), value: sc ? Math.round(Number(sc.resilienceIdempotencyScore || 0)) : null },
    { label: t('brownfield.scoreDocsCompleteness'), value: sc ? Math.round(Number(sc.docsCompletenessScore || 0)) : null },
  ];

  const verdictBanner =
    '<div class="bf-verdict-banner verdict-' + esc(vMeta.key) + '">' +
      '<div class="bf-verdict-overall">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          '<span class="badge ' + vMeta.badgeCls + '">' + esc(vMeta.label) + '</span>' +
          '<span class="badge badge-slate mono" style="font-size:10px;">' + esc(humanizeEnum(active.artifactKind || active.inspectionMode)) + '</span>' +
        '</div>' +
        '<div class="bf-verdict-score mono tnum">' + overallScore + '<span class="faint" style="font-size:14px;font-weight:500;"> / 100</span></div>' +
        '<div class="muted" style="font-size:11px;">' + esc(t('brownfield.scoreOverall')) + '</div>' +
      '</div>' +
      '<div class="bf-scorecard-grid">' +
        scoreAxes.map(function (ax) {
          const hasVal = ax.value !== null && !Number.isNaN(ax.value);
          const vNum = hasVal ? Math.max(0, Math.min(100, ax.value)) : 0;
          const barCls = vNum >= 80 ? '' : vNum >= 55 ? ' warn' : ' err';
          return '<div class="bf-score-tile">' +
            '<div class="bf-score-title">' + esc(ax.label) + '</div>' +
            '<div class="bf-score-num mono tnum">' + (hasVal ? vNum : '—') + '</div>' +
            '<div class="meter-track" style="height:4px;margin:0;"><div class="meter-fill' + barCls + '" style="width:' + vNum + '%;"></div></div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';

  const smells = fx && Array.isArray(fx.smells) ? fx.smells : [];
  const domInv = fx && Array.isArray(fx.domInventory) ? fx.domInventory : [];
  const openApiYaml = fx && fx.synthesizedOpenApiYaml ? String(fx.synthesizedOpenApiYaml) : '';
  const erdDdl = fx && fx.synthesizedErdDdl ? String(fx.synthesizedErdDdl) : '';
  const exp = fx && fx.exploration ? fx.exploration : null;
  const expPages = exp && Array.isArray(exp.exploredPages) ? exp.exploredPages : [];

  const tab = state.bfTab || 'routes';
  const tabsBar =
    '<div class="sub-tabs" role="tablist">' +
      [
        { key: 'exploration', label: t('brownfield.tabExploration') + ' (' + expPages.length + ')' },
        { key: 'routes', label: t('brownfield.tabRoutes') + ' (' + (active.routes || []).length + ')' },
        { key: 'smells', label: t('brownfield.tabSmells') + ' (' + smells.length + ')' },
        { key: 'dom', label: t('brownfield.tabDom') + ' (' + domInv.length + ')' },
        { key: 'openapi', label: t('brownfield.tabOpenApi') },
        { key: 'erd', label: t('brownfield.tabErd') },
        { key: 'headers', label: t('brownfield.tabHeaders') + ' (' + (active.headerChecks || []).length + ')' },
      ].map(function (tb) {
        return '<button type="button" role="tab" aria-selected="' + (tab === tb.key) + '" class="sub-tab' + (tab === tb.key ? ' active' : '') + '" data-action="bf-tab" data-tab="' + tb.key + '">' + esc(tb.label) + '</button>';
      }).join('') +
    '</div>';

  let tabBody = '';
  if (tab === 'exploration') {
    const expEngineLabel = exp ? (exp.engine === 'cdp_chromium' ? 'HEADLESS CHROME CDP' : exp.engine === 'http_cookie_jar' ? 'HTTP COOKIE JAR' : 'STATIC BUNDLE') : '—';
    const expVerdict = !exp ? '—' : exp.authenticated ? 'Authenticated' : exp.loginAttempted ? 'Rejected (1 Attempt)' : exp.protectedRoutesVerifiedCount > 0 ? 'Auth-Guards Verified' : 'Public Only';
    const gateBadge = function (g) {
      if (g === 'authenticated_rendered') return '<span class="badge badge-ok">Unlocked (Auth)</span>';
      if (g === 'redirected_to_login') return '<span class="badge badge-gold">Auth-Guard -&gt; Login</span>';
      if (g === 'captcha_halted') return '<span class="badge badge-warn">CAPTCHA Halted</span>';
      if (g === 'forbidden_or_error') return '<span class="badge badge-err">HTTP Error</span>';
      return '<span class="badge badge-info">Public Rendered</span>';
    };
    const reaLogs = exp && Array.isArray(exp.reaStepsLog) ? exp.reaStepsLog : [];
    const expGateFilter = state.bfExpFilter || 'all';
    const expFilteredBase = expPages.filter(function (pg) {
      return expGateFilter === 'all' || pg.authGateResult === expGateFilter;
    });
    const expPg = paginateItems('bf_exp', expFilteredBase, 10, function (pg, q) {
      return (pg.path + ' ' + pg.finalPath + ' ' + pg.title + ' ' + pg.authGateResult).toLowerCase().indexOf(q) !== -1;
    });
    tabBody = !exp
      ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.expEmpty')) + '</div></div>'
      : '<div class="bf-exp-strip">' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expEngineLabel')) + '</div><div class="bf-exp-val mono" style="font-size:12px;">' + esc(expEngineLabel) + '</div></div>' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expAuthVerdict')) + '</div><div class="bf-exp-val">' + esc(expVerdict) + '</div></div>' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expPagesExplored')) + '</div><div class="bf-exp-val mono tnum">' + esc(exp.pagesExploredCount) + '</div></div>' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expGuardsVerified')) + '</div><div class="bf-exp-val mono tnum">' + esc(exp.protectedRoutesVerifiedCount) + '</div></div>' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expUnlockedRoutes')) + '</div><div class="bf-exp-val mono tnum">' + esc(exp.authenticatedRoutesUnlockedCount) + '</div></div>' +
          '<div class="bf-exp-tile"><div class="bf-exp-label">' + esc(t('brownfield.expApisObserved')) + '</div><div class="bf-exp-val mono tnum">' + esc(exp.observedApiEndpointsCount) + '</div></div>' +
        '</div>' +
        '<div class="panel-body" style="padding:10px 16px;border-bottom:1px solid var(--border);font-size:12px;color:var(--text-muted);"><strong>Auth &amp; Safety Audit Note:</strong> ' + esc(exp.authNote) + '</div>' +
        (reaLogs.length > 0
          ? '<details class="rea-trace-box"><summary>' + icon('terminal', 12) + ' REA Agent Decision Trace (' + reaLogs.length + ' steps) ▾</summary><div class="rea-trace-list">' +
              reaLogs.map(function (ln) { return '<div class="rea-trace-item">' + esc(ln) + '</div>'; }).join('') +
            '</div></details>'
          : '') +
        (expPages.length === 0
          ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.expEmpty')) + '</div></div>'
          : '<div class="dtf-table-toolbar">' +
              '<div class="pill-group">' +
                [
                  { k: 'all', l: 'All (' + expPages.length + ')' },
                  { k: 'authenticated_rendered', l: 'Unlocked' },
                  { k: 'redirected_to_login', l: 'Auth-Guard' },
                  { k: 'public_rendered', l: 'Public' },
                ].map(function (fp) {
                  return '<button type="button" class="pill' + (expGateFilter === fp.k ? ' active' : '') + '" data-action="bf-exp-filter" data-filter="' + fp.k + '">' + esc(fp.l) + '</button>';
                }).join('') +
              '</div>' +
              renderPagerSearch('bf_exp', expPg.search, 'Filter explored routes…') +
            '</div>' +
            '<div class="table-wrap"><table class="data-table bf-exp-table"><thead><tr><th>Route</th><th>Title</th><th>Final</th><th>HTTP</th><th>Gate</th><th>Ctl</th><th>Frm</th><th>APIs</th><th>Err</th><th style="text-align:right;">Load</th></tr></thead><tbody>' +
              expPg.slice.map(function (pg) {
                return '<tr>' +
                  '<td class="mono bf-col-route" style="font-weight:600;" title="' + esc(pg.path) + '">' + esc(pg.path) + '</td>' +
                  '<td class="muted bf-col-title" title="' + esc(pg.title || '') + '">' + esc(pg.title || '—') + '</td>' +
                  '<td class="mono muted bf-col-final" title="' + esc(pg.finalPath) + '">' + esc(pg.finalPath) + '</td>' +
                  '<td class="mono tnum">' + esc(pg.httpStatus) + '</td>' +
                  '<td>' + gateBadge(pg.authGateResult) + '</td>' +
                  '<td class="mono tnum">' + esc(pg.interactiveCount) + '</td>' +
                  '<td class="mono tnum">' + esc(pg.formsCount) + '</td>' +
                  '<td class="mono tnum">' + esc(pg.apiCallsObserved) + '</td>' +
                  '<td class="mono tnum" style="color:' + (pg.consoleErrors > 0 ? 'var(--err-text)' : 'var(--ok-text)') + ';">' + esc(pg.consoleErrors) + '</td>' +
                  '<td class="mono tnum" style="text-align:right;">' + esc(pg.loadMs) + 'ms</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
            renderPaginationBar('bf_exp', expPg, [10, 20, 50]));
  } else if (tab === 'routes') {
    const rList = active.routes || [];
    const rf = state.bfRoutesFilter || 'all';
    const rBase = rList.filter(function (rt) {
      if (rf === 'api') return String(rt.path || '').startsWith('/api/');
      if (rf === 'page') return !String(rt.path || '').startsWith('/api/');
      return true;
    });
    const rPg = paginateItems('bf_routes', rBase, 10, function (rt, q) {
      return (rt.method + ' ' + rt.path + ' ' + rt.purpose).toLowerCase().indexOf(q) !== -1;
    });
    tabBody =
      '<div class="dtf-table-toolbar">' +
        '<div class="pill-group">' +
          '<button type="button" class="pill' + (rf === 'all' ? ' active' : '') + '" data-action="bf-routes-filter" data-filter="all">All (' + rList.length + ')</button>' +
          '<button type="button" class="pill' + (rf === 'page' ? ' active' : '') + '" data-action="bf-routes-filter" data-filter="page">SPA Pages</button>' +
          '<button type="button" class="pill' + (rf === 'api' ? ' active' : '') + '" data-action="bf-routes-filter" data-filter="api">XHR / API</button>' +
        '</div>' +
        renderPagerSearch('bf_routes', rPg.search, 'Search routes or APIs…') +
      '</div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Method</th><th>Path</th><th>Purpose</th><th>Auth</th><th>Sensitivity</th></tr></thead><tbody>' +
      rPg.slice.map(function (rt) {
        return '<tr>' +
          '<td><span class="badge badge-accent mono">' + esc(rt.method) + '</span></td>' +
          '<td class="mono" style="font-weight:600;">' + esc(rt.path) + '</td>' +
          '<td>' + esc(rt.purpose) + '</td>' +
          '<td>' + (rt.authRequired ? '<span class="badge badge-ok">Required</span>' : '<span class="badge badge-slate">Public</span>') + '</td>' +
          '<td>' + (rt.dataSensitivity === 'regulated' ? '<span class="badge badge-gold">Regulated</span>' : '<span class="badge badge-slate">' + esc(humanizeEnum(rt.dataSensitivity)) + '</span>') + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>' +
      renderPaginationBar('bf_routes', rPg, [10, 20, 50]);
  } else if (tab === 'smells') {
    const sf = state.bfSmellsFilter || 'all';
    const smBase = smells.filter(function (sm) {
      const sv = String(sm.severity || '').toLowerCase();
      if (sf === 'ch') return sv === 'critical' || sv === 'high';
      if (sf === 'medium') return sv === 'medium';
      if (sf === 'low') return sv === 'low';
      return true;
    });
    const smPg = paginateItems('bf_smells', smBase, 8, function (sm, q) {
      return (sm.code + ' ' + sm.title + ' ' + sm.evidence + ' ' + sm.takeoverAction).toLowerCase().indexOf(q) !== -1;
    });
    tabBody = smells.length === 0
      ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.noForensicsNotice')) + '</div></div>'
      : '<div class="dtf-table-toolbar">' +
          '<div class="pill-group">' +
            '<button type="button" class="pill' + (sf === 'all' ? ' active' : '') + '" data-action="bf-smells-filter" data-filter="all">All (' + smells.length + ')</button>' +
            '<button type="button" class="pill' + (sf === 'ch' ? ' active' : '') + '" data-action="bf-smells-filter" data-filter="ch">Critical / High</button>' +
            '<button type="button" class="pill' + (sf === 'medium' ? ' active' : '') + '" data-action="bf-smells-filter" data-filter="medium">Medium</button>' +
            '<button type="button" class="pill' + (sf === 'low' ? ' active' : '') + '" data-action="bf-smells-filter" data-filter="low">Low</button>' +
          '</div>' +
          renderPagerSearch('bf_smells', smPg.search, 'Filter smells…') +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Severity</th><th>Category</th><th>Finding &amp; Evidence</th><th>Takeover Action</th></tr></thead><tbody>' +
          smPg.slice.map(function (sm) {
            const sev = String(sm.severity || 'medium').toLowerCase();
            const sevCls = (sev === 'critical' || sev === 'high') ? 'badge-err' : sev === 'medium' ? 'badge-warn' : 'badge-info';
            return '<tr>' +
              '<td class="mono" style="font-weight:700;white-space:nowrap;">' + esc(sm.code) + '</td>' +
              '<td><span class="badge ' + sevCls + ' mono">' + esc(sev.toUpperCase()) + '</span></td>' +
              '<td><span class="badge badge-slate">' + esc(humanizeEnum(sm.category)) + '</span></td>' +
              '<td><div class="cell-title">' + esc(sm.title) + '</div><div class="cell-sub mono">' + esc(sm.evidence) + '</div></td>' +
              '<td class="muted" style="font-size:12px;">' + esc(sm.takeoverAction) + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
        renderPaginationBar('bf_smells', smPg, [8, 15, 30]);
  } else if (tab === 'dom') {
    const domPg = paginateItems('bf_dom', domInv, 10, function (el, q) {
      return (el.tag + ' ' + el.label + ' ' + el.rawSelector + ' ' + el.recommendedLocator).toLowerCase().indexOf(q) !== -1;
    });
    tabBody = domInv.length === 0
      ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.noForensicsNotice')) + '</div></div>'
      : '<div class="dtf-table-toolbar"><span class="muted" style="font-size:12px;">' + domInv.length + ' hydrated DOM elements inventoried</span>' + renderPagerSearch('bf_dom', domPg.search, 'Filter selectors…') + '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Element</th><th>Raw Brittle Selector</th><th></th><th>Recommended Playwright Locator</th><th>Testability</th></tr></thead><tbody>' +
          domPg.slice.map(function (el) {
            const tb = String(el.testability || 'medium').toLowerCase();
            const tbCls = (tb === 'resilient' || tb === 'high' || tb === 'good' || tb === 'strong') ? 'badge-ok' : (tb === 'brittle' || tb === 'low' || tb === 'poor') ? 'badge-err' : 'badge-warn';
            return '<tr>' +
              '<td><span class="badge badge-slate mono">&lt;' + esc(el.tag) + '&gt;</span> <span style="font-weight:550;font-size:12px;">' + esc(el.label) + '</span></td>' +
              '<td><span class="qa-diff-old mono" style="display:inline-block;padding:2px 6px;">' + esc(el.rawSelector) + '</span></td>' +
              '<td class="faint">' + icon('arrowRight', 13) + '</td>' +
              '<td><span class="qa-diff-new mono" style="display:inline-block;padding:2px 6px;">' + esc(el.recommendedLocator) + '</span></td>' +
              '<td><span class="badge ' + tbCls + '">' + esc(humanizeEnum(el.testability)) + '</span></td>' +
            '</tr>';
          }).join('') +
        '</tbody></table></div>' +
        renderPaginationBar('bf_dom', domPg, [10, 20, 50]);
  } else if (tab === 'openapi') {
    tabBody = !openApiYaml
      ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.noForensicsNotice')) + '</div></div>'
      : '<div class="panel-body">' +
          '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:10px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm" data-copy="' + esc(openApiYaml) + '">' + icon('copy', 12) + ' ' + esc(t('common.copy')) + '</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="bf-download-openapi" data-id="' + esc(active.id) + '">' + icon('download', 12) + ' ' + esc(t('brownfield.downloadYamlBtn')) + '</button>' +
          '</div>' +
          '<pre class="bf-code-viewer mono"><code>' + esc(openApiYaml) + '</code></pre>' +
        '</div>';
  } else if (tab === 'erd') {
    tabBody = !erdDdl
      ? '<div class="panel-body"><div class="empty-state">' + esc(t('brownfield.noForensicsNotice')) + '</div></div>'
      : '<div class="panel-body">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="bf-visualize-erd" data-id="' + esc(active.id) + '">' + icon('database', 12) + ' ' + esc(t('brownfield.visualizeErdBtn')) + '</button>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="btn btn-sm" data-copy="' + esc(erdDdl) + '">' + icon('copy', 12) + ' ' + esc(t('common.copy')) + '</button>' +
              '<button type="button" class="btn btn-sm" data-action="bf-download-sql" data-id="' + esc(active.id) + '">' + icon('download', 12) + ' ' + esc(t('brownfield.downloadSqlBtn')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="diagram-canvas bf-erd-inline">' + renderDynamicErdSvg(erdDdl, active.targetLabel + ' — Synthesized ERD') + '</div>' +
          '<pre class="bf-code-viewer mono"><code>' + esc(erdDdl) + '</code></pre>' +
        '</div>';
  } else {
    const hSub = state.bfHeadersSubTab || 'headers';
    const subBar =
      '<div class="dtf-table-toolbar">' +
        '<div class="pill-group">' +
          '<button type="button" class="pill' + (hSub === 'headers' ? ' active' : '') + '" data-action="bf-headers-subtab" data-sub="headers">Edge Headers (' + (active.headerChecks || []).length + ')</button>' +
          '<button type="button" class="pill' + (hSub === 'reqs' ? ' active' : '') + '" data-action="bf-headers-subtab" data-sub="reqs">Inferred Reqs (' + (active.inferredRequirements || []).length + ')</button>' +
          '<button type="button" class="pill' + (hSub === 'qa' ? ' active' : '') + '" data-action="bf-headers-subtab" data-sub="qa">QA Scenarios (' + (active.qaScenarios || []).length + ')</button>' +
          '<button type="button" class="pill' + (hSub === 'blueprint' ? ' active' : '') + '" data-action="bf-headers-subtab" data-sub="blueprint">Blueprint Summary</button>' +
        '</div>' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="bf-stress-qa" data-id="' + esc(active.id) + '">' + icon('zap', 12) + ' ' + esc(t('brownfield.stressTestQaBtn')) + '</button>' +
      '</div>';
    if (hSub === 'blueprint') {
      tabBody = subBar +
        '<div class="panel-body"><div class="md-reader">' + renderMarkdownSafe(active.architectureBlueprint || '_No architectural blueprint text captured for this scan._') + '</div></div>';
    } else if (hSub === 'reqs') {
      const rqPg = paginateItems('bf_reqs', active.inferredRequirements || [], 8, null);
      tabBody = subBar +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Category</th><th>Title</th><th>Statement</th></tr></thead><tbody>' +
        rqPg.slice.map(function (rq) {
          return '<tr><td class="mono" style="font-weight:700;white-space:nowrap;">' + esc(rq.code) + '</td><td><span class="badge badge-info">' + esc(humanizeEnum(rq.category)) + '</span></td><td class="cell-title">' + esc(rq.title) + '</td><td class="muted" style="font-size:12px;">' + esc(rq.statement) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>' + renderPaginationBar('bf_reqs', rqPg, [8, 15, 30]);
    } else if (hSub === 'qa') {
      const qaScPg = paginateItems('bf_qasc', active.qaScenarios || [], 8, null);
      tabBody = subBar +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Scenario</th><th>Persona</th><th>Intent</th><th>Action</th></tr></thead><tbody>' +
        qaScPg.slice.map(function (scItem, localIdx) {
          const sIdx = (qaScPg.page - 1) * qaScPg.pageSize + localIdx;
          return '<tr><td class="cell-title">' + esc(scItem.title) + '</td><td class="mono faint" style="font-size:11px;">' + esc(scItem.persona) + '</td><td class="muted" style="font-size:12px;">' + esc(scItem.intent) + '</td><td><button type="button" class="btn btn-sm" data-action="bf-send-to-qa" data-idx="' + sIdx + '">' + icon('mousePointer', 12) + ' Send to QA</button></td></tr>';
        }).join('') +
        '</tbody></table></div>' + renderPaginationBar('bf_qasc', qaScPg, [8, 15, 30]);
    } else {
      const hcPg = paginateItems('bf_headers', active.headerChecks || [], 8, null);
      tabBody = subBar +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Header</th><th>Status</th><th>Observed</th><th>Recommendation</th></tr></thead><tbody>' +
        hcPg.slice.map(function (hc) {
          const cls = hc.status === 'present' ? 'badge-ok' : hc.status === 'missing' ? 'badge-err' : 'badge-warn';
          return '<tr><td class="mono" style="font-weight:600;">' + esc(hc.header) + '</td><td><span class="badge ' + cls + '">' + esc(humanizeEnum(hc.status)) + '</span></td><td class="mono" style="font-size:11.5px;">' + esc(hc.observedValue) + '</td><td class="muted" style="font-size:12px;">' + esc(hc.recommendation) + '</td></tr>';
        }).join('') + '</tbody></table></div>' + renderPaginationBar('bf_headers', hcPg, [8, 15, 30]);
    }
  }

  const explorer =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div style="min-width:0;">' +
          '<h2 class="panel-title">' + icon('layers', 15) + ' ' + esc(active.targetLabel) + ' <span class="badge ' + vMeta.badgeCls + ' mono">' + esc(overallScore) + '/100</span></h2>' +
          '<div class="bf-explorer-meta">' +
            '<span class="badge ' + provMeta.badgeCls + '">' + icon(provMeta.ic, 10) + ' ' + esc(provMeta.label) + '</span>' +
            '<span class="cell-sub mono" style="margin:0;">' + esc(active.targetUrl + ' · ' + humanizeEnum(active.authMode) + ' · ' + fmtDate(active.discoveredAt)) + '</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="hash-link" data-copy="' + esc(active.evidenceDigest) + '">' + esc(shortHash(active.evidenceDigest, 10)) + '… ' + icon('copy', 10) + '</button>' +
          '<a class="btn btn-sm" href="' + esc(forensicPdfUrl) + '" download>' + icon('filePdf', 13) + ' ' + esc(t('brownfield.forensicPdfBtn')) + '</a>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="bf-promote" data-id="' + esc(active.id) + '"' + (canWrite && !state.bfPromoting && !state.bfFullTesting ? '' : ' disabled') + '>' +
            icon(state.bfPromoting ? 'refresh' : 'checkCircle', 13, state.bfPromoting ? 'spin' : '') + ' ' +
            esc(state.bfPromoting ? t('brownfield.promoteBusyBtn') : (active.status === 'promoted' ? (active.promotedCount > 0 ? t('brownfield.promotedBtn') + ' (' + active.promotedCount + ')' : t('brownfield.promotedBtn')) : t('brownfield.promoteBtn'))) +
          '</button>' +
        '</div>' +
      '</div>' +
      tabsBar + tabBody +
    '</div>';

  return renderPageHeader('brownfield', actions) + errBanner + bfCompactBar + strip + fullTestBanner + verdictBanner + explorer;
}

/* ==================== 10 · LIVE MONITORING (APM) ==================== */

function renderMonitoring() {
  const ov = state.monitoringOverview;
  const isId = state.lang === 'id';
  const liveOn = Boolean(state.apmLivePoll);
  const actions =
    (ov ? stateBadge(ov.overallStatus) : '') +
    '<button type="button" class="live-pill' + (liveOn ? ' on' : '') + '" data-action="apm-toggle-live" aria-pressed="' + liveOn + '">' +
      '<span class="status-dot' + (liveOn ? ' pulse' : ' accent') + '"></span>' +
      esc(liveOn ? (isId ? 'Live 5d' : 'Live 5s') : (isId ? 'Auto-Refresh' : 'Live Poll')) +
    '</button>' +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-new-incident"' + (ov && ov.services && ov.services.length > 0 ? '' : ' disabled') + '>' + icon('plus', 14) + ' ' + esc(t('monitoring.simulateBtn')) + '</button>';

  const errBanner = state.monitoringApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.monitoringApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  if (!ov) {
    return renderPageHeader('monitoring', actions) + errBanner +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('monitoring.emptyTitle')) + '</div><div>' + esc(t('monitoring.emptyDesc')) + '</div></div></div>';
  }

  const svcs = ov.services || [];
  const selectedSvc = state.apmSelectedServiceId
    ? svcs.find(function (s) { return s.id === state.apmSelectedServiceId; }) || null
    : null;
  const chartSeries = selectedSvc && Array.isArray(selectedSvc.series) && selectedSvc.series.length > 0
    ? selectedSvc.series
    : (ov.combinedSeries || []);
  const chartScopeBadge = selectedSvc
    ? '<span class="badge badge-accent mono">' + esc(selectedSvc.serviceKey) + '</span>'
    : '<span class="badge badge-slate mono">24 Intervals</span>';

  const kpiRps = selectedSvc ? selectedSvc.rps : ov.totalRps;
  const kpiErr = selectedSvc ? Number(selectedSvc.errorRatePct || 0) : Number(ov.errorRatePct || 0);
  const kpiAvail = selectedSvc ? Number(selectedSvc.availabilityPct || 0) : Number(ov.avgAvailabilityPct || 0);
  const kpiP95 = selectedSvc ? selectedSvc.p95Ms : ov.p95Ms;
  const kpiP99 = selectedSvc ? selectedSvc.p99Ms : ov.p99Ms;
  const allIncidents = ov.incidents || [];
  const incidents = selectedSvc
    ? allIncidents.filter(function (i) { return i.serviceId === selectedSvc.id; })
    : allIncidents;
  const activeIncCount = incidents.filter(function (i) { return i.status !== 'resolved'; }).length;

  const errTone = kpiErr >= 2 ? 'err' : kpiErr >= 0.5 ? 'warn' : 'ok';
  const availTone = kpiAvail >= 99.9 ? 'ok' : kpiAvail >= 99.0 ? 'warn' : 'err';
  const latTone = kpiP99 >= 500 ? 'err' : kpiP95 >= 200 ? 'warn' : 'ok';

  const kpis =
    '<div class="kpi-grid-4">' +
      '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('monitoring.kpiRps')) + '</div><div class="kpi-value tnum">' + esc(kpiRps) + '</div><div class="kpi-sub">' + esc(selectedSvc ? selectedSvc.serviceName : ('req / sec across ' + svcs.length + ' services')) + '</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + errTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiError')) + '</div><div class="kpi-value tnum kpi-' + errTone + '-text">' + kpiErr.toFixed(2) + '%</div><div class="kpi-sub">' + esc(activeIncCount) + ' active incident(s)</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + availTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiAvail')) + '</div><div class="kpi-value tnum kpi-' + availTone + '-text">' + kpiAvail.toFixed(3) + '%</div><div class="kpi-sub">SLO Target 99.95%</div></div>' +
      '<div class="kpi-card kpi-compact kpi-' + latTone + '"><div class="kpi-label">' + esc(t('monitoring.kpiLatency')) + '</div><div class="kpi-value tnum">' + esc(kpiP95) + ' / ' + esc(kpiP99) + ' ms</div><div class="kpi-sub">p95 / p99 tail latency</div></div>' +
    '</div>';

  const chartsRow =
    '<div class="grid-2">' +
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">' + icon('activity', 15) + ' ' + esc(t('monitoring.chartThroughput')) + '</h2>' + chartScopeBadge + '</div>' +
        '<div class="panel-body apm-chart-card">' + renderThroughputErrorChartSvg(chartSeries) + '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">' + icon('trendingUp', 15) + ' ' + esc(t('monitoring.chartLatency')) + '</h2><span class="badge badge-slate mono">p50 · p95 · p99</span></div>' +
        '<div class="panel-body apm-chart-card">' + renderLatencyPercentilesChartSvg(chartSeries) + '</div>' +
      '</div>' +
    '</div>';

  const servicesGrid =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<h2 class="panel-title" style="margin:0;">' + icon('server', 15) + ' ' + esc(t('monitoring.servicesTitle')) + '</h2>' +
          '<span class="muted" style="font-size:11.5px;">' + esc(isId ? 'Klik layanan untuk filter grafik & insiden' : 'Click any service to filter charts & incidents') + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          (selectedSvc
            ? '<button type="button" class="btn btn-sm" data-action="apm-select-service" data-id="">' + esc(isId ? 'Semua Layanan (' + svcs.length + ')' : 'All Services (' + svcs.length + ')') + '</button>'
            : '') +
          '<span class="mono faint">Updated ' + esc(fmtDate(ov.generatedAt)) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="apm-services-grid">' +
          svcs.map(function (svc) {
            const tone = svc.healthStatus === 'critical' ? 'err' : svc.healthStatus === 'degraded' ? 'warn' : 'ok';
            const isSel = selectedSvc && selectedSvc.id === svc.id;
            const sparkVals = (svc.series || []).map(function (p) { return p.p95Ms; });
            return '<button type="button" class="apm-service-card clickable tone-' + tone + (isSel ? ' active' : '') + '" data-action="apm-select-service" data-id="' + esc(svc.id) + '" aria-pressed="' + Boolean(isSel) + '">' +
              '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
                '<div style="min-width:0;text-align:left;">' +
                  '<div class="apm-svc-title">' + esc(svc.serviceName) + '</div>' +
                  '<div class="mono faint" style="font-size:10.5px;margin-top:2px;">' + esc(svc.tier + ' · ' + svc.region) + '</div>' +
                '</div>' +
                '<span class="badge badge-' + tone + '" style="flex-shrink:0;">' + esc(humanizeEnum(svc.healthStatus)) + '</span>' +
              '</div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0;width:100%;">' +
                renderSparklineSvg(sparkVals, tone) +
                '<div style="text-align:right;" class="mono tnum">' +
                  '<div style="font-size:14px;font-weight:700;">' + esc(svc.p95Ms) + 'ms</div>' +
                  '<div class="faint" style="font-size:10px;">p95 · ' + esc(svc.rps) + ' rps</div>' +
                '</div>' +
              '</div>' +
              '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);width:100%;" class="tnum">' +
                '<span>Avail <strong>' + Number(svc.availabilityPct || 0).toFixed(2) + '%</strong></span>' +
                '<span>Sat <strong>' + esc(svc.saturationPct) + '%</strong></span>' +
              '</div>' +
              '<div class="meter-track" style="height:5px;margin-top:4px;width:100%;"><div class="meter-fill' + (svc.saturationPct >= 85 ? ' err' : svc.saturationPct >= 65 ? ' warn' : ' accent') + '" style="width:' + Math.min(100, Number(svc.saturationPct || 0)) + '%;"></div></div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

  const incPg = paginateItems('apm_incidents', incidents, 8, function (inc, q) {
    return (inc.code + ' ' + inc.title + ' ' + inc.serviceName + ' ' + inc.errorSignature).toLowerCase().indexOf(q) !== -1;
  });
  const incidentsPanel =
    '<div class="panel">' +
      '<div class="panel-header"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><h2 class="panel-title" style="margin:0;">' + icon('shieldAlert', 15) + ' ' + esc(t('monitoring.incidentsTitle')) + '</h2>' + (selectedSvc ? '<span class="badge badge-accent">' + esc(selectedSvc.serviceName) + '</span>' : '') + '</div>' + renderPagerSearch('apm_incidents', incPg.search, 'Filter incidents…') + '</div>' +
      (incidents.length === 0
        ? '<div class="empty-state">No traced incidents recorded' + (selectedSvc ? ' for ' + esc(selectedSvc.serviceName) : '') + '.</div>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>Severity</th><th>Incident / Error Signature</th><th>Service</th><th>Trace ID</th><th>Req Link</th><th>Status</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          incPg.slice.map(function (inc) {
            const sevCls = inc.severity === 'sev1' ? 'badge-err' : inc.severity === 'sev2' ? 'badge-warn' : 'badge-info';
            return '<tr class="clickable" data-action="open-incident-drawer" data-id="' + esc(inc.id) + '">' +
              '<td><span class="badge ' + sevCls + ' mono">' + esc(String(inc.severity || '').toUpperCase()) + '</span></td>' +
              '<td><div class="cell-title">' + esc(inc.code + ' · ' + inc.title) + '</div><div class="cell-sub mono">' + esc(inc.errorSignature) + '</div></td>' +
              '<td style="font-size:12px;">' + esc(inc.serviceName) + '</td>' +
              '<td><button type="button" class="hash-link" data-copy="' + esc(inc.traceId) + '">' + esc(shortHash(inc.traceId, 12)) + ' ' + icon('copy', 10) + '</button></td>' +
              '<td class="mono faint">' + (inc.linkedRequirementId ? esc(shortHash(inc.linkedRequirementId, 8)) : '—') + '</td>' +
              '<td>' + stateBadge(inc.status) + '</td>' +
              '<td><div class="cell-actions">' +
                '<button type="button" class="btn btn-sm" data-action="open-incident-drawer" data-id="' + esc(inc.id) + '">' + icon('eye', 12) + ' Trace</button>' +
                (inc.status === 'open' ? '<button type="button" class="btn btn-sm" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="mitigating">Mitigate</button>' : '') +
                (inc.status !== 'resolved' ? '<button type="button" class="btn btn-sm btn-ok" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="resolved">Resolve</button>' : '') +
                '<button type="button" class="btn btn-sm btn-primary" data-action="incident-to-qa" data-id="' + esc(inc.id) + '" title="Generate QA Regression Journey">' + icon('mousePointer', 12) + ' QA Regression</button>' +
              '</div></td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' + renderPaginationBar('apm_incidents', incPg, [8, 15, 30])) +
    '</div>';

  return renderPageHeader('monitoring', actions) + errBanner + kpis + chartsRow + servicesGrid + incidentsPanel;
}
`;
}
