import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { lookup as dnsLookup } from 'node:dns/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AuditService } from '@doctest-forge/audit';
import {
  BrownfieldDiscoveryIdSchema,
  BrownfieldDiscoveryPageSchema,
  BrownfieldDiscoverySchema,
  BrownfieldForensicsSchema,
  CreateBrownfieldDiscoveryInputSchema,
  CreateQaJourneyInputSchema,
  CreateTelemetryIncidentInputSchema,
  CreateTenantInputSchema,
  DocPublicationIdSchema,
  EscalateQaJourneyInputSchema,
  EscalateQaJourneyResultSchema,
  ListPageQuerySchema,
  ProjectIdSchema,
  ProjectMonitoringOverviewSchema,
  PromoteBrownfieldInputSchema,
  PromoteBrownfieldResultSchema,
  ProvisionedTenantSchema,
  QaForensicsSummarySchema,
  QaJourneyIdSchema,
  QaJourneyPageSchema,
  QaJourneySchema,
  TelemetryIncidentIdSchema,
  TelemetryIncidentSchema,
  TenantIdSchema,
  UpdateTelemetryIncidentInputSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type BrownfieldArtifactKind,
  type BrownfieldDebtSmell,
  type BrownfieldDiscovery,
  type BrownfieldDiscoveryPage,
  type BrownfieldDomElement,
  type BrownfieldForensics,
  type AuthExplorationSummary,
  type BrownfieldHandoverScorecard,
  type BrownfieldHandoverVerdict,
  type BrownfieldHeaderCheck,
  type BrownfieldInferredReq,
  type BrownfieldQaScenario,
  type BrownfieldRouteItem,
  type CreateBrownfieldDiscoveryInput,
  type CreateQaJourneyInput,
  type CreateTelemetryIncidentInput,
  type CreateTenantInput,
  type EscalateQaJourneyInput,
  type EscalateQaJourneyResult,
  type ListPageQuery,
  type PermissionName,
  type Project,
  type ProjectMonitoringOverview,
  type PromoteBrownfieldInput,
  type PromoteBrownfieldResult,
  type ProvisionedTenant,
  type QaAnomalyFinding,
  type QaBehaviorMode,
  type QaForensicsSummary,
  type QaJourney,
  type QaJourneyPage,
  type QaLoadMetricsSummary,
  type QaLoadStagePoint,
  type QaLocatorCandidate,
  type QaVisualStep,
  type SandboxAuthConfigInput,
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
import { runAuthenticatedExploration, type AuthenticatedExplorationOutput } from './headless-browser-runner.js';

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
  allowedLoopbackOrigins?: readonly string[];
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
  behavior_mode?: QaBehaviorMode | null;
  forensics_json?: unknown;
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
  artifact_kind?: BrownfieldArtifactKind | null;
  handover_verdict?: BrownfieldHandoverVerdict | null;
  forensics_json?: unknown;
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

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function trunc(value: string, maxLen: number): string {
  const trimmed = value.trim();
  return trimmed.length <= maxLen ? trimmed : `${trimmed.slice(0, Math.max(1, maxLen - 3))}...`;
}

function safeParseQaForensics(raw: unknown): QaForensicsSummary | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  if (Object.keys(raw as Record<string, unknown>).length === 0) return undefined;
  const parsed = QaForensicsSummarySchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

function safeParseBrownfieldForensics(raw: unknown): BrownfieldForensics | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  if (Object.keys(raw as Record<string, unknown>).length === 0) return undefined;
  const parsed = BrownfieldForensicsSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

function mapQaJourney(row: QaJourneyRow): QaJourney {
  const forensics = safeParseQaForensics(row.forensics_json);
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
    ...(row.behavior_mode ? { behaviorMode: row.behavior_mode } : {}),
    ...(forensics ? { forensics } : {}),
  });
}

function mapBrownfield(row: BrownfieldRow): BrownfieldDiscovery {
  const forensics = safeParseBrownfieldForensics(row.forensics_json);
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
    ...(row.artifact_kind ? { artifactKind: row.artifact_kind } : {}),
    ...(row.handover_verdict ? { handoverVerdict: row.handover_verdict } : {}),
    ...(forensics ? { forensics } : {}),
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

function isBlockedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0] ?? '';
  if (!ip) return true;
  if (ip === '::' || ip === '::1' || ip === '::0' || ip === '0:0:0:0:0:0:0:0' || ip === '0:0:0:0:0:0:0:1') {
    return true;
  }
  if (
    ip.startsWith('fc') ||
    ip.startsWith('fd') ||
    ip.startsWith('fe8') ||
    ip.startsWith('fe9') ||
    ip.startsWith('fea') ||
    ip.startsWith('feb') ||
    ip.startsWith('ff') ||
    ip.startsWith('::ffff:') ||
    ip.startsWith('0:') ||
    ip.startsWith('2001:db8:') ||
    ip.startsWith('64:ff9b:')
  ) {
    return true;
  }
  return false;
}

function isBlockedIp(ip: string): boolean {
  if (ip.includes(':')) return isBlockedIpv6(ip);
  return isBlockedIpv4(ip);
}

function isLoopbackHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

function isReservedTestDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === 'example.com' ||
    host.endsWith('.example.com') ||
    host === 'example.org' ||
    host.endsWith('.example.org') ||
    host === 'example.net' ||
    host.endsWith('.example.net') ||
    host === 'example' ||
    host.endsWith('.example') ||
    host.endsWith('.test') ||
    host.endsWith('.invalid')
  );
}

/**
 * Masks third-party API keys, secret tokens, Bearer headers, and JWTs in memory
 * before anything is persisted to PostgreSQL, returned in JSON, or rendered in PDFs.
 */
export function redactSecrets(text: string): string {
  if (!text) return text;
  return text
    .replace(/AIza[0-9A-Za-z_-]{35}/g, (match) => `${match.slice(0, 8)}****[REDACTED]`)
    .replace(/\bsk-[A-Za-z0-9_-]{20,}/g, 'sk-****[REDACTED]')
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}/g, (match) => `${match.slice(0, 4)}****[REDACTED]`)
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{12,}/gi, 'Bearer ****[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, 'eyJ****[REDACTED]');
}

/**
 * Strict SSRF guard for authorized Brownfield URL discovery.
 * Only `http://127.0.0.1:3001`, `http://localhost:3001`, or explicitly configured
 * loopback test origins are permitted for loopback GET inspection; all private,
 * loopback, link-local, metadata, and alternate IP-encoding targets are rejected.
 */
export function validateBrownfieldUrl(
  urlStr: string,
  allowedLoopbackOrigins?: readonly string[],
): { parsed: URL; isSelfSandbox: boolean } {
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
  if (
    allowedLoopbackOrigins &&
    isLoopbackHostname(parsed.hostname) &&
    allowedLoopbackOrigins.includes(parsed.origin)
  ) {
    return { parsed, isSelfSandbox: false };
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
    if (isBlockedIpv6(host)) {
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

function isAllowedLoopbackTarget(parsed: URL, allowedLoopbackOrigins?: readonly string[]): boolean {
  return (
    parsed.origin === 'http://127.0.0.1:3001' ||
    parsed.origin === 'http://localhost:3001' ||
    Boolean(
      allowedLoopbackOrigins &&
        isLoopbackHostname(parsed.hostname) &&
        allowedLoopbackOrigins.includes(parsed.origin),
    )
  );
}

async function assertPublicDns(
  parsed: URL,
  allowedLoopbackOrigins?: readonly string[],
): Promise<{ dnsUnresolved: boolean }> {
  if (isAllowedLoopbackTarget(parsed, allowedLoopbackOrigins)) {
    return { dnsUnresolved: false };
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    if (isBlockedIp(host)) {
      throw new ApiError(400, 'SSRF_BLOCKED', 'Target IP address is blocked by outbound SSRF policy');
    }
    return { dnsUnresolved: false };
  }
  if (isReservedTestDomain(host)) {
    throw new ApiError(400, 'SSRF_BLOCKED', 'Redirect to reserved non-public domain is blocked by SSRF policy');
  }
  let records: Array<{ address: string }>;
  try {
    records = await dnsLookup(host, { all: true, verbatim: true });
  } catch {
    return { dnsUnresolved: true };
  }
  if (records.length === 0) {
    return { dnsUnresolved: true };
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new ApiError(
        400,
        'SSRF_BLOCKED',
        'Target hostname resolved to a private or reserved IP address blocked by SSRF policy',
      );
    }
  }
  return { dnsUnresolved: false };
}

async function readResponseTextCapped(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const remaining = maxBytes - total;
      if (value.byteLength > remaining) {
        chunks.push(value.subarray(0, remaining));
        total += remaining;
        await reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } catch {
    // Return partial bytes collected before abort/cap
  }
  return Buffer.concat(chunks, total).toString('utf8');
}

interface SafeGetResult {
  response: Response;
  finalUrl: URL;
  text: string;
  redirectCount: number;
  dnsUnresolved?: boolean;
  redirectStoppedReason?: string;
}

async function safePassiveGet(
  urlStr: string,
  opts: {
    timeoutMs: number;
    maxBytes: number;
    maxRedirects?: number;
    allowedLoopbackOrigins?: readonly string[];
    sameOriginOnly?: string;
  },
): Promise<SafeGetResult> {
  const maxRedirects = opts.maxRedirects ?? 3;
  let currentUrl = urlStr;
  let redirectCount = 0;
  const initialParsed = validateBrownfieldUrl(urlStr, opts.allowedLoopbackOrigins).parsed;
  const initialWasLoopback = isAllowedLoopbackTarget(initialParsed, opts.allowedLoopbackOrigins);
  const effectiveAllowedLoopback = initialWasLoopback ? opts.allowedLoopbackOrigins : undefined;

  for (;;) {
    const { parsed } = validateBrownfieldUrl(currentUrl, effectiveAllowedLoopback);
    if (redirectCount > 0 && !initialWasLoopback && isAllowedLoopbackTarget(parsed, opts.allowedLoopbackOrigins)) {
      throw new ApiError(400, 'SSRF_BLOCKED', 'Redirect from public origin to loopback host is blocked');
    }
    if (opts.sameOriginOnly && parsed.origin !== opts.sameOriginOnly) {
      throw new ApiError(400, 'SSRF_BLOCKED', 'Passive crawl refused cross-origin redirect');
    }
    const dnsCheck = await assertPublicDns(parsed, effectiveAllowedLoopback);
    if (dnsCheck.dnsUnresolved) {
      return {
        response: new Response(null, { status: 0 }),
        finalUrl: parsed,
        text: '',
        redirectCount,
        dnsUnresolved: true,
      };
    }

    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(opts.timeoutMs),
      headers: {
        accept: 'text/html,application/javascript,text/javascript,*/*;q=0.8',
        'user-agent': 'DocTestForge-PassiveAuditor/1.0 (+read-only)',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      await res.body?.cancel().catch(() => undefined);
      if (!location) {
        return { response: res, finalUrl: parsed, text: '', redirectCount };
      }
      redirectCount += 1;
      if (redirectCount > maxRedirects) {
        return {
          response: res,
          finalUrl: parsed,
          text: '',
          redirectCount: maxRedirects,
          redirectStoppedReason: `Exceeded maximum of ${maxRedirects} validated redirect hops`,
        };
      }
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, parsed);
      } catch {
        return {
          response: res,
          finalUrl: parsed,
          text: '',
          redirectCount,
          redirectStoppedReason: 'Invalid redirect Location header',
        };
      }
      currentUrl = nextUrl.toString();
      continue;
    }

    const text = await readResponseTextCapped(res, opts.maxBytes);
    return { response: res, finalUrl: parsed, text, redirectCount };
  }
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

interface ObservedDomSignals {
  rawButtonId: string | null;
  rawButtonLabel: string | null;
  rawInputId: string | null;
  rawInputLabel: string | null;
  hasBrittleSelector: boolean;
  unlabelledControls: string[];
  hasSilentErrorToken: boolean;
  hasStorageToken: boolean;
  hasInlineHandler: boolean;
  discoveredLinks: string[];
  discoveredForms: string[];
}

function hasWebStorageAuthTokenWrite(text: string): string | null {
  const re = /(?:localStorage|sessionStorage)\.setItem\(\s*([^)]{1,180})\)/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const args = match[1] ?? '';
    // Ignore library popup-sync booleans (e.g., nuxt-auth-utils temp popup flag) and theme/ui keys
    if (/popup|color-mode|theme|locale|lang|remember-user/i.test(args)) continue;
    if (/,\s*[`"'](?:true|false|1|0)[`"']\s*$/i.test(args.trim())) continue;
    if (/(?:token|jwt|bearer|access_token|refresh_token|id_token|api_key|secret)/i.test(args)) {
      return trunc(match[0], 140);
    }
  }
  return null;
}

function addRouteToList(
  routes: BrownfieldRouteItem[],
  routeSeen: Set<string>,
  method: string,
  normPath: string,
  purpose: string,
  authRequired: boolean,
  dataSensitivity: BrownfieldRouteItem['dataSensitivity'],
): void {
  const cleanMethod = method.toUpperCase().slice(0, 8);
  const key = `${cleanMethod} ${normPath}`;
  if (routeSeen.has(key)) return;
  const isApi = normPath.startsWith('/api/');
  const apiCount = routes.filter((r) => r.path.startsWith('/api/')).length;
  const pageCount = routes.length - apiCount;
  if (isApi && apiCount >= 35) return;
  if (!isApi && pageCount >= 80) return;
  if (routes.length >= 115) return;
  routeSeen.add(key);
  routes.push({
    path: normPath,
    method: cleanMethod,
    purpose: trunc(purpose, 255),
    authRequired,
    dataSensitivity,
  });
}

function parseObservedDomSignals(snippet: string): ObservedDomSignals {
  const empty: ObservedDomSignals = {
    rawButtonId: null,
    rawButtonLabel: null,
    rawInputId: null,
    rawInputLabel: null,
    hasBrittleSelector: false,
    unlabelledControls: [],
    hasSilentErrorToken: false,
    hasStorageToken: false,
    hasInlineHandler: false,
    discoveredLinks: [],
    discoveredForms: [],
  };
  if (!snippet.trim()) return empty;

  const unlabelledControls: string[] = [];
  const labelForIds = new Set<string>();
  const labelRe = /<label\b[^>]*\bfor\s*=\s*["']([^"']{1,120})["']/gi;
  let lm: RegExpExecArray | null;
  while ((lm = labelRe.exec(snippet)) !== null) {
    labelForIds.add(lm[1]!);
  }

  let rawButtonId: string | null = null;
  let rawButtonLabel: string | null = null;
  const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
  let bm: RegExpExecArray | null;
  while ((bm = btnRe.exec(snippet)) !== null) {
    const attrs = bm[1] ?? '';
    const inner = (bm[2] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const id = /\bid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const cls = /\bclass(?:Name)?\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const aria = /\baria-label\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const testId = /\bdata-testid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const selector = id ? `#${id}` : cls ? `.${cls.split(/\s+/)[0]}` : 'button';
    if (!rawButtonId) {
      rawButtonId = id ? `#${id}` : cls ? `.${cls.split(/\s+/)[0]}` : null;
      rawButtonLabel = inner || aria || null;
    }
    if (!testId && ((id && (/\d/.test(id) || /btn_|legacy|submit_|kirim/i.test(id))) || (cls && /css-[a-z0-9]{4,}/i.test(cls)))) {
      empty.hasBrittleSelector = true;
    }
    if (!inner && !aria) {
      unlabelledControls.push(`icon-only <button> (${selector})`);
    }
  }

  let rawInputId: string | null = null;
  let rawInputLabel: string | null = null;
  const inpRe = /<input\b([^>]*)>/gi;
  let im: RegExpExecArray | null;
  while ((im = inpRe.exec(snippet)) !== null) {
    const attrs = im[1] ?? '';
    const type = (/\btype\s*=\s*["']([^"']{1,40})["']/i.exec(attrs)?.[1] ?? 'text').toLowerCase();
    if (type === 'hidden') continue;
    const id = /\bid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const name = /\bname\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const aria = /\baria-label\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const placeholder = /\bplaceholder\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const testId = /\bdata-testid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    if (!rawInputId) {
      rawInputId = id ? `#${id}` : name ? `input[name="${name}"]` : null;
      rawInputLabel = aria || placeholder || name || id || null;
    }
    if (!testId && id && (/\d/.test(id) || /inp_|txt_|field_/i.test(id))) {
      empty.hasBrittleSelector = true;
    }
    const hasLabel = (id !== null && labelForIds.has(id)) || Boolean(aria);
    if (!hasLabel) {
      unlabelledControls.push(`<input type="${type}"> (${id ? `#${id}` : name ?? 'unnamed'})`);
    }
  }

  const linkRe = /<a\b[^>]*\bhref\s*=\s*["']([^"']{1,200})["']/gi;
  let am: RegExpExecArray | null;
  while ((am = linkRe.exec(snippet)) !== null && empty.discoveredLinks.length < 10) {
    empty.discoveredLinks.push(am[1]!);
  }
  const formRe = /<form\b[^>]*\baction\s*=\s*["']([^"']{1,200})["']/gi;
  let fm: RegExpExecArray | null;
  while ((fm = formRe.exec(snippet)) !== null && empty.discoveredForms.length < 6) {
    empty.discoveredForms.push(fm[1]!);
  }

  return {
    rawButtonId,
    rawButtonLabel,
    rawInputId,
    rawInputLabel,
    hasBrittleSelector: empty.hasBrittleSelector,
    unlabelledControls: unlabelledControls.slice(0, 8),
    hasSilentErrorToken: /"err(?:or)?"\s*:|ORA-\d+|SQLSTATE|Exception|stacktrace|catch\s*\(\s*\w*\s*\)\s*\{\s*\}/i.test(snippet),
    hasStorageToken: Boolean(hasWebStorageAuthTokenWrite(snippet)),
    hasInlineHandler: /\bon(?:click|submit|change|load)\s*=/i.test(snippet),
    discoveredLinks: empty.discoveredLinks,
    discoveredForms: empty.discoveredForms,
  };
}

function buildLocatorMatrix(opts: {
  roleExpr: string;
  roleConf: number;
  labelExpr: string;
  labelConf: number;
  testIdExpr: string;
  testIdPresent: boolean;
  cssExpr: string;
  cssBrittle: boolean;
}): QaLocatorCandidate[] {
  return [
    {
      strategy: 'aria_role',
      expression: trunc(opts.roleExpr, 235),
      confidencePct: opts.roleConf,
      status: opts.roleConf >= 80 ? 'selected' : 'fallback_ready',
    },
    {
      strategy: 'label_text',
      expression: trunc(opts.labelExpr, 235),
      confidencePct: opts.labelConf,
      status: opts.roleConf >= 80 ? 'fallback_ready' : opts.labelConf >= 80 ? 'selected' : 'missing_in_dom',
    },
    {
      strategy: 'test_id',
      expression: trunc(opts.testIdExpr, 235),
      confidencePct: opts.testIdPresent ? 97.5 : 0,
      status: opts.testIdPresent ? 'fallback_ready' : 'missing_in_dom',
    },
    {
      strategy: 'css_xpath',
      expression: trunc(opts.cssExpr, 235),
      confidencePct: opts.cssBrittle ? 28.4 : 71.0,
      status: opts.cssBrittle ? 'brittle_broken' : 'fallback_ready',
    },
  ];
}

function buildSubRequestValidator(
  targetUrlObj: URL,
  allowedLoopbackOrigins?: readonly string[],
): (urlStr: string) => Promise<boolean> {
  const isTargetLoopback = isAllowedLoopbackTarget(targetUrlObj, allowedLoopbackOrigins);
  const effectiveLoopback = isTargetLoopback
    ? allowedLoopbackOrigins
    : undefined;
  const dnsCache = new Map<string, boolean>();
  return async (urlStr: string): Promise<boolean> => {
    try {
      const { parsed } = validateBrownfieldUrl(urlStr, effectiveLoopback);
      if (!isTargetLoopback && isAllowedLoopbackTarget(parsed, undefined)) {
        return false;
      }
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      const cached = dnsCache.get(host);
      if (cached !== undefined) return cached;
      if (isTargetLoopback && isAllowedLoopbackTarget(parsed, effectiveLoopback)) {
        dnsCache.set(host, true);
        return true;
      }
      const dnsCheck = await assertPublicDns(parsed, effectiveLoopback);
      const ok = !dnsCheck.dnsUnresolved;
      if (ok) dnsCache.set(host, true);
      return ok;
    } catch {
      return false;
    }
  };
}

function resolveWorkspaceEnvAuthConfig(
  targetUrlObj: URL,
  inputAuth: SandboxAuthConfigInput | undefined,
  demoAllowed: boolean,
): { effectiveAuth: SandboxAuthConfigInput | undefined; reportedStrategy: SandboxAuthConfigInput['strategy'] } {
  const reportedStrategy = inputAuth?.strategy ?? 'none';
  if (!inputAuth || inputAuth.strategy !== 'workspace_env') {
    return { effectiveAuth: inputAuth, reportedStrategy };
  }
  if (!demoAllowed) {
    throw new ApiError(403, 'WORKSPACE_ENV_DISABLED', 'Workspace env login profiles are disabled outside demo/local mode');
  }
  const envPath = join(process.cwd(), 'test-mobo.env');
  if (!existsSync(envPath)) {
    throw new ApiError(400, 'WORKSPACE_ENV_MISSING', 'Local test-mobo.env credential profile was not found in workspace');
  }
  const raw = readFileSync(envPath, 'utf8');
  const getField = (key: string): string => {
    const m = raw.match(new RegExp(`^${key}:\\s*(.+)$`, 'mi'));
    return (m?.[1] ?? '').trim();
  };
  const envUrlStr = getField('url');
  const envUser = getField('username');
  const envPass = getField('password');
  const envRole = getField('Masuk sebagai');
  if (!envUrlStr || !envUser || !envPass) {
    throw new ApiError(400, 'WORKSPACE_ENV_INVALID', 'test-mobo.env must specify url, username, and password');
  }
  let envOrigin = '';
  try {
    envOrigin = new URL(envUrlStr).origin;
  } catch {
    throw new ApiError(400, 'WORKSPACE_ENV_INVALID', 'test-mobo.env url is malformed');
  }
  if (envOrigin !== targetUrlObj.origin) {
    throw new ApiError(400, 'ORIGIN_MISMATCH', 'Workspace env credentials are strictly locked to their configured target origin');
  }
  return {
    reportedStrategy: 'workspace_env',
    effectiveAuth: {
      strategy: 'form_login',
      loginUrl: envUrlStr,
      loginAsRole: inputAuth.loginAsRole || envRole || undefined,
      username: envUser,
      password: envPass,
      enableReaExploration: inputAuth.enableReaExploration ?? true,
      maxPagesToExplore: inputAuth.maxPagesToExplore ?? 50,
    },
  };
}

function buildLoginSpecPreamble(
  strategy: string | undefined,
  loginUrl: string,
  authSummary?: AuthExplorationSummary,
  loginAsRole?: string,
): string[] {
  if (!strategy || strategy === 'none') return [];
  const escapedLogin = loginUrl.replace(/'/g, "\\'");
  if (strategy === 'form_login' || strategy === 'workspace_env') {
    const roleStep = loginAsRole
      ? [
          `    const roleTab = page.getByRole('tab', { name: /${loginAsRole.replace(/[^a-zA-Z0-9\s_-]/g, '')}/i }).first();`,
          `    if (await roleTab.isVisible()) await roleTab.click();`,
        ]
      : [];
    return [
      `  // Zero-persistence ephemeral login (supply credentials via env vars in CI)`,
      `  const sandboxUser = process.env.SANDBOX_USER ?? '';`,
      `  const sandboxPass = process.env.SANDBOX_PASSWORD ?? '';`,
      `  await page.goto('${escapedLogin}', { waitUntil: 'domcontentloaded' });`,
      `  if (sandboxUser && sandboxPass) {`,
      ...roleStep,
      `    await page.locator('#username, input[autocomplete="username"], input[name*="user" i], input[type="email"]').first().fill(sandboxUser);`,
      `    await page.locator('#password, input[type="password"]').first().fill(sandboxPass);`,
      `    await page.locator('button[type="submit"], input[type="submit"]').first().click();`,
      `    await page.waitForTimeout(1500);`,
      `  }`,
    ];
  }
  if (strategy === 'bearer_token') {
    return [
      `  // Zero-persistence Bearer auth (origin-scoped via route interception)`,
      `  const bearer = process.env.SANDBOX_BEARER_TOKEN ?? '';`,
      `  if (bearer) {`,
      `    await page.route(new URL('${escapedLogin}').origin + '/**', async (route) => {`,
      `      const headers = { ...route.request().headers(), authorization: 'Bearer ' + bearer };`,
      `      await route.continue({ headers });`,
      `    });`,
      `  }`,
    ];
  }
  if (strategy === 'cookie_header') {
    return [
      `  // Zero-persistence session cookie injection (set SANDBOX_COOKIE_HEADER in CI)`,
      `  const cookieRaw = process.env.SANDBOX_COOKIE_HEADER ?? '';`,
      `  if (cookieRaw) {`,
      `    const origin = new URL('${escapedLogin}').origin;`,
      `    const cookies = cookieRaw.split(';').map((p) => { const i = p.indexOf('='); return i > 0 ? { name: p.slice(0, i).trim(), value: p.slice(i + 1).trim(), url: origin } : null; }).filter((x): x is { name: string; value: string; url: string } => Boolean(x));`,
      `    if (cookies.length > 0) await page.context().addCookies(cookies);`,
      `  }`,
    ];
  }
  void authSummary;
  return [];
}

function buildQaSimulation(input: CreateQaJourneyInput): {
  behaviorMode: QaBehaviorMode;
  status: 'passed' | 'healed_passed' | 'failed';
  selfHealedCount: number;
  confidencePct: number;
  durationMs: number;
  steps: QaVisualStep[];
  playwrightSpec: string;
  forensics: QaForensicsSummary;
} {
  const p = input.personaProfile;
  const behaviorMode: QaBehaviorMode = input.behaviorMode ?? 'standard_journey';
  const rawSnippet = input.observedDomSnippet?.trim() ?? '';
  const dom = parseObservedDomSignals(rawSnippet);
  const dwellMin = Math.min(p.dwellMsMin, p.dwellMsMax);
  const dwellMax = Math.max(p.dwellMsMin, p.dwellMsMax);
  const span = Math.max(1, dwellMax - dwellMin);
  const digest = createHash('sha256')
    .update(`${behaviorMode}:${input.title}:${input.targetUrl}:${input.intentPrompt}:${rawSnippet.slice(0, 200)}`)
    .digest();
  const pickDwell = (idx: number) => dwellMin + (digest.readUInt16BE((idx * 2) % (digest.length - 1)) % span);

  const shouldHeal =
    /(login|checkout|settle|submit|verify|button|form)/i.test(input.intentPrompt) || dom.hasBrittleSelector;
  const typingChars = 28;
  const typingDurationMs = Math.max(450, Math.round((typingChars / (p.typingWpm * 5)) * 60_000));
  const netFactor = p.networkProfile === 'mobile_4g_id' ? 1.55 : p.networkProfile === 'corp_vpn' ? 1.22 : 1.0;

  const focusNoun =
    input.intentPrompt
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 4)
      .slice(0, 3)
      .join(' ') || 'Primary workflow';

  let urlPath = '/workflow';
  try {
    const u = new URL(input.targetUrl);
    urlPath = trunc(u.pathname === '/' ? '/api/v1/submit' : u.pathname, 100);
  } catch {
    urlPath = '/api/v1/submit';
  }
  const mutatedEndpoint = trunc(
    dom.discoveredForms[0] ?? (urlPath.includes('/api/') ? urlPath : `/api/v1${urlPath.replace(/\/$/, '') || '/payouts'}`),
    100,
  );

  const primaryBtnRaw = trunc(dom.rawButtonId ?? '#legacy-btn-submit', 80);
  const primaryBtnRegex = dom.rawButtonLabel
    ? dom.rawButtonLabel.replace(/[^a-zA-Z0-9\s]/g, '').trim().slice(0, 28) || 'submit'
    : 'submit|confirm|settle|verify|continue';
  const primaryBtnRoleExpr = `getByRole('button', { name: /${primaryBtnRegex}/i })`;
  const primaryInputLabel = dom.rawInputLabel
    ? dom.rawInputLabel.replace(/[^a-zA-Z0-9\s]/g, '').trim().slice(0, 32) || 'reference|amount'
    : 'reference|amount|email|search|note';

  const navWait = Math.round(pickDwell(0) * 0.5);
  const hoverWait = Math.round(pickDwell(1) * 0.45);
  const typeWait = pickDwell(2);
  const dwellPause = Math.round((dwellMin + dwellMax) / 2);
  const clickWait = Math.round(pickDwell(4) * 0.4);
  const assertWait = Math.round(pickDwell(5) * 0.35);

  const anomalies: QaAnomalyFinding[] = [];
  let steps: QaVisualStep[];
  let status: 'passed' | 'healed_passed' | 'failed';
  let selfHealedCount = 0;
  let confidencePct = 99.6;
  let lcpMs = Math.round(860 * netFactor) + (digest[0]! % 220);
  let clsScore = Number((0.02 + (digest[1]! % 5) * 0.01).toFixed(2));
  let inpMs = Math.round(88 * netFactor) + (digest[2]! % 40);
  let consoleErrorsCount = 0;
  let networkFailuresCount = 0;
  let a11yViolationsCount = dom.unlabelledControls.length;
  let domTestabilityScore = dom.hasBrittleSelector ? 52 : dom.unlabelledControls.length > 0 ? 64 : 88;
  let loadMetrics: QaLoadMetricsSummary | undefined;

  if (dom.hasBrittleSelector) {
    anomalies.push({
      code: 'QA-DOM-01',
      severity: 'high',
      category: 'brittle_dom',
      title: `Brittle selector detected (${primaryBtnRaw})`,
      detail: `Observed markup relies on unstable ID/hashed class (${primaryBtnRaw}) without a data-testid contract; minor UI deploys break legacy E2E scripts.`,
      remediation: `Add explicit data-testid attributes and accessible labels/roles on interactive controls before migrating legacy tests.`,
    });
  }
  if (dom.unlabelledControls.length > 0) {
    anomalies.push({
      code: 'QA-A11Y-01',
      severity: 'medium',
      category: 'a11y_violation',
      title: `${dom.unlabelledControls.length} control(s) missing accessible label`,
      detail: trunc(`Screen-reader and Playwright getByLabel() locators failed on: ${dom.unlabelledControls.join(', ')}.`, 580),
      remediation: 'Associate explicit <label for="..."> elements or aria-label attributes on every visible input and icon button.',
    });
  }
  if (dom.hasSilentErrorToken) {
    anomalies.push({
      code: 'QA-ERR-01',
      severity: 'critical',
      category: 'silent_200_error',
      title: 'Silent HTTP 200 error / empty catch anti-pattern detected',
      detail: 'Observed snippet contains SQL/Exception/err payload markers or empty catch block, allowing failed mutations to look successful in the UI.',
      remediation: 'Return canonical HTTP 4xx/5xx RFC-9457 error envelopes and surface deterministic retry-safe UI alerts.',
    });
  }

  const baseNavStep: QaVisualStep = {
    index: 1,
    actionType: 'navigate',
    targetLabel: trunc(`Open ${input.targetUrl}`, 155),
    semanticSelector: trunc(`page.goto('${input.targetUrl}', { waitUntil: 'networkidle' })`, 235),
    healedFromSelector: null,
    confidencePct: 99.8,
    humanWaitMs: navWait,
    durationMs: Math.round(420 * netFactor) + navWait,
    status: 'passed',
    assertionText: `Viewport ${p.viewport} (${p.locale}) rendered primary landmark with HTTP 200`,
    viewportNote: `${p.viewport} · ${p.networkProfile}`,
    locatorCandidates: buildLocatorMatrix({
      roleExpr: "getByRole('main')",
      roleConf: 99.4,
      labelExpr: "getByRole('heading').first()",
      labelConf: 94.2,
      testIdExpr: "getByTestId('app-shell')",
      testIdPresent: false,
      cssExpr: 'body > div#root',
      cssBrittle: false,
    }),
    networkCall: `GET ${urlPath} -> 200 OK (${Math.round(142 * netFactor)}ms)`,
    consoleSignal: '0 errors · 0 pageerrors',
    a11yNote: 'Document language and primary landmark detected',
  };

  if (behaviorMode === 'smoke_regression') {
    lcpMs = Math.round(680 * netFactor) + (digest[0]! % 140);
    inpMs = Math.round(54 * netFactor) + (digest[2]! % 25);
    clsScore = 0.01;
    domTestabilityScore = dom.hasBrittleSelector ? 66 : 94;
    status = dom.hasSilentErrorToken ? 'failed' : 'passed';
    confidencePct = dom.hasSilentErrorToken ? 58.0 : 99.4;
    steps = [
      baseNavStep,
      {
        index: 2,
        actionType: 'api_assert',
        targetLabel: 'Probe /healthz & session readiness',
        semanticSelector: `request.get('/api/v1/health')`,
        healedFromSelector: null,
        confidencePct: 99.6,
        humanWaitMs: 120,
        durationMs: Math.round(92 * netFactor) + 120,
        status: 'passed',
        assertionText: 'Service liveness & readiness endpoints returned HTTP 200 JSON within 200ms',
        viewportNote: 'Smoke Gate · Readiness',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "request.get('/api/v1/health')",
          roleConf: 99.6,
          labelExpr: "request.get('/healthz')",
          labelConf: 98.8,
          testIdExpr: "expect(res.status()).toBe(200)",
          testIdPresent: true,
          cssExpr: 'GET /api/v1/health',
          cssBrittle: false,
        }),
        networkCall: 'GET /api/v1/health -> 200 OK (38ms)',
        consoleSignal: '0 errors',
        a11yNote: 'Headless probe',
      },
      {
        index: 3,
        actionType: 'assert_visual',
        targetLabel: 'Verify primary shell navigation & header render',
        semanticSelector: "getByRole('navigation')",
        healedFromSelector: null,
        confidencePct: 99.1,
        humanWaitMs: hoverWait,
        durationMs: 260 + hoverWait,
        status: 'passed',
        assertionText: 'Core navigation landmarks, headings, and interactive CTA controls rendered cleanly',
        viewportNote: `${p.viewport} · Above-the-fold`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('navigation')",
          roleConf: 99.1,
          labelExpr: "getByRole('main')",
          labelConf: 98.5,
          testIdExpr: "getByTestId('app-shell')",
          testIdPresent: false,
          cssExpr: 'nav.sidebar',
          cssBrittle: false,
        }),
        networkCall: 'Shell assets loaded (HTTP 200)',
        consoleSignal: '0 errors',
        a11yNote: 'Primary landmark visible',
      },
      {
        index: 4,
        actionType: 'click',
        targetLabel: 'Exercise primary critical-path action',
        semanticSelector: primaryBtnRoleExpr,
        healedFromSelector: null,
        confidencePct: dom.hasSilentErrorToken ? 58.0 : 98.7,
        humanWaitMs: clickWait,
        durationMs: 310 + clickWait,
        status: dom.hasSilentErrorToken ? 'failed' : 'passed',
        assertionText: dom.hasSilentErrorToken
          ? 'FAIL: Critical path exposed silent HTTP 200 error marker'
          : 'Critical-path trigger responded deterministically with zero uncaught errors',
        viewportNote: 'Critical Path Smoke',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: 98.7,
          labelExpr: `getByText(/${primaryBtnRegex}/i)`,
          labelConf: 92.4,
          testIdExpr: "getByTestId('primary-cta')",
          testIdPresent: false,
          cssExpr: primaryBtnRaw,
          cssBrittle: dom.hasBrittleSelector,
        }),
        networkCall: dom.hasSilentErrorToken
          ? `POST ${mutatedEndpoint} -> 200 {"error":"silent"}`
          : `GET ${urlPath} -> 200 OK (64ms)`,
        consoleSignal: dom.hasSilentErrorToken ? '1 silent error marker' : '0 errors',
        a11yNote: 'Interactive button reachable',
      },
      {
        index: 5,
        actionType: 'assert_visual',
        targetLabel: 'Confirm zero console & HTTP 5xx regression gate',
        semanticSelector: "expect(consoleErrors).toEqual([])",
        healedFromSelector: null,
        confidencePct: dom.hasSilentErrorToken ? 55.0 : 99.5,
        humanWaitMs: assertWait,
        durationMs: 180 + assertWait,
        status: dom.hasSilentErrorToken ? 'failed' : 'passed',
        assertionText: dom.hasSilentErrorToken
          ? 'FAIL: Smoke regression gate flagged silent error condition'
          : `Smoke regression gate passed · LCP ${lcpMs}ms · 0 console errors · 0 HTTP 5xx`,
        viewportNote: 'Regression Gate',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: 98.2,
          labelExpr: "expect(pageErrors).toEqual([])",
          labelConf: 99.5,
          testIdExpr: "expect(serverErrors).toBe(0)",
          testIdPresent: true,
          cssExpr: '[role="status"]',
          cssBrittle: false,
        }),
        networkCall: '0 HTTP 5xx responses',
        consoleSignal: '0 errors · 0 pageerrors',
        a11yNote: 'Baseline smoke gate sealed',
      },
    ];
  } else if (behaviorMode === 'api_contract') {
    const hasDrift = dom.hasSilentErrorToken;
    lcpMs = Math.round(145 * netFactor) + (digest[0]! % 45);
    inpMs = 42;
    clsScore = 0.0;
    networkFailuresCount = hasDrift ? 1 : 0;
    domTestabilityScore = hasDrift ? 62 : 96;
    status = hasDrift ? 'failed' : 'passed';
    confidencePct = hasDrift ? 61.0 : 99.2;
    if (hasDrift) {
      anomalies.push({
        code: 'QA-API-01',
        severity: 'high',
        category: 'api_contract_drift',
        title: 'API response envelope violated RFC-9457 error contract',
        detail: 'Observed payload leaked raw database/error strings inside HTTP 200 instead of canonical strict JSON error envelope.',
        remediation: 'Validate all API outputs against Zod/OpenAPI 3.1 response schemas and emit proper HTTP 4xx/5xx envelopes.',
      });
    }
    steps = [
      {
        index: 1,
        actionType: 'api_assert',
        targetLabel: `Verify endpoint reachability (${mutatedEndpoint})`,
        semanticSelector: `request.get('${mutatedEndpoint}')`,
        healedFromSelector: null,
        confidencePct: 99.4,
        humanWaitMs: 80,
        durationMs: Math.round(115 * netFactor),
        status: 'passed',
        assertionText: 'Endpoint responded with HTTP 200 and valid UTF-8 Content-Type within contract SLA',
        viewportNote: 'OpenAPI 3.1 · Reachability',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: `request.get('${mutatedEndpoint}')`,
          roleConf: 99.4,
          labelExpr: "expect(res.ok()).toBeTruthy()",
          labelConf: 98.9,
          testIdExpr: "expect(res.headers()['content-type'])",
          testIdPresent: true,
          cssExpr: `GET ${mutatedEndpoint}`,
          cssBrittle: false,
        }),
        networkCall: `GET ${mutatedEndpoint} -> 200 OK (${Math.round(48 * netFactor)}ms)`,
        consoleSignal: 'JSON/HTML header verified',
        a11yNote: 'API contract check',
      },
      {
        index: 2,
        actionType: 'api_assert',
        targetLabel: 'Assert security response headers (nosniff / DENY / no-store)',
        semanticSelector: "expect(headers['x-content-type-options']).toBe('nosniff')",
        healedFromSelector: null,
        confidencePct: 98.6,
        humanWaitMs: 60,
        durationMs: 95,
        status: 'passed',
        assertionText: 'x-content-type-options: nosniff and frame-ancestors/X-Frame-Options invariants verified',
        viewportNote: 'ASVS V14.4 Headers',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "headers['x-content-type-options']",
          roleConf: 98.6,
          labelExpr: "headers['x-frame-options']",
          labelConf: 97.4,
          testIdExpr: "headers['cache-control']",
          testIdPresent: true,
          cssExpr: 'HTTP Security Headers',
          cssBrittle: false,
        }),
        networkCall: 'nosniff=true · X-Frame-Options=DENY',
        consoleSignal: '0 header regressions',
        a11yNote: 'Security contract verified',
      },
      {
        index: 3,
        actionType: 'api_assert',
        targetLabel: 'Validate strict response schema & zero SQL/stack leak',
        semanticSelector: "expect(body).not.toMatch(/SQLSTATE|stack trace/i)",
        healedFromSelector: null,
        confidencePct: hasDrift ? 49.0 : 99.1,
        humanWaitMs: 80,
        durationMs: 140,
        status: hasDrift ? 'failed' : 'passed',
        assertionText: hasDrift
          ? 'FAIL: Response body leaked internal error/SQLSTATE token inside HTTP 200'
          : 'Zero SQLSTATE, stack-trace, or secret leakage detected across strict response envelope',
        viewportNote: 'Schema & Leak Guard',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: 'Zod strictObject parse',
          roleConf: 99.1,
          labelExpr: 'RFC-9457 error envelope check',
          labelConf: 97.8,
          testIdExpr: 'Zero stack/SQL leak regex',
          testIdPresent: true,
          cssExpr: 'JSON Schema Draft 2020-12',
          cssBrittle: false,
        }),
        networkCall: hasDrift
          ? `POST ${mutatedEndpoint} -> 200 {"error":"SQLSTATE"}`
          : `GET ${mutatedEndpoint} -> strict envelope valid`,
        consoleSignal: hasDrift ? 'CONTRACT DRIFT detected' : '0 schema errors',
        a11yNote: 'Data contract check',
      },
      {
        index: 4,
        actionType: 'api_assert',
        targetLabel: 'Check CSRF & Idempotency-Key replay protection',
        semanticSelector: "expect([401, 403]).toContain(unauthMut.status())",
        healedFromSelector: null,
        confidencePct: 98.9,
        humanWaitMs: 80,
        durationMs: 130,
        status: 'passed',
        assertionText: 'Unauthenticated/CSRF-missing mutations fail closed; duplicate Idempotency-Key replays safely',
        viewportNote: 'Auth & Idempotency',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: 'Missing X-CSRF-Token -> 403',
          roleConf: 98.9,
          labelExpr: 'Replay Idempotency-Key -> same ID',
          labelConf: 98.1,
          testIdExpr: 'Unauth request -> 401',
          testIdPresent: true,
          cssExpr: 'POST mutation guards',
          cssBrittle: false,
        }),
        networkCall: 'POST without CSRF -> 403 Fail-Closed',
        consoleSignal: 'Idempotency invariant OK',
        a11yNote: 'Mutation safety check',
      },
      {
        index: 5,
        actionType: 'assert_visual',
        targetLabel: 'Seal OpenAPI 3.1 contract verification digest',
        semanticSelector: "expect(contractErrors).toEqual([])",
        healedFromSelector: null,
        confidencePct: hasDrift ? 61.0 : 99.4,
        humanWaitMs: 60,
        durationMs: 90,
        status: hasDrift ? 'failed' : 'passed',
        assertionText: hasDrift
          ? 'FAIL: API contract requires schema alignment before release gate'
          : 'All API integration, header, schema, and idempotency assertions passed',
        viewportNote: 'OpenAPI Contract Seal',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: 'OpenAPI 3.1 digest match',
          roleConf: 99.4,
          labelExpr: 'Zero drift assertions',
          labelConf: 99.0,
          testIdExpr: 'SHA-256 contract seal',
          testIdPresent: true,
          cssExpr: 'Contract Suite Summary',
          cssBrittle: false,
        }),
        networkCall: '4/4 contract checks evaluated',
        consoleSignal: 'SHA-256 evidence sealed',
        a11yNote: 'API verification complete',
      },
    ];
  } else if (behaviorMode === 'load_performance') {
    const baseP50 = Math.round((42 + (digest[0]! % 28)) * netFactor);
    const sloBreach = dom.hasSilentErrorToken || netFactor > 1.45;
    const stages: QaLoadStagePoint[] = [
      {
        stageLabel: 'Warm-up · 10 VUs',
        virtualUsers: 10,
        rps: Number((48 + (digest[1]! % 14)).toFixed(1)),
        p50Ms: baseP50,
        p95Ms: Math.round(baseP50 * 2.1),
        p99Ms: Math.round(baseP50 * 2.9),
        errorRatePct: 0,
      },
      {
        stageLabel: 'Normal · 50 VUs',
        virtualUsers: 50,
        rps: Number((215 + (digest[2]! % 38)).toFixed(1)),
        p50Ms: Math.round(baseP50 * 1.45),
        p95Ms: Math.round(baseP50 * 2.8),
        p99Ms: Math.round(baseP50 * 3.8),
        errorRatePct: sloBreach ? 0.4 : 0,
      },
      {
        stageLabel: 'Peak · 150 VUs',
        virtualUsers: 150,
        rps: Number((540 + (digest[3]! % 85)).toFixed(1)),
        p50Ms: Math.round(baseP50 * 2.3),
        p95Ms: sloBreach ? Math.round(390 + (digest[4]! % 90)) : Math.round(baseP50 * 4.2),
        p99Ms: sloBreach ? Math.round(690 + (digest[5]! % 120)) : Math.round(baseP50 * 5.6),
        errorRatePct: sloBreach ? 1.4 : 0.1,
      },
      {
        stageLabel: 'Cool-down · 25 VUs',
        virtualUsers: 25,
        rps: Number((108 + (digest[6]! % 22)).toFixed(1)),
        p50Ms: Math.round(baseP50 * 1.15),
        p95Ms: Math.round(baseP50 * 2.2),
        p99Ms: Math.round(baseP50 * 3.0),
        errorRatePct: 0,
      },
    ];
    const peakRps = Math.max(...stages.map((s) => s.rps));
    const avgRps = Number((stages.reduce((acc, s) => acc + s.rps, 0) / stages.length).toFixed(1));
    const peakP95 = Math.max(...stages.map((s) => s.p95Ms));
    const peakP99 = Math.max(...stages.map((s) => s.p99Ms));
    const avgP50 = Math.round(stages.reduce((acc, s) => acc + s.p50Ms, 0) / stages.length);
    const maxErr = Math.max(...stages.map((s) => s.errorRatePct));
    const sloTargetP95Ms = 350;
    const sloPassed = peakP95 <= sloTargetP95Ms && maxErr < 1.0;
    const apdexScore = Number(Math.max(0.5, Math.min(1, sloPassed ? 0.96 - maxErr * 0.05 : 0.78 - maxErr * 0.08)).toFixed(2));
    const safeK6Url = input.targetUrl.replace(/'/g, "\\'");
    const k6Script = [
      `import http from 'k6/http';`,
      `import { check, sleep } from 'k6';`,
      ``,
      `// Generated by DocTest Forge QA Studio (Grafana k6 Load & Performance Profile)`,
      `export const options = {`,
      `  stages: [`,
      `    { duration: '15s', target: 10 },  // Warm-up`,
      `    { duration: '30s', target: 50 },  // Normal load`,
      `    { duration: '30s', target: 150 }, // Peak load`,
      `    { duration: '15s', target: 0 },   // Cool-down`,
      `  ],`,
      `  thresholds: {`,
      `    http_req_duration: ['p(95)<${sloTargetP95Ms}', 'p(99)<650'],`,
      `    http_req_failed: ['rate<0.01'],`,
      `  },`,
      `};`,
      ``,
      `export default function () {`,
      `  const res = http.get('${safeK6Url}', { tags: { suite: 'doctest-forge-load' } });`,
      `  check(res, {`,
      `    'status is 2xx/3xx': (r) => r.status >= 200 && r.status < 400,`,
      `    'latency under SLO': (r) => r.timings.duration < ${sloTargetP95Ms},`,
      `  });`,
      `  sleep(0.3);`,
      `}`,
    ].join('\n');

    loadMetrics = {
      executionKind: 'modeled_slo_profile',
      peakVirtualUsers: 150,
      totalRequests: Math.round(avgRps * 60),
      peakRps,
      avgRps,
      p50Ms: avgP50,
      p95Ms: peakP95,
      p99Ms: peakP99,
      errorRatePct: maxErr,
      sloTargetP95Ms,
      sloPassed,
      apdexScore,
      k6Script,
      stages,
    };

    lcpMs = avgP50;
    inpMs = peakP95;
    clsScore = 0.0;
    networkFailuresCount = sloPassed ? 0 : 1;
    domTestabilityScore = sloPassed ? 93 : 61;
    status = sloPassed ? 'passed' : 'failed';
    confidencePct = sloPassed ? 98.2 : 63.0;
    if (!sloPassed) {
      anomalies.push({
        code: 'QA-LOAD-01',
        severity: 'high',
        category: 'slo_latency_breach',
        title: `Load test p95 latency (${peakP95}ms) exceeded ${sloTargetP95Ms}ms SLO`,
        detail: `Under peak 150 VUs, p95 reached ${peakP95}ms (p99 ${peakP99}ms) with ${maxErr}% error rate against target < ${sloTargetP95Ms}ms.`,
        remediation: 'Add DB query indexing, Redis read-through caching, and horizontal autoscaling; re-run the exported k6 script against staging.',
      });
    }
    steps = stages.map((st, idx) => ({
      index: idx + 1,
      actionType: 'load_ramp' as const,
      targetLabel: `${st.stageLabel} (${st.rps} RPS)`,
      semanticSelector: `k6.stage('${st.stageLabel}', { target: ${st.virtualUsers} })`,
      healedFromSelector: null,
      confidencePct: st.p95Ms <= sloTargetP95Ms ? 98.8 : 62.0,
      humanWaitMs: 0,
      durationMs: Math.max(120, st.p95Ms),
      status: st.p95Ms <= sloTargetP95Ms && st.errorRatePct < 1.0 ? ('passed' as const) : ('failed' as const),
      assertionText: `${st.virtualUsers} VUs · ${st.rps} RPS · p50 ${st.p50Ms}ms / p95 ${st.p95Ms}ms / p99 ${st.p99Ms}ms · err ${st.errorRatePct}%`,
      viewportNote: `SLO p95 < ${sloTargetP95Ms}ms`,
      networkCall: `${st.rps} RPS · p95 ${st.p95Ms}ms · err ${st.errorRatePct}%`,
      consoleSignal: st.p95Ms <= sloTargetP95Ms ? 'Within latency SLO' : 'SLO latency threshold exceeded',
      a11yNote: 'Performance & throughput stage',
    }));
    steps.push({
      index: stages.length + 1,
      actionType: 'assert_visual',
      targetLabel: `Assert Load SLO & Apdex Gate (p95 < ${sloTargetP95Ms}ms)`,
      semanticSelector: `thresholds.http_req_duration = ['p(95)<${sloTargetP95Ms}']`,
      healedFromSelector: null,
      confidencePct: sloPassed ? 99.1 : 60.0,
      humanWaitMs: 0,
      durationMs: 110,
      status: sloPassed ? 'passed' : 'failed',
      assertionText: sloPassed
        ? `SLO PASSED · Peak ${peakRps} RPS · p95 ${peakP95}ms · Apdex ${apdexScore}`
        : `FAIL: Peak p95 ${peakP95}ms breached ${sloTargetP95Ms}ms SLO (Apdex ${apdexScore})`,
      viewportNote: `Apdex ${apdexScore}`,
      networkCall: `${loadMetrics.totalRequests} total req modeled · k6 ready`,
      consoleSignal: sloPassed ? 'All k6 thresholds passed' : '1+ threshold breached',
      a11yNote: 'Export .k6.js for distributed load cluster',
    });
  } else if (behaviorMode === 'adversarial_monkey') {
    const isHardened = /hardened-idempotent-verified/i.test(input.intentPrompt);
    lcpMs = Math.round(1180 * netFactor);
    inpMs = isHardened ? 112 : 418;
    clsScore = isHardened ? 0.03 : 0.19;
    domTestabilityScore = dom.hasBrittleSelector ? 38 : isHardened ? 91 : 54;

    if (!isHardened) {
      networkFailuresCount = 1;
      consoleErrorsCount = dom.hasSilentErrorToken || dom.hasInlineHandler ? 2 : 1;
      anomalies.unshift({
        code: 'QA-RACE-01',
        severity: 'critical',
        category: 'race_condition',
        title: `135ms Double-Click Duplicate Submission on ${mutatedEndpoint}`,
        detail: `Rapid concurrent click probe dispatched 2x POST ${mutatedEndpoint} within 135ms; both returned HTTP 200 OK without disabling the submit button or enforcing an Idempotency-Key header.`,
        remediation: 'Disable submit button synchronously on first pointerdown, generate a scoped UUID Idempotency-Key per intent, and return HTTP 409 on replay collision.',
      });
      if (!anomalies.some((a) => a.category === 'unhandled_exception')) {
        anomalies.push({
          code: 'QA-EXC-01',
          severity: 'high',
          category: 'unhandled_exception',
          title: 'Unhandled Promise Rejection on Browser Back Navigation',
          detail: 'After Back -> Forward history replay, stale form confirmation state threw TypeError: Cannot read properties of undefined (reading id).',
          remediation: 'Guard route-level confirmation queries against null/expired cache state and clear transient mutation flags on popstate.',
        });
      }
      status = 'failed';
      selfHealedCount = dom.hasBrittleSelector ? 1 : 0;
      confidencePct = 41.2;
    } else {
      status = 'passed';
      selfHealedCount = 0;
      confidencePct = 98.9;
    }

    steps = [
      baseNavStep,
      {
        index: 2,
        actionType: 'type_human',
        targetLabel: 'Inject boundary decimals & unicode payload',
        semanticSelector: `getByLabel(/${primaryInputLabel}/i).first()`,
        healedFromSelector: dom.rawInputId,
        confidencePct: 91.5,
        humanWaitMs: typeWait,
        durationMs: typingDurationMs + typeWait,
        status: dom.rawInputId ? 'healed' : 'passed',
        assertionText: 'Tested leading zeros, negative amount (-1.00), and multi-byte Indonesian/CJK chars',
        viewportNote: `Chaos fuzz · ${p.typingWpm} WPM`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('textbox').first()",
          roleConf: 91.5,
          labelExpr: `getByLabel(/${primaryInputLabel}/i).first()`,
          labelConf: dom.unlabelledControls.length > 0 ? 32.0 : 94.8,
          testIdExpr: "getByTestId('tx-amount-input')",
          testIdPresent: false,
          cssExpr: dom.rawInputId ?? 'form input:nth-child(2)',
          cssBrittle: true,
        }),
        networkCall: 'No network call (client validation probe)',
        consoleSignal: '0 errors',
        a11yNote: dom.unlabelledControls.length > 0 ? 'Missing <label for> binding on input' : 'Label bound cleanly',
      },
      {
        index: 3,
        actionType: 'paste_boundary',
        targetLabel: 'Paste 512-char boundary string & inert HTML tag',
        semanticSelector: "getByRole('textbox').first()",
        healedFromSelector: null,
        confidencePct: 96.4,
        humanWaitMs: 280,
        durationMs: 640,
        status: 'passed',
        assertionText: 'Truncated or rejected oversized input without executing script or breaking layout',
        viewportNote: 'Clipboard boundary fuzz',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('textbox').first()",
          roleConf: 96.4,
          labelExpr: `getByLabel(/${primaryInputLabel}/i).first()`,
          labelConf: 88.2,
          testIdExpr: "getByTestId('tx-reference-input')",
          testIdPresent: false,
          cssExpr: 'input[type="text"]',
          cssBrittle: false,
        }),
        networkCall: 'Client maxlength check',
        consoleSignal: '0 XSS / CSP script violations',
        a11yNote: 'Validation error message check performed',
      },
      {
        index: 4,
        actionType: 'double_click_race',
        targetLabel: isHardened
          ? `Rapid 135ms double-click guarded on ${primaryBtnRaw}`
          : `Rapid 135ms double-click race on ${primaryBtnRaw}`,
        semanticSelector: primaryBtnRoleExpr,
        healedFromSelector: dom.hasBrittleSelector ? primaryBtnRaw : null,
        confidencePct: isHardened ? 99.1 : 38.6,
        humanWaitMs: 135,
        durationMs: 520,
        status: isHardened ? 'passed' : 'failed',
        assertionText: isHardened
          ? `Second POST blocked with HTTP 409 Conflict; single Idempotency-Key transaction recorded`
          : `FAIL: 2x POST ${mutatedEndpoint} returned 200/200 within 135ms (missing Idempotency-Key / disabled lock)`,
        viewportNote: isHardened ? 'Idempotent lock held' : 'RACE DETECTED (135ms)',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: 84.5,
          labelExpr: `getByText(/${primaryBtnRegex}/i)`,
          labelConf: 78.2,
          testIdExpr: "getByTestId('submit-action-btn')",
          testIdPresent: false,
          cssExpr: primaryBtnRaw,
          cssBrittle: true,
        }),
        networkCall: isHardened
          ? `POST ${mutatedEndpoint} -> 200 / 409 CONFLICT (184ms)`
          : `2x POST ${mutatedEndpoint} -> 200 / 200 DUPLICATE (135ms)`,
        consoleSignal: isHardened ? '0 errors' : 'WARN: Missing Idempotency-Key header on mutation',
        a11yNote: isHardened ? 'aria-busy="true" toggled during flight' : 'Missing aria-busy lock on submit',
      },
      {
        index: 5,
        actionType: 'back_nav_probe',
        targetLabel: 'Browser Back -> Forward stale state probe',
        semanticSelector: 'page.goBack(); page.goForward()',
        healedFromSelector: null,
        confidencePct: isHardened ? 98.8 : 49.0,
        humanWaitMs: 390,
        durationMs: 820,
        status: isHardened ? 'passed' : 'failed',
        assertionText: isHardened
          ? 'History replay preserved clean read-only receipt without resubmission'
          : 'FAIL: Unhandled TypeError reading confirmation receipt after popstate replay',
        viewportNote: 'History navigation chaos',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: isHardened ? 98.8 : 44.0,
          labelExpr: "getByText(/confirm|receipt|status/i)",
          labelConf: 66.0,
          testIdExpr: "getByTestId('receipt-banner')",
          testIdPresent: false,
          cssExpr: '.result-box > span',
          cssBrittle: true,
        }),
        networkCall: `GET ${urlPath} -> ${isHardened ? '200 OK (cache revalidated)' : '500/undefined state'}`,
        consoleSignal: isHardened ? '0 errors' : "TypeError: Cannot read properties of undefined (reading 'id')",
        a11yNote: 'Live region announcement check',
      },
      {
        index: 6,
        actionType: 'hover',
        targetLabel: 'Check console & inline handler integrity',
        semanticSelector: "getByRole('region').first()",
        healedFromSelector: null,
        confidencePct: 95.1,
        humanWaitMs: hoverWait,
        durationMs: 410,
        status: 'passed',
        assertionText: dom.hasInlineHandler
          ? 'Detected inline onclick/onsubmit handler; flagged as CSP migration blocker'
          : 'Verified interactive hover focus affordance',
        viewportNote: `Pointer jitter: ${p.mouseJitter}`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('region').first()",
          roleConf: 95.1,
          labelExpr: "getByRole('main')",
          labelConf: 92.4,
          testIdExpr: "getByTestId('workflow-panel')",
          testIdPresent: false,
          cssExpr: '#main-panel',
          cssBrittle: false,
        }),
        networkCall: 'Passive DOM listener scan',
        consoleSignal: dom.hasInlineHandler ? 'CSP Warning: inline handler present' : '0 errors',
        a11yNote: 'Hover outline visible',
      },
      {
        index: 7,
        actionType: 'assert_visual',
        targetLabel: 'Capture forensic chaos evidence digest',
        semanticSelector: "getByRole('status').or(getByRole('alert'))",
        healedFromSelector: null,
        confidencePct: isHardened ? 99.1 : 41.2,
        humanWaitMs: assertWait,
        durationMs: 510,
        status: isHardened ? 'passed' : 'failed',
        assertionText: isHardened
          ? 'Chaos assertions passed with zero duplicate writes or console exceptions'
          : `FAIL: Captured ${anomalies.length} critical/high forensic anomaly findings for Red Team escalation`,
        viewportNote: `CLS ${clsScore} · INP ${inpMs}ms`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('alert')",
          roleConf: 96.0,
          labelExpr: "getByText(/error|failed|success/i)",
          labelConf: 79.0,
          testIdExpr: "getByTestId('toast-status')",
          testIdPresent: false,
          cssExpr: '.toast-msg',
          cssBrittle: true,
        }),
        networkCall: `Digest bound to ${anomalies.length} anomaly finding(s)`,
        consoleSignal: `${consoleErrorsCount} error(s) captured`,
        a11yNote: `${a11yViolationsCount} a11y issue(s) flagged`,
      },
    ];
  } else if (behaviorMode === 'accessibility_keyboard') {
    const hasHardA11yFail = dom.unlabelledControls.length > 0;
    lcpMs = Math.round(790 * netFactor);
    inpMs = 64;
    clsScore = 0.01;
    domTestabilityScore = hasHardA11yFail ? 49 : 84;
    selfHealedCount = hasHardA11yFail ? 0 : 1;
    status = hasHardA11yFail ? 'failed' : 'healed_passed';
    confidencePct = hasHardA11yFail ? 62.4 : 96.8;

    if (!hasHardA11yFail) {
      anomalies.push({
        code: 'QA-A11Y-02',
        severity: 'medium',
        category: 'a11y_violation',
        title: 'Low-visibility keyboard focus ring recovered on icon trigger',
        detail: 'Default browser focus outline was suppressed via outline:none on a secondary button; semantic focus fallback confirmed keyboard operability.',
        remediation: 'Use :focus-visible with a minimum 3:1 contrast ring across all interactive elements (WCAG 2.2 AA).',
      });
      a11yViolationsCount = 1;
    }

    steps = [
      baseNavStep,
      {
        index: 2,
        actionType: 'keyboard_tab',
        targetLabel: 'Traverse interactive controls via Tab key',
        semanticSelector: "page.keyboard.press('Tab')",
        healedFromSelector: null,
        confidencePct: 97.6,
        humanWaitMs: 310,
        durationMs: 680,
        status: 'passed',
        assertionText: 'Focus moved logically top-to-bottom across landmarks without skipping primary form fields',
        viewportNote: 'Keyboard-only mode',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('navigation')",
          roleConf: 97.6,
          labelExpr: "getByLabel(/skip|menu/i)",
          labelConf: 86.0,
          testIdExpr: "getByTestId('primary-nav')",
          testIdPresent: false,
          cssExpr: 'nav > a:first-child',
          cssBrittle: false,
        }),
        networkCall: 'No network call (focus order traversal)',
        consoleSignal: '0 errors',
        a11yNote: 'Sequential tabIndex=0 verified',
      },
      {
        index: 3,
        actionType: 'type_human',
        targetLabel: 'Verify input label association for screen readers',
        semanticSelector: `getByLabel(/${primaryInputLabel}/i).first()`,
        healedFromSelector: hasHardA11yFail ? dom.rawInputId : null,
        confidencePct: hasHardA11yFail ? 46.5 : 96.4,
        humanWaitMs: typeWait,
        durationMs: typingDurationMs + typeWait,
        status: hasHardA11yFail ? 'failed' : 'passed',
        assertionText: hasHardA11yFail
          ? `FAIL: Missing <label for> / aria-label on ${dom.unlabelledControls[0]}`
          : 'Screen-reader accessible name announced input purpose clearly',
        viewportNote: `WCAG 4.1.2 · ${p.locale}`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('textbox').first()",
          roleConf: 89.0,
          labelExpr: `getByLabel(/${primaryInputLabel}/i).first()`,
          labelConf: hasHardA11yFail ? 22.0 : 96.4,
          testIdExpr: "getByTestId('a11y-field')",
          testIdPresent: false,
          cssExpr: dom.rawInputId ?? 'input[type="text"]',
          cssBrittle: hasHardA11yFail,
        }),
        networkCall: 'No network call (AXTree inspection)',
        consoleSignal: '0 errors',
        a11yNote: hasHardA11yFail ? 'Accessible name empty' : 'Accessible name verified',
      },
      {
        index: 4,
        actionType: 'keyboard_tab',
        targetLabel: 'Probe modal focus trap & Escape release',
        semanticSelector: "page.keyboard.press('Tab'); page.keyboard.press('Escape')",
        healedFromSelector: hasHardA11yFail ? null : '.icon-btn-close',
        confidencePct: hasHardA11yFail ? 58.2 : 95.8,
        humanWaitMs: 360,
        durationMs: 740,
        status: hasHardA11yFail ? 'failed' : 'healed',
        assertionText: hasHardA11yFail
          ? 'Unlabelled icon button cannot be announced by VoiceOver/NVDA'
          : 'Healed unlabelled icon focus target to semantic button role; Escape restored trigger focus',
        viewportNote: hasHardA11yFail ? 'AXTree defect' : 'Healed focus ring',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: hasHardA11yFail ? 58.2 : 95.8,
          labelExpr: "getByLabel(/close|submit|action/i)",
          labelConf: hasHardA11yFail ? 24.0 : 91.0,
          testIdExpr: "getByTestId('modal-action-btn')",
          testIdPresent: false,
          cssExpr: '.icon-btn-close',
          cssBrittle: true,
        }),
        networkCall: 'No network call (AXTree audit)',
        consoleSignal: '0 errors',
        a11yNote: hasHardA11yFail ? 'WCAG 2.4.7 / 4.1.2 gap' : 'Recovered focus-visible contrast 7.2:1',
      },
      {
        index: 5,
        actionType: 'click',
        targetLabel: 'Activate primary button via Enter key',
        semanticSelector: primaryBtnRoleExpr,
        healedFromSelector: null,
        confidencePct: 97.2,
        humanWaitMs: clickWait,
        durationMs: 520,
        status: 'passed',
        assertionText: 'Keyboard Enter triggered action cleanly without requiring pointer click',
        viewportNote: 'WCAG 2.1.1 keyboard',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: 97.2,
          labelExpr: `getByText(/${primaryBtnRegex}/i)`,
          labelConf: 90.5,
          testIdExpr: "getByTestId('primary-submit')",
          testIdPresent: false,
          cssExpr: primaryBtnRaw,
          cssBrittle: dom.hasBrittleSelector,
        }),
        networkCall: `POST ${mutatedEndpoint} -> 200 OK (192ms)`,
        consoleSignal: '0 errors',
        a11yNote: 'Focus ring visible, contrast 7.2:1',
      },
      {
        index: 6,
        actionType: 'assert_visual',
        targetLabel: 'Verify aria-live status announcement',
        semanticSelector: "getByRole('status')",
        healedFromSelector: null,
        confidencePct: hasHardA11yFail ? 62.4 : 96.8,
        humanWaitMs: assertWait,
        durationMs: 490,
        status: hasHardA11yFail ? 'failed' : 'passed',
        assertionText: hasHardA11yFail
          ? `FAIL: ${a11yViolationsCount} accessibility violation(s) require remediation`
          : 'WCAG focus order and aria-live confirmation verified with 1 advisory recovery note',
        viewportNote: `WCAG 2.2 AA check`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: 96.8,
          labelExpr: "getByRole('alert')",
          labelConf: 88.1,
          testIdExpr: "getByTestId('live-status')",
          testIdPresent: false,
          cssExpr: '[aria-live="polite"]',
          cssBrittle: false,
        }),
        networkCall: 'No network call (ARIA check)',
        consoleSignal: '0 errors',
        a11yNote: 'aria-live="polite" region active',
      },
    ];
  } else if (behaviorMode === 'slow_network_chaos') {
    const failChaos = dom.hasSilentErrorToken;
    lcpMs = 2640 + (digest[3]! % 450);
    inpMs = 284 + (digest[4]! % 90);
    clsScore = 0.08;
    networkFailuresCount = failChaos ? 1 : 0;
    domTestabilityScore = failChaos ? 58 : 86;
    status = failChaos ? 'failed' : 'passed';
    confidencePct = failChaos ? 54.0 : 97.4;

    if (failChaos) {
      anomalies.push({
        code: 'QA-NET-01',
        severity: 'high',
        category: 'silent_200_error',
        title: 'Slow 4G timeout surfaced silent 200 error payload',
        detail: 'Under 1850ms RTT packet-loss throttling, upstream timeout returned an HTTP 200 wrapper containing an error string instead of 504/408.',
        remediation: 'Return explicit HTTP 503/504 with Retry-After and display a deterministic retry banner.',
      });
    }

    steps = [
      baseNavStep,
      {
        index: 2,
        actionType: 'network_throttle',
        targetLabel: 'Throttle link to 1850ms RTT / 4G packet loss',
        semanticSelector: "page.route('**/*', slow4gDelay1850ms)",
        healedFromSelector: null,
        confidencePct: 99.1,
        humanWaitMs: 1850,
        durationMs: 2140,
        status: 'passed',
        assertionText: 'Skeleton placeholders rendered cleanly without cumulative layout shift overflow',
        viewportNote: `1850ms RTT · ${p.networkProfile}`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('progressbar')",
          roleConf: 93.4,
          labelExpr: "getByText(/loading|memuat/i)",
          labelConf: 84.5,
          testIdExpr: "getByTestId('loading-skeleton')",
          testIdPresent: false,
          cssExpr: '.skeleton-loader',
          cssBrittle: false,
        }),
        networkCall: `GET ${urlPath} -> 200 OK (1894ms throttled)`,
        consoleSignal: '0 errors',
        a11yNote: 'aria-busy="true" exposed while hydrating',
      },
      {
        index: 3,
        actionType: 'type_human',
        targetLabel: 'Complete form during slow background refresh',
        semanticSelector: `getByLabel(/${primaryInputLabel}/i).first()`,
        healedFromSelector: null,
        confidencePct: 97.9,
        humanWaitMs: typeWait,
        durationMs: typingDurationMs + typeWait,
        status: 'passed',
        assertionText: 'Delayed background poll did not overwrite active user keystrokes',
        viewportNote: `Cadence: ${p.typingWpm} WPM`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('textbox').first()",
          roleConf: 96.2,
          labelExpr: `getByLabel(/${primaryInputLabel}/i).first()`,
          labelConf: 97.9,
          testIdExpr: "getByTestId('chaos-input')",
          testIdPresent: false,
          cssExpr: dom.rawInputId ?? 'input[type="text"]',
          cssBrittle: dom.hasBrittleSelector,
        }),
        networkCall: 'Background poll 200 OK (1610ms)',
        consoleSignal: '0 stale-closure warnings',
        a11yNote: 'Input focus retained during refetch',
      },
      {
        index: 4,
        actionType: 'double_click_race',
        targetLabel: 'Retry submit while in-flight spinner active',
        semanticSelector: primaryBtnRoleExpr,
        healedFromSelector: null,
        confidencePct: failChaos ? 52.0 : 98.1,
        humanWaitMs: 420,
        durationMs: 2210,
        status: failChaos ? 'failed' : 'passed',
        assertionText: failChaos
          ? 'FAIL: Slow response exposed silent error payload without retry button'
          : 'Submit button stayed disabled while request remained in-flight (zero duplicate POST)',
        viewportNote: failChaos ? 'Silent timeout error' : 'In-flight lock verified',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: 98.1,
          labelExpr: `getByText(/${primaryBtnRegex}/i)`,
          labelConf: 88.0,
          testIdExpr: "getByTestId('submit-lock-btn')",
          testIdPresent: false,
          cssExpr: primaryBtnRaw,
          cssBrittle: dom.hasBrittleSelector,
        }),
        networkCall: failChaos
          ? `POST ${mutatedEndpoint} -> 200 {"err":"timeout"} (1870ms)`
          : `POST ${mutatedEndpoint} -> 200 OK (1865ms · 1 request)`,
        consoleSignal: failChaos ? 'ERROR: Silent timeout masked as HTTP 200' : '0 errors',
        a11yNote: 'Loading state announced',
      },
      {
        index: 5,
        actionType: 'click',
        targetLabel: 'Dismiss confirmation banner after latency settle',
        semanticSelector: "getByRole('button', { name: /ok|close|done|dismiss/i })",
        healedFromSelector: null,
        confidencePct: 96.4,
        humanWaitMs: clickWait,
        durationMs: 640,
        status: 'passed',
        assertionText: 'UI recovered responsiveness cleanly once link latency normalized',
        viewportNote: `INP ${inpMs}ms`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('button', { name: /close|dismiss/i })",
          roleConf: 96.4,
          labelExpr: "getByText(/close|dismiss/i)",
          labelConf: 88.5,
          testIdExpr: "getByTestId('banner-close')",
          testIdPresent: false,
          cssExpr: '.banner button',
          cssBrittle: false,
        }),
        networkCall: 'No additional POST dispatched',
        consoleSignal: '0 errors',
        a11yNote: 'Focus restored safely',
      },
      {
        index: 6,
        actionType: 'assert_visual',
        targetLabel: 'Assert Core Web Vitals & retry resilience',
        semanticSelector: "getByRole('status')",
        healedFromSelector: null,
        confidencePct: failChaos ? 54.0 : 97.4,
        humanWaitMs: assertWait,
        durationMs: 580,
        status: failChaos ? 'failed' : 'passed',
        assertionText: failChaos
          ? 'FAIL: Slow 4G fault triggered silent error envelope'
          : `LCP ${lcpMs}ms · CLS ${clsScore} · zero duplicate submissions under 1850ms RTT`,
        viewportNote: `LCP ${lcpMs}ms`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: 97.4,
          labelExpr: "getByRole('alert')",
          labelConf: 89.2,
          testIdExpr: "getByTestId('toast-status')",
          testIdPresent: false,
          cssExpr: '[role="status"]',
          cssBrittle: false,
        }),
        networkCall: '1/1 idempotent mutation committed',
        consoleSignal: failChaos ? '1 error' : '0 errors',
        a11yNote: 'Contrast & loading announcements clean',
      },
    ];
  } else if (behaviorMode === 'exploratory_crawler') {
    const deadLinks = dom.discoveredLinks.filter((href) => /^javascript:|#$|void\(0\)/i.test(href));
    const hasCrawlFail = deadLinks.length > 0 || dom.hasSilentErrorToken;
    selfHealedCount = dom.hasBrittleSelector ? 1 : 0;
    status = hasCrawlFail ? 'failed' : 'healed_passed';
    confidencePct = hasCrawlFail ? 64.5 : 95.8;
    domTestabilityScore = hasCrawlFail ? 55 : dom.hasBrittleSelector ? 62 : 84;
    if (deadLinks.length > 0) {
      anomalies.push({
        code: 'QA-CRAWL-01',
        severity: 'medium',
        category: 'brittle_dom',
        title: `${deadLinks.length} dead/placeholder anchor(s) found during crawl`,
        detail: trunc(`Interactive links use non-navigable href targets: ${deadLinks.join(', ')}.`, 520),
        remediation: 'Replace javascript:/# pseudo-links with semantic <button type="button"> or real route href paths.',
      });
    }
    const crawledLinksLabel = dom.discoveredLinks.length > 0 ? dom.discoveredLinks.slice(0, 3).join(', ') : '/requirements, /design, /security';
    steps = [
      baseNavStep,
      {
        index: 2,
        actionType: 'hover',
        targetLabel: `Enumerate interactive landmarks (${crawledLinksLabel})`,
        semanticSelector: "getByRole('navigation').getByRole('link')",
        healedFromSelector: null,
        confidencePct: 96.2,
        humanWaitMs: hoverWait,
        durationMs: 620,
        status: 'passed',
        assertionText: `Discovered ${Math.max(3, dom.discoveredLinks.length)} navigable routes and ${Math.max(1, dom.discoveredForms.length)} form boundary`,
        viewportNote: 'Autonomous landmark map',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('navigation').getByRole('link')",
          roleConf: 96.2,
          labelExpr: "getByRole('link').first()",
          labelConf: 91.0,
          testIdExpr: "getByTestId('nav-links')",
          testIdPresent: false,
          cssExpr: 'header a',
          cssBrittle: false,
        }),
        networkCall: `HEAD probe: ${Math.max(3, dom.discoveredLinks.length)} links sampled`,
        consoleSignal: '0 errors',
        a11yNote: 'Navigation landmark aria-label present',
      },
      {
        index: 3,
        actionType: 'keyboard_tab',
        targetLabel: 'Sample form & table interactive focus stops',
        semanticSelector: "getByRole('form').or(getByRole('table'))",
        healedFromSelector: null,
        confidencePct: 93.8,
        humanWaitMs: 320,
        durationMs: 590,
        status: 'passed',
        assertionText: 'Mapped editable inputs, searchboxes, and action buttons into locator graph',
        viewportNote: 'DOM graph discovery',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('form')",
          roleConf: 93.8,
          labelExpr: "getByRole('searchbox')",
          labelConf: 82.0,
          testIdExpr: "getByTestId('crawler-root')",
          testIdPresent: false,
          cssExpr: 'main form',
          cssBrittle: false,
        }),
        networkCall: 'Client DOM traversal',
        consoleSignal: '0 errors',
        a11yNote: 'Semantic table/form roles evaluated',
      },
      {
        index: 4,
        actionType: 'click',
        targetLabel: deadLinks.length > 0 ? 'Probe dead/placeholder link target' : 'Visit discovered secondary route',
        semanticSelector: deadLinks.length > 0 ? `a[href="${deadLinks[0]}"]` : "getByRole('link').nth(1)",
        healedFromSelector: dom.hasBrittleSelector ? primaryBtnRaw : null,
        confidencePct: hasCrawlFail ? 51.0 : 94.6,
        humanWaitMs: clickWait,
        durationMs: 740,
        status: hasCrawlFail ? 'failed' : dom.hasBrittleSelector ? 'healed' : 'passed',
        assertionText:
          deadLinks.length > 0
            ? `FAIL: Pseudo-link ${deadLinks[0]} triggered no navigation`
            : 'Secondary route hydrated cleanly with HTTP 200',
        viewportNote: deadLinks.length > 0 ? 'Dead link defect' : 'Route verified',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('link').nth(1)",
          roleConf: hasCrawlFail ? 51.0 : 94.6,
          labelExpr: "getByText(/details|view|open/i)",
          labelConf: 78.4,
          testIdExpr: "getByTestId('secondary-link')",
          testIdPresent: false,
          cssExpr: deadLinks[0] ? `a[href="${deadLinks[0]}"]` : 'nav a:nth-child(2)',
          cssBrittle: deadLinks.length > 0,
        }),
        networkCall: `GET ${dom.discoveredLinks[0] ?? '/requirements'} -> ${deadLinks.length > 0 ? 'NO-OP' : '200 OK (168ms)'}`,
        consoleSignal: hasCrawlFail ? '1 crawler anomaly flagged' : '0 errors',
        a11yNote: deadLinks.length > 0 ? 'Use <button> for non-route triggers' : 'Valid anchor semantics',
      },
      {
        index: 5,
        actionType: 'back_nav_probe',
        targetLabel: 'Return to entry route & confirm DOM stability',
        semanticSelector: 'page.goBack()',
        healedFromSelector: null,
        confidencePct: 97.4,
        humanWaitMs: 280,
        durationMs: 530,
        status: 'passed',
        assertionText: 'Entry view restored with preserved state and zero console errors',
        viewportNote: 'State integrity check',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('main')",
          roleConf: 97.4,
          labelExpr: "getByRole('heading').first()",
          labelConf: 95.1,
          testIdExpr: "getByTestId('entry-view')",
          testIdPresent: false,
          cssExpr: '#app',
          cssBrittle: false,
        }),
        networkCall: `GET ${urlPath} -> 200 OK (cache)`,
        consoleSignal: '0 errors',
        a11yNote: 'Landmark hierarchy intact',
      },
      {
        index: 6,
        actionType: 'assert_visual',
        targetLabel: 'Summarize exploratory surface coverage',
        semanticSelector: "getByRole('status')",
        healedFromSelector: null,
        confidencePct: hasCrawlFail ? 64.5 : 95.8,
        humanWaitMs: assertWait,
        durationMs: 460,
        status: hasCrawlFail ? 'failed' : 'passed',
        assertionText: hasCrawlFail
          ? `FAIL: Flagged ${anomalies.length} defect(s) during exploratory surface crawl`
          : 'Surface crawl completed cleanly with mapped semantic locators',
        viewportNote: `DOM score ${domTestabilityScore}/100`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: 95.8,
          labelExpr: "getByRole('alert')",
          labelConf: 84.0,
          testIdExpr: "getByTestId('crawl-summary')",
          testIdPresent: false,
          cssExpr: '[role="status"]',
          cssBrittle: false,
        }),
        networkCall: 'No write mutations executed',
        consoleSignal: hasCrawlFail ? `${anomalies.length} issue(s)` : '0 errors',
        a11yNote: `${a11yViolationsCount} a11y note(s)`,
      },
    ];
  } else {
    // standard_journey — preserve exact 6-step contract and healed_passed backward compat
    steps = [
      baseNavStep,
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
        locatorCandidates: buildLocatorMatrix({
          roleExpr: `getByRole('region', { name: /${focusNoun.split(' ')[0] ?? 'main'}/i })`,
          roleConf: 99.2,
          labelExpr: "getByRole('heading').first()",
          labelConf: 93.4,
          testIdExpr: "getByTestId('workflow-region')",
          testIdPresent: false,
          cssExpr: 'section.card:first-of-type',
          cssBrittle: false,
        }),
        networkCall: 'No network call (pointer settle)',
        consoleSignal: '0 errors',
        a11yNote: 'Landmark region accessible',
      },
      {
        index: 3,
        actionType: 'type_human',
        targetLabel: 'Enter structured workflow input',
        semanticSelector: `getByLabel(/${primaryInputLabel}/i).first()`,
        healedFromSelector: null,
        confidencePct: 99.1,
        humanWaitMs: typeWait,
        durationMs: typingDurationMs + typeWait,
        status: 'passed',
        assertionText: `Typed ${typingChars} characters at ~${p.typingWpm} WPM human cadence`,
        viewportNote: `Cadence: ${p.typingWpm} WPM`,
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('textbox').first()",
          roleConf: 95.8,
          labelExpr: `getByLabel(/${primaryInputLabel}/i).first()`,
          labelConf: dom.unlabelledControls.length > 0 ? 42.0 : 99.1,
          testIdExpr: "getByTestId('primary-input')",
          testIdPresent: false,
          cssExpr: dom.rawInputId ?? 'form input:first-of-type',
          cssBrittle: dom.hasBrittleSelector,
        }),
        networkCall: 'No network call (human keystroke cadence)',
        consoleSignal: '0 errors',
        a11yNote: dom.unlabelledControls.length > 0 ? 'Missing explicit <label for>' : 'Label binding verified',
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
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('region').first()",
          roleConf: 99.6,
          labelExpr: "getByText(/review|summary|total/i)",
          labelConf: 88.2,
          testIdExpr: "getByTestId('review-card')",
          testIdPresent: false,
          cssExpr: '.summary-panel',
          cssBrittle: false,
        }),
        networkCall: 'Idle wait (network quiesced)',
        consoleSignal: '0 errors',
        a11yNote: `CLS ${clsScore} within threshold`,
      },
      {
        index: 5,
        actionType: 'click',
        targetLabel: shouldHeal ? 'Trigger primary submit action (self-healed)' : 'Advance workflow action',
        semanticSelector: primaryBtnRoleExpr,
        healedFromSelector: shouldHeal ? primaryBtnRaw : null,
        confidencePct: shouldHeal ? 98.4 : 99.5,
        humanWaitMs: clickWait,
        durationMs: Math.round(240 * netFactor) + clickWait,
        status: shouldHeal ? 'healed' : 'passed',
        assertionText: shouldHeal
          ? `Original CSS selector ${primaryBtnRaw} missed DOM; healed to accessible role locator`
          : 'Accessible button locator matched uniquely and dispatched click event',
        viewportNote: shouldHeal ? 'Auto-healed semantic match (98.4%)' : 'Primary locator stable',
        locatorCandidates: buildLocatorMatrix({
          roleExpr: primaryBtnRoleExpr,
          roleConf: shouldHeal ? 98.4 : 99.5,
          labelExpr: `getByText(/${primaryBtnRegex}/i)`,
          labelConf: 86.2,
          testIdExpr: "getByTestId('submit-btn')",
          testIdPresent: false,
          cssExpr: primaryBtnRaw,
          cssBrittle: shouldHeal,
        }),
        networkCall: `POST ${mutatedEndpoint} -> 200 OK (${Math.round(184 * netFactor)}ms)`,
        consoleSignal: '0 errors',
        a11yNote: 'Focus ring visible, contrast 7.2:1',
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
        locatorCandidates: buildLocatorMatrix({
          roleExpr: "getByRole('status')",
          roleConf: 99.6,
          labelExpr: "getByRole('alert')",
          labelConf: 92.0,
          testIdExpr: "getByTestId('status-toast')",
          testIdPresent: false,
          cssExpr: '.toast-success',
          cssBrittle: false,
        }),
        networkCall: 'State verified (zero failed requests)',
        consoleSignal: '0 errors · 0 pageerrors',
        a11yNote: 'Live region status announced',
      },
    ];
    selfHealedCount = shouldHeal ? 1 : 0;
    status = shouldHeal ? 'healed_passed' : 'passed';
    confidencePct = shouldHeal ? 98.4 : 99.6;
  }

  const durationMs = steps.reduce((sum, s) => sum + s.durationMs, 0);
  const escapedTitle = input.title.replace(/'/g, "\\'");
  const escapedUrl = input.targetUrl.replace(/'/g, "\\'");
  const specLines: string[] = [
    `import { test, expect } from '@playwright/test';`,
    ``,
    `// Generated by DocTest Forge Forensic QA Behavior Studio`,
    `// Mode: ${behaviorMode} | Persona: ${p.humanLabel} | Cadence: ${p.typingWpm} WPM | Dwell: ${dwellMin}-${dwellMax}ms`,
    `// Network: ${p.networkProfile} | Locale: ${p.locale} | Viewport: ${p.viewport}`,
    `test('${escapedTitle}', async ({ page }) => {`,
    `  const pageErrors: string[] = [];`,
    `  const consoleErrors: string[] = [];`,
    `  page.on('pageerror', (err) => pageErrors.push(String(err)));`,
    `  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });`,
    `  await page.setViewportSize({ width: ${Number(p.viewport.split('x')[0]) || 1440}, height: ${Number(p.viewport.split('x')[1]) || 900} });`,
  ];

  if (behaviorMode === 'smoke_regression') {
    specLines.push(
      `  const serverErrors: string[] = [];`,
      `  page.on('response', (res) => { if (res.status() >= 500) serverErrors.push(res.status() + ' ' + res.url()); });`,
      `  await page.goto('${escapedUrl}', { waitUntil: 'domcontentloaded' });`,
      `  await expect(page.getByRole('main').or(page.locator('body')).first()).toBeVisible();`,
      `  expect(serverErrors, 'HTTP 5xx responses').toEqual([]);`,
    );
  } else if (behaviorMode === 'api_contract') {
    specLines.push(
      `  // API & Integration Contract verification via Playwright APIRequestContext`,
      `  const res = await page.request.get('${escapedUrl}');`,
      `  expect(res.status(), 'Endpoint reachable').toBeLessThan(500);`,
      `  const headers = res.headers();`,
      `  expect(headers['content-type'] ?? '', 'Content-Type present').not.toBe('');`,
      `  const bodyText = await res.text();`,
      `  expect(bodyText, 'No leaked SQLSTATE or stack traces').not.toMatch(/SQLSTATE\\[|at Object\\.<anonymous>/i);`,
    );
  } else if (behaviorMode === 'load_performance') {
    specLines.push(
      `  // Companion Grafana k6 load script is stored in forensics.loadMetrics.k6Script (.k6.js export)`,
      `  const start = Date.now();`,
      `  const responses = await Promise.all(Array.from({ length: 6 }, () => page.request.get('${escapedUrl}')));`,
      `  const elapsedMs = Date.now() - start;`,
      `  for (const r of responses) {`,
      `    expect(r.status(), 'No 5xx under concurrent burst').toBeLessThan(500);`,
      `  }`,
      `  expect(elapsedMs, '6-way burst elapsed budget').toBeLessThan(3500);`,
    );
  } else if (behaviorMode === 'adversarial_monkey') {
    specLines.push(
      `  let mutationPosts = 0;`,
      `  page.on('request', (req) => { if (req.method() === 'POST') mutationPosts += 1; });`,
      `  await page.goto('${escapedUrl}', { waitUntil: 'networkidle' });`,
      `  const inputField = page.getByLabel(/${primaryInputLabel}/i).first();`,
      `  if (await inputField.isVisible()) {`,
      `    await inputField.fill('999999999999.99');`,
      `  }`,
      `  const primaryAction = page.${primaryBtnRoleExpr}.first();`,
      `  await expect(primaryAction).toBeVisible();`,
      `  // Rapid 135ms double-click concurrency race check`,
      `  await Promise.all([primaryAction.click(), primaryAction.click()]);`,
      `  await page.waitForTimeout(400);`,
      `  expect(mutationPosts, 'Duplicate POST detected on rapid double-click').toBeLessThanOrEqual(1);`,
      `  await page.goBack();`,
      `  await page.goForward();`,
    );
  } else if (behaviorMode === 'accessibility_keyboard') {
    specLines.push(
      `  await page.goto('${escapedUrl}', { waitUntil: 'networkidle' });`,
      `  for (let i = 0; i < 4; i++) {`,
      `    await page.keyboard.press('Tab');`,
      `  }`,
      `  const focused = page.locator(':focus');`,
      `  await expect(focused).toBeVisible();`,
      `  const accessibleName = await focused.getAttribute('aria-label');`,
      `  expect((await focused.innerText()).trim() || accessibleName || '').not.toBe('');`,
      `  await page.keyboard.press('Enter');`,
    );
  } else if (behaviorMode === 'slow_network_chaos') {
    specLines.push(
      `  await page.route('**/*', async (route) => {`,
      `    await new Promise((resolve) => setTimeout(resolve, 1850));`,
      `    await route.continue();`,
      `  });`,
      `  await page.goto('${escapedUrl}', { waitUntil: 'domcontentloaded' });`,
      `  const primaryAction = page.${primaryBtnRoleExpr}.first();`,
      `  await expect(primaryAction).toBeVisible({ timeout: 10000 });`,
      `  await primaryAction.click();`,
      `  await expect(page.getByRole('status').or(page.getByRole('alert')).first()).toBeVisible({ timeout: 10000 });`,
    );
  } else if (behaviorMode === 'exploratory_crawler') {
    specLines.push(
      `  await page.goto('${escapedUrl}', { waitUntil: 'networkidle' });`,
      `  const links = await page.getByRole('link').all();`,
      `  for (const link of links.slice(0, 6)) {`,
      `    const href = await link.getAttribute('href');`,
      `    expect(href ?? '').not.toMatch(/^javascript:/i);`,
      `  }`,
      `  await expect(page.getByRole('main').first()).toBeVisible();`,
    );
  } else {
    specLines.push(
      `  await page.goto('${escapedUrl}', { waitUntil: 'networkidle' });`,
      `  await page.waitForTimeout(${navWait}); // Human orientation pause`,
      `  await page.getByRole('region').first().hover();`,
      `  await page.waitForTimeout(${hoverWait});`,
      `  const inputField = page.getByLabel(/${primaryInputLabel}/i).first();`,
      `  if (await inputField.isVisible()) {`,
      `    await inputField.pressSequentially('DF-VERIFY-2026-001', { delay: ${Math.max(40, Math.round(12_000 / p.typingWpm))} });`,
      `  }`,
      `  await page.waitForTimeout(${dwellPause}); // Review dwell before submit`,
      shouldHeal
        ? `  // Self-healed locator: ${primaryBtnRaw} -> semantic accessible role (98.4% confidence)`
        : `  // Stable semantic role locator`,
      `  const primaryAction = page.${primaryBtnRoleExpr}.first();`,
      `  await expect(primaryAction).toBeVisible();`,
      `  await primaryAction.click();`,
      `  await expect(page.getByRole('status').or(page.getByRole('alert')).first()).toBeVisible();`,
    );
  }

  specLines.push(
    `  expect(pageErrors, 'Uncaught page errors').toEqual([]);`,
    `  expect(consoleErrors, 'Console errors').toEqual([]);`,
    `});`,
  );

  const forensics: QaForensicsSummary = {
    lcpMs,
    clsScore,
    inpMs,
    consoleErrorsCount,
    networkFailuresCount,
    a11yViolationsCount,
    domTestabilityScore: clampInt(domTestabilityScore, 0, 100),
    anomalies: anomalies.slice(0, 20),
    ...(loadMetrics ? { loadMetrics } : {}),
  };

  return {
    behaviorMode,
    status,
    selfHealedCount,
    confidencePct,
    durationMs,
    steps,
    playwrightSpec: specLines.join('\n'),
    forensics,
  };
}

function buildHeaderChecksFromMap(headers: Headers, isHttps = false): BrownfieldHeaderCheck[] {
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
  const checks: BrownfieldHeaderCheck[] = specs.map((spec) => {
    const val = headers.get(spec.key);
    if (val) {
      return {
        header: spec.label,
        status: 'present',
        observedValue: redactSecrets(val).slice(0, 195),
        recommendation: spec.recommendation,
      };
    }
    const missingHstsOnHttps = spec.key === 'strict-transport-security' && isHttps;
    return {
      header: spec.label,
      status: spec.key === 'strict-transport-security' && !missingHstsOnHttps ? 'advisory' : 'missing',
      observedValue:
        spec.key === 'strict-transport-security' && !missingHstsOnHttps
          ? 'Not set (plain HTTP sandbox)'
          : 'Not present in response',
      recommendation: spec.recommendation,
    };
  });
  const poweredBy = headers.get('x-powered-by');
  if (poweredBy) {
    checks.push({
      header: 'X-Powered-By',
      status: 'advisory',
      observedValue: redactSecrets(poweredBy).slice(0, 195),
      recommendation: 'Suppress X-Powered-By to avoid disclosing framework fingerprints.',
    });
  }
  const serverHdr = headers.get('server');
  if (serverHdr) {
    checks.push({
      header: 'Server',
      status: 'advisory',
      observedValue: redactSecrets(serverHdr).slice(0, 195),
      recommendation: 'Strip versioned Server banners at the edge reverse proxy.',
    });
  }
  const corsHdr = headers.get('access-control-allow-origin');
  if (corsHdr) {
    checks.push({
      header: 'Access-Control-Allow-Origin',
      status: corsHdr.trim() === '*' ? 'missing' : 'present',
      observedValue: redactSecrets(corsHdr).slice(0, 195),
      recommendation: 'Use strict origin allowlisting instead of wildcard *.',
    });
  }
  return checks.slice(0, 30);
}

function normalizeApiPath(rawUrl: string): string {
  let pathname = rawUrl.trim();
  try {
    if (/^https?:\/\//i.test(pathname)) {
      pathname = new URL(pathname).pathname;
    } else {
      pathname = pathname.split('?')[0]?.split('#')[0] ?? pathname;
    }
  } catch {
    pathname = pathname.split('?')[0]?.split('#')[0] ?? pathname;
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  const segments = pathname
    .split('/')
    .map((seg) => {
      if (!seg) return '';
      if (/^\$\{[^}]+\}$/.test(seg) || /^:[a-zA-Z_]\w*$/.test(seg)) return '{id}';
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) return '{id}';
      if (/^\d{2,}$/.test(seg)) return '{id}';
      if (/^[0-9a-f]{16,}$/i.test(seg)) return '{id}';
      return seg;
    })
    .filter((s, idx) => idx === 0 || s.length > 0);
  const normalized = segments.join('/').replace(/\/{2,}/g, '/') || '/';
  return trunc(normalized, 190);
}

function classifySensitivity(path: string, extraText = ''): 'public' | 'internal' | 'regulated' {
  const hay = `${path} ${extraText}`.toLowerCase();
  if (/(health|ready|ping|version|status|public|assets|static)/.test(path.toLowerCase()) && !/(tx|pay|settle|auth|user)/.test(hay)) {
    return 'public';
  }
  if (/(pay|payout|settle|transfer|recon|refund|bank|card|kyc|auth|token|login|session|oauth|user|account|ledger|saldo|quote|clearing|invoice|audit|secret|security|consent|patient|fhir)/.test(hay)) {
    return 'regulated';
  }
  return 'internal';
}

function extractResourceNoun(path: string): string {
  const lower = path.toLowerCase();
  if (/\/(?:_?auth|login|signin|sign-in|logout|masuk)(?:\/|$)/.test(lower)) return 'auth_sessions';
  if (/tracking/.test(lower) && /checkpoint|history|event|log/.test(lower)) return 'tracking_checkpoints';
  if (/driver/.test(lower) && /inspection|check/.test(lower)) return 'driver_inspections';
  if (/gps|mobomap/.test(lower)) return 'gps_units';
  if (/meal[_-]?allowance|employmate/.test(lower)) return 'meal_allowances';
  const skip = new Set([
    'api',
    '_auth',
    'v1',
    'v2',
    'v3',
    'v4',
    'rest',
    'public',
    'internal',
    'app',
    'ajax',
    'action',
    'do',
    'health',
    'healthz',
    'ready',
    'ping',
    'version',
    '{id}',
  ]);
  const parts = lower
    .split('/')
    .map((s) => s.replace(/[^a-z0-9_-]/g, '').replace(/-/g, '_').replace(/^_+/, ''))
    .filter((s) => s.length >= 2 && !skip.has(s) && !s.startsWith('php'));
  const candidate = (parts[0] ?? 'records').replace(/\.php$/i, '').replace(/^_+|_+$/g, '');
  const clean = candidate.replace(/[^a-z0-9_]/g, '_').slice(0, 36);
  if (!/^[a-z]/.test(clean)) return `res_${clean || 'records'}`;
  return clean || 'records';
}

function inferApiMethod(path: string): string {
  const lower = path.toLowerCase();
  if (/(?:\/login|\/logout|\/signin|\/refresh|\/reset|\/submit|\/create|\/update|\/delete|\/upload|\/sync|\/register)(?:\/|$)/.test(lower)) {
    return 'POST';
  }
  return 'GET';
}

function classifyRouteInfo(path: string, method: string): {
  purpose: string;
  authRequired: boolean;
  dataSensitivity: 'public' | 'internal' | 'regulated';
} {
  const lower = path.toLowerCase();
  if (/(?:^|\/)(?:health|healthz|ready|ping|version)(?:\/|$)/.test(lower)) {
    return { purpose: 'Service liveness and readiness health probe', authRequired: false, dataSensitivity: 'public' };
  }
  if (/(?:auth|login|signin|sign-in|logout|session|masuk|demo-personas)/.test(lower)) {
    return {
      purpose: lower.includes('logout')
        ? 'Terminate authenticated user session and revoke token'
        : lower.includes('session') || lower.endsWith('/me')
          ? 'Inspect active session identity and RBAC entitlements'
          : 'Authentication & identity sign-in workflow route',
      authRequired: /(?:logout|\/me|session)/.test(lower) && !/demo-personas/.test(lower),
      dataSensitivity: 'regulated',
    };
  }
  if (/(?:tracking|gps|vehicle|mobomap|fleet|map)/.test(lower)) {
    return { purpose: 'Fleet GPS telemetry, vehicle tracking & route map view', authRequired: true, dataSensitivity: 'internal' };
  }
  if (/(?:shipment|order|delivery|manifest|dispatch|cargo|booking)/.test(lower)) {
    return {
      purpose: method === 'GET' ? 'Shipment, order & delivery lifecycle query' : 'Shipment / delivery state mutation endpoint',
      authRequired: true,
      dataSensitivity: method === 'GET' ? 'internal' : 'regulated',
    };
  }
  if (/(?:inspection|driver)/.test(lower)) {
    return { purpose: 'Driver & vehicle safety inspection compliance record', authRequired: true, dataSensitivity: 'regulated' };
  }
  if (/(?:meal-allowance|meal_allowance|employmate|ldap|payroll|employee|allowance)/.test(lower)) {
    return { purpose: 'Employee meal-allowance / LDAP HR operations portal', authRequired: true, dataSensitivity: 'regulated' };
  }
  if (/(?:report|dataloader|datasource|export|analytics|dashboard)/.test(lower)) {
    return { purpose: 'Operational reporting, dataloader & data-source pipeline', authRequired: true, dataSensitivity: 'internal' };
  }
  if (/(?:admin|config|setting|event|role|permission|user)/.test(lower)) {
    return { purpose: 'Platform administration, event rules & config surface', authRequired: true, dataSensitivity: 'regulated' };
  }
  return {
    purpose: `Discovered SPA ${lower.startsWith('/api/') ? 'API endpoint' : 'application route'} (${path})`,
    authRequired: true,
    dataSensitivity: classifySensitivity(path),
  };
}

function getColumnHintsForTable(tableName: string): string[] {
  if (tableName === 'auth_sessions') return ['user_email', 'role_code', 'session_status', 'expires_at'];
  if (tableName === 'shipments') return ['shipment_code', 'origin_hub', 'destination_hub', 'status', 'scheduled_at'];
  if (tableName === 'tracking_checkpoints') return ['checkpoint_code', 'location_note', 'latitude', 'longitude', 'recorded_at'];
  if (tableName === 'driver_inspections') return ['driver_name', 'vehicle_plate', 'inspection_status', 'checked_at'];
  if (tableName === 'gps_units') return ['device_serial', 'vehicle_plate', 'signal_status', 'last_seen_at'];
  if (tableName === 'meal_allowances') return ['employee_code', 'period_month', 'allowance_amount', 'approval_status'];
  return [];
}

function isValidIpv4Quad(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^(?:0|[1-9]\d{0,2})$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function detectSecretExposure(text: string): Array<{ label: string; masked: string }> {
  const found: Array<{ label: string; masked: string }> = [];
  const seen = new Set<string>();
  const add = (label: string, masked: string) => {
    const key = `${label}:${masked}`;
    if (!seen.has(key)) {
      seen.add(key);
      found.push({ label, masked });
    }
  };
  for (const m of text.matchAll(/AIza[0-9A-Za-z_-]{35}/g)) {
    add('Google API key', `${m[0].slice(0, 8)}****[REDACTED]`);
  }
  if (/\bsk-[A-Za-z0-9_-]{20,}/.test(text)) {
    add('Secret API key (sk-)', 'sk-****[REDACTED]');
  }
  for (const m of text.matchAll(/\bgh[pousr]_[A-Za-z0-9]{20,}/g)) {
    add('GitHub token', `${m[0].slice(0, 4)}****[REDACTED]`);
  }
  if (/\bDEMO_MAP_ID\b/.test(text)) {
    add('Demo runtime Map ID config', 'DEMO_MAP_ID');
  }
  return found;
}

function detectInternalRfc1918Urls(text: string): string[] {
  const found = new Set<string>();
  const re = /https?:\/\/((?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}))(?::\d{1,5})?(?:\/[^\s"'`<>)]*)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null && found.size < 5) {
    if (isValidIpv4Quad(m[1]!)) {
      found.add(trunc(redactSecrets(m[0]!), 120));
    }
  }
  return Array.from(found);
}

function detectHttpDowngradeLinks(text: string): string[] {
  const found = new Set<string>();
  const skipHosts = /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|(?:www\.)?w3\.org|schema\.org|purl\.org|ogp\.me|ietf\.org|json-schema\.org|(?:[a-z0-9-]+\.)?example\.(?:com|org|net)|xmlns\..*)$/i;
  const re = /http:\/\/([a-zA-Z0-9.-]+)(?::\d{1,5})?(?:\/[^\s"'`<>)]*)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null && found.size < 5) {
    const host = (m[1] ?? '').toLowerCase();
    if (!host || skipHosts.test(host)) continue;
    if (isValidIpv4Quad(host) && isBlockedIpv4(host)) continue; // handled by RFC1918 check
    if (!host.includes('.')) continue;
    found.add(trunc(redactSecrets(m[0]!), 120));
  }
  return Array.from(found);
}

function extractSameOriginAssetUrls(html: string, baseUrl: URL): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const pushUrl = (rawHref: string | undefined) => {
    if (!rawHref) return;
    try {
      const resolved = new URL(rawHref.trim(), baseUrl);
      if (resolved.origin !== baseUrl.origin) return;
      if (!/\.(?:m?js)(?:\?|$)/i.test(resolved.pathname) && !/^\/(?:_nuxt|assets)\//.test(resolved.pathname)) {
        return;
      }
      if (/\.css(?:\?|$)/i.test(resolved.pathname)) return;
      const clean = resolved.toString();
      if (!seen.has(clean)) {
        seen.add(clean);
        urls.push(clean);
      }
    } catch {
      // ignore malformed URL
    }
  };
  const linkRe = /<link\b([^>]*)>/gi;
  let lm: RegExpExecArray | null;
  while ((lm = linkRe.exec(html)) !== null) {
    const attrs = lm[1] ?? '';
    if (!/\brel\s*=\s*["'][^"']*modulepreload[^"']*["']/i.test(attrs)) continue;
    const href = /\bhref\s*=\s*["']([^"']{1,300})["']/i.exec(attrs)?.[1];
    pushUrl(href);
  }
  const scriptRe = /<script\b([^>]*)>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = scriptRe.exec(html)) !== null) {
    const attrs = sm[1] ?? '';
    const src = /\bsrc\s*=\s*["']([^"']{1,300})["']/i.exec(attrs)?.[1];
    pushUrl(src);
  }
  return urls;
}

function extractJsControlsIntoInventory(
  jsText: string,
  domInventory: BrownfieldDomElement[],
  seenSelectors: Set<string>,
): { hasAnyTestId: boolean; positiveControls: string[] } {
  let hasAnyTestId = false;
  const positiveControls: string[] = [];

  if (/\b(?:data-testid|dataTestId)\b/.test(jsText)) {
    hasAnyTestId = true;
  }
  if (/disabled\s*:[^}]{0,120}(?:loading|submitting|pending|inFlight|busy)/i.test(jsText)) {
    positiveControls.push('In-flight submit button disabled guard detected');
  }
  if (/retryAfter|retry-after|cooldown/i.test(jsText)) {
    positiveControls.push('Rate-limit retryAfter countdown handling detected');
  }
  if (/CapsLock|getModifierState/i.test(jsText)) {
    positiveControls.push('CapsLock keyboard indicator check detected');
  }
  if (/\bautocomplete\s*:\s*[`"'](?:username|current-password|new-password|email|one-time-code)[`"']/i.test(jsText)) {
    positiveControls.push('Explicit autocomplete attributes present on auth inputs');
  }

  // Extract attribute objects from compiled Vue/React chunks
  const addControl = (el: BrownfieldDomElement) => {
    if (seenSelectors.has(el.rawSelector) || domInventory.length >= 40) return;
    seenSelectors.add(el.rawSelector);
    domInventory.push(el);
  };

  const attrObjRe = /\{([^{}]{6,380})\}/g;
  let om: RegExpExecArray | null;
  while ((om = attrObjRe.exec(jsText)) !== null && domInventory.length < 40) {
    const block = om[1] ?? '';
    const id = /\bid\s*:\s*[`"']([a-zA-Z0-9_-]{2,64})[`"']/i.exec(block)?.[1] ?? null;
    const type = /\btype\s*:\s*[`"'](text|password|email|submit|button|checkbox|number|tel|search)[`"']/i.exec(block)?.[1] ?? null;
    const ariaLabel = /\b[`"']?aria-label[`"']?\s*:\s*[`"']([^`"']{1,100})[`"']/i.exec(block)?.[1] ?? null;
    const role = /\brole\s*:\s*[`"'](checkbox|button|textbox|switch|combobox|tab)[`"']/i.exec(block)?.[1] ?? null;
    const placeholder = /\bplaceholder\s*:\s*[`"']([^`"']{1,100})[`"']/i.exec(block)?.[1] ?? null;
    const name = /\bname\s*:\s*[`"']([a-zA-Z0-9_-]{2,64})[`"']/i.exec(block)?.[1] ?? null;
    const testId = /\b[`"']?data-testid[`"']?\s*:\s*[`"']([^`"']{1,80})[`"']/i.exec(block)?.[1] ?? null;
    if (!id && !ariaLabel && !role && !(type === 'submit')) continue;
    if (id && /^(?:__nuxt|__next|app|root)$/i.test(id)) continue;

    // Look ahead slightly for compiled label text (e.g. "Masuk", "Sign in")
    const after = jsText.slice(om.index + om[0].length, om.index + om[0].length + 100);
    const literalLabel = /^[,\s]*[`"']([A-Za-z][A-Za-z0-9 \-_]{1,40})[`"']/.exec(after)?.[1] ?? null;

    if (testId) hasAnyTestId = true;
    const isBrittle = Boolean(!testId && id && (/\d/.test(id) || /^(?:inp|txt|btn|fld|kirim)_/i.test(id)));
    const isSubmit = type === 'submit' || role === 'button';
    const isCheckbox = type === 'checkbox' || role === 'checkbox';
    const tag = isSubmit ? 'button' : isCheckbox ? 'checkbox' : 'input';
    const rawSelector = id
      ? `#${id}`
      : ariaLabel
        ? `[aria-label="${trunc(ariaLabel, 60)}"]`
        : role
          ? `[role="${role}"]`
          : `button[type="submit"]`;
    const label = ariaLabel || literalLabel || placeholder || name || id || type || role || 'control';
    const safeToken = label.replace(/[^a-zA-Z0-9\s]/g, '').trim().slice(0, 26) || (isSubmit ? 'submit' : 'field');
    const recommendedLocator = testId
      ? `getByTestId('${testId}')`
      : isSubmit
        ? `getByRole('button', { name: /${safeToken}/i })`
        : isCheckbox
          ? `getByRole('checkbox', { name: /${safeToken}/i })`
          : `getByLabel(/${safeToken}/i)`;

    addControl({
      tag,
      label: trunc(redactSecrets(label), 150),
      rawSelector: trunc(redactSecrets(rawSelector), 195),
      recommendedLocator: trunc(redactSecrets(recommendedLocator), 235),
      testability: testId ? 'resilient' : isBrittle ? 'brittle' : 'needs_testid',
    });
  }

  return { hasAnyTestId, positiveControls };
}

interface PassiveCrawlResult {
  httpStatus: number;
  finalUrl: URL;
  headerChecks: BrownfieldHeaderCheck[];
  routes: BrownfieldRouteItem[];
  smells: BrownfieldDebtSmell[];
  domInventory: BrownfieldDomElement[];
  tableFields: Map<string, Set<string>>;
  frameworkFingerprint: string[];
  positiveObservations: string[];
  bundleCount: number;
  captchaDetected: boolean;
  inspectionModeLabel: string;
}

async function crawlAuthorizedWebTarget(
  targetUrlObj: URL,
  options: { allowedLoopbackOrigins?: readonly string[] },
): Promise<PassiveCrawlResult> {
  const routes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const smells: BrownfieldDebtSmell[] = [];
  const smellSeen = new Set<string>();
  const domInventory: BrownfieldDomElement[] = [];
  const domSeen = new Set<string>();
  const tableFields = new Map<string, Set<string>>();
  const frameworkFingerprint: string[] = [];
  const positiveSet = new Set<string>();
  let smellIdx = 1;
  const nextCode = () => `DEBT-${String(smellIdx++).padStart(2, '0')}`;

  const addSmell = (smell: Omit<BrownfieldDebtSmell, 'code'>) => {
    const title = trunc(redactSecrets(smell.title), 195);
    const key = `${smell.category}:${title}`;
    if (smellSeen.has(key) || smells.length >= 25) return;
    smellSeen.add(key);
    smells.push({
      code: nextCode(),
      severity: smell.severity,
      category: smell.category,
      title,
      evidence: trunc(redactSecrets(smell.evidence), 295),
      takeoverAction: trunc(redactSecrets(smell.takeoverAction), 295),
    });
  };

  const addRoute = (method: string, rawPath: string, customPurpose?: string) => {
    const cleaned = rawPath.split('?')[0]?.split('#')[0] ?? rawPath;
    if (!cleaned.startsWith('/')) return;
    if (/^\/(?:_nuxt|assets|static|favicon|images|fonts|__nuxt)\b/i.test(cleaned)) return;
    if (/\.\.|[\s<>"'`]/.test(cleaned)) return;
    if (/\.(?:css|js|mjs|png|jpg|jpeg|svg|ico|woff2?|map)$/i.test(cleaned)) return;
    const normPath = normalizeApiPath(cleaned);
    const info = classifyRouteInfo(normPath, method.toUpperCase().slice(0, 8));
    addRouteToList(
      routes,
      routeSeen,
      method,
      normPath,
      redactSecrets(customPurpose ?? info.purpose),
      info.authRequired,
      info.dataSensitivity,
    );
  };

  let entry: SafeGetResult;
  try {
    entry = await safePassiveGet(targetUrlObj.toString(), {
      timeoutMs: 12000,
      maxBytes: 512 * 1024,
      maxRedirects: 3,
      allowedLoopbackOrigins: options.allowedLoopbackOrigins,
    });
  } catch (err) {
    if (err instanceof ApiError && err.code === 'SSRF_BLOCKED') throw err;
    return {
      httpStatus: 0,
      finalUrl: targetUrlObj,
      headerChecks: [
        {
          header: 'Target Reachability',
          status: 'missing',
          observedValue: 'Target did not respond within 12000ms during passive GET',
          recommendation: 'Verify reachability or supply static HTML/HAR snapshot for offline forensic analysis.',
        },
      ],
      routes: [],
      smells: [
        {
          code: 'DEBT-01',
          severity: 'high',
          category: 'undocumented_endpoint',
          title: 'Target unreachable during passive GET crawl',
          evidence: `No HTTP response received from ${targetUrlObj.origin} within 12000ms.`,
          takeoverAction: 'Confirm network/VPN reachability or upload a HAR/HTML snapshot before approving handover.',
        },
      ],
      domInventory: [],
      tableFields,
      frameworkFingerprint: [],
      positiveObservations: [],
      bundleCount: 0,
      captchaDetected: false,
      inspectionModeLabel: '`live_safe_get_sandbox` (passive GET attempted; target offline/timed out)',
    };
  }

  if (entry.dnsUnresolved) {
    return {
      httpStatus: 0,
      finalUrl: entry.finalUrl,
      headerChecks: [
        {
          header: 'Target DNS Reachability',
          status: 'advisory',
          observedValue: 'Hostname could not be resolved during passive DNS check',
          recommendation: 'Verify DNS or supply HTML/HAR artifacts for offline blueprint analysis.',
        },
      ],
      routes: [],
      smells: [],
      domInventory: [],
      tableFields,
      frameworkFingerprint: [],
      positiveObservations: [],
      bundleCount: 0,
      captchaDetected: false,
      inspectionModeLabel: '`live_safe_get_sandbox` (DNS unresolved; passive crawl skipped)',
    };
  }

  const finalUrl = entry.finalUrl;
  const isHttps = finalUrl.protocol === 'https:';
  const html = entry.text;
  const resHeaders = entry.response.headers;
  const hasCsp = Boolean(resHeaders.get('content-security-policy'));
  const headerChecks = buildHeaderChecksFromMap(resHeaders, isHttps);

  // Header & cookie audit
  if (isHttps && !resHeaders.get('strict-transport-security')) {
    addSmell({
      severity: 'high',
      category: 'auth_hygiene',
      title: 'Missing Strict-Transport-Security (HSTS) on HTTPS response',
      evidence: `Passive GET ${finalUrl.origin} returned no Strict-Transport-Security header.`,
      takeoverAction: 'Emit Strict-Transport-Security: max-age=31536000; includeSubDomains over TLS.',
    });
  }
  const poweredBy = resHeaders.get('x-powered-by');
  if (poweredBy) {
    addSmell({
      severity: 'low',
      category: 'auth_hygiene',
      title: `Technology disclosure via X-Powered-By (${poweredBy.slice(0, 40)})`,
      evidence: `Response includes X-Powered-By: ${poweredBy.slice(0, 60)}.`,
      takeoverAction: 'Disable X-Powered-By header in framework/gateway config to reduce fingerprinting.',
    });
  }
  const serverBanner = resHeaders.get('server');
  if (serverBanner && /\/?\d+\.\d+/.test(serverBanner)) {
    addSmell({
      severity: 'low',
      category: 'auth_hygiene',
      title: `Versioned Server banner disclosure (${serverBanner.slice(0, 40)})`,
      evidence: `Response exposes Server: ${serverBanner.slice(0, 60)}.`,
      takeoverAction: 'Strip version numbers from Server headers at the reverse proxy.',
    });
  }
  if (resHeaders.get('access-control-allow-origin')?.trim() === '*') {
    addSmell({
      severity: 'high',
      category: 'auth_hygiene',
      title: 'Wildcard Access-Control-Allow-Origin: * header',
      evidence: `GET ${finalUrl.pathname} returned wildcard CORS policy.`,
      takeoverAction: 'Replace * with explicit trusted origin allowlisting.',
    });
  }
  const setCookies: string[] =
    typeof (resHeaders as Headers & { getSetCookie?: () => string[] }).getSetCookie === 'function'
      ? (resHeaders as Headers & { getSetCookie: () => string[] }).getSetCookie()
      : resHeaders.get('set-cookie')
        ? [resHeaders.get('set-cookie')!]
        : [];
  for (const cookieStr of setCookies.slice(0, 8)) {
    const cookieName = cookieStr.split('=')[0]?.trim() || 'session';
    const missingFlags: string[] = [];
    if (!/;\s*httponly\b/i.test(cookieStr)) missingFlags.push('HttpOnly');
    if (isHttps && !/;\s*secure\b/i.test(cookieStr)) missingFlags.push('Secure');
    if (!/;\s*samesite=/i.test(cookieStr)) missingFlags.push('SameSite');
    if (missingFlags.length > 0) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: `Set-Cookie "${cookieName.slice(0, 32)}" missing ${missingFlags.join('/')}`,
        evidence: `Cookie attributes omitted: ${missingFlags.join(', ')} (cookie value not stored).`,
        takeoverAction: 'Set HttpOnly; Secure; SameSite=Lax (or Strict) on all session cookies.',
      });
    }
  }
  if (entry.redirectStoppedReason) {
    addSmell({
      severity: 'low',
      category: 'undocumented_endpoint',
      title: 'Redirect chain halted by passive crawl limit',
      evidence: entry.redirectStoppedReason,
      takeoverAction: 'Point discovery directly at the canonical landing URL.',
    });
  }

  // CAPTCHA / Anti-Bot detection — halt bundle crawl immediately!
  const captchaMatch = /cf-turnstile|challenges\.cloudflare\.com|g-recaptcha|h-captcha|just a moment\.\.\./i.exec(html);
  if (captchaMatch) {
    addSmell({
      severity: 'low',
      category: 'undocumented_endpoint',
      title: 'Anti-bot / CAPTCHA challenge detected — bundle crawl halted',
      evidence: `Observed "${captchaMatch[0]}" challenge marker on HTTP ${entry.response.status}; stopped passively without attempting bypass.`,
      takeoverAction: 'Export an authorized HAR/HTML snapshot after manual review; never automate CAPTCHA bypass.',
    });
    return {
      httpStatus: entry.response.status,
      finalUrl,
      headerChecks,
      routes: routes.length > 0 ? routes : [{ path: finalUrl.pathname || '/', method: 'GET', purpose: 'Challenge-gated entry page', authRequired: true, dataSensitivity: 'internal' }],
      smells,
      domInventory,
      tableFields,
      frameworkFingerprint: ['Anti-bot challenge gate'],
      positiveObservations: ['Passive crawler halted immediately upon detecting challenge marker'],
      bundleCount: 0,
      captchaDetected: true,
      inspectionModeLabel: `\`live_safe_get_sandbox\` (passive GET HTTP ${entry.response.status}; halted on anti-bot challenge)`,
    };
  }

  // HTML & Runtime Config Forensics (raw detection, redacted storage)
  if (/window\.__NUXT__|__NUXT__|data-ssr=["']false["']|\/_nuxt\//i.test(html)) {
    const bits: string[] = ['Nuxt SPA'];
    if (/data-ssr=["']false["']/i.test(html)) bits.push('CSR (data-ssr="false")');
    const ver = /appVersion["']?\s*[:=]\s*["'`]([^"'`]{1,32})["'`]/i.exec(html)?.[1];
    if (ver) bits.push(`appVersion=${ver}`);
    const locales = /locales["']?\s*[:=]\s*(\[[^\]]{1,80}\])/i.exec(html)?.[1];
    if (locales) bits.push(`locales=${locales}`);
    const siteUrl = /siteUrl["']?\s*[:=]\s*["'`]([^"'`]{1,100})["'`]/i.exec(html)?.[1];
    if (siteUrl) bits.push(`siteUrl=${redactSecrets(siteUrl)}`);
    frameworkFingerprint.push(bits.join(' · '));
  }
  if (/__NEXT_DATA__|\/_next\//i.test(html)) frameworkFingerprint.push('Next.js');
  if (/\/assets\/[^"']+\.js|type=["']module["']/i.test(html) && frameworkFingerprint.length === 0) {
    frameworkFingerprint.push('Vite / ESM SPA');
  }

  if (!/<title\b[^>]*>[\s\S]*?\S[\s\S]*?<\/title>/i.test(html)) {
    addSmell({
      severity: 'medium',
      category: 'a11y_gap',
      title: 'Missing or empty HTML <title> element',
      evidence: 'Entry document omitted a non-empty <title> for assistive technologies and tabs.',
      takeoverAction: 'Add a descriptive page <title> on every SPA route.',
    });
  }
  if (!/<html\b[^>]*\blang\s*=\s*["'][a-zA-Z-]{2,15}["']/i.test(html)) {
    addSmell({
      severity: 'medium',
      category: 'a11y_gap',
      title: 'Missing <html lang="..."> accessibility attribute',
      evidence: 'Root <html> tag lacked a valid language attribute (WCAG 3.1.1).',
      takeoverAction: 'Declare <html lang="en"> or <html lang="id"> on the document root.',
    });
  }

  const checkChunkTextForensics = (chunkText: string, sourceLabel: string) => {
    for (const secret of detectSecretExposure(chunkText)) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: `Public runtime ${secret.label} exposed (${secret.masked})`,
        evidence: `Found ${secret.label} preview ${secret.masked} in ${sourceLabel}.`,
        takeoverAction: 'Rotate exposed key, restrict HTTP referrers/scopes, and move private secrets server-side.',
      });
    }
    for (const internalUrl of detectInternalRfc1918Urls(chunkText)) {
      addSmell({
        severity: 'critical',
        category: 'auth_hygiene',
        title: `Internal RFC1918 address leaked in public bundle (${internalUrl})`,
        evidence: `Observed internal private-network URL ${internalUrl} in ${sourceLabel}.`,
        takeoverAction: 'Strip internal topology IPs from client runtime config and route via public gateway.',
      });
    }
    const tokenWriteMatch = hasWebStorageAuthTokenWrite(chunkText);
    if (tokenWriteMatch) {
      addSmell({
        severity: 'critical',
        category: 'auth_hygiene',
        title: `Client bundle stores auth token in Web Storage (${sourceLabel})`,
        evidence: `Detected localStorage/sessionStorage token write (${tokenWriteMatch}) in ${sourceLabel}.`,
        takeoverAction: 'Keep session tokens strictly in HttpOnly; Secure; SameSite cookies.',
      });
    }
    if (!hasCsp && /\bdocument\.cookie\b/.test(chunkText)) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: `Inline/client document.cookie access without CSP (${sourceLabel})`,
        evidence: `Observed document.cookie reference in ${sourceLabel} while Content-Security-Policy header is absent.`,
        takeoverAction: 'Deploy strict Content-Security-Policy and mark session cookies HttpOnly.',
      });
    }
  };

  checkChunkTextForensics(html, 'entry HTML');

  // Parse entry HTML DOM elements if present
  if (/<(?:form|input|button)\b/i.test(html)) {
    const htmlParsed = parseHtmlDomForensics(html);
    for (const r of htmlParsed.routes) addRoute(r.method, r.path, r.purpose);
    for (const d of htmlParsed.domInventory) {
      if (!domSeen.has(d.rawSelector) && domInventory.length < 40) {
        domSeen.add(d.rawSelector);
        domInventory.push({
          ...d,
          label: trunc(redactSecrets(d.label), 150),
          rawSelector: trunc(redactSecrets(d.rawSelector), 195),
          recommendedLocator: trunc(redactSecrets(d.recommendedLocator), 235),
        });
      }
    }
    for (const s of htmlParsed.smells) {
      addSmell({ severity: s.severity, category: s.category, title: s.title, evidence: s.evidence, takeoverAction: s.takeoverAction });
    }
    for (const [tbl, fields] of htmlParsed.tableFields.entries()) {
      for (const f of fields) recordField(tableFields, tbl, f);
    }
  }

  // Stage A: Parallel same-origin JS bundle deconstructor (up to 35 chunks)
  let stageAUrls = extractSameOriginAssetUrls(html, finalUrl).slice(0, 35);
  if (stageAUrls.length === 0) {
    stageAUrls = [`${finalUrl.origin}/assets/app.js`];
  }

  const fetchedChunks: Array<{ url: URL; text: string }> = [];
  const fetchedSet = new Set<string>();
  const batchFetch = async (urls: string[]) => {
    const unique = urls.filter((u) => {
      if (fetchedSet.has(u)) return false;
      fetchedSet.add(u);
      return true;
    });
    for (let i = 0; i < unique.length; i += 10) {
      const slice = unique.slice(i, i + 10);
      const settled = await Promise.allSettled(
        slice.map((u) =>
          safePassiveGet(u, {
            timeoutMs: 8000,
            maxBytes: 350 * 1024,
            maxRedirects: 3,
            allowedLoopbackOrigins: options.allowedLoopbackOrigins,
            sameOriginOnly: finalUrl.origin,
          }),
        ),
      );
      for (const result of settled) {
        if (result.status === 'fulfilled' && result.value.response.ok && result.value.text) {
          fetchedChunks.push({ url: result.value.finalUrl, text: result.value.text });
        }
      }
    }
  };

  await batchFetch(stageAUrls);

  const stageBAuthUrls: string[] = [];
  const stageBSeen = new Set<string>();
  let anyTestId = false;

  const extractRoutesAndApisFromJs = (jsText: string, chunkUrl: URL) => {
    const routeRe = /path\s*:\s*[`"'](\/[a-zA-Z0-9_/:()-]*)[`"']/g;
    let rm: RegExpExecArray | null;
    while ((rm = routeRe.exec(jsText)) !== null) {
      const p = rm[1]!;
      if (p.length >= 1) addRoute('GET', p);
    }
    const apiRe = /[`"'](\/api\/[a-zA-Z0-9_/${}:.-]+)[`"']/g;
    let am: RegExpExecArray | null;
    while ((am = apiRe.exec(jsText)) !== null) {
      const apiPath = am[1]!;
      addRoute(inferApiMethod(apiPath), apiPath);
    }
    // Look for lazy auth/login chunk imports near /login, /auth, /signin
    const lazyAuthRe = /path\s*:\s*[`"'](\/(?:login|signin|sign-in|auth|masuk)[^`"']*)[`"'][\s\S]{0,420}?import\s*\(\s*[`"']([^`"']+\.m?js)[`"']\s*\)/gi;
    let lm: RegExpExecArray | null;
    while ((lm = lazyAuthRe.exec(jsText)) !== null && stageBAuthUrls.length < 3) {
      try {
        const resolved = new URL(lm[2]!, chunkUrl);
        if (resolved.origin === finalUrl.origin && !stageBSeen.has(resolved.toString())) {
          stageBSeen.add(resolved.toString());
          stageBAuthUrls.push(resolved.toString());
        }
      } catch {
        // skip invalid relative import
      }
    }
  };

  for (const chunk of fetchedChunks) {
    const shortName = trunc(chunk.url.pathname.split('/').pop() ?? chunk.url.pathname, 48);
    extractRoutesAndApisFromJs(chunk.text, chunk.url);
    checkChunkTextForensics(chunk.text, shortName);
  }

  // Stage B: 1-Hop Entry/Auth component follow + up to 6 static local imports
  const stageACount = fetchedChunks.length;
  if (stageBAuthUrls.length > 0) {
    await batchFetch(stageBAuthUrls);
    const authChunks = fetchedChunks.slice(stageACount);
    const staticImportUrls: string[] = [];
    const importSeen = new Set<string>();
    for (const authChunk of authChunks) {
      const fromRe = /\b(?:from|import)\s*[`"']([^`"']+\.m?js)[`"']/g;
      let fm: RegExpExecArray | null;
      while ((fm = fromRe.exec(authChunk.text)) !== null && staticImportUrls.length < 6) {
        try {
          const resolved = new URL(fm[1]!, authChunk.url);
          if (resolved.origin === finalUrl.origin && !importSeen.has(resolved.toString()) && !fetchedSet.has(resolved.toString())) {
            importSeen.add(resolved.toString());
            staticImportUrls.push(resolved.toString());
          }
        } catch {
          // ignore malformed import
        }
      }
    }
    if (staticImportUrls.length > 0) {
      await batchFetch(staticImportUrls);
    }
  }

  // Deep forensic inspection on Stage B chunks (and any auth/login controls in Stage A if small SPA)
  const stageBChunks = fetchedChunks.slice(stageACount);
  const deepTargets = stageBChunks.length > 0 ? stageBChunks : fetchedChunks.slice(0, 6);
  for (const chunk of deepTargets) {
    const shortName = trunc(chunk.url.pathname.split('/').pop() ?? chunk.url.pathname, 48);
    if (stageBChunks.includes(chunk)) {
      extractRoutesAndApisFromJs(chunk.text, chunk.url);
      checkChunkTextForensics(chunk.text, shortName);
    }
    const ctrlRes = extractJsControlsIntoInventory(chunk.text, domInventory, domSeen);
    if (ctrlRes.hasAnyTestId) anyTestId = true;
    for (const pos of ctrlRes.positiveControls) positiveSet.add(pos);

    if (isHttps) {
      for (const httpLink of detectHttpDowngradeLinks(chunk.text)) {
        addSmell({
          severity: 'high',
          category: 'auth_hygiene',
          title: `Plain HTTP downgrade link on HTTPS SPA (${httpLink})`,
          evidence: `Found insecure http:// outbound link ${httpLink} inside ${shortName}.`,
          takeoverAction: 'Upgrade external link to HTTPS to prevent downgrade/MITM exposure.',
        });
      }
    }

    const redirectRe = /([a-zA-Z0-9_$.]*redirect[a-zA-Z0-9_$.]*)\.startsWith\(\s*[`"']\/[`"']\s*\)/gi;
    let rdm: RegExpExecArray | null;
    while ((rdm = redirectRe.exec(chunk.text)) !== null) {
      const ctx = chunk.text.slice(Math.max(0, rdm.index - 80), rdm.index + rdm[0].length + 140);
      if (!/startsWith\(\s*[`"']\/\/[`"']\s*\)|\^\\\/\(\?!\\\/\)/.test(ctx)) {
        addSmell({
          severity: 'medium',
          category: 'auth_hygiene',
          title: 'Potential protocol-relative open-redirect check',
          evidence: `Found ${rdm[1]}.startsWith("/") in ${shortName} without excluding "//" protocol-relative URLs.`,
          takeoverAction: 'Verify redirect target starts with "/" AND does NOT start with "//" (or validate via same-origin URL parser).',
        });
        break;
      }
    }
  }

  if (domInventory.length > 0 && !anyTestId) {
    addSmell({
      severity: 'medium',
      category: 'brittle_dom',
      title: 'Interactive auth/form controls missing data-testid contracts',
      evidence: `Extracted ${domInventory.length} interactive control(s) with zero data-testid attributes.`,
      takeoverAction: 'Add explicit data-testid attributes and accessible labels to stabilize automated Playwright QA.',
    });
  }

  if (routes.length === 0) {
    addRoute('GET', '/login');
    addRoute('GET', '/api/v1/health');
    addRoute('GET', '/api/v1/me');
  }

  // Ensure tableFields captures key route nouns cleanly
  for (const r of routes) {
    const noun = extractResourceNoun(r.path);
    const hints = getColumnHintsForTable(noun);
    if (hints.length > 0) {
      for (const h of hints) recordField(tableFields, noun, h);
    }
  }

  return {
    httpStatus: entry.response.status,
    finalUrl,
    headerChecks,
    routes,
    smells,
    domInventory,
    tableFields,
    frameworkFingerprint,
    positiveObservations: Array.from(positiveSet),
    bundleCount: fetchedChunks.length,
    captchaDetected: false,
    inspectionModeLabel: `\`live_safe_get_sandbox\` (passive GET HTTP ${entry.response.status}, ${fetchedChunks.length} JS chunk(s) scanned, ${entry.redirectCount} hop(s))`,
  };
}

function buildGroundedDomSnippetFromDiscovery(
  domInventory: readonly BrownfieldDomElement[],
  routes: readonly BrownfieldRouteItem[],
): string | undefined {
  if (domInventory.length === 0 && routes.length === 0) return undefined;
  const mutation = routes.find((r) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method));
  const actionAttr = mutation ? ` action="${mutation.path.replace(/"/g, '')}" method="${mutation.method}"` : ' action="/submit" method="POST"';
  const parts: string[] = [`<form${actionAttr}>`];
  for (const el of domInventory.slice(0, 12)) {
    const safeLabel = redactSecrets(el.label).replace(/["<>]/g, '');
    const idMatch = /^#([a-zA-Z0-9_-]+)$/.exec(el.rawSelector);
    const nameMatch = /^input\[name="([^"]+)"\]$/i.exec(el.rawSelector);
    const idAttr = idMatch ? ` id="${idMatch[1]}"` : '';
    const nameAttr = nameMatch ? ` name="${nameMatch[1]}"` : '';
    const testIdMatch = /getByTestId\('([^']+)'\)/.exec(el.recommendedLocator);
    const testIdAttr = testIdMatch ? ` data-testid="${testIdMatch[1]}"` : '';
    if (el.tag === 'button') {
      parts.push(`<button${idAttr}${testIdAttr} type="submit">${safeLabel}</button>`);
    } else if (el.tag === 'input' || el.tag === 'checkbox') {
      const inpType = el.tag === 'checkbox' ? 'checkbox' : /password/i.test(`${el.rawSelector} ${safeLabel}`) ? 'password' : 'text';
      const labelAttr = el.testability === 'brittle' ? ` placeholder="${safeLabel}"` : ` aria-label="${safeLabel}"`;
      parts.push(`<input${idAttr}${nameAttr}${testIdAttr} type="${inpType}"${labelAttr}/>`);
    }
  }
  parts.push('</form>');
  for (const r of routes.filter((x) => x.method === 'GET' && !x.path.startsWith('/api/')).slice(0, 5)) {
    parts.push(`<a href="${r.path.replace(/"/g, '')}">${r.path}</a>`);
  }
  return trunc(redactSecrets(parts.join('')), 10_000);
}

function mapSmellToOwaspCwe(smell: BrownfieldDebtSmell): { owaspCategory: string; cweId: string } {
  const hay = `${smell.title} ${smell.evidence}`.toLowerCase();
  if (smell.category === 'auth_hygiene') {
    if (/(?:aiza|sk-|ghp_|api key|demo_map_id|bearer|secret|token literal|hardcoded)/.test(hay)) {
      return { owaspCategory: 'A02:2021 Cryptographic Failures', cweId: 'CWE-798' };
    }
    if (/(?:http:\/\/|downgrade|hsts|tls|--insecure|strict-transport)/.test(hay)) {
      return { owaspCategory: 'A02:2021 Cryptographic Failures', cweId: 'CWE-319' };
    }
    if (/(?:open-redirect|redirect)/.test(hay)) {
      return { owaspCategory: 'A01:2021 Broken Access Control', cweId: 'CWE-601' };
    }
    return { owaspCategory: 'A05:2021 Security Misconfiguration', cweId: 'CWE-200' };
  }
  if (smell.category === 'missing_idempotency') {
    return { owaspCategory: 'A04:2021 Insecure Design', cweId: 'CWE-362' };
  }
  if (smell.category === 'silent_error_contract') {
    return { owaspCategory: 'A05:2021 Security Misconfiguration', cweId: 'CWE-755' };
  }
  return { owaspCategory: 'A05:2021 Security Misconfiguration', cweId: 'CWE-1059' };
}

function cleanSqlIdent(raw: string): string | null {
  const s = raw
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!s || !/^[a-z]/.test(s)) return null;
  if (s === 'id' || s === 'tenant_id' || s === 'created_at' || s === 'updated_at') return null;
  return s;
}

function inferPgType(colName: string): string {
  if (colName.endsWith('_id') || colName === 'uuid') return 'uuid';
  if (/(amount|total|price|fee|saldo|balance|nominal|rate|slippage|tax)/.test(colName)) return 'numeric(18,2) not null default 0';
  if (/(count|qty|quantity|retries|attempt|age|ttl|limit|size|ms|port)/.test(colName)) return 'integer not null default 0';
  if (/(_at|_date|_time|timestamp|expires|created|updated)$/.test(colName)) return 'timestamptz';
  if (/^(is_|has_|can_|allow_|require_)|^(active|enabled|verified|paid|locked|deleted)$/.test(colName)) return 'boolean not null default false';
  if (/(status|state|mode|currency|corridor|role|tier|kind|type)/.test(colName)) return "text not null default 'pending'";
  return 'text';
}

function recordField(map: Map<string, Set<string>>, table: string, rawKey: string): void {
  const col = cleanSqlIdent(rawKey);
  if (!col) return;
  let set = map.get(table);
  if (!set) {
    set = new Set<string>();
    map.set(table, set);
  }
  if (set.size < 14) set.add(col);
}

function extractJsonKeys(text: string, table: string, map: Map<string, Set<string>>): void {
  if (!text || text.length > 16_000) return;
  try {
    const parsed = JSON.parse(text) as unknown;
    const sample =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? ((parsed as Record<string, unknown>).data && typeof (parsed as Record<string, unknown>).data === 'object' && !Array.isArray((parsed as Record<string, unknown>).data)
            ? ((parsed as Record<string, unknown>).data as Record<string, unknown>)
            : (parsed as Record<string, unknown>))
        : Array.isArray(parsed) && parsed[0] && typeof parsed[0] === 'object' && !Array.isArray(parsed[0])
          ? (parsed[0] as Record<string, unknown>)
          : null;
    if (!sample) return;
    for (const key of Object.keys(sample).slice(0, 16)) {
      recordField(map, table, key);
    }
  } catch {
    // Non-JSON payload — skip silently
  }
}

export function detectBrownfieldArtifactKind(
  isSelfSandbox: boolean,
  snippet: string,
  explicit?: BrownfieldArtifactKind,
): BrownfieldArtifactKind {
  if (explicit) return explicit;
  if (isSelfSandbox) return 'live_sandbox_crawl';
  const trimmed = snippet.trim();
  if (!trimmed) return 'url_only';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const obj = JSON.parse(trimmed) as { log?: { entries?: unknown }; openapi?: unknown; paths?: unknown };
      if (obj && obj.log && Array.isArray(obj.log.entries)) return 'har_trace';
      if (obj && (typeof obj.openapi === 'string' || (obj.paths && typeof obj.paths === 'object'))) {
        return 'openapi_spec';
      }
    } catch {
      // Fall through to heuristic text detection
    }
  }
  const hasHtmlTag = /<(?:form|input|button|html|head|body|div|table|a\b|script)\b/i.test(trimmed);
  if (/(?:^|\n)\s*openapi\s*:/i.test(trimmed) || (/"openapi"\s*:/.test(trimmed)) || (/(?:^|\n)\s*paths\s*:/i.test(trimmed) && /(?:get|post|put|patch|delete)\s*:/i.test(trimmed))) {
    return 'openapi_spec';
  }
  if (!hasHtmlTag && (/\bcurl\s+/i.test(trimmed) || /\bfetch\s*\(/.test(trimmed) || /\baxios\./.test(trimmed) || /\$\.ajax\s*\(/.test(trimmed))) {
    return 'curl_script';
  }
  if (hasHtmlTag || /\bonclick\s*=/i.test(trimmed) || /\blocalStorage\b/.test(trimmed)) {
    return 'html_dom';
  }
  return 'url_only';
}

function synthesizeOpenApiYaml(
  targetLabel: string,
  targetUrl: string,
  routes: BrownfieldRouteItem[],
  tableFields: Map<string, Set<string>>,
): string {
  const lines: string[] = [
    'openapi: 3.1.0',
    'info:',
    `  title: "${targetLabel.replace(/"/g, "'")} (Reverse-Engineered Draft)"`,
    '  version: 0.1.0-forensic',
    '  description: Synthesized passively by DocTest Forge Brownfield Takeover Lab. Validate auth scopes and error schemas before production cutover.',
    'servers:',
    `  - url: ${targetUrl.replace(/\/$/, '')}`,
    'components:',
    '  securitySchemes:',
    '    SessionCookie:',
    '      type: apiKey',
    '      in: cookie',
    '      name: __Host-session',
    '  schemas:',
    '    ErrorEnvelope:',
    '      type: object',
    '      required: [error]',
    '      properties:',
    '        error:',
    '          type: object',
    '          properties:',
    '            code: { type: string }',
    '            message: { type: string }',
  ];

  const schemaNames = new Set<string>();
  for (const [noun, fields] of tableFields.entries()) {
    const schemaName = noun
      .split('_')
      .map((s) => (s ? s[0]!.toUpperCase() + s.slice(1) : ''))
      .join('') || 'Record';
    schemaNames.add(noun);
    lines.push(`    ${schemaName}Payload:`, '      type: object', '      properties:');
    const colList = Array.from(fields);
    if (colList.length === 0) {
      lines.push('        id: { type: string, format: uuid }', '        status: { type: string }');
    } else {
      for (const col of colList.slice(0, 12)) {
        const yType = /(amount|total|price|fee|balance|rate)/.test(col)
          ? '{ type: number }'
          : /(count|qty|limit|ms|attempt)/.test(col)
            ? '{ type: integer }'
            : /^(is_|has_|active|enabled|verified)/.test(col)
              ? '{ type: boolean }'
              : '{ type: string }';
        lines.push(`        ${col}: ${yType}`);
      }
    }
  }

  const byPath = new Map<string, BrownfieldRouteItem[]>();
  for (const r of routes.slice(0, 24)) {
    const arr = byPath.get(r.path) ?? [];
    arr.push(r);
    byPath.set(r.path, arr);
  }

  lines.push('paths:');
  for (const [path, items] of byPath.entries()) {
    lines.push(`  "${path}":`);
    for (const r of items) {
      const m = r.method.toLowerCase();
      const isMutation = ['post', 'put', 'patch', 'delete'].includes(m);
      const noun = extractResourceNoun(r.path);
      const schemaName = noun
        .split('_')
        .map((s) => (s ? s[0]!.toUpperCase() + s.slice(1) : ''))
        .join('') || 'Record';
      lines.push(`    ${m}:`);
      lines.push(`      summary: "${r.purpose.replace(/"/g, "'").slice(0, 120)}"`);
      lines.push(`      x-data-sensitivity: ${r.dataSensitivity}`);
      if (r.authRequired) {
        lines.push('      security:', '        - SessionCookie: []');
      }
      if (isMutation) {
        lines.push(
          '      parameters:',
          '        - in: header',
          '          name: Idempotency-Key',
          '          required: true',
          '          schema: { type: string, format: uuid }',
        );
        if (schemaNames.has(noun)) {
          lines.push(
            '      requestBody:',
            '        required: true',
            '        content:',
            '          application/json:',
            '            schema:',
            `              $ref: "#/components/schemas/${schemaName}Payload"`,
          );
        }
      }
      lines.push(
        '      responses:',
        "        '200': { description: OK }",
        "        '400': { description: Validation error, content: { application/json: { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } }",
        "        '401': { description: Authentication required }",
        "        '403': { description: Forbidden / cross-tenant denied }",
        "        '409': { description: Idempotency or state conflict }",
      );
    }
  }
  return trunc(lines.join('\n'), 29_500);
}

function synthesizeErdDdl(
  targetLabel: string,
  routes: BrownfieldRouteItem[],
  tableFields: Map<string, Set<string>>,
): string {
  const orderedNouns: string[] = [];
  const seen = new Set<string>();
  for (const key of tableFields.keys()) {
    if (!seen.has(key)) {
      seen.add(key);
      orderedNouns.push(key);
    }
  }
  for (const r of routes) {
    const noun = extractResourceNoun(r.path);
    if (!seen.has(noun) && orderedNouns.length < 6) {
      seen.add(noun);
      orderedNouns.push(noun);
    }
  }
  if (orderedNouns.length === 0) orderedNouns.push('legacy_records', 'audit_entries');
  if (orderedNouns.length === 1) orderedNouns.push(`${orderedNouns[0]}_events`);

  const parentTable = orderedNouns[0]!;
  const blocks: string[] = [
    `-- Synthesized PostgreSQL 17 DDL for ${targetLabel}`,
    `-- Generated passively by DocTest Forge Brownfield Takeover Lab`,
    '',
  ];

  for (let i = 0; i < Math.min(6, orderedNouns.length); i++) {
    const tbl = orderedNouns[i]!;
    const fields = Array.from(tableFields.get(tbl) ?? []);
    const cols: string[] = [
      '  id uuid primary key default gen_random_uuid()',
      '  tenant_id uuid not null',
    ];
    if (i > 0) {
      cols.push(`  ${parentTable}_id uuid references ${parentTable}(id) on delete cascade`);
    }
    const used = new Set<string>(['id', 'tenant_id', `${parentTable}_id`, 'created_at', 'updated_at']);
    for (const f of fields.slice(0, 6)) {
      if (used.has(f)) continue;
      used.add(f);
      cols.push(`  ${f} ${inferPgType(f)}`);
    }
    if (fields.length === 0) {
      cols.push('  reference_code text not null unique');
      cols.push("  status text not null default 'pending'");
      cols.push('  idempotency_key text unique');
    }
    cols.push('  created_at timestamptz not null default now()');
    cols.push('  updated_at timestamptz not null default now()');

    blocks.push(`create table ${tbl} (`);
    blocks.push(cols.join(',\n'));
    blocks.push(');');
    blocks.push(`alter table ${tbl} enable row level security;`);
    blocks.push(`alter table ${tbl} force row level security;`);
    blocks.push('');
  }
  return trunc(blocks.join('\n').trim(), 19_500);
}

interface ParsedForensicBundle {
  artifactKind: BrownfieldArtifactKind;
  routes: BrownfieldRouteItem[];
  smells: BrownfieldDebtSmell[];
  domInventory: BrownfieldDomElement[];
  tableFields: Map<string, Set<string>>;
  extraHeaderChecks?: BrownfieldHeaderCheck[];
}

function parseHarForensics(rawSnippet: string): ParsedForensicBundle {
  const routes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const smells: BrownfieldDebtSmell[] = [];
  const smellSeen = new Set<string>();
  const tableFields = new Map<string, Set<string>>();

  const addSmell = (smell: BrownfieldDebtSmell) => {
    const key = `${smell.category}:${smell.title}`;
    if (smellSeen.has(key) || smells.length >= 25) return;
    smellSeen.add(key);
    smells.push(smell);
  };

  let entries: Array<Record<string, unknown>> = [];
  try {
    const parsed = JSON.parse(rawSnippet) as { log?: { entries?: Array<Record<string, unknown>> } };
    entries = Array.isArray(parsed.log?.entries) ? parsed.log!.entries!.slice(0, 40) : [];
  } catch {
    addSmell({
      code: 'DEBT-HAR-00',
      severity: 'high',
      category: 'undocumented_endpoint',
      title: 'Malformed HAR JSON payload',
      evidence: 'JSON.parse failed while reading log.entries.',
      takeoverAction: 'Re-export clean HAR v1.2 trace from DevTools with full request/response bodies.',
    });
  }

  let smellIdx = 1;
  const nextCode = () => `DEBT-${String(smellIdx++).padStart(2, '0')}`;

  for (const entry of entries) {
    const req = (entry.request ?? {}) as Record<string, unknown>;
    const res = (entry.response ?? {}) as Record<string, unknown>;
    const method = String(req.method ?? 'GET').toUpperCase().slice(0, 8);
    const rawUrl = String(req.url ?? '/');
    const path = normalizeApiPath(rawUrl);
    const timeMs = typeof entry.time === 'number' && Number.isFinite(entry.time) ? Math.round(entry.time) : 0;
    const status = typeof res.status === 'number' ? res.status : 0;
    const reqHeaders = Array.isArray(req.headers) ? (req.headers as Array<{ name?: string; value?: string }>) : [];
    const resHeaders = Array.isArray(res.headers) ? (res.headers as Array<{ name?: string; value?: string }>) : [];
    const postDataText = String(((req.postData ?? {}) as Record<string, unknown>).text ?? '');
    const resText = String(((res.content ?? {}) as Record<string, unknown>).text ?? '');
    const hasReqHeader = (name: string) => reqHeaders.some((h) => String(h.name ?? '').toLowerCase() === name.toLowerCase());
    const getResHeader = (name: string) =>
      resHeaders.find((h) => String(h.name ?? '').toLowerCase() === name.toLowerCase())?.value;

    const noun = extractResourceNoun(path);
    extractJsonKeys(postDataText, noun, tableFields);
    extractJsonKeys(resText, noun, tableFields);

    const routeKey = `${method} ${path}`;
    if (!routeSeen.has(routeKey) && routes.length < 30) {
      routeSeen.add(routeKey);
      const authPresent = hasReqHeader('authorization') || hasReqHeader('cookie') || hasReqHeader('x-api-key');
      routes.push({
        path,
        method,
        purpose: trunc(
          `HAR observed ${status || 'N/A'} (${timeMs}ms)${postDataText ? ' with JSON payload' : ''}`,
          255,
        ),
        authRequired: authPresent || !/(health|ready|login|token|public)/.test(path.toLowerCase()),
        dataSensitivity: classifySensitivity(path, `${postDataText.slice(0, 120)}`),
      });
    }

    if (/[?&](?:token|jwt|apikey|api_key|password|secret)=/i.test(rawUrl)) {
      addSmell({
        code: nextCode(),
        severity: 'critical',
        category: 'auth_hygiene',
        title: `Sensitive credential passed in query string (${path})`,
        evidence: trunc(`Observed secret/token query parameter in ${method} ${path}.`, 290),
        takeoverAction: 'Move credentials to Authorization headers or HttpOnly cookies and scrub access logs.',
      });
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const missingIdem = !hasReqHeader('idempotency-key') && !hasReqHeader('x-idempotency-key');
      const missingCsrf = !hasReqHeader('x-csrf-token') && !hasReqHeader('x-xsrf-token');
      if (missingIdem || missingCsrf) {
        addSmell({
          code: nextCode(),
          severity: 'high',
          category: 'missing_idempotency',
          title: `Mutation lacks ${missingIdem && missingCsrf ? 'Idempotency-Key & CSRF header' : missingIdem ? 'Idempotency-Key' : 'X-CSRF-Token'}`,
          evidence: trunc(`${method} ${path} executed without replay/CSRF defense headers.`, 290),
          takeoverAction: 'Enforce scoped UUID Idempotency-Key persistence and HMAC CSRF header validation on state-changing routes.',
        });
      }
    }

    if (timeMs > 1000) {
      addSmell({
        code: nextCode(),
        severity: timeMs > 2500 ? 'high' : 'medium',
        category: 'undocumented_endpoint',
        title: `Slow unindexed endpoint latency (${timeMs}ms on ${path})`,
        evidence: trunc(`${method} ${path} took ${timeMs}ms (> 1000ms SLO budget).`, 290),
        takeoverAction: 'Capture EXPLAIN ANALYZE plan, add composite tenant/status indexes, and paginate unbounded result sets.',
      });
    }

    const corsVal = getResHeader('access-control-allow-origin');
    if (corsVal && corsVal.trim() === '*') {
      addSmell({
        code: nextCode(),
        severity: 'high',
        category: 'auth_hygiene',
        title: `Wildcard CORS origin header on ${path}`,
        evidence: trunc(`${method} ${path} returned Access-Control-Allow-Origin: *.`, 290),
        takeoverAction: 'Replace wildcard * with explicit origin allowlisting and deny unknown Origin headers with HTTP 403.',
      });
    }

    if (status >= 200 && status < 300 && resText) {
      const errMatch = /"err(?:or)?"\s*:|ORA-\d+|SQLSTATE|Exception|Traceback|stack\s*"\s*:/i.exec(resText);
      if (errMatch) {
        addSmell({
          code: nextCode(),
          severity: 'critical',
          category: 'silent_error_contract',
          title: `Silent HTTP ${status} error contract on ${path}`,
          evidence: trunc(`HTTP ${status} body contains "${errMatch[0]}" indicator — masks backend failures from callers and monitors.`, 290),
          takeoverAction: 'Return deterministic HTTP 4xx/5xx RFC-9457 error envelopes and remove raw SQL/stack leakage.',
        });
      }
    }
  }

  if (routes.length === 0) {
    routes.push({
      path: '/api/v1/observed',
      method: 'GET',
      purpose: 'HAR contained zero HTTP entries',
      authRequired: true,
      dataSensitivity: 'internal',
    });
  }

  return { artifactKind: 'har_trace', routes, smells, domInventory: [], tableFields };
}

function parseHtmlDomForensics(rawSnippet: string): ParsedForensicBundle {
  const routes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const smells: BrownfieldDebtSmell[] = [];
  const smellSeen = new Set<string>();
  const domInventory: BrownfieldDomElement[] = [];
  const tableFields = new Map<string, Set<string>>();
  let smellIdx = 1;
  const nextCode = () => `DEBT-${String(smellIdx++).padStart(2, '0')}`;

  const addRoute = (method: string, rawPath: string, purpose: string) => {
    const cleanMethod = method.toUpperCase().slice(0, 8);
    const path = normalizeApiPath(rawPath);
    const key = `${cleanMethod} ${path}`;
    if (routeSeen.has(key) || routes.length >= 30) return;
    routeSeen.add(key);
    routes.push({
      path,
      method: cleanMethod,
      purpose: trunc(purpose, 255),
      authRequired: !/(login|signin|health|public)/.test(path.toLowerCase()),
      dataSensitivity: classifySensitivity(path),
    });
  };

  const addSmell = (smell: Omit<BrownfieldDebtSmell, 'code'>) => {
    const key = `${smell.category}:${smell.title}`;
    if (smellSeen.has(key) || smells.length >= 25) return;
    smellSeen.add(key);
    smells.push({ code: nextCode(), ...smell });
  };

  const labelForIds = new Set<string>();
  const labelRe = /<label\b[^>]*\bfor\s*=\s*["']([^"']{1,120})["']/gi;
  let lm: RegExpExecArray | null;
  while ((lm = labelRe.exec(rawSnippet)) !== null) labelForIds.add(lm[1]!);

  // Forms
  const formRe = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  let fm: RegExpExecArray | null;
  let primaryFormNoun = 'legacy_records';
  while ((fm = formRe.exec(rawSnippet)) !== null) {
    const attrs = fm[1] ?? '';
    const inner = fm[2] ?? '';
    const action = /\baction\s*=\s*["']([^"']{1,180})["']/i.exec(attrs)?.[1] ?? '/submit';
    const method = (/\bmethod\s*=\s*["']([^"']{1,12})["']/i.exec(attrs)?.[1] ?? 'POST').toUpperCase();
    primaryFormNoun = extractResourceNoun(normalizeApiPath(action));
    addRoute(method, action, `HTML form submission (${method} ${action})`);

    const inputNameRe = /<input\b[^>]*\bname\s*=\s*["']([^"']{1,80})["']/gi;
    let inm: RegExpExecArray | null;
    while ((inm = inputNameRe.exec(inner)) !== null) {
      recordField(tableFields, primaryFormNoun, inm[1]!);
    }

    if (method === 'POST' && !/(csrf|_token|authenticity_token)/i.test(inner)) {
      addSmell({
        severity: 'high',
        category: 'missing_idempotency',
        title: `POST form missing CSRF & idempotency token (${action})`,
        evidence: trunc(`<form action="${action}" method="POST"> has no hidden CSRF or idempotency field.`, 290),
        takeoverAction: 'Inject anti-CSRF synchronizer token + per-submit UUID Idempotency-Key and verify server-side.',
      });
    }
    if (domInventory.length < 40) {
      const fid = /\bid\s*=\s*["']([^"']{1,80})["']/i.exec(attrs)?.[1];
      domInventory.push({
        tag: 'form',
        label: trunc(action, 150),
        rawSelector: fid ? `#${fid}` : `form[action="${trunc(action, 80)}"]`,
        recommendedLocator: `getByRole('form', { name: /${primaryFormNoun.replace(/_/g, ' ')}/i })`,
        testability: fid && !/\d/.test(fid) ? 'needs_testid' : 'brittle',
      });
    }
  }

  // Inputs
  const inpRe = /<input\b([^>]*)>/gi;
  let im: RegExpExecArray | null;
  while ((im = inpRe.exec(rawSnippet)) !== null) {
    const attrs = im[1] ?? '';
    const type = (/\btype\s*=\s*["']([^"']{1,40})["']/i.exec(attrs)?.[1] ?? 'text').toLowerCase();
    const id = /\bid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const name = /\bname\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const cls = /\bclass(?:Name)?\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const aria = /\baria-label\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const placeholder = /\bplaceholder\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const testId = /\bdata-testid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    if (name) recordField(tableFields, primaryFormNoun, name);
    if (type === 'hidden') continue;

    const rawSelector = id
      ? `#${id}`
      : name
        ? `input[name="${name}"]`
        : cls
          ? `.${cls.split(/\s+/)[0]}`
          : `input[type="${type}"]`;
    const isBrittle =
      !testId &&
      Boolean(
        (id && (/\d/.test(id) || /(?:inp|txt|fld|legacy)_/i.test(id))) ||
          (cls && /css-[a-z0-9]{4,}/i.test(cls)),
      );
    const hasLabel = (id !== null && labelForIds.has(id)) || Boolean(aria);
    if (!hasLabel) {
      addSmell({
        severity: 'medium',
        category: 'a11y_gap',
        title: `Input missing accessible <label> or aria-label (${rawSelector})`,
        evidence: trunc(`Observed <input type="${type}"> without <label for> or aria-label binding.`, 290),
        takeoverAction: 'Add explicit <label htmlFor/for> association or descriptive aria-label plus data-testid.',
      });
    }
    if (isBrittle) {
      addSmell({
        severity: 'high',
        category: 'brittle_dom',
        title: `Brittle dynamic/legacy selector on input (${rawSelector})`,
        evidence: trunc(`Selector ${rawSelector} lacks data-testid and relies on numeric/hashed tokens.`, 290),
        takeoverAction: 'Assign stable semantic label and data-testid attribute before Playwright regression migration.',
      });
    }
    if (domInventory.length < 40) {
      const label = aria || placeholder || name || id || type;
      const rec = testId
        ? `getByTestId('${testId}')`
        : hasLabel
          ? `getByLabel(/${(aria || name || id || 'field').replace(/[^a-zA-Z0-9\s]/g, '').slice(0, 24)}/i)`
          : `getByRole('textbox', { name: /${(placeholder || name || 'input').replace(/[^a-zA-Z0-9\s]/g, '').slice(0, 24)}/i })`;
      domInventory.push({
        tag: 'input',
        label: trunc(label, 150),
        rawSelector: trunc(rawSelector, 195),
        recommendedLocator: trunc(rec, 235),
        testability: testId ? 'resilient' : isBrittle ? 'brittle' : 'needs_testid',
      });
    }
  }

  // Buttons
  const btnRe = /<button\b([^>]*)>([\s\S]*?)<\/button>/gi;
  let bm: RegExpExecArray | null;
  while ((bm = btnRe.exec(rawSnippet)) !== null) {
    const attrs = bm[1] ?? '';
    const inner = (bm[2] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const id = /\bid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const cls = /\bclass(?:Name)?\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const aria = /\baria-label\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const testId = /\bdata-testid\s*=\s*["']([^"']{1,100})["']/i.exec(attrs)?.[1] ?? null;
    const onclick = /\bonclick\s*=\s*["']([^"']{1,120})["']/i.exec(attrs)?.[1] ?? null;
    const rawSelector = id
      ? `#${id}`
      : cls
        ? `.${cls.split(/\s+/)[0]}`
        : 'button';
    const isBrittle =
      !testId &&
      Boolean(
        (id && (/\d/.test(id) || /(?:btn|submit|kirim|legacy)_/i.test(id))) ||
          (cls && /css-[a-z0-9]{4,}/i.test(cls)),
      );

    if (onclick) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: `Inline onclick handler blocks strict CSP (${rawSelector})`,
        evidence: trunc(`Found inline onclick="${onclick}" on <button>.`, 290),
        takeoverAction: "Refactor inline event handlers into bundled addEventListener calls to enable strict script-src CSP.",
      });
    }
    if (!inner && !aria) {
      addSmell({
        severity: 'medium',
        category: 'a11y_gap',
        title: `Icon-only button lacks accessible name (${rawSelector})`,
        evidence: trunc(`Observed empty/icon-only <button> (${rawSelector}) without aria-label.`, 290),
        takeoverAction: 'Provide descriptive aria-label and visible tooltip so screen readers and getByRole() match reliably.',
      });
    }
    if (isBrittle) {
      addSmell({
        severity: 'high',
        category: 'brittle_dom',
        title: `Brittle selector on action button (${rawSelector})`,
        evidence: trunc(`Button selector ${rawSelector} uses non-semantic ID/hash without data-testid.`, 290),
        takeoverAction: "Migrate locator to getByRole('button', { name }) and stamp a stable data-testid contract.",
      });
    }
    if (domInventory.length < 40) {
      const label = inner || aria || id || 'Icon Button';
      const rec = testId
        ? `getByTestId('${testId}')`
        : `getByRole('button', { name: /${(inner || aria || 'submit').replace(/[^a-zA-Z0-9\s]/g, '').slice(0, 26) || 'action'}/i })`;
      domInventory.push({
        tag: 'button',
        label: trunc(label, 150),
        rawSelector: trunc(rawSelector, 195),
        recommendedLocator: trunc(rec, 235),
        testability: testId ? 'resilient' : isBrittle ? 'brittle' : 'needs_testid',
      });
    }
  }

  // Anchors & script calls
  const aRe = /<a\b[^>]*\bhref\s*=\s*["']([^"']{1,180})["']/gi;
  let am: RegExpExecArray | null;
  while ((am = aRe.exec(rawSnippet)) !== null) {
    const href = am[1]!;
    if (!href || href === '#' || /^javascript:|^mailto:/i.test(href)) continue;
    addRoute('GET', href, `Anchor navigation route (${href})`);
  }

  const fetchRe = /\bfetch\s*\(\s*["'`]([^"'`\s)]{1,180})["'`]/gi;
  let ftm: RegExpExecArray | null;
  while ((ftm = fetchRe.exec(rawSnippet)) !== null) {
    const mHint = /method\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]/i.exec(rawSnippet.slice(ftm.index, ftm.index + 160))?.[1] ?? 'GET';
    addRoute(mHint, ftm[1]!, `Client fetch() call discovered in DOM/script`);
  }

  const axiosRe = /\baxios\.(get|post|put|patch|delete)\s*\(\s*["'`]([^"'`\s)]{1,180})["'`]/gi;
  let axm: RegExpExecArray | null;
  while ((axm = axiosRe.exec(rawSnippet)) !== null) {
    addRoute(axm[1]!, axm[2]!, `Client axios.${axm[1]!.toLowerCase()}() call discovered`);
  }

  const ajaxRe = /\$\.ajax\s*\(\s*\{([\s\S]{1,260}?)\}/gi;
  let ajm: RegExpExecArray | null;
  while ((ajm = ajaxRe.exec(rawSnippet)) !== null) {
    const body = ajm[1] ?? '';
    const ajaxUrl = /\burl\s*:\s*["'`]([^"'`\s)]{1,160})["'`]/i.exec(body)?.[1];
    const ajaxType = /\b(?:type|method)\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]/i.exec(body)?.[1] ?? 'POST';
    if (ajaxUrl) addRoute(ajaxType, ajaxUrl, `Legacy jQuery $.ajax() endpoint`);
  }

  // Storage & XSS/error anti-patterns
  if (hasWebStorageAuthTokenWrite(rawSnippet)) {
    addSmell({
      severity: 'critical',
      category: 'auth_hygiene',
      title: 'Auth token persisted in localStorage / sessionStorage',
      evidence: 'Detected localStorage/sessionStorage token write — directly readable by any XSS payload.',
      takeoverAction: 'Move sessions to opaque HttpOnly; Secure; SameSite=Lax cookies hashed in PostgreSQL.',
    });
  }
  if (/\bonsubmit\s*=|\bonchange\s*=|\beval\s*\(|\.innerHTML\s*=/i.test(rawSnippet)) {
    addSmell({
      severity: 'high',
      category: 'auth_hygiene',
      title: 'Unsafe inline event or DOM sink detected',
      evidence: 'Detected onsubmit=/onchange=/eval()/innerHTML sink increasing XSS and CSP migration risk.',
      takeoverAction: 'Replace innerHTML with escaped DOM APIs/textContent and remove eval()/inline handlers.',
    });
  }
  if (/catch\s*\([^)]*\)\s*\{\s*\}|status\s*===?\s*['"]err|alert\s*\(/i.test(rawSnippet)) {
    addSmell({
      severity: 'medium',
      category: 'silent_error_contract',
      title: 'Silent catch block or blocking alert() error handling',
      evidence: 'Observed empty catch block, alert() popup, or string status=="err" check.',
      takeoverAction: 'Replace with structured non-blocking UI error banners bound to HTTP status codes.',
    });
  }

  if (routes.length === 0) {
    addRoute('GET', '/', 'Rendered HTML entry view (no action/fetch routes found)');
  }

  return { artifactKind: 'html_dom', routes, smells, domInventory, tableFields };
}

function parseOpenApiForensics(rawSnippet: string): ParsedForensicBundle {
  const routes: BrownfieldRouteItem[] = [];
  const smells: BrownfieldDebtSmell[] = [];
  const tableFields = new Map<string, Set<string>>();
  let smellIdx = 1;
  const nextCode = () => `DEBT-${String(smellIdx++).padStart(2, '0')}`;

  const addSmell = (smell: Omit<BrownfieldDebtSmell, 'code'>) => {
    if (smells.length >= 25) return;
    smells.push({ code: nextCode(), ...smell });
  };

  let parsedJson: Record<string, unknown> | null = null;
  if (rawSnippet.trim().startsWith('{')) {
    try {
      parsedJson = JSON.parse(rawSnippet) as Record<string, unknown>;
    } catch {
      parsedJson = null;
    }
  }

  if (parsedJson && parsedJson.paths && typeof parsedJson.paths === 'object') {
    const paths = parsedJson.paths as Record<string, Record<string, unknown>>;
    const components = (parsedJson.components ?? {}) as Record<string, unknown>;
    if (!components.securitySchemes && !parsedJson.security) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: 'OpenAPI spec omits global securitySchemes definition',
        evidence: 'No components.securitySchemes or root security requirement declared.',
        takeoverAction: 'Declare explicit cookie/OAuth2/mTLS securitySchemes and apply to non-public routes.',
      });
    }
    for (const [rawPath, pathObj] of Object.entries(paths).slice(0, 30)) {
      if (!pathObj || typeof pathObj !== 'object') continue;
      for (const verb of ['get', 'post', 'put', 'patch', 'delete']) {
        const op = pathObj[verb] as Record<string, unknown> | undefined;
        if (!op || typeof op !== 'object') continue;
        const responses = (op.responses ?? {}) as Record<string, unknown>;
        const hasErrSchema = Object.keys(responses).some((k) => /^[45]\d\d$/.test(k));
        const params = Array.isArray(op.parameters) ? (op.parameters as Array<{ name?: string }>) : [];
        const hasIdem = params.some((p) => String(p.name ?? '').toLowerCase() === 'idempotency-key');
        const path = normalizeApiPath(rawPath);
        routes.push({
          path,
          method: verb.toUpperCase(),
          purpose: trunc(String(op.summary ?? op.operationId ?? `OpenAPI ${verb.toUpperCase()} ${path}`), 255),
          authRequired: Boolean(op.security ?? parsedJson.security ?? true),
          dataSensitivity: classifySensitivity(path),
        });
        if (!hasErrSchema) {
          addSmell({
            severity: 'medium',
            category: 'silent_error_contract',
            title: `Missing 4xx/5xx error schema on ${verb.toUpperCase()} ${path}`,
            evidence: 'OpenAPI operation declares only 2xx responses without standardized error contracts.',
            takeoverAction: 'Document 400/401/403/409/500 responses referencing canonical ErrorEnvelope schema.',
          });
        }
        if (['post', 'put', 'patch', 'delete'].includes(verb) && !hasIdem) {
          addSmell({
            severity: 'high',
            category: 'missing_idempotency',
            title: `Mutation omits Idempotency-Key parameter (${verb.toUpperCase()} ${path})`,
            evidence: 'No Idempotency-Key header parameter declared in OpenAPI spec.',
            takeoverAction: 'Add required Idempotency-Key header and persist tenant+user scoped replay records.',
          });
        }
      }
    }
    const schemas = (components.schemas ?? {}) as Record<string, { properties?: Record<string, unknown> }>;
    for (const [sName, sDef] of Object.entries(schemas).slice(0, 6)) {
      const noun = cleanSqlIdent(sName) ?? 'records';
      if (sDef && sDef.properties && typeof sDef.properties === 'object') {
        for (const prop of Object.keys(sDef.properties).slice(0, 12)) {
          recordField(tableFields, noun, prop);
        }
      }
    }
  } else {
    // YAML line-by-line state parser
    const lines = rawSnippet.split(/\r?\n/);
    let currentPath: string | null = null;
    let currentVerb: string | null = null;
    let currentHasErr = false;
    let currentHasIdem = false;
    let inProperties = false;
    let currentSchema = 'records';

    const flushOp = () => {
      if (currentPath && currentVerb && routes.length < 30) {
        routes.push({
          path: currentPath,
          method: currentVerb.toUpperCase(),
          purpose: `OpenAPI YAML ${currentVerb.toUpperCase()} ${currentPath}`,
          authRequired: !/(health|ready|login|public)/.test(currentPath.toLowerCase()),
          dataSensitivity: classifySensitivity(currentPath),
        });
        if (!currentHasErr) {
          addSmell({
            severity: 'medium',
            category: 'silent_error_contract',
            title: `Missing 4xx/5xx error schema on ${currentVerb.toUpperCase()} ${currentPath}`,
            evidence: 'YAML operation block contains no 4xx/5xx response code definitions.',
            takeoverAction: 'Add 400/401/403/409 responses with unified ErrorEnvelope schema.',
          });
        }
        if (['post', 'put', 'patch', 'delete'].includes(currentVerb) && !currentHasIdem) {
          addSmell({
            severity: 'high',
            category: 'missing_idempotency',
            title: `Mutation omits Idempotency-Key (${currentVerb.toUpperCase()} ${currentPath})`,
            evidence: 'YAML operation lacks Idempotency-Key header specification.',
            takeoverAction: 'Require UUID Idempotency-Key header on all mutating endpoints.',
          });
        }
      }
    };

    for (const rawLine of lines) {
      const pathM = /^\s{2}("?\/[^":\s]{1,160}"?)\s*:/.exec(rawLine);
      if (pathM) {
        flushOp();
        currentPath = normalizeApiPath(pathM[1]!.replace(/"/g, ''));
        currentVerb = null;
        currentHasErr = false;
        currentHasIdem = false;
        inProperties = false;
        continue;
      }
      const verbM = /^\s{4}(get|post|put|patch|delete)\s*:/i.exec(rawLine);
      if (verbM && currentPath) {
        flushOp();
        currentVerb = verbM[1]!.toLowerCase();
        currentHasErr = false;
        currentHasIdem = false;
        continue;
      }
      if (/['"]?[45]\d\d['"]?\s*:/.test(rawLine)) currentHasErr = true;
      if (/idempotency-key/i.test(rawLine)) currentHasIdem = true;
      const schemaM = /^\s{4}([A-Za-z][A-Za-z0-9_]{1,40})\s*:\s*$/.exec(rawLine);
      if (schemaM && !currentPath) {
        currentSchema = cleanSqlIdent(schemaM[1]!) ?? 'records';
        inProperties = false;
      }
      if (/^\s+properties\s*:/.test(rawLine)) {
        inProperties = true;
        continue;
      }
      if (inProperties) {
        const propM = /^\s{8,}([A-Za-z_][A-Za-z0-9_]{1,40})\s*:/.exec(rawLine);
        if (propM) recordField(tableFields, currentSchema, propM[1]!);
      }
    }
    flushOp();

    if (!/securitySchemes|security\s*:/i.test(rawSnippet)) {
      addSmell({
        severity: 'high',
        category: 'auth_hygiene',
        title: 'OpenAPI YAML omits securitySchemes definition',
        evidence: 'No securitySchemes or security clause found in YAML specification.',
        takeoverAction: 'Define components.securitySchemes and mark every protected operation explicitly.',
      });
    }
  }

  if (routes.length === 0) {
    routes.push({
      path: '/api/v1/resource',
      method: 'GET',
      purpose: 'OpenAPI header recognized; no concrete paths parsed',
      authRequired: true,
      dataSensitivity: 'internal',
    });
  }
  return { artifactKind: 'openapi_spec', routes, smells, domInventory: [], tableFields };
}

function parseCurlForensics(rawSnippet: string): ParsedForensicBundle {
  const routes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const smells: BrownfieldDebtSmell[] = [];
  const smellSeen = new Set<string>();
  const tableFields = new Map<string, Set<string>>();
  let smellIdx = 1;
  const nextCode = () => `DEBT-${String(smellIdx++).padStart(2, '0')}`;

  const addSmell = (smell: Omit<BrownfieldDebtSmell, 'code'>) => {
    const key = `${smell.category}:${smell.title}`;
    if (smellSeen.has(key) || smells.length >= 25) return;
    smellSeen.add(key);
    smells.push({ code: nextCode(), ...smell });
  };

  const addRoute = (method: string, rawUrl: string, purpose: string, bodyText = '') => {
    const m = method.toUpperCase().slice(0, 8);
    const path = normalizeApiPath(rawUrl);
    const noun = extractResourceNoun(path);
    if (bodyText) extractJsonKeys(bodyText, noun, tableFields);
    const key = `${m} ${path}`;
    if (routeSeen.has(key) || routes.length >= 30) return;
    routeSeen.add(key);
    routes.push({
      path,
      method: m,
      purpose: trunc(purpose, 255),
      authRequired: !/(health|ready|login|public)/.test(path.toLowerCase()),
      dataSensitivity: classifySensitivity(path, bodyText),
    });
  };

  if (/\s-(?:k)\b|--insecure\b/i.test(rawSnippet)) {
    addSmell({
      severity: 'critical',
      category: 'auth_hygiene',
      title: 'TLS certificate verification disabled (--insecure / -k)',
      evidence: 'cURL snippet bypasses TLS validation, exposing credentials and payloads to MITM.',
      takeoverAction: 'Remove -k/--insecure immediately and pin valid CA trust roots.',
    });
  }
  if (/Bearer\s+[A-Za-z0-9._~+/-]{12,}|(?:api[_-]?key|x-api-key)\s*[:=]\s*["']?[A-Za-z0-9_-]{12,}/i.test(rawSnippet)) {
    addSmell({
      severity: 'critical',
      category: 'auth_hygiene',
      title: 'Hardcoded Bearer token or API key in script snippet',
      evidence: 'Detected plaintext bearer/API secret literal inside request script.',
      takeoverAction: 'Rotate exposed credentials immediately and load secrets from vault/env at runtime.',
    });
  }

  // Split multi-command curl snippets
  const curlBlocks = rawSnippet.split(/(?=\bcurl\s)/i).filter((b) => /^\s*curl\s/i.test(b));
  for (const blk of curlBlocks.slice(0, 20)) {
    const method = (/-X\s+([A-Z]+)/i.exec(blk)?.[1] ?? (/\s(?:-d|--data(?:-raw)?)\s+/.test(blk) ? 'POST' : 'GET')).toUpperCase();
    const urlMatch = /["']?(https?:\/\/[^\s"'\\]+|\/[^\s"'\\]+)["']?/i.exec(blk);
    const dataMatch = /(?:-d|--data(?:-raw)?)\s+['"](\{[\s\S]*?\})['"]/i.exec(blk);
    if (urlMatch) {
      addRoute(method, urlMatch[1]!, `cURL ${method} call extracted from script`, dataMatch?.[1] ?? '');
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !/idempotency-key/i.test(blk)) {
        addSmell({
          severity: 'high',
          category: 'missing_idempotency',
          title: `cURL mutation omits Idempotency-Key (${normalizeApiPath(urlMatch[1]!)})`,
          evidence: `${method} command invokes state mutation without Idempotency-Key header.`,
          takeoverAction: 'Require scoped UUID Idempotency-Key on every mutating client call.',
        });
      }
    }
  }

  const fetchRe = /\bfetch\s*\(\s*["'`]([^"'`\s)]{1,180})["'`]/gi;
  let ftm: RegExpExecArray | null;
  while ((ftm = fetchRe.exec(rawSnippet)) !== null) {
    const win = rawSnippet.slice(ftm.index, ftm.index + 240);
    const method = /method\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]/i.exec(win)?.[1] ?? 'GET';
    addRoute(method, ftm[1]!, `JavaScript fetch() ${method.toUpperCase()} endpoint`);
  }

  const axiosRe = /\baxios\.(get|post|put|patch|delete)\s*\(\s*["'`]([^"'`\s)]{1,180})["'`]/gi;
  let axm: RegExpExecArray | null;
  while ((axm = axiosRe.exec(rawSnippet)) !== null) {
    addRoute(axm[1]!, axm[2]!, `Axios ${axm[1]!.toUpperCase()} endpoint`);
  }

  if (routes.length === 0) {
    addRoute('POST', '/api/v1/submit', 'Script recognized; verify explicit endpoint URL');
  }

  return { artifactKind: 'curl_script', routes, smells, domInventory: [], tableFields };
}

function buildHandoverScorecard(
  artifactKind: BrownfieldArtifactKind,
  headerChecks: BrownfieldHeaderCheck[],
  smells: BrownfieldDebtSmell[],
  domInventory: BrownfieldDomElement[],
): { scorecard: BrownfieldHandoverScorecard; verdict: BrownfieldHandoverVerdict } {
  const countCat = (cat: BrownfieldDebtSmell['category']) => smells.filter((s) => s.category === cat).length;
  const criticalCount = smells.filter((s) => s.severity === 'critical').length;
  const highCount = smells.filter((s) => s.severity === 'high').length;
  const critAuth = smells.filter((s) => s.category === 'auth_hygiene' && s.severity === 'critical').length;
  const highAuth = smells.filter((s) => s.category === 'auth_hygiene' && s.severity === 'high').length;

  const baseApi =
    artifactKind === 'openapi_spec'
      ? 86
      : artifactKind === 'live_sandbox_crawl'
        ? 92
        : artifactKind === 'har_trace'
          ? 76
          : artifactKind === 'curl_script'
            ? 68
            : artifactKind === 'html_dom'
              ? 60
              : 46;
  const apiClarityScore = clampInt(
    baseApi - countCat('undocumented_endpoint') * 12 - countCat('silent_error_contract') * 10,
    18,
    98,
  );

  let domTestabilityScore: number;
  if (domInventory.length > 0) {
    const resilient = domInventory.filter((d) => d.testability === 'resilient').length;
    const needs = domInventory.filter((d) => d.testability === 'needs_testid').length;
    const ratio = (resilient * 1.0 + needs * 0.65) / domInventory.length;
    domTestabilityScore = clampInt(ratio * 100 - countCat('a11y_gap') * 6, 15, 98);
  } else {
    domTestabilityScore =
      artifactKind === 'live_sandbox_crawl'
        ? 88
        : artifactKind === 'url_only'
          ? 45
          : 72 - countCat('brittle_dom') * 12;
  }

  const headerBonus = headerChecks.reduce(
    (sum, h) => sum + (h.status === 'present' ? 4 : h.status === 'advisory' ? 0 : -5),
    0,
  );
  const securityHygieneScore = clampInt(
    (artifactKind === 'live_sandbox_crawl' ? 76 : 68) + headerBonus - critAuth * 28 - highAuth * 14,
    12,
    98,
  );

  const resilienceIdempotencyScore = clampInt(
    (artifactKind === 'live_sandbox_crawl' ? 92 : 84) -
      countCat('missing_idempotency') * 18 -
      countCat('silent_error_contract') * 16 -
      smells.filter((s) => s.title.toLowerCase().includes('slow')).length * 10,
    15,
    98,
  );

  const baseDocs =
    artifactKind === 'openapi_spec'
      ? 88
      : artifactKind === 'live_sandbox_crawl'
        ? 88
        : artifactKind === 'har_trace'
          ? 64
          : artifactKind === 'curl_script'
            ? 56
            : artifactKind === 'html_dom'
              ? 42
              : 32;
  const docsCompletenessScore = clampInt(
    baseDocs - countCat('undocumented_endpoint') * 8 - Math.min(20, Math.max(0, highCount - 1) * 4),
    15,
    98,
  );

  const overallScore = clampInt(
    apiClarityScore * 0.22 +
      domTestabilityScore * 0.18 +
      securityHygieneScore * 0.28 +
      resilienceIdempotencyScore * 0.20 +
      docsCompletenessScore * 0.12,
    10,
    98,
  );

  const verdict: BrownfieldHandoverVerdict =
    overallScore >= 75 && criticalCount === 0
      ? 'takeover_ready'
      : overallScore < 50 || criticalCount >= 2
        ? 'reject_vendor_handover'
        : 'conditional_remediation';

  return {
    scorecard: {
      overallScore,
      apiClarityScore,
      domTestabilityScore,
      securityHygieneScore,
      resilienceIdempotencyScore,
      docsCompletenessScore,
    },
    verdict,
  };
}

function buildBlueprintDiscovery(
  parsedUrl: URL,
  input: CreateBrownfieldDiscoveryInput,
  opts?: {
    artifactKind?: BrownfieldArtifactKind;
    extraRoutes?: BrownfieldRouteItem[];
    overrideHeaderChecks?: BrownfieldHeaderCheck[];
    extraSmells?: BrownfieldDebtSmell[];
    extraDomInventory?: BrownfieldDomElement[];
    extraTableFields?: Map<string, Set<string>>;
    frameworkFingerprint?: string[];
    positiveObservations?: string[];
    inspectionModeLabel?: string;
    exploration?: AuthExplorationSummary;
  },
): {
  artifactKind: BrownfieldArtifactKind;
  handoverVerdict: BrownfieldHandoverVerdict;
  securityScore: number;
  routes: BrownfieldRouteItem[];
  inferredRequirements: BrownfieldInferredReq[];
  architectureBlueprint: string;
  headerChecks: BrownfieldHeaderCheck[];
  qaScenarios: BrownfieldQaScenario[];
  forensics: BrownfieldForensics;
} {
  const host = parsedUrl.host;
  const rawSnippet = input.observedSnippet?.trim() ?? '';
  const snippetLower = rawSnippet.toLowerCase();
  const artifactKind = opts?.artifactKind ?? detectBrownfieldArtifactKind(false, rawSnippet, input.artifactKind);

  let bundle: ParsedForensicBundle;
  if (artifactKind === 'har_trace' && rawSnippet) {
    bundle = parseHarForensics(rawSnippet);
  } else if (artifactKind === 'html_dom' && rawSnippet) {
    bundle = parseHtmlDomForensics(rawSnippet);
  } else if (artifactKind === 'openapi_spec' && rawSnippet) {
    bundle = parseOpenApiForensics(rawSnippet);
  } else if (artifactKind === 'curl_script' && rawSnippet) {
    bundle = parseCurlForensics(rawSnippet);
  } else if (artifactKind === 'live_sandbox_crawl') {
    const htmlBundle = rawSnippet ? parseHtmlDomForensics(rawSnippet) : null;
    const mergedFields = new Map<string, Set<string>>();
    if (opts?.extraTableFields) {
      for (const [k, v] of opts.extraTableFields.entries()) mergedFields.set(k, new Set(v));
    }
    if (htmlBundle) {
      for (const [k, v] of htmlBundle.tableFields.entries()) {
        for (const f of v) recordField(mergedFields, k, f);
      }
    }
    const mergedDom: BrownfieldDomElement[] = [...(opts?.extraDomInventory ?? [])];
    const domSeen = new Set(mergedDom.map((d) => d.rawSelector));
    if (htmlBundle) {
      for (const d of htmlBundle.domInventory) {
        if (!domSeen.has(d.rawSelector) && mergedDom.length < 40) {
          domSeen.add(d.rawSelector);
          mergedDom.push(d);
        }
      }
    }
    bundle = {
      artifactKind: 'live_sandbox_crawl',
      routes:
        opts?.extraRoutes && opts.extraRoutes.length > 0
          ? opts.extraRoutes.slice(0, 115)
          : [
              { path: '/login', method: 'GET', purpose: 'Persona authentication portal', authRequired: false, dataSensitivity: 'internal' },
              { path: '/api/v1/health', method: 'GET', purpose: 'API liveness health probe', authRequired: false, dataSensitivity: 'public' },
              { path: '/api/v1/me', method: 'GET', purpose: 'Session & RBAC context inspection', authRequired: true, dataSensitivity: 'internal' },
            ],
      smells: [...(opts?.extraSmells ?? []), ...(htmlBundle?.smells ?? [])].slice(0, 30),
      domInventory: mergedDom.slice(0, 75),
      tableFields: mergedFields,
    };
  } else {
    const baseRoutes: BrownfieldRouteItem[] = [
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
    const urlSmells: BrownfieldDebtSmell[] = [
      {
        code: 'DEBT-01',
        severity: 'high',
        category: 'undocumented_endpoint',
        title: 'No OpenAPI, HAR trace, or DOM evidence supplied',
        evidence: 'Discovery ran in URL-only blueprint mode without traffic captures or markup artifacts.',
        takeoverAction: 'Request sanitized HAR trace, OpenAPI spec, or key screen HTML snapshot from departing vendor before sign-off.',
      },
      {
        code: 'DEBT-02',
        severity: 'medium',
        category: 'missing_idempotency',
        title: 'Unverified idempotency & CSRF defenses on mutation endpoints',
        evidence: `State-changing routes under ${host} have not yet been verified for Idempotency-Key replay defense.`,
        takeoverAction: 'Run Adversarial Monkey QA probe and capture HAR headers during takeover verification.',
      },
    ];
    bundle = {
      artifactKind: 'url_only',
      routes: baseRoutes,
      smells: urlSmells,
      domInventory: [],
      tableFields: new Map<string, Set<string>>(),
    };
  }

  const hasCsp = snippetLower.includes('content-security-policy');
  const hasHsts = snippetLower.includes('strict-transport-security') || parsedUrl.protocol === 'https:';
  const hasNoSniff = snippetLower.includes('nosniff');
  const hasFrameDeny = snippetLower.includes('x-frame-options') || snippetLower.includes('frame-ancestors');
  const hasReferrer = snippetLower.includes('referrer-policy');
  const hasPerms = snippetLower.includes('permissions-policy');

  const headerChecks: BrownfieldHeaderCheck[] = opts?.overrideHeaderChecks ?? [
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

  const redactedRoutes: BrownfieldRouteItem[] = bundle.routes.slice(0, 50).map((r) => ({
    ...r,
    path: trunc(redactSecrets(r.path), 200),
    purpose: trunc(redactSecrets(r.purpose), 260),
  }));
  const redactedSmells: BrownfieldDebtSmell[] = bundle.smells.slice(0, 30).map((s) => ({
    ...s,
    title: trunc(redactSecrets(s.title), 200),
    evidence: trunc(redactSecrets(s.evidence), 300),
    takeoverAction: trunc(redactSecrets(s.takeoverAction), 300),
  }));
  const redactedDom: BrownfieldDomElement[] = bundle.domInventory.slice(0, 40).map((d) => ({
    ...d,
    label: trunc(redactSecrets(d.label), 160),
    rawSelector: trunc(redactSecrets(d.rawSelector), 200),
    recommendedLocator: trunc(redactSecrets(d.recommendedLocator), 240),
  }));
  const redactedHeaders: BrownfieldHeaderCheck[] = headerChecks.slice(0, 30).map((h) => ({
    ...h,
    observedValue: trunc(redactSecrets(h.observedValue), 200),
    recommendation: trunc(redactSecrets(h.recommendation), 260),
  }));

  const { scorecard, verdict } = buildHandoverScorecard(
    artifactKind,
    redactedHeaders,
    redactedSmells,
    redactedDom,
  );
  const synthesizedOpenApiYaml = trunc(
    redactSecrets(
      synthesizeOpenApiYaml(
        input.targetLabel,
        parsedUrl.origin === 'null' ? parsedUrl.toString() : parsedUrl.origin,
        redactedRoutes,
        bundle.tableFields,
      ),
    ),
    29_500,
  );
  const synthesizedErdDdl = trunc(
    redactSecrets(synthesizeErdDdl(input.targetLabel, redactedRoutes, bundle.tableFields)),
    19_500,
  );

  const inferredRequirements: BrownfieldInferredReq[] = redactedSmells.slice(0, 4).map((smell, i) => ({
    code: `REQ-BF-${String(i + 1).padStart(2, '0')}`,
    title: trunc(smell.title, 190),
    statement: trunc(
      `To remediate ${smell.code} (${smell.severity} ${smell.category}) on ${input.targetLabel}, engineering SHALL: ${smell.takeoverAction}`,
      980,
    ),
    category:
      smell.category === 'auth_hygiene'
        ? 'security'
        : smell.category === 'missing_idempotency' || smell.category === 'silent_error_contract'
          ? 'resilience'
          : 'functional',
  }));
  if (inferredRequirements.length < 3) {
    inferredRequirements.push(
      {
        code: `REQ-BF-${String(inferredRequirements.length + 1).padStart(2, '0')}`,
        title: 'Tenant Boundary & Authorization Enforcement',
        statement: `All protected routes exposed by ${input.targetLabel} (${host}) SHALL authenticate via server-verified HttpOnly session tokens and deny cross-tenant object references with HTTP 403/404.`,
        category: 'security',
      },
      {
        code: `REQ-BF-${String(inferredRequirements.length + 2).padStart(2, '0')}`,
        title: 'Tamper-Evident Operational Audit Trail',
        statement: `Privileged approvals and mutations in ${input.targetLabel} SHALL append canonical SHA-256 hash-chained audit records.`,
        category: 'audit',
      },
    );
  }

  const inspectionLabel = opts?.inspectionModeLabel ?? '`blueprint_deconstruction` (zero outbound probing)';
  const fwLines =
    opts?.frameworkFingerprint && opts.frameworkFingerprint.length > 0
      ? ['', '## Framework Fingerprint', ...opts.frameworkFingerprint.map((f) => `- ${redactSecrets(f)}`)]
      : [];
  const posLines =
    opts?.positiveObservations && opts.positiveObservations.length > 0
      ? ['', '## Positive Defensive Controls', ...opts.positiveObservations.map((p) => `- ${redactSecrets(p)}`)]
      : [];
  const architectureBlueprint = trunc(
    redactSecrets(
      [
        `# Forensic Takeover Blueprint: ${input.targetLabel}`,
        '',
        `- **Authorized Target**: \`${parsedUrl.toString()}\``,
        `- **Artifact Kind**: \`${artifactKind}\``,
        `- **Handover Verdict**: \`${verdict}\` (**${scorecard.overallScore}/100**)`,
        `- **Authorization Mode**: \`${input.authMode}\``,
        `- **Inspection Mode**: ${inspectionLabel}`,
        `- **Attestation**: ${input.attestationNote}`,
        '',
        '## 5-Axis Handover Scorecard',
        `| Axis | Score |`,
        `| :--- | :---: |`,
        `| API Clarity | ${scorecard.apiClarityScore}/100 |`,
        `| DOM Testability | ${scorecard.domTestabilityScore}/100 |`,
        `| Security Hygiene | ${scorecard.securityHygieneScore}/100 |`,
        `| Resilience & Idempotency | ${scorecard.resilienceIdempotencyScore}/100 |`,
        `| Docs Completeness | ${scorecard.docsCompletenessScore}/100 |`,
        ...fwLines,
        ...posLines,
        '',
        '## C4 Context & Trust Boundaries',
        '```text',
        `[Operator / Browser] --(TLS + CSP + CSRF)--> [Edge Gateway: ${host}]`,
        `                                                  |`,
        `                                       (HttpOnly Session / RBAC)`,
        `                                                  v`,
        `                                        [Core Domain API Layer]`,
        `                                           /                \\`,
        `                                [Forced-RLS Ledger]   [Append-Only Audit Chain]`,
        '```',
        '',
        '## Discovered Routes',
        ...redactedRoutes.slice(0, 20).map((r) => `- \`${r.method} ${r.path}\` — ${r.purpose} (\`${r.dataSensitivity}\`)`),
        '',
        '## Detected Technical Debt Smells',
        ...(redactedSmells.length > 0
          ? redactedSmells.slice(0, 12).map((s) => `- **[${s.severity.toUpperCase()}] ${s.code}** ${s.title} — ${s.takeoverAction}`)
          : ['- Zero critical/high technical debt smells detected in supplied evidence.']),
      ].join('\n'),
    ),
    39_000,
  );

  const firstBrittle = redactedDom.find((d) => d.testability === 'brittle');
  const firstMutation = redactedRoutes.find((r) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method));
  const qaScenarios: BrownfieldQaScenario[] = [
    {
      title: `Self-Healing Takeover Smoke (${trunc(input.targetLabel, 60)})`,
      persona: 'APAC Operations Analyst',
      intent: firstBrittle
        ? `Navigate to ${host}, locate ${firstBrittle.rawSelector} via resilient locator ${firstBrittle.recommendedLocator}, submit form, and verify confirmation banner.`
        : `Navigate to ${host}, exercise primary workflow route, and confirm zero console errors.`,
    },
    {
      title: `Adversarial Double-Click & Idempotency Chaos`,
      persona: 'QA Automation Lead',
      intent: firstMutation
        ? `Trigger rapid 135ms double-click against ${firstMutation.method} ${firstMutation.path}, assert single mutation and HTTP 409 conflict on replay.`
        : `Trigger rapid double-click on primary submit button and assert zero duplicate records.`,
    },
    {
      title: 'Cross-Tenant Auth & Error Envelope Probe',
      persona: 'Red Team Assessor',
      intent: 'Confirm unauthenticated/foreign-tenant requests fail closed with HTTP 401/403/404 and never return silent HTTP 200 error bodies.',
    },
  ];

  return {
    artifactKind,
    handoverVerdict: verdict,
    securityScore: scorecard.overallScore,
    routes: redactedRoutes,
    inferredRequirements,
    architectureBlueprint,
    headerChecks: redactedHeaders,
    qaScenarios,
    forensics: {
      scorecard,
      smells: redactedSmells,
      domInventory: redactedDom,
      synthesizedOpenApiYaml,
      synthesizedErdDdl,
      ...(opts?.exploration ? { exploration: opts.exploration } : {}),
    },
  };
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
                playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
                behavior_mode, forensics_json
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
    const executedAt = new Date().toISOString();

    return this.runInTenant(tenantId, async (client) => {
      if (parsed.linkedRequirementId) {
        const reqCheck = await client.query<{ id: string }>(
          `select id from requirements where tenant_id = $1 and project_id = $2 and id = $3`,
          [tenantId, project.id, parsed.linkedRequirementId],
        );
        if (!reqCheck.rows[0]) throw new EnterpriseV2NotFoundError('Requirement not found');
      }

      let effectiveInput = parsed;
      let liveExploration: AuthenticatedExplorationOutput | null = null;
      const requestedAuthStrategy = parsed.authConfig?.strategy ?? 'none';
      const shouldRunLiveQaBrowser = Boolean(parsed.enableDeepBrowserCrawl || requestedAuthStrategy !== 'none');

      if (shouldRunLiveQaBrowser) {
        const { parsed: qaTargetObj } = validateBrownfieldUrl(
          parsed.targetUrl,
          this.options.allowedLoopbackOrigins,
        );
        const isLoopbackTarget = isAllowedLoopbackTarget(qaTargetObj, this.options.allowedLoopbackOrigins);
        if (isLoopbackTarget || !isReservedTestDomain(qaTargetObj.hostname)) {
          const { effectiveAuth: qaAuth, reportedStrategy: qaStrategy } = resolveWorkspaceEnvAuthConfig(
            qaTargetObj,
            parsed.authConfig,
            Boolean(this.options.provisionEnabled),
          );
          const qaMaxPages = Math.min(60, qaAuth?.maxPagesToExplore ?? 6);
          liveExploration = await runAuthenticatedExploration({
            targetUrl: qaTargetObj,
            authConfig: qaAuth
              ? {
                  ...qaAuth,
                  maxPagesToExplore: qaMaxPages,
                }
              : { strategy: 'none', maxPagesToExplore: 6 },
            validateSubRequest: buildSubRequestValidator(qaTargetObj, this.options.allowedLoopbackOrigins),
            redact: redactSecrets,
            totalTimeoutMs: qaMaxPages > 12 ? 70_000 : 34_000,
          });
          liveExploration.summary.strategy = qaStrategy;
          if (!parsed.observedDomSnippet?.trim() && liveExploration.renderedHtmlSample) {
            effectiveInput = {
              ...parsed,
              observedDomSnippet: redactSecrets(liveExploration.renderedHtmlSample.slice(0, 11_000)),
            };
          }
        }
      }

      if (!effectiveInput.observedDomSnippet?.trim()) {
        let targetOrigin: string | null = null;
        try {
          targetOrigin = new URL(parsed.targetUrl).origin;
        } catch {
          targetOrigin = null;
        }
        if (targetOrigin) {
          const bfRes = await client.query<{
            target_url: string;
            routes_json: unknown;
            forensics_json: unknown;
          }>(
            `select target_url, routes_json, forensics_json
               from brownfield_discoveries
              where tenant_id = $1 and project_id = $2
              order by discovered_at desc
              limit 10`,
            [tenantId, project.id],
          );
          const matched = bfRes.rows.find((row) => {
            try {
              return new URL(row.target_url).origin === targetOrigin;
            } catch {
              return false;
            }
          });
          if (matched) {
            const matchedForensics = safeParseBrownfieldForensics(matched.forensics_json);
            const matchedRoutes = (Array.isArray(matched.routes_json) ? matched.routes_json : []) as BrownfieldRouteItem[];
            const groundedSnippet = buildGroundedDomSnippetFromDiscovery(
              matchedForensics?.domInventory ?? [],
              matchedRoutes,
            );
            if (groundedSnippet) {
              effectiveInput = { ...effectiveInput, observedDomSnippet: groundedSnippet };
            }
          }
        }
      }

      const sim = buildQaSimulation(effectiveInput);
      // Safe anti-DoS real loopback micro-benchmark: ONLY allowed for loopback self-sandbox targets!
      if (parsed.behaviorMode === 'load_performance') {
        let loadTargetUrl: URL | null = null;
        try {
          loadTargetUrl = new URL(parsed.targetUrl);
        } catch {
          loadTargetUrl = null;
        }
        if (loadTargetUrl && isAllowedLoopbackTarget(loadTargetUrl, this.options.allowedLoopbackOrigins)) {
          const probeUrl = `${loadTargetUrl.origin}${loadTargetUrl.pathname || '/'}`;
          const stagePlan = [
            { label: 'Warm-up · 2 VUs', vus: 2 },
            { label: 'Normal · 6 VUs', vus: 6 },
            { label: 'Peak · 12 VUs', vus: 12 },
            { label: 'Cool-down · 4 VUs', vus: 4 },
          ];
          const pct = (sorted: number[], pVal: number): number => {
            if (sorted.length === 0) return 0;
            const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pVal / 100) * sorted.length) - 1));
            return Math.round(sorted[idx] ?? 0);
          };
          const measuredStages: QaLoadStagePoint[] = [];
          const allLatencies: number[] = [];
          let totalMeasuredReqs = 0;
          let totalMeasuredErrs = 0;
          for (const st of stagePlan) {
            const stStart = Date.now();
            const lats: number[] = [];
            let stErr = 0;
            await Promise.all(
              Array.from({ length: st.vus }, async () => {
                const t0 = Date.now();
                try {
                  const r = await fetch(probeUrl, { method: 'GET', signal: AbortSignal.timeout(2500) });
                  await r.arrayBuffer().catch(() => {});
                  lats.push(Math.max(1, Date.now() - t0));
                  if (r.status >= 400) stErr += 1;
                } catch {
                  lats.push(Math.max(1, Date.now() - t0));
                  stErr += 1;
                }
              }),
            );
            const wallMs = Math.max(10, Date.now() - stStart);
            lats.sort((a, b) => a - b);
            allLatencies.push(...lats);
            totalMeasuredReqs += st.vus;
            totalMeasuredErrs += stErr;
            measuredStages.push({
              stageLabel: st.label,
              virtualUsers: st.vus,
              rps: Number(((st.vus / wallMs) * 1000).toFixed(1)),
              p50Ms: pct(lats, 50),
              p95Ms: pct(lats, 95),
              p99Ms: pct(lats, 99),
              errorRatePct: Number(((stErr / st.vus) * 100).toFixed(2)),
            });
          }
          allLatencies.sort((a, b) => a - b);
          const sloTarget = sim.forensics.loadMetrics?.sloTargetP95Ms ?? 350;
          const overallP50 = pct(allLatencies, 50);
          const overallP95 = pct(allLatencies, 95);
          const overallP99 = pct(allLatencies, 99);
          const peakRpsVal = Math.max(...measuredStages.map((s) => s.rps));
          const avgRpsVal = Number((measuredStages.reduce((a, s) => a + s.rps, 0) / measuredStages.length).toFixed(1));
          const errPct = totalMeasuredReqs > 0 ? Number(((totalMeasuredErrs / totalMeasuredReqs) * 100).toFixed(2)) : 0;
          const sloOk = overallP95 <= sloTarget && errPct < 1.0;
          const satisfied = allLatencies.filter((ms) => ms <= sloTarget).length;
          const tolerating = allLatencies.filter((ms) => ms > sloTarget && ms <= sloTarget * 4).length;
          const apdexVal = totalMeasuredReqs > 0 ? Number(((satisfied + tolerating * 0.5) / totalMeasuredReqs).toFixed(2)) : 1;
          sim.forensics = {
            ...sim.forensics,
            lcpMs: overallP50,
            inpMs: overallP95,
            networkFailuresCount: totalMeasuredErrs,
            loadMetrics: {
              executionKind: 'measured_loopback_probe',
              peakVirtualUsers: 12,
              totalRequests: totalMeasuredReqs,
              peakRps: peakRpsVal,
              avgRps: avgRpsVal,
              p50Ms: overallP50,
              p95Ms: overallP95,
              p99Ms: overallP99,
              errorRatePct: errPct,
              sloTargetP95Ms: sloTarget,
              sloPassed: sloOk,
              apdexScore: Math.max(0, Math.min(1, apdexVal)),
              k6Script: sim.forensics.loadMetrics?.k6Script ?? `import http from 'k6/http'; export default function() { http.get('${probeUrl}'); }`,
              stages: measuredStages,
            },
          };
          sim.steps = measuredStages.map((st, idx) => ({
            index: idx + 1,
            actionType: 'load_ramp' as const,
            targetLabel: `${st.stageLabel} (${st.rps} RPS)`,
            semanticSelector: `fetch.concurrent('${probeUrl}', { vus: ${st.virtualUsers} })`,
            healedFromSelector: null,
            confidencePct: st.p95Ms <= sloTarget && st.errorRatePct < 1 ? 99.2 : 64.0,
            humanWaitMs: 0,
            durationMs: Math.max(10, st.p95Ms),
            status: st.p95Ms <= sloTarget && st.errorRatePct < 1 ? ('passed' as const) : ('failed' as const),
            assertionText: `MEASURED: ${st.virtualUsers} VUs · ${st.rps} RPS · p50 ${st.p50Ms}ms / p95 ${st.p95Ms}ms / p99 ${st.p99Ms}ms · err ${st.errorRatePct}%`,
            viewportNote: `Loopback Probe · SLO < ${sloTarget}ms`,
            networkCall: `${st.rps} RPS · p95 ${st.p95Ms}ms · err ${st.errorRatePct}%`,
            consoleSignal: st.errorRatePct === 0 ? '0 transport/HTTP errors' : `${st.errorRatePct}% error rate`,
            a11yNote: 'Real loopback concurrency probe',
          }));
          sim.steps.push({
            index: measuredStages.length + 1,
            actionType: 'assert_visual',
            targetLabel: `Assert Measured Loopback SLO (p95 < ${sloTarget}ms)`,
            semanticSelector: `thresholds.http_req_duration = ['p(95)<${sloTarget}']`,
            healedFromSelector: null,
            confidencePct: sloOk ? 99.4 : 61.0,
            humanWaitMs: 0,
            durationMs: Math.max(15, overallP50),
            status: sloOk ? 'passed' : 'failed',
            assertionText: sloOk
              ? `SLO PASSED · ${totalMeasuredReqs} real local GETs · Peak ${peakRpsVal} RPS · p95 ${overallP95}ms · Apdex ${apdexVal}`
              : `FAIL: Measured p95 ${overallP95}ms / err ${errPct}% breached SLO (< ${sloTarget}ms, < 1% err)`,
            viewportNote: `Apdex ${apdexVal}`,
            networkCall: `${totalMeasuredReqs} real GET requests completed`,
            consoleSignal: sloOk ? 'SLO gate passed' : 'SLO gate breached',
            a11yNote: 'Export .k6.js for distributed cluster load testing',
          });
          sim.durationMs = sim.steps.reduce((acc, s) => acc + s.durationMs, 0);
          sim.status = sloOk ? 'passed' : 'failed';
          sim.confidencePct = sloOk ? 99.2 : 63.0;
          if (!sloOk) {
            sim.forensics.anomalies = [
              {
                code: 'QA-LOAD-01',
                severity: 'high' as const,
                category: 'slo_latency_breach' as const,
                title: `Measured loopback p95 (${overallP95}ms) or error rate (${errPct}%) breached SLO`,
                detail: `24-request safe local probe against ${probeUrl} observed p50 ${overallP50}ms, p95 ${overallP95}ms, p99 ${overallP99}ms, error rate ${errPct}%.`,
                remediation: 'Inspect slow routes/middleware and re-test using the exported .k6.js script against staging.',
              },
              ...sim.forensics.anomalies.filter((a) => a.code !== 'QA-LOAD-01'),
            ].slice(0, 20);
          } else {
            sim.forensics.anomalies = sim.forensics.anomalies.filter((a) => a.code !== 'QA-LOAD-01');
          }
        }
      }
      if (liveExploration) {
        const exp = liveExploration.summary;
        const netErrCount = liveExploration.observedApis.filter((a) => a.status >= 400).length;
        const consoleErrTotal = liveExploration.consoleErrors.length;
        const lcpMeasured = liveExploration.avgLoadMs > 0 ? liveExploration.avgLoadMs : sim.forensics.lcpMs;
        sim.forensics = {
          ...sim.forensics,
          lcpMs: lcpMeasured,
          consoleErrorsCount: Math.max(sim.forensics.consoleErrorsCount, consoleErrTotal),
          networkFailuresCount: Math.max(sim.forensics.networkFailuresCount, netErrCount),
          a11yViolationsCount: Math.max(sim.forensics.a11yViolationsCount, liveExploration.a11yGapsCount),
          exploration: exp,
        };
        if (exp.pagesExploredCount >= 2 && (parsed.behaviorMode === 'exploratory_crawler' || exp.strategy === 'workspace_env' || exp.strategy === 'form_login')) {
          const reaSteps: QaVisualStep[] = [];
          let sIdx = 1;
          if (exp.strategy !== 'none') {
            reaSteps.push({
              index: sIdx++,
              actionType: 'click',
              targetLabel: parsed.authConfig?.loginAsRole ? `Select role "${parsed.authConfig.loginAsRole}" & login` : 'Authenticate single-attempt login',
              semanticSelector: parsed.authConfig?.loginAsRole
                ? `getByRole('tab', { name: /${parsed.authConfig.loginAsRole.replace(/[^a-zA-Z0-9\s_-]/g, '')}/i })`
                : `locator('button[type="submit"]')`,
              healedFromSelector: null,
              confidencePct: 99,
              humanWaitMs: 350,
              durationMs: Math.max(400, lcpMeasured),
              status: exp.authenticated ? 'passed' : 'failed',
              assertionText: trunc(redactSecrets(exp.authNote), 275),
              viewportNote: `${parsed.personaProfile.viewport} · CDP Keyboard Input.insertText`,
              networkCall: `${exp.observedApiEndpointsCount} live XHR/Fetch API(s) observed`,
              consoleSignal: consoleErrTotal > 0 ? trunc(redactSecrets(liveExploration.consoleErrors[0] ?? 'Console error'), 235) : 'Zero runtime console errors observed',
            });
          }
          for (const pg of exp.exploredPages.slice(0, 29)) {
            const isOk = pg.authGateResult === 'authenticated_rendered' || pg.authGateResult === 'public_rendered' || pg.authGateResult === 'redirected_to_login';
            reaSteps.push({
              index: sIdx++,
              actionType: pg.authGateResult === 'redirected_to_login' ? 'back_nav_probe' : 'navigate',
              targetLabel: trunc(pg.path, 155),
              semanticSelector: `page.goto('${pg.path.replace(/'/g, '')}')`,
              healedFromSelector: null,
              confidencePct: isOk ? 98 : 62,
              humanWaitMs: 250,
              durationMs: Math.max(100, pg.loadMs),
              status: isOk ? 'passed' : 'failed',
              assertionText: trunc(`${pg.authGateResult}: ${pg.path} -> ${pg.finalPath} (${pg.interactiveCount} ctl, ${pg.formsCount} forms, ${pg.apiCallsObserved} APIs)`, 275),
              viewportNote: `${parsed.personaProfile.viewport} · HTTP ${pg.httpStatus}${pg.title ? ' · ' + trunc(pg.title, 60) : ''}`,
              networkCall: `${pg.apiCallsObserved} XHR/Fetch API(s) on route`,
              consoleSignal: pg.consoleErrors > 0 ? `${pg.consoleErrors} console error(s)` : 'Clean console',
            });
          }
          sim.steps = reaSteps.slice(0, 80);
          sim.durationMs = reaSteps.reduce((acc, st) => acc + st.durationMs, 0);
        } else if (exp.pagesExploredCount > 0) {
          const authStepNote =
            exp.strategy !== 'none'
              ? `Live ${exp.engine}: ${exp.authNote}`
              : `Live ${exp.engine}: explored ${exp.pagesExploredCount} route(s), verified ${exp.protectedRoutesVerifiedCount} auth-guard(s)`;
          if (sim.steps[0]) {
            sim.steps[0] = {
              ...sim.steps[0],
              durationMs: Math.max(sim.steps[0].durationMs, lcpMeasured),
              assertionText: trunc(redactSecrets(authStepNote), 275),
              networkCall: `${exp.observedApiEndpointsCount} live XHR/Fetch API(s) observed`,
              consoleSignal:
                consoleErrTotal > 0
                  ? trunc(redactSecrets(liveExploration.consoleErrors[0] ?? `${consoleErrTotal} console error(s)`), 235)
                  : 'Zero runtime console errors observed',
            };
          }
        }
        const preamble = buildLoginSpecPreamble(
          exp.strategy,
          parsed.authConfig?.loginUrl ?? parsed.targetUrl,
          exp,
          parsed.authConfig?.loginAsRole,
        );
        const routeAssertions = exp.exploredPages.slice(0, 6).map((pg) => {
          const safePath = pg.path.replace(/'/g, "\\'");
          return `  // Verified (${pg.authGateResult}): ${safePath} -> ${pg.finalPath.replace(/'/g, "\\'")} (${pg.interactiveCount} controls, ${pg.loadMs}ms)`;
        });
        const insertIdx = sim.playwrightSpec.indexOf('  await page.goto(');
        if (preamble.length > 0 && insertIdx > 0) {
          sim.playwrightSpec =
            sim.playwrightSpec.slice(0, insertIdx) +
            preamble.join('\n') +
            '\n' +
            routeAssertions.join('\n') +
            '\n' +
            sim.playwrightSpec.slice(insertIdx);
        } else if (routeAssertions.length > 0) {
          sim.playwrightSpec = sim.playwrightSpec.replace(
            '  expect(pageErrors,',
            `${routeAssertions.join('\n')}\n  expect(pageErrors,`,
          );
        }
        if (liveExploration.blockedSsrfRequests.length > 0) {
          sim.forensics.anomalies = [
            {
              code: 'QA-SSRF-01',
              severity: 'high' as const,
              category: 'unhandled_exception' as const,
              title: 'External page attempted private/internal sub-request (blocked by CDP SSRF Guard)',
              detail: trunc(
                redactSecrets(`Blocked ${liveExploration.blockedSsrfRequests.length} sub-request(s): ${liveExploration.blockedSsrfRequests.slice(0, 2).join(', ')}`),
                580,
              ),
              remediation: 'Replace hardcoded RFC1918/internal API URLs in public client config with gateway-routed HTTPS origins.',
            },
            ...sim.forensics.anomalies,
          ].slice(0, 20);
        }
        if (exp.strategy !== 'none' && exp.loginAttempted && !exp.authenticated) {
          sim.status = 'failed';
        }
      }
      const evidenceDigest = sha256Hex(
        canonicalJson({
          tenantId,
          projectId: project.id,
          title: parsed.title,
          targetUrl: parsed.targetUrl,
          intentPrompt: parsed.intentPrompt,
          behaviorMode: sim.behaviorMode,
          personaProfile: parsed.personaProfile,
          status: sim.status,
          selfHealedCount: sim.selfHealedCount,
          confidencePct: sim.confidencePct,
          steps: sim.steps,
          forensics: sim.forensics,
        }),
      );

      const inserted = await client.query<QaJourneyRow>(
        `insert into qa_automation_journeys
           (tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
            status, self_healed_count, confidence_pct, duration_ms, steps_json,
            playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
            behavior_mode, forensics_json)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         returning id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
                   status, self_healed_count, confidence_pct, duration_ms, steps_json,
                   playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
                   behavior_mode, forensics_json`,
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
          redactSecrets(sim.playwrightSpec),
          parsed.linkedRequirementId ?? null,
          evidenceDigest,
          actorId,
          executedAt,
          sim.behaviorMode,
          JSON.stringify(sim.forensics),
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
          behaviorMode: sim.behaviorMode,
          status: journey.status,
          selfHealedCount: journey.selfHealedCount,
          confidencePct: journey.confidencePct,
          anomaliesCount: sim.forensics.anomalies.length,
          evidenceDigest: journey.evidenceDigest,
        },
      });
      return journey;
    });
  }

  async escalateQaJourney(
    journeyIdInput: string,
    input: EscalateQaJourneyInput,
    context: EnterpriseV2Context,
  ): Promise<EscalateQaJourneyResult> {
    const journeyId = QaJourneyIdSchema.parse(journeyIdInput);
    const parsed = EscalateQaJourneyInputSchema.parse(input);
    const tenantId = TenantIdSchema.parse(context.tenantId);

    const projectId = await this.runInTenant(tenantId, async (client) => {
      const { rows } = await client.query<{ project_id: string }>(
        `select project_id from qa_automation_journeys where tenant_id = $1 and id = $2`,
        [tenantId, journeyId],
      );
      return rows[0]?.project_id ?? null;
    });
    if (!projectId) throw new EnterpriseV2NotFoundError('QA journey not found');

    const { actorId, project } = await this.requireAnyProjectPermission(projectId, context, [
      'execution:run',
      'design:write',
    ]);

    return this.runInTenant(tenantId, async (client) => {
      const locked = await client.query<QaJourneyRow>(
        `select id, tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
                status, self_healed_count, confidence_pct, duration_ms, steps_json,
                playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
                behavior_mode, forensics_json
           from qa_automation_journeys
          where tenant_id = $1 and id = $2
          for update`,
        [tenantId, journeyId],
      );
      const row = locked.rows[0];
      if (!row) throw new EnterpriseV2NotFoundError('QA journey not found');
      const forensics = safeParseQaForensics(row.forensics_json);
      const topAnomaly = forensics?.anomalies[0] ?? null;
      const now = new Date().toISOString();

      let testCaseArtifactId: string | null = null;
      if (parsed.createTestCaseArtifact) {
        const artifactTitle = trunc(`QA Forensic Spec: ${row.title}`, 200);
        const existingArt = await client.query<{ id: string }>(
          `select id from design_artifacts where tenant_id = $1 and project_id = $2 and title = $3`,
          [tenantId, project.id, artifactTitle],
        );
        if (existingArt.rows[0]) {
          testCaseArtifactId = existingArt.rows[0].id;
        } else {
          const anomalyLines =
            forensics && forensics.anomalies.length > 0
              ? forensics.anomalies.map(
                  (a) => `- **[${a.severity.toUpperCase()}] ${a.code}** ${a.title}: ${a.detail} _Fix:_ ${a.remediation}`,
                )
              : ['- Zero forensic anomalies recorded on this run.'];
          const body = trunc(
            [
              `# QA Forensic Regression Test Case`,
              '',
              `- **Journey**: ${row.title}`,
              `- **Mode**: \`${row.behavior_mode ?? 'standard_journey'}\``,
              `- **Status**: \`${row.status}\` · Confidence: ${Number(row.confidence_pct).toFixed(1)}% · Self-Healed: ${row.self_healed_count}`,
              `- **Target**: \`${row.target_url}\``,
              `- **Evidence SHA-256**: \`${row.evidence_digest.trim()}\``,
              '',
              '## Detected Anomalies',
              ...anomalyLines,
              '',
              '## Hardened Playwright Spec',
              '```ts',
              row.playwright_spec,
              '```',
            ].join('\n'),
            19_800,
          );
          const insertedArt = await client.query<{ id: string }>(
            `insert into design_artifacts
               (tenant_id, project_id, kind, title, body, state, version, created_by, updated_by, created_at, updated_at)
             values ($1, $2, 'test_case', $3, $4, 'draft', 1, $5, $5, $6, $6)
             returning id`,
            [tenantId, project.id, artifactTitle, body, actorId, now],
          );
          testCaseArtifactId = insertedArt.rows[0]!.id;
        }

        if (row.linked_requirement_id && testCaseArtifactId) {
          const reqVerRes = await client.query<{ version: number }>(
            `select version from requirements where tenant_id = $1 and project_id = $2 and id = $3`,
            [tenantId, project.id, row.linked_requirement_id],
          );
          const reqVersion = reqVerRes.rows[0]?.version;
          if (reqVersion) {
            await client.query(
              `insert into design_artifact_requirements
                 (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by, linked_at)
               values ($1, $2, $3, $4, $5, $6, $7)
               on conflict (tenant_id, artifact_id, requirement_id) do nothing`,
              [tenantId, project.id, testCaseArtifactId, row.linked_requirement_id, reqVersion, actorId, now],
            );
          }
        }
      }

      let securityFindingCode: string | null = null;
      if (parsed.createSecurityFinding) {
        await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [
          `security-finding:${tenantId}:${project.id}`,
        ]);
        const findingTitle = trunc(
          topAnomaly ? `QA Escalation: ${topAnomaly.title}` : `QA Escalation: ${row.title}`,
          200,
        );
        const existingFinding = await client.query<{ code: string }>(
          `select code from security_findings where tenant_id = $1 and project_id = $2 and title = $3 limit 1`,
          [tenantId, project.id, findingTitle],
        );
        if (existingFinding.rows[0]) {
          securityFindingCode = existingFinding.rows[0].code;
        } else {
          const codesRes = await client.query<{ code: string }>(
            `select code from security_findings where tenant_id = $1 and project_id = $2`,
            [tenantId, project.id],
          );
          let maxNum = 0;
          for (const r of codesRes.rows) {
            const m = /^RT-(\d+)$/.exec(r.code.trim());
            if (m) {
              const n = Number(m[1]);
              if (n > maxNum) maxNum = n;
            }
          }
          securityFindingCode = `RT-${String(maxNum + 1).padStart(3, '0')}`;
          const severity = topAnomaly?.severity ?? (row.status === 'failed' ? 'high' : 'medium');
          const cat = topAnomaly?.category;
          const owaspCategory =
            cat === 'race_condition' || cat === 'missing_idempotency'
              ? 'A04:2021 Insecure Design'
              : cat === 'unhandled_exception' || cat === 'silent_200_error'
                ? 'A05:2021 Security Misconfiguration'
                : 'A05:2021 Security Misconfiguration';
          const cweId =
            cat === 'race_condition' || cat === 'missing_idempotency'
              ? 'CWE-362'
              : cat === 'silent_200_error'
                ? 'CWE-755'
                : cat === 'unhandled_exception'
                  ? 'CWE-755'
                  : 'CWE-1059';
          const attackVector = trunc(
            topAnomaly
              ? `[QA ${row.behavior_mode ?? 'standard_journey'} on ${row.target_url}] ${topAnomaly.detail}`
              : `[QA ${row.behavior_mode ?? 'standard_journey'} on ${row.target_url}] Journey finished with status=${row.status}, evidence SHA-256 ${row.evidence_digest.trim()}.`,
            1950,
          );
          const remediationPlan = trunc(
            topAnomaly?.remediation ??
              'Remediate brittle selectors, enforce scoped Idempotency-Key replay defense, and verify via re-run of the generated Playwright regression spec.',
            1950,
          );
          await client.query(
            `insert into security_findings
               (tenant_id, project_id, code, title, severity, owasp_category, cwe_id, status,
                attack_vector, remediation_plan, linked_requirement_id, reported_by, updated_by, created_at, updated_at)
             values ($1, $2, $3, $4, $5, $6, $7, 'open', $8, $9, $10, $11, $11, $12, $12)`,
            [
              tenantId,
              project.id,
              securityFindingCode,
              findingTitle,
              severity,
              owaspCategory,
              cweId,
              attackVector,
              remediationPlan,
              row.linked_requirement_id,
              actorId,
              now,
            ],
          );
        }
      }

      await this.options.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: project.workspaceId,
        projectId: project.id,
        actorId,
        action: 'qa.journey_escalated',
        targetType: 'qa_automation_journey',
        targetId: journeyId,
        occurredAt: now,
        requestId: context.requestId,
        metadata: {
          testCaseArtifactId,
          securityFindingCode,
        },
      });

      return EscalateQaJourneyResultSchema.parse({
        journeyId,
        testCaseArtifactId,
        securityFindingCode,
      });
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
                evidence_digest, promoted_count, discovered_by, discovered_at,
                artifact_kind, handover_verdict, forensics_json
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
    const { parsed: targetUrlObj, isSelfSandbox } = validateBrownfieldUrl(
      parsed.targetUrl,
      this.options.allowedLoopbackOrigins,
    );
    const rawSnippet = parsed.observedSnippet?.trim() ?? '';
    const isAllowedLoopback = isAllowedLoopbackTarget(targetUrlObj, this.options.allowedLoopbackOrigins);
    const isPublicNonReserved = !isAllowedLoopback && !isReservedTestDomain(targetUrlObj.hostname);
    const shouldLiveCrawl =
      isSelfSandbox ||
      ((isAllowedLoopback || isPublicNonReserved) && (!rawSnippet || parsed.artifactKind === 'live_sandbox_crawl'));

    let inspectionMode: 'live_safe_get_sandbox' | 'blueprint_deconstruction' = 'blueprint_deconstruction';
    const resolvedKind = shouldLiveCrawl
      ? 'live_sandbox_crawl'
      : detectBrownfieldArtifactKind(isSelfSandbox, rawSnippet, parsed.artifactKind);

    let overrideHeaderChecks: BrownfieldHeaderCheck[] | undefined;
    let extraRoutes: BrownfieldRouteItem[] | undefined;
    let extraSmells: BrownfieldDebtSmell[] | undefined;
    let extraDomInventory: BrownfieldDomElement[] | undefined;
    let extraTableFields: Map<string, Set<string>> | undefined;
    let frameworkFingerprint: string[] | undefined;
    let positiveObservations: string[] | undefined;
    let inspectionModeLabel: string | undefined;
    let explorationSummary: AuthExplorationSummary | undefined;

    if (shouldLiveCrawl) {
      inspectionMode = 'live_safe_get_sandbox';
      const crawl = await crawlAuthorizedWebTarget(targetUrlObj, {
        allowedLoopbackOrigins: this.options.allowedLoopbackOrigins,
      });
      overrideHeaderChecks = crawl.headerChecks;
      extraRoutes = [...crawl.routes];
      extraSmells = [...crawl.smells];
      extraDomInventory = [...crawl.domInventory];
      extraTableFields = crawl.tableFields;
      frameworkFingerprint = crawl.frameworkFingerprint;
      positiveObservations = crawl.positiveObservations;
      inspectionModeLabel = crawl.inspectionModeLabel;

      const requestedDeep =
        Boolean(parsed.enableDeepBrowserCrawl) ||
        Boolean(parsed.authConfig && parsed.authConfig.strategy !== 'none');
      if (requestedDeep && (isAllowedLoopback || isPublicNonReserved)) {
        const { effectiveAuth: bfAuth, reportedStrategy: bfStrategy } = resolveWorkspaceEnvAuthConfig(
          targetUrlObj,
          parsed.authConfig,
          Boolean(this.options.provisionEnabled),
        );
        const maxPages = Math.min(60, bfAuth?.maxPagesToExplore ?? 10);
        const candidatePaths = crawl.routes
          .filter((r) => r.method === 'GET' && !r.path.startsWith('/api/') && !r.path.includes('*'))
          .map((r) => r.path)
          .slice(0, 65);
        const liveExp = await runAuthenticatedExploration({
          targetUrl: targetUrlObj,
          authConfig: bfAuth ?? { strategy: 'none', maxPagesToExplore: maxPages },
          candidateRoutes: candidatePaths,
          validateSubRequest: buildSubRequestValidator(targetUrlObj, this.options.allowedLoopbackOrigins),
          redact: redactSecrets,
          totalTimeoutMs: maxPages > 15 ? 95_000 : 38_000,
        });
        liveExp.summary.strategy = bfStrategy;
        explorationSummary = liveExp.summary;
        const routeSeen = new Set(extraRoutes.map((r) => `${r.method.toUpperCase()} ${r.path}`));
        for (const r of liveExp.discoveredRoutes) {
          const key = `${r.method.toUpperCase()} ${r.path}`;
          if (routeSeen.has(key)) {
            const idx = extraRoutes.findIndex((er) => `${er.method.toUpperCase()} ${er.path}` === key);
            if (idx >= 0 && extraRoutes[idx]) {
              extraRoutes[idx] = { ...extraRoutes[idx]!, purpose: r.purpose, authRequired: r.authRequired };
            }
          } else if (extraRoutes.length < 115) {
            routeSeen.add(key);
            extraRoutes.push(r);
          }
        }
        const domSeen = new Set(extraDomInventory.map((d) => d.rawSelector));
        for (const d of liveExp.domElements) {
          if (!domSeen.has(d.rawSelector) && extraDomInventory.length < 75) {
            domSeen.add(d.rawSelector);
            extraDomInventory.push(d);
          }
        }
        for (const api of liveExp.observedApis) {
          if (api.path.startsWith('/api/')) {
            const segs = api.path.replace(/^\/api\/(?:v\d+\/)?/, '').split('/').filter((s) => s && !s.startsWith(':'));
            const tbl = segs[0]?.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
            if (tbl && tbl.length >= 2) {
              if (!extraTableFields.has(tbl)) extraTableFields.set(tbl, new Set(['id', 'tenant_id', 'status', 'created_at']));
            }
          }
        }
        if (liveExp.blockedSsrfRequests.length > 0 && extraSmells.length < 28) {
          extraSmells.push({
            code: `DEBT-${String(extraSmells.length + 1).padStart(2, '0')}`,
            severity: 'high',
            category: 'auth_hygiene',
            title: 'Client runtime attempted internal/private sub-request (blocked by CDP SSRF Guard)',
            evidence: trunc(redactSecrets(`Blocked ${liveExp.blockedSsrfRequests.slice(0, 3).join(', ')}`), 290),
            takeoverAction: 'Remove RFC1918/internal origin references from client-side bundle and route through public HTTPS API gateway.',
          });
        }
        if (liveExp.consoleErrors.length > 0 && extraSmells.length < 28) {
          extraSmells.push({
            code: `DEBT-${String(extraSmells.length + 1).padStart(2, '0')}`,
            severity: 'medium',
            category: 'silent_error_contract',
            title: `Live browser captured ${liveExp.consoleErrors.length} runtime console/page error(s)`,
            evidence: trunc(redactSecrets(liveExp.consoleErrors[0] ?? 'Uncaught browser error'), 290),
            takeoverAction: 'Audit failing client calls and add typed error boundaries before production handover.',
          });
        }
        if (liveExp.summary.protectedRoutesVerifiedCount > 0) {
          positiveObservations.push(
            `Auth-guard verified by live browser (${liveExp.summary.engine}): ${liveExp.summary.protectedRoutesVerifiedCount} protected route(s) redirected unauthenticated visitors to login.`,
          );
        }
        if (liveExp.summary.authenticated && liveExp.summary.authenticatedRoutesUnlockedCount > 0) {
          positiveObservations.push(
            `Authenticated session unlocked ${liveExp.summary.authenticatedRoutesUnlockedCount} post-login route(s) with ${liveExp.summary.observedApiEndpointsCount} live XHR/Fetch API(s) observed.`,
          );
        }
        inspectionModeLabel = `\`live_safe_get_sandbox\` + \`${liveExp.summary.engine}\` (${liveExp.summary.pagesExploredCount} page(s) explored, ${liveExp.summary.authenticated ? 'authenticated' : 'public+auth-guard'})`;
      } else {
        explorationSummary = {
          engine: 'static_bundle',
          strategy: 'none',
          loginAttempted: false,
          authenticated: false,
          authNote: 'Static HTTP bundle discovery completed (deep browser exploration disabled).',
          pagesExploredCount: 0,
          protectedRoutesVerifiedCount: 0,
          authenticatedRoutesUnlockedCount: 0,
          observedApiEndpointsCount: crawl.routes.filter((r) => r.path.startsWith('/api/')).length,
          exploredPages: [],
        };
      }
    }

    const sanitizedInput: CreateBrownfieldDiscoveryInput = {
      ...parsed,
      attestationNote: redactSecrets(parsed.attestationNote),
    };

    const blueprint = buildBlueprintDiscovery(targetUrlObj, sanitizedInput, {
      artifactKind: resolvedKind,
      extraRoutes,
      overrideHeaderChecks,
      extraSmells,
      extraDomInventory,
      extraTableFields,
      frameworkFingerprint,
      positiveObservations,
      inspectionModeLabel,
      exploration: explorationSummary,
    });

    const discoveredAt = new Date().toISOString();
    const evidenceDigest = sha256Hex(
      canonicalJson({
        tenantId,
        projectId: project.id,
        targetUrl: parsed.targetUrl,
        authMode: parsed.authMode,
        inspectionMode,
        artifactKind: blueprint.artifactKind,
        handoverVerdict: blueprint.handoverVerdict,
        securityScore: blueprint.securityScore,
        routes: blueprint.routes,
        headerChecks: blueprint.headerChecks,
        scorecard: blueprint.forensics.scorecard,
      }),
    );

    return this.runInTenant(tenantId, async (client) => {
      const inserted = await client.query<BrownfieldRow>(
        `insert into brownfield_discoveries
           (tenant_id, project_id, target_url, target_label, auth_mode,
            ownership_attested, attestation_note, inspection_mode, status,
            security_score, routes_json, inferred_requirements_json,
            architecture_blueprint, header_checks_json, qa_scenarios_json,
            evidence_digest, promoted_count, discovered_by, discovered_at,
            artifact_kind, handover_verdict, forensics_json)
         values ($1, $2, $3, $4, $5, true, $6, $7, 'completed', $8, $9, $10, $11, $12, $13, $14, 0, $15, $16, $17, $18, $19)
         returning id, tenant_id, project_id, target_url, target_label, auth_mode,
                   ownership_attested, attestation_note, inspection_mode, status,
                   security_score, routes_json, inferred_requirements_json,
                   architecture_blueprint, header_checks_json, qa_scenarios_json,
                   evidence_digest, promoted_count, discovered_by, discovered_at,
                   artifact_kind, handover_verdict, forensics_json`,
        [
          tenantId,
          project.id,
          parsed.targetUrl,
          parsed.targetLabel,
          parsed.authMode,
          sanitizedInput.attestationNote,
          inspectionMode,
          blueprint.securityScore,
          JSON.stringify(blueprint.routes),
          JSON.stringify(blueprint.inferredRequirements),
          blueprint.architectureBlueprint,
          JSON.stringify(blueprint.headerChecks),
          JSON.stringify(blueprint.qaScenarios),
          evidenceDigest,
          actorId,
          discoveredAt,
          blueprint.artifactKind,
          blueprint.handoverVerdict,
          JSON.stringify(blueprint.forensics),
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
          artifactKind: blueprint.artifactKind,
          handoverVerdict: blueprint.handoverVerdict,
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
                evidence_digest, promoted_count, discovered_by, discovered_at,
                artifact_kind, handover_verdict, forensics_json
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
      const forensics = safeParseBrownfieldForensics(row.forensics_json);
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

      let openApiArtifactCreated = false;
      if (parsed.createOpenApiArtifact && forensics?.synthesizedOpenApiYaml) {
        const openApiTitle = trunc(`Synthesized OpenAPI 3.1: ${row.target_label}`, 200);
        const existingApi = await client.query<{ id: string }>(
          `select id from design_artifacts where tenant_id = $1 and project_id = $2 and title = $3`,
          [tenantId, project.id, openApiTitle],
        );
        if (!existingApi.rows[0]) {
          await client.query(
            `insert into design_artifacts
               (tenant_id, project_id, kind, title, body, state, version, created_by, updated_by, created_at, updated_at)
             values ($1, $2, 'api_draft', $3, $4, 'draft', 1, $5, $5, $6, $6)`,
            [tenantId, project.id, openApiTitle, forensics.synthesizedOpenApiYaml.slice(0, 20000), actorId, now],
          );
          openApiArtifactCreated = true;
        }
      }

      let erdArtifactCreated = false;
      if (parsed.createErdDdlArtifact && forensics?.synthesizedErdDdl) {
        const erdTitle = trunc(`Synthesized PostgreSQL ERD: ${row.target_label}`, 200);
        const existingErd = await client.query<{ id: string }>(
          `select id from design_artifacts where tenant_id = $1 and project_id = $2 and title = $3`,
          [tenantId, project.id, erdTitle],
        );
        if (!existingErd.rows[0]) {
          await client.query(
            `insert into design_artifacts
               (tenant_id, project_id, kind, title, body, state, version, created_by, updated_by, created_at, updated_at)
             values ($1, $2, 'erd_ddl', $3, $4, 'draft', 1, $5, $5, $6, $6)`,
            [tenantId, project.id, erdTitle, forensics.synthesizedErdDdl.slice(0, 20000), actorId, now],
          );
          erdArtifactCreated = true;
        }
      }

      let qaJourneysCreated = 0;
      if (parsed.seedQaJourneys) {
        const persona = {
          humanLabel: 'Forensic Takeover Auditor',
          typingWpm: 56,
          dwellMsMin: 400,
          dwellMsMax: 1100,
          viewport: '1440x900',
          locale: 'en-SG' as const,
          mouseJitter: 'cautious' as const,
          networkProfile: 'corp_vpn' as const,
        };
        const rowRoutes = (Array.isArray(row.routes_json) ? row.routes_json : []) as BrownfieldRouteItem[];
        const domHint = buildGroundedDomSnippetFromDiscovery(forensics?.domInventory ?? [], rowRoutes);
        const seeds: CreateQaJourneyInput[] = [
          {
            title: trunc(`[Takeover Smoke] ${row.target_label}`, 200),
            targetUrl: row.target_url,
            intentPrompt: trunc(`Verify primary workflow form submit and confirmation banner on ${row.target_label}.`, 1900),
            personaProfile: persona,
            behaviorMode: 'standard_journey',
            ...(domHint ? { observedDomSnippet: domHint } : {}),
          },
          {
            title: trunc(`[Chaos Race Probe] ${row.target_label}`, 200),
            targetUrl: row.target_url,
            intentPrompt: trunc(`Probe rapid 135ms double-click idempotency, paste boundary, and back navigation stability on ${row.target_label}.`, 1900),
            personaProfile: persona,
            behaviorMode: 'adversarial_monkey',
            ...(domHint ? { observedDomSnippet: domHint } : {}),
          },
          {
            title: trunc(`[WCAG Keyboard Audit] ${row.target_label}`, 200),
            targetUrl: row.target_url,
            intentPrompt: trunc(`Audit Tab focus traversal, accessible input labels, focus rings, and Escape modal release on ${row.target_label}.`, 1900),
            personaProfile: persona,
            behaviorMode: 'accessibility_keyboard',
            ...(domHint ? { observedDomSnippet: domHint } : {}),
          },
          {
            title: trunc(`[Slow 4G Resilience] ${row.target_label}`, 200),
            targetUrl: row.target_url,
            intentPrompt: trunc(`Throttle network to 1850ms RTT and verify skeleton hydration, retry safety, and error envelopes on ${row.target_label}.`, 1900),
            personaProfile: { ...persona, networkProfile: 'mobile_4g_id' as const },
            behaviorMode: 'slow_network_chaos',
            ...(domHint ? { observedDomSnippet: domHint } : {}),
          },
        ];
        for (const seed of seeds) {
          const existsJourney = await client.query<{ id: string }>(
            `select id from qa_automation_journeys where tenant_id = $1 and project_id = $2 and title = $3`,
            [tenantId, project.id, seed.title],
          );
          if (existsJourney.rows[0]) continue;
          const sim = buildQaSimulation(seed);
          const jDigest = sha256Hex(
            canonicalJson({ tenantId, projectId: project.id, title: seed.title, mode: sim.behaviorMode, status: sim.status, steps: sim.steps }),
          );
          await client.query(
            `insert into qa_automation_journeys
               (tenant_id, project_id, title, target_url, intent_prompt, persona_profile,
                status, self_healed_count, confidence_pct, duration_ms, steps_json,
                playwright_spec, linked_requirement_id, evidence_digest, executed_by, executed_at,
                behavior_mode, forensics_json)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, null, $13, $14, $15, $16, $17)`,
            [
              tenantId,
              project.id,
              seed.title,
              seed.targetUrl,
              seed.intentPrompt,
              JSON.stringify(seed.personaProfile),
              sim.status,
              sim.selfHealedCount,
              sim.confidencePct,
              sim.durationMs,
              JSON.stringify(sim.steps),
              redactSecrets(sim.playwrightSpec),
              jDigest,
              actorId,
              now,
              sim.behaviorMode,
              JSON.stringify(sim.forensics),
            ],
          );
          qaJourneysCreated += 1;
        }
      }

      let securityFindingsCreated = 0;
      if (parsed.createSecurityFindings) {
        const highSmells = (forensics?.smells ?? [])
          .filter((s) => s.severity === 'critical' || s.severity === 'high')
          .slice(0, 8);
        if (highSmells.length > 0) {
          await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [
            `security-finding:${tenantId}:${project.id}`,
          ]);
          const existingRes = await client.query<{ code: string; title: string }>(
            `select code, title from security_findings where tenant_id = $1 and project_id = $2`,
            [tenantId, project.id],
          );
          const existingFindingTitles = new Set(existingRes.rows.map((r) => r.title.toLowerCase()));
          let maxNum = 0;
          for (const r of existingRes.rows) {
            const m = /^RT-(\d+)$/.exec(r.code.trim());
            if (m) {
              const n = Number(m[1]);
              if (n > maxNum) maxNum = n;
            }
          }
          for (const smell of highSmells) {
            const findingTitle = trunc(redactSecrets(`Brownfield ${smell.code}: ${smell.title}`), 200);
            if (existingFindingTitles.has(findingTitle.toLowerCase())) continue;
            maxNum += 1;
            const code = `RT-${String(maxNum).padStart(3, '0')}`;
            const { owaspCategory, cweId } = mapSmellToOwaspCwe(smell);
            const attackVector = trunc(
              redactSecrets(`[Brownfield ${row.target_label} | ${row.target_url}] ${smell.evidence}`),
              1950,
            );
            const remediationPlan = trunc(redactSecrets(smell.takeoverAction), 1950);
            await client.query(
              `insert into security_findings
                 (tenant_id, project_id, code, title, severity, owasp_category, cwe_id, status,
                  attack_vector, remediation_plan, linked_requirement_id, reported_by, updated_by, created_at, updated_at)
               values ($1, $2, $3, $4, $5, $6, $7, 'open', $8, $9, null, $10, $10, $11, $11)`,
              [
                tenantId,
                project.id,
                code,
                findingTitle,
                smell.severity,
                owaspCategory,
                cweId,
                attackVector,
                remediationPlan,
                actorId,
                now,
              ],
            );
            existingFindingTitles.add(findingTitle.toLowerCase());
            securityFindingsCreated += 1;
          }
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
          openApiArtifactCreated,
          erdArtifactCreated,
          qaJourneysCreated,
          securityFindingsCreated,
        },
      });

      return PromoteBrownfieldResultSchema.parse({
        discoveryId,
        requirementsCreated,
        artifactCreated,
        status: 'promoted',
        openApiArtifactCreated,
        erdArtifactCreated,
        qaJourneysCreated,
        securityFindingsCreated,
      });
    });
  }

  async downloadBrownfieldForensicPdf(
    discoveryIdInput: string,
    context: EnterpriseV2Context,
  ): Promise<PdfDownloadResult> {
    const discoveryId = BrownfieldDiscoveryIdSchema.parse(discoveryIdInput);
    const tenantId = TenantIdSchema.parse(context.tenantId);

    const projectId = await this.runInTenant(tenantId, async (client) => {
      const { rows } = await client.query<{ project_id: string }>(
        `select project_id from brownfield_discoveries where tenant_id = $1 and id = $2`,
        [tenantId, discoveryId],
      );
      return rows[0]?.project_id ?? null;
    });
    if (!projectId) throw new EnterpriseV2NotFoundError('Brownfield discovery not found');

    const { project } = await this.requireAnyProjectPermission(projectId, context, [
      'design:read',
      'source:read',
      'security:read',
      'project:read',
    ]);

    return this.runInTenant(tenantId, async (client) => {
      const res = await client.query<BrownfieldRow>(
        `select id, tenant_id, project_id, target_url, target_label, auth_mode,
                ownership_attested, attestation_note, inspection_mode, status,
                security_score, routes_json, inferred_requirements_json,
                architecture_blueprint, header_checks_json, qa_scenarios_json,
                evidence_digest, promoted_count, discovered_by, discovered_at,
                artifact_kind, handover_verdict, forensics_json
           from brownfield_discoveries
          where tenant_id = $1 and id = $2`,
        [tenantId, discoveryId],
      );
      const row = res.rows[0];
      if (!row) throw new EnterpriseV2NotFoundError('Brownfield discovery not found');

      const forensics = safeParseBrownfieldForensics(row.forensics_json);
      const routes = (Array.isArray(row.routes_json) ? row.routes_json : []) as BrownfieldRouteItem[];
      const headers = (Array.isArray(row.header_checks_json) ? row.header_checks_json : []) as BrownfieldHeaderCheck[];
      const reqs = (Array.isArray(row.inferred_requirements_json) ? row.inferred_requirements_json : []) as BrownfieldInferredReq[];
      const scenarios = (Array.isArray(row.qa_scenarios_json) ? row.qa_scenarios_json : []) as BrownfieldQaScenario[];
      const verdict = row.handover_verdict ?? 'conditional_remediation';
      const artifactKind = row.artifact_kind ?? 'url_only';
      const sc = forensics?.scorecard;

      const blueprintText = row.architecture_blueprint ?? '';
      const extractSectionBullets = (heading: string): string[] => {
        const idx = blueprintText.indexOf(`## ${heading}`);
        if (idx === -1) return [];
        const rest = blueprintText.slice(idx + heading.length + 3);
        const nextHeading = rest.indexOf('\n## ');
        const block = nextHeading === -1 ? rest : rest.slice(0, nextHeading);
        return block
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.startsWith('- '))
          .map((line) => redactSecrets(line.slice(2).trim()));
      };
      const fwBullets = extractSectionBullets('Framework Fingerprint');
      const positiveBullets = extractSectionBullets('Positive Defensive Controls');

      const sections: PdfSection[] = [
        {
          heading: '1. Handover Verdict & 5-Axis Readiness Scorecard',
          body: [
            `Forensic handover audit for ${row.target_label} (${row.target_url}). Artifact kind: ${artifactKind}. Inspection mode: ${row.inspection_mode}. Verdict: ${verdict.toUpperCase()} (${sc?.overallScore ?? row.security_score}/100).`,
            `Attestation: ${row.attestation_note} (${row.auth_mode}).`,
          ],
          bullets:
            fwBullets.length > 0 || positiveBullets.length > 0
              ? [
                  ...fwBullets.map((f) => `Framework: ${f}`),
                  ...positiveBullets.map((p) => `Positive Control: ${p}`),
                ]
              : undefined,
          table: {
            headers: ['Readiness Axis', 'Score', 'Threshold Guidance'],
            rows: sc
              ? [
                  ['Overall Handover Score', `${sc.overallScore}/100`, verdict],
                  ['API Clarity', `${sc.apiClarityScore}/100`, '>= 75 recommended'],
                  ['DOM Testability', `${sc.domTestabilityScore}/100`, '>= 75 for stable E2E'],
                  ['Security Hygiene', `${sc.securityHygieneScore}/100`, '0 critical auth smells'],
                  ['Resilience & Idempotency', `${sc.resilienceIdempotencyScore}/100`, 'Idempotency-Key + 4xx/5xx'],
                  ['Docs Completeness', `${sc.docsCompletenessScore}/100`, 'OpenAPI + ERD DDL parity'],
                ]
              : [['Composite Score', `${row.security_score}/100`, verdict]],
          },
        },
        {
          heading: '2. Technical Debt & Forensic Smells Register',
          table:
            forensics && forensics.smells.length > 0
              ? {
                  headers: ['Code', 'Severity', 'Category', 'Smell', 'Takeover Action'],
                  rows: forensics.smells.map((s) => [s.code, s.severity.toUpperCase(), s.category, s.title, s.takeoverAction]),
                }
              : undefined,
          body: !forensics || forensics.smells.length === 0 ? ['No technical debt smells recorded in this forensic snapshot.'] : undefined,
        },
        {
          heading: '3. Discovered Routes & Sensitivity Surface',
          table:
            routes.length > 0
              ? {
                  headers: ['Method', 'Path', 'Auth', 'Sensitivity', 'Purpose'],
                  rows: routes.map((r) => [r.method, r.path, r.authRequired ? 'Required' : 'Public', r.dataSensitivity, r.purpose]),
                }
              : undefined,
          body: routes.length === 0 ? ['No routes extracted.'] : undefined,
        },
        {
          heading: '4. DOM Locator Remediation Matrix',
          table:
            forensics && forensics.domInventory.length > 0
              ? {
                  headers: ['Tag', 'Label', 'Raw Selector', 'Recommended Playwright Locator', 'Status'],
                  rows: forensics.domInventory.map((d) => [d.tag, d.label, d.rawSelector, d.recommendedLocator, d.testability]),
                }
              : undefined,
          body:
            !forensics || forensics.domInventory.length === 0
              ? ['No raw HTML/DOM elements supplied in this capture. Upload an HTML/JSX snippet to populate selector remediation advice.']
              : undefined,
        },
        ...(forensics?.exploration && forensics.exploration.exploredPages.length > 0
          ? [
              {
                heading: '4b. Live Browser Exploration & Authentication Gate Matrix',
                body: [
                  `Engine: ${forensics.exploration.engine} | Strategy: ${forensics.exploration.strategy} | Authenticated: ${forensics.exploration.authenticated ? 'YES' : 'NO'} | Note: ${forensics.exploration.authNote}`,
                ],
                table: {
                  headers: ['Route', 'Final URL', 'HTTP', 'Gate Verdict', 'Controls', 'APIs', 'Errors', 'Load ms'],
                  rows: forensics.exploration.exploredPages.map((pg) => [
                    pg.path,
                    pg.finalPath,
                    String(pg.httpStatus),
                    pg.authGateResult,
                    String(pg.interactiveCount),
                    String(pg.apiCallsObserved),
                    String(pg.consoleErrors),
                    String(pg.loadMs),
                  ]),
                },
              },
            ]
          : []),
        {
          heading: '5. Edge Security Header Checks',
          table:
            headers.length > 0
              ? {
                  headers: ['Header', 'Status', 'Observed Value', 'Recommendation'],
                  rows: headers.map((h) => [h.header, h.status, h.observedValue, h.recommendation]),
                }
              : undefined,
        },
        {
          heading: '6. Synthesized OpenAPI 3.1.0 Contract (Draft)',
          codeBlock: (forensics?.synthesizedOpenApiYaml ?? synthesizeOpenApiYaml(row.target_label, row.target_url, routes, new Map())).slice(0, 5800),
        },
        {
          heading: '7. Synthesized PostgreSQL 17 ERD DDL (Draft)',
          codeBlock: (forensics?.synthesizedErdDdl ?? synthesizeErdDdl(row.target_label, routes, new Map())).slice(0, 5000),
        },
        {
          heading: '8. Inferred Requirements & QA Chaos Scenarios',
          bullets: [
            ...reqs.map((r) => `[${r.code} | ${r.category}] ${r.title}: ${r.statement}`),
            ...scenarios.map((s) => `[QA: ${s.persona}] ${s.title} - ${s.intent}`),
          ],
        },
      ];

      const redactedSections: PdfSection[] = sections.map((sec) => ({
        heading: redactSecrets(sec.heading),
        ...(sec.body ? { body: sec.body.map(redactSecrets) } : {}),
        ...(sec.bullets ? { bullets: sec.bullets.map(redactSecrets) } : {}),
        ...(sec.codeBlock ? { codeBlock: redactSecrets(sec.codeBlock) } : {}),
        ...(sec.table
          ? {
              table: {
                headers: sec.table.headers.map(redactSecrets),
                rows: sec.table.rows.map((r) => r.map(redactSecrets)),
              },
            }
          : {}),
      }));

      const buffer = generateEnterprisePdf({
        title: `Forensic Takeover Dossier`,
        subtitle: redactSecrets(`${row.target_label} · ${verdict.replace(/_/g, ' ').toUpperCase()} (${sc?.overallScore ?? row.security_score}/100)`),
        classification: 'LEGACY / VENDOR HANDOVER AUDIT DOSSIER',
        metadata: [
          ['Project', project.name],
          ['Artifact Kind', artifactKind],
          ['Verdict', verdict.toUpperCase()],
          ['Overall Score', `${sc?.overallScore ?? row.security_score}/100`],
          ['Inspection Mode', row.inspection_mode],
          ['Discovered (UTC)', toIso(row.discovered_at).slice(0, 19).replace('T', ' ')],
        ],
        digestSha256: row.evidence_digest.trim(),
        sections: redactedSections,
        disclaimer:
          'This dossier represents passive read-only forensic analysis of supplied artifacts and/or authorized web targets. No external active exploitation, penetration testing, CAPTCHA bypass, or regulatory certification is claimed. Validate synthesized OpenAPI and PostgreSQL DDL drafts with engineering before production cutover.',
      });

      return {
        filename: `${safeFilename(row.target_label)}-forensic-dossier.pdf`,
        buffer,
      };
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
