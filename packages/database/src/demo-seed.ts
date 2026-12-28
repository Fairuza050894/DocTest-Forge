import { createHash } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { migrate } from './migrate.js';
import { seedSystemRoles, type SystemRole } from './seed.js';
import { seedEnterpriseDemoDataV2 } from './demo-seed-v2.js';

export const DEMO_TENANT_IDS = [
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
] as const;

export interface DemoTenantMeta {
  region: string;
  industry: string;
  badge: string;
}

export const DEMO_TENANT_METADATA: Record<(typeof DEMO_TENANT_IDS)[number], DemoTenantMeta> = {
  '10000000-0000-4000-8000-000000000001': {
    region: 'Indonesia',
    industry: 'Banking & Payments',
    badge: 'BI-FAST / OJK',
  },
  '10000000-0000-4000-8000-000000000002': {
    region: 'Singapore',
    industry: 'Cloud Infrastructure',
    badge: 'MAS TRM / CSA',
  },
  '10000000-0000-4000-8000-000000000003': {
    region: 'Indonesia',
    industry: 'Digital Health',
    badge: 'SATUSEHAT / FHIR R4',
  },
};

export interface DemoArtifactPutInput {
  tenantId: string;
  key: string;
  contentType: string;
  body: Uint8Array;
}

export interface DemoArtifactStorageSink {
  put(input: DemoArtifactPutInput): Promise<unknown>;
}

interface ChunkDraft {
  ordinal: number;
  text: string;
  charStart: number;
  charEnd: number;
  byteStart: number;
  byteEnd: number;
  sha256: string;
}

interface DemoUserSeed {
  id: string;
  email: string;
  displayName: string;
  role: SystemRole;
}

interface DemoWorkspaceSeed {
  id: string;
  slug: string;
  name: string;
}

interface DemoProjectSeed {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
}

interface DemoSourceSeed {
  id: string;
  versionId: string;
  projectId: string;
  fileName: string;
  contentType: 'text/markdown' | 'text/csv';
  parserId: 'markdown' | 'csv';
  parserVersion: '1.0';
  legalHold: boolean;
  createdBy: string;
  createdAt: string;
  body: string;
  chunkIdPrefix: string;
}

interface DemoRequirementSeed {
  id: string;
  projectId: string;
  title: string;
  description: string;
  state: 'draft' | 'active' | 'archived';
  version: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  evidence?: { sourceId: string; chunkOrdinal: number; linkedBy: string; linkedAt: string }[];
}

interface DemoDesignArtifactSeed {
  id: string;
  projectId: string;
  kind:
    | 'architecture'
    | 'flow'
    | 'erd_ddl'
    | 'api_draft'
    | 'test_strategy'
    | 'test_scenario'
    | 'test_case';
  title: string;
  body: string;
  state: 'draft' | 'active' | 'archived';
  version: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  links: { requirementId: string; linkedRequirementVersion: number; linkedBy: string; linkedAt: string }[];
}

interface DemoTestRunSeed {
  id: string;
  projectId: string;
  suiteName: string;
  environment: 'sandbox' | 'staging' | 'pre_prod_apac';
  executedBy: string;
  executedAt: string;
}

interface DemoUatSignoffSeed {
  id: string;
  projectId: string;
  testRunId: string;
  releaseTag: string;
  decision: 'approved' | 'changes_requested' | 'rejected';
  notes: string;
  decidedBy: string;
  decidedAt: string;
}

interface DemoDocPublicationSeed {
  id: string;
  projectId: string;
  docType: 'srs_dossier' | 'api_arch_handbook' | 'operations_runbook' | 'release_manual';
  title: string;
  version: number;
  status: 'draft' | 'published' | 'superseded';
  language: 'en' | 'id' | 'bilingual';
  compiledMarkdown: string;
  citationCount: number;
  publishedBy: string;
  publishedAt: string;
}

interface DemoSecurityFindingSeed {
  id: string;
  projectId: string;
  code: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'informational';
  owaspCategory: string;
  cweId: string;
  status: 'open' | 'remediated_pending_retest' | 'verified_closed' | 'accepted_risk';
  attackVector: string;
  remediationPlan: string;
  linkedRequirementId: string | null;
  reportedBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

interface DemoSecurityProbeSeed {
  controlId: string;
  controlName: string;
  owaspRef: string;
  outcome: 'blocked_attack' | 'attention' | 'exposed';
  detail: string;
}

interface DemoSecurityAssessmentSeed {
  id: string;
  projectId: string;
  campaignName: string;
  profile:
    | 'owasp_asvs_l2'
    | 'multi_tenant_rls_isolation'
    | 'api_auth_csrf_idempotency'
    | 'mas_trm_ojk_financial';
  targetScope: string;
  openFindingsCount: number;
  posture: 'hardened' | 'remediation_required' | 'critical_exposure';
  probeResults: DemoSecurityProbeSeed[];
  assessedBy: string;
  assessedAt: string;
}

interface DemoTenantSeed {
  id: (typeof DEMO_TENANT_IDS)[number];
  slug: string;
  name: string;
  users: DemoUserSeed[];
  workspaces: DemoWorkspaceSeed[];
  projects: DemoProjectSeed[];
  sources: DemoSourceSeed[];
  requirements: DemoRequirementSeed[];
  designArtifacts: DemoDesignArtifactSeed[];
  testRuns: DemoTestRunSeed[];
  uatSignoffs: DemoUatSignoffSeed[];
  docPublications: DemoDocPublicationSeed[];
  securityFindings: DemoSecurityFindingSeed[];
  securityAssessments: DemoSecurityAssessmentSeed[];
}

interface AuditDraft {
  tenantId: string;
  workspaceId?: string;
  projectId?: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  occurredAt: string;
  requestId: string;
  metadata: Record<string, unknown>;
}

const HASHED_AUDIT_FIELDS = [
  'tenantId',
  'workspaceId',
  'projectId',
  'actorId',
  'action',
  'targetType',
  'targetId',
  'occurredAt',
  'requestId',
  'metadata',
] as const;

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

function canonicalValue(value: unknown, path: string): JsonValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`non-finite number at ${path}`);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => canonicalValue(item, `${path}[${index}]`));
  }
  if (typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(`unsupported non-plain object at ${path}`);
    }
    const record = value as Record<string, unknown>;
    const result: { [key: string]: JsonValue } = {};
    for (const key of Object.keys(record).sort()) {
      if (record[key] === undefined) continue;
      result[key] = canonicalValue(record[key], `${path}.${key}`);
    }
    return result;
  }
  throw new Error(`unsupported JSON value at ${path}`);
}

/** Matches packages/audit/src/canonical-json.ts byte-for-byte. */
function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value, '$'));
}

function calculateAuditEventHash(previousHash: string | null, event: AuditDraft): string {
  const payload: Record<string, unknown> = {};
  for (const field of HASHED_AUDIT_FIELDS) {
    const value = event[field];
    if (value !== undefined) payload[field] = value;
  }
  return createHash('sha256')
    .update(previousHash ?? '', 'utf8')
    .update(canonicalJson(payload), 'utf8')
    .digest('hex');
}

function sha256Hex(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Matches packages/intake-evidence/src/chunker.ts byte-for-byte (targetChars=1000, overlapChars=100). */
function chunkDocument(document: string, targetChars = 1000, overlapChars = 100): ChunkDraft[] {
  if (!document) return [];
  const encoder = new TextEncoder();
  const boundaries = new Map<number, number>([[0, 0]]);
  let byteOffset = 0;
  for (let charOffset = 0; charOffset < document.length; ) {
    const point = document.codePointAt(charOffset)!;
    const width = point > 0xffff ? 2 : 1;
    byteOffset += encoder.encode(String.fromCodePoint(point)).length;
    charOffset += width;
    boundaries.set(charOffset, byteOffset);
  }

  const chunks: ChunkDraft[] = [];
  let start = 0;
  while (start < document.length) {
    let end = Math.min(start + targetChars, document.length);
    if (!boundaries.has(end)) end -= 1;
    if (end < document.length) {
      const whitespace = document.lastIndexOf(' ', end - 1);
      if (whitespace > start && whitespace >= start + Math.floor(targetChars * 0.6)) {
        end = whitespace + 1;
      }
    }
    if (end <= start) end = [...document.slice(start)][0]!.length + start;
    const text = document.slice(start, end);
    const digest = createHash('sha256').update(text, 'utf8').digest('hex');
    chunks.push({
      ordinal: chunks.length,
      text,
      charStart: start,
      charEnd: end,
      byteStart: boundaries.get(start)!,
      byteEnd: boundaries.get(end)!,
      sha256: digest,
    });
    if (end === document.length) break;
    let next = Math.max(start + 1, end - overlapChars);
    while (!boundaries.has(next)) next += 1;
    start = next;
  }
  return chunks;
}

function storageKeyFor(tenantId: string, projectId: string, sourceId: string, sha256: string): string {
  return `tenants/${tenantId}/projects/${projectId}/sources/${sourceId}/1/${sha256}`;
}

function chunkIdFor(prefix: string, ordinal: number): string {
  return `${prefix}${ordinal.toString(16).padStart(4, '0')}`;
}

function deterministicDurationMs(artifactId: string, version: number): number {
  const hash = createHash('sha256').update(`${artifactId}:${version}`).digest();
  return 42 + (hash.readUInt32BE(0) % 439);
}

const NUSANTARA_CHARTER_MD = `# BI-FAST & QRIS Cross-Border Instant Settlement Charter v2.4

## 1. Mandate & Participating Corridors
PT Nusantara Finansial Digital Tbk operates real-time QRIS Cross-Border settlement connecting Indonesia (BI-FAST / GPN), Singapore (PayNow / NETS), and Malaysia (DuitNow QR). All outbound and inbound payment legs MUST achieve end-to-end confirmation within 2,500 ms at P99 latency under peak festive traffic of 4,200 TPS across dual active-active regions in Jakarta and Singapore.

## 2. Idempotency & Duplicate Protection
Every initiation request carrying an ISO 20022 EndToEndId and partner corridor reference MUST be strictly idempotent for a minimum window of 72 hours. Retries received during transient network partitions between the BI-FAST hub and clearing switch MUST return the original authoritative settlement decision and MUST NEVER execute a duplicate debit against the customer CASA ledger or nostro liquidity pool.

## 3. Operational Continuity & Circuit Breaking
Corridor adapters MUST isolate downstream central bank timeouts using adaptive circuit breakers that trip at 5% consecutive gateway timeout rate over a 10-second rolling window. Pending instructions MUST transition cleanly to reconciliation queue state with cryptographic state proofs retained for operational recovery and regulator inspection.`;

const NUSANTARA_ISO20022_MD = `# ISO 20022 pacs.008 Clearing & Regulatory Retention Rules

## 1. Message Validation & Schema Integrity
All cross-border credit transfer messages (pacs.008.001.10) MUST undergo strict XSD schema validation, BICFI corridor allowlist verification, and SHA-256 canonical payload hashing before leaving the Nusantara clearing enclave. Any malformed remittance information, mismatched settlement currency code, or expired FX quote signature MUST be rejected immediately with pacs.002 RJCT status code and structured reason mapping.

## 2. Reversal & Exception Reconciliation
Unmatched clearing confirmations arriving after the 8-second synchronous settlement deadline MUST trigger automated exception reconciliation using camt.056 recall messaging. Every settlement state change MUST emit an append-only ledger entry linked to the originating pacs.008 digest so treasury operators can reconcile interbank nostro balances without manual spreadsheet intervention.

## 3. UU PDP & MAS TRM Audit Retention
Per Indonesia UU PDP Law No. 27/2022 and Singapore MAS TRM Guidelines, all settlement audit trails, FX quote locking certificates, and participant authorization decisions MUST be retained in tamper-evident hash-chained storage for a minimum of seven (7) years under active legal hold. Personally identifiable merchant and payer attributes MUST remain encrypted at rest and excluded from free-form audit metadata fields.`;

const NUSANTARA_SLA_CSV = [
  'corridor,settlement_rail,fx_quote_ttl_sec,max_slippage_bps,p99_latency_ms,settlement_currency',
  'ID-SG,BI-FAST to PayNow,15,12,2200,SGD',
  'SG-ID,PayNow to BI-FAST,15,12,2100,IDR',
  'ID-MY,BI-FAST to DuitNow,20,15,2400,MYR',
  'MY-ID,DuitNow to BI-FAST,20,15,2350,IDR',
].join('\n');

const MERIDIAN_POLICY_MD = `# MAS TRM Privileged Session Vault Policy v3.0

## 1. Just-In-Time Privileged Elevation
All administrative SSH, Kubernetes API, and HSM management sessions across Meridian Sovereign Cloud APAC clusters MUST use short-lived OIDC/MFA-verified certificates with a maximum TTL of 60 minutes. Static bastion passwords and standing cluster-admin kubeconfigs are strictly prohibited across production and DR zones.

## 2. Tamper-Evident Session Recording
Every privileged command stream and approval ticket MUST bind to a tenant-scoped SHA-256 hash chain with dual-control sign-off recorded prior to production secret rotation or firewall policy changes.`;

const ASTRAMEDIKA_SPEC_MD = `# SATUSEHAT FHIR R4 Diagnostic Consent Ledger Specification

## 1. Explicit Patient Consent Verification
Before exchanging diagnostic Observation or DiagnosticReport bundles with the Ministry of Health SATUSEHAT exchange, the gateway MUST verify an active FHIR R4 Consent resource scoped to the requesting facility, practitioner role, and diagnostic category. Expired or revoked consent grants MUST fail closed with HTTP 403 and zero PHI payload egress.

## 2. Retention & Audit Attribution
Every consent evaluation and FHIR resource relay MUST record practitioner identifier, consent resource ID, and payload digest in an append-only ledger complying with Ministry of Health medical record retention mandates.`;

const DEMO_SEEDS: DemoTenantSeed[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    slug: 'nusantara-fin',
    name: 'PT Nusantara Finansial Digital Tbk',
    users: [
      { id: '11000001-0000-4000-8000-000000000001', email: 'arif.wibowo@nusantara-fin.co.id', displayName: 'Arif Wibowo', role: 'Platform Admin' },
      { id: '11000001-0000-4000-8000-000000000002', email: 'nadia.kusuma@nusantara-fin.co.id', displayName: 'Nadia Kusuma', role: 'Project Owner' },
      { id: '11000001-0000-4000-8000-000000000003', email: 'rizky.pratama@nusantara-fin.co.id', displayName: 'Rizky Pratama', role: 'Business Analyst' },
      { id: '11000001-0000-4000-8000-000000000004', email: 'meilin.tan@nusantara-fin.co.id', displayName: 'Mei Lin Tan', role: 'Product Manager' },
      { id: '11000001-0000-4000-8000-000000000005', email: 'hendra.wijaya@nusantara-fin.co.id', displayName: 'Hendra Wijaya', role: 'Solution Architect' },
      { id: '11000001-0000-4000-8000-000000000006', email: 'dimas.saputra@nusantara-fin.co.id', displayName: 'Dimas Saputra', role: 'Developer' },
      { id: '11000001-0000-4000-8000-000000000007', email: 'siti.rahmawati@nusantara-fin.co.id', displayName: 'Siti Rahmawati', role: 'QA Engineer' },
      { id: '11000001-0000-4000-8000-000000000008', email: 'budi.santoso@nusantara-fin.co.id', displayName: 'Budi Santoso', role: 'UAT Approver' },
      { id: '11000001-0000-4000-8000-000000000011', email: 'ratna.permatasari@nusantara-fin.co.id', displayName: 'Ratna Permatasari', role: 'Principal Documentation' },
      { id: '11000001-0000-4000-8000-000000000012', email: 'reza.mahendra@nusantara-fin.co.id', displayName: 'Reza Mahendra', role: 'Red Team Penetration Testing' },
      { id: '11000001-0000-4000-8000-000000000009', email: 'kenji.takahashi@nusantara-fin.co.id', displayName: 'Dr. Kenji Takahashi', role: 'Auditor' },
      { id: '11000001-0000-4000-8000-000000000010', email: 'victoria.sterling@nusantara-fin.co.id', displayName: 'Victoria Sterling', role: 'Viewer' },
    ],
    workspaces: [
      { id: '12000001-0000-4000-8000-000000000001', slug: 'core-payment-clearing', name: 'Core Payment Clearing (BI-FAST / PayNow)' },
      { id: '12000001-0000-4000-8000-000000000002', slug: 'digital-treasury-risk', name: 'Digital Treasury & Risk' },
    ],
    projects: [
      {
        id: '13000001-0000-4000-8000-000000000001',
        workspaceId: '12000001-0000-4000-8000-000000000001',
        name: 'QRIS Cross-Border Instant Settlement v2.4 (ID-SG-MY)',
        description: 'Real-time QRIS cross-border clearing engine integrating BI-FAST, PayNow, and DuitNow with ISO 20022 pacs.008 provenance and UU PDP / MAS TRM audit retention.',
      },
    ],
    sources: [
      {
        id: '14000001-0000-4000-8000-000000000001',
        versionId: '15000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        fileName: 'BI-FAST-QRIS-CrossBorder-Charter-v2.4.md',
        contentType: 'text/markdown',
        parserId: 'markdown',
        parserVersion: '1.0',
        legalHold: false,
        createdBy: '11000001-0000-4000-8000-000000000002',
        createdAt: '2026-12-01T02:10:00.000Z',
        body: NUSANTARA_CHARTER_MD,
        chunkIdPrefix: '16000001-0000-4000-8000-00000001',
      },
      {
        id: '14000001-0000-4000-8000-000000000002',
        versionId: '15000001-0000-4000-8000-000000000002',
        projectId: '13000001-0000-4000-8000-000000000001',
        fileName: 'ISO20022-pacs008-Clearing-Rules.md',
        contentType: 'text/markdown',
        parserId: 'markdown',
        parserVersion: '1.0',
        legalHold: true,
        createdBy: '11000001-0000-4000-8000-000000000002',
        createdAt: '2026-12-01T02:20:00.000Z',
        body: NUSANTARA_ISO20022_MD,
        chunkIdPrefix: '16000001-0000-4000-8000-00000002',
      },
      {
        id: '14000001-0000-4000-8000-000000000003',
        versionId: '15000001-0000-4000-8000-000000000003',
        projectId: '13000001-0000-4000-8000-000000000001',
        fileName: 'MAS-OJK-FX-Settlement-SLA-Matrix.csv',
        contentType: 'text/csv',
        parserId: 'csv',
        parserVersion: '1.0',
        legalHold: false,
        createdBy: '11000001-0000-4000-8000-000000000003',
        createdAt: '2026-12-01T02:30:00.000Z',
        body: NUSANTARA_SLA_CSV,
        chunkIdPrefix: '16000001-0000-4000-8000-00000003',
      },
    ],
    requirements: [
      {
        id: '17000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        title: 'REQ-01: 72-Hour EndToEndId Idempotency Guarantee',
        description: 'All QRIS cross-border settlement initiations must enforce strict idempotency on ISO 20022 EndToEndId plus corridor reference for 72 hours, preventing duplicate debits across transient switch retries.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000003',
        updatedBy: '11000001-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T03:00:00.000Z',
        updatedAt: '2026-12-02T03:15:00.000Z',
        evidence: [{ sourceId: '14000001-0000-4000-8000-000000000001', chunkOrdinal: 0, linkedBy: '11000001-0000-4000-8000-000000000003', linkedAt: '2026-12-02T03:10:00.000Z' }],
      },
      {
        id: '17000001-0000-4000-8000-000000000002',
        projectId: '13000001-0000-4000-8000-000000000001',
        title: 'REQ-02: ISO 20022 pacs.008 Validation & Canonical Hash',
        description: 'Every outbound and inbound pacs.008.001.10 message must pass XSD schema validation, BICFI corridor allowlisting, and canonical SHA-256 digest signing before clearing enclave dispatch.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000003',
        updatedBy: '11000001-0000-4000-8000-000000000004',
        createdAt: '2026-12-02T03:20:00.000Z',
        updatedAt: '2026-12-02T03:30:00.000Z',
        evidence: [{ sourceId: '14000001-0000-4000-8000-000000000002', chunkOrdinal: 0, linkedBy: '11000001-0000-4000-8000-000000000003', linkedAt: '2026-12-02T03:25:00.000Z' }],
      },
      {
        id: '17000001-0000-4000-8000-000000000003',
        projectId: '13000001-0000-4000-8000-000000000001',
        title: 'REQ-03: FX Quote TTL & Slippage Guardrail (ID-SG-MY)',
        description: 'Updated v2 SLA: ID-SG and SG-ID FX quotes expire strictly after 15 seconds with max slippage of 12 bps; ID-MY and MY-ID expire after 20 seconds with max slippage of 15 bps before pacs.002 RJCT.',
        state: 'active',
        version: 2,
        createdBy: '11000001-0000-4000-8000-000000000004',
        updatedBy: '11000001-0000-4000-8000-000000000004',
        createdAt: '2026-12-02T03:40:00.000Z',
        updatedAt: '2026-12-05T04:00:00.000Z',
        evidence: [{ sourceId: '14000001-0000-4000-8000-000000000003', chunkOrdinal: 0, linkedBy: '11000001-0000-4000-8000-000000000004', linkedAt: '2026-12-02T03:45:00.000Z' }],
      },
      {
        id: '17000001-0000-4000-8000-000000000004',
        projectId: '13000001-0000-4000-8000-000000000001',
        title: 'REQ-04: 7-Year UU PDP & MAS TRM Audit Retention',
        description: 'Settlement audit chains, FX quote lock certificates, and authorization decisions must be preserved for 7 years under legal hold with PII excluded from free-form metadata.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000003',
        updatedBy: '11000001-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T04:00:00.000Z',
        updatedAt: '2026-12-02T04:10:00.000Z',
        evidence: [{ sourceId: '14000001-0000-4000-8000-000000000002', chunkOrdinal: 1, linkedBy: '11000001-0000-4000-8000-000000000003', linkedAt: '2026-12-02T04:05:00.000Z' }],
      },
      {
        id: '17000001-0000-4000-8000-000000000005',
        projectId: '13000001-0000-4000-8000-000000000001',
        title: 'REQ-05: Dispute Chargeback Arbitration Window (Pending OJK Addendum)',
        description: 'Define bilateral dispute chargeback arbitration SLA across BI-FAST and PayNow clearing partners once the signed OJK cross-border dispute addendum is uploaded as source evidence.',
        state: 'draft',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000003',
        updatedBy: '11000001-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T04:30:00.000Z',
        updatedAt: '2026-12-02T04:30:00.000Z',
      },
    ],
    designArtifacts: [
      {
        id: '18000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'architecture',
        title: 'Active-Active Jakarta-Singapore Clearing Architecture',
        body: 'Dual-region clearing enclave using BI-FAST ISO 20022 adapters, PayNow/DuitNow gateway mesh, synchronous Redis-backed idempotency barrier, and PostgreSQL RLS ledger replicas.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000005',
        updatedBy: '11000001-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T02:00:00.000Z',
        updatedAt: '2026-12-03T02:00:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:05:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:05:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000002',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'flow',
        title: 'pacs.008 Initiation to pacs.002 Finality Sequence',
        body: '1. QR scan & FX quote lock -> 2. EndToEndId idempotency claim -> 3. XSD + BICFI validation -> 4. Canonical SHA-256 sign -> 5. BI-FAST dispatch -> 6. camt.056 fallback on >8s timeout.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000005',
        updatedBy: '11000001-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T02:15:00.000Z',
        updatedAt: '2026-12-03T02:15:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:20:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:20:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000003',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'erd_ddl',
        title: 'Settlement Ledger & Audit Retention DDL Schema',
        body: 'CREATE TABLE qris_settlements (tenant_id uuid, end_to_end_id text, payload_sha256 char(64), fx_quote_id uuid, legal_hold boolean DEFAULT true, PRIMARY KEY (tenant_id, end_to_end_id));',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000005',
        updatedBy: '11000001-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T02:30:00.000Z',
        updatedAt: '2026-12-03T02:30:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000004', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:35:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000004',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'api_draft',
        title: 'POST /v2/qris/cross-border/settlements OpenAPI Draft',
        body: 'Accepts Idempotency-Key, EndToEndId, corridor enum (ID-SG, SG-ID, ID-MY, MY-ID), fxQuoteToken, and canonical pacs.008 XML/JSON payload. Enforces v2 15s/20s quote TTL checks.',
        state: 'active',
        version: 2,
        createdBy: '11000001-0000-4000-8000-000000000005',
        updatedBy: '11000001-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T02:45:00.000Z',
        updatedAt: '2026-12-05T04:20:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-03T02:50:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000003', linkedRequirementVersion: 2, linkedBy: '11000001-0000-4000-8000-000000000005', linkedAt: '2026-12-05T04:20:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000005',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'test_strategy',
        title: 'Peak Festive Load, Chaos & Regulatory Assurance Strategy',
        body: 'Validates 4,200 TPS clearing resilience, switch partition recovery, FX quote boundary expiration, and 7-year hash-chain verification before GA sign-off.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000007',
        updatedBy: '11000001-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T03:00:00.000Z',
        updatedAt: '2026-12-03T03:00:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:05:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:05:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000004', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:05:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000006',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'test_scenario',
        title: 'SCEN-02: Malformed pacs.008 & Unauthorized BICFI Rejection',
        body: 'Exercise inbound clearing messages containing tampered hashes, invalid remittance XML tags, and non-allowlisted BICFI identifiers; expect immediate pacs.002 RJCT.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000007',
        updatedBy: '11000001-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T03:20:00.000Z',
        updatedAt: '2026-12-03T03:20:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:25:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000007',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'test_case',
        title: 'TC-01: Duplicate EndToEndId Replay Within 72h Window',
        body: 'Submit identical BI-FAST to PayNow settlement twice after simulating TCP reset; assert HTTP 200 replay with identical ledger entry ID and zero second debit.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000007',
        updatedBy: '11000001-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T03:35:00.000Z',
        updatedAt: '2026-12-03T03:35:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:40:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000008',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'test_case',
        title: 'TC-02: pacs.008 Digest Verification & Legal Hold Lock',
        body: 'Verify canonical SHA-256 signature validation, pacs.002 RJCT on payload tampering, and HTTP 409 LEGAL_HOLD_ACTIVE on attempted deletion of retained clearing rules.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000007',
        updatedBy: '11000001-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T03:50:00.000Z',
        updatedAt: '2026-12-03T03:50:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:55:00.000Z' },
          { requirementId: '17000001-0000-4000-8000-000000000004', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T03:55:00.000Z' },
        ],
      },
      {
        id: '18000001-0000-4000-8000-000000000009',
        projectId: '13000001-0000-4000-8000-000000000001',
        kind: 'test_case',
        title: 'TC-03: Expired FX Quote Rejection Across ID-SG / ID-MY',
        body: 'Validate quote expiration enforcement and slippage ceiling breach responses. NOTE: Linked to REQ-03 v1 — refresh trace link after verifying updated v2 15s/20s matrix thresholds.',
        state: 'active',
        version: 1,
        createdBy: '11000001-0000-4000-8000-000000000007',
        updatedBy: '11000001-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T04:05:00.000Z',
        updatedAt: '2026-12-03T04:05:00.000Z',
        links: [
          { requirementId: '17000001-0000-4000-8000-000000000003', linkedRequirementVersion: 1, linkedBy: '11000001-0000-4000-8000-000000000007', linkedAt: '2026-12-03T04:10:00.000Z' },
        ],
      },
    ],
    testRuns: [
      {
        id: '19000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        suiteName: 'QRIS Cross-Border Regression & Chaos Gate #1',
        environment: 'pre_prod_apac',
        executedBy: '11000001-0000-4000-8000-000000000007',
        executedAt: '2026-12-06T06:30:00.000Z',
      },
    ],
    uatSignoffs: [
      {
        id: '1a000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        testRunId: '19000001-0000-4000-8000-000000000001',
        releaseTag: 'v2.4.0-RC1',
        decision: 'changes_requested',
        notes: 'Core BI-FAST idempotency and ISO 20022 clearing gates passed in pre_prod_apac. Mohon tim QA memperbarui trace link TC-03 yang stale terhadap REQ-03 v2 (FX Quote TTL 15s/20s) dan melampirkan addendum OJK untuk REQ-05 sebelum persetujuan UAT v2.4.0 GA.',
        decidedBy: '11000001-0000-4000-8000-000000000008',
        decidedAt: '2026-12-06T09:15:00.000Z',
      },
    ],
    docPublications: [
      {
        id: '1b000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        docType: 'srs_dossier',
        title: 'SRS & Regulatory Traceability Dossier — QRIS v2.4',
        version: 1,
        status: 'published',
        language: 'bilingual',
        citationCount: 4,
        publishedBy: '11000001-0000-4000-8000-000000000011',
        publishedAt: '2026-12-07T04:00:00.000Z',
        compiledMarkdown: [
          '# SRS & Regulatory Traceability Dossier — QRIS v2.4',
          '',
          '> **System Requirements & Traceability Dossier / Dokumen Spesifikasi Kebutuhan & Keterlacakan Sistem** — v1 (BILINGUAL)',
          '',
          '## Executive Summary / Ringkasan Eksekutif',
          '',
          'Authoritative specification dossier covering BI-FAST, PayNow, and DuitNow QRIS Cross-Border Instant Settlement v2.4 with UU PDP Law No. 27/2022 and MAS TRM alignment.',
          '',
          'Dokumen spesifikasi resmi ini memetakan seluruh kebutuhan aktif ke potongan bukti sumber ber-SHA-256, artefak desain, serta status gerbang UAT dan Red Team.',
          '',
          '## Evidence Sources / Sumber Bukti',
          '',
          '- `BI-FAST-QRIS-CrossBorder-Charter-v2.4.md` (v1, ready)',
          '- `ISO20022-pacs008-Clearing-Rules.md` (v1, ready, **Legal Hold Active**)',
          '- `MAS-OJK-FX-Settlement-SLA-Matrix.csv` (v1, ready)',
          '',
          '## Requirements Coverage / Cakupan Kebutuhan',
          '',
          '- **REQ-01**: 72-Hour EndToEndId Idempotency Guarantee (`active`, v1, 1 citation)',
          '- **REQ-02**: ISO 20022 pacs.008 Validation & Canonical Hash (`active`, v1, 1 citation)',
          '- **REQ-03**: FX Quote TTL & Slippage Guardrail (ID-SG-MY) (`active`, v2, 1 citation)',
          '- **REQ-04**: 7-Year UU PDP & MAS TRM Audit Retention (`active`, v1, 1 citation)',
          '- **REQ-05**: Dispute Chargeback Arbitration Window (`draft`, v1, pending OJK addendum)',
          '',
          '## Open Governance Items / Item Tata Kelola Terbuka',
          '',
          '- Refresh stale trace link `TC-03` to `REQ-03 v2`.',
          '- Complete Red Team retest closure for `RT-002` (ISO 20022 FX Quote Replay Window).',
        ].join('\n'),
      },
      {
        id: '1b000001-0000-4000-8000-000000000002',
        projectId: '13000001-0000-4000-8000-000000000001',
        docType: 'api_arch_handbook',
        title: 'API & Architecture Operations Handbook — BI-FAST / PayNow',
        version: 1,
        status: 'draft',
        language: 'bilingual',
        citationCount: 4,
        publishedBy: '11000001-0000-4000-8000-000000000011',
        publishedAt: '2026-12-07T05:30:00.000Z',
        compiledMarkdown: [
          '# API & Architecture Operations Handbook — BI-FAST / PayNow',
          '',
          '> **API & Architecture Engineering Handbook / Buku Panduan Arsitektur & Kontrak API** — v1 (BILINGUAL)',
          '',
          '## Active-Active Settlement Topology / Topologi Settlement Aktif-Aktif',
          '',
          'Dual active-active Jakarta (BI-FAST) and Singapore (PayNow) clearing enclaves connected through an idempotency barrier, adaptive circuit breaker (5% timeout / 10s), and PostgreSQL forced-RLS ledger replicas.',
          '',
          '## Primary Clearing Contract / Kontrak Kliring Utama',
          '',
          '- `POST /v2/qris/cross-border/settlements` — Requires `Idempotency-Key`, `EndToEndId`, corridor enum (`ID-SG`, `SG-ID`, `ID-MY`, `MY-ID`), `fxQuoteToken`, and canonical `pacs.008.001.10` digest.',
          '- Enforces 15s FX quote TTL on ID-SG/SG-ID (12 bps max slippage) and 20s TTL on ID-MY/MY-ID (15 bps max slippage).',
          '',
          '## Security Controls / Kontrol Keamanan',
          '',
          '- Forced PostgreSQL RLS across tenant-scoped ledger, documentation, security, and UAT tables.',
          '- Pending Red Team retest verification for `RT-002` before promoting this handbook from `draft` to `published`.',
        ].join('\n'),
      },
    ],
    securityFindings: [
      {
        id: '1c000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        code: 'RT-001',
        title: 'Cross-Tenant UUID Enumeration Blocked by Forced RLS',
        severity: 'medium',
        owaspCategory: 'A01:2021 Broken Access Control',
        cweId: 'CWE-639',
        status: 'verified_closed',
        attackVector: 'Attempted direct GET/PATCH against Tenant B project, requirement, and documentation UUIDs using a valid Tenant A Platform Admin session cookie.',
        remediationPlan: 'Confirmed PostgreSQL FORCE ROW LEVEL SECURITY filters foreign tenant UUIDs to HTTP 404 with zero existence oracle leakage. Verified closed during Q4 campaign.',
        linkedRequirementId: '17000001-0000-4000-8000-000000000004',
        reportedBy: '11000001-0000-4000-8000-000000000012',
        updatedBy: '11000001-0000-4000-8000-000000000012',
        createdAt: '2026-12-06T10:00:00.000Z',
        updatedAt: '2026-12-06T15:30:00.000Z',
      },
      {
        id: '1c000001-0000-4000-8000-000000000002',
        projectId: '13000001-0000-4000-8000-000000000001',
        code: 'RT-002',
        title: 'ISO 20022 FX Quote Replay Window',
        severity: 'high',
        owaspCategory: 'A07:2021 Identification and Authentication Failures',
        cweId: 'CWE-294',
        status: 'remediated_pending_retest',
        attackVector: 'Replayed a signed ID-SG FX quote token captured inside the 15-second TTL window across a second distinct EndToEndId payload before settlement finality.',
        remediationPlan: 'Engineering bound fxQuoteToken single-use consumption to (tenant_id, end_to_end_id) inside the idempotency transaction. Awaiting live Red Team retest confirmation to mark verified_closed.',
        linkedRequirementId: '17000001-0000-4000-8000-000000000003',
        reportedBy: '11000001-0000-4000-8000-000000000012',
        updatedBy: '11000001-0000-4000-8000-000000000012',
        createdAt: '2026-12-06T11:15:00.000Z',
        updatedAt: '2026-12-07T02:00:00.000Z',
      },
      {
        id: '1c000001-0000-4000-8000-000000000003',
        projectId: '13000001-0000-4000-8000-000000000001',
        code: 'RT-003',
        title: 'Verbose Development Error Hint Disabled in Production Guard',
        severity: 'low',
        owaspCategory: 'A05:2021 Security Misconfiguration',
        cweId: 'CWE-209',
        status: 'accepted_risk',
        attackVector: 'Probed demo persona diagnostic endpoints and malformed JSON error paths under development flags to inspect stack/hint exposure.',
        remediationPlan: 'Production builds reject demo auth routes with HTTP 404 and sanitize all unexpected exceptions to INTERNAL_ERROR envelope. Residual dev-only convenience risk formally accepted.',
        linkedRequirementId: null,
        reportedBy: '11000001-0000-4000-8000-000000000012',
        updatedBy: '11000001-0000-4000-8000-000000000012',
        createdAt: '2026-12-06T13:00:00.000Z',
        updatedAt: '2026-12-06T16:45:00.000Z',
      },
    ],
    securityAssessments: [
      {
        id: '1d000001-0000-4000-8000-000000000001',
        projectId: '13000001-0000-4000-8000-000000000001',
        campaignName: 'Q4 2026 APAC Pre-Production Red Team Campaign',
        profile: 'owasp_asvs_l2',
        targetScope: 'qris-cross-border-clearing-api',
        openFindingsCount: 1,
        posture: 'remediation_required',
        assessedBy: '11000001-0000-4000-8000-000000000012',
        assessedAt: '2026-12-07T07:00:00.000Z',
        probeResults: [
          {
            controlId: 'RLS-01',
            controlName: 'PostgreSQL Forced Row-Level Security Isolation',
            owaspRef: 'OWASP A01:2021 / ASVS V4.1',
            outcome: 'blocked_attack',
            detail: 'All public tenant tables enforce FORCE ROW LEVEL SECURITY including documentation_publications, security_assessments, security_findings, test_runs, and uat_signoffs.',
          },
          {
            controlId: 'HOLD-02',
            controlName: 'Legal-Hold Immutable Source Protection',
            owaspRef: 'OWASP A04:2021 / MAS TRM 9.1',
            outcome: 'blocked_attack',
            detail: 'Legal-hold schema invariant verified on public.sources; 1 active source locked against deletion.',
          },
          {
            controlId: 'AUTH-03',
            controlName: 'Session & CSRF Boundary Verification',
            owaspRef: 'OWASP A07:2021 / ASVS V3.4',
            outcome: 'blocked_attack',
            detail: '__Host-doctest_session hashed-token constraint verified with HMAC x-csrf-token guard on state-changing mutations.',
          },
          {
            controlId: 'IDEM-04',
            controlName: 'Scoped Idempotency Replay & Conflict Protection',
            owaspRef: 'OWASP API4:2023 / ASVS V11.1',
            outcome: 'blocked_attack',
            detail: 'Tenant+user scoped Idempotency-Key SHA-256 request hashing rejects cross-payload key reuse with HTTP 409.',
          },
          {
            controlId: 'AUDT-05',
            controlName: 'Append-Only Audit Trail Privilege Revocation',
            owaspRef: 'OWASP A09:2021 / ASVS V7.2',
            outcome: 'blocked_attack',
            detail: 'Append-only invariant verified: application role has UPDATE and DELETE revoked on public.audit_events.',
          },
          {
            controlId: 'FIND-06',
            controlName: 'Open Critical/High Red Team Finding Remediation Gate',
            owaspRef: 'OWASP ASVS V1.1 / Remediation SLA',
            outcome: 'attention',
            detail: '1 critical/high finding (RT-002) remains in remediated_pending_retest awaiting live Red Team closure.',
          },
        ],
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    slug: 'meridian-cloud-sg',
    name: 'Meridian Sovereign Cloud APAC Pte. Ltd.',
    users: [
      { id: '11000002-0000-4000-8000-000000000001', email: 'derrick.lim@meridian-cloud.sg', displayName: 'Derrick Lim', role: 'Platform Admin' },
      { id: '11000002-0000-4000-8000-000000000002', email: 'priya.nair@meridian-cloud.sg', displayName: 'Priya Nair', role: 'Project Owner' },
      { id: '11000002-0000-4000-8000-000000000003', email: 'haris.rahman@meridian-cloud.sg', displayName: 'Haris Rahman', role: 'Business Analyst' },
      { id: '11000002-0000-4000-8000-000000000004', email: 'evelyn.chua@meridian-cloud.sg', displayName: 'Evelyn Chua', role: 'Product Manager' },
      { id: '11000002-0000-4000-8000-000000000005', email: 'marcus.tan@meridian-cloud.sg', displayName: 'Marcus Tan', role: 'Solution Architect' },
      { id: '11000002-0000-4000-8000-000000000006', email: 'wei.chen@meridian-cloud.sg', displayName: 'Wei Chen', role: 'Developer' },
      { id: '11000002-0000-4000-8000-000000000007', email: 'rachel.ong@meridian-cloud.sg', displayName: 'Rachel Ong', role: 'QA Engineer' },
      { id: '11000002-0000-4000-8000-000000000008', email: 'vincent.koh@meridian-cloud.sg', displayName: 'Vincent Koh', role: 'UAT Approver' },
      { id: '11000002-0000-4000-8000-000000000011', email: 'sheryl.tan@meridian-cloud.sg', displayName: 'Sheryl Tan', role: 'Principal Documentation' },
      { id: '11000002-0000-4000-8000-000000000012', email: 'adrian.teo@meridian-cloud.sg', displayName: 'Adrian Teo', role: 'Red Team Penetration Testing' },
      { id: '11000002-0000-4000-8000-000000000009', email: 'claire.sato@meridian-cloud.sg', displayName: 'Claire Sato', role: 'Auditor' },
      { id: '11000002-0000-4000-8000-000000000010', email: 'daniel.goh@meridian-cloud.sg', displayName: 'Daniel Goh', role: 'Viewer' },
    ],
    workspaces: [
      { id: '12000002-0000-4000-8000-000000000001', slug: 'zero-trust-identity', name: 'APAC Zero-Trust Identity Mesh' },
    ],
    projects: [
      {
        id: '13000002-0000-4000-8000-000000000001',
        workspaceId: '12000002-0000-4000-8000-000000000001',
        name: 'MAS TRM Privileged Session Vault v3.0',
        description: 'Zero-standing-privilege SSH, Kubernetes API, and HSM certificate broker aligned with MAS TRM and CSA Singapore requirements.',
      },
    ],
    sources: [
      {
        id: '14000002-0000-4000-8000-000000000001',
        versionId: '15000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        fileName: 'MAS-TRM-Privileged-Session-Policy-v3.0.md',
        contentType: 'text/markdown',
        parserId: 'markdown',
        parserVersion: '1.0',
        legalHold: true,
        createdBy: '11000002-0000-4000-8000-000000000002',
        createdAt: '2026-12-01T05:00:00.000Z',
        body: MERIDIAN_POLICY_MD,
        chunkIdPrefix: '16000002-0000-4000-8000-00000001',
      },
    ],
    requirements: [
      {
        id: '17000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        title: 'SEC-01: 60-Minute Ephemeral MFA-Bound Admin Certificates',
        description: 'All administrative SSH, Kubernetes, and HSM sessions must issue OIDC/MFA-verified certificates expiring within 60 minutes with zero static credentials.',
        state: 'active',
        version: 1,
        createdBy: '11000002-0000-4000-8000-000000000003',
        updatedBy: '11000002-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T05:00:00.000Z',
        updatedAt: '2026-12-02T05:10:00.000Z',
        evidence: [{ sourceId: '14000002-0000-4000-8000-000000000001', chunkOrdinal: 0, linkedBy: '11000002-0000-4000-8000-000000000003', linkedAt: '2026-12-02T05:05:00.000Z' }],
      },
      {
        id: '17000002-0000-4000-8000-000000000002',
        projectId: '13000002-0000-4000-8000-000000000001',
        title: 'SEC-02: Dual-Control Hash-Chained Session Transcripts',
        description: 'Every privileged command session and approval ticket must link into a tenant-scoped SHA-256 hash chain before secret rotation or firewall mutations.',
        state: 'active',
        version: 1,
        createdBy: '11000002-0000-4000-8000-000000000003',
        updatedBy: '11000002-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T05:15:00.000Z',
        updatedAt: '2026-12-02T05:20:00.000Z',
        evidence: [{ sourceId: '14000002-0000-4000-8000-000000000001', chunkOrdinal: 0, linkedBy: '11000002-0000-4000-8000-000000000003', linkedAt: '2026-12-02T05:18:00.000Z' }],
      },
    ],
    designArtifacts: [
      {
        id: '18000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        kind: 'architecture',
        title: 'Sovereign CA & Session Proxy Architecture',
        body: 'Hardware-backed intermediate CA issuing short-lived SSH/x509 certificates gated by OIDC MFA and dual-control approval workflows.',
        state: 'active',
        version: 1,
        createdBy: '11000002-0000-4000-8000-000000000005',
        updatedBy: '11000002-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T05:00:00.000Z',
        updatedAt: '2026-12-03T05:00:00.000Z',
        links: [
          { requirementId: '17000002-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000002-0000-4000-8000-000000000005', linkedAt: '2026-12-03T05:05:00.000Z' },
        ],
      },
      {
        id: '18000002-0000-4000-8000-000000000002',
        projectId: '13000002-0000-4000-8000-000000000001',
        kind: 'test_case',
        title: 'TC-SEC-01: Expired Certificate & Unapproved Rotation Block',
        body: 'Verify session gateway revokes certificates at T+60m and blocks HSM rotation absent dual-control approval transcript.',
        state: 'active',
        version: 1,
        createdBy: '11000002-0000-4000-8000-000000000007',
        updatedBy: '11000002-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T05:20:00.000Z',
        updatedAt: '2026-12-03T05:20:00.000Z',
        links: [
          { requirementId: '17000002-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000002-0000-4000-8000-000000000007', linkedAt: '2026-12-03T05:25:00.000Z' },
          { requirementId: '17000002-0000-4000-8000-000000000002', linkedRequirementVersion: 1, linkedBy: '11000002-0000-4000-8000-000000000007', linkedAt: '2026-12-03T05:25:00.000Z' },
        ],
      },
    ],
    testRuns: [
      {
        id: '19000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        suiteName: 'MAS TRM Quarterly Vault Compliance Gate',
        environment: 'pre_prod_apac',
        executedBy: '11000002-0000-4000-8000-000000000007',
        executedAt: '2026-12-06T07:00:00.000Z',
      },
    ],
    uatSignoffs: [],
    docPublications: [
      {
        id: '1b000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        docType: 'operations_runbook',
        title: 'MAS TRM Privileged Session Vault Operations Runbook v3.0',
        version: 1,
        status: 'published',
        language: 'en',
        citationCount: 2,
        publishedBy: '11000002-0000-4000-8000-000000000011',
        publishedAt: '2026-12-07T06:00:00.000Z',
        compiledMarkdown: [
          '# MAS TRM Privileged Session Vault Operations Runbook v3.0',
          '',
          '> **Production Operations & Governance Runbook** — v1 (EN)',
          '',
          '## Operational Controls',
          '',
          '- Short-lived OIDC/MFA-verified certificates expire strictly at 60 minutes (SEC-01).',
          '- Dual-control hash-chained transcripts precede production secret rotation and firewall changes (SEC-02).',
          '- All legal-hold policy sources remain immutable under CSA Singapore / MAS TRM assurance.',
        ].join('\n'),
      },
    ],
    securityFindings: [
      {
        id: '1c000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        code: 'RT-001',
        title: 'SSH Certificate TTL Boundary Skew Verification',
        severity: 'low',
        owaspCategory: 'A02:2021 Cryptographic Failures',
        cweId: 'CWE-324',
        status: 'verified_closed',
        attackVector: 'Attempted to extend short-lived SSH elevation session beyond 60m TTL using a +/-30s NTP skew probe.',
        remediationPlan: 'Server-side CA enforces strict UTC epoch cut-off with 5-second max skew tolerance. Verified closed with zero lingering sessions.',
        linkedRequirementId: '17000002-0000-4000-8000-000000000001',
        reportedBy: '11000002-0000-4000-8000-000000000012',
        updatedBy: '11000002-0000-4000-8000-000000000012',
        createdAt: '2026-12-06T12:00:00.000Z',
        updatedAt: '2026-12-06T16:00:00.000Z',
      },
    ],
    securityAssessments: [
      {
        id: '1d000002-0000-4000-8000-000000000001',
        projectId: '13000002-0000-4000-8000-000000000001',
        campaignName: 'Q4 2026 MAS TRM Privileged Vault Red Team Review',
        profile: 'mas_trm_ojk_financial',
        targetScope: 'sovereign-vault-certificate-broker',
        openFindingsCount: 0,
        posture: 'hardened',
        assessedBy: '11000002-0000-4000-8000-000000000012',
        assessedAt: '2026-12-07T07:15:00.000Z',
        probeResults: [
          {
            controlId: 'RLS-01',
            controlName: 'PostgreSQL Forced Row-Level Security Isolation',
            owaspRef: 'OWASP A01:2021 / ASVS V4.1',
            outcome: 'blocked_attack',
            detail: 'Forced RLS active across all tenant-scoped tables.',
          },
          {
            controlId: 'HOLD-02',
            controlName: 'Legal-Hold Immutable Source Protection',
            owaspRef: 'OWASP A04:2021 / MAS TRM 9.1',
            outcome: 'blocked_attack',
            detail: 'MAS TRM v3.0 policy source protected by active legal hold.',
          },
          {
            controlId: 'AUTH-03',
            controlName: 'Session & CSRF Boundary Verification',
            owaspRef: 'OWASP A07:2021 / ASVS V3.4',
            outcome: 'blocked_attack',
            detail: 'Hashed session tokens and HMAC CSRF guards enforced.',
          },
          {
            controlId: 'IDEM-04',
            controlName: 'Scoped Idempotency Replay & Conflict Protection',
            owaspRef: 'OWASP API4:2023 / ASVS V11.1',
            outcome: 'blocked_attack',
            detail: 'Tenant+user scoped idempotency hashing rejects replay conflicts.',
          },
          {
            controlId: 'AUDT-05',
            controlName: 'Append-Only Audit Trail Privilege Revocation',
            owaspRef: 'OWASP A09:2021 / ASVS V7.2',
            outcome: 'blocked_attack',
            detail: 'UPDATE and DELETE privileges revoked from application role on audit_events.',
          },
          {
            controlId: 'FIND-06',
            controlName: 'Open Critical/High Red Team Finding Remediation Gate',
            owaspRef: 'OWASP ASVS V1.1 / Remediation SLA',
            outcome: 'blocked_attack',
            detail: 'Zero open critical or high Red Team findings remain.',
          },
        ],
      },
    ],
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    slug: 'astramedika-id',
    name: 'AstraMedika Clinical Systems Tbk',
    users: [
      { id: '11000003-0000-4000-8000-000000000001', email: 'dr.bambang@astramedika.co.id', displayName: 'Dr. Bambang Gunawan', role: 'Platform Admin' },
      { id: '11000003-0000-4000-8000-000000000002', email: 'laras.sari@astramedika.co.id', displayName: 'Laras Sari', role: 'Project Owner' },
      { id: '11000003-0000-4000-8000-000000000003', email: 'reza.maulana@astramedika.co.id', displayName: 'Reza Maulana', role: 'Business Analyst' },
      { id: '11000003-0000-4000-8000-000000000004', email: 'ayu.lestari@astramedika.co.id', displayName: 'Ayu Lestari', role: 'Product Manager' },
      { id: '11000003-0000-4000-8000-000000000005', email: 'farhan.hidayat@astramedika.co.id', displayName: 'Farhan Hidayat', role: 'Solution Architect' },
      { id: '11000003-0000-4000-8000-000000000006', email: 'putri.amalia@astramedika.co.id', displayName: 'Putri Amalia', role: 'Developer' },
      { id: '11000003-0000-4000-8000-000000000007', email: 'yogesh.patel@astramedika.co.id', displayName: 'Yogesh Patel', role: 'QA Engineer' },
      { id: '11000003-0000-4000-8000-000000000008', email: 'dr.ratna@astramedika.co.id', displayName: 'Dr. Ratna Dewi', role: 'UAT Approver' },
      { id: '11000003-0000-4000-8000-000000000011', email: 'dewi.kartika@astramedika.co.id', displayName: 'Dewi Kartika', role: 'Principal Documentation' },
      { id: '11000003-0000-4000-8000-000000000012', email: 'bagas.prasetyo@astramedika.co.id', displayName: 'Bagas Prasetyo', role: 'Red Team Penetration Testing' },
      { id: '11000003-0000-4000-8000-000000000009', email: 'anton.wijaya@astramedika.co.id', displayName: 'Anton Wijaya', role: 'Auditor' },
      { id: '11000003-0000-4000-8000-000000000010', email: 'nadira.syah@astramedika.co.id', displayName: 'Nadira Syah', role: 'Viewer' },
    ],
    workspaces: [
      { id: '12000003-0000-4000-8000-000000000001', slug: 'satusehat-exchange', name: 'SATUSEHAT Clinical Exchange' },
    ],
    projects: [
      {
        id: '13000003-0000-4000-8000-000000000001',
        workspaceId: '12000003-0000-4000-8000-000000000001',
        name: 'FHIR R4 Diagnostic Consent Ledger',
        description: 'Patient consent verification and tamper-evident relay ledger for Indonesia Ministry of Health SATUSEHAT FHIR R4 interoperability.',
      },
    ],
    sources: [
      {
        id: '14000003-0000-4000-8000-000000000001',
        versionId: '15000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        fileName: 'SATUSEHAT-FHIR-R4-Consent-Spec.md',
        contentType: 'text/markdown',
        parserId: 'markdown',
        parserVersion: '1.0',
        legalHold: false,
        createdBy: '11000003-0000-4000-8000-000000000002',
        createdAt: '2026-12-01T06:00:00.000Z',
        body: ASTRAMEDIKA_SPEC_MD,
        chunkIdPrefix: '16000003-0000-4000-8000-00000001',
      },
    ],
    requirements: [
      {
        id: '17000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        title: 'CLI-01: Fail-Closed FHIR R4 Consent Enforcement',
        description: 'Diagnostic Observation and DiagnosticReport relays to SATUSEHAT must verify active Consent scope and deny revoked or expired grants with HTTP 403 and zero PHI egress.',
        state: 'active',
        version: 1,
        createdBy: '11000003-0000-4000-8000-000000000003',
        updatedBy: '11000003-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T06:00:00.000Z',
        updatedAt: '2026-12-02T06:10:00.000Z',
        evidence: [{ sourceId: '14000003-0000-4000-8000-000000000001', chunkOrdinal: 0, linkedBy: '11000003-0000-4000-8000-000000000003', linkedAt: '2026-12-02T06:05:00.000Z' }],
      },
      {
        id: '17000003-0000-4000-8000-000000000002',
        projectId: '13000003-0000-4000-8000-000000000001',
        title: 'CLI-02: Emergency Break-Glass Physician Override Policy',
        description: 'Draft specification pending clinical ethics committee approval and signed Ministry of Health guideline citation.',
        state: 'draft',
        version: 1,
        createdBy: '11000003-0000-4000-8000-000000000003',
        updatedBy: '11000003-0000-4000-8000-000000000003',
        createdAt: '2026-12-02T06:20:00.000Z',
        updatedAt: '2026-12-02T06:20:00.000Z',
      },
    ],
    designArtifacts: [
      {
        id: '18000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        kind: 'erd_ddl',
        title: 'FHIR Consent Ledger & Relay Audit DDL',
        body: 'CREATE TABLE fhir_consent_decisions (tenant_id uuid, consent_id text, payload_sha256 char(64), decision text, decided_at timestamptz NOT NULL);',
        state: 'active',
        version: 1,
        createdBy: '11000003-0000-4000-8000-000000000005',
        updatedBy: '11000003-0000-4000-8000-000000000005',
        createdAt: '2026-12-03T06:00:00.000Z',
        updatedAt: '2026-12-03T06:00:00.000Z',
        links: [
          { requirementId: '17000003-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000003-0000-4000-8000-000000000005', linkedAt: '2026-12-03T06:05:00.000Z' },
        ],
      },
      {
        id: '18000003-0000-4000-8000-000000000002',
        projectId: '13000003-0000-4000-8000-000000000001',
        kind: 'test_case',
        title: 'TC-CLI-01: Revoked Consent Blocks DiagnosticReport Relay',
        body: 'Simulate revoked FHIR Consent grant prior to Observation relay; assert HTTP 403 and confirm zero PHI attributes written to audit metadata.',
        state: 'active',
        version: 1,
        createdBy: '11000003-0000-4000-8000-000000000007',
        updatedBy: '11000003-0000-4000-8000-000000000007',
        createdAt: '2026-12-03T06:15:00.000Z',
        updatedAt: '2026-12-03T06:15:00.000Z',
        links: [
          { requirementId: '17000003-0000-4000-8000-000000000001', linkedRequirementVersion: 1, linkedBy: '11000003-0000-4000-8000-000000000007', linkedAt: '2026-12-03T06:20:00.000Z' },
        ],
      },
    ],
    testRuns: [
      {
        id: '19000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        suiteName: 'SATUSEHAT Consent Interoperability Check #1',
        environment: 'staging',
        executedBy: '11000003-0000-4000-8000-000000000007',
        executedAt: '2026-12-06T08:00:00.000Z',
      },
    ],
    uatSignoffs: [],
    docPublications: [
      {
        id: '1b000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        docType: 'srs_dossier',
        title: 'SATUSEHAT FHIR R4 Consent Compliance Dossier',
        version: 1,
        status: 'published',
        language: 'bilingual',
        citationCount: 1,
        publishedBy: '11000003-0000-4000-8000-000000000011',
        publishedAt: '2026-12-07T06:30:00.000Z',
        compiledMarkdown: [
          '# SATUSEHAT FHIR R4 Consent Compliance Dossier',
          '',
          '> **System Requirements & Traceability Dossier / Dokumen Spesifikasi Kebutuhan & Keterlacakan Sistem** — v1 (BILINGUAL)',
          '',
          '## Consent Verification Mandate / Mandat Verifikasi Persetujuan Pasien',
          '',
          'Every diagnostic Observation or DiagnosticReport relay to Indonesia Ministry of Health SATUSEHAT enforces active FHIR R4 Consent checks and fails closed with HTTP 403 and zero PHI egress.',
        ].join('\n'),
      },
    ],
    securityFindings: [
      {
        id: '1c000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        code: 'RT-001',
        title: 'Revoked FHIR Consent Token Replay Prevention',
        severity: 'medium',
        owaspCategory: 'A01:2021 Broken Access Control',
        cweId: 'CWE-863',
        status: 'verified_closed',
        attackVector: 'Replayed a previously valid FHIR Consent reference token immediately after patient revocation prior to Observation relay.',
        remediationPlan: 'Gateway re-checks authoritative consent state synchronously prior to egress, returning HTTP 403 with zero PHI logged. Verified closed.',
        linkedRequirementId: '17000003-0000-4000-8000-000000000001',
        reportedBy: '11000003-0000-4000-8000-000000000012',
        updatedBy: '11000003-0000-4000-8000-000000000012',
        createdAt: '2026-12-06T12:30:00.000Z',
        updatedAt: '2026-12-06T17:00:00.000Z',
      },
    ],
    securityAssessments: [
      {
        id: '1d000003-0000-4000-8000-000000000001',
        projectId: '13000003-0000-4000-8000-000000000001',
        campaignName: 'Q4 2026 SATUSEHAT FHIR Consent Penetration Test',
        profile: 'multi_tenant_rls_isolation',
        targetScope: 'fhir-r4-consent-relay-gateway',
        openFindingsCount: 0,
        posture: 'hardened',
        assessedBy: '11000003-0000-4000-8000-000000000012',
        assessedAt: '2026-12-07T07:30:00.000Z',
        probeResults: [
          {
            controlId: 'RLS-01',
            controlName: 'PostgreSQL Forced Row-Level Security Isolation',
            owaspRef: 'OWASP A01:2021 / ASVS V4.1',
            outcome: 'blocked_attack',
            detail: 'Forced RLS isolates clinical tenant datasets with zero cross-tenant leakage.',
          },
          {
            controlId: 'HOLD-02',
            controlName: 'Legal-Hold Immutable Source Protection',
            owaspRef: 'OWASP A04:2021 / MAS TRM 9.1',
            outcome: 'blocked_attack',
            detail: 'Legal-hold schema protection invariant verified on public.sources.',
          },
          {
            controlId: 'AUTH-03',
            controlName: 'Session & CSRF Boundary Verification',
            owaspRef: 'OWASP A07:2021 / ASVS V3.4',
            outcome: 'blocked_attack',
            detail: 'Session cookie hashing and HMAC CSRF validation enforced.',
          },
          {
            controlId: 'IDEM-04',
            controlName: 'Scoped Idempotency Replay & Conflict Protection',
            owaspRef: 'OWASP API4:2023 / ASVS V11.1',
            outcome: 'blocked_attack',
            detail: 'Scoped idempotency protection blocks duplicate or conflicting mutations.',
          },
          {
            controlId: 'AUDT-05',
            controlName: 'Append-Only Audit Trail Privilege Revocation',
            owaspRef: 'OWASP A09:2021 / ASVS V7.2',
            outcome: 'blocked_attack',
            detail: 'UPDATE and DELETE privileges revoked from application role on audit_events.',
          },
          {
            controlId: 'FIND-06',
            controlName: 'Open Critical/High Red Team Finding Remediation Gate',
            owaspRef: 'OWASP ASVS V1.1 / Remediation SLA',
            outcome: 'blocked_attack',
            detail: 'Zero open critical or high Red Team findings remain.',
          },
        ],
      },
    ],
  },
];

/** Hydrates in-memory or compatible artifact storage with the exact bytes matching seeded sources. */
export async function hydrateDemoArtifactStorage(storage: DemoArtifactStorageSink): Promise<void> {
  for (const tenant of DEMO_SEEDS) {
    for (const source of tenant.sources) {
      const body = new TextEncoder().encode(source.body);
      const sha256 = sha256Hex(body);
      const key = storageKeyFor(tenant.id, source.projectId, source.id, sha256);
      await storage.put({
        tenantId: tenant.id,
        key,
        contentType: source.contentType,
        body,
      });
    }
  }
}

/**
 * Seeds the 3 enterprise APAC demo tenants, all 12 fixed role personas per tenant,
 * realistic workspaces/projects, ready evidence sources with exact chunk offsets,
 * requirements, design & test artifacts, test runs, UAT sign-offs, Principal
 * Documentation publications, Red Team security assessments & findings, and
 * valid SHA-256 hash-chained audit events. Idempotently upgrades existing seeded
 * tenants without breaking their existing audit chain.
 */
export async function seedEnterpriseDemoData(pool: Pool): Promise<void> {
  await migrate(pool);
  await seedSystemRoles(pool);

  for (const tenant of DEMO_SEEDS) {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [tenant.id]);
      const existing = await client.query<{ count: string }>(
        `select count(*)::text as count from audit_events where tenant_id = $1`,
        [tenant.id],
      );
      const tenantExists = await client.query(`select 1 from tenants where id = $1`, [tenant.id]);
      if ((tenantExists.rowCount ?? 0) > 0 && Number(existing.rows[0]?.count ?? 0) > 0) {
        await upsertTenantUsersAndMemberships(client, tenant);
        await seedPhase6Additions(client, tenant);
        await client.query('commit');
        continue;
      }

      await seedSingleTenant(client, tenant);
      await seedPhase6Additions(client, tenant);
      await client.query('commit');
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  await seedEnterpriseDemoDataV2(pool);
}

async function upsertTenantUsersAndMemberships(
  client: PoolClient,
  tenant: DemoTenantSeed,
): Promise<void> {
  for (const user of tenant.users) {
    await client.query(
      `insert into users (id, tenant_id, email, display_name)
       values ($1, $2, $3, $4)
       on conflict (id) do nothing`,
      [user.id, tenant.id, user.email.toLowerCase(), user.displayName],
    );
    await client.query(
      `insert into memberships (tenant_id, user_id, role_id, workspace_id, project_id)
       select $1, $2, r.id, null, null from roles r where r.name = $3
       on conflict do nothing`,
      [tenant.id, user.id, user.role],
    );
  }
}

async function computeProjectManifestSha256(
  client: PoolClient,
  tenantId: string,
  projectId: string,
): Promise<string> {
  const sourceRows = await client.query<{ id: string; latest_version: number; sha256: string }>(
    `select id, latest_version, sha256
       from sources
      where tenant_id = $1 and project_id = $2 and deleted_at is null
      order by id asc`,
    [tenantId, projectId],
  );
  const reqRows = await client.query<{ id: string; version: number; state: string }>(
    `select id, version, state
       from requirements
      where tenant_id = $1 and project_id = $2 and state <> 'archived'
      order by id asc`,
    [tenantId, projectId],
  );
  const artifactRows = await client.query<{
    id: string;
    kind: string;
    version: number;
    state: string;
  }>(
    `select id, kind, version, state
       from design_artifacts
      where tenant_id = $1 and project_id = $2 and state <> 'archived'
      order by id asc`,
    [tenantId, projectId],
  );
  return sha256Hex(
    canonicalJson({
      sources: sourceRows.rows.map((row) => `${row.id}:${row.latest_version}:${row.sha256.trim()}`),
      requirements: reqRows.rows.map((row) => `${row.id}:${row.version}:${row.state}`),
      designArtifacts: artifactRows.rows.map(
        (row) => `${row.id}:${row.kind}:${row.version}:${row.state}`,
      ),
    }),
  );
}

async function appendChainedAuditDrafts(
  client: PoolClient,
  tenantId: string,
  drafts: AuditDraft[],
): Promise<void> {
  if (drafts.length === 0) return;
  drafts.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [`audit-chain:${tenantId}`]);
  const tail = await client.query<{ sequence: string | number; event_hash: string }>(
    `select sequence, event_hash
       from audit_events
      where tenant_id = $1
      order by sequence desc
      limit 1`,
    [tenantId],
  );
  const previous = tail.rows[0];
  let previousHash: string | null = previous ? previous.event_hash : null;
  let sequence = previous ? Number(previous.sequence) + 1 : 1;
  for (const event of drafts) {
    const eventHash = calculateAuditEventHash(previousHash, event);
    await client.query(
      `insert into audit_events
         (tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
          target_id, occurred_at, request_id, metadata, previous_hash, event_hash)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        event.tenantId,
        sequence,
        event.workspaceId ?? null,
        event.projectId ?? null,
        event.actorId,
        event.action,
        event.targetType,
        event.targetId,
        event.occurredAt,
        event.requestId,
        event.metadata,
        previousHash,
        eventHash,
      ],
    );
    previousHash = eventHash;
    sequence += 1;
  }
}

async function seedPhase6Additions(client: PoolClient, tenant: DemoTenantSeed): Promise<void> {
  const projectWorkspace = new Map(tenant.projects.map((p) => [p.id, p.workspaceId]));
  const manifestCache = new Map<string, string>();
  const auditDrafts: AuditDraft[] = [];

  for (const pub of tenant.docPublications) {
    let manifestSha = manifestCache.get(pub.projectId);
    if (!manifestSha) {
      manifestSha = await computeProjectManifestSha256(client, tenant.id, pub.projectId);
      manifestCache.set(pub.projectId, manifestSha);
    }
    const inserted = await client.query<{ id: string }>(
      `insert into documentation_publications
         (id, tenant_id, project_id, doc_type, title, version, status, language,
          compiled_markdown, source_manifest_sha256, citation_count, published_by, published_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       on conflict (id) do nothing
       returning id`,
      [
        pub.id,
        tenant.id,
        pub.projectId,
        pub.docType,
        pub.title,
        pub.version,
        pub.status,
        pub.language,
        pub.compiledMarkdown,
        manifestSha,
        pub.citationCount,
        pub.publishedBy,
        pub.publishedAt,
      ],
    );
    if ((inserted.rowCount ?? 0) > 0) {
      const workspaceId = projectWorkspace.get(pub.projectId)!;
      auditDrafts.push({
        tenantId: tenant.id,
        workspaceId,
        projectId: pub.projectId,
        actorId: pub.publishedBy,
        action: 'documentation.compiled',
        targetType: 'documentation_publication',
        targetId: pub.id,
        occurredAt: pub.publishedAt,
        requestId: `seed-${tenant.slug}-doc-${pub.id.slice(-2)}`,
        metadata: {
          docType: pub.docType,
          version: pub.version,
          language: pub.language,
          citationCount: pub.citationCount,
          sourceManifestSha256: manifestSha,
        },
      });
    }
  }

  for (const finding of tenant.securityFindings) {
    const inserted = await client.query<{ id: string }>(
      `insert into security_findings
         (id, tenant_id, project_id, code, title, severity, owasp_category, cwe_id,
          status, attack_vector, remediation_plan, linked_requirement_id,
          reported_by, updated_by, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       on conflict (id) do nothing
       returning id`,
      [
        finding.id,
        tenant.id,
        finding.projectId,
        finding.code,
        finding.title,
        finding.severity,
        finding.owaspCategory,
        finding.cweId,
        finding.status,
        finding.attackVector,
        finding.remediationPlan,
        finding.linkedRequirementId,
        finding.reportedBy,
        finding.updatedBy,
        finding.createdAt,
        finding.updatedAt,
      ],
    );
    if ((inserted.rowCount ?? 0) > 0) {
      const workspaceId = projectWorkspace.get(finding.projectId)!;
      auditDrafts.push({
        tenantId: tenant.id,
        workspaceId,
        projectId: finding.projectId,
        actorId: finding.reportedBy,
        action: 'security_finding.reported',
        targetType: 'security_finding',
        targetId: finding.id,
        occurredAt: finding.createdAt,
        requestId: `seed-${tenant.slug}-secf-${finding.id.slice(-2)}`,
        metadata: {
          code: finding.code,
          severity: finding.severity,
          cweId: finding.cweId,
          status: finding.status,
        },
      });
    }
  }

  for (const assessment of tenant.securityAssessments) {
    const vectorsExecuted = assessment.probeResults.length;
    const vectorsBlocked = assessment.probeResults.filter(
      (p) => p.outcome === 'blocked_attack',
    ).length;
    const evidenceDigest = sha256Hex(
      canonicalJson({
        tenantId: tenant.id,
        projectId: assessment.projectId,
        campaignName: assessment.campaignName,
        profile: assessment.profile,
        targetScope: assessment.targetScope,
        vectorsExecuted,
        vectorsBlocked,
        openFindingsCount: assessment.openFindingsCount,
        posture: assessment.posture,
        probeResults: assessment.probeResults,
      }),
    );
    const inserted = await client.query<{ id: string }>(
      `insert into security_assessments
         (id, tenant_id, project_id, campaign_name, profile, target_scope,
          vectors_executed, vectors_blocked, open_findings_count, posture,
          probe_results, evidence_digest, assessed_by, assessed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       on conflict (id) do nothing
       returning id`,
      [
        assessment.id,
        tenant.id,
        assessment.projectId,
        assessment.campaignName,
        assessment.profile,
        assessment.targetScope,
        vectorsExecuted,
        vectorsBlocked,
        assessment.openFindingsCount,
        assessment.posture,
        JSON.stringify(assessment.probeResults),
        evidenceDigest,
        assessment.assessedBy,
        assessment.assessedAt,
      ],
    );
    if ((inserted.rowCount ?? 0) > 0) {
      const workspaceId = projectWorkspace.get(assessment.projectId)!;
      auditDrafts.push({
        tenantId: tenant.id,
        workspaceId,
        projectId: assessment.projectId,
        actorId: assessment.assessedBy,
        action: 'security_assessment.executed',
        targetType: 'security_assessment',
        targetId: assessment.id,
        occurredAt: assessment.assessedAt,
        requestId: `seed-${tenant.slug}-seca-${assessment.id.slice(-2)}`,
        metadata: {
          profile: assessment.profile,
          vectorsExecuted,
          vectorsBlocked,
          openFindingsCount: assessment.openFindingsCount,
          posture: assessment.posture,
          evidenceDigest,
        },
      });
    }
  }

  await appendChainedAuditDrafts(client, tenant.id, auditDrafts);
}

async function seedSingleTenant(client: PoolClient, tenant: DemoTenantSeed): Promise<void> {
  await client.query(
    `insert into tenants (id, slug, name) values ($1, $2, $3) on conflict (id) do nothing`,
    [tenant.id, tenant.slug, tenant.name],
  );

  for (const user of tenant.users) {
    await client.query(
      `insert into users (id, tenant_id, email, display_name)
       values ($1, $2, $3, $4)
       on conflict (id) do nothing`,
      [user.id, tenant.id, user.email.toLowerCase(), user.displayName],
    );
    await client.query(
      `insert into memberships (tenant_id, user_id, role_id, workspace_id, project_id)
       select $1, $2, r.id, null, null from roles r where r.name = $3
       on conflict do nothing`,
      [tenant.id, user.id, user.role],
    );
  }

  for (const workspace of tenant.workspaces) {
    await client.query(
      `insert into workspaces (id, tenant_id, slug, name)
       values ($1, $2, $3, $4)
       on conflict (id) do nothing`,
      [workspace.id, tenant.id, workspace.slug, workspace.name],
    );
  }

  const projectWorkspace = new Map<string, string>();
  for (const project of tenant.projects) {
    projectWorkspace.set(project.id, project.workspaceId);
    await client.query(
      `insert into projects (id, tenant_id, workspace_id, name, description)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do nothing`,
      [project.id, tenant.id, project.workspaceId, project.name, project.description],
    );
  }

  const auditDrafts: AuditDraft[] = [];
  const adminId = tenant.users[0]!.id;

  for (const project of tenant.projects) {
    auditDrafts.push({
      tenantId: tenant.id,
      workspaceId: project.workspaceId,
      projectId: project.id,
      actorId: adminId,
      action: 'project.created',
      targetType: 'project',
      targetId: project.id,
      occurredAt: '2026-12-01T01:00:00.000Z',
      requestId: `seed-${tenant.slug}-project`,
      metadata: { name: project.name },
    });
  }

  const chunkLookup = new Map<string, { id: string; sourceId: string; versionId: string; sha256: string }>();
  for (const source of tenant.sources) {
    const bodyBytes = Buffer.from(source.body, 'utf8');
    const sourceSha = sha256Hex(bodyBytes);
    const storageKey = storageKeyFor(tenant.id, source.projectId, source.id, sourceSha);
    const chunks = chunkDocument(source.body);

    await client.query(
      `insert into sources
         (id, tenant_id, project_id, file_name, content_type, latest_version, sha256, byte_size, status, legal_hold, created_by, created_at)
       values ($1, $2, $3, $4, $5, 1, $6, $7, 'ready', $8, $9, $10)
       on conflict (id) do nothing`,
      [
        source.id,
        tenant.id,
        source.projectId,
        source.fileName,
        source.contentType,
        sourceSha,
        bodyBytes.byteLength,
        source.legalHold,
        source.createdBy,
        source.createdAt,
      ],
    );
    await client.query(
      `insert into source_versions
         (id, tenant_id, source_id, project_id, version, sha256, byte_size, content_type, storage_key, parser_id, parser_version, created_at)
       values ($1, $2, $3, $4, 1, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do nothing`,
      [
        source.versionId,
        tenant.id,
        source.id,
        source.projectId,
        sourceSha,
        bodyBytes.byteLength,
        source.contentType,
        storageKey,
        source.parserId,
        source.parserVersion,
        source.createdAt,
      ],
    );

    for (const chunk of chunks) {
      const chunkId = chunkIdFor(source.chunkIdPrefix, chunk.ordinal);
      chunkLookup.set(`${source.id}:${chunk.ordinal}`, {
        id: chunkId,
        sourceId: source.id,
        versionId: source.versionId,
        sha256: chunk.sha256,
      });
      await client.query(
        `insert into source_chunks
           (id, tenant_id, source_id, source_version_id, ordinal, text, sha256, byte_start, byte_end, char_start, char_end, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         on conflict (id) do nothing`,
        [
          chunkId,
          tenant.id,
          source.id,
          source.versionId,
          chunk.ordinal,
          chunk.text,
          chunk.sha256,
          chunk.byteStart,
          chunk.byteEnd,
          chunk.charStart,
          chunk.charEnd,
          source.createdAt,
        ],
      );
      await client.query(
        `insert into evidence_links (tenant_id, source_version_id, chunk_id, kind, digest, created_at)
         values ($1, $2, $3, 'chunk-hash', $4, $5)`,
        [tenant.id, source.versionId, chunkId, chunk.sha256, source.createdAt],
      );
    }

    const offsetMapDigest = sha256Hex(
      JSON.stringify(
        chunks.map(({ ordinal, charStart, charEnd, byteStart, byteEnd }) => ({
          ordinal,
          charStart,
          charEnd,
          byteStart,
          byteEnd,
        })),
      ),
    );
    await client.query(
      `insert into evidence_links (tenant_id, source_version_id, chunk_id, kind, digest, created_at)
       values ($1, $2, null, 'source-hash', $3, $5), ($1, $2, null, 'offset-map', $4, $5)`,
      [tenant.id, source.versionId, sourceSha, offsetMapDigest, source.createdAt],
    );
    await client.query(
      `insert into ingestion_jobs (tenant_id, project_id, source_version_id, state, attempts, created_at, updated_at)
       values ($1, $2, $3, 'succeeded', 1, $4, $4)`,
      [tenant.id, source.projectId, source.versionId, source.createdAt],
    );

    const workspaceId = projectWorkspace.get(source.projectId)!;
    auditDrafts.push(
      {
        tenantId: tenant.id,
        workspaceId,
        projectId: source.projectId,
        actorId: source.createdBy,
        action: 'source.uploaded',
        targetType: 'source',
        targetId: source.id,
        occurredAt: source.createdAt,
        requestId: `seed-${tenant.slug}-src-${source.id.slice(-2)}`,
        metadata: { sha256: sourceSha, byteSize: bodyBytes.byteLength, contentType: source.contentType },
      },
      {
        tenantId: tenant.id,
        workspaceId,
        projectId: source.projectId,
        actorId: source.createdBy,
        action: 'source.ingested',
        targetType: 'source',
        targetId: source.id,
        occurredAt: new Date(Date.parse(source.createdAt) + 5_000).toISOString(),
        requestId: `seed-${tenant.slug}-ing-${source.id.slice(-2)}`,
        metadata: { sourceVersionId: source.versionId, chunkCount: chunks.length },
      },
    );
  }

  for (const requirement of tenant.requirements) {
    await client.query(
      `insert into requirements
         (id, tenant_id, project_id, title, description, state, version, created_by, updated_by, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       on conflict (id) do nothing`,
      [
        requirement.id,
        tenant.id,
        requirement.projectId,
        requirement.title,
        requirement.description,
        requirement.state,
        requirement.version,
        requirement.createdBy,
        requirement.updatedBy,
        requirement.createdAt,
        requirement.updatedAt,
      ],
    );
    const workspaceId = projectWorkspace.get(requirement.projectId)!;
    auditDrafts.push({
      tenantId: tenant.id,
      workspaceId,
      projectId: requirement.projectId,
      actorId: requirement.createdBy,
      action: 'requirement.created',
      targetType: 'requirement',
      targetId: requirement.id,
      occurredAt: requirement.createdAt,
      requestId: `seed-${tenant.slug}-req-${requirement.id.slice(-2)}`,
      metadata: { state: requirement.state, version: requirement.version },
    });
    for (const ev of requirement.evidence ?? []) {
      const targetChunk =
        chunkLookup.get(`${ev.sourceId}:${ev.chunkOrdinal}`) ?? chunkLookup.get(`${ev.sourceId}:0`);
      if (!targetChunk) continue;
      await client.query(
        `insert into requirement_evidence
           (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by, linked_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         on conflict (tenant_id, requirement_id, chunk_id) do nothing`,
        [
          tenant.id,
          requirement.projectId,
          requirement.id,
          targetChunk.sourceId,
          targetChunk.versionId,
          targetChunk.id,
          targetChunk.sha256,
          ev.linkedBy,
          ev.linkedAt,
        ],
      );
    }
  }

  for (const artifact of tenant.designArtifacts) {
    await client.query(
      `insert into design_artifacts
         (id, tenant_id, project_id, kind, title, body, state, version, created_by, updated_by, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       on conflict (id) do nothing`,
      [
        artifact.id,
        tenant.id,
        artifact.projectId,
        artifact.kind,
        artifact.title,
        artifact.body,
        artifact.state,
        artifact.version,
        artifact.createdBy,
        artifact.updatedBy,
        artifact.createdAt,
        artifact.updatedAt,
      ],
    );
    const workspaceId = projectWorkspace.get(artifact.projectId)!;
    auditDrafts.push({
      tenantId: tenant.id,
      workspaceId,
      projectId: artifact.projectId,
      actorId: artifact.createdBy,
      action: 'design_artifact.created',
      targetType: 'design_artifact',
      targetId: artifact.id,
      occurredAt: artifact.createdAt,
      requestId: `seed-${tenant.slug}-da-${artifact.id.slice(-2)}`,
      metadata: { kind: artifact.kind, state: artifact.state, version: artifact.version },
    });
    for (const link of artifact.links) {
      await client.query(
        `insert into design_artifact_requirements
           (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by, linked_at)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (tenant_id, artifact_id, requirement_id) do nothing`,
        [
          tenant.id,
          artifact.projectId,
          artifact.id,
          link.requirementId,
          link.linkedRequirementVersion,
          link.linkedBy,
          link.linkedAt,
        ],
      );
    }
  }

  const runDigestLookup = new Map<string, string>();
  for (const run of tenant.testRuns) {
    const projectReqs = tenant.requirements.filter((r) => r.projectId === run.projectId && r.state !== 'archived');
    const reqVersionMap = new Map(projectReqs.map((r) => [r.id, r.version]));
    const linkedReqCount = projectReqs.filter((r) => (r.evidence?.length ?? 0) > 0).length;
    const evidenceCoveragePct = projectReqs.length === 0 ? 0 : Math.round((linkedReqCount / projectReqs.length) * 100);

    const projectArtifacts = tenant.designArtifacts.filter((a) => a.projectId === run.projectId && a.state !== 'archived');
    let tracedCurrentReqs = 0;
    for (const req of projectReqs) {
      const links = projectArtifacts.flatMap((a) => a.links.filter((l) => l.requirementId === req.id));
      if (links.length > 0 && links.every((l) => l.linkedRequirementVersion === req.version)) {
        tracedCurrentReqs += 1;
      }
    }
    const rtmCoveragePct = projectReqs.length === 0 ? 0 : Math.round((tracedCurrentReqs / projectReqs.length) * 100);

    const testCases = projectArtifacts.filter((a) => a.kind === 'test_case');
    let staleTraceCount = 0;
    const caseResults = testCases.map((tc) => {
      const staleLinkCount = tc.links.filter(
        (l) => l.linkedRequirementVersion !== reqVersionMap.get(l.requirementId),
      ).length;
      staleTraceCount += staleLinkCount;
      const outcome = tc.links.length === 0 || staleLinkCount > 0 ? 'warning' : 'passed';
      return {
        artifactId: tc.id,
        title: tc.title,
        artifactVersion: tc.version,
        linkedRequirementCount: tc.links.length,
        staleLinkCount,
        outcome,
        durationMs: deterministicDurationMs(tc.id, tc.version),
      };
    });

    const totalCases = caseResults.length;
    const status = totalCases === 0 ? 'blocked' : 'passed';
    const verdict =
      totalCases === 0
        ? 'blocked'
        : staleTraceCount > 0 || evidenceCoveragePct < 100 || rtmCoveragePct < 100
          ? 'attention'
          : 'pass';
    const passedCases = totalCases;
    const failedCases = 0;
    const blockedCases = 0;
    const evidenceDigest = sha256Hex(
      canonicalJson({
        tenantId: tenant.id,
        projectId: run.projectId,
        suiteName: run.suiteName,
        environment: run.environment,
        status,
        verdict,
        totalCases,
        passedCases,
        failedCases,
        blockedCases,
        evidenceCoveragePct,
        rtmCoveragePct,
        staleTraceCount,
        caseResults,
      }),
    );
    const gateSummary = {
      verdict,
      evidenceCoveragePct,
      rtmCoveragePct,
      staleTraceCount,
      caseResults,
    };
    runDigestLookup.set(run.id, evidenceDigest);

    await client.query(
      `insert into test_runs
         (id, tenant_id, project_id, suite_name, environment, status, total_cases, passed_cases, failed_cases, blocked_cases, evidence_digest, gate_summary, executed_by, executed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       on conflict (id) do nothing`,
      [
        run.id,
        tenant.id,
        run.projectId,
        run.suiteName,
        run.environment,
        status,
        totalCases,
        passedCases,
        failedCases,
        blockedCases,
        evidenceDigest,
        JSON.stringify(gateSummary),
        run.executedBy,
        run.executedAt,
      ],
    );
    auditDrafts.push({
      tenantId: tenant.id,
      workspaceId: projectWorkspace.get(run.projectId)!,
      projectId: run.projectId,
      actorId: run.executedBy,
      action: 'test_run.executed',
      targetType: 'test_run',
      targetId: run.id,
      occurredAt: run.executedAt,
      requestId: `seed-${tenant.slug}-run-${run.id.slice(-2)}`,
      metadata: {
        suiteEnvironment: run.environment,
        status,
        verdict,
        totalCases,
        passedCases,
        evidenceDigest,
      },
    });
  }

  for (const signoff of tenant.uatSignoffs) {
    const runDigest = runDigestLookup.get(signoff.testRunId)!;
    const evidenceSnapshotDigest = sha256Hex(
      canonicalJson({
        testRunId: signoff.testRunId,
        evidenceDigest: runDigest,
        releaseTag: signoff.releaseTag,
        decision: signoff.decision,
      }),
    );
    await client.query(
      `insert into uat_signoffs
         (id, tenant_id, project_id, test_run_id, release_tag, decision, notes, evidence_snapshot_digest, decided_by, decided_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       on conflict (id) do nothing`,
      [
        signoff.id,
        tenant.id,
        signoff.projectId,
        signoff.testRunId,
        signoff.releaseTag,
        signoff.decision,
        signoff.notes,
        evidenceSnapshotDigest,
        signoff.decidedBy,
        signoff.decidedAt,
      ],
    );
    auditDrafts.push({
      tenantId: tenant.id,
      workspaceId: projectWorkspace.get(signoff.projectId)!,
      projectId: signoff.projectId,
      actorId: signoff.decidedBy,
      action: 'uat.decision_recorded',
      targetType: 'uat_signoff',
      targetId: signoff.id,
      occurredAt: signoff.decidedAt,
      requestId: `seed-${tenant.slug}-uat-${signoff.id.slice(-2)}`,
      metadata: {
        testRunId: signoff.testRunId,
        decision: signoff.decision,
        evidenceSnapshotDigest,
      },
    });
  }

  // Build hash-chained audit events sorted chronologically for clean sequence ordering.
  auditDrafts.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [`audit-chain:${tenant.id}`]);
  let previousHash: string | null = null;
  let sequence = 1;
  for (const event of auditDrafts) {
    const eventHash = calculateAuditEventHash(previousHash, event);
    await client.query(
      `insert into audit_events
         (tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
          target_id, occurred_at, request_id, metadata, previous_hash, event_hash)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        event.tenantId,
        sequence,
        event.workspaceId ?? null,
        event.projectId ?? null,
        event.actorId,
        event.action,
        event.targetType,
        event.targetId,
        event.occurredAt,
        event.requestId,
        event.metadata,
        previousHash,
        eventHash,
      ],
    );
    previousHash = eventHash;
    sequence += 1;
  }
}
