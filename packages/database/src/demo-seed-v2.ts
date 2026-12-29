import { createHash } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';

interface SeriesPointSeed {
  label: string;
  rps: number;
  errorPct: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function buildSeries(
  baseRps: number,
  baseP50: number,
  baseErrPct: number,
  spikeTail: boolean,
  seedKey: string,
): SeriesPointSeed[] {
  const hash = createHash('sha256').update(seedKey).digest();
  const points: SeriesPointSeed[] = [];
  for (let i = 0; i < 24; i++) {
    const jitter = hash[i % hash.length]! % 19;
    const wave = Math.round(Math.sin((i / 24) * Math.PI * 2) * (baseRps * 0.16));
    const isSpike = spikeTail && i >= 18;
    const rps = Math.max(20, baseRps + wave + (jitter - 9) + (isSpike ? 140 : 0));
    const p50Ms = Math.max(9, baseP50 + Math.round((jitter - 7) * 0.9) + (isSpike ? 58 : 0));
    const p95Ms = p50Ms * 2 + 16 + (isSpike ? 245 : jitter % 12);
    const p99Ms = Math.round(p95Ms * 1.48) + (isSpike ? 390 : jitter % 18);
    const errorPct = Number(
      (baseErrPct + (jitter % 6) * 0.015 + (isSpike ? 2.15 : 0)).toFixed(2),
    );
    points.push({
      label: `${String(i).padStart(2, '0')}:00`,
      rps,
      errorPct,
      p50Ms,
      p95Ms,
      p99Ms,
    });
  }
  return points;
}

async function seedTenantRegistry(pool: Pool): Promise<void> {
  const rows = [
    {
      id: '10000000-0000-4000-8000-000000000001',
      slug: 'nusantara-fin',
      name: 'PT Nusantara Finansial Digital Tbk',
      region: 'Indonesia',
      industry: 'Banking & Payments',
    },
    {
      id: '10000000-0000-4000-8000-000000000002',
      slug: 'meridian-cloud-sg',
      name: 'Meridian Sovereign Cloud APAC Pte. Ltd.',
      region: 'Singapore',
      industry: 'Cloud Infrastructure',
    },
    {
      id: '10000000-0000-4000-8000-000000000003',
      slug: 'astramedika-id',
      name: 'AstraMedika Clinical Systems Tbk',
      region: 'Indonesia',
      industry: 'Digital Health',
    },
  ];
  for (const row of rows) {
    await pool.query(
      `insert into tenant_registry (id, slug, name, region, industry)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do nothing`,
      [row.id, row.slug, row.name, row.region, row.industry],
    );
  }
}

function makeLocators(
  roleExpr: string,
  roleConf: number,
  labelExpr: string,
  labelConf: number,
  testIdExpr: string,
  cssExpr: string,
  cssBrittle: boolean,
) {
  return [
    { strategy: 'aria_role', expression: roleExpr, confidencePct: roleConf, status: roleConf >= 80 ? 'selected' : 'fallback_ready' },
    { strategy: 'label_text', expression: labelExpr, confidencePct: labelConf, status: roleConf >= 80 ? 'fallback_ready' : labelConf >= 80 ? 'selected' : 'missing_in_dom' },
    { strategy: 'test_id', expression: testIdExpr, confidencePct: 0, status: 'missing_in_dom' },
    { strategy: 'css_xpath', expression: cssExpr, confidencePct: cssBrittle ? 26.4 : 72.0, status: cssBrittle ? 'brittle_broken' : 'fallback_ready' },
  ];
}

async function seedNusantaraV2(client: PoolClient): Promise<void> {
  const tenantId = '10000000-0000-4000-8000-000000000001';
  const projectId = '13000001-0000-4000-8000-000000000001';
  const qaUser = '11000001-0000-4000-8000-000000000007';
  const secUser = '11000001-0000-4000-8000-000000000012';
  const req01 = '17000001-0000-4000-8000-000000000001';
  const req02 = '17000001-0000-4000-8000-000000000002';
  const req03 = '17000001-0000-4000-8000-000000000003';

  const journeys = [
    {
      id: '21000001-0000-4000-8000-000000000001',
      behaviorMode: 'standard_journey',
      title: 'ID-SG FX Quote Checkout & Self-Healed Submit',
      targetUrl: 'http://127.0.0.1:3001/execution',
      intentPrompt: 'Open QRIS ID-SG settlement form, enter quote lock amount, verify 15s TTL banner, and submit settlement.',
      personaProfile: {
        humanLabel: 'Siti — APAC Treasury Analyst',
        typingWpm: 58,
        dwellMsMin: 450,
        dwellMsMax: 1200,
        viewport: '1440x900',
        locale: 'en-SG',
        mouseJitter: 'natural',
        networkProfile: 'fiber_apac',
      },
      status: 'healed_passed',
      selfHealedCount: 1,
      confidencePct: 98.4,
      durationMs: 6820,
      linkedRequirementId: req03,
      executedAt: '2026-12-08T03:15:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open settlement console',
          semanticSelector: "page.goto('http://127.0.0.1:3001/execution')", healedFromSelector: null,
          confidencePct: 99.8, humanWaitMs: 380, durationMs: 820, status: 'passed',
          assertionText: 'Execution console rendered with HTTP 200', viewportNote: '1440x900 · fiber_apac',
          locatorCandidates: makeLocators("getByRole('main')", 99.8, "getByRole('heading').first()", 95.0, "getByTestId('exec-shell')", 'body > #app', false),
          networkCall: 'GET /execution -> 200 OK (128ms)', consoleSignal: '0 errors · 0 pageerrors', a11yNote: 'Primary landmark verified',
        },
        {
          index: 2, actionType: 'hover', targetLabel: 'Inspect FX Quote SLA card',
          semanticSelector: "getByRole('region', { name: /fx quote/i })", healedFromSelector: null,
          confidencePct: 99.2, humanWaitMs: 410, durationMs: 620, status: 'passed',
          assertionText: 'Corridor SLA thresholds visible', viewportNote: 'Pointer jitter: natural',
          locatorCandidates: makeLocators("getByRole('region', { name: /fx quote/i })", 99.2, "getByText(/fx quote/i)", 91.5, "getByTestId('fx-sla-card')", 'section.sla-card', false),
          networkCall: 'No network call (pointer settle)', consoleSignal: '0 errors', a11yNote: 'Region aria-label present',
        },
        {
          index: 3, actionType: 'type_human', targetLabel: 'Enter EndToEndId & quote ref',
          semanticSelector: 'getByLabel(/reference|amount/i).first()', healedFromSelector: null,
          confidencePct: 99.1, humanWaitMs: 640, durationMs: 2150, status: 'passed',
          assertionText: 'Entered 24 chars at ~58 WPM cadence', viewportNote: 'Cadence: 58 WPM',
          locatorCandidates: makeLocators("getByRole('textbox').first()", 96.4, 'getByLabel(/reference|amount/i).first()', 99.1, "getByTestId('quote-ref-input')", '#quote_ref', false),
          networkCall: 'No network call (human keystroke cadence)', consoleSignal: '0 errors', a11yNote: 'Explicit <label for> bound',
        },
        {
          index: 4, actionType: 'wait_dwell', targetLabel: 'Operator visual review pause',
          semanticSelector: 'page.waitForTimeout(900)', healedFromSelector: null,
          confidencePct: 100, humanWaitMs: 900, durationMs: 900, status: 'passed',
          assertionText: 'Reviewed 15s TTL & 12 bps slippage ceiling', viewportNote: 'No layout shift',
          locatorCandidates: makeLocators("getByRole('region').first()", 99.4, 'getByText(/15s TTL/i)', 88.2, "getByTestId('ttl-summary')", '.ttl-banner', false),
          networkCall: 'Idle wait (network quiesced)', consoleSignal: '0 errors', a11yNote: 'CLS 0.02 within threshold',
        },
        {
          index: 5, actionType: 'click', targetLabel: 'Submit settlement instruction (self-healed)',
          semanticSelector: "getByRole('button', { name: /submit|confirm|settle/i })", healedFromSelector: '#legacy-btn-submit',
          confidencePct: 98.4, humanWaitMs: 340, durationMs: 1410, status: 'healed',
          assertionText: 'Legacy selector #legacy-btn-submit healed to accessible role locator', viewportNote: 'Auto-healed 98.4%',
          locatorCandidates: makeLocators("getByRole('button', { name: /submit|confirm|settle/i })", 98.4, 'getByText(/settle|submit/i)', 87.0, "getByTestId('submit-settlement')", '#legacy-btn-submit', true),
          networkCall: 'POST /api/v1/settlements -> 200 OK (184ms)', consoleSignal: '0 errors', a11yNote: 'Focus ring visible, contrast 7.2:1',
        },
        {
          index: 6, actionType: 'assert_visual', targetLabel: 'Verify pacs.002 confirmation banner',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 99.6, humanWaitMs: 290, durationMs: 920, status: 'passed',
          assertionText: 'Confirmation toast visible with zero console errors', viewportNote: 'Baseline diff < 0.1%',
          locatorCandidates: makeLocators("getByRole('status')", 99.6, "getByRole('alert')", 90.4, "getByTestId('pacs002-toast')", '.toast-ok', false),
          networkCall: 'State verified (zero failed requests)', consoleSignal: '0 errors · 0 pageerrors', a11yNote: 'Live region announced',
        },
      ],
      forensics: {
        lcpMs: 840,
        clsScore: 0.02,
        inpMs: 86,
        consoleErrorsCount: 0,
        networkFailuresCount: 0,
        a11yViolationsCount: 0,
        domTestabilityScore: 86,
        anomalies: [
          {
            code: 'QA-DOM-01',
            severity: 'medium',
            category: 'brittle_dom',
            title: 'Legacy selector #legacy-btn-submit replaced by semantic role',
            detail: 'Auto-healing recovered click execution via accessible role locator (98.4% confidence). Recommend adding explicit data-testid.',
            remediation: 'Add data-testid="submit-settlement" and retire #legacy-btn-submit references.',
          },
        ],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        '',
        "test('ID-SG FX Quote Checkout & Self-Healed Submit', async ({ page }) => {",
        "  const pageErrors: string[] = [];",
        "  page.on('pageerror', (err) => pageErrors.push(String(err)));",
        "  await page.goto('http://127.0.0.1:3001/execution', { waitUntil: 'networkidle' });",
        '  // Self-healed locator: #legacy-btn-submit -> semantic role (98.4%)',
        "  await page.getByRole('button', { name: /submit|confirm|settle/i }).first().click();",
        "  await expect(page.getByRole('status').first()).toBeVisible();",
        '  expect(pageErrors).toEqual([]);',
        '});',
      ].join('\n'),
    },
    {
      id: '21000001-0000-4000-8000-000000000002',
      behaviorMode: 'adversarial_monkey',
      title: 'Outsourced Vendor Payout — 135ms Double-Click Race Audit',
      targetUrl: 'https://legacy-vendor-payout.example/recon/payout',
      intentPrompt: 'Run adversarial monkey chaos against outsourced vendor payout form: paste boundary text, fire rapid 135ms double-click, and replay Back button.',
      personaProfile: {
        humanLabel: 'Rizky — Indonesian Chaos QA Lead',
        typingWpm: 46,
        dwellMsMin: 350,
        dwellMsMax: 950,
        viewport: '1280x800',
        locale: 'id-ID',
        mouseJitter: 'cautious',
        networkProfile: 'mobile_4g_id',
      },
      status: 'failed',
      selfHealedCount: 1,
      confidencePct: 41.2,
      durationMs: 5940,
      linkedRequirementId: req01,
      executedAt: '2026-12-08T02:40:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open vendor payout form',
          semanticSelector: "page.goto('https://legacy-vendor-payout.example/recon/payout')", healedFromSelector: null,
          confidencePct: 99.4, humanWaitMs: 420, durationMs: 1120, status: 'passed',
          assertionText: 'Legacy payout form loaded with HTTP 200', viewportNote: '1280x800 · mobile_4g_id',
          locatorCandidates: makeLocators("getByRole('main')", 96.0, "getByText(/payout/i)", 88.0, "getByTestId('payout-shell')", '#wrapper_v2', true),
          networkCall: 'GET /recon/payout -> 200 OK (412ms)', consoleSignal: '0 errors', a11yNote: 'Missing <main> landmark warning',
        },
        {
          index: 2, actionType: 'type_human', targetLabel: 'Inject boundary decimals & negative amount',
          semanticSelector: "getByRole('textbox').first()", healedFromSelector: '#inp_nominal_1',
          confidencePct: 86.2, humanWaitMs: 510, durationMs: 1240, status: 'healed',
          assertionText: 'Healed brittle #inp_nominal_1; negative amount accepted client-side without inline validation', viewportNote: 'Chaos fuzz · 46 WPM',
          locatorCandidates: makeLocators("getByRole('textbox').first()", 86.2, 'getByLabel(/nominal|amount/i)', 24.0, "getByTestId('payout-amount')", '#inp_nominal_1', true),
          networkCall: 'No network call (client validation probe)', consoleSignal: '0 errors', a11yNote: 'Input missing <label for> binding',
        },
        {
          index: 3, actionType: 'paste_boundary', targetLabel: 'Paste 512-char reference & inert script string',
          semanticSelector: "getByRole('textbox').nth(1)", healedFromSelector: null,
          confidencePct: 92.0, humanWaitMs: 260, durationMs: 590, status: 'passed',
          assertionText: 'Input accepted boundary string without executing inline script', viewportNote: 'Clipboard boundary fuzz',
          locatorCandidates: makeLocators("getByRole('textbox').nth(1)", 92.0, 'getByLabel(/ref/i)', 34.0, "getByTestId('payout-ref')", '#txt_ref_2', true),
          networkCall: 'Client maxlength check skipped', consoleSignal: '0 script exec', a11yNote: 'No aria-describedby error text',
        },
        {
          index: 4, actionType: 'double_click_race', targetLabel: 'Rapid 135ms double-click race on #btn_kirim_2',
          semanticSelector: "getByRole('button', { name: /kirim|submit|send/i })", healedFromSelector: '#btn_kirim_2',
          confidencePct: 38.6, humanWaitMs: 135, durationMs: 520, status: 'failed',
          assertionText: 'FAIL: 2x POST /payout/send returned 200/200 within 135ms (missing Idempotency-Key & disabled lock)', viewportNote: 'RACE DETECTED (135ms)',
          locatorCandidates: makeLocators("getByRole('button', { name: /kirim|submit|send/i })", 84.5, 'getByText(/kirim/i)', 76.0, "getByTestId('payout-submit')", '#btn_kirim_2', true),
          networkCall: '2x POST /payout/send -> 200 / 200 DUPLICATE (135ms)', consoleSignal: 'WARN: Missing Idempotency-Key header on POST', a11yNote: 'Missing aria-busy lock on submit',
        },
        {
          index: 5, actionType: 'back_nav_probe', targetLabel: 'Browser Back -> Forward stale receipt probe',
          semanticSelector: 'page.goBack(); page.goForward()', healedFromSelector: null,
          confidencePct: 49.0, humanWaitMs: 390, durationMs: 840, status: 'failed',
          assertionText: 'FAIL: Unhandled TypeError reading receipt.id after history popstate replay', viewportNote: 'History navigation chaos',
          locatorCandidates: makeLocators("getByRole('status')", 44.0, 'getByText(/sukses|receipt/i)', 61.0, "getByTestId('receipt-box')", '.result_box > span', true),
          networkCall: 'GET /recon/payout/receipt -> 200 {"err":"null"}', consoleSignal: "TypeError: Cannot read properties of undefined (reading 'id')", a11yNote: 'No role="alert" announcement',
        },
        {
          index: 6, actionType: 'hover', targetLabel: 'Audit inline onclick & Web Storage leaks',
          semanticSelector: "getByRole('form').first()", healedFromSelector: null,
          confidencePct: 91.0, humanWaitMs: 280, durationMs: 710, status: 'passed',
          assertionText: 'Detected inline onclick handler and localStorage jwt_token write', viewportNote: 'CSP migration blocker',
          locatorCandidates: makeLocators("getByRole('form').first()", 91.0, "getByText(/payout/i)", 82.0, "getByTestId('payout-form')", 'form#frm_1', true),
          networkCall: 'Passive DOM listener scan', consoleSignal: 'CSP Warning: inline onclick="sendNow()"', a11yNote: 'Keyboard focus contrast low',
        },
        {
          index: 7, actionType: 'assert_visual', targetLabel: 'Capture forensic chaos evidence digest',
          semanticSelector: "getByRole('alert')", healedFromSelector: null,
          confidencePct: 41.2, humanWaitMs: 290, durationMs: 920, status: 'failed',
          assertionText: 'FAIL: 2 critical/high forensic anomalies captured for Red Team escalation', viewportNote: 'CLS 0.19 · INP 418ms',
          locatorCandidates: makeLocators("getByRole('alert')", 92.0, 'getByText(/error|gagal/i)', 64.0, "getByTestId('payout-alert')", '.alert-legacy', true),
          networkCall: 'Digest bound to 2 anomalies', consoleSignal: '2 errors captured', a11yNote: '2 unlabelled controls flagged',
        },
      ],
      forensics: {
        lcpMs: 1840,
        clsScore: 0.19,
        inpMs: 418,
        consoleErrorsCount: 2,
        networkFailuresCount: 1,
        a11yViolationsCount: 2,
        domTestabilityScore: 38,
        anomalies: [
          {
            code: 'QA-RACE-01',
            severity: 'critical',
            category: 'missing_idempotency',
            title: '135ms Double-Click Duplicate Payout on POST /payout/send',
            detail: 'Concurrent click test fired 2x POST /payout/send inside 135ms; both returned HTTP 200 OK with zero Idempotency-Key check and no button disable lock — high double-disbursement risk.',
            remediation: 'Disable #btn_kirim_2 immediately on pointerdown, attach scoped UUID Idempotency-Key, and enforce HTTP 409 conflict on replay.',
          },
          {
            code: 'QA-EXC-01',
            severity: 'high',
            category: 'unhandled_exception',
            title: 'Unhandled TypeError on Browser Back Navigation',
            detail: 'Popstate replay after payout submission dereferenced undefined receipt.id and exposed HTTP 200 {"err":"null"} silent error payload.',
            remediation: 'Guard null receipt state, return HTTP 404/409 envelopes, and clear transient flags on navigation.',
          },
        ],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        '',
        "test('Outsourced Vendor Payout — 135ms Double-Click Race Audit', async ({ page }) => {",
        '  let mutationPosts = 0;',
        "  const pageErrors: string[] = [];",
        "  page.on('pageerror', (err) => pageErrors.push(String(err)));",
        "  page.on('request', (req) => { if (req.method() === 'POST' && req.url().includes('/payout/send')) mutationPosts += 1; });",
        "  await page.goto('https://legacy-vendor-payout.example/recon/payout', { waitUntil: 'networkidle' });",
        "  const btn = page.getByRole('button', { name: /kirim|submit|send/i }).first();",
        '  await Promise.all([btn.click(), btn.click()]);',
        '  await page.waitForTimeout(400);',
        "  expect(mutationPosts, 'Duplicate POST fired inside 135ms').toBeLessThanOrEqual(1);",
        '  await page.goBack();',
        '  expect(pageErrors).toEqual([]);',
        '});',
      ].join('\n'),
    },
    {
      id: '21000001-0000-4000-8000-000000000003',
      behaviorMode: 'accessibility_keyboard',
      title: 'pacs.008 Legal Hold — Keyboard Tab & Focus-Ring Audit',
      targetUrl: 'http://127.0.0.1:3001/sources',
      intentPrompt: 'Traverse Evidence Sources purely via Tab/Enter/Escape keys, verify ISO20022-pacs008-Clearing-Rules.md legal hold lock, and recover focus-ring contrast.',
      personaProfile: {
        humanLabel: 'Arif — Accessibility & VPN Auditor',
        typingWpm: 64,
        dwellMsMin: 350,
        dwellMsMax: 900,
        viewport: '1440x900',
        locale: 'en-US',
        mouseJitter: 'focused',
        networkProfile: 'corp_vpn',
      },
      status: 'healed_passed',
      selfHealedCount: 1,
      confidencePct: 96.8,
      durationMs: 4320,
      linkedRequirementId: req02,
      executedAt: '2026-12-08T01:55:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open sources registry',
          semanticSelector: "page.goto('http://127.0.0.1:3001/sources')", healedFromSelector: null,
          confidencePct: 99.7, humanWaitMs: 360, durationMs: 890, status: 'passed',
          assertionText: 'All 3 seeded sources loaded', viewportNote: '1440x900 · corp_vpn',
          locatorCandidates: makeLocators("getByRole('main')", 99.7, "getByRole('heading').first()", 96.0, "getByTestId('sources-page')", '#sources-root', false),
          networkCall: 'GET /sources -> 200 OK (154ms)', consoleSignal: '0 errors', a11yNote: 'Heading hierarchy h1 -> h2 clean',
        },
        {
          index: 2, actionType: 'keyboard_tab', targetLabel: 'Tab across primary source filters',
          semanticSelector: "page.keyboard.press('Tab')", healedFromSelector: null,
          confidencePct: 97.6, humanWaitMs: 320, durationMs: 610, status: 'passed',
          assertionText: 'Sequential Tab order reaches searchbox and verify button logically', viewportNote: 'Keyboard-only mode',
          locatorCandidates: makeLocators("getByRole('navigation')", 97.6, 'getByLabel(/search/i)', 91.2, "getByTestId('nav-bar')", 'nav > a', false),
          networkCall: 'No network call (focus order)', consoleSignal: '0 errors', a11yNote: 'tabIndex=0 order valid',
        },
        {
          index: 3, actionType: 'type_human', targetLabel: 'Filter pacs.008 via keyboard',
          semanticSelector: "getByRole('searchbox')", healedFromSelector: null,
          confidencePct: 99.3, humanWaitMs: 390, durationMs: 980, status: 'passed',
          assertionText: 'Narrowed to ISO20022 source at 64 WPM', viewportNote: 'Cadence: 64 WPM',
          locatorCandidates: makeLocators("getByRole('searchbox')", 99.3, 'getByLabel(/filter|search/i)', 93.4, "getByTestId('source-search')", 'input[type="search"]', false),
          networkCall: 'Client filter applied', consoleSignal: '0 errors', a11yNote: 'Accessible name present',
        },
        {
          index: 4, actionType: 'keyboard_tab', targetLabel: 'Recover focus-ring on icon verify button',
          semanticSelector: "getByRole('button', { name: /verify/i })", healedFromSelector: '.icon-btn-verify',
          confidencePct: 95.8, humanWaitMs: 300, durationMs: 600, status: 'healed',
          assertionText: 'Healed unlabelled icon focus target to semantic button role; focus-visible ring restored', viewportNote: 'Healed focus ring',
          locatorCandidates: makeLocators("getByRole('button', { name: /verify/i })", 95.8, 'getByLabel(/verify/i)', 62.0, "getByTestId('verify-source-btn')", '.icon-btn-verify', true),
          networkCall: 'No network call (AXTree audit)', consoleSignal: '0 errors', a11yNote: 'WCAG 2.4.7 focus-visible hint logged',
        },
        {
          index: 5, actionType: 'click', targetLabel: 'Activate verify via Enter key',
          semanticSelector: "page.keyboard.press('Enter')", healedFromSelector: null,
          confidencePct: 99.4, humanWaitMs: 280, durationMs: 690, status: 'passed',
          assertionText: 'Verify response HTTP 200 triggered purely by keyboard', viewportNote: 'WCAG 2.1.1 OK',
          locatorCandidates: makeLocators("getByRole('button', { name: /verify/i })", 99.4, 'getByText(/verify/i)', 90.0, "getByTestId('verify-btn')", 'button.verify', false),
          networkCall: 'GET /api/v1/sources/verify -> 200 OK (112ms)', consoleSignal: '0 errors', a11yNote: 'Focus ring visible, contrast 7.2:1',
        },
        {
          index: 6, actionType: 'assert_visual', targetLabel: 'Confirm delete remains locked under legal hold',
          semanticSelector: "getByRole('button', { name: /delete/i })", healedFromSelector: null,
          confidencePct: 96.8, humanWaitMs: 210, durationMs: 550, status: 'passed',
          assertionText: 'aria-disabled="true" announced cleanly for legal-hold locked source', viewportNote: 'WCAG 2.2 AA advisory',
          locatorCandidates: makeLocators("getByRole('button', { name: /delete/i })", 96.8, 'getByLabel(/delete/i)', 89.0, "getByTestId('delete-btn')", 'button.danger', false),
          networkCall: 'Zero DELETE requests sent', consoleSignal: '0 errors', a11yNote: 'aria-disabled state exposed',
        },
      ],
      forensics: {
        lcpMs: 760,
        clsScore: 0.01,
        inpMs: 62,
        consoleErrorsCount: 0,
        networkFailuresCount: 0,
        a11yViolationsCount: 1,
        domTestabilityScore: 84,
        anomalies: [
          {
            code: 'QA-A11Y-02',
            severity: 'medium',
            category: 'a11y_violation',
            title: 'Low-visibility focus outline recovered on icon verify control',
            detail: 'Compact icon action lacked an explicit aria-label and high-contrast :focus-visible ring; semantic button fallback preserved keyboard operability.',
            remediation: 'Add aria-label="Verify source checksum" and enforce a 2px :focus-visible ring meeting 3:1 contrast.',
          },
        ],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        '',
        "test('pacs.008 Legal Hold — Keyboard Tab & Focus-Ring Audit', async ({ page }) => {",
        "  await page.goto('http://127.0.0.1:3001/sources', { waitUntil: 'networkidle' });",
        "  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');",
        "  await expect(page.locator(':focus')).toBeVisible();",
        "  await expect(page.getByText(/legal hold/i).first()).toBeVisible();",
        '});',
      ].join('\n'),
    },
    {
      id: '21000001-0000-4000-8000-000000000004',
      behaviorMode: 'slow_network_chaos',
      title: 'Mobile 4G 1850ms RTT Resilience — Requirement Review Flow',
      targetUrl: 'http://127.0.0.1:3001/requirements',
      intentPrompt: 'Throttle network to 1850ms RTT mobile 4G packet loss, verify REQ-01 idempotency detail drawer, and ensure retry button stays locked while in-flight.',
      personaProfile: {
        humanLabel: 'Dewi — Regional Mobile Ops Tester',
        typingWpm: 52,
        dwellMsMin: 500,
        dwellMsMax: 1300,
        viewport: '1280x800',
        locale: 'id-ID',
        mouseJitter: 'cautious',
        networkProfile: 'mobile_4g_id',
      },
      status: 'passed',
      selfHealedCount: 0,
      confidencePct: 97.4,
      durationMs: 7210,
      linkedRequirementId: req01,
      executedAt: '2026-12-08T01:10:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open requirements view',
          semanticSelector: "page.goto('http://127.0.0.1:3001/requirements')", healedFromSelector: null,
          confidencePct: 99.6, humanWaitMs: 420, durationMs: 920, status: 'passed',
          assertionText: 'Shell rendered immediately prior to API hydration', viewportNote: '1280x800 · mobile_4g_id',
          locatorCandidates: makeLocators("getByRole('main')", 99.6, "getByRole('heading').first()", 95.8, "getByTestId('req-page')", '#req-root', false),
          networkCall: 'GET /requirements -> 200 OK (190ms)', consoleSignal: '0 errors', a11yNote: 'Main landmark OK',
        },
        {
          index: 2, actionType: 'network_throttle', targetLabel: 'Inject 1850ms RTT / 4G packet loss',
          semanticSelector: "page.route('**/*', slow4gDelay1850ms)", healedFromSelector: null,
          confidencePct: 99.1, humanWaitMs: 1850, durationMs: 2140, status: 'passed',
          assertionText: 'Loading state rendered without layout shift overflow', viewportNote: '1850ms RTT · mobile_4g_id',
          locatorCandidates: makeLocators("getByRole('progressbar')", 94.0, 'getByText(/loading/i)', 86.0, "getByTestId('loading-state')", '.skeleton', false),
          networkCall: 'GET /api/v1/requirements -> 200 OK (1884ms throttled)', consoleSignal: '0 errors', a11yNote: 'aria-busy="true" exposed',
        },
        {
          index: 3, actionType: 'type_human', targetLabel: 'Filter REQ-01 during background poll',
          semanticSelector: "getByRole('searchbox')", healedFromSelector: null,
          confidencePct: 97.9, humanWaitMs: 480, durationMs: 1320, status: 'passed',
          assertionText: 'Delayed poll did not overwrite active operator input', viewportNote: 'Cadence: 52 WPM',
          locatorCandidates: makeLocators("getByRole('searchbox')", 97.9, 'getByLabel(/search/i)', 92.4, "getByTestId('req-search')", 'input[type="search"]', false),
          networkCall: 'Background poll 200 OK (1610ms)', consoleSignal: '0 errors', a11yNote: 'Focus retained cleanly',
        },
        {
          index: 4, actionType: 'double_click_race', targetLabel: 'Retry verify click during active spinner',
          semanticSelector: "getByRole('button', { name: /verify|citation/i })", healedFromSelector: null,
          confidencePct: 98.1, humanWaitMs: 390, durationMs: 1620, status: 'passed',
          assertionText: 'Button stayed disabled during in-flight fetch (zero duplicate calls)', viewportNote: 'In-flight lock verified',
          locatorCandidates: makeLocators("getByRole('button', { name: /verify|citation/i })", 98.1, 'getByText(/verify/i)', 90.0, "getByTestId('verify-citation-btn')", 'button.verify-cit', false),
          networkCall: 'GET /api/v1/sources/verify -> 200 OK (1855ms · 1 req)', consoleSignal: '0 errors', a11yNote: 'Disabled state announced',
        },
        {
          index: 5, actionType: 'click', targetLabel: 'Dismiss citation drawer after settle',
          semanticSelector: "getByRole('button', { name: /close|dismiss/i })", healedFromSelector: null,
          confidencePct: 96.4, humanWaitMs: 260, durationMs: 630, status: 'passed',
          assertionText: 'Drawer dismissed and focus restored cleanly', viewportNote: 'INP 274ms',
          locatorCandidates: makeLocators("getByRole('button', { name: /close|dismiss/i })", 96.4, 'getByLabel(/close/i)', 91.0, "getByTestId('drawer-close')", '.drawer-close', false),
          networkCall: 'No extra requests dispatched', consoleSignal: '0 errors', a11yNote: 'Focus restored to trigger',
        },
        {
          index: 6, actionType: 'assert_visual', targetLabel: 'Assert Core Web Vitals & retry resilience',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 97.4, humanWaitMs: 240, durationMs: 580, status: 'passed',
          assertionText: 'LCP 2680ms · CLS 0.08 · zero duplicate submissions under 1850ms RTT', viewportNote: 'LCP 2680ms',
          locatorCandidates: makeLocators("getByRole('status')", 97.4, "getByRole('alert')", 89.2, "getByTestId('toast-ok')", '[role="status"]', false),
          networkCall: '1/1 request completed cleanly', consoleSignal: '0 errors', a11yNote: 'Contrast 7.2:1 verified',
        },
      ],
      forensics: {
        lcpMs: 2680,
        clsScore: 0.08,
        inpMs: 274,
        consoleErrorsCount: 0,
        networkFailuresCount: 0,
        a11yViolationsCount: 0,
        domTestabilityScore: 88,
        anomalies: [],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        '',
        "test('Mobile 4G 1850ms RTT Resilience — Requirement Review Flow', async ({ page }) => {",
        "  await page.route('**/*', async (route) => {",
        '    await new Promise((r) => setTimeout(r, 1850));',
        '    await route.continue();',
        '  });',
        "  await page.goto('http://127.0.0.1:3001/requirements', { waitUntil: 'domcontentloaded' });",
        "  await expect(page.getByText(/REQ-01/i).first()).toBeVisible({ timeout: 10000 });",
        '});',
      ].join('\n'),
    },
  ];

  for (const j of journeys) {
    const digest = sha256Hex(`${tenantId}:${j.id}:${j.behaviorMode}:${j.status}`);
    await client.query(
      `insert into qa_automation_journeys
         (id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
          status, self_healed_count, confidence_pct, duration_ms, steps_json,
          playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
          behavior_mode, forensics_json)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
       on conflict (id) do update set
         title = excluded.title,
         target_url = excluded.target_url,
         intent_prompt = excluded.intent_prompt,
         persona_profile = excluded.persona_profile,
         status = excluded.status,
         self_healed_count = excluded.self_healed_count,
         confidence_pct = excluded.confidence_pct,
         duration_ms = excluded.duration_ms,
         steps_json = excluded.steps_json,
         playwright_spec = excluded.playwright_spec,
         linked_requirement_id = excluded.linked_requirement_id,
         evidence_digest = excluded.evidence_digest,
         executed_at = excluded.executed_at,
         behavior_mode = excluded.behavior_mode,
         forensics_json = excluded.forensics_json`,
      [
        j.id,
        tenantId,
        projectId,
        j.title,
        j.targetUrl,
        j.intentPrompt,
        JSON.stringify(j.personaProfile),
        j.status,
        j.selfHealedCount,
        j.confidencePct,
        j.durationMs,
        JSON.stringify(j.steps),
        j.playwrightSpec,
        j.linkedRequirementId,
        digest,
        qaUser,
        j.executedAt,
        j.behaviorMode,
        JSON.stringify(j.forensics),
      ],
    );
  }

  const discoveries = [
    {
      id: '22000001-0000-4000-8000-000000000001',
      artifactKind: 'live_sandbox_crawl',
      handoverVerdict: 'takeover_ready',
      targetUrl: 'http://127.0.0.1:3001',
      targetLabel: 'DocTest Forge Self-Sandbox Web BFF',
      authMode: 'self_sandbox_probe',
      attestationNote: 'First-party local sandbox web BFF owned by engineering verification team.',
      inspectionMode: 'live_safe_get_sandbox',
      status: 'completed',
      securityScore: 92,
      discoveredAt: '2026-12-08T01:20:00.000Z',
      routes: [
        { path: '/login', method: 'GET', purpose: 'Persona authentication & tenant switching portal', authRequired: false, dataSensitivity: 'internal' },
        { path: '/execution', method: 'GET', purpose: 'Test execution & forensic QA behavior studio', authRequired: true, dataSensitivity: 'internal' },
        { path: '/security', method: 'GET', purpose: '12-probe Red Team & findings governance view', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/health', method: 'GET', purpose: 'API liveness health probe', authRequired: false, dataSensitivity: 'public' },
        { path: '/api/v1/me', method: 'GET', purpose: 'Authenticated session & RBAC capabilities', authRequired: true, dataSensitivity: 'internal' },
      ],
      inferredRequirements: [
        { code: 'REQ-BF-01', title: 'Strict CSP Frame-Ancestors None', statement: 'Web BFF SHALL deny third-party iframe embedding via CSP frame-ancestors none and X-Frame-Options DENY.', category: 'security' },
        { code: 'REQ-BF-02', title: 'HttpOnly SameSite Session Cookie', statement: 'Authentication tokens SHALL never be exposed to JavaScript document.cookie or Web Storage.', category: 'security' },
        { code: 'REQ-BF-03', title: 'Bounded API Proxy Timeout', statement: 'BFF proxy routes SHALL bound upstream waits and return clean RFC-9457 error envelopes.', category: 'resilience' },
      ],
      architectureBlueprint: `# Brownfield Self-Sandbox Blueprint\n\n- **Target**: \`http://127.0.0.1:3001\`\n- **Artifact Kind**: \`live_sandbox_crawl\`\n- **Handover Verdict**: \`takeover_ready\` (**92/100**)\n\nPassive GET inspection confirmed strict clickjacking protection, MIME-sniffing suppression, HttpOnly session cookie hygiene, and clean BFF proxy isolation.`,
      headerChecks: [
        { header: 'X-Content-Type-Options', status: 'present', observedValue: 'nosniff', recommendation: 'Maintain nosniff on all assets and responses.' },
        { header: 'X-Frame-Options', status: 'present', observedValue: 'DENY', recommendation: 'Keep DENY enforced at ingress.' },
        { header: 'Referrer-Policy', status: 'present', observedValue: 'no-referrer', recommendation: 'Prevent referrer leakage across origins.' },
        { header: 'Strict-Transport-Security', status: 'advisory', observedValue: 'Plain HTTP loopback sandbox', recommendation: 'Enable HSTS on TLS production ingress.' },
      ],
      qaScenarios: [
        { title: 'Persona Switch & Navigation Check', persona: 'Platform Admin', intent: 'Switch tenants safely and verify RBAC menus.' },
      ],
      forensics: {
        scorecard: {
          overallScore: 92,
          apiClarityScore: 94,
          domTestabilityScore: 88,
          securityHygieneScore: 93,
          resilienceIdempotencyScore: 94,
          docsCompletenessScore: 90,
        },
        smells: [],
        domInventory: [
          { tag: 'button', label: 'Sign In', rawSelector: 'button[type="submit"]', recommendedLocator: "getByRole('button', { name: /sign in/i })", testability: 'resilient' },
          { tag: 'nav', label: 'Primary Navigation', rawSelector: 'nav.sidebar', recommendedLocator: "getByRole('navigation')", testability: 'resilient' },
        ],
        synthesizedOpenApiYaml: [
          'openapi: 3.1.0',
          'info:',
          '  title: DocTest Forge Self-Sandbox Web BFF',
          '  version: 1.0.0',
          'servers:',
          '  - url: http://127.0.0.1:3001',
          'paths:',
          '  /api/v1/health:',
          '    get:',
          '      summary: API liveness probe',
          "      responses: { '200': { description: OK } }",
          '  /api/v1/me:',
          '    get:',
          '      summary: Session and RBAC context',
          "      responses: { '200': { description: OK }, '401': { description: Unauthorized } }",
        ].join('\n'),
        synthesizedErdDdl: [
          '-- Synthesized PostgreSQL 17 DDL for DocTest Forge Self-Sandbox Web BFF',
          'create table sessions (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  token_hash text not null unique,',
          '  expires_at timestamptz not null,',
          '  created_at timestamptz not null default now()',
          ');',
          'alter table sessions enable row level security;',
          'alter table sessions force row level security;',
          '',
          'create table audit_events (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  session_id uuid references sessions(id),',
          '  action text not null,',
          '  event_hash text not null,',
          '  created_at timestamptz not null default now()',
          ');',
          'alter table audit_events enable row level security;',
          'alter table audit_events force row level security;',
        ].join('\n'),
      },
    },
    {
      id: '22000001-0000-4000-8000-000000000002',
      artifactKind: 'html_dom',
      handoverVerdict: 'reject_vendor_handover',
      targetUrl: 'https://legacy-recon.internal-handover.example/recon.php',
      targetLabel: 'Legacy Resigned-Engineer PHP/jQuery Recon Portal (No Docs)',
      authMode: 'authorized_internal_division',
      attestationNote: 'Internal handover audit ticket #HO-2026-089 — outgoing engineer left zero OpenAPI or README.',
      inspectionMode: 'blueprint_deconstruction',
      status: 'completed',
      securityScore: 42,
      discoveredAt: '2026-12-07T19:40:00.000Z',
      routes: [
        { path: '/recon/submit.php', method: 'POST', purpose: 'Legacy form POST reconciling daily settlement batches without CSRF or Idempotency-Key', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/ajax/payout_exec.php', method: 'POST', purpose: 'jQuery $.ajax() payout trigger discovered in inline script block', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/recon/export.php', method: 'GET', purpose: 'Anchor link downloading unpaginated CSV reconciliation dump', authRequired: true, dataSensitivity: 'regulated' },
      ],
      inferredRequirements: [
        { code: 'REQ-BF-11', title: 'Migrate JWT Out of localStorage to HttpOnly Cookie', statement: 'Session tokens SHALL be stored strictly in HttpOnly; Secure; SameSite=Lax cookies hashed in PostgreSQL.', category: 'security' },
        { code: 'REQ-BF-12', title: 'Enforce CSRF & Idempotency-Key on /recon/submit.php', statement: 'Reconciliation and payout POST handlers SHALL reject missing CSRF tokens or duplicate Idempotency-Key collisions with HTTP 403/409.', category: 'resilience' },
        { code: 'REQ-BF-13', title: 'Replace Brittle Selectors & Inline onclick Handlers', statement: 'Action triggers (#btn_kirim_2, #inp_ref_1) SHALL adopt data-testid, <label for>, and bundled addEventListener calls for CSP compatibility.', category: 'functional' },
      ],
      architectureBlueprint: `# Legacy Handover Rejection Report\n\n- **Target**: \`https://legacy-recon.internal-handover.example/recon.php\`\n- **Artifact Kind**: \`html_dom\`\n- **Handover Verdict**: \`reject_vendor_handover\` (**42/100**)\n\nSevere security and testability defects detected: JWT persisted in \`localStorage\`, inline \`onclick=\` blocking strict CSP, missing CSRF/Idempotency-Key on POST forms, and brittle dynamic IDs (\`#btn_kirim_2\`).`,
      headerChecks: [
        { header: 'Strict-Transport-Security', status: 'present', observedValue: 'HTTPS scheme declared', recommendation: 'Verify HSTS max-age=31536000; includeSubDomains.' },
        { header: 'Content-Security-Policy', status: 'missing', observedValue: 'Blocked by inline onclick="kirimData()"', recommendation: 'Remove inline handlers before enabling nonce CSP.' },
        { header: 'X-Frame-Options', status: 'advisory', observedValue: 'Unverified (passive HTML snapshot)', recommendation: 'Return X-Frame-Options: DENY.' },
      ],
      qaScenarios: [
        { title: 'Double-Click Payout Race Probe', persona: 'QA Automation Lead', intent: 'Fire rapid 135ms double-click against #btn_kirim_2 and prove duplicate POST /ajax/payout_exec.php.' },
        { title: 'XSS Storage Exfiltration Verification', persona: 'Red Team Assessor', intent: 'Confirm migration removes auth tokens from localStorage.' },
      ],
      forensics: {
        scorecard: {
          overallScore: 42,
          apiClarityScore: 44,
          domTestabilityScore: 31,
          securityHygieneScore: 32,
          resilienceIdempotencyScore: 48,
          docsCompletenessScore: 38,
        },
        smells: [
          {
            code: 'DEBT-01',
            severity: 'critical',
            category: 'auth_hygiene',
            title: 'JWT token stored in localStorage.setItem("jwt_token")',
            evidence: 'Inline <script> writes bearer JWT directly to window.localStorage, exposing sessions to any XSS payload.',
            takeoverAction: 'Replace with opaque HttpOnly; Secure; SameSite=Lax session cookies verified server-side.',
          },
          {
            code: 'DEBT-02',
            severity: 'high',
            category: 'brittle_dom',
            title: 'Brittle dynamic button selector #btn_kirim_2',
            evidence: 'Submit button uses non-semantic numeric ID #btn_kirim_2 with no data-testid contract.',
            takeoverAction: 'Add data-testid="recon-submit-btn" and bind Playwright tests to getByRole("button", { name: /kirim/i }).',
          },
          {
            code: 'DEBT-03',
            severity: 'high',
            category: 'auth_hygiene',
            title: 'Inline onclick="kirimData()" blocks strict CSP',
            evidence: 'HTML markup embeds inline JavaScript handlers on mutating submit controls.',
            takeoverAction: 'Move handlers into bundled modules via addEventListener to enforce strict script-src CSP.',
          },
          {
            code: 'DEBT-04',
            severity: 'high',
            category: 'missing_idempotency',
            title: 'POST /recon/submit.php lacks CSRF & Idempotency-Key',
            evidence: '<form action="/recon/submit.php" method="POST"> has zero hidden CSRF or idempotency fields.',
            takeoverAction: 'Add HMAC x-csrf-token guard and scoped UUID Idempotency-Key persistence.',
          },
          {
            code: 'DEBT-05',
            severity: 'medium',
            category: 'a11y_gap',
            title: 'Unlabelled <input id="inp_ref_1"> and icon-only action',
            evidence: 'Missing <label for="inp_ref_1"> and aria-label on icon submit control.',
            takeoverAction: 'Add explicit <label for> elements and aria-label attributes for WCAG 2.2 AA.',
          },
        ],
        domInventory: [
          { tag: 'form', label: '/recon/submit.php', rawSelector: 'form#frm_recon_1', recommendedLocator: "getByRole('form', { name: /recon/i })", testability: 'brittle' },
          { tag: 'input', label: 'inp_ref_1', rawSelector: '#inp_ref_1', recommendedLocator: "getByRole('textbox', { name: /reference/i })", testability: 'brittle' },
          { tag: 'input', label: 'nominal_transfer', rawSelector: '.css-19b5e', recommendedLocator: "getByLabel(/amount|nominal/i)", testability: 'brittle' },
          { tag: 'button', label: 'Kirim Recon', rawSelector: '#btn_kirim_2', recommendedLocator: "getByRole('button', { name: /kirim/i })", testability: 'brittle' },
        ],
        synthesizedOpenApiYaml: [
          'openapi: 3.1.0',
          'info:',
          '  title: Legacy PHP/jQuery Recon Portal (Forensic Draft)',
          '  version: 0.1.0-forensic',
          'servers:',
          '  - url: https://legacy-recon.internal-handover.example',
          'paths:',
          '  /recon/submit.php:',
          '    post:',
          '      summary: Submit daily reconciliation batch',
          '      parameters:',
          '        - in: header',
          '          name: Idempotency-Key',
          '          required: true',
          '          schema: { type: string, format: uuid }',
          "      responses: { '200': { description: OK }, '403': { description: CSRF Denied }, '409': { description: Duplicate } }",
          '  /ajax/payout_exec.php:',
          '    post:',
          '      summary: Execute settlement payout',
          "      responses: { '200': { description: OK }, '401': { description: Unauthorized }, '409': { description: Conflict } }",
        ].join('\n'),
        synthesizedErdDdl: [
          '-- Synthesized PostgreSQL 17 DDL for Legacy Recon Portal',
          'create table recon_batches (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  reference_code text not null unique,',
          "  status text not null default 'pending',",
          '  idempotency_key text unique,',
          '  created_at timestamptz not null default now(),',
          '  updated_at timestamptz not null default now()',
          ');',
          'alter table recon_batches enable row level security;',
          'alter table recon_batches force row level security;',
          '',
          'create table payouts (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  recon_batches_id uuid references recon_batches(id) on delete cascade,',
          '  nominal_transfer numeric(18,2) not null default 0,',
          "  status text not null default 'pending',",
          '  created_at timestamptz not null default now()',
          ');',
          'alter table payouts enable row level security;',
          'alter table payouts force row level security;',
        ].join('\n'),
      },
    },
    {
      id: '22000001-0000-4000-8000-000000000003',
      artifactKind: 'har_trace',
      handoverVerdict: 'conditional_remediation',
      targetUrl: 'https://vendor-payout-sandbox.example/api/v1/payouts',
      targetLabel: 'Outsourced Vendor Payout Sandbox HAR Capture',
      authMode: 'vendor_written_consent',
      attestationNote: 'Written vendor handover consent #VPS-2026-204 with sanitized DevTools HAR capture.',
      inspectionMode: 'blueprint_deconstruction',
      status: 'completed',
      securityScore: 64,
      discoveredAt: '2026-12-07T16:15:00.000Z',
      routes: [
        { path: '/api/v1/payouts', method: 'POST', purpose: 'HAR observed HTTP 200 (1840ms) returning SQLSTATE error inside JSON body', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/payouts/{id}', method: 'GET', purpose: 'HAR observed HTTP 200 (142ms) fetching payout status by normalized ID', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/settlements/ledger', method: 'GET', purpose: 'HAR observed HTTP 200 (1180ms) with wildcard Access-Control-Allow-Origin: *', authRequired: true, dataSensitivity: 'regulated' },
      ],
      inferredRequirements: [
        { code: 'REQ-BF-21', title: 'Eliminate Silent HTTP 200 SQLSTATE Error Responses', statement: 'API handlers SHALL never wrap SQLSTATE/database exceptions inside HTTP 200 payloads; return canonical RFC-9457 HTTP 4xx/5xx envelopes.', category: 'resilience' },
        { code: 'REQ-BF-22', title: 'Index Slow Payout Query Below 500ms p95', statement: 'POST /api/v1/payouts and GET /api/v1/settlements/ledger SHALL meet < 500ms p95 latency via composite tenant indexes.', category: 'functional' },
        { code: 'REQ-BF-23', title: 'Replace Wildcard CORS With Explicit Origin Allowlist', statement: 'Vendor payout API SHALL remove Access-Control-Allow-Origin: * and deny untrusted origins with HTTP 403.', category: 'security' },
      ],
      architectureBlueprint: `# Outsourced Vendor HAR Forensic Audit\n\n- **Target**: \`https://vendor-payout-sandbox.example/api/v1/payouts\`\n- **Artifact Kind**: \`har_trace\`\n- **Handover Verdict**: \`conditional_remediation\` (**64/100**)\n\nHAR traffic inspection exposed a critical **silent HTTP 200 SQLSTATE error** contract, **1840ms** slow unindexed payout endpoint, wildcard CORS header, and missing \`Idempotency-Key\` on mutations.`,
      headerChecks: [
        { header: 'Access-Control-Allow-Origin', status: 'missing', observedValue: 'Wildcard * observed in HAR', recommendation: 'Restrict CORS strictly to approved frontend origins.' },
        { header: 'Strict-Transport-Security', status: 'present', observedValue: 'HTTPS scheme declared', recommendation: 'Maintain HSTS max-age=31536000.' },
        { header: 'X-Content-Type-Options', status: 'advisory', observedValue: 'Absent from HAR sample', recommendation: 'Set nosniff on all JSON API responses.' },
      ],
      qaScenarios: [
        { title: 'Silent HTTP 200 Error Contract Probe', persona: 'QA Automation Lead', intent: 'Send malformed payout payload and verify API returns HTTP 400/422 instead of 200 SQLSTATE.' },
      ],
      forensics: {
        scorecard: {
          overallScore: 64,
          apiClarityScore: 68,
          domTestabilityScore: 72,
          securityHygieneScore: 58,
          resilienceIdempotencyScore: 52,
          docsCompletenessScore: 68,
        },
        smells: [
          {
            code: 'DEBT-01',
            severity: 'critical',
            category: 'silent_error_contract',
            title: 'Silent HTTP 200 error leaking SQLSTATE on /api/v1/payouts',
            evidence: 'HAR response returned HTTP 200 with body {"err":"SQLSTATE[23505] duplicate key"} masking failure from APM alerting.',
            takeoverAction: 'Return HTTP 409 Conflict with clean ErrorEnvelope and strip raw database error strings.',
          },
          {
            code: 'DEBT-02',
            severity: 'high',
            category: 'undocumented_endpoint',
            title: 'Slow unindexed endpoint latency (1840ms on /api/v1/payouts)',
            evidence: 'POST /api/v1/payouts took 1840ms (> 1000ms SLO budget) during normal sandbox load.',
            takeoverAction: 'Run EXPLAIN ANALYZE, add composite (tenant_id, status, created_at) index, and decouple webhook dispatch.',
          },
          {
            code: 'DEBT-03',
            severity: 'high',
            category: 'auth_hygiene',
            title: 'Wildcard CORS header on /api/v1/settlements/ledger',
            evidence: 'Response header returned Access-Control-Allow-Origin: * on regulated ledger endpoint.',
            takeoverAction: 'Replace wildcard * with explicit origin allowlist matching production portal domains.',
          },
          {
            code: 'DEBT-04',
            severity: 'high',
            category: 'missing_idempotency',
            title: 'POST /api/v1/payouts executed without Idempotency-Key',
            evidence: 'HAR mutation request omitted Idempotency-Key and X-CSRF-Token headers.',
            takeoverAction: 'Require tenant-scoped UUID Idempotency-Key header with SHA-256 payload mismatch rejection (HTTP 409).',
          },
        ],
        domInventory: [],
        synthesizedOpenApiYaml: [
          'openapi: 3.1.0',
          'info:',
          '  title: Outsourced Vendor Payout API (HAR Draft)',
          '  version: 0.1.0-har',
          'servers:',
          '  - url: https://vendor-payout-sandbox.example',
          'paths:',
          '  /api/v1/payouts:',
          '    post:',
          '      summary: Create payout instruction (idempotent)',
          '      parameters:',
          '        - in: header',
          '          name: Idempotency-Key',
          '          required: true',
          '          schema: { type: string, format: uuid }',
          "      responses: { '200': { description: OK }, '400': { description: Invalid }, '409': { description: Duplicate } }",
          '  /api/v1/payouts/{id}:',
          '    get:',
          '      summary: Fetch payout instruction status',
          "      responses: { '200': { description: OK }, '404': { description: Not Found } }",
        ].join('\n'),
        synthesizedErdDdl: [
          '-- Synthesized PostgreSQL 17 DDL from Vendor Payout HAR Trace',
          'create table payouts (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  beneficiary_account text not null,',
          '  amount numeric(18,2) not null default 0,',
          "  currency text not null default 'IDR',",
          "  status text not null default 'pending',",
          '  idempotency_key text unique,',
          '  created_at timestamptz not null default now()',
          ');',
          'alter table payouts enable row level security;',
          'alter table payouts force row level security;',
          '',
          'create table settlements (',
          '  id uuid primary key default gen_random_uuid(),',
          '  tenant_id uuid not null,',
          '  payouts_id uuid references payouts(id) on delete cascade,',
          '  settled_amount numeric(18,2) not null default 0,',
          "  status text not null default 'pending',",
          '  settled_at timestamptz',
          ');',
          'alter table settlements enable row level security;',
          'alter table settlements force row level security;',
        ].join('\n'),
      },
    },
  ];

  for (const d of discoveries) {
    const digest = sha256Hex(`${tenantId}:${d.id}:${d.artifactKind}:${d.handoverVerdict}`);
    await client.query(
      `insert into brownfield_discoveries
         (id, tenant_id, project_id, target_url, target_label, auth_mode,
          ownership_attested, attestation_note, inspection_mode, status,
          security_score, routes_json, inferred_requirements_json,
          architecture_blueprint, header_checks_json, qa_scenarios_json,
          evidence_digest, promoted_count, discovered_by, discovered_at,
          artifact_kind, handover_verdict, forensics_json)
       values ($1, $2, $3, $4, $5, $6, true, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 0, $17, $18, $19, $20, $21)
       on conflict (id) do update set
         target_url = excluded.target_url,
         target_label = excluded.target_label,
         auth_mode = excluded.auth_mode,
         attestation_note = excluded.attestation_note,
         inspection_mode = excluded.inspection_mode,
         security_score = excluded.security_score,
         routes_json = excluded.routes_json,
         inferred_requirements_json = excluded.inferred_requirements_json,
         architecture_blueprint = excluded.architecture_blueprint,
         header_checks_json = excluded.header_checks_json,
         qa_scenarios_json = excluded.qa_scenarios_json,
         evidence_digest = excluded.evidence_digest,
         discovered_at = excluded.discovered_at,
         artifact_kind = excluded.artifact_kind,
         handover_verdict = excluded.handover_verdict,
         forensics_json = excluded.forensics_json`,
      [
        d.id,
        tenantId,
        projectId,
        d.targetUrl,
        d.targetLabel,
        d.authMode,
        d.attestationNote,
        d.inspectionMode,
        d.status,
        d.securityScore,
        JSON.stringify(d.routes),
        JSON.stringify(d.inferredRequirements),
        d.architectureBlueprint,
        JSON.stringify(d.headerChecks),
        JSON.stringify(d.qaScenarios),
        digest,
        secUser,
        d.discoveredAt,
        d.artifactKind,
        d.handoverVerdict,
        JSON.stringify(d.forensics),
      ],
    );
  }

  // Upgrade legacy 6-probe security_assessments row to full 12-probe STRIDE/CVSS payload
  // without modifying audit_events hash chains.
  const twelveProbes = [
    {
      controlId: 'RLS-01',
      controlName: 'PostgreSQL Forced Row-Level Security Isolation',
      owaspRef: 'OWASP A01:2021 / ASVS V4.1',
      outcome: 'blocked_attack',
      detail: 'All public tenant tables enforce FORCE ROW LEVEL SECURITY including governance, QA, brownfield, and telemetry tables.',
      strideCategory: 'Information Disclosure',
      cvssScore: 0.0,
      remediationHint: 'Maintain FORCE ROW LEVEL SECURITY in every new tenant-owned migration.',
    },
    {
      controlId: 'PRIV-02',
      controlName: 'Least-Privilege RBAC Fail-Closed Enforcement',
      owaspRef: 'OWASP API5:2023 / ASVS V4.2',
      outcome: 'blocked_attack',
      detail: '12 system roles and explicit permission grants verified; unknown roles and missing scopes fail closed.',
      strideCategory: 'Elevation of Privilege',
      cvssScore: 0.0,
      remediationHint: 'Keep authorization matrix synchronized with database seed and run role-boundary regression tests.',
    },
    {
      controlId: 'AUDT-03',
      controlName: 'SHA-256 Hash-Chained Audit Ledger Integrity',
      owaspRef: 'OWASP A09:2021 / ASVS V7.2',
      outcome: 'blocked_attack',
      detail: 'Append-only invariant verified: application role has UPDATE and DELETE revoked on public.audit_events and chain hashes match SHA-256.',
      strideCategory: 'Repudiation',
      cvssScore: 0.0,
      remediationHint: 'Schedule periodic audit chain verification jobs across all active tenants.',
    },
    {
      controlId: 'AUTH-04',
      controlName: 'Opaque SHA-256 Hashed Session Token Policy',
      owaspRef: 'OWASP A07:2021 / ASVS V3.4',
      outcome: 'blocked_attack',
      detail: '__Host-doctest_session opaque token_hash integrity constraint verified; raw bearer tokens are never persisted in PostgreSQL.',
      strideCategory: 'Spoofing',
      cvssScore: 0.0,
      remediationHint: 'Store only SHA-256 session token hashes with HttpOnly, Secure, and SameSite cookie attributes.',
    },
    {
      controlId: 'CSRF-05',
      controlName: 'State-Changing HMAC CSRF Enforcement',
      owaspRef: 'OWASP A01:2021 / ASVS V4.2.2',
      outcome: 'blocked_attack',
      detail: 'All cookie-authenticated POST, PUT, PATCH, and DELETE endpoints verify session-bound HMAC x-csrf-token using timingSafeEqual.',
      strideCategory: 'Spoofing',
      cvssScore: 0.0,
      remediationHint: 'Require x-csrf-token on every new cookie-authenticated mutation route.',
    },
    {
      controlId: 'CORS-06',
      controlName: 'Strict Origin Allowlist Policy',
      owaspRef: 'OWASP A05:2021 / ASVS V14.5',
      outcome: 'blocked_attack',
      detail: 'Explicit origin allowlist enforced; disallowed Origin headers fail closed with HTTP 403 CORS_ORIGIN_DENIED.',
      strideCategory: 'Information Disclosure',
      cvssScore: 0.0,
      remediationHint: 'Audit ALLOWED_ORIGINS whenever adding new regional web BFF domains.',
    },
    {
      controlId: 'CSP-07',
      controlName: 'Content-Security-Policy Frame-Ancestors None',
      owaspRef: 'OWASP A05:2021 / ASVS V14.4',
      outcome: 'blocked_attack',
      detail: "API transport emits Content-Security-Policy: default-src 'none'; frame-ancestors 'none' on every response envelope.",
      strideCategory: 'Tampering',
      cvssScore: 0.0,
      remediationHint: "Preserve frame-ancestors 'none' on both API and web BFF reverse proxy headers.",
    },
    {
      controlId: 'HDR-08',
      controlName: 'Hardened nosniff / DENY / no-store Headers',
      owaspRef: 'OWASP A05:2021 / ASVS V14.4.4',
      outcome: 'blocked_attack',
      detail: 'Baseline headers enforce X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer, and Cache-Control: no-store.',
      strideCategory: 'Information Disclosure',
      cvssScore: 0.0,
      remediationHint: 'Verify TLS termination proxy forwards HSTS without overriding no-store on API payloads.',
    },
    {
      controlId: 'IDEM-09',
      controlName: 'Idempotency-Key Replay & Conflict Safety',
      owaspRef: 'OWASP API4:2023 / ASVS V11.1',
      outcome: 'blocked_attack',
      detail: 'Tenant+user scoped Idempotency-Key SHA-256 request hashing rejects cross-payload key reuse with HTTP 409 and replays committed mutations.',
      strideCategory: 'Denial of Service',
      cvssScore: 0.0,
      remediationHint: 'Apply runIdempotent middleware to every new financial or orchestration POST endpoint.',
    },
    {
      controlId: 'SSRF-10',
      controlName: 'Brownfield SSRF Private & Metadata Blocklist',
      owaspRef: 'OWASP A10:2021 / API7:2023',
      outcome: 'blocked_attack',
      detail: 'Outbound discovery enforces strict SSRF blocklist (metadata, RFC1918, loopback except self-sandbox :3001) and DB ownership_attested=true check.',
      strideCategory: 'Information Disclosure',
      cvssScore: 0.0,
      remediationHint: 'Maintain manual-redirect passive GET policy and block alternate IP encodings.',
    },
    {
      controlId: 'HOLD-11',
      controlName: 'Evidence Legal-Hold Immutability Check',
      owaspRef: 'OWASP A04:2021 / MAS TRM 9.1',
      outcome: 'blocked_attack',
      detail: 'Legal-hold schema invariant verified on public.sources; 1 active source currently locked against deletion.',
      strideCategory: 'Tampering',
      cvssScore: 0.0,
      remediationHint: 'Ensure retained regulatory evidence sources keep legal_hold enabled across migrations.',
    },
    {
      controlId: 'FIND-12',
      controlName: 'Open Critical/High Finding Exposure Gate',
      owaspRef: 'OWASP ASVS V1.1 / Remediation SLA',
      outcome: 'attention',
      detail: '1 critical/high finding (RT-002) remains in remediated_pending_retest awaiting live Red Team closure.',
      strideCategory: 'Elevation of Privilege',
      cvssScore: 7.5,
      remediationHint: 'Complete remediation verification and retest closure for RT-002 before GA sign-off.',
    },
  ];
  const upgradedDigest = sha256Hex(`${tenantId}:1d000001-0000-4000-8000-000000000001:12-probe:remediation_required`);
  await client.query(
    `update security_assessments
        set vectors_executed = 12,
            vectors_blocked = 11,
            open_findings_count = 1,
            posture = 'remediation_required',
            probe_results = $2::jsonb,
            evidence_digest = $3
      where tenant_id = $1
        and vectors_executed = 6`,
    [tenantId, JSON.stringify(twelveProbes), upgradedDigest],
  );

  const services = [
    {
      id: '23000001-0000-4000-8000-000000000001',
      key: 'api-gateway',
      name: 'API Gateway (BI-FAST Edge)',
      region: 'ap-southeast-3',
      tier: 'edge',
      healthStatus: 'healthy',
      avail: 99.992,
      err: 0.06,
      p50: 19,
      p95: 48,
      p99: 84,
      rps: 1840,
      sat: 41,
      spike: false,
    },
    {
      id: '23000001-0000-4000-8000-000000000002',
      key: 'fx-quote-engine',
      name: 'FX Quote Engine (ID-SG-MY)',
      region: 'ap-southeast-1',
      tier: 'core_api',
      healthStatus: 'degraded',
      avail: 99.420,
      err: 2.40,
      p50: 96,
      p95: 382,
      p99: 640,
      rps: 920,
      sat: 82,
      spike: true,
    },
    {
      id: '23000001-0000-4000-8000-000000000003',
      key: 'qris-ledger-core',
      name: 'QRIS Ledger Core (Forced RLS)',
      region: 'ap-southeast-3',
      tier: 'ledger',
      healthStatus: 'healthy',
      avail: 99.988,
      err: 0.05,
      p50: 26,
      p95: 62,
      p99: 112,
      rps: 1410,
      sat: 53,
      spike: false,
    },
    {
      id: '23000001-0000-4000-8000-000000000004',
      key: 'webhook-dispatcher',
      name: 'Webhook Dispatcher (camt.056)',
      region: 'ap-southeast-3',
      tier: 'async_worker',
      healthStatus: 'healthy',
      avail: 99.974,
      err: 0.11,
      p50: 44,
      p95: 108,
      p99: 192,
      rps: 610,
      sat: 36,
      spike: false,
    },
  ];

  for (const s of services) {
    const series = buildSeries(s.rps, s.p50, s.err, s.spike, `${tenantId}:${s.key}`);
    await client.query(
      `insert into telemetry_services
         (id, tenant_id, project_id, service_key, service_name, region, tier,
          health_status, availability_pct, error_rate_pct, p50_ms, p95_ms, p99_ms,
          rps, saturation_pct, series_json, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, '2026-12-08T04:00:00.000Z')
       on conflict (tenant_id, project_id, service_key) do nothing`,
      [
        s.id,
        tenantId,
        projectId,
        s.key,
        s.name,
        s.region,
        s.tier,
        s.healthStatus,
        s.avail,
        s.err,
        s.p50,
        s.p95,
        s.p99,
        s.rps,
        s.sat,
        JSON.stringify(series),
      ],
    );
  }

  const incidents = [
    {
      id: '24000001-0000-4000-8000-000000000001',
      serviceId: '23000001-0000-4000-8000-000000000002',
      code: 'INC-001',
      title: 'ID-SG FX Quote TTL Cache Contention Spike (REQ-03 v2)',
      severity: 'sev2',
      status: 'open',
      errorSignature: 'FX_QUOTE_TTL_EXCEEDED: upstream lock wait > 350ms on ID-SG corridor',
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      rootCauseNote: 'Tightened 15s FX Quote TTL in REQ-03 v2 increased Redis single-use token validation bursts during peak PayNow settlement hours.',
      linkedRequirementId: req03,
      detectedAt: '2026-12-08T03:42:00.000Z',
      resolvedAt: null,
    },
    {
      id: '24000001-0000-4000-8000-000000000002',
      serviceId: '23000001-0000-4000-8000-000000000004',
      code: 'INC-002',
      title: 'camt.056 Retry Backoff Burst (Resolved)',
      severity: 'sev3',
      status: 'resolved',
      errorSignature: 'WEBHOOK_TIMEOUT: partner ack > 2500ms',
      traceId: '9f82c10a1e4441928bb7e11f50a23910',
      rootCauseNote: 'Adaptive exponential backoff deployed; partner clearing endpoint restored healthy ack latency < 180ms.',
      linkedRequirementId: null,
      detectedAt: '2026-12-07T14:10:00.000Z',
      resolvedAt: '2026-12-07T15:05:00.000Z',
    },
  ];

  for (const inc of incidents) {
    await client.query(
      `insert into telemetry_incidents
         (id, tenant_id, project_id, service_id, code, title, severity, status,
          error_signature, trace_id, root_cause_note, linked_requirement_id,
          detected_at, resolved_at, updated_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       on conflict (tenant_id, project_id, code) do nothing`,
      [
        inc.id,
        tenantId,
        projectId,
        inc.serviceId,
        inc.code,
        inc.title,
        inc.severity,
        inc.status,
        inc.errorSignature,
        inc.traceId,
        inc.rootCauseNote,
        inc.linkedRequirementId,
        inc.detectedAt,
        inc.resolvedAt,
        qaUser,
      ],
    );
  }
}

async function seedHealthyTenantTelemetry(
  client: PoolClient,
  tenantId: string,
  projectId: string,
  region: string,
  services: Array<{ id: string; key: string; name: string; tier: string; rps: number; p50: number; p95: number; p99: number; sat: number }>,
): Promise<void> {
  for (const s of services) {
    const series = buildSeries(s.rps, s.p50, 0.05, false, `${tenantId}:${s.key}`);
    await client.query(
      `insert into telemetry_services
         (id, tenant_id, project_id, service_key, service_name, region, tier,
          health_status, availability_pct, error_rate_pct, p50_ms, p95_ms, p99_ms,
          rps, saturation_pct, series_json, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, 'healthy', 99.990, 0.05, $8, $9, $10, $11, $12, $13, '2026-12-08T04:00:00.000Z')
       on conflict (tenant_id, project_id, service_key) do nothing`,
      [s.id, tenantId, projectId, s.key, s.name, region, s.tier, s.p50, s.p95, s.p99, s.rps, s.sat, JSON.stringify(series)],
    );
  }
}

async function seedMeridianV2(client: PoolClient): Promise<void> {
  const tenantId = '10000000-0000-4000-8000-000000000002';
  const projectId = '13000002-0000-4000-8000-000000000001';
  const qaUser = '11000002-0000-4000-8000-000000000007';
  const secUser = '11000002-0000-4000-8000-000000000012';

  await seedHealthyTenantTelemetry(client, tenantId, projectId, 'ap-southeast-1', [
    { id: '23000002-0000-4000-8000-000000000001', key: 'edge-proxy', name: 'Zero-Trust Edge Proxy', tier: 'edge', rps: 1120, p50: 14, p95: 34, p99: 62, sat: 29 },
    { id: '23000002-0000-4000-8000-000000000002', key: 'ca-broker-api', name: 'Ephemeral CA Broker API', tier: 'core_api', rps: 640, p50: 28, p95: 66, p99: 114, sat: 37 },
    { id: '23000002-0000-4000-8000-000000000003', key: 'session-ledger', name: 'Privileged Session Ledger', tier: 'ledger', rps: 490, p50: 21, p95: 49, p99: 88, sat: 33 },
    { id: '23000002-0000-4000-8000-000000000004', key: 'hsm-audit-worker', name: 'HSM Audit Relay Worker', tier: 'async_worker', rps: 210, p50: 36, p95: 79, p99: 138, sat: 24 },
  ]);

  const journeys = [
    {
      id: '21000002-0000-4000-8000-000000000001',
      behaviorMode: 'standard_journey',
      title: 'Ephemeral SSH Certificate Approval & Break-Glass Flow',
      targetUrl: 'https://bastion-pam.meridian-sandbox.example/ssh-certs',
      intentPrompt: 'Request a 15-minute SSH certificate as SRE operator, verify dual-control approval dialog, confirm short-lived token issuance, and assert zero console errors.',
      personaProfile: {
        humanLabel: 'Rachel — APAC Cloud SRE',
        typingWpm: 72,
        dwellMsMin: 350,
        dwellMsMax: 950,
        viewport: '1440x900',
        locale: 'en-SG',
        mouseJitter: 'focused',
        networkProfile: 'fiber_apac',
      },
      status: 'healed_passed',
      selfHealedCount: 1,
      confidencePct: 97.6,
      durationMs: 5420,
      executedAt: '2026-12-08T04:10:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open Privileged Session Vault console',
          semanticSelector: "page.goto('https://bastion-pam.meridian-sandbox.example/ssh-certs')", healedFromSelector: null,
          confidencePct: 99.6, humanWaitMs: 320, durationMs: 680, status: 'passed',
          assertionText: 'Vault SSH certificate console loaded with HTTP 200', viewportNote: '1440x900 · fiber_apac',
          locatorCandidates: makeLocators("getByRole('main')", 99.6, "getByRole('heading', { name: /ssh/i })", 94.2, "getByTestId('ssh-vault-main')", 'main.pam-shell', false),
          networkCall: 'GET /api/v1/vault/ssh-policies -> 200 OK (118ms)', consoleSignal: '0 errors', a11yNote: 'Primary landmark verified',
        },
        {
          index: 2, actionType: 'type_human', targetLabel: 'Enter bastion target host & TTL (15m)',
          semanticSelector: 'getByLabel(/target host/i)', healedFromSelector: null,
          confidencePct: 98.8, humanWaitMs: 510, durationMs: 1490, status: 'passed',
          assertionText: 'Entered prod-sg-k8s-01 with 15-minute ephemeral TTL', viewportNote: 'Cadence: 72 WPM',
          locatorCandidates: makeLocators("getByRole('textbox', { name: /target/i })", 96.2, 'getByLabel(/target host/i)', 98.8, "getByTestId('target-host')", '#host_inp', false),
          networkCall: 'No network call (input validation)', consoleSignal: '0 errors', a11yNote: 'Label linked cleanly',
        },
        {
          index: 3, actionType: 'click', targetLabel: 'Approve break-glass SSH certificate (self-healed)',
          semanticSelector: "getByRole('button', { name: /approve certificate/i })", healedFromSelector: '#btn_issue_ssh_old',
          confidencePct: 97.6, humanWaitMs: 390, durationMs: 1820, status: 'healed',
          assertionText: 'Legacy selector #btn_issue_ssh_old healed to accessible button role', viewportNote: 'Auto-healed 97.6%',
          locatorCandidates: makeLocators("getByRole('button', { name: /approve certificate/i })", 97.6, 'getByText(/approve certificate/i)', 88.4, "getByTestId('approve-cert')", '#btn_issue_ssh_old', true),
          networkCall: 'POST /api/v1/vault/ssh-certs -> 201 Created (212ms)', consoleSignal: '0 errors', a11yNote: 'Focus ring 3:1 verified',
        },
        {
          index: 4, actionType: 'assert_visual', targetLabel: 'Verify TTL expiry badge & HSM audit hash',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 99.1, humanWaitMs: 280, durationMs: 1430, status: 'passed',
          assertionText: 'Short-lived certificate issued with HSM-signed audit receipt', viewportNote: 'No console errors',
          locatorCandidates: makeLocators("getByRole('status')", 99.1, 'getByText(/expires in/i)', 89.5, "getByTestId('cert-receipt')", '.cert-toast', false),
          networkCall: 'GET /api/v1/vault/sessions/active -> 200 OK (94ms)', consoleSignal: '0 errors · 0 pageerrors', a11yNote: 'Live region announced',
        },
      ],
      forensics: {
        lcpMs: 1180, clsScore: 0.02, inpMs: 142, consoleErrorsCount: 0,
        networkFailuresCount: 0, a11yViolationsCount: 0, domTestabilityScore: 91, anomalies: [],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        "test('Ephemeral SSH Certificate Approval & Break-Glass Flow', async ({ page }) => {",
        "  await page.goto('https://bastion-pam.meridian-sandbox.example/ssh-certs');",
        "  await page.getByLabel(/target host/i).fill('prod-sg-k8s-01');",
        "  await page.getByRole('button', { name: /approve certificate/i }).click();",
        "  await expect(page.getByRole('status')).toBeVisible();",
        '});',
      ].join('\n'),
    },
    {
      id: '21000002-0000-4000-8000-000000000002',
      behaviorMode: 'adversarial_monkey',
      title: 'Concurrent HSM Key Rotation Double-Submit Guard',
      targetUrl: 'https://bastion-pam.meridian-sandbox.example/hsm/rotate',
      intentPrompt: 'Rapidly click Rotate Master Key twice within 140ms to verify Idempotency-Key deduplication prevents split-brain KMS key versions.',
      personaProfile: {
        humanLabel: 'Rachel — APAC Cloud SRE',
        typingWpm: 68,
        dwellMsMin: 200,
        dwellMsMax: 600,
        viewport: '1280x800',
        locale: 'en-SG',
        mouseJitter: 'focused',
        networkProfile: 'corp_vpn',
      },
      status: 'passed',
      selfHealedCount: 0,
      confidencePct: 98.5,
      durationMs: 4180,
      executedAt: '2026-12-08T03:35:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open HSM Key Rotation Console',
          semanticSelector: "page.goto('https://bastion-pam.meridian-sandbox.example/hsm/rotate')", healedFromSelector: null,
          confidencePct: 99.4, humanWaitMs: 300, durationMs: 740, status: 'passed',
          assertionText: 'HSM rotation policy console rendered cleanly', viewportNote: '1280x800 · corp_vpn',
          locatorCandidates: makeLocators("getByRole('main')", 99.4, "getByRole('heading', { name: /rotation/i })", 94.0, "getByTestId('hsm-rotate')", '#hsm-root', false),
          networkCall: 'GET /api/v1/hsm/keys -> 200 OK (136ms)', consoleSignal: '0 errors', a11yNote: 'Heading order valid',
        },
        {
          index: 2, actionType: 'double_click_race', targetLabel: 'Double-click Rotate Master Key (140ms gap)',
          semanticSelector: "getByRole('button', { name: /rotate master key/i })", healedFromSelector: null,
          confidencePct: 98.2, humanWaitMs: 140, durationMs: 2210, status: 'passed',
          assertionText: 'Second concurrent click deduplicated by Idempotency-Key (single key version created)', viewportNote: 'Race guard verified',
          locatorCandidates: makeLocators("getByRole('button', { name: /rotate master key/i })", 98.2, 'getByText(/rotate/i)', 86.0, "getByTestId('rotate-key-btn')", 'button.hsm-rotate', false),
          networkCall: 'POST /api/v1/hsm/rotate -> 200 OK (1 rotation committed, 1 replayed)', consoleSignal: '0 errors', a11yNote: 'Button disabled while pending',
        },
        {
          index: 3, actionType: 'assert_visual', targetLabel: 'Verify active HSM key version incremented once',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 98.9, humanWaitMs: 260, durationMs: 1230, status: 'passed',
          assertionText: 'Exactly one KMS key rotation event recorded in HSM ledger', viewportNote: 'Zero split-brain state',
          locatorCandidates: makeLocators("getByRole('status')", 98.9, 'getByText(/key version/i)', 89.2, "getByTestId('key-ver-badge')", '.hsm-status', false),
          networkCall: 'GET /api/v1/hsm/keys/active -> 200 OK (88ms)', consoleSignal: '0 errors', a11yNote: 'Status announced',
        },
      ],
      forensics: {
        lcpMs: 1090, clsScore: 0.01, inpMs: 118, consoleErrorsCount: 0,
        networkFailuresCount: 0, a11yViolationsCount: 0, domTestabilityScore: 94, anomalies: [],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        "test('Concurrent HSM Key Rotation Double-Submit Guard', async ({ page }) => {",
        "  await page.goto('https://bastion-pam.meridian-sandbox.example/hsm/rotate');",
        "  await page.getByRole('button', { name: /rotate master key/i }).dblclick();",
        "  await expect(page.getByRole('status')).toContainText(/version/i);",
        '});',
      ].join('\n'),
    },
  ];

  for (const j of journeys) {
    const digest = sha256Hex(`${tenantId}:${j.id}:${j.behaviorMode}:${j.status}`);
    await client.query(
      `insert into qa_automation_journeys
         (id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
          status, self_healed_count, confidence_pct, duration_ms, steps_json,
          playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
          behavior_mode, forensics_json)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, null, $14, $15, $16, $17, $18)
       on conflict (id) do nothing`,
      [
        j.id, tenantId, projectId, j.title, j.targetUrl, j.intentPrompt,
        JSON.stringify(j.personaProfile), j.status, j.selfHealedCount, j.confidencePct,
        j.durationMs, JSON.stringify(j.steps), j.playwrightSpec, digest, qaUser,
        j.executedAt, j.behaviorMode, JSON.stringify(j.forensics),
      ],
    );
  }

  const discoveryId = '22000002-0000-4000-8000-000000000001';
  const digest = sha256Hex(`${tenantId}:${discoveryId}:live_sandbox_crawl:conditional_remediation`);
  await client.query(
    `insert into brownfield_discoveries
       (id, tenant_id, project_id, target_url, target_label, auth_mode,
        ownership_attested, attestation_note, inspection_mode, status,
        security_score, routes_json, inferred_requirements_json,
        architecture_blueprint, header_checks_json, qa_scenarios_json,
        evidence_digest, promoted_count, discovered_by, discovered_at,
        artifact_kind, handover_verdict, forensics_json)
     values ($1, $2, $3, $4, $5, 'authorized_internal_division', true, $6, 'blueprint_deconstruction', 'completed',
             76, $7, $8, $9, $10, $11, $12, 0, $13, '2026-12-08T02:15:00.000Z',
             'html_dom', 'conditional_remediation', $14)
     on conflict (id) do nothing`,
    [
      discoveryId,
      tenantId,
      projectId,
      'https://bastion-pam.meridian-sandbox.example/admin',
      'Legacy Bastion PAM Admin Portal v2.1',
      'MERIDIAN-SEC-AUTH-2026-11',
      JSON.stringify([
        { path: '/admin/ssh-grants', method: 'GET', purpose: 'List active privileged SSH grants and TTLs', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/vault/ssh-certs', method: 'POST', purpose: 'Issue short-lived HSM-signed SSH certificate', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/hsm/rotate', method: 'POST', purpose: 'Trigger controlled KMS master key rotation', authRequired: true, dataSensitivity: 'regulated' },
      ]),
      JSON.stringify([
        { code: 'REQ-PAM-01', title: 'Enforce 15m Ephemeral SSH TTL Ceiling', statement: 'Issued SSH certificates SHALL expire automatically within 15 minutes with zero static keys.', category: 'security' },
        { code: 'REQ-PAM-02', title: 'Require Idempotency-Key on HSM Key Rotation', statement: 'POST /api/v1/hsm/rotate SHALL reject duplicate rotation requests lacking an Idempotency-Key.', category: 'resilience' },
      ]),
      '# Legacy Bastion PAM Admin Portal Blueprint\n\nZero-trust privileged access portal undergoing migration to MAS TRM Privileged Session Vault v3.0.',
      JSON.stringify([
        { header: 'Strict-Transport-Security', status: 'present', observedValue: 'max-age=31536000; includeSubDomains', recommendation: 'Maintain HSTS preload posture.' },
        { header: 'Content-Security-Policy', status: 'missing', observedValue: 'Absent on /admin', recommendation: "Add default-src 'self'; frame-ancestors 'none'." },
      ]),
      JSON.stringify([
        { title: 'Verify Break-Glass Approval Chain', persona: 'Cloud Security QA', intent: 'Confirm second approver is required before SSH certificate issuance.' },
      ]),
      digest,
      secUser,
      JSON.stringify({
        scorecard: { overallScore: 76, apiClarityScore: 82, domTestabilityScore: 71, securityHygieneScore: 74, resilienceIdempotencyScore: 78, docsCompletenessScore: 75 },
        smells: [
          { code: 'DEBT-01', severity: 'medium', category: 'auth_hygiene', title: 'Missing CSP frame-ancestors on /admin', evidence: 'Legacy PAM console served without frame-ancestors protection.', takeoverAction: "Add Content-Security-Policy: frame-ancestors 'none' at edge proxy." },
        ],
        domInventory: [
          { tag: 'button', label: 'Issue SSH Cert', rawSelector: '#btn_issue_ssh_old', recommendedLocator: "getByRole('button', { name: /approve certificate/i })", testability: 'brittle' },
        ],
        synthesizedOpenApiYaml: 'openapi: 3.1.0\ninfo:\n  title: Legacy Bastion PAM API\n  version: 2.1.0\npaths:\n  /api/v1/vault/ssh-certs:\n    post:\n      summary: Issue ephemeral SSH certificate\n',
        synthesizedErdDdl: 'create table ssh_grants (\n  id uuid primary key default gen_random_uuid(),\n  tenant_id uuid not null,\n  target_host text not null,\n  ttl_seconds integer not null\n);\n',
      }),
    ],
  );
}

async function seedAstraMedikaV2(client: PoolClient): Promise<void> {
  const tenantId = '10000000-0000-4000-8000-000000000003';
  const projectId = '13000003-0000-4000-8000-000000000001';
  const qaUser = '11000003-0000-4000-8000-000000000007';
  const secUser = '11000003-0000-4000-8000-000000000012';

  await seedHealthyTenantTelemetry(client, tenantId, projectId, 'ap-southeast-3', [
    { id: '23000003-0000-4000-8000-000000000001', key: 'fhir-gateway', name: 'FHIR R4 Clinical Gateway', tier: 'edge', rps: 860, p50: 22, p95: 54, p99: 96, sat: 34 },
    { id: '23000003-0000-4000-8000-000000000002', key: 'consent-engine', name: 'Patient Consent Engine', tier: 'core_api', rps: 740, p50: 30, p95: 71, p99: 124, sat: 42 },
    { id: '23000003-0000-4000-8000-000000000003', key: 'clinical-ledger', name: 'Consent Decision Ledger', tier: 'ledger', rps: 520, p50: 23, p95: 52, p99: 91, sat: 35 },
    { id: '23000003-0000-4000-8000-000000000004', key: 'satusehat-relay', name: 'SATUSEHAT Relay Worker', tier: 'async_worker', rps: 310, p50: 42, p95: 94, p99: 162, sat: 31 },
  ]);

  const journeys = [
    {
      id: '21000003-0000-4000-8000-000000000001',
      behaviorMode: 'standard_journey',
      title: 'Patient Diagnostic Consent Grant & Revocation Flow',
      targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/consent',
      intentPrompt: 'Open patient consent portal, select diagnostic record scope, grant signed consent, then revoke it and confirm SATUSEHAT relay blocks subsequent reads.',
      personaProfile: {
        humanLabel: 'Yogesh — Clinical QA Engineer',
        typingWpm: 62,
        dwellMsMin: 400,
        dwellMsMax: 1100,
        viewport: '1440x900',
        locale: 'id-ID',
        mouseJitter: 'cautious',
        networkProfile: 'fiber_apac',
      },
      status: 'healed_passed',
      selfHealedCount: 1,
      confidencePct: 98.1,
      durationMs: 6140,
      executedAt: '2026-12-08T04:20:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open FHIR R4 Consent Portal',
          semanticSelector: "page.goto('https://his-consent.astramedika-sandbox.example/fhir/consent')", healedFromSelector: null,
          confidencePct: 99.5, humanWaitMs: 360, durationMs: 820, status: 'passed',
          assertionText: 'Patient consent workbench rendered cleanly with HTTP 200', viewportNote: '1440x900 · id-ID',
          locatorCandidates: makeLocators("getByRole('main')", 99.5, "getByRole('heading', { name: /consent/i })", 94.6, "getByTestId('fhir-consent-main')", '#consent-root', false),
          networkCall: 'GET /fhir/r4/Consent?patient=DEMO-001 -> 200 OK (144ms)', consoleSignal: '0 errors', a11yNote: 'Main landmark verified',
        },
        {
          index: 2, actionType: 'type_human', targetLabel: 'Enter anonymized patient MRN reference',
          semanticSelector: 'getByLabel(/medical record|mrn/i)', healedFromSelector: null,
          confidencePct: 98.7, humanWaitMs: 540, durationMs: 1620, status: 'passed',
          assertionText: 'Entered synthetic MRN code without exposing PHI', viewportNote: 'Cadence: 62 WPM',
          locatorCandidates: makeLocators("getByRole('textbox', { name: /mrn/i })", 96.8, 'getByLabel(/medical record|mrn/i)', 98.7, "getByTestId('mrn-input')", '#txt_mrn', false),
          networkCall: 'No network call (client validation)', consoleSignal: '0 errors', a11yNote: 'Explicit label present',
        },
        {
          index: 3, actionType: 'click', targetLabel: 'Record consent revocation (self-healed)',
          semanticSelector: "getByRole('button', { name: /revoke consent/i })", healedFromSelector: '#btn_cabut_izin',
          confidencePct: 98.1, humanWaitMs: 380, durationMs: 2110, status: 'healed',
          assertionText: 'Legacy selector #btn_cabut_izin healed to semantic button role', viewportNote: 'Auto-healed 98.1%',
          locatorCandidates: makeLocators("getByRole('button', { name: /revoke consent/i })", 98.1, 'getByText(/revoke consent/i)', 87.9, "getByTestId('revoke-consent')", '#btn_cabut_izin', true),
          networkCall: 'POST /fhir/r4/Consent/$revoke -> 200 OK (196ms)', consoleSignal: '0 errors', a11yNote: 'Keyboard focus verified',
        },
        {
          index: 4, actionType: 'assert_visual', targetLabel: 'Verify revoked status blocks downstream read',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 99.0, humanWaitMs: 300, durationMs: 1590, status: 'passed',
          assertionText: 'Consent state flipped to revoked and relay denied subsequent FHIR read (403)', viewportNote: 'UU PDP compliant audit',
          locatorCandidates: makeLocators("getByRole('status')", 99.0, 'getByText(/revoked/i)', 90.4, "getByTestId('consent-status')", '.badge-revoked', false),
          networkCall: 'GET /fhir/r4/DiagnosticReport?patient=DEMO-001 -> 403 Forbidden (expected)', consoleSignal: '0 errors', a11yNote: 'Status region announced',
        },
      ],
      forensics: {
        lcpMs: 1420, clsScore: 0.03, inpMs: 164, consoleErrorsCount: 0,
        networkFailuresCount: 0, a11yViolationsCount: 0, domTestabilityScore: 89, anomalies: [],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        "test('Patient Diagnostic Consent Grant & Revocation Flow', async ({ page }) => {",
        "  await page.goto('https://his-consent.astramedika-sandbox.example/fhir/consent');",
        "  await page.getByLabel(/medical record|mrn/i).fill('MRN-SYNTH-001');",
        "  await page.getByRole('button', { name: /revoke consent/i }).click();",
        "  await expect(page.getByRole('status')).toContainText(/revoked/i);",
        '});',
      ].join('\n'),
    },
    {
      id: '21000003-0000-4000-8000-000000000002',
      behaviorMode: 'accessibility_keyboard',
      title: 'Clinical Workstation Keyboard Accessibility Audit',
      targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/review',
      intentPrompt: 'Navigate patient consent approval controls using only Tab, Enter, and Escape keys as a hospital nurse workstation operator.',
      personaProfile: {
        humanLabel: 'Yogesh — Clinical QA Engineer',
        typingWpm: 54,
        dwellMsMin: 500,
        dwellMsMax: 1400,
        viewport: '1280x800',
        locale: 'id-ID',
        mouseJitter: 'cautious',
        networkProfile: 'corp_vpn',
      },
      status: 'passed',
      selfHealedCount: 0,
      confidencePct: 97.4,
      durationMs: 4860,
      executedAt: '2026-12-08T03:50:00.000Z',
      steps: [
        {
          index: 1, actionType: 'navigate', targetLabel: 'Open Clinical Review Queue',
          semanticSelector: "page.goto('https://his-consent.astramedika-sandbox.example/fhir/review')", healedFromSelector: null,
          confidencePct: 99.1, humanWaitMs: 320, durationMs: 790, status: 'passed',
          assertionText: 'Review queue loaded cleanly for keyboard walkthrough', viewportNote: '1280x800 · corp_vpn',
          locatorCandidates: makeLocators("getByRole('main')", 99.1, "getByRole('heading', { name: /review/i })", 93.4, "getByTestId('review-queue')", '#queue-root', false),
          networkCall: 'GET /fhir/r4/Task?status=requested -> 200 OK (168ms)', consoleSignal: '0 errors', a11yNote: 'Skip link present',
        },
        {
          index: 2, actionType: 'keyboard_tab', targetLabel: 'Tab across patient consent cards & modal',
          semanticSelector: "getByRole('button', { name: /inspect consent/i })", healedFromSelector: null,
          confidencePct: 96.8, humanWaitMs: 460, durationMs: 2180, status: 'passed',
          assertionText: 'Every interactive button has visible focus ring and Escape closes detail drawer', viewportNote: 'Zero focus traps',
          locatorCandidates: makeLocators("getByRole('button', { name: /inspect consent/i })", 96.8, 'getByText(/inspect/i)', 87.2, "getByTestId('inspect-btn')", 'button.inspect-row', false),
          networkCall: 'No network call (keyboard navigation)', consoleSignal: '0 errors', a11yNote: 'WCAG 2.2 focus-visible OK',
        },
        {
          index: 3, actionType: 'assert_visual', targetLabel: 'Verify contrast & screen-reader announcements',
          semanticSelector: "getByRole('status')", healedFromSelector: null,
          confidencePct: 96.4, humanWaitMs: 280, durationMs: 1890, status: 'passed',
          assertionText: 'All clinical consent labels meet >= 4.5:1 contrast with ARIA descriptions', viewportNote: '0 critical WCAG issues',
          locatorCandidates: makeLocators("getByRole('status')", 96.4, "getByRole('alert')", 88.0, "getByTestId('a11y-ok')", '.status-banner', false),
          networkCall: 'State verified cleanly', consoleSignal: '0 errors', a11yNote: 'Contrast ratio 6.8:1',
        },
      ],
      forensics: {
        lcpMs: 1360, clsScore: 0.02, inpMs: 158, consoleErrorsCount: 0,
        networkFailuresCount: 0, a11yViolationsCount: 0, domTestabilityScore: 93, anomalies: [],
      },
      playwrightSpec: [
        "import { test, expect } from '@playwright/test';",
        "test('Clinical Workstation Keyboard Accessibility Audit', async ({ page }) => {",
        "  await page.goto('https://his-consent.astramedika-sandbox.example/fhir/review');",
        "  await page.keyboard.press('Tab');",
        "  await expect(page.getByRole('button', { name: /inspect consent/i })).toBeVisible();",
        '});',
      ].join('\n'),
    },
  ];

  for (const j of journeys) {
    const digest = sha256Hex(`${tenantId}:${j.id}:${j.behaviorMode}:${j.status}`);
    await client.query(
      `insert into qa_automation_journeys
         (id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
          status, self_healed_count, confidence_pct, duration_ms, steps_json,
          playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
          behavior_mode, forensics_json)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, null, $14, $15, $16, $17, $18)
       on conflict (id) do nothing`,
      [
        j.id, tenantId, projectId, j.title, j.targetUrl, j.intentPrompt,
        JSON.stringify(j.personaProfile), j.status, j.selfHealedCount, j.confidencePct,
        j.durationMs, JSON.stringify(j.steps), j.playwrightSpec, digest, qaUser,
        j.executedAt, j.behaviorMode, JSON.stringify(j.forensics),
      ],
    );
  }

  const discoveryId = '22000003-0000-4000-8000-000000000001';
  const digest = sha256Hex(`${tenantId}:${discoveryId}:html_dom:conditional_remediation`);
  await client.query(
    `insert into brownfield_discoveries
       (id, tenant_id, project_id, target_url, target_label, auth_mode,
        ownership_attested, attestation_note, inspection_mode, status,
        security_score, routes_json, inferred_requirements_json,
        architecture_blueprint, header_checks_json, qa_scenarios_json,
        evidence_digest, promoted_count, discovered_by, discovered_at,
        artifact_kind, handover_verdict, forensics_json)
     values ($1, $2, $3, $4, $5, 'authorized_internal_division', true, $6, 'blueprint_deconstruction', 'completed',
             79, $7, $8, $9, $10, $11, $12, 0, $13, '2026-12-08T02:25:00.000Z',
             'html_dom', 'conditional_remediation', $14)
     on conflict (id) do nothing`,
    [
      discoveryId,
      tenantId,
      projectId,
      'https://his-consent.astramedika-sandbox.example/fhir',
      'Legacy Outpatient HIS Consent Portal',
      'ASTRA-FHIR-HANDOVER-2026-04',
      JSON.stringify([
        { path: '/fhir/r4/Consent', method: 'GET', purpose: 'Read patient diagnostic sharing consent status', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/fhir/r4/Consent/$revoke', method: 'POST', purpose: 'Revoke active consent and propagate block to SATUSEHAT relay', authRequired: true, dataSensitivity: 'regulated' },
      ]),
      JSON.stringify([
        { code: 'REQ-FHIR-01', title: 'Propagate Consent Revocation Immediately', statement: 'Diagnostic reads SHALL return HTTP 403 immediately after patient consent revocation.', category: 'security' },
      ]),
      '# Legacy Outpatient HIS Consent Portal Blueprint\n\nOutpatient diagnostic consent interface prepared for SATUSEHAT FHIR R4 ledger consolidation.',
      JSON.stringify([
        { header: 'Strict-Transport-Security', status: 'present', observedValue: 'max-age=31536000', recommendation: 'Maintain HTTPS enforcement across clinic kiosks.' },
        { header: 'X-Content-Type-Options', status: 'present', observedValue: 'nosniff', recommendation: 'No change required.' },
      ]),
      JSON.stringify([
        { title: 'Verify Revocation Blocks DiagnosticRead', persona: 'Clinical QA Engineer', intent: 'Ensure revoked patient MRN cannot be retrieved via FHIR relay.' },
      ]),
      digest,
      secUser,
      JSON.stringify({
        scorecard: { overallScore: 79, apiClarityScore: 84, domTestabilityScore: 76, securityHygieneScore: 81, resilienceIdempotencyScore: 75, docsCompletenessScore: 79 },
        smells: [
          { code: 'DEBT-01', severity: 'medium', category: 'brittle_selector', title: 'Unlabelled button #btn_cabut_izin on consent form', evidence: 'Missing aria-label and English/Indonesian consistent test ID.', takeoverAction: 'Use semantic button label and data-testid="revoke-consent".' },
        ],
        domInventory: [
          { tag: 'button', label: 'Cabut Izin', rawSelector: '#btn_cabut_izin', recommendedLocator: "getByRole('button', { name: /revoke consent/i })", testability: 'brittle' },
        ],
        synthesizedOpenApiYaml: 'openapi: 3.1.0\ninfo:\n  title: Outpatient HIS FHIR Consent API\n  version: 1.0.0\npaths:\n  /fhir/r4/Consent:\n    get:\n      summary: Fetch patient consent status\n',
        synthesizedErdDdl: 'create table patient_consents (\n  id uuid primary key default gen_random_uuid(),\n  tenant_id uuid not null,\n  patient_mrn_hash text not null,\n  status text not null\n);\n',
      }),
    ],
  );
}

/**
 * Idempotently seeds V2 Enterprise Board tables: `tenant_registry`,
 * Human-Behavior QA Journeys, Authorized Brownfield Discoveries, and
 * Datadog-style APM Telemetry services & incidents without modifying
 * existing `audit_events` hash chains.
 */
export async function seedEnterpriseDemoDataV2(pool: Pool): Promise<void> {
  await seedTenantRegistry(pool);

  const tenantConfigs: Array<{
    tenantId: string;
    work: (client: PoolClient) => Promise<void>;
  }> = [
    {
      tenantId: '10000000-0000-4000-8000-000000000001',
      work: seedNusantaraV2,
    },
    {
      tenantId: '10000000-0000-4000-8000-000000000002',
      work: seedMeridianV2,
    },
    {
      tenantId: '10000000-0000-4000-8000-000000000003',
      work: seedAstraMedikaV2,
    },
  ];

  for (const cfg of tenantConfigs) {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [cfg.tenantId]);
      const exists = await client.query(`select 1 from tenants where id = $1`, [cfg.tenantId]);
      if ((exists.rowCount ?? 0) > 0) {
        await cfg.work(client);
      }
      await client.query('commit');
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}
