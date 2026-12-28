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
        { index: 1, actionType: 'navigate', targetLabel: 'Open settlement console', semanticSelector: "page.goto('http://127.0.0.1:3001/execution')", healedFromSelector: null, confidencePct: 99.8, humanWaitMs: 380, durationMs: 820, status: 'passed', assertionText: 'Execution console rendered with HTTP 200', viewportNote: '1440x900 · fiber_apac' },
        { index: 2, actionType: 'hover', targetLabel: 'Inspect FX Quote SLA card', semanticSelector: "getByRole('region', { name: /fx quote/i })", healedFromSelector: null, confidencePct: 99.2, humanWaitMs: 410, durationMs: 620, status: 'passed', assertionText: 'Corridor SLA thresholds visible', viewportNote: 'Pointer jitter: natural' },
        { index: 3, actionType: 'type_human', targetLabel: 'Enter EndToEndId & quote ref', semanticSelector: "getByLabel(/reference|amount/i).first()", healedFromSelector: null, confidencePct: 99.1, humanWaitMs: 640, durationMs: 2150, status: 'passed', assertionText: 'Entered 24 chars at ~58 WPM cadence', viewportNote: 'Cadence: 58 WPM' },
        { index: 4, actionType: 'wait_dwell', targetLabel: 'Operator visual review pause', semanticSelector: 'page.waitForTimeout(900)', healedFromSelector: null, confidencePct: 100, humanWaitMs: 900, durationMs: 900, status: 'passed', assertionText: 'Reviewed 15s TTL & 12 bps slippage ceiling', viewportNote: 'No layout shift' },
        { index: 5, actionType: 'click', targetLabel: 'Submit settlement instruction (self-healed)', semanticSelector: "getByRole('button', { name: /submit|confirm|settle/i })", healedFromSelector: '#legacy-btn-submit', confidencePct: 98.4, humanWaitMs: 340, durationMs: 1410, status: 'healed', assertionText: 'Legacy selector #legacy-btn-submit healed to accessible role locator', viewportNote: 'Auto-healed 98.4%' },
        { index: 6, actionType: 'assert_visual', targetLabel: 'Verify pacs.002 confirmation banner', semanticSelector: "getByRole('status')", healedFromSelector: null, confidencePct: 99.6, humanWaitMs: 290, durationMs: 920, status: 'passed', assertionText: 'Confirmation toast visible with zero console errors', viewportNote: 'Baseline diff < 0.1%' },
      ],
      playwrightSpec: `import { test, expect } from '@playwright/test';\n\ntest('ID-SG FX Quote Checkout & Self-Healed Submit', async ({ page }) => {\n  await page.goto('http://127.0.0.1:3001/execution');\n  // Self-healed locator: #legacy-btn-submit -> semantic role (98.4%)\n  await page.getByRole('button', { name: /submit|confirm|settle/i }).first().click();\n  await expect(page.getByRole('status').first()).toBeVisible();\n});`,
    },
    {
      id: '21000001-0000-4000-8000-000000000002',
      title: '72h Idempotency Duplicate Replay Verification',
      targetUrl: 'http://127.0.0.1:3001/requirements',
      intentPrompt: 'Inspect REQ-01 idempotency policy evidence citation and confirm SHA-256 verification state.',
      personaProfile: {
        humanLabel: 'Rizky — Indonesian Mobile Reviewer',
        typingWpm: 46,
        dwellMsMin: 600,
        dwellMsMax: 1400,
        viewport: '1280x800',
        locale: 'id-ID',
        mouseJitter: 'cautious',
        networkProfile: 'mobile_4g_id',
      },
      status: 'passed',
      selfHealedCount: 0,
      confidencePct: 99.6,
      durationMs: 5410,
      linkedRequirementId: req01,
      executedAt: '2026-12-08T02:40:00.000Z',
      steps: [
        { index: 1, actionType: 'navigate', targetLabel: 'Open requirements view', semanticSelector: "page.goto('http://127.0.0.1:3001/requirements')", healedFromSelector: null, confidencePct: 99.9, humanWaitMs: 620, durationMs: 1210, status: 'passed', assertionText: 'Requirements list hydrated', viewportNote: '1280x800 · mobile_4g_id' },
        { index: 2, actionType: 'hover', targetLabel: 'Hover REQ-01 row', semanticSelector: "getByRole('row', { name: /REQ-01/i })", healedFromSelector: null, confidencePct: 99.5, humanWaitMs: 420, durationMs: 740, status: 'passed', assertionText: 'Citation link highlighted', viewportNote: 'Pointer jitter: cautious' },
        { index: 3, actionType: 'type_human', targetLabel: 'Filter for idempotency', semanticSelector: "getByRole('searchbox')", healedFromSelector: null, confidencePct: 99.4, humanWaitMs: 510, durationMs: 1420, status: 'passed', assertionText: 'Filtered cleanly at 46 WPM', viewportNote: 'Cadence: 46 WPM' },
        { index: 4, actionType: 'wait_dwell', targetLabel: 'Read charter citation excerpt', semanticSelector: 'page.waitForTimeout(950)', healedFromSelector: null, confidencePct: 100, humanWaitMs: 950, durationMs: 950, status: 'passed', assertionText: 'Reviewed offset digest metadata', viewportNote: 'Evidence visible' },
        { index: 5, actionType: 'click', targetLabel: 'Open citation detail drawer', semanticSelector: "getByRole('button', { name: /verify|citation/i })", healedFromSelector: null, confidencePct: 99.6, humanWaitMs: 320, durationMs: 610, status: 'passed', assertionText: 'Drawer opened with SHA-256 hash', viewportNote: 'Stable locator' },
        { index: 6, actionType: 'assert_visual', targetLabel: 'Confirm verified indicator', semanticSelector: "getByText(/linked|verified/i)", healedFromSelector: null, confidencePct: 99.7, humanWaitMs: 220, durationMs: 480, status: 'passed', assertionText: 'Zero missing citation warnings', viewportNote: 'Clean baseline' },
      ],
      playwrightSpec: `import { test, expect } from '@playwright/test';\n\ntest('72h Idempotency Duplicate Replay Verification', async ({ page }) => {\n  await page.goto('http://127.0.0.1:3001/requirements');\n  await expect(page.getByText(/REQ-01/i).first()).toBeVisible();\n});`,
    },
    {
      id: '21000001-0000-4000-8000-000000000003',
      title: 'pacs.008 Canonical Digest & Legal Hold Guard',
      targetUrl: 'http://127.0.0.1:3001/sources',
      intentPrompt: 'Navigate to Evidence Sources, verify ISO20022-pacs008-Clearing-Rules.md legal hold lock indicator.',
      personaProfile: {
        humanLabel: 'Arif — Corporate VPN Auditor',
        typingWpm: 64,
        dwellMsMin: 350,
        dwellMsMax: 900,
        viewport: '1440x900',
        locale: 'en-US',
        mouseJitter: 'focused',
        networkProfile: 'corp_vpn',
      },
      status: 'passed',
      selfHealedCount: 0,
      confidencePct: 99.5,
      durationMs: 4320,
      linkedRequirementId: req02,
      executedAt: '2026-12-08T01:55:00.000Z',
      steps: [
        { index: 1, actionType: 'navigate', targetLabel: 'Open sources registry', semanticSelector: "page.goto('http://127.0.0.1:3001/sources')", healedFromSelector: null, confidencePct: 99.7, humanWaitMs: 360, durationMs: 890, status: 'passed', assertionText: 'All 3 seeded sources loaded', viewportNote: '1440x900 · corp_vpn' },
        { index: 2, actionType: 'hover', targetLabel: 'Inspect pacs.008 legal hold badge', semanticSelector: "getByText(/legal hold/i).first()", healedFromSelector: null, confidencePct: 99.5, humanWaitMs: 320, durationMs: 610, status: 'passed', assertionText: 'Hold badge clearly visible', viewportNote: 'Pointer jitter: focused' },
        { index: 3, actionType: 'type_human', targetLabel: 'Search pacs.008', semanticSelector: "getByRole('searchbox')", healedFromSelector: null, confidencePct: 99.3, humanWaitMs: 390, durationMs: 980, status: 'passed', assertionText: 'Narrowed to ISO20022 source', viewportNote: 'Cadence: 64 WPM' },
        { index: 4, actionType: 'wait_dwell', targetLabel: 'Audit checksum preview', semanticSelector: 'page.waitForTimeout(600)', healedFromSelector: null, confidencePct: 100, humanWaitMs: 600, durationMs: 600, status: 'passed', assertionText: 'Verified chunk hash integrity', viewportNote: 'Checksum OK' },
        { index: 5, actionType: 'click', targetLabel: 'Trigger integrity verify', semanticSelector: "getByRole('button', { name: /verify/i })", healedFromSelector: null, confidencePct: 99.4, humanWaitMs: 280, durationMs: 690, status: 'passed', assertionText: 'Verify response HTTP 200', viewportNote: 'Stable locator' },
        { index: 6, actionType: 'assert_visual', targetLabel: 'Assert delete remains locked', semanticSelector: "getByRole('button', { name: /delete/i })", healedFromSelector: null, confidencePct: 99.6, humanWaitMs: 210, durationMs: 550, status: 'passed', assertionText: 'Deletion blocked under legal hold', viewportNote: 'Invariant held' },
      ],
      playwrightSpec: `import { test, expect } from '@playwright/test';\n\ntest('pacs.008 Canonical Digest & Legal Hold Guard', async ({ page }) => {\n  await page.goto('http://127.0.0.1:3001/sources');\n  await expect(page.getByText(/legal hold/i).first()).toBeVisible();\n});`,
    },
  ];

  for (const j of journeys) {
    const digest = sha256Hex(`${tenantId}:${j.id}:${j.title}:${j.status}`);
    await client.query(
      `insert into qa_automation_journeys
         (id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
          status, self_healed_count, confidence_pct, duration_ms, steps_json,
          playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       on conflict (id) do nothing`,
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
      ],
    );
  }

  const discoveries = [
    {
      id: '22000001-0000-4000-8000-000000000001',
      targetUrl: 'http://127.0.0.1:3001',
      targetLabel: 'DocTest Forge Self-Sandbox Web BFF',
      authMode: 'self_sandbox_probe',
      attestationNote: 'First-party local sandbox web BFF owned by engineering verification team.',
      inspectionMode: 'live_safe_get_sandbox',
      status: 'completed',
      securityScore: 86,
      discoveredAt: '2026-12-08T01:20:00.000Z',
      routes: [
        { path: '/login', method: 'GET', purpose: 'Persona authentication & tenant switching portal', authRequired: false, dataSensitivity: 'internal' },
        { path: '/execution', method: 'GET', purpose: 'Test execution & human-behavior QA workbench', authRequired: true, dataSensitivity: 'internal' },
        { path: '/security', method: 'GET', purpose: '12-probe Red Team & findings governance view', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/api/v1/health', method: 'GET', purpose: 'API liveness health probe', authRequired: false, dataSensitivity: 'public' },
      ],
      inferredRequirements: [
        { code: 'REQ-BF-01', title: 'Strict CSP Frame-Ancestors None', statement: 'Web BFF SHALL deny third-party iframe embedding via CSP frame-ancestors none and X-Frame-Options DENY.', category: 'security' },
        { code: 'REQ-BF-02', title: 'HttpOnly SameSite Session Cookie', statement: 'Authentication tokens SHALL never be exposed to JavaScript document.cookie.', category: 'security' },
        { code: 'REQ-BF-03', title: 'Bounded API Proxy Timeout', statement: 'BFF proxy routes SHALL bound upstream waits and return clean error envelopes.', category: 'resilience' },
      ],
      architectureBlueprint: `# Brownfield Self-Sandbox Blueprint\n\n- **Target**: \`http://127.0.0.1:3001\`\n- **Mode**: \`live_safe_get_sandbox\`\n\nPassive GET header verification confirmed strict clickjacking protection, MIME-sniffing suppression, and isolated BFF proxy boundaries.`,
      headerChecks: [
        { header: 'X-Content-Type-Options', status: 'present', observedValue: 'nosniff', recommendation: 'Maintain nosniff on all assets and responses.' },
        { header: 'X-Frame-Options', status: 'present', observedValue: 'DENY', recommendation: 'Keep DENY enforced at ingress.' },
        { header: 'Referrer-Policy', status: 'present', observedValue: 'no-referrer', recommendation: 'Prevent referrer leakage across origins.' },
        { header: 'Strict-Transport-Security', status: 'advisory', observedValue: 'Plain HTTP loopback sandbox', recommendation: 'Enable HSTS on TLS production ingress.' },
      ],
      qaScenarios: [
        { title: 'Persona Switch & Navigation Check', persona: 'Platform Admin', intent: 'Switch tenants safely and verify RBAC menus.' },
      ],
    },
    {
      id: '22000001-0000-4000-8000-000000000002',
      targetUrl: 'https://sandbox-clearing.partner-bank.example',
      targetLabel: 'Partner Bank Cross-Border Clearing Portal',
      authMode: 'vendor_written_consent',
      attestationNote: 'Written bilateral integration consent #PBC-2026-114 on file with Clearing Legal.',
      inspectionMode: 'blueprint_deconstruction',
      status: 'completed',
      securityScore: 78,
      discoveredAt: '2026-12-07T19:40:00.000Z',
      routes: [
        { path: '/oauth2/token', method: 'POST', purpose: 'Mutual-TLS client assertion token exchange', authRequired: false, dataSensitivity: 'regulated' },
        { path: '/v2/settlements/quote', method: 'POST', purpose: 'Lock 15s FX corridor quote before pacs.008 dispatch', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/v2/settlements/submit', method: 'POST', purpose: 'Submit idempotent cross-border credit transfer', authRequired: true, dataSensitivity: 'regulated' },
        { path: '/v2/reconciliation/camt056', method: 'GET', purpose: 'Fetch unmatched exception recall notices', authRequired: true, dataSensitivity: 'regulated' },
      ],
      inferredRequirements: [
        { code: 'REQ-BF-11', title: 'Single-Use FX Quote Binding', statement: 'fxQuoteToken SHALL be bound strictly to one (tenant_id, end_to_end_id) pair inside the clearing transaction.', category: 'security' },
        { code: 'REQ-BF-12', title: 'MTLS Corridor Allowlist', statement: 'Inbound clearing requests SHALL validate partner BICFI certificate thumbprints.', category: 'security' },
        { code: 'REQ-BF-13', title: 'camt.056 Exception Escalation', statement: 'Timeouts exceeding 8 seconds SHALL transition to reconciliation recall state.', category: 'resilience' },
      ],
      architectureBlueprint: `# Partner Clearing Portal Blueprint\n\n- **Target**: \`https://sandbox-clearing.partner-bank.example\`\n- **Mode**: \`blueprint_deconstruction\` (zero outbound probing)\n- **Consent Ref**: \`PBC-2026-114\`\n\nRecommended hardening prioritizes single-use FX quote consumption and canonical SHA-256 payload attestation across the ID-SG corridor.`,
      headerChecks: [
        { header: 'Strict-Transport-Security', status: 'present', observedValue: 'HTTPS scheme declared', recommendation: 'Verify max-age=31536000; includeSubDomains.' },
        { header: 'Content-Security-Policy', status: 'advisory', observedValue: 'Blueprint mode — verify at partner WAF', recommendation: 'Restrict frame-ancestors and script origins.' },
        { header: 'X-Content-Type-Options', status: 'advisory', observedValue: 'Blueprint mode — verify at partner WAF', recommendation: 'Require nosniff header on JSON payloads.' },
      ],
      qaScenarios: [
        { title: 'FX Quote Replay Rejection', persona: 'Red Team Assessor', intent: 'Verify reused fxQuoteToken fails closed with HTTP 409.' },
      ],
    },
  ];

  for (const d of discoveries) {
    const digest = sha256Hex(`${tenantId}:${d.id}:${d.targetUrl}:${d.inspectionMode}`);
    await client.query(
      `insert into brownfield_discoveries
         (id, tenant_id, project_id, target_url, target_label, auth_mode,
          ownership_attested, attestation_note, inspection_mode, status,
          security_score, routes_json, inferred_requirements_json,
          architecture_blueprint, header_checks_json, qa_scenarios_json,
          evidence_digest, promoted_count, discovered_by, discovered_at)
       values ($1, $2, $3, $4, $5, $6, true, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 0, $17, $18)
       on conflict (id) do nothing`,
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
      ],
    );
  }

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
      work: (client) =>
        seedHealthyTenantTelemetry(
          client,
          '10000000-0000-4000-8000-000000000002',
          '13000002-0000-4000-8000-000000000001',
          'ap-southeast-1',
          [
            { id: '23000002-0000-4000-8000-000000000001', key: 'edge-proxy', name: 'Zero-Trust Edge Proxy', tier: 'edge', rps: 1120, p50: 14, p95: 34, p99: 62, sat: 29 },
            { id: '23000002-0000-4000-8000-000000000002', key: 'ca-broker-api', name: 'Ephemeral CA Broker API', tier: 'core_api', rps: 640, p50: 28, p95: 66, p99: 114, sat: 37 },
            { id: '23000002-0000-4000-8000-000000000003', key: 'session-ledger', name: 'Privileged Session Ledger', tier: 'ledger', rps: 490, p50: 21, p95: 49, p99: 88, sat: 33 },
            { id: '23000002-0000-4000-8000-000000000004', key: 'hsm-audit-worker', name: 'HSM Audit Relay Worker', tier: 'async_worker', rps: 210, p50: 36, p95: 79, p99: 138, sat: 24 },
          ],
        ),
    },
    {
      tenantId: '10000000-0000-4000-8000-000000000003',
      work: (client) =>
        seedHealthyTenantTelemetry(
          client,
          '10000000-0000-4000-8000-000000000003',
          '13000003-0000-4000-8000-000000000001',
          'ap-southeast-3',
          [
            { id: '23000003-0000-4000-8000-000000000001', key: 'fhir-gateway', name: 'FHIR R4 Clinical Gateway', tier: 'edge', rps: 860, p50: 22, p95: 54, p99: 96, sat: 34 },
            { id: '23000003-0000-4000-8000-000000000002', key: 'consent-engine', name: 'Patient Consent Engine', tier: 'core_api', rps: 740, p50: 30, p95: 71, p99: 124, sat: 42 },
            { id: '23000003-0000-4000-8000-000000000003', key: 'clinical-ledger', name: 'Consent Decision Ledger', tier: 'ledger', rps: 520, p50: 23, p95: 52, p99: 91, sat: 35 },
            { id: '23000003-0000-4000-8000-000000000004', key: 'satusehat-relay', name: 'SATUSEHAT Relay Worker', tier: 'async_worker', rps: 310, p50: 42, p95: 94, p99: 162, sat: 31 },
          ],
        ),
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
