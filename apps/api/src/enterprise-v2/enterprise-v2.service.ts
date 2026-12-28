import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { AuditService } from '@doctest-forge/audit';
import {
  BrownfieldDiscoveryIdSchema,
  BrownfieldDiscoveryPageSchema,
  BrownfieldDiscoverySchema,
  CreateBrownfieldDiscoveryInputSchema,
  CreateQaJourneyInputSchema,
  CreateTelemetryIncidentInputSchema,
  CreateTenantInputSchema,
  DocPublicationIdSchema,
  ListPageQuerySchema,
  ProjectIdSchema,
  ProjectMonitoringOverviewSchema,
  PromoteBrownfieldInputSchema,
  PromoteBrownfieldResultSchema,
  ProvisionedTenantSchema,
  QaJourneyPageSchema,
  QaJourneySchema,
  TelemetryIncidentIdSchema,
  TelemetryIncidentSchema,
  TenantIdSchema,
  UpdateTelemetryIncidentInputSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type BrownfieldDiscovery,
  type BrownfieldDiscoveryPage,
  type BrownfieldHeaderCheck,
  type BrownfieldInferredReq,
  type BrownfieldQaScenario,
  type BrownfieldRouteItem,
  type CreateBrownfieldDiscoveryInput,
  type CreateQaJourneyInput,
  type CreateTelemetryIncidentInput,
  type CreateTenantInput,
  type ListPageQuery,
  type PermissionName,
  type Project,
  type ProjectMonitoringOverview,
  type PromoteBrownfieldInput,
  type PromoteBrownfieldResult,
  type ProvisionedTenant,
  type QaJourney,
  type QaJourneyPage,
  type QaVisualStep,
  type TelemetryHealthStatus,
  type TelemetryIncident,
  type TelemetryIncidentSeverity,
  type TelemetryIncidentStatus,
  type TelemetrySeriesPoint,
  type TelemetryService,
  type TelemetryTier,
  type UpdateTelemetryIncidentInput,
} from '@doctest-forge/contracts';
import { getDatabasePool, withTenantTransaction } from '@doctest-forge/database';
import { AUTHORIZATION_ROLES } from '@doctest-forge/identity-access';
import type { ProjectService } from '@doctest-forge/tenant-project';
import { ApiError, ConflictError } from '../common/error-filter.js';
import { generateEnterprisePdf, markdownToPdfSections, type PdfSection } from '../common/pdf-generator.js';

export class EnterpriseV2NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'EnterpriseV2NotFoundError';
  }
}

export class EnterpriseV2AccessError extends Error {
  constructor(message = 'You do not have permission to access this resource') {
    super(message);
    this.name = 'EnterpriseV2AccessError';
  }
}

export interface EnterpriseV2Context {
  tenantId: string;
  actorId: string;
  requestId: string;
}

export interface EnterpriseV2ServiceOptions {
  projects: Pick<ProjectService, 'getById'>;
  audit: Pick<AuditService, 'appendInTransaction'>;
  provisionEnabled?: boolean;
  runInTenant?: typeof withTenantTransaction;
  getPool?: typeof getDatabasePool;
}

export interface PdfDownloadResult {
  filename: string;
  buffer: Buffer;
}

interface CountRow {
  total: number;
}

interface QaJourneyRow {
  id: string;
  tenant_id: string;
  project_id: string;
  title: string;
  target_url: string;
  intent_prompt: string;
  persona_profile: unknown;
  status: 'passed' | 'healed_passed' | 'failed';
  self_healed_count: number;
  confidence_pct: string | number;
  duration_ms: number;
  steps_json: unknown;
  playwright_spec: string;
  linked_requirement_id: string | null;
  evidence_digest: string;
  executed_by: string;
  executed_at: Date | string;
}

interface BrownfieldRow {
  id: string;
  tenant_id: string;
  project_id: string;
  target_url: string;
  target_label: string;
  auth_mode: 'authorized_internal_division' | 'vendor_written_consent' | 'self_sandbox_probe';
  ownership_attested: boolean;
  attestation_note: string;
  inspection_mode: 'live_safe_get_sandbox' | 'blueprint_deconstruction';
  status: 'completed' | 'promoted';
  security_score: number;
  routes_json: unknown;
  inferred_requirements_json: unknown;
  architecture_blueprint: string;
  header_checks_json: unknown;
  qa_scenarios_json: unknown;
  evidence_digest: string;
  promoted_count: number;
  discovered_by: string;
  discovered_at: Date | string;
}

interface TelemetryServiceRow {
  id: string;
  tenant_id: string;
  project_id: string;
  service_key: string;
  service_name: string;
  region: string;
  tier: TelemetryTier;
  health_status: TelemetryHealthStatus;
  availability_pct: string | number;
  error_rate_pct: string | number;
  p50_ms: number;
  p95_ms: number;
  p99_ms: number;
  rps: number;
  saturation_pct: number;
  series_json: unknown;
  updated_at: Date | string;
}

interface TelemetryIncidentRow {
  id: string;
  tenant_id: string;
  project_id: string;
  service_id: string;
  service_name: string;
  code: string;
  title: string;
  severity: TelemetryIncidentSeverity;
  status: TelemetryIncidentStatus;
  error_signature: string;
  trace_id: string;
  root_cause_note: string;
  linked_requirement_id: string | null;
  detected_at: Date | string;
  resolved_at: Date | string | null;
  updated_by: string;
}

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

function canonicalize(value: unknown): JsonValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('non-finite number in canonical JSON');
    return value;
  }
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: { [key: string]: JsonValue } = {};
    for (const key of Object.keys(record).sort()) {
      if (record[key] === undefined) continue;
      sorted[key] = canonicalize(record[key]);
    }
    return sorted;
  }
  throw new Error('unsupported value in canonical JSON');
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function slugify(value: string, fallback: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  if (/^[a-z0-9](?:[a-z0-9-]{1,62})$/.test(cleaned)) return cleaned;
  return fallback;
}

function safeFilename(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'doctest-forge-report'
  );
}

function mapQaJourney(row: QaJourneyRow): QaJourney {
  return QaJourneySchema.parse({
    id: row.id,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    title: row.title,
    targetUrl: row.target_url,
    intentPrompt: row.intent_prompt,
    personaProfile: row.persona_profile,
    status: row.status,
    selfHealedCount: row.self_healed_count,
    confidencePct: Number(row.confidence_pct),
    durationMs: row.duration_ms,
    steps: row.steps_json,
    playwrightSpec: row.playwright_spec,
    linkedRequirementId: row.linked_requirement_id,
    evidenceDigest: row.evidence_digest.trim(),
    executedBy: row.executed_by,
    executedAt: toIso(row.executed_at),
  });
}

function mapBrownfield(row: BrownfieldRow): BrownfieldDiscovery {
  return BrownfieldDiscoverySchema.parse({
    id: row.id,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    targetUrl: row.target_url,
    targetLabel: row.target_label,
    authMode: row.auth_mode,
    ownershipAttested: row.ownership_attested,
    attestationNote: row.attestation_note,
    inspectionMode: row.inspection_mode,
    status: row.status,
    securityScore: row.security_score,
    routes: row.routes_json,
    inferredRequirements: row.inferred_requirements_json,
    architectureBlueprint: row.architecture_blueprint,
    headerChecks: row.header_checks_json,
    qaScenarios: row.qa_scenarios_json,
    evidenceDigest: row.evidence_digest.trim(),
    promotedCount: row.promoted_count,
    discoveredBy: row.discovered_by,
    discoveredAt: toIso(row.discovered_at),
  });
}

function mapTelemetryService(row: TelemetryServiceRow): TelemetryService {
  return {
    id: row.id as TelemetryService['id'],
    tenantId: row.tenant_id as TelemetryService['tenantId'],
    projectId: row.project_id as TelemetryService['projectId'],
    serviceKey: row.service_key,
    serviceName: row.service_name,
    region: row.region,
    tier: row.tier,
    healthStatus: row.health_status,
    availabilityPct: Number(row.availability_pct),
    errorRatePct: Number(row.error_rate_pct),
    p50Ms: row.p50_ms,
    p95Ms: row.p95_ms,
    p99Ms: row.p99_ms,
    rps: row.rps,
    saturationPct: row.saturation_pct,
    series: (Array.isArray(row.series_json) ? row.series_json : []) as TelemetrySeriesPoint[],
    updatedAt: toIso(row.updated_at),
  };
}

function mapTelemetryIncident(row: TelemetryIncidentRow): TelemetryIncident {
  return TelemetryIncidentSchema.parse({
    id: row.id,
    tenantId: row.tenant_id,
    projectId: row.project_id,
    serviceId: row.service_id,
    serviceName: row.service_name,
    code: row.code,
    title: row.title,
    severity: row.severity,
    status: row.status,
    errorSignature: row.error_signature,
    traceId: row.trace_id,
    rootCauseNote: row.root_cause_note,
    linkedRequirementId: row.linked_requirement_id,
    detectedAt: toIso(row.detected_at),
    resolvedAt: row.resolved_at ? toIso(row.resolved_at) : null,
    updatedBy: row.updated_by,
  });
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  const nums: number[] = [];
  for (const part of parts) {
    // Reject octal/hex/leading-zero tricks explicitly
    if (!/^(?:0|[1-9]\d{0,2})$/.test(part)) return true;
    const n = Number(part);
    if (n < 0 || n > 255) return true;
    nums.push(n);
  }
  const [a, b] = [nums[0]!, nums[1]!];
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

/**
 * Strict SSRF guard for authorized Brownfield URL discovery.
 * Only `http://127.0.0.1:3001` or `http://localhost:3001` is permitted for a
 * single passive GET header inspection; all private, loopback, link-local,
 * metadata, and alternate IP-encoding targets are rejected.
 */
export function validateBrownfieldUrl(urlStr: string): { parsed: URL; isSelfSandbox: boolean } {
  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    throw new ApiError(400, 'INVALID_URL', 'Target URL must be a valid HTTP or HTTPS URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Only HTTP and HTTPS protocols are permitted');
  }
  if (parsed.username || parsed.password) {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Embedded credentials in target URL are not permitted');
  }
  if (
    parsed.origin === 'http://127.0.0.1:3001' ||
    parsed.origin === 'http://localhost:3001'
  ) {
    return { parsed, isSelfSandbox: true };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Target hostname is invalid');
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata' ||
    host === 'metadata.google.internal' ||
    host === 'metadata.goog' ||
    host === '::' ||
    host === '::1' ||
    host === '0'
  ) {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Target host is blocked by outbound SSRF policy');
  }
  // Block single-integer, hex, or octal numeric hosts
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Numeric or hexadecimal IP hosts are blocked');
  }
  // Block private/link-local IPv6 ranges and IPv4-mapped IPv6
  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80:') ||
      host.startsWith('::ffff:') ||
      host.startsWith('0:')
    ) {
      throw new ApiError(400, 'SSRF_BLOCKED', 'Target IPv6 address is blocked by outbound SSRF policy');
    }
  }
  // Check dotted IPv4 addresses and suspicious dotted numeric encodings
  if (/^[\da-fx.]+$/i.test(host) && host.includes('.')) {
    if (isBlockedIpv4(host)) {
      throw new ApiError(400, 'SSRF_BLOCKED', 'Target IP address is blocked by outbound SSRF policy');
    }
  }
  return { parsed, isSelfSandbox: false };
}

function generateHealthySeries(baseRps: number, baseP50: number, seedKey: string): TelemetrySeriesPoint[] {
  const hash = createHash('sha256').update(seedKey).digest();
  const points: TelemetrySeriesPoint[] = [];
  for (let i = 0; i < 24; i++) {
    const jitter = hash[i % hash.length]! % 17;
    const wave = Math.round(Math.sin((i / 24) * Math.PI * 2) * (baseRps * 0.14));
    const rps = Math.max(12, baseRps + wave + (jitter - 8));
    const p50Ms = Math.max(8, baseP50 + Math.round((jitter - 6) * 0.8));
    const p95Ms = p50Ms * 2 + 12 + (jitter % 9);
    const p99Ms = Math.round(p95Ms * 1.45) + (jitter % 14);
    const errorPct = Number((0.04 + (jitter % 7) * 0.015).toFixed(2));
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

function buildQaSimulation(input: CreateQaJourneyInput): {
  status: 'passed' | 'healed_passed';
  selfHealedCount: number;
  confidencePct: number;
  durationMs: number;
  steps: QaVisualStep[];
  playwrightSpec: string;
} {
  const p = input.personaProfile;
  const dwellMin = Math.min(p.dwellMsMin, p.dwellMsMax);
  const dwellMax = Math.max(p.dwellMsMin, p.dwellMsMax);
  const span = Math.max(1, dwellMax - dwellMin);
  const digest = createHash('sha256').update(`${input.title}:${input.targetUrl}:${input.intentPrompt}`).digest();
  const pickDwell = (idx: number) => dwellMin + (digest.readUInt16BE(idx * 2) % span);

  const shouldHeal = /(login|checkout|settle|submit|verify|button|form)/i.test(input.intentPrompt);
  const typingChars = 28;
  const typingDurationMs = Math.max(450, Math.round((typingChars / (p.typingWpm * 5)) * 60_000));
  const netFactor = p.networkProfile === 'mobile_4g_id' ? 1.55 : p.networkProfile === 'corp_vpn' ? 1.22 : 1.0;

  const focusNoun = input.intentPrompt
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 4)
    .slice(0, 3)
    .join(' ') || 'Primary workflow';

  const navWait = Math.round(pickDwell(0) * 0.5);
  const hoverWait = Math.round(pickDwell(1) * 0.45);
  const typeWait = pickDwell(2);
  const dwellPause = Math.round((dwellMin + dwellMax) / 2);
  const clickWait = Math.round(pickDwell(4) * 0.4);
  const assertWait = Math.round(pickDwell(5) * 0.35);

  const steps: QaVisualStep[] = [
    {
      index: 1,
      actionType: 'navigate',
      targetLabel: `Open ${input.targetUrl}`,
      semanticSelector: `page.goto('${input.targetUrl}', { waitUntil: 'networkidle' })`,
      healedFromSelector: null,
      confidencePct: 99.8,
      humanWaitMs: navWait,
      durationMs: Math.round(420 * netFactor) + navWait,
      status: 'passed',
      assertionText: `Viewport ${p.viewport} (${p.locale}) rendered primary landmark with HTTP 200`,
      viewportNote: `${p.viewport} · ${p.networkProfile}`,
    },
    {
      index: 2,
      actionType: 'hover',
      targetLabel: `Scan ${focusNoun} section`,
      semanticSelector: `getByRole('region', { name: /${focusNoun.split(' ')[0] ?? 'main'}/i })`,
      healedFromSelector: null,
      confidencePct: 99.2,
      humanWaitMs: hoverWait,
      durationMs: Math.round(180 * netFactor) + hoverWait,
      status: 'passed',
      assertionText: `Mouse pointer settled with ${p.mouseJitter} micro-jitter over interactive header`,
      viewportNote: `Pointer jitter: ${p.mouseJitter}`,
    },
    {
      index: 3,
      actionType: 'type_human',
      targetLabel: 'Enter structured workflow input',
      semanticSelector: `getByLabel(/reference|amount|email|search|note/i).first()`,
      healedFromSelector: null,
      confidencePct: 99.1,
      humanWaitMs: typeWait,
      durationMs: typingDurationMs + typeWait,
      status: 'passed',
      assertionText: `Typed ${typingChars} characters at ~${p.typingWpm} WPM human cadence`,
      viewportNote: `Cadence: ${p.typingWpm} WPM`,
    },
    {
      index: 4,
      actionType: 'wait_dwell',
      targetLabel: 'Visual reading & review dwell',
      semanticSelector: `page.waitForTimeout(${dwellPause})`,
      healedFromSelector: null,
      confidencePct: 100,
      humanWaitMs: dwellPause,
      durationMs: dwellPause,
      status: 'passed',
      assertionText: `Human review pause completed (${dwellMin}–${dwellMax} ms window)`,
      viewportNote: `No layout shift detected`,
    },
    {
      index: 5,
      actionType: 'click',
      targetLabel: shouldHeal ? 'Trigger primary submit action (self-healed)' : 'Advance workflow action',
      semanticSelector: `getByRole('button', { name: /submit|confirm|settle|verify|continue/i })`,
      healedFromSelector: shouldHeal ? '#legacy-btn-submit' : null,
      confidencePct: shouldHeal ? 98.4 : 99.5,
      humanWaitMs: clickWait,
      durationMs: Math.round(240 * netFactor) + clickWait,
      status: shouldHeal ? 'healed' : 'passed',
      assertionText: shouldHeal
        ? 'Original CSS selector #legacy-btn-submit missed DOM; healed to accessible role locator'
        : 'Accessible button locator matched uniquely and dispatched click event',
      viewportNote: shouldHeal ? 'Auto-healed semantic match (98.4%)' : 'Primary locator stable',
    },
    {
      index: 6,
      actionType: 'assert_visual',
      targetLabel: 'Verify visual state & evidence digest',
      semanticSelector: `getByRole('status').or(getByRole('alert'))`,
      healedFromSelector: null,
      confidencePct: 99.6,
      humanWaitMs: assertWait,
      durationMs: Math.round(290 * netFactor) + assertWait,
      status: 'passed',
      assertionText: 'Confirmation banner visible, zero console errors, screenshot digest captured',
      viewportNote: `Baseline diff < 0.1%`,
    },
  ];

  const durationMs = steps.reduce((sum, s) => sum + s.durationMs, 0);
  const selfHealedCount = shouldHeal ? 1 : 0;
  const status = shouldHeal ? 'healed_passed' : 'passed';
  const confidencePct = shouldHeal ? 98.4 : 99.6;

  const escapedTitle = input.title.replace(/'/g, "\\'");
  const escapedUrl = input.targetUrl.replace(/'/g, "\\'");
  const playwrightSpec = [
    `import { test, expect } from '@playwright/test';`,
    ``,
    `// Generated by DocTest Forge Human-Behavior QA Studio`,
    `// Persona: ${p.humanLabel} | Cadence: ${p.typingWpm} WPM | Dwell: ${dwellMin}-${dwellMax}ms | Jitter: ${p.mouseJitter}`,
    `// Network: ${p.networkProfile} | Locale: ${p.locale} | Viewport: ${p.viewport}`,
    `test('${escapedTitle}', async ({ page }) => {`,
    `  await page.setViewportSize({ width: ${Number(p.viewport.split('x')[0]) || 1440}, height: ${Number(p.viewport.split('x')[1]) || 900} });`,
    `  await page.goto('${escapedUrl}', { waitUntil: 'networkidle' });`,
    `  await page.waitForTimeout(${navWait}); // Human orientation pause`,
    ``,
    `  // Hover interactive landmark with ${p.mouseJitter} pointer settle`,
    `  await page.getByRole('region').first().hover();`,
    `  await page.waitForTimeout(${hoverWait});`,
    ``,
    `  // Type at human cadence (~${p.typingWpm} WPM)`,
    `  const inputField = page.getByLabel(/reference|amount|email|search|note/i).first();`,
    `  if (await inputField.isVisible()) {`,
    `    await inputField.pressSequentially('DF-VERIFY-2026-001', { delay: ${Math.max(40, Math.round(12_000 / p.typingWpm))} });`,
    `  }`,
    `  await page.waitForTimeout(${dwellPause}); // Review dwell before submit`,
    ``,
    shouldHeal
      ? `  // Self-healed locator: #legacy-btn-submit -> semantic accessible role (98.4% confidence)`
      : `  // Stable semantic role locator`,
    `  const primaryAction = page.getByRole('button', { name: /submit|confirm|settle|verify|continue/i }).first();`,
    `  await expect(primaryAction).toBeVisible();`,
    `  await primaryAction.click();`,
    ``,
    `  await expect(page.getByRole('status').or(page.getByRole('alert')).first()).toBeVisible();`,
    `});`,
  ].join('\n');

  return { status, selfHealedCount, confidencePct, durationMs, steps, playwrightSpec };
}

function buildHeaderChecksFromMap(headers: Headers): BrownfieldHeaderCheck[] {
  const specs: Array<{ key: string; label: string; recommendation: string }> = [
    {
      key: 'content-security-policy',
      label: 'Content-Security-Policy',
      recommendation: "Enforce strict CSP with default-src 'none' or nonce-scoped script-src and frame-ancestors 'none'.",
    },
    {
      key: 'x-content-type-options',
      label: 'X-Content-Type-Options',
      recommendation: 'Set X-Content-Type-Options: nosniff to prevent MIME confusion.',
    },
    {
      key: 'x-frame-options',
      label: 'X-Frame-Options',
      recommendation: 'Set X-Frame-Options: DENY to block clickjacking embeds.',
    },
    {
      key: 'referrer-policy',
      label: 'Referrer-Policy',
      recommendation: 'Set Referrer-Policy: no-referrer or strict-origin-when-cross-origin.',
    },
    {
      key: 'strict-transport-security',
      label: 'Strict-Transport-Security',
      recommendation: 'Serve HSTS (max-age=31536000; includeSubDomains) over TLS in production.',
    },
    {
      key: 'permissions-policy',
      label: 'Permissions-Policy',
      recommendation: 'Restrict unused browser features (camera=(), microphone=(), geolocation=()).',
    },
  ];
  return specs.map((spec) => {
    const val = headers.get(spec.key);
    if (val) {
      return {
        header: spec.label,
        status: 'present',
        observedValue: val.slice(0, 195),
        recommendation: spec.recommendation,
      };
    }
    return {
      header: spec.label,
      status: spec.key === 'strict-transport-security' ? 'advisory' : 'missing',
      observedValue: spec.key === 'strict-transport-security' ? 'Not set (plain HTTP sandbox)' : 'Not present in response',
      recommendation: spec.recommendation,
    };
  });
}

function buildBlueprintDiscovery(
  parsedUrl: URL,
  input: CreateBrownfieldDiscoveryInput,
): {
  securityScore: number;
  routes: BrownfieldRouteItem[];
  inferredRequirements: BrownfieldInferredReq[];
  architectureBlueprint: string;
  headerChecks: BrownfieldHeaderCheck[];
  qaScenarios: BrownfieldQaScenario[];
} {
  const host = parsedUrl.host;
  const snippet = (input.observedSnippet ?? '').toLowerCase();
  const hasCsp = snippet.includes('content-security-policy');
  const hasHsts = snippet.includes('strict-transport-security') || parsedUrl.protocol === 'https:';
  const hasNoSniff = snippet.includes('nosniff');
  const hasFrameDeny = snippet.includes('x-frame-options') || snippet.includes('frame-ancestors');
  const hasReferrer = snippet.includes('referrer-policy');
  const hasPerms = snippet.includes('permissions-policy');

  const headerChecks: BrownfieldHeaderCheck[] = [
    {
      header: 'Content-Security-Policy',
      status: hasCsp ? 'present' : 'advisory',
      observedValue: hasCsp ? 'Declared in supplied evidence snippet' : 'Blueprint mode — verify at gateway edge',
      recommendation: "Enforce frame-ancestors 'none' and restrict script/connect origins.",
    },
    {
      header: 'Strict-Transport-Security',
      status: hasHsts ? 'present' : 'missing',
      observedValue: parsedUrl.protocol === 'https:' ? 'HTTPS scheme declared' : 'HTTP scheme declared',
      recommendation: 'Require TLS 1.3 with max-age=31536000; includeSubDomains.',
    },
    {
      header: 'X-Content-Type-Options',
      status: hasNoSniff ? 'present' : 'advisory',
      observedValue: hasNoSniff ? 'nosniff noted in evidence snippet' : 'Unverified (no active external fetch)',
      recommendation: 'Add X-Content-Type-Options: nosniff on all API and HTML responses.',
    },
    {
      header: 'X-Frame-Options',
      status: hasFrameDeny ? 'present' : 'advisory',
      observedValue: hasFrameDeny ? 'Clickjacking defense noted in snippet' : 'Unverified (passive blueprint mode)',
      recommendation: 'Return X-Frame-Options: DENY across authenticated portals.',
    },
    {
      header: 'Referrer-Policy',
      status: hasReferrer ? 'present' : 'advisory',
      observedValue: hasReferrer ? 'Declared in supplied snippet' : 'Unverified (passive blueprint mode)',
      recommendation: 'Set no-referrer to prevent URL token leakage.',
    },
    {
      header: 'Permissions-Policy',
      status: hasPerms ? 'present' : 'advisory',
      observedValue: hasPerms ? 'Declared in supplied snippet' : 'Unverified (passive blueprint mode)',
      recommendation: 'Disable camera, microphone, and geolocation unless required.',
    },
  ];

  const baseScore =
    58 +
    headerChecks.reduce(
      (sum, h) => sum + (h.status === 'present' ? 7 : h.status === 'advisory' ? 2 : -4),
      0,
    );
  const securityScore = Math.max(40, Math.min(98, baseScore));

  const routes: BrownfieldRouteItem[] = [
    {
      path: `${parsedUrl.pathname === '/' ? '' : parsedUrl.pathname}/auth/session`,
      method: 'POST',
      purpose: 'Exchange identity assertion for opaque HttpOnly session token',
      authRequired: false,
      dataSensitivity: 'regulated',
    },
    {
      path: '/api/v1/transactions/status',
      method: 'GET',
      purpose: 'Read settlement or workflow status scoped by tenant boundary',
      authRequired: true,
      dataSensitivity: 'regulated',
    },
    {
      path: '/api/v1/transactions/submit',
      method: 'POST',
      purpose: 'Idempotent state-changing submission endpoint with replay protection',
      authRequired: true,
      dataSensitivity: 'regulated',
    },
    {
      path: '/api/v1/audit/export',
      method: 'GET',
      purpose: 'Export hash-chained operational evidence records for assurance review',
      authRequired: true,
      dataSensitivity: 'internal',
    },
    {
      path: '/healthz',
      method: 'GET',
      purpose: 'Non-sensitive liveness probe for load balancer health checks',
      authRequired: false,
      dataSensitivity: 'public',
    },
  ];

  const inferredRequirements: BrownfieldInferredReq[] = [
    {
      code: 'REQ-BF-01',
      title: 'Tenant Boundary & Authorization Enforcement',
      statement: `All protected routes exposed by ${input.targetLabel} (${host}) SHALL authenticate requests via server-verified session tokens and deny cross-tenant object references with HTTP 403/404.`,
      category: 'security',
    },
    {
      code: 'REQ-BF-02',
      title: 'Idempotent Submission & Replay Defense',
      statement: `State-changing endpoints under ${host} SHALL enforce scoped Idempotency-Key verification and reject conflicting payload reuse with HTTP 409.`,
      category: 'resilience',
    },
    {
      code: 'REQ-BF-03',
      title: 'Hardened Edge Security Header Baseline',
      statement: `Gateway ingress for ${input.targetLabel} SHALL emit CSP frame-ancestors 'none', X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer, and HSTS.`,
      category: 'security',
    },
    {
      code: 'REQ-BF-04',
      title: 'Tamper-Evident Operational Audit Trail',
      statement: `Privileged approvals, configuration updates, and financial mutations in ${input.targetLabel} SHALL append canonical SHA-256 hash-chained audit records retained per policy.`,
      category: 'audit',
    },
    {
      code: 'REQ-BF-05',
      title: 'Graceful Downstream Degradation & Timeout Budgeting',
      statement: `API handlers interacting with partner services SHALL enforce bounded timeouts, circuit breakers, and structured error envelopes without leaking stack traces.`,
      category: 'functional',
    },
  ];

  const architectureBlueprint = [
    `# Brownfield Reverse-Engineered Blueprint: ${input.targetLabel}`,
    '',
    `- **Authorized Target**: \`${parsedUrl.toString()}\``,
    `- **Authorization Mode**: \`${input.authMode}\``,
    `- **Inspection Mode**: \`blueprint_deconstruction\` (zero outbound probing)`,
    `- **Attestation**: ${input.attestationNote}`,
    '',
    '## C4 Context & Trust Boundaries',
    '',
    '```text',
    `[External Operator / Browser] --(TLS + CSP + CSRF)--> [Edge Gateway: ${host}]`,
    `                                                              |`,
    `                                                      (OIDC / Opaque Session)`,
    `                                                              v`,
    `                                                    [Core Domain API Layer]`,
    `                                                       /                \\`,
    `                                            [Forced-RLS Ledger]   [Append-Only Audit Chain]`,
    '```',
    '',
    '## Discovered Surface Contract',
    ...routes.map((r) => `- \`${r.method} ${r.path}\` — ${r.purpose} (\`${r.dataSensitivity}\`)`),
    '',
    '## Key Remediation Priorities',
    '- Verify CSP, HSTS, and frame-ancestors headers directly at the reverse proxy layer.',
    '- Bind state-changing endpoints to tenant-scoped idempotency keys and CSRF tokens.',
    '- Link promoted requirements to live QA Human-Behavior journeys and 12-probe security runs.',
  ].join('\n');

  const qaScenarios: BrownfieldQaScenario[] = [
    {
      title: `Authenticated Flow Smoke (${input.targetLabel})`,
      persona: 'APAC Operations Analyst',
      intent: `Navigate to ${host}, sign in with authorized sandbox role, inspect status view, and confirm clean confirmation banner.`,
    },
    {
      title: 'Idempotent Replay & Conflict Guard',
      persona: 'QA Automation Lead',
      intent: `Submit a workflow form twice with identical key, confirm replay stability, and verify no duplicate transaction record.`,
    },
    {
      title: 'Unauthorized Cross-Tenant Access Rejection',
      persona: 'Red Team Assessor',
      intent: 'Verify protected route fails closed with HTTP 403/404 and emits no sensitive metadata on unauthorized request.',
    },
  ];

  return { securityScore, routes, inferredRequirements, architectureBlueprint, headerChecks, qaScenarios };
}

function worstStatus(statuses: readonly TelemetryHealthStatus[]): TelemetryHealthStatus {
  if (statuses.includes('critical')) return 'critical';
  if (statuses.includes('degraded')) return 'degraded';
  return 'healthy';
}

export class EnterpriseV2Service {
  private readonly runInTenant: typeof withTenantTransaction;
  private readonly getPool: typeof getDatabasePool;

  constructor(private readonly options: EnterpriseV2ServiceOptions) {
    this.runInTenant = options.runInTenant ?? withTenantTransaction;
    this.getPool = options.getPool ?? getDatabasePool;
  }

  canProvisionTenant(): boolean {
    return Boolean(this.options.provisionEnabled) && process.env.NODE_ENV !== 'production';
  }

  private async requireProjectPermission(
    projectIdInput: string,
    context: EnterpriseV2Context,
    permission: PermissionName,
  ): Promise<{ tenantId: ReturnType<typeof TenantIdSchema.parse>; actorId: ReturnType<typeof UserIdSchema.parse>; project: Project }> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const actorId = UserIdSchema.parse(context.actorId);
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const project = await this.options.projects.getById(projectId, { tenantId, actorId });
    if (!project) throw new EnterpriseV2NotFoundError('Project not found');
    if (!project.permissions.includes(permission)) throw new EnterpriseV2AccessError();
    return { tenantId, actorId, project };
  }

  private async requireAnyProjectPermission(
    projectIdInput: string,
    context: EnterpriseV2Context,
    permissions: readonly PermissionName[],
  ): Promise<{ tenantId: ReturnType<typeof TenantIdSchema.parse>; actorId: ReturnType<typeof UserIdSchema.parse>; project: Project }> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const actorId = UserIdSchema.parse(context.actorId);
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const project = await this.options.projects.getById(projectId, { tenantId, actorId });
    if (!project) throw new EnterpriseV2NotFoundError('Project not found');
    if (!permissions.some((p) => project.permissions.includes(p))) throw new EnterpriseV2AccessError();
    return { tenantId, actorId, project };
  }

  async provisionTenant(input: CreateTenantInput): Promise<ProvisionedTenant> {
    if (!this.canProvisionTenant()) {
      throw new EnterpriseV2NotFoundError('Route not found');
    }
    const parsed = CreateTenantInputSchema.parse(input);
    const tenantId = TenantIdSchema.parse(randomUUID());
    const workspaceId = WorkspaceIdSchema.parse(randomUUID());
    const projectId = ProjectIdSchema.parse(randomUUID());
    const workspaceSlug = slugify(parsed.initialWorkspaceName, 'primary-workspace');
    const now = new Date().toISOString();

    const client = await this.getPool().connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);

      await client.query(
        `insert into tenant_registry (id, slug, name, region, industry, created_at)
         values ($1, $2, $3, $4, $5, $6)`,
        [tenantId, parsed.slug, parsed.name, parsed.region, parsed.industry, now],
      );

      await client.query(
        `insert into tenants (id, slug, name, created_at, updated_at)
         values ($1, $2, $3, $4, $4)`,
        [tenantId, parsed.slug, parsed.name, now],
      );

      let adminUserId = '';
      let adminEmail = '';
      for (const role of AUTHORIZATION_ROLES) {
        const userId = randomUUID();
        const roleSlug = role
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        const email = `${roleSlug}@${parsed.slug}.example.test`;
        const displayName = `${parsed.name.slice(0, 48).trim()} ${role}`.slice(0, 120);
        await client.query(
          `insert into users (id, tenant_id, email, display_name, created_at, updated_at)
           values ($1, $2, $3, $4, $5, $5)`,
          [userId, tenantId, email, displayName, now],
        );
        await client.query(
          `insert into memberships (tenant_id, user_id, role_id, workspace_id, project_id)
           select $1, $2, r.id, null, null from roles r where r.name = $3`,
          [tenantId, userId, role],
        );
        if (role === 'Platform Admin') {
          adminUserId = userId;
          adminEmail = email;
        }
      }

      await client.query(
        `insert into workspaces (id, tenant_id, slug, name, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $5)`,
        [workspaceId, tenantId, workspaceSlug, parsed.initialWorkspaceName, now],
      );

      await client.query(
        `insert into projects (id, tenant_id, workspace_id, name, description, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $6)`,
        [
          projectId,
          tenantId,
          workspaceId,
          parsed.initialProjectName,
          `Provisioned ${parsed.industry} governance workspace (${parsed.region}).`,
          now,
        ],
      );

      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId,
        projectId,
        actorId: UserIdSchema.parse(adminUserId),
        action: 'tenant.provisioned',
        targetType: 'tenant',
        targetId: tenantId,
        occurredAt: now,
        requestId: `provision-${tenantId.slice(0, 8)}`,
        metadata: {
          slug: parsed.slug,
          region: parsed.region,
          industry: parsed.industry,
          personasProvisioned: AUTHORIZATION_ROLES.length,
        },
      });

      const defaultServices: Array<{
        key: string;
        name: string;
        tier: TelemetryTier;
        rps: number;
        p50: number;
        p95: number;
        p99: number;
        sat: number;
      }> = [
        { key: 'edge-gateway', name: 'Edge API Gateway', tier: 'edge', rps: 620, p50: 18, p95: 44, p99: 79, sat: 34 },
        { key: 'core-settlement-api', name: 'Core Settlement API', tier: 'core_api', rps: 480, p50: 32, p95: 78, p99: 132, sat: 46 },
        { key: 'ledger-sync', name: 'Ledger Sync Service', tier: 'ledger', rps: 290, p50: 24, p95: 56, p99: 98, sat: 39 },
        { key: 'async-webhook-worker', name: 'Async Webhook Worker', tier: 'async_worker', rps: 180, p50: 41, p95: 92, p99: 164, sat: 28 },
      ];

      for (const svc of defaultServices) {
        const series = generateHealthySeries(svc.rps, svc.p50, `${tenantId}:${svc.key}`);
        await client.query(
          `insert into telemetry_services
             (tenant_id, project_id, service_key, service_name, region, tier,
              health_status, availability_pct, error_rate_pct, p50_ms, p95_ms, p99_ms,
              rps, saturation_pct, series_json, updated_at)
           values ($1, $2, $3, $4, $5, $6, 'healthy', 99.985, 0.06, $7, $8, $9, $10, $11, $12, $13)`,
          [
            tenantId,
            projectId,
            svc.key,
            svc.name,
            parsed.region,
            svc.tier,
            svc.p50,
            svc.p95,
            svc.p99,
            svc.rps,
            svc.sat,
            JSON.stringify(series),
            now,
          ],
        );
      }

      await client.query('commit');
      return ProvisionedTenantSchema.parse({
        tenantId,
        slug: parsed.slug,
        name: parsed.name,
        region: parsed.region,
        industry: parsed.industry,
        workspaceId,
        projectId,
        adminEmail,
        personasProvisioned: AUTHORIZATION_ROLES.length,
        createdAt: now,
      });
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      const pgCode = (error as { code?: string } | null)?.code;
      if (pgCode === '23505') {
        throw new ConflictError('A tenant with this slug already exists');
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async listQaJourneys(
    projectIdInput: string,
    query: ListPageQuery,
    context: EnterpriseV2Context,
  ): Promise<QaJourneyPage> {
    const parsed = ListPageQuerySchema.parse(query);
    const { tenantId, project } = await this.requireProjectPermission(projectIdInput, context, 'execution:read');
    return this.runInTenant(tenantId, async (client) => {
      const countRes = await client.query<CountRow>(
        `select count(*)::int as total from qa_automation_journeys where tenant_id = $1 and project_id = $2`,
        [tenantId, project.id],
      );
      const totalItems = countRes.rows[0]?.total ?? 0;
      const offset = (parsed.page - 1) * parsed.pageSize;
      const { rows } = await client.query<QaJourneyRow>(
        `select id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
                status, self_healed_count, confidence_pct, duration_ms, steps_json,
                playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at
           from qa_automation_journeys
          where tenant_id = $1 and project_id = $2
          order by executed_at desc, id desc
          limit $3 offset $4`,
        [tenantId, project.id, parsed.pageSize, offset],
      );
      return QaJourneyPageSchema.parse({
        data: rows.map(mapQaJourney),
        pagination: {
          page: parsed.page,
          pageSize: parsed.pageSize,
          totalItems,
          totalPages: Math.ceil(totalItems / parsed.pageSize),
        },
      });
    });
  }

  async createQaJourney(
    projectIdInput: string,
    input: CreateQaJourneyInput,
    context: EnterpriseV2Context,
  ): Promise<QaJourney> {
    const parsed = CreateQaJourneyInputSchema.parse(input);
    const { tenantId, actorId, project } = await this.requireProjectPermission(projectIdInput, context, 'execution:run');
    const sim = buildQaSimulation(parsed);
    const executedAt = new Date().toISOString();
    const evidenceDigest = sha256Hex(
      canonicalJson({
        tenantId,
        projectId: project.id,
        title: parsed.title,
        targetUrl: parsed.targetUrl,
        intentPrompt: parsed.intentPrompt,
        personaProfile: parsed.personaProfile,
        status: sim.status,
        selfHealedCount: sim.selfHealedCount,
        confidencePct: sim.confidencePct,
        steps: sim.steps,
      }),
    );

    return this.runInTenant(tenantId, async (client) => {
      if (parsed.linkedRequirementId) {
        const reqCheck = await client.query<{ id: string }>(
          `select id from requirements where tenant_id = $1 and project_id = $2 and id = $3`,
          [tenantId, project.id, parsed.linkedRequirementId],
        );
        if (!reqCheck.rows[0]) throw new EnterpriseV2NotFoundError('Requirement not found');
      }
      const inserted = await client.query<QaJourneyRow>(
        `insert into qa_automation_journeys
           (tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
            status, self_healed_count, confidence_pct, duration_ms, steps_json,
            playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         returning id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
                   status, self_healed_count, confidence_pct, duration_ms, steps_json,
                   playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at`,
        [
          tenantId,
          project.id,
          parsed.title,
          parsed.targetUrl,
          parsed.intentPrompt,
          JSON.stringify(parsed.personaProfile),
          sim.status,
          sim.selfHealedCount,
          sim.confidencePct,
          sim.durationMs,
          JSON.stringify(sim.steps),
          sim.playwrightSpec,
          parsed.linkedRequirementId ?? null,
          evidenceDigest,
          actorId,
          executedAt,
        ],
      );
      const journey = mapQaJourney(inserted.rows[0]!);
      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'qa.journey_executed',
        targetType: 'qa_automation_journey',
        targetId: journey.id,
        occurredAt: executedAt,
        requestId: context.requestId,
        metadata: {
          status: journey.status,
          selfHealedCount: journey.selfHealedCount,
          confidencePct: journey.confidencePct,
          evidenceDigest: journey.evidenceDigest,
        },
      });
      return journey;
    });
  }

  async listBrownfieldDiscoveries(
    projectIdInput: string,
    query: ListPageQuery,
    context: EnterpriseV2Context,
  ): Promise<BrownfieldDiscoveryPage> {
    const parsed = ListPageQuerySchema.parse(query);
    const { tenantId, project } = await this.requireAnyProjectPermission(projectIdInput, context, [
      'source:read',
      'design:read',
    ]);
    return this.runInTenant(tenantId, async (client) => {
      const countRes = await client.query<CountRow>(
        `select count(*)::int as total from brownfield_discoveries where tenant_id = $1 and project_id = $2`,
        [tenantId, project.id],
      );
      const totalItems = countRes.rows[0]?.total ?? 0;
      const offset = (parsed.page - 1) * parsed.pageSize;
      const { rows } = await client.query<BrownfieldRow>(
        `select id, tenant_id, project_id, target_url, target_label, auth_mode,
                ownership_attested, attestation_note, inspection_mode, status,
                security_score, routes_json, inferred_requirements_json,
                architecture_blueprint, header_checks_json, qa_scenarios_json,
                evidence_digest, promoted_count, discovered_by, discovered_at
           from brownfield_discoveries
          where tenant_id = $1 and project_id = $2
          order by discovered_at desc, id desc
          limit $3 offset $4`,
        [tenantId, project.id, parsed.pageSize, offset],
      );
      return BrownfieldDiscoveryPageSchema.parse({
        data: rows.map(mapBrownfield),
        pagination: {
          page: parsed.page,
          pageSize: parsed.pageSize,
          totalItems,
          totalPages: Math.ceil(totalItems / parsed.pageSize),
        },
      });
    });
  }

  async createBrownfieldDiscovery(
    projectIdInput: string,
    input: CreateBrownfieldDiscoveryInput,
    context: EnterpriseV2Context,
  ): Promise<BrownfieldDiscovery> {
    const parsed = CreateBrownfieldDiscoveryInputSchema.parse(input);
    const { tenantId, actorId, project } = await this.requireAnyProjectPermission(projectIdInput, context, [
      'design:write',
      'security:assess',
      'source:upload',
    ]);
    if (parsed.ownershipAttested !== true) {
      throw new ApiError(
        400,
        'OWNERSHIP_ATTESTATION_REQUIRED',
        'Explicit ownership or written authorization attestation is required before discovery',
      );
    }
    const { parsed: targetUrlObj, isSelfSandbox } = validateBrownfieldUrl(parsed.targetUrl);

    let inspectionMode: 'live_safe_get_sandbox' | 'blueprint_deconstruction' = 'blueprint_deconstruction';
    const blueprint = buildBlueprintDiscovery(targetUrlObj, parsed);
    let headerChecks = blueprint.headerChecks;
    let securityScore = blueprint.securityScore;
    let architectureBlueprint = blueprint.architectureBlueprint;

    if (isSelfSandbox) {
      inspectionMode = 'live_safe_get_sandbox';
      try {
        const res = await fetch(targetUrlObj.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: AbortSignal.timeout(3000),
        });
        headerChecks = buildHeaderChecksFromMap(res.headers);
        const present = headerChecks.filter((h) => h.status === 'present').length;
        const missing = headerChecks.filter((h) => h.status === 'missing').length;
        securityScore = Math.max(35, Math.min(99, 55 + present * 8 - missing * 6));
        architectureBlueprint = architectureBlueprint.replace(
          '`blueprint_deconstruction` (zero outbound probing)',
          `\`live_safe_get_sandbox\` (passive GET HTTP ${res.status}, header inspection only)`,
        );
      } catch {
        headerChecks = [
          {
            header: 'Sandbox Reachability',
            status: 'advisory',
            observedValue: 'Local sandbox did not respond within 3000ms',
            recommendation: 'Start the web BFF on port 3001 to collect live passive header checks.',
          },
          ...headerChecks.slice(0, 5),
        ];
        architectureBlueprint = architectureBlueprint.replace(
          '`blueprint_deconstruction` (zero outbound probing)',
          '`live_safe_get_sandbox` (passive GET attempted; sandbox offline)',
        );
      }
    }

    const discoveredAt = new Date().toISOString();
    const evidenceDigest = sha256Hex(
      canonicalJson({
        tenantId,
        projectId: project.id,
        targetUrl: parsed.targetUrl,
        authMode: parsed.authMode,
        inspectionMode,
        securityScore,
        routes: blueprint.routes,
        headerChecks,
      }),
    );

    return this.runInTenant(tenantId, async (client) => {
      const inserted = await client.query<BrownfieldRow>(
        `insert into brownfield_discoveries
           (tenant_id, project_id, target_url, target_label, auth_mode,
            ownership_attested, attestation_note, inspection_mode, status,
            security_score, routes_json, inferred_requirements_json,
            architecture_blueprint, header_checks_json, qa_scenarios_json,
            evidence_digest, promoted_count, discovered_by, discovered_at)
         values ($1, $2, $3, $4, $5, true, $6, $7, 'completed', $8, $9, $10, $11, $12, $13, $14, 0, $15, $16)
         returning id, tenant_id, project_id, target_url, target_label, auth_mode,
                   ownership_attested, attestation_note, inspection_mode, status,
                   security_score, routes_json, inferred_requirements_json,
                   architecture_blueprint, header_checks_json, qa_scenarios_json,
                   evidence_digest, promoted_count, discovered_by, discovered_at`,
        [
          tenantId,
          project.id,
          parsed.targetUrl,
          parsed.targetLabel,
          parsed.authMode,
          parsed.attestationNote,
          inspectionMode,
          securityScore,
          JSON.stringify(blueprint.routes),
          JSON.stringify(blueprint.inferredRequirements),
          architectureBlueprint,
          JSON.stringify(headerChecks),
          JSON.stringify(blueprint.qaScenarios),
          evidenceDigest,
          actorId,
          discoveredAt,
        ],
      );
      const discovery = mapBrownfield(inserted.rows[0]!);
      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'brownfield.discovered',
        targetType: 'brownfield_discovery',
        targetId: discovery.id,
        occurredAt: discoveredAt,
        requestId: context.requestId,
        metadata: {
          authMode: discovery.authMode,
          inspectionMode: discovery.inspectionMode,
          securityScore: discovery.securityScore,
          evidenceDigest: discovery.evidenceDigest,
        },
      });
      return discovery;
    });
  }

  async promoteBrownfieldDiscovery(
    discoveryIdInput: string,
    input: PromoteBrownfieldInput,
    context: EnterpriseV2Context,
  ): Promise<PromoteBrownfieldResult> {
    const discoveryId = BrownfieldDiscoveryIdSchema.parse(discoveryIdInput);
    const parsed = PromoteBrownfieldInputSchema.parse(input);
    const tenantId = TenantIdSchema.parse(context.tenantId);

    const projectId = await this.runInTenant(tenantId, async (client) => {
      const { rows } = await client.query<{ project_id: string }>(
        `select project_id from brownfield_discoveries where tenant_id = $1 and id = $2`,
        [tenantId, discoveryId],
      );
      return rows[0]?.project_id ?? null;
    });
    if (!projectId) throw new EnterpriseV2NotFoundError('Brownfield discovery not found');

    const { actorId, project } = await this.requireAnyProjectPermission(projectId, context, [
      'design:write',
      'security:assess',
      'source:upload',
    ]);

    return this.runInTenant(tenantId, async (client) => {
      const locked = await client.query<BrownfieldRow>(
        `select id, tenant_id, project_id, target_url, target_label, auth_mode,
                ownership_attested, attestation_note, inspection_mode, status,
                security_score, routes_json, inferred_requirements_json,
                architecture_blueprint, header_checks_json, qa_scenarios_json,
                evidence_digest, promoted_count, discovered_by, discovered_at
           from brownfield_discoveries
          where tenant_id = $1 and id = $2
          for update`,
        [tenantId, discoveryId],
      );
      const row = locked.rows[0];
      if (!row) throw new EnterpriseV2NotFoundError('Brownfield discovery not found');

      const inferred = (Array.isArray(row.inferred_requirements_json)
        ? row.inferred_requirements_json
        : []) as BrownfieldInferredReq[];
      const limit = parsed.requirementLimit ?? 4;
      const toPromote = inferred.slice(0, limit);
      const now = new Date().toISOString();

      const existingTitlesRes = await client.query<{ title: string }>(
        `select title from requirements where tenant_id = $1 and project_id = $2`,
        [tenantId, project.id],
      );
      const existingTitles = new Set(existingTitlesRes.rows.map((r) => r.title.toLowerCase()));

      let requirementsCreated = 0;
      for (const req of toPromote) {
        const candidateTitle = `${req.code}: ${req.title}`.slice(0, 200);
        if (existingTitles.has(candidateTitle.toLowerCase())) continue;
        await client.query(
          `insert into requirements
             (tenant_id, project_id, title, description, state, version, created_by, updated_by, created_at, updated_at)
           values ($1, $2, $3, $4, 'draft', 1, $5, $5, $6, $6)`,
          [
            tenantId,
            project.id,
            candidateTitle,
            `[Brownfield: ${row.target_label} | ${req.category}] ${req.statement}`.slice(0, 10000),
            actorId,
            now,
          ],
        );
        existingTitles.add(candidateTitle.toLowerCase());
        requirementsCreated += 1;
      }

      let artifactCreated = false;
      if (parsed.createArchitectureArtifact) {
        const artifactTitle = `Brownfield Architecture Blueprint: ${row.target_label}`.slice(0, 200);
        const existingArt = await client.query<{ id: string }>(
          `select id from design_artifacts where tenant_id = $1 and project_id = $2 and title = $3`,
          [tenantId, project.id, artifactTitle],
        );
        if (!existingArt.rows[0]) {
          await client.query(
            `insert into design_artifacts
               (tenant_id, project_id, kind, title, body, state, version, created_by, updated_by, created_at, updated_at)
             values ($1, $2, 'architecture', $3, $4, 'draft', 1, $5, $5, $6, $6)`,
            [tenantId, project.id, artifactTitle, row.architecture_blueprint.slice(0, 20000), actorId, now],
          );
          artifactCreated = true;
        }
      }

      await client.query(
        `update brownfield_discoveries
            set status = 'promoted',
                promoted_count = promoted_count + $3
          where tenant_id = $1 and id = $2`,
        [tenantId, discoveryId, requirementsCreated],
      );

      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'brownfield.promoted',
        targetType: 'brownfield_discovery',
        targetId: discoveryId,
        occurredAt: now,
        requestId: context.requestId,
        metadata: {
          requirementsCreated,
          artifactCreated,
        },
      });

      return PromoteBrownfieldResultSchema.parse({
        discoveryId,
        requirementsCreated,
        artifactCreated,
        status: 'promoted',
      });
    });
  }

  async getProjectMonitoring(
    projectIdInput: string,
    context: EnterpriseV2Context,
  ): Promise<ProjectMonitoringOverview> {
    const { tenantId, project } = await this.requireProjectPermission(projectIdInput, context, 'execution:read');
    return this.runInTenant(tenantId, async (client) => {
      const svcRes = await client.query<TelemetryServiceRow>(
        `select id, tenant_id, project_id, service_key, service_name, region, tier,
                health_status, availability_pct, error_rate_pct, p50_ms, p95_ms, p99_ms,
                rps, saturation_pct, series_json, updated_at
           from telemetry_services
          where tenant_id = $1 and project_id = $2
          order by service_key asc`,
        [tenantId, project.id],
      );
      const incRes = await client.query<TelemetryIncidentRow>(
        `select i.id, i.tenant_id, i.project_id, i.service_id, s.service_name,
                i.code, i.title, i.severity, i.status, i.error_signature, i.trace_id,
                i.root_cause_note, i.linked_requirement_id, i.detected_at, i.resolved_at,
                i.updated_by
           from telemetry_incidents i
           join telemetry_services s
             on s.tenant_id = i.tenant_id and s.id = i.service_id
          where i.tenant_id = $1 and i.project_id = $2
          order by i.detected_at desc, i.id desc`,
        [tenantId, project.id],
      );
      const services = svcRes.rows.map(mapTelemetryService);
      const incidents = incRes.rows.map(mapTelemetryIncident);

      const overallStatus = services.length > 0 ? worstStatus(services.map((s) => s.healthStatus)) : 'healthy';
      const totalRps = services.reduce((sum, s) => sum + s.rps, 0);
      const errorRatePct =
        totalRps > 0
          ? Number(
              (
                services.reduce((sum, s) => sum + s.errorRatePct * s.rps, 0) / totalRps
              ).toFixed(2),
            )
          : 0;
      const avgAvailabilityPct =
        services.length > 0
          ? Number(
              (
                services.reduce((sum, s) => sum + s.availabilityPct, 0) / services.length
              ).toFixed(3),
            )
          : 100;
      const p95Ms = services.length > 0 ? Math.max(...services.map((s) => s.p95Ms)) : 0;
      const p99Ms = services.length > 0 ? Math.max(...services.map((s) => s.p99Ms)) : 0;
      const activeIncidentsCount = incidents.filter((i) => i.status !== 'resolved').length;

      const maxSeriesLen = Math.max(0, ...services.map((s) => s.series.length));
      const combinedSeries: TelemetrySeriesPoint[] = [];
      for (let i = 0; i < maxSeriesLen; i++) {
        const slice = services.map((s) => s.series[i]).filter((p): p is TelemetrySeriesPoint => Boolean(p));
        if (slice.length === 0) continue;
        combinedSeries.push({
          label: slice[0]!.label,
          rps: slice.reduce((sum, p) => sum + p.rps, 0),
          errorPct: Number((slice.reduce((sum, p) => sum + p.errorPct, 0) / slice.length).toFixed(2)),
          p50Ms: Math.round(slice.reduce((sum, p) => sum + p.p50Ms, 0) / slice.length),
          p95Ms: Math.round(slice.reduce((sum, p) => sum + p.p95Ms, 0) / slice.length),
          p99Ms: Math.max(...slice.map((p) => p.p99Ms)),
        });
      }

      return ProjectMonitoringOverviewSchema.parse({
        tenantId,
        projectId: project.id,
        overallStatus,
        totalRps,
        errorRatePct,
        avgAvailabilityPct,
        p95Ms,
        p99Ms,
        activeIncidentsCount,
        services,
        incidents,
        combinedSeries,
        generatedAt: new Date().toISOString(),
      });
    });
  }

  async createTelemetryIncident(
    projectIdInput: string,
    input: CreateTelemetryIncidentInput,
    context: EnterpriseV2Context,
  ): Promise<TelemetryIncident> {
    const parsed = CreateTelemetryIncidentInputSchema.parse(input);
    const { tenantId, actorId, project } = await this.requireAnyProjectPermission(projectIdInput, context, [
      'execution:run',
      'security:assess',
    ]);
    return this.runInTenant(tenantId, async (client) => {
      const svcRes = await client.query<{
        id: string;
        service_name: string;
        health_status: TelemetryHealthStatus;
        availability_pct: string | number;
        error_rate_pct: string | number;
        p95_ms: number;
        p99_ms: number;
      }>(
        `select id, service_name, health_status, availability_pct, error_rate_pct, p95_ms, p99_ms
           from telemetry_services
          where tenant_id = $1 and project_id = $2 and id = $3
          for update`,
        [tenantId, project.id, parsed.serviceId],
      );
      const svc = svcRes.rows[0];
      if (!svc) throw new EnterpriseV2NotFoundError('Telemetry service not found');

      if (parsed.linkedRequirementId) {
        const reqCheck = await client.query<{ id: string }>(
          `select id from requirements where tenant_id = $1 and project_id = $2 and id = $3`,
          [tenantId, project.id, parsed.linkedRequirementId],
        );
        if (!reqCheck.rows[0]) throw new EnterpriseV2NotFoundError('Requirement not found');
      }

      await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [
        `telemetry-inc:${tenantId}:${project.id}`,
      ]);
      const codesRes = await client.query<{ code: string }>(
        `select code from telemetry_incidents where tenant_id = $1 and project_id = $2`,
        [tenantId, project.id],
      );
      let maxNum = 0;
      for (const r of codesRes.rows) {
        const m = /^INC-(\d+)$/.exec(r.code.trim());
        if (m) {
          const n = Number(m[1]);
          if (n > maxNum) maxNum = n;
        }
      }
      const code = `INC-${String(maxNum + 1).padStart(3, '0')}`;
      const traceId = randomBytes(16).toString('hex');
      const now = new Date().toISOString();

      const inserted = await client.query<{ id: string }>(
        `insert into telemetry_incidents
           (tenant_id, project_id, service_id, code, title, severity, status,
            error_signature, trace_id, root_cause_note, linked_requirement_id,
            detected_at, resolved_at, updated_by)
         values ($1, $2, $3, $4, $5, $6, 'open', $7, $8, $9, $10, $11, null, $12)
         returning id`,
        [
          tenantId,
          project.id,
          parsed.serviceId,
          code,
          parsed.title,
          parsed.severity,
          parsed.errorSignature,
          traceId,
          parsed.rootCauseNote,
          parsed.linkedRequirementId ?? null,
          now,
          actorId,
        ],
      );

      const nextStatus: TelemetryHealthStatus =
        parsed.severity === 'sev1'
          ? 'critical'
          : parsed.severity === 'sev2'
            ? svc.health_status === 'critical'
              ? 'critical'
              : 'degraded'
            : svc.health_status;
      const errBump = parsed.severity === 'sev1' ? 4.2 : parsed.severity === 'sev2' ? 1.4 : 0.25;
      const p95Bump = parsed.severity === 'sev1' ? 240 : parsed.severity === 'sev2' ? 115 : 18;
      const p99Bump = parsed.severity === 'sev1' ? 520 : parsed.severity === 'sev2' ? 210 : 32;
      const availDrop = parsed.severity === 'sev1' ? 0.8 : parsed.severity === 'sev2' ? 0.18 : 0.02;

      await client.query(
        `update telemetry_services
            set health_status = $3,
                availability_pct = greatest(90, least(100, availability_pct - $4)),
                error_rate_pct = least(100, error_rate_pct + $5),
                p95_ms = p95_ms + $6,
                p99_ms = p99_ms + $7,
                updated_at = $8
          where tenant_id = $1 and id = $2`,
        [tenantId, parsed.serviceId, nextStatus, availDrop, errBump, p95Bump, p99Bump, now],
      );

      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'monitoring.incident_created',
        targetType: 'telemetry_incident',
        targetId: inserted.rows[0]!.id,
        occurredAt: now,
        requestId: context.requestId,
        metadata: { code, severity: parsed.severity, serviceId: parsed.serviceId, traceId },
      });

      const full = await client.query<TelemetryIncidentRow>(
        `select i.id, i.tenant_id, i.project_id, i.service_id, s.service_name,
                i.code, i.title, i.severity, i.status, i.error_signature, i.trace_id,
                i.root_cause_note, i.linked_requirement_id, i.detected_at, i.resolved_at,
                i.updated_by
           from telemetry_incidents i
           join telemetry_services s
             on s.tenant_id = i.tenant_id and s.id = i.service_id
          where i.tenant_id = $1 and i.id = $2`,
        [tenantId, inserted.rows[0]!.id],
      );
      return mapTelemetryIncident(full.rows[0]!);
    });
  }

  async updateTelemetryIncident(
    incidentIdInput: string,
    input: UpdateTelemetryIncidentInput,
    context: EnterpriseV2Context,
  ): Promise<TelemetryIncident> {
    const incidentId = TelemetryIncidentIdSchema.parse(incidentIdInput);
    const parsed = UpdateTelemetryIncidentInputSchema.parse(input);
    const tenantId = TenantIdSchema.parse(context.tenantId);

    const projectId = await this.runInTenant(tenantId, async (client) => {
      const { rows } = await client.query<{ project_id: string }>(
        `select project_id from telemetry_incidents where tenant_id = $1 and id = $2`,
        [tenantId, incidentId],
      );
      return rows[0]?.project_id ?? null;
    });
    if (!projectId) throw new EnterpriseV2NotFoundError('Telemetry incident not found');

    const { actorId, project } = await this.requireAnyProjectPermission(projectId, context, [
      'execution:run',
      'security:assess',
    ]);

    return this.runInTenant(tenantId, async (client) => {
      const locked = await client.query<{
        id: string;
        service_id: string;
        code: string;
        status: TelemetryIncidentStatus;
      }>(
        `select id, service_id, code, status
           from telemetry_incidents
          where tenant_id = $1 and id = $2
          for update`,
        [tenantId, incidentId],
      );
      const current = locked.rows[0];
      if (!current) throw new EnterpriseV2NotFoundError('Telemetry incident not found');

      const now = new Date().toISOString();
      const resolvedAt = parsed.status === 'resolved' ? now : null;
      await client.query(
        `update telemetry_incidents
            set status = $3,
                root_cause_note = coalesce($4, root_cause_note),
                resolved_at = $5,
                updated_by = $6
          where tenant_id = $1 and id = $2`,
        [tenantId, incidentId, parsed.status, parsed.rootCauseNote ?? null, resolvedAt, actorId],
      );

      if (parsed.status === 'resolved') {
        const activeCount = await client.query<CountRow>(
          `select count(*)::int as total
             from telemetry_incidents
            where tenant_id = $1
              and service_id = $2
              and status in ('open', 'mitigating')`,
          [tenantId, current.service_id],
        );
        if ((activeCount.rows[0]?.total ?? 0) === 0) {
          await client.query(
            `update telemetry_services
                set health_status = 'healthy',
                    availability_pct = 99.980,
                    error_rate_pct = 0.08,
                    p50_ms = 28,
                    p95_ms = 64,
                    p99_ms = 112,
                    saturation_pct = 38,
                    updated_at = $3
              where tenant_id = $1 and id = $2`,
            [tenantId, current.service_id, now],
          );
        }
      }

      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'monitoring.incident_updated',
        targetType: 'telemetry_incident',
        targetId: incidentId,
        occurredAt: now,
        requestId: context.requestId,
        metadata: {
          code: current.code,
          previousStatus: current.status,
          nextStatus: parsed.status,
        },
      });

      const full = await client.query<TelemetryIncidentRow>(
        `select i.id, i.tenant_id, i.project_id, i.service_id, s.service_name,
                i.code, i.title, i.severity, i.status, i.error_signature, i.trace_id,
                i.root_cause_note, i.linked_requirement_id, i.detected_at, i.resolved_at,
                i.updated_by
           from telemetry_incidents i
           join telemetry_services s
             on s.tenant_id = i.tenant_id and s.id = i.service_id
          where i.tenant_id = $1 and i.id = $2`,
        [tenantId, incidentId],
      );
      return mapTelemetryIncident(full.rows[0]!);
    });
  }

  async downloadPublicationPdf(
    publicationIdInput: string,
    context: EnterpriseV2Context,
  ): Promise<PdfDownloadResult> {
    const publicationId = DocPublicationIdSchema.parse(publicationIdInput);
    const tenantId = TenantIdSchema.parse(context.tenantId);

    const projectId = await this.runInTenant(tenantId, async (client) => {
      const { rows } = await client.query<{ project_id: string }>(
        `select project_id from documentation_publications where tenant_id = $1 and id = $2`,
        [tenantId, publicationId],
      );
      return rows[0]?.project_id ?? null;
    });
    if (!projectId) throw new EnterpriseV2NotFoundError('Documentation publication not found');

    const { project } = await this.requireProjectPermission(projectId, context, 'docs:read');
    return this.runInTenant(tenantId, async (client) => {
      const res = await client.query<{
        title: string;
        doc_type: string;
        version: number;
        status: string;
        language: string;
        compiled_markdown: string;
        source_manifest_sha256: string;
        citation_count: number;
        published_at: Date | string;
      }>(
        `select title, doc_type, version, status, language, compiled_markdown,
                source_manifest_sha256, citation_count, published_at
           from documentation_publications
          where tenant_id = $1 and id = $2`,
        [tenantId, publicationId],
      );
      const pub = res.rows[0];
      if (!pub) throw new EnterpriseV2NotFoundError('Documentation publication not found');
      const manifest = pub.source_manifest_sha256.trim();
      const buffer = generateEnterprisePdf({
        title: pub.title,
        subtitle: `Compiled ${pub.doc_type.replace(/_/g, ' ').toUpperCase()} · v${pub.version} · ${pub.language.toUpperCase()}`,
        metadata: [
          ['Project', project.name],
          ['Document Type', pub.doc_type],
          ['Version / Status', `v${pub.version} (${pub.status})`],
          ['Language', pub.language.toUpperCase()],
          ['Citations', String(pub.citation_count)],
          ['Published At', toIso(pub.published_at).slice(0, 19).replace('T', ' ') + ' UTC'],
        ],
        digestSha256: manifest,
        sections: markdownToPdfSections(pub.compiled_markdown),
        disclaimer:
          'No regulatory certification or legal compliance is claimed; efficiency benchmarks are illustrative modeled values. This export reflects point-in-time evidence bound to the source manifest SHA-256 above.',
      });
      return {
        filename: `${safeFilename(pub.title)}-v${pub.version}.pdf`,
        buffer,
      };
    });
  }

  async downloadExecutiveReportPdf(
    projectIdInput: string,
    context: EnterpriseV2Context,
  ): Promise<PdfDownloadResult> {
    const { tenantId, project } = await this.requireProjectPermission(projectIdInput, context, 'project:read');
    return this.runInTenant(tenantId, async (client) => {
      const [
        srcStats,
        reqRows,
        artCount,
        rtmStats,
        latestSec,
        findings,
        qaRows,
        bfRows,
        svcRows,
        incRows,
        latestRun,
        latestUat,
      ] = await Promise.all([
        client.query<{ total: number; ready: number; legal_hold: number }>(
          `select count(*)::int as total,
                  count(*) filter (where status = 'ready')::int as ready,
                  count(*) filter (where legal_hold = true)::int as legal_hold
             from sources
            where tenant_id = $1 and project_id = $2 and deleted_at is null`,
          [tenantId, project.id],
        ),
        client.query<{ title: string; state: string; version: number }>(
          `select title, state, version from requirements
            where tenant_id = $1 and project_id = $2
            order by created_at asc limit 20`,
          [tenantId, project.id],
        ),
        client.query<CountRow>(
          `select count(*)::int as total from design_artifacts where tenant_id = $1 and project_id = $2`,
          [tenantId, project.id],
        ),
        client.query<{ traced: number; stale: number; untraced: number }>(
          `with rtm as (
             select r.id,
                    count(dar.id)::int as links,
                    count(dar.id) filter (where dar.linked_requirement_version <> r.version)::int as stale_links
               from requirements r
               left join design_artifact_requirements dar
                 on dar.tenant_id = r.tenant_id and dar.requirement_id = r.id
              where r.tenant_id = $1 and r.project_id = $2
              group by r.id
           )
           select count(*) filter (where links > 0 and stale_links = 0)::int as traced,
                  count(*) filter (where stale_links > 0)::int as stale,
                  count(*) filter (where links = 0)::int as untraced
             from rtm`,
          [tenantId, project.id],
        ),
        client.query<{
          campaign_name: string;
          posture: string;
          vectors_executed: number;
          vectors_blocked: number;
          probe_results: unknown;
          evidence_digest: string;
          assessed_at: Date | string;
        }>(
          `select campaign_name, posture, vectors_executed, vectors_blocked,
                  probe_results, evidence_digest, assessed_at
             from security_assessments
            where tenant_id = $1 and project_id = $2
            order by assessed_at desc limit 1`,
          [tenantId, project.id],
        ),
        client.query<{ code: string; severity: string; status: string; title: string }>(
          `select code, severity, status, title from security_findings
            where tenant_id = $1 and project_id = $2
            order by code asc limit 15`,
          [tenantId, project.id],
        ),
        client.query<{ title: string; status: string; self_healed_count: number; confidence_pct: string | number }>(
          `select title, status, self_healed_count, confidence_pct
             from qa_automation_journeys
            where tenant_id = $1 and project_id = $2
            order by executed_at desc limit 10`,
          [tenantId, project.id],
        ),
        client.query<{ target_label: string; auth_mode: string; inspection_mode: string; security_score: number; status: string }>(
          `select target_label, auth_mode, inspection_mode, security_score, status
             from brownfield_discoveries
            where tenant_id = $1 and project_id = $2
            order by discovered_at desc limit 10`,
          [tenantId, project.id],
        ),
        client.query<{
          service_name: string;
          health_status: string;
          availability_pct: string | number;
          error_rate_pct: string | number;
          p95_ms: number;
          p99_ms: number;
          rps: number;
        }>(
          `select service_name, health_status, availability_pct, error_rate_pct, p95_ms, p99_ms, rps
             from telemetry_services
            where tenant_id = $1 and project_id = $2
            order by service_key asc`,
          [tenantId, project.id],
        ),
        client.query<{ code: string; severity: string; status: string; title: string }>(
          `select code, severity, status, title from telemetry_incidents
            where tenant_id = $1 and project_id = $2
            order by detected_at desc limit 10`,
          [tenantId, project.id],
        ),
        client.query<{ suite_name: string; status: string; passed_cases: number; total_cases: number; environment: string }>(
          `select suite_name, status, passed_cases, total_cases, environment
             from test_runs where tenant_id = $1 and project_id = $2
            order by executed_at desc limit 1`,
          [tenantId, project.id],
        ),
        client.query<{ release_tag: string; decision: string; decided_at: Date | string }>(
          `select release_tag, decision, decided_at from uat_signoffs
            where tenant_id = $1 and project_id = $2
            order by decided_at desc limit 1`,
          [tenantId, project.id],
        ),
      ]);

      const now = new Date().toISOString();
      const digest = sha256Hex(
        canonicalJson({
          tenantId,
          projectId: project.id,
          generatedAt: now,
          secDigest: latestSec.rows[0]?.evidence_digest?.trim() ?? null,
          rtm: rtmStats.rows[0] ?? {},
          services: svcRows.rows.length,
        }),
      );

      const src = srcStats.rows[0] ?? { total: 0, ready: 0, legal_hold: 0 };
      const rtm = rtmStats.rows[0] ?? { traced: 0, stale: 0, untraced: 0 };
      const sec = latestSec.rows[0];
      const run = latestRun.rows[0];
      const uat = latestUat.rows[0];
      const probes = (Array.isArray(sec?.probe_results) ? sec!.probe_results : []) as Array<{
        controlId?: string;
        strideCategory?: string;
        outcome?: string;
        cvssScore?: number;
        owaspRef?: string;
      }>;

      const sections: PdfSection[] = [
        {
          heading: '1. Executive Governance Snapshot',
          body: [
            `Comprehensive point-in-time assurance brief covering requirements traceability, automated QA resilience, authorized brownfield discovery, 12-probe security assessment, and live APM Golden Signals for ${project.name}.`,
          ],
          table: {
            headers: ['Domain', 'Current Metric', 'Status / Note'],
            rows: [
              ['Evidence Sources', `${src.ready}/${src.total} ready`, `${src.legal_hold} legal hold active`],
              ['Requirements & RTM', `${rtm.traced} traced / ${rtm.stale} stale`, `${rtm.untraced} untraced`],
              ['Design Artifacts', String(artCount.rows[0]?.total ?? 0), 'Linked to requirements'],
              ['Security Assessment', sec ? `${sec.vectors_blocked}/${sec.vectors_executed} blocked` : 'Not run', sec?.posture ?? 'pending'],
              ['Latest Test Run', run ? `${run.passed_cases}/${run.total_cases} passed` : 'None', run?.environment ?? 'pending'],
              ['UAT Sign-off', uat ? uat.release_tag : 'Pending', uat?.decision ?? 'no decision'],
            ],
          },
        },
        {
          heading: '2. Requirements Register (Summary)',
          table:
            reqRows.rows.length > 0
              ? {
                  headers: ['Title', 'State', 'Version'],
                  rows: reqRows.rows.map((r) => [r.title, r.state, `v${r.version}`]),
                }
              : undefined,
          body: reqRows.rows.length === 0 ? ['No requirements registered yet.'] : undefined,
        },
        {
          heading: '3. Security Posture & 12-Probe Controls',
          body: sec
            ? [`Latest campaign: ${sec.campaign_name} (${sec.posture}) — assessed ${toIso(sec.assessed_at).slice(0, 10)}.`]
            : ['No security assessment campaigns recorded yet.'],
          table:
            probes.length > 0
              ? {
                  headers: ['Control', 'STRIDE', 'Outcome', 'CVSS', 'Reference'],
                  rows: probes.map((p) => [
                    p.controlId ?? '-',
                    p.strideCategory ?? 'Security Control',
                    p.outcome ?? '-',
                    p.cvssScore !== undefined ? p.cvssScore.toFixed(1) : '0.0',
                    p.owaspRef ?? '-',
                  ]),
                }
              : undefined,
        },
        {
          heading: '4. Red Team Findings Register',
          table:
            findings.rows.length > 0
              ? {
                  headers: ['Code', 'Severity', 'Status', 'Title'],
                  rows: findings.rows.map((f) => [f.code, f.severity, f.status, f.title]),
                }
              : undefined,
          body: findings.rows.length === 0 ? ['Zero Red Team findings logged.'] : undefined,
        },
        {
          heading: '5. Human-Behavior QA & Brownfield Discovery',
          table:
            qaRows.rows.length > 0
              ? {
                  headers: ['QA Journey', 'Status', 'Self-Healed', 'Confidence'],
                  rows: qaRows.rows.map((q) => [
                    q.title,
                    q.status,
                    String(q.self_healed_count),
                    `${Number(q.confidence_pct).toFixed(1)}%`,
                  ]),
                }
              : undefined,
          bullets:
            bfRows.rows.length > 0
              ? bfRows.rows.map(
                  (b) => `${b.target_label} [${b.inspection_mode} / ${b.auth_mode}] — Score ${b.security_score}/100 (${b.status})`,
                )
              : ['No brownfield URL discoveries recorded.'],
        },
        {
          heading: '6. Live APM Golden Signals & Incidents',
          table:
            svcRows.rows.length > 0
              ? {
                  headers: ['Service', 'Health', 'Avail %', 'Err %', 'p95 / p99', 'RPS'],
                  rows: svcRows.rows.map((s) => [
                    s.service_name,
                    s.health_status,
                    `${Number(s.availability_pct).toFixed(2)}%`,
                    `${Number(s.error_rate_pct).toFixed(2)}%`,
                    `${s.p95_ms}/${s.p99_ms}ms`,
                    String(s.rps),
                  ]),
                }
              : undefined,
          bullets:
            incRows.rows.length > 0
              ? incRows.rows.map((i) => `${i.code} [${i.severity.toUpperCase()} / ${i.status}] ${i.title}`)
              : ['Zero active or historical incidents logged.'],
        },
      ];

      const buffer = generateEnterprisePdf({
        title: `Executive Governance Report`,
        subtitle: `${project.name} · Consolidated Assurance & Telemetry Brief`,
        metadata: [
          ['Project', project.name],
          ['Tenant ID', tenantId.slice(0, 18) + '...'],
          ['Generated (UTC)', now.slice(0, 19).replace('T', ' ')],
          ['Security Posture', sec?.posture ?? 'pending'],
          ['QA Journeys', String(qaRows.rows.length)],
          ['Active Services', String(svcRows.rows.length)],
        ],
        digestSha256: digest,
        sections,
        disclaimer:
          'No regulatory certification or legal compliance is claimed; efficiency benchmarks are illustrative modeled values. This dossier aggregates point-in-time operational telemetry and governance evidence isolated under PostgreSQL FORCE ROW LEVEL SECURITY.',
      });

      return {
        filename: `${safeFilename(project.name)}-executive-report.pdf`,
        buffer,
      };
    });
  }
}
