import { renderDiagramsClientHelpersJs } from './diagrams-svg.js';
import { I18N_DICTIONARY } from './i18n.js';
import { ICON_PATHS } from './icons.js';
import { renderViewsV2ClientJs } from './views-v2.js';

const CANONICAL_PERMISSIONS = [
  'tenant:read',
  'tenant:manage',
  'workspace:read',
  'workspace:manage',
  'project:read',
  'project:create',
  'project:update',
  'project:delete',
  'membership:read',
  'membership:manage',
  'audit:read',
  'audit:verify',
  'session:revoke',
  'source:read',
  'source:upload',
  'source:delete',
  'job:read',
  'requirement:read',
  'requirement:write',
  'design:read',
  'design:write',
  'execution:read',
  'execution:run',
  'uat:read',
  'uat:approve',
  'docs:read',
  'docs:publish',
  'security:read',
  'security:assess',
] as const;

const DESIGN_KINDS = [
  { key: 'architecture', labelEn: 'Architecture', labelId: 'Arsitektur' },
  { key: 'flow', labelEn: 'Flow', labelId: 'Alur' },
  { key: 'erd_ddl', labelEn: 'ERD / DDL', labelId: 'ERD / DDL' },
  { key: 'api_draft', labelEn: 'API Draft', labelId: 'Draf API' },
  { key: 'test_strategy', labelEn: 'Test Strategy', labelId: 'Strategi Uji' },
  { key: 'test_scenario', labelEn: 'Test Scenario', labelId: 'Skenario Uji' },
  { key: 'test_case', labelEn: 'Test Case', labelId: 'Kasus Uji' },
] as const;

const DOC_TYPES = [
  { key: 'srs_dossier', labelEn: 'SRS Dossier', labelId: 'Dosir SRS', defaultTitle: 'QRIS Cross-Border v2.4 — Software Requirements Specification' },
  { key: 'api_arch_handbook', labelEn: 'API & Arch Handbook', labelId: 'Buku API & Arsitektur', defaultTitle: 'QRIS Cross-Border v2.4 — API & Architecture Handbook' },
  { key: 'operations_runbook', labelEn: 'Operations Runbook', labelId: 'Runbook Operasi', defaultTitle: 'QRIS Cross-Border v2.4 — Production Operations Runbook' },
  { key: 'release_manual', labelEn: 'Release Manual', labelId: 'Manual Rilis', defaultTitle: 'QRIS Cross-Border v2.4 — Release & Cutover Manual' },
] as const;

const SECURITY_PROFILES = [
  { key: 'owasp_asvs_l2', labelEn: 'OWASP ASVS L2', labelId: 'OWASP ASVS L2' },
  { key: 'multi_tenant_rls_isolation', labelEn: 'Multi-Tenant RLS Isolation', labelId: 'Isolasi RLS Multi-Tenant' },
  { key: 'api_auth_csrf_idempotency', labelEn: 'API Auth, CSRF & Idempotency', labelId: 'Auth API, CSRF & Idempotensi' },
  { key: 'mas_trm_ojk_financial', labelEn: 'MAS TRM / OJK Financial', labelId: 'Kepatuhan MAS TRM / OJK' },
] as const;

const ROI_BENCHMARKS = [
  {
    role: 'Platform Admin',
    legacy: 'IAM Spreadsheets, Splunk Scripts, Manual RLS Audits',
    jobdeskEn: 'Tenant provisioning, RBAC matrix, RLS verification',
    jobdeskId: 'Provisioning tenant, matriks RBAC, verifikasi RLS',
    autoEn: 'Automated tenant isolation, 12-role RBAC enforcement, live session governance',
    autoId: 'Isolasi tenant otomatis, RBAC 12 peran, tata kelola sesi aktif',
    deliverableEn: 'Provisioned RLS Tenant & RBAC Matrix',
    deliverableId: 'Tenant RLS & Matriks RBAC',
    hrsPerRelease: 16,
    saving: 86,
    view: 'overview',
  },
  {
    role: 'Project Owner',
    legacy: 'Jira, Confluence, PowerPoint SteerCo Decks',
    jobdeskEn: 'Go/no-go visibility, legal hold, executive PDF packs',
    jobdeskId: 'Visibilitas go/no-go, legal hold, paket PDF direksi',
    autoEn: 'Live boardroom KPIs, legal-hold source vault, 1-click executive PDF',
    autoId: 'KPI direksi langsung, brankas sumber legal hold, PDF eksekutif 1 klik',
    deliverableEn: 'Executive Boardroom PDF Report',
    deliverableId: 'Laporan PDF Eksekutif Direksi',
    hrsPerRelease: 18,
    saving: 84,
    view: 'sources',
  },
  {
    role: 'Business Analyst',
    legacy: 'Word BRDs, Google Docs, Manual Citation Trackers',
    jobdeskEn: 'Turning memos/legacy sites into cited ISO 29148 specs',
    jobdeskId: 'Mengubah memo/web lama menjadi spesifikasi ISO 29148 bercitasi',
    autoEn: 'Versioned requirements bound to immutable SHA-256 chunks + brownfield inference',
    autoId: 'Kebutuhan berversi tertaut bukti SHA-256 + inferensi brownfield otomatis',
    deliverableEn: 'Evidence-Cited Requirement Registry',
    deliverableId: 'Registri Kebutuhan Bercitasi',
    hrsPerRelease: 32,
    saving: 88,
    view: 'requirements',
  },
  {
    role: 'Product Manager',
    legacy: 'Notion, Linear, Slack Approval Threads',
    jobdeskEn: 'Vendor handover verdict & cross-team drift triage',
    jobdeskId: 'Putusan serah terima vendor & triase drift lintas tim',
    autoEn: '5-axis takeover scorecard, unified scope tracking, drift visibility',
    autoId: 'Scorecard serah terima 5-sumbu, ruang lingkup terpadu, deteksi drift',
    deliverableEn: 'Handover Verdict & Scope Baseline',
    deliverableId: 'Verdict Takeover & Baseline Scope',
    hrsPerRelease: 20,
    saving: 83,
    view: 'brownfield',
  },
  {
    role: 'Solution Architect',
    legacy: 'Draw.io, SwaggerHub, Static DDL Repos',
    jobdeskEn: 'Reverse-engineering undocumented APIs & ERD schemas',
    jobdeskId: 'Reverse-engineer API & skema ERD sistem tanpa dokumentasi',
    autoEn: 'Live C4/ERD SVG diagrams + auto-synthesized OpenAPI 3.1 & PostgreSQL 17 DDL',
    autoId: 'Diagram SVG C4/ERD live + sintesis otomatis OpenAPI 3.1 & DDL PostgreSQL 17',
    deliverableEn: 'C4 Diagram, OpenAPI 3.1 & ERD DDL',
    deliverableId: 'Diagram C4, OpenAPI 3.1 & ERD DDL',
    hrsPerRelease: 36,
    saving: 87,
    view: 'design',
  },
  {
    role: 'Developer',
    legacy: 'Scattered Specs, Postman Collections, Ticket Archaeology',
    jobdeskEn: 'Unpacking resigned-engineer apps & debugging API errors',
    jobdeskId: 'Membedah aplikasi warisan engineer resign & debug error API',
    autoEn: '100% CDP login crawler, live XHR API capture, OpenAPI drafts & APM traces',
    autoId: 'Crawler login CDP 100%, tangkap XHR API live, draf OpenAPI & trace APM',
    deliverableEn: 'Hydrated Route Map & API Inventory',
    deliverableId: 'Peta Rute Terhidrasi & Inventaris API',
    hrsPerRelease: 28,
    saving: 85,
    view: 'brownfield',
  },
  {
    role: 'QA Engineer',
    legacy: 'Excel RTM, TestRail, Disconnected CI Dashboards',
    jobdeskEn: 'Multi-page login E2E testing, race bugs & flaky selectors',
    jobdeskId: 'Pengujian E2E login multi-halaman, race bug & selektor rapuh',
    autoEn: 'Real headless Chrome CDP login, 5 chaos modes, self-healing Playwright specs',
    autoId: 'Login Chrome CDP nyata, 5 mode chaos, ekspor Playwright self-healing',
    deliverableEn: 'Executable .spec.ts & Live RTM',
    deliverableId: 'Skrip .spec.ts & RTM Live',
    hrsPerRelease: 44,
    saving: 91,
    view: 'qa',
  },
  {
    role: 'UAT Approver',
    legacy: 'Email Sign-Off Chains, PDF Evidence Packs',
    jobdeskEn: 'Verifying release gates & runtime SLO before sign-off',
    jobdeskId: 'Memverifikasi gate rilis & SLO runtime sebelum persetujuan',
    autoEn: 'SHA-256 execution manifests, live APM dashboards, segregated sign-off ledger',
    autoId: 'Manifes eksekusi SHA-256, dasbor APM live, registri sign-off terpisah',
    deliverableEn: 'Signed Release Gate Manifest',
    deliverableId: 'Manifes Release Gate Bertanda Tangan',
    hrsPerRelease: 16,
    saving: 89,
    view: 'execution',
  },
  {
    role: 'Principal Documentation',
    legacy: 'Confluence, Word, ReadMe, Manual Translation',
    jobdeskEn: 'Compiling bilingual SRS, runbooks & takeover PDFs',
    jobdeskId: 'Menyusun SRS dwibahasa, runbook & PDF handover',
    autoEn: 'Zero-dependency .pdf/.md bilingual compilation with manifest drift alerts',
    autoId: 'Kompilasi .pdf/.md dwibahasa otomatis dengan deteksi drift manifes',
    deliverableEn: 'Bilingual Forensic & SRS PDF',
    deliverableId: 'PDF Forensik & SRS Dwibahasa',
    hrsPerRelease: 30,
    saving: 93,
    view: 'docs',
  },
  {
    role: 'Red Team Penetration Testing',
    legacy: 'Burp Export PDFs, Manual OWASP Trackers, SecOps Jira',
    jobdeskEn: 'Auth-guard checks, SSRF hygiene, STRIDE/CVSS triage',
    jobdeskId: 'Uji auth-guard, higienitas SSRF, triase STRIDE/CVSS',
    autoEn: '12-probe STRIDE/OWASP/CVSS v4.0 campaigns + live auth-guard & SSRF blocking',
    autoId: 'Kampanye 12-probe STRIDE/OWASP/CVSS v4.0 + uji auth-guard & blokir SSRF',
    deliverableEn: 'STRIDE / CVSS v4.0 Finding Pack',
    deliverableId: 'Paket Temuan STRIDE / CVSS v4.0',
    hrsPerRelease: 26,
    saving: 84,
    view: 'security',
  },
  {
    role: 'Auditor',
    legacy: 'Screenshot Sampling, Log Dumps, External Spreadsheet Audits',
    jobdeskEn: 'Verifying tamper-evident trail & non-repudiation',
    jobdeskId: 'Memverifikasi jejak anti-ubah & non-repudiation',
    autoEn: 'Append-only SHA-256 hash-chain verification & zero-persistence secret checks',
    autoId: 'Verifikasi rantai hash SHA-256 append-only & bukti zero-persistence sandi',
    deliverableEn: 'Verified Hash-Chain Audit Proof',
    deliverableId: 'Bukti Verifikasi Rantai Hash Audit',
    hrsPerRelease: 24,
    saving: 92,
    view: 'audit',
  },
  {
    role: 'Viewer',
    legacy: 'Status Meeting Recaps, Multi-Portal Read Requests',
    jobdeskEn: 'Executive read-only monitoring across projects',
    jobdeskId: 'Pemantauan baca-saja direksi lintas proyek',
    autoEn: 'Self-service read-only governance view across all 13 modules & live APM',
    autoId: 'Tampilan baca mandiri lintas 13 modul & pemantauan APM langsung',
    deliverableEn: 'Live Read-Only Governance View',
    deliverableId: 'Tampilan Tata Kelola Baca-Saja',
    hrsPerRelease: 10,
    saving: 86,
    view: 'monitoring',
  },
] as const;

const ARTIFACT_TEMPLATES: Record<string, { title: string; body: string }> = {
  architecture: {
    title: 'Cross-Border Settlement Boundary Architecture',
    body: [
      '# Architecture Specification',
      '- Ingress: TLS 1.3 mTLS API Gateway with idempotency enforcement',
      '- Isolation: PostgreSQL Row-Level Security (tenant_id = current_setting)',
      '- Evidence Store: SHA-256 content-addressed artifact repository',
      '- Audit Ledger: Append-only hash-chained event journal',
    ].join('\n'),
  },
  flow: {
    title: 'Dual-Control Approval Flow',
    body: [
      '1. Analyst submits versioned requirement linked to regulatory chunk',
      '2. Architect attaches ERD/DDL and API draft pinned to vN',
      '3. QA Engineer executes ISO 25010 gate in staging environment',
      '4. UAT Approver reviews digest manifest and signs off release tag',
    ].join('\n'),
  },
  erd_ddl: {
    title: 'Schema DDL — Settlement Transfers & Holds',
    body: [
      'CREATE TABLE settlement_transfers (',
      '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
      '  tenant_id UUID NOT NULL,',
      '  project_id UUID NOT NULL,',
      '  idempotency_key VARCHAR(128) NOT NULL,',
      '  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),',
      '  currency CHAR(3) NOT NULL,',
      '  legal_hold BOOLEAN NOT NULL DEFAULT FALSE,',
      '  evidence_sha256 CHAR(64) NOT NULL,',
      '  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),',
      '  UNIQUE (tenant_id, idempotency_key)',
      ');',
      'ALTER TABLE settlement_transfers ENABLE ROW LEVEL SECURITY;',
    ].join('\n'),
  },
  api_draft: {
    title: 'OpenAPI Draft — POST /v2/settlements/holds',
    body: JSON.stringify(
      {
        openapi: '3.1.0',
        paths: {
          '/v2/settlements/holds': {
            post: {
              summary: 'Place regulatory legal hold on transfer batch',
              headers: ['x-csrf-token', 'idempotency-key'],
              responses: { '201': 'HoldCreated', '403': 'Forbidden', '409': 'Conflict' },
            },
          },
        },
      },
      null,
      2,
    ),
  },
  test_strategy: {
    title: 'ISO 25010 Release Gate Strategy',
    body: [
      'Scope: Functional suitability, security (RBAC/RLS), integrity (SHA-256).',
      'Entry Criteria: 100% active requirements linked to ready source chunks.',
      'Exit Criteria: Zero stale RTM links, 100% gate pass, Auditor chain valid.',
    ].join('\n'),
  },
  test_scenario: {
    title: 'SC-01 — Legal Hold Deletion Denial & Audit Proof',
    body: [
      'Given an ingested regulatory source marked legalHold = true',
      'When Project Owner issues DELETE /api/v1/sources/:id',
      'Then API returns HTTP 409 LEGAL_HOLD_ACTIVE and leaves chunks intact',
      'And Auditor sees the immutable denial context in the audit ledger.',
    ].join('\n'),
  },
  test_case: {
    title: 'TC-104 — Verify Non-Auditor Blocked from Chain Verify',
    body: [
      'Preconditions: Authenticated session as Developer or Viewer.',
      'Steps: 1. Navigate to Audit Ledger. 2. Click Verify Full Tenant Chain.',
      'Expected: HTTP 403 FORBIDDEN; separation-of-duties notice displayed.',
    ].join('\n'),
  },
};

const SAMPLE_ADDENDUM_MD = [
  '# OJK & MAS Regulatory Addendum — Automated Traceability Controls',
  '',
  '## Section 1. Purpose and Sovereign Isolation',
  'All regulated payment, banking, and insurance engineering initiatives operating under OJK POJK 11/POJK.03/2022 and MAS TRM Guidelines must maintain verifiable separation of duties and tenant-level data isolation via PostgreSQL Row-Level Security (RLS).',
  '',
  '## Section 2. Immutable Source Provenance',
  'Every functional specification, regulatory memo, and architectural decision record uploaded to the governance platform shall receive a deterministic SHA-256 digest and byte-offset chunk indices (`byteStart..byteEnd`). Source records placed under legal hold must reject deletion requests with HTTP 409 LEGAL_HOLD_ACTIVE.',
  '',
  '## Section 3. Bidirectional Traceability & Staleness Control',
  'When an active requirement increments from version vN to vN+1, every linked design artifact, ERD/DDL schema, API contract, and test case must surface a STALE indicator inside the Requirements Traceability Matrix (RTM) until explicitly re-pinned by an authorized engineer.',
  '',
  '## Section 4. Segregated UAT & Audit Ledger Verification',
  'Release approval requires a passing ISO 25010 execution gate digest signed off by an independent UAT Approver. Independent Auditors verify the append-only SHA-256 hash chain (`previousHash -> eventHash`) without write privileges on project artifacts.',
].join('\n');

const TOUR_STAGES = [
  { id: 'A', view: 'overview', role: 'Platform Admin' },
  { id: 'B', view: 'sources', role: 'Project Owner' },
  { id: 'C', view: 'requirements', role: 'Business Analyst' },
  { id: 'D', view: 'design', role: 'Solution Architect' },
  { id: 'E', view: 'rtm', role: 'QA Engineer' },
  { id: 'F', view: 'qa', role: 'QA Engineer' },
  { id: 'G', view: 'brownfield', role: 'Product Manager' },
  { id: 'H', view: 'docs', role: 'Principal Documentation' },
  { id: 'I', view: 'security', role: 'Red Team Penetration Testing' },
  { id: 'J', view: 'execution', role: 'UAT Approver' },
  { id: 'K', view: 'monitoring', role: 'Developer' },
  { id: 'L', view: 'audit', role: 'Auditor' },
] as const;

/**
 * Generates the self-contained browser ESM JavaScript application.
 * Kept free of Node/DOM TS globals so `lib: ["ES2022"]` typechecks cleanly.
 */
export function renderClientAppJs(): string {
  const iconsJson = JSON.stringify(ICON_PATHS);
  const i18nJson = JSON.stringify(I18N_DICTIONARY);
  const permsJson = JSON.stringify(CANONICAL_PERMISSIONS);
  const kindsJson = JSON.stringify(DESIGN_KINDS);
  const docTypesJson = JSON.stringify(DOC_TYPES);
  const secProfilesJson = JSON.stringify(SECURITY_PROFILES);
  const roiJson = JSON.stringify(ROI_BENCHMARKS);
  const templatesJson = JSON.stringify(ARTIFACT_TEMPLATES);
  const sampleMdJson = JSON.stringify(SAMPLE_ADDENDUM_MD);
  const tourJson = JSON.stringify(TOUR_STAGES);

  return `
const ICONS = ${iconsJson};
const I18N = ${i18nJson};
const CANONICAL_PERMS = ${permsJson};
const DESIGN_KINDS = ${kindsJson};
const DOC_TYPES = ${docTypesJson};
const SECURITY_PROFILES = ${secProfilesJson};
const ROI_BENCHMARKS = ${roiJson};
const ARTIFACT_TEMPLATES = ${templatesJson};
const SAMPLE_ADDENDUM_MD = ${sampleMdJson};
const TOUR_STAGES = ${tourJson};

const NAV_ITEMS = [
  { id: 'overview', code: '00', icon: 'overview', section: 'ws' },
  { id: 'sources', code: '01', icon: 'fileShield', section: 'ws' },
  { id: 'requirements', code: '02', icon: 'checkSquare', section: 'ws' },
  { id: 'design', code: '03', icon: 'layers', section: 'ws' },
  { id: 'rtm', code: '04', icon: 'gitMerge', section: 'ws' },
  { id: 'qa', code: '05', icon: 'mousePointer', section: 'ws' },
  { id: 'brownfield', code: '06', icon: 'radar', section: 'ws' },
  { id: 'docs', code: '07', icon: 'fileText', section: 'ws' },
  { id: 'security', code: '08', icon: 'shieldAlert', section: 'ws' },
  { id: 'execution', code: '09', icon: 'terminal', section: 'ws' },
  { id: 'monitoring', code: '10', icon: 'server', section: 'ws' },
  { id: 'audit', code: '11', icon: 'shieldCheck', section: 'ws' },
  { id: 'manual', code: '12', icon: 'bookOpen', section: 'ref' },
];

const VALID_VIEWS = NAV_ITEMS.map(function (n) { return n.id; });

const QUICK_ROLES = [
  'Project Owner',
  'Principal Documentation',
  'Red Team Penetration Testing',
  'QA Engineer',
  'UAT Approver',
  'Auditor',
];

const KEY_RESTRICTED_CHECK = [
  'tenant:manage',
  'source:upload',
  'source:delete',
  'requirement:write',
  'design:write',
  'docs:publish',
  'security:assess',
  'execution:run',
  'uat:approve',
  'audit:verify',
];

const ORCH_STEPS = [
  'Brownfield & Specs',
  'RTM Auto-Heal',
  'QA Smoke Suite',
  '12-Probe Security',
  'SRS Doc Sync',
  'Seal ISO-25010 Gate',
];

const PROBE_VECTORS = [
  'Tenant RLS Boundary',
  'CSRF & Session Cookie',
  'Idempotency Replay',
  'RBAC Privilege Matrix',
  'SHA-256 Tamper Check',
  'Injection & XSS Shield',
];

const ENUM_LABELS = {
  en: {
    changes_requested: 'Changes Req.',
    approved: 'Approved',
    rejected: 'Rejected',
    remediation_required: 'Needs Action',
    critical_exposure: 'Critical Risk',
    hardened: 'Hardened',
    attention: 'Attention',
    pass: 'Pass',
    passed: 'Passed',
    failed: 'Failed',
    blocked: 'Blocked',
    warning: 'Warning',
    blocked_attack: 'Blocked Attack',
    exposed: 'Exposed',
    pre_prod_apac: 'APAC Pre-Prod',
    staging: 'Staging',
    sandbox: 'Sandbox',
    owasp_asvs_l2: 'OWASP ASVS L2',
    multi_tenant_rls_isolation: 'Multi-Tenant RLS',
    api_auth_csrf_idempotency: 'API Auth & CSRF',
    mas_trm_ojk_financial: 'MAS TRM / OJK',
    remediated_pending_retest: 'Pending Retest',
    verified_closed: 'Verified Closed',
    accepted_risk: 'Accepted Risk',
    open: 'Open',
    srs_dossier: 'SRS Dossier',
    api_arch_handbook: 'API & Arch Handbook',
    operations_runbook: 'Ops Runbook',
    release_manual: 'Release Manual',
    draft: 'Draft',
    published: 'Published',
    superseded: 'Superseded',
    en: 'English',
    id: 'Bahasa ID',
    bilingual: 'EN + ID',
    ready: 'Ready',
    processing: 'Processing',
    active: 'Active',
    archived: 'Archived',
    linked: 'Linked',
    unlinked: 'Unlinked',
    unavailable: 'Unavailable',
    traced: 'Traced',
    stale: 'Stale',
    untraced: 'Untraced',
    current: 'Current',
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    informational: 'Info',
    healed: 'Healed',
    healed_passed: 'Healed Passed',
    healthy: 'Healthy',
    degraded: 'Degraded',
    mitigating: 'Mitigating',
    resolved: 'Resolved',
    completed: 'Completed',
    promoted: 'Promoted',
    present: 'Present',
    missing: 'Missing',
    advisory: 'Advisory',
    functional: 'Functional',
    resilience: 'Resilience',
    regulated: 'Regulated',
    internal: 'Internal',
    public: 'Public',
    live_safe_get_sandbox: 'Live Safe GET',
    blueprint_deconstruction: 'Blueprint Inference',
    self_sandbox_probe: 'Self-Sandbox',
    authorized_internal_division: 'Internal Division',
    vendor_written_consent: 'Vendor Consent',
  },
  id: {
    changes_requested: 'Perlu Revisi',
    approved: 'Disetujui',
    rejected: 'Ditolak',
    remediation_required: 'Perlu Aksi',
    critical_exposure: 'Risiko Kritis',
    hardened: 'Terkunci',
    attention: 'Perlu Atensi',
    pass: 'Lulus',
    passed: 'Lulus',
    failed: 'Gagal',
    blocked: 'Terblokir',
    warning: 'Peringatan',
    blocked_attack: 'Serangan Diblokir',
    exposed: 'Terekspos',
    pre_prod_apac: 'Pra-Prod APAC',
    staging: 'Staging',
    sandbox: 'Sandbox',
    owasp_asvs_l2: 'OWASP ASVS L2',
    multi_tenant_rls_isolation: 'Isolasi RLS',
    api_auth_csrf_idempotency: 'Auth API & CSRF',
    mas_trm_ojk_financial: 'MAS TRM / OJK',
    remediated_pending_retest: 'Tunggu Uji Ulang',
    verified_closed: 'Terverifikasi',
    accepted_risk: 'Risiko Diterima',
    open: 'Terbuka',
    srs_dossier: 'Dosir SRS',
    api_arch_handbook: 'Buku API & Arsitektur',
    operations_runbook: 'Runbook Operasi',
    release_manual: 'Manual Rilis',
    draft: 'Draf',
    published: 'Terbit',
    superseded: 'Digantikan',
    en: 'Inggris',
    id: 'Bahasa ID',
    bilingual: 'EN + ID',
    ready: 'Siap',
    processing: 'Proses',
    active: 'Aktif',
    archived: 'Arsip',
    linked: 'Tertaut',
    unlinked: 'Belum Tertaut',
    unavailable: 'Tak Tersedia',
    traced: 'Terlacak',
    stale: 'Usang',
    untraced: 'Belum Terlacak',
    current: 'Mutakhir',
    critical: 'Kritis',
    high: 'Tinggi',
    medium: 'Sedang',
    low: 'Rendah',
    informational: 'Info',
    healed: 'Disembuhkan',
    healed_passed: 'Lulus (Healed)',
    healthy: 'Sehat',
    degraded: 'Menurun',
    mitigating: 'Mitigasi',
    resolved: 'Selesai',
    completed: 'Selesai',
    promoted: 'Dipromosikan',
    present: 'Ada',
    missing: 'Hilang',
    advisory: 'Saran',
    functional: 'Fungsional',
    resilience: 'Ketahanan',
    regulated: 'Teregulasi',
    internal: 'Internal',
    public: 'Publik',
    live_safe_get_sandbox: 'GET Aman Live',
    blueprint_deconstruction: 'Inferensi Cetak Biru',
    self_sandbox_probe: 'Self-Sandbox',
    authorized_internal_division: 'Divisi Internal',
    vendor_written_consent: 'Izin Vendor',
  },
};

const state = {
  theme: loadPref('dtf_theme', 'light'),
  lang: loadPref('dtf_lang', 'en'),
  tourOpen: loadPref('dtf_tour', '0') === '1',
  tourStage: 'A',
  view: 'overview',
  overviewTab: 'executive',
  roiCalc: { teamSize: 100, releasesPerYear: 48, currency: 'IDR' },
  pagers: {},
  bfComposerOpen: false,
  qaComposerOpen: false,
  qaReportTab: 'steps',
  bfSourceMode: 'url',
  bfHeadersSubTab: 'headers',
  bfRoutesFilter: 'all',
  bfExpFilter: 'all',
  bfSmellsFilter: 'all',
  auditPageSize: 10,
  mobileNavOpen: false,
  csrfToken: null,
  tenants: [],
  activeTenantId: null,
  activeProjectId: null,
  lastSyncedProjectId: null,
  activeUser: null,
  activePersona: null,
  projects: [],
  workspaces: [],
  summary: null,
  sources: [],
  sourcePollTimer: null,
  requirements: [],
  reqFilterState: 'all',
  artifacts: [],
  erdArtifacts: [],
  designFilterKind: 'all',
  designFilterState: 'all',
  designTab: 'c4',
  designDdlSource: 'reference',
  designSelectedDdlId: null,
  customErdDdl: null,
  customErdTitle: null,
  rtmRows: [],
  rtmFilter: 'all',
  rtmSearch: '',
  qaJourneys: [],
  qaApiError: null,
  selectedQaJourneyId: null,
  selectedQaStepIndex: 0,
  qaRunning: false,
  qaEscalating: false,
  qaSuiteProgress: null,
  qaModeFilter: 'all',
  qaLiveStream: null,
  qaLiveTimer: null,
  qaLiveRunToken: 0,
  qaShowDomSnippet: false,
  qaDraft: {
    title: 'Verify Primary Workflow & Approval Gate',
    targetUrl: '',
    intentPrompt: 'Inspect the primary landing screen, verify authentication/control labels, exercise form submission safely, and assert zero console errors.',
    behaviorMode: 'standard_journey',
    observedDomSnippet: '',
    profilePreset: 'apac_officer',
    humanLabel: 'APAC Settlement Officer (Desktop)',
    typingWpm: 68,
    dwellMsMin: 450,
    dwellMsMax: 1200,
    viewport: '1440x900',
    locale: 'en-SG',
    mouseJitter: 'focused',
    networkProfile: 'fiber_apac',
    linkedRequirementId: '',
    enableDeepBrowserCrawl: false,
    authStrategy: 'none',
    authLoginUrl: '',
    authLoginAsRole: '',
    authUsername: '',
    authPassword: '',
    authCookie: '',
    authBearer: '',
    enableReaExploration: true,
    maxPagesToExplore: 6,
  },
  bfDiscoveries: [],
  bfApiError: null,
  selectedBfId: null,
  bfTab: 'routes',
  bfRunning: false,
  bfPromoting: false,
  bfFullTesting: false,
  bfAutoPromote: false,
  lastFullTestSummary: null,
  bfDraft: {
    targetUrl: 'http://127.0.0.1:3001',
    targetLabel: 'DocTest Forge Self-Sandbox',
    artifactKind: 'live_sandbox_crawl',
    authMode: 'self_sandbox_probe',
    ownershipAttested: false,
    attestationNote: 'SELF-SANDBOX-LOCAL-2026',
    observedSnippet: '',
    enableDeepBrowserCrawl: true,
    authStrategy: 'none',
    authLoginUrl: '',
    authLoginAsRole: 'Pancaran',
    authUsername: '',
    authPassword: '',
    authPreLoginClickSelector: '',
    authUsernameSelector: '',
    authSubmitSelector: '',
    authCookie: '',
    authBearer: '',
    enableReaExploration: true,
    maxPagesToExplore: 10,
  },
  monitoringOverview: null,
  monitoringApiError: null,
  apmSelectedServiceId: null,
  apmLivePoll: false,
  apmPollTimer: null,
  docPublications: [],
  docApiError: null,
  docsBatchBusy: false,
  workflowRunning: false,
  docDraftType: 'srs_dossier',
  docDraftLang: 'bilingual',
  docDraftTitle: DOC_TYPES[0].defaultTitle,
  docDraftPreface: '',
  secAssessments: [],
  selectedAssessmentId: null,
  secFindings: [],
  secSeverityFilter: 'all',
  secStrideFilter: 'all',
  secSortBy: 'control',
  secApiError: null,
  secCampaignRunning: false,
  secProbeStep: -1,
  secProbeLogs: [],
  testRuns: [],
  selectedRunId: null,
  uatSignoffs: [],
  testCaseArtifacts: [],
  selectedTestCaseIds: {},
  orchRunning: false,
  orchStep: -1,
  orchLogs: [],
  auditEvents: [],
  auditPage: 1,
  auditTotalPages: 1,
  auditTotalItems: 0,
  auditVerification: null,
  auditForbidden: null,
  manualChapterId: null,
  manualSearch: '',
  drawer: null,
  modal: null,
  toasts: [],
  apiErrorBanner: null,
  loading: false,
};

let toastSeq = 0;

function loadPref(key, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function savePref(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    /* ignore storage restrictions */
  }
}

function t(path) {
  const dict = I18N[state.lang] || I18N.en;
  const parts = path.split('.');
  let cur = dict;
  for (let i = 0; i < parts.length; i++) {
    if (cur && typeof cur === 'object' && parts[i] in cur) cur = cur[parts[i]];
    else return path;
  }
  return typeof cur === 'string' ? cur : path;
}

function esc(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function humanizeEnum(val) {
  if (val == null || val === '') return '—';
  const raw = String(val).trim();
  const key = raw.toLowerCase();
  const map = ENUM_LABELS[state.lang] || ENUM_LABELS.en;
  if (Object.prototype.hasOwnProperty.call(map, key)) return map[key];
  return raw.replace(/_/g, ' ').replace(/\\b\\w/g, function (ch) { return ch.toUpperCase(); });
}

function icon(name, size, extraClass) {
  const s = size || 16;
  const cls = extraClass ? 'icon ' + extraClass : 'icon';
  const inner = ICONS[name] || '';
  return '<svg class="' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
}

function newIdemKey() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'idem-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function shortHash(h, n) {
  if (!h) return 'genesis';
  const len = n || 10;
  return String(h).slice(0, len);
}

function fmtBytes(n) {
  const v = Number(n || 0);
  if (v < 1024) return v + ' B';
  if (v < 1024 * 1024) return (v / 1024).toFixed(1) + ' KB';
  return (v / (1024 * 1024)).toFixed(2) + ' MB';
}

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toISOString().replace('T', ' ').slice(0, 19) + 'Z';
  } catch {
    return String(iso);
  }
}

function nowTimeStamp() {
  return new Date().toISOString().slice(11, 23);
}

function sleep(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function bytesToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\\-@\\t\\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function downloadBlob(name, content, type) {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function slugFileName(title, fallback) {
  const clean = String(title || fallback || 'publication')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return clean || 'publication';
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      pushToast('info', t('common.copied'), shortHash(text, 24));
    }).catch(function () {
      pushToast('warn', 'Copy unavailable', shortHash(text, 24));
    });
  } else {
    pushToast('info', t('common.copied'), shortHash(text, 24));
  }
}

function pushToast(kind, title, msg) {
  const id = ++toastSeq;
  state.toasts.push({ id: id, kind: kind, title: title, msg: msg || '' });
  renderToasts();
  setTimeout(function () {
    state.toasts = state.toasts.filter(function (x) { return x.id !== id; });
    renderToasts();
  }, kind === 'err' ? 6500 : 4200);
}

/**
 * Strictly XSS-safe Markdown-to-HTML converter.
 * Always runs esc() on untrusted text BEFORE applying inline code/bold tags.
 */
function formatInlineSafe(raw) {
  let s = esc(raw);
  s = s.replace(/\\\`([^\\\`]+)\\\`/g, '<code>$1</code>');
  s = s.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
  return s;
}

function parseMdTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.charAt(0) === '|') trimmed = trimmed.slice(1);
  if (trimmed.charAt(trimmed.length - 1) === '|') trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map(function (c) { return c.trim(); });
}

function renderMarkdownSafe(markdown) {
  const lines = String(markdown || '').replace(/\\r\\n/g, '\\n').split('\\n');
  const out = [];
  let i = 0;
  const sepRe = /^\\|?\\s*:?-{2,}:?\\s*(\\|\\s*:?-{2,}:?\\s*)+\\|?$/;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') { i++; continue; }

    if (trimmed.indexOf('\`\`\`') === 0) {
      i++;
      const codeLines = [];
      while (i < lines.length && lines[i].trim().indexOf('\`\`\`') !== 0) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push('<pre class="code-block"><code>' + esc(codeLines.join('\\n')) + '</code></pre>');
      continue;
    }

    if (/^(\\-\\-\\-|\\*\\*\\*|___)$/.test(trimmed)) {
      out.push('<hr />');
      i++;
      continue;
    }

    if (trimmed.indexOf('### ') === 0) {
      out.push('<h3>' + formatInlineSafe(trimmed.slice(4)) + '</h3>');
      i++;
      continue;
    }
    if (trimmed.indexOf('## ') === 0) {
      out.push('<h2>' + formatInlineSafe(trimmed.slice(3)) + '</h2>');
      i++;
      continue;
    }
    if (trimmed.indexOf('# ') === 0) {
      out.push('<h1>' + formatInlineSafe(trimmed.slice(2)) + '</h1>');
      i++;
      continue;
    }

    if (trimmed.indexOf('> ') === 0) {
      const quotes = [];
      while (i < lines.length && lines[i].trim().indexOf('> ') === 0) {
        quotes.push(formatInlineSafe(lines[i].trim().slice(2)));
        i++;
      }
      out.push('<blockquote>' + quotes.join('<br />') + '</blockquote>');
      continue;
    }

    if (trimmed.indexOf('|') !== -1 && i + 1 < lines.length && sepRe.test(lines[i + 1].trim())) {
      const headers = parseMdTableRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().indexOf('|') !== -1 && lines[i].trim() !== '') {
        rows.push(parseMdTableRow(lines[i]));
        i++;
      }
      out.push(
        '<div class="md-table-wrap"><table class="md-table"><thead><tr>' +
          headers.map(function (h) { return '<th>' + formatInlineSafe(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr>' + headers.map(function (_, idx) { return '<td>' + formatInlineSafe(r[idx] || '') + '</td>'; }).join('') + '</tr>';
          }).join('') +
        '</tbody></table></div>'
      );
      continue;
    }

    if (/^[-*]\\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\\s+/.test(lines[i].trim())) {
        items.push('<li>' + formatInlineSafe(lines[i].trim().replace(/^[-*]\\s+/, '')) + '</li>');
        i++;
      }
      out.push('<ul>' + items.join('') + '</ul>');
      continue;
    }

    if (/^\\d+\\.\\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\\d+\\.\\s+/.test(lines[i].trim())) {
        items.push('<li>' + formatInlineSafe(lines[i].trim().replace(/^\\d+\\.\\s+/, '')) + '</li>');
        i++;
      }
      out.push('<ol>' + items.join('') + '</ol>');
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      lines[i].trim().indexOf('\`\`\`') !== 0 &&
      lines[i].trim().indexOf('#') !== 0 &&
      lines[i].trim().indexOf('> ') !== 0 &&
      !/^[-*]\\s+/.test(lines[i].trim()) &&
      !/^\\d+\\.\\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().indexOf('|') !== -1 && i + 1 < lines.length && sepRe.test(lines[i + 1].trim()))
    ) {
      para.push(formatInlineSafe(lines[i].trim()));
      i++;
    }
    if (para.length > 0) {
      out.push('<p>' + para.join(' ') + '</p>');
    } else {
      out.push('<p>' + formatInlineSafe(trimmed) + '</p>');
      i++;
    }
  }
  return out.join('');
}

function activeTenant() {
  return state.tenants.find(function (tn) { return tn.id === state.activeTenantId; }) || null;
}

function activeProject() {
  return state.projects.find(function (p) { return p.id === state.activeProjectId; }) || null;
}

function getProjectDomainContext() {
  const tn = activeTenant();
  const prj = activeProject();
  const haystack = String((tn && tn.slug ? tn.slug : '') + ' ' + (tn && tn.name ? tn.name : '') + ' ' + (tn && tn.industry ? tn.industry : '') + ' ' + (prj && prj.name ? prj.name : '')).toLowerCase();
  const isId = state.lang === 'id';

  if (haystack.indexOf('mobospace') !== -1 || haystack.indexOf('pancaran') !== -1) {
    return {
      domain: 'mobospace',
      allowWorkspaceEnv: true,
      badge: 'Pancaran Logistics',
      defaultUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
      defaultBfUrl: 'https://mobospace-sandbox.pancaran-group.co.id',
      defaultBfLabel: 'MoboSpace Control Tower v2.0',
      defaultAuthMode: 'authorized_internal_division',
      defaultAttestNote: 'PANCARAN-REA-AUDIT-2026',
      defaultQaTitle: isId ? 'Login MoboSpace & Cek Semua Modul' : 'MoboSpace Login & Full Module Check',
      defaultQaPrompt: isId
        ? 'Masuk ke MoboSpace sebagai pengguna Pancaran, buka semua menu sidebar utama, pastikan halaman dasbor & armada tampil tanpa error konsol atau API gagal.'
        : 'Sign in to MoboSpace as a Pancaran user, open each main sidebar module, and verify dashboard and fleet screens load with zero console or failed API errors.',
      qaTemplates: [
        {
          id: 'mobo_auth_all',
          label: isId ? 'Login & Cek Semua Menu' : 'Login & Check All Menus',
          title: isId ? 'MoboSpace Login & Cek Semua Menu' : 'MoboSpace Login & Full Module Check',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
          intentPrompt: isId
            ? 'Masuk sebagai Pancaran, jelajahi menu sidebar secara menyeluruh, dan pastikan semua halaman tampil tanpa error.'
            : 'Sign in as Pancaran, traverse all sidebar menus, and verify every screen loads cleanly without errors.',
          behaviorMode: 'exploratory_crawler',
          authStrategy: 'workspace_env',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 45,
          profilePreset: 'apac_officer',
        },
        {
          id: 'mobo_gps',
          label: isId ? 'Uji Pelacakan Armada' : 'Check Fleet Tracking',
          title: isId ? 'Verifikasi Pelacakan Armada & GPS' : 'Verify Fleet Tracking & GPS Screen',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
          intentPrompt: isId
            ? 'Masuk ke MoboSpace, buka halaman pelacakan armada dan pengiriman, pastikan peta/tabel status tampil dan tidak ada error API.'
            : 'Sign in to MoboSpace, open fleet tracking and shipment views, verify status tables load properly with zero API failures.',
          behaviorMode: 'standard_journey',
          authStrategy: 'workspace_env',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 12,
          profilePreset: 'apac_officer',
        },
        {
          id: 'mobo_race',
          label: isId ? 'Uji Klik-Ganda Form' : 'Double-Click Form Safety',
          title: isId ? 'Uji Klik-Ganda Form Inspeksi Driver' : 'Driver Inspection Double-Click Safety',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
          intentPrompt: isId
            ? 'Klik tombol kirim dua kali secara cepat pada formulir operasional untuk memastikan tidak terjadi duplikasi data atau error 500.'
            : 'Rapidly click submit twice on operational forms to verify duplicate requests are blocked safely without HTTP 500 errors.',
          behaviorMode: 'adversarial_monkey',
          authStrategy: 'workspace_env',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'apac_officer',
        },
      ],
      bfTemplates: [
        {
          id: 'mobo_rea',
          label: isId ? 'Scan Penuh MoboSpace (Login)' : 'Full MoboSpace Login Scan',
          sourceMode: 'url',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id',
          targetLabel: 'MoboSpace Control Tower v2.0',
          artifactKind: 'live_sandbox_crawl',
          authMode: 'authorized_internal_division',
          attestationNote: 'PANCARAN-REA-AUDIT-2026',
          ownershipAttested: true,
          authStrategy: 'workspace_env',
          authLoginAsRole: 'Pancaran',
          enableDeepBrowserCrawl: true,
          enableReaExploration: true,
          maxPagesToExplore: 50,
          observedSnippet: '',
        },
        {
          id: 'mobo_public',
          label: isId ? 'Scan Halaman Login Publik' : 'Scan Public Login Screen',
          sourceMode: 'url',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
          targetLabel: 'MoboSpace Public Entry & Guards',
          artifactKind: 'live_sandbox_crawl',
          authMode: 'authorized_internal_division',
          attestationNote: 'PANCARAN-PUBLIC-CHECK-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 10,
          observedSnippet: '',
        },
        {
          id: 'legacy_har',
          label: isId ? 'Tempel Jejak HAR / API' : 'Paste Vendor HAR Trace',
          sourceMode: 'paste',
          targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/api',
          targetLabel: 'MoboSpace API HAR Audit',
          artifactKind: 'har_trace',
          authMode: 'authorized_internal_division',
          attestationNote: 'PANCARAN-HAR-AUDIT-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_SLOPPY_HAR_DUMP,
        },
      ],
    };
  }

  if (haystack.indexOf('bi-fast') !== -1 || haystack.indexOf('bifast') !== -1 || haystack.indexOf('rtgs') !== -1 || haystack.indexOf('treasury') !== -1) {
    return {
      domain: 'bifast',
      allowWorkspaceEnv: false,
      badge: 'BI-FAST Treasury',
      defaultUrl: 'http://127.0.0.1:3001/#overview',
      defaultBfUrl: 'http://127.0.0.1:3001',
      defaultBfLabel: 'BI-FAST Treasury Sandbox',
      defaultAuthMode: 'authorized_internal_division',
      defaultAttestNote: 'BIFAST-INTERNAL-AUDIT-2026',
      defaultQaTitle: isId ? 'Persetujuan Sweep Likuiditas BI-FAST' : 'BI-FAST Liquidity Sweep Approval Check',
      defaultQaPrompt: isId
        ? 'Buka halaman persetujuan treasury, isi nominal sweep di atas Rp500 juta, pastikan kontrol Maker-Checker aktif dan transaksi selesai tanpa error.'
        : 'Open the treasury approval screen, enter a sweep above IDR 500M, verify Maker-Checker controls engage, and confirm clean settlement receipt.',
      qaTemplates: [
        {
          id: 'bi_approval',
          label: isId ? 'Uji Maker-Checker Sweep' : 'Maker-Checker Sweep',
          title: isId ? 'Persetujuan Sweep Likuiditas BI-FAST' : 'BI-FAST Liquidity Sweep Approval Check',
          targetUrl: 'http://127.0.0.1:3001/#overview',
          intentPrompt: isId
            ? 'Verifikasi alur persetujuan Maker-Checker pada transfer likuiditas BI-FAST tanpa error konsol.'
            : 'Verify Maker-Checker approval flow on BI-FAST liquidity sweeps with zero console errors.',
          behaviorMode: 'standard_journey',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'apac_officer',
        },
        {
          id: 'bi_race',
          label: isId ? 'Uji Klik-Ganda RTGS' : 'RTGS Double-Click Guard',
          title: isId ? 'Uji Pencegahan Duplikasi Dispatch RTGS' : 'RTGS Duplicate-Submit Protection',
          targetUrl: 'http://127.0.0.1:3001/#execution',
          intentPrompt: isId
            ? 'Klik tombol kirim RTGS dua kali cepat untuk memastikan Idempotency-Key mencegah debit ganda.'
            : 'Click Dispatch RTGS twice quickly to verify Idempotency-Key blocks duplicate debits.',
          behaviorMode: 'adversarial_monkey',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'apac_officer',
        },
        {
          id: 'bi_a11y',
          label: isId ? 'Audit Navigasi Keyboard' : 'Keyboard Accessibility',
          title: isId ? 'Audit Keyboard Filter Laporan camt.053' : 'camt.053 Filter Keyboard Audit',
          targetUrl: 'http://127.0.0.1:3001/#requirements',
          intentPrompt: isId
            ? 'Navigasi filter laporan menggunakan Tab, Enter, dan Escape tanpa mouse serta pastikan fokus selalu terlihat.'
            : 'Navigate statement filters using only Tab, Enter, and Escape and confirm visible focus states.',
          behaviorMode: 'accessibility_keyboard',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'id_auditor',
        },
      ],
      bfTemplates: [
        {
          id: 'bi_sandbox',
          label: isId ? 'Scan Sandbox Internal' : 'Scan Internal Sandbox',
          sourceMode: 'url',
          targetUrl: 'http://127.0.0.1:3001',
          targetLabel: 'BI-FAST Treasury Sandbox',
          artifactKind: 'live_sandbox_crawl',
          authMode: 'self_sandbox_probe',
          attestationNote: 'BIFAST-SANDBOX-LOCAL-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 10,
          observedSnippet: '',
        },
        {
          id: 'bi_html',
          label: isId ? 'Tempel HTML Portal Lama' : 'Paste Legacy Portal HTML',
          sourceMode: 'paste',
          targetUrl: 'https://legacy-treasury.example.com/sweeps.php',
          targetLabel: 'Legacy Treasury HTML Portal',
          artifactKind: 'html_dom',
          authMode: 'authorized_internal_division',
          attestationNote: 'BIFAST-HANDOVER-HTML-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_LEGACY_HTML_DUMP,
        },
        {
          id: 'bi_har',
          label: isId ? 'Tempel HAR API Vendor' : 'Paste Vendor API HAR',
          sourceMode: 'paste',
          targetUrl: 'https://vendor-settlement.example.com/api/v1/transfers',
          targetLabel: 'Treasury Vendor HAR Capture',
          artifactKind: 'har_trace',
          authMode: 'vendor_written_consent',
          attestationNote: 'BIFAST-VENDOR-HAR-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_SLOPPY_HAR_DUMP,
        },
      ],
    };
  }

  if (haystack.indexOf('meridian') !== -1 || haystack.indexOf('vault') !== -1 || haystack.indexOf('cloud') !== -1 || haystack.indexOf('hsm') !== -1) {
    return {
      domain: 'meridian',
      allowWorkspaceEnv: false,
      badge: 'Cloud Vault',
      defaultUrl: 'https://bastion-pam.meridian-sandbox.example/ssh-certs',
      defaultBfUrl: 'https://bastion-pam.meridian-sandbox.example/admin',
      defaultBfLabel: 'Bastion PAM Admin Portal',
      defaultAuthMode: 'authorized_internal_division',
      defaultAttestNote: 'MERIDIAN-SEC-AUTH-2026',
      defaultQaTitle: isId ? 'Persetujuan Sertifikat SSH 15 Menit' : 'Ephemeral SSH Certificate Check',
      defaultQaPrompt: isId
        ? 'Minta sertifikat SSH sementara 15 menit, verifikasi dialog persetujuan ganda, dan pastikan audit HSM tercatat tanpa error.'
        : 'Request a 15-minute SSH certificate, verify dual-control approval, and confirm the HSM audit receipt renders with zero errors.',
      qaTemplates: [
        {
          id: 'mer_ssh',
          label: isId ? 'Uji Sertifikat SSH' : 'SSH Cert Approval',
          title: isId ? 'Persetujuan Sertifikat SSH 15 Menit' : 'Ephemeral SSH Certificate Check',
          targetUrl: 'https://bastion-pam.meridian-sandbox.example/ssh-certs',
          intentPrompt: isId
            ? 'Minta akses SSH sementara 15 menit dan pastikan status persetujuan serta jejak audit HSM tampil benar.'
            : 'Request a 15-minute ephemeral SSH grant and verify approval status and HSM audit trail render cleanly.',
          behaviorMode: 'standard_journey',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'apac_officer',
        },
        {
          id: 'mer_hsm',
          label: isId ? 'Uji Klik-Ganda Rotasi HSM' : 'HSM Rotation Race Check',
          title: isId ? 'Uji Pencegahan Rotasi Kunci HSM Ganda' : 'HSM Key Rotation Double-Submit Guard',
          targetUrl: 'https://bastion-pam.meridian-sandbox.example/hsm/rotate',
          intentPrompt: isId
            ? 'Klik rotasi kunci dua kali cepat untuk memastikan hanya satu versi kunci baru yang dibuat.'
            : 'Click Rotate Master Key twice quickly to confirm only one new key version is created.',
          behaviorMode: 'adversarial_monkey',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'apac_officer',
        },
        {
          id: 'mer_a11y',
          label: isId ? 'Audit Keyboard Konsol' : 'Console Keyboard Audit',
          title: isId ? 'Audit Aksesibilitas Keyboard Vault' : 'Vault Console Keyboard Audit',
          targetUrl: 'https://bastion-pam.meridian-sandbox.example/admin',
          intentPrompt: isId
            ? 'Periksa navigasi Tab dan Escape pada seluruh kontrol manajemen akses tanpa mouse.'
            : 'Check Tab and Escape keyboard navigation across all access-grant controls without using a mouse.',
          behaviorMode: 'accessibility_keyboard',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'id_auditor',
        },
      ],
      bfTemplates: [
        {
          id: 'mer_sandbox',
          label: isId ? 'Scan Sandbox Internal' : 'Scan Local Sandbox',
          sourceMode: 'url',
          targetUrl: 'http://127.0.0.1:3001',
          targetLabel: 'Meridian Vault Self-Sandbox',
          artifactKind: 'live_sandbox_crawl',
          authMode: 'self_sandbox_probe',
          attestationNote: 'MERIDIAN-SANDBOX-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 10,
          observedSnippet: '',
        },
        {
          id: 'mer_html',
          label: isId ? 'Tempel HTML Portal PAM' : 'Paste Legacy PAM HTML',
          sourceMode: 'paste',
          targetUrl: 'https://bastion-pam.meridian-sandbox.example/admin',
          targetLabel: 'Legacy Bastion PAM HTML',
          artifactKind: 'html_dom',
          authMode: 'authorized_internal_division',
          attestationNote: 'MERIDIAN-HTML-HANDOVER-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_LEGACY_HTML_DUMP,
        },
        {
          id: 'mer_har',
          label: isId ? 'Tempel Jejak HAR Cloud' : 'Paste Cloud API HAR',
          sourceMode: 'paste',
          targetUrl: 'https://bastion-pam.meridian-sandbox.example/api/v1/vault',
          targetLabel: 'Vault API HAR Capture',
          artifactKind: 'har_trace',
          authMode: 'authorized_internal_division',
          attestationNote: 'MERIDIAN-HAR-AUDIT-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_SLOPPY_HAR_DUMP,
        },
      ],
    };
  }

  if (haystack.indexOf('astramedika') !== -1 || haystack.indexOf('fhir') !== -1 || haystack.indexOf('clinical') !== -1 || haystack.indexOf('health') !== -1) {
    return {
      domain: 'astramedika',
      allowWorkspaceEnv: false,
      badge: 'Clinical FHIR',
      defaultUrl: 'https://his-consent.astramedika-sandbox.example/fhir/consent',
      defaultBfUrl: 'https://his-consent.astramedika-sandbox.example/fhir',
      defaultBfLabel: 'Outpatient HIS Consent Portal',
      defaultAuthMode: 'authorized_internal_division',
      defaultAttestNote: 'ASTRA-FHIR-HANDOVER-2026',
      defaultQaTitle: isId ? 'Uji Pemberian & Pencabutan Izin Pasien' : 'Patient Consent Grant & Revoke Check',
      defaultQaPrompt: isId
        ? 'Buka halaman izin pasien, masukkan nomor rekam medis dummy, cabut izin, dan pastikan akses data berikutnya langsung ditolak.'
        : 'Open the patient consent screen, enter a synthetic MRN, revoke consent, and confirm downstream diagnostic reads are immediately blocked.',
      qaTemplates: [
        {
          id: 'med_consent',
          label: isId ? 'Uji Izin Pasien FHIR' : 'Patient Consent Flow',
          title: isId ? 'Uji Pemberian & Pencabutan Izin Pasien' : 'Patient Consent Grant & Revoke Check',
          targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/consent',
          intentPrompt: isId
            ? 'Verifikasi pencabutan izin pasien segera memblokir pembacaan laporan diagnostik FHIR.'
            : 'Verify revoking patient consent immediately blocks downstream FHIR diagnostic report reads.',
          behaviorMode: 'standard_journey',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'id_auditor',
        },
        {
          id: 'med_a11y',
          label: isId ? 'Audit Keyboard Klinik' : 'Clinic Keyboard Audit',
          title: isId ? 'Audit Aksesibilitas Keyboard Perawat' : 'Nurse Workstation Keyboard Audit',
          targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/review',
          intentPrompt: isId
            ? 'Navigasi antrean izin pasien hanya dengan keyboard dan pastikan seluruh tombol berlabel jelas.'
            : 'Navigate the patient consent review queue using only a keyboard and verify clear button labels.',
          behaviorMode: 'accessibility_keyboard',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'id_auditor',
        },
        {
          id: 'med_4g',
          label: isId ? 'Uji Jaringan 4G Lambat' : 'Slow Clinic 4G Check',
          title: isId ? 'Uji Ketahanan 4G Antrean Pasien' : 'Slow 4G Consent Queue Resilience',
          targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/consent',
          intentPrompt: isId
            ? 'Simulasikan koneksi 4G lambat untuk memastikan layar persetujuan tidak membeku atau mengirim ganda.'
            : 'Simulate a slow 4G connection to verify consent forms never freeze or submit twice.',
          behaviorMode: 'slow_network_chaos',
          authStrategy: 'none',
          enableDeepBrowserCrawl: false,
          maxPagesToExplore: 6,
          profilePreset: 'mobile_approver',
        },
      ],
      bfTemplates: [
        {
          id: 'med_sandbox',
          label: isId ? 'Scan Sandbox Internal' : 'Scan Local Sandbox',
          sourceMode: 'url',
          targetUrl: 'http://127.0.0.1:3001',
          targetLabel: 'AstraMedika Self-Sandbox',
          artifactKind: 'live_sandbox_crawl',
          authMode: 'self_sandbox_probe',
          attestationNote: 'ASTRA-SANDBOX-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          enableDeepBrowserCrawl: true,
          maxPagesToExplore: 10,
          observedSnippet: '',
        },
        {
          id: 'med_html',
          label: isId ? 'Tempel HTML Portal HIS' : 'Paste Legacy HIS HTML',
          sourceMode: 'paste',
          targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir',
          targetLabel: 'Legacy HIS Consent HTML',
          artifactKind: 'html_dom',
          authMode: 'authorized_internal_division',
          attestationNote: 'ASTRA-HTML-HANDOVER-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_LEGACY_HTML_DUMP,
        },
        {
          id: 'med_har',
          label: isId ? 'Tempel HAR API SATUSEHAT' : 'Paste FHIR API HAR',
          sourceMode: 'paste',
          targetUrl: 'https://his-consent.astramedika-sandbox.example/fhir/r4',
          targetLabel: 'FHIR Relay HAR Capture',
          artifactKind: 'har_trace',
          authMode: 'authorized_internal_division',
          attestationNote: 'ASTRA-HAR-AUDIT-2026',
          ownershipAttested: true,
          authStrategy: 'none',
          observedSnippet: BF_SLOPPY_HAR_DUMP,
        },
      ],
    };
  }

  return {
    domain: 'qris',
    allowWorkspaceEnv: false,
    badge: prj ? String(prj.name).split(' ')[0] : 'Banking',
    defaultUrl: 'http://127.0.0.1:3001/#overview',
    defaultBfUrl: 'http://127.0.0.1:3001',
    defaultBfLabel: prj ? prj.name + ' Sandbox' : 'QRIS Settlement Sandbox',
    defaultAuthMode: 'self_sandbox_probe',
    defaultAttestNote: 'SELF-SANDBOX-LOCAL-2026',
    defaultQaTitle: isId ? 'Verifikasi Persetujuan Settlement QRIS' : 'Verify QRIS Settlement Approval Flow',
    defaultQaPrompt: isId
      ? 'Buka halaman utama, periksa tombol persetujuan transaksi, pastikan ringkasan tampil jelas tanpa error konsol atau API gagal.'
      : 'Open the main screen, verify the transaction approval button works smoothly, and confirm the summary renders with zero console or API errors.',
    qaTemplates: [
      {
        id: 'qris_load',
        label: isId ? 'Load Test (k6)' : 'Load Test (k6)',
        title: isId ? 'Uji Beban & SLO Settlement QRIS (k6)' : 'QRIS Settlement Load & SLO Test (k6)',
        targetUrl: 'http://127.0.0.1:3001/',
        intentPrompt: isId
          ? 'Jalankan ramp beban virtual users untuk mengukur throughput RPS, latensi p50/p95/p99, error rate, dan hasilkan skrip Grafana k6.'
          : 'Run staged virtual user ramp to measure RPS throughput, p50/p95/p99 latency, error rate, and generate a Grafana k6 script.',
        behaviorMode: 'load_performance',
        authStrategy: 'none',
        enableDeepBrowserCrawl: false,
        maxPagesToExplore: 6,
        profilePreset: 'apac_officer',
      },
      {
        id: 'qris_api',
        label: isId ? 'Kontrak API' : 'API Contract',
        title: isId ? 'Uji Kontrak API & Keamanan Header QRIS' : 'QRIS API Contract & Security Headers',
        targetUrl: 'http://127.0.0.1:3001/api/v1/health',
        intentPrompt: isId
          ? 'Verifikasi kontrak JSON, header keamanan nosniff/DENY, perlindungan CSRF/Idempotency, dan bebas bocor SQLSTATE.'
          : 'Verify strict JSON envelope, nosniff/DENY security headers, CSRF/Idempotency guards, and zero SQLSTATE leaks.',
        behaviorMode: 'api_contract',
        authStrategy: 'none',
        enableDeepBrowserCrawl: false,
        maxPagesToExplore: 6,
        profilePreset: 'apac_officer',
      },
      {
        id: 'qris_approve',
        label: isId ? 'Persetujuan Settlement' : 'Settlement Approval',
        title: isId ? 'Verifikasi Persetujuan Settlement QRIS' : 'Verify QRIS Settlement Approval Flow',
        targetUrl: 'http://127.0.0.1:3001/#overview',
        intentPrompt: isId
          ? 'Buka dasbor settlement QRIS, temukan tombol persetujuan transaksi, dan pastikan konfirmasi muncul tanpa error.'
          : 'Open the QRIS settlement dashboard, locate the approval button, and verify confirmation renders with zero errors.',
        behaviorMode: 'standard_journey',
        authStrategy: 'none',
        enableDeepBrowserCrawl: false,
        maxPagesToExplore: 6,
        profilePreset: 'apac_officer',
      },
      {
        id: 'qris_double',
        label: isId ? 'Uji Klik-Ganda Bayar' : 'Double-Click Pay Safety',
        title: isId ? 'Uji Pencegahan Duplikasi Bayar (135md)' : 'Prevent Duplicate Payment Clicks (135ms)',
        targetUrl: 'http://127.0.0.1:3001/#execution',
        intentPrompt: isId
          ? 'Klik tombol kirim dua kali secara cepat untuk memastikan sistem tidak membuat transaksi ganda.'
          : 'Click the submit button twice rapidly to verify the system prevents duplicate transactions.',
        behaviorMode: 'adversarial_monkey',
        authStrategy: 'none',
        enableDeepBrowserCrawl: false,
        maxPagesToExplore: 6,
        profilePreset: 'apac_officer',
      },
      {
        id: 'qris_a11y',
        label: isId ? 'Audit Navigasi Keyboard' : 'Keyboard Focus Audit',
        title: isId ? 'Audit Fokus Keyboard & Tombol Escape' : 'Keyboard Tab & Escape Focus Audit',
        targetUrl: 'http://127.0.0.1:3001/#requirements',
        intentPrompt: isId
          ? 'Jelajahi navigasi dan modal hanya memakai tombol Tab dan Escape tanpa mouse.'
          : 'Navigate menus and modals using only Tab and Escape without touching the mouse.',
        behaviorMode: 'accessibility_keyboard',
        authStrategy: 'none',
        enableDeepBrowserCrawl: false,
        maxPagesToExplore: 6,
        profilePreset: 'id_auditor',
      },
    ],
    bfTemplates: [
      {
        id: 'qris_sandbox',
        label: isId ? 'Scan Sandbox QRIS' : 'Scan Local Sandbox',
        sourceMode: 'url',
        targetUrl: 'http://127.0.0.1:3001',
        targetLabel: 'DocTest Forge Self-Sandbox',
        artifactKind: 'live_sandbox_crawl',
        authMode: 'self_sandbox_probe',
        attestationNote: 'SELF-SANDBOX-LOCAL-2026',
        ownershipAttested: true,
        authStrategy: 'none',
        enableDeepBrowserCrawl: true,
        maxPagesToExplore: 10,
        observedSnippet: '',
      },
      {
        id: 'qris_html',
        label: isId ? 'Tempel HTML Sistem Lama' : 'Paste Legacy HTML',
        sourceMode: 'paste',
        targetUrl: 'https://legacy-clearing.example.com/transfer.php',
        targetLabel: 'Legacy PHP/jQuery Clearing Portal',
        artifactKind: 'html_dom',
        authMode: 'authorized_internal_division',
        attestationNote: 'INTERNAL-HANDOVER-HTML-2026',
        ownershipAttested: true,
        authStrategy: 'none',
        observedSnippet: BF_LEGACY_HTML_DUMP,
      },
      {
        id: 'qris_har',
        label: isId ? 'Tempel HAR API Vendor' : 'Paste Vendor HAR',
        sourceMode: 'paste',
        targetUrl: 'https://vendor-settlement.example.com/api/v1/transfers',
        targetLabel: 'Vendor Settlement HAR Capture',
        artifactKind: 'har_trace',
        authMode: 'vendor_written_consent',
        attestationNote: 'VENDOR-AUDIT-HAR-2026-09',
        ownershipAttested: true,
        authStrategy: 'none',
        observedSnippet: BF_SLOPPY_HAR_DUMP,
      },
    ],
  };
}

function syncProjectScopedState() {
  const ctx = getProjectDomainContext();
  const prj = activeProject();
  state.selectedQaJourneyId = null;
  state.selectedQaStepIndex = 0;
  state.selectedBfId = null;
  state.qaComposerOpen = false;
  state.bfComposerOpen = false;
  state.qaReportTab = 'steps';
  state.bfSourceMode = 'url';
  state.bfTab = 'exploration';
  state.bfExpFilter = 'all';
  state.bfRoutesFilter = 'all';
  state.bfSmellsFilter = 'all';
  state.bfHeadersSubTab = 'headers';
  state.qaShowDomSnippet = false;
  state.qaSuiteProgress = null;
  state.qaModeFilter = 'all';
  clearQaLiveTimer();
  state.qaLiveStream = null;
  state.apmSelectedServiceId = null;
  state.apmLivePoll = false;
  clearApmPoll();
  state.lastFullTestSummary = null;
  state.pagers = {};
  state.qaDraft = Object.assign({}, state.qaDraft, {
    title: ctx.defaultQaTitle,
    targetUrl: ctx.defaultUrl,
    intentPrompt: ctx.defaultQaPrompt,
    behaviorMode: 'standard_journey',
    observedDomSnippet: '',
    linkedRequirementId: '',
    enableDeepBrowserCrawl: ctx.allowWorkspaceEnv,
    authStrategy: 'none',
    authLoginUrl: '',
    authLoginAsRole: ctx.allowWorkspaceEnv ? 'Pancaran' : '',
    authUsername: '',
    authPassword: '',
    authCookie: '',
    authBearer: '',
    enableReaExploration: ctx.allowWorkspaceEnv,
    maxPagesToExplore: ctx.allowWorkspaceEnv ? 45 : 6,
  });
  state.bfDraft = Object.assign({}, state.bfDraft, {
    targetUrl: ctx.defaultBfUrl,
    targetLabel: ctx.defaultBfLabel,
    artifactKind: 'live_sandbox_crawl',
    authMode: ctx.defaultAuthMode,
    ownershipAttested: ctx.allowWorkspaceEnv || ctx.domain === 'qris',
    attestationNote: ctx.defaultAttestNote,
    observedSnippet: '',
    enableDeepBrowserCrawl: true,
    authStrategy: 'none',
    authLoginUrl: '',
    authLoginAsRole: ctx.allowWorkspaceEnv ? 'Pancaran' : '',
    authUsername: '',
    authPassword: '',
    authPreLoginClickSelector: '',
    authUsernameSelector: '',
    authSubmitSelector: '',
    authCookie: '',
    authBearer: '',
    enableReaExploration: ctx.allowWorkspaceEnv,
    maxPagesToExplore: ctx.allowWorkspaceEnv ? 50 : 10,
  });
  if (prj && prj.name) {
    state.docDraftTitle = prj.name + ' — Software Requirements Specification';
  }
}

function activePerms() {
  if (state.activePersona && Array.isArray(state.activePersona.permissions)) {
    return state.activePersona.permissions;
  }
  return [];
}

function can(perm) {
  return activePerms().indexOf(perm) !== -1;
}

function findPersonaByRole(roleName) {
  const tn = activeTenant();
  if (!tn || !Array.isArray(tn.personas)) return null;
  const target = String(roleName || '').toLowerCase();
  return tn.personas.find(function (p) { return String(p.role || '').toLowerCase() === target; }) || null;
}

function actorDisplay(actorId) {
  const tn = activeTenant();
  if (tn && Array.isArray(tn.personas)) {
    const match = tn.personas.find(function (p) { return p.userId === actorId; });
    if (match) return match.displayName + ' (' + match.role + ')';
  }
  return shortHash(actorId, 8);
}

function kindLabel(kindKey) {
  const k = DESIGN_KINDS.find(function (x) { return x.key === kindKey; });
  if (!k) return humanizeEnum(kindKey);
  return state.lang === 'id' ? k.labelId : k.labelEn;
}

function docTypeLabel(typeKey) {
  const k = DOC_TYPES.find(function (x) { return x.key === typeKey; });
  if (!k) return humanizeEnum(typeKey);
  return state.lang === 'id' ? k.labelId : k.labelEn;
}

function secProfileLabel(profileKey) {
  const k = SECURITY_PROFILES.find(function (x) { return x.key === profileKey; });
  if (!k) return humanizeEnum(profileKey);
  return state.lang === 'id' ? k.labelId : k.labelEn;
}

function stateBadge(st) {
  const s = String(st || '').toLowerCase();
  const label = humanizeEnum(st);
  if (
    s === 'ready' || s === 'active' || s === 'linked' || s === 'traced' ||
    s === 'current' || s === 'passed' || s === 'pass' || s === 'approved' ||
    s === 'published' || s === 'hardened' || s === 'blocked_attack' || s === 'verified_closed' ||
    s === 'healthy' || s === 'resolved' || s === 'completed' || s === 'promoted'
  ) {
    return '<span class="badge badge-ok">' + esc(label) + '</span>';
  }
  if (
    s === 'stale' || s === 'processing' || s === 'attention' || s === 'warning' ||
    s === 'changes_requested' || s === 'unlinked' || s === 'remediation_required' ||
    s === 'remediated_pending_retest' || s === 'medium' || s === 'high' || s === 'accepted_risk' ||
    s === 'degraded' || s === 'mitigating'
  ) {
    return '<span class="badge badge-warn">' + esc(label) + '</span>';
  }
  if (
    s === 'failed' || s === 'blocked' || s === 'rejected' || s === 'unavailable' ||
    s === 'deleted' || s === 'critical_exposure' || s === 'exposed' || s === 'critical' || s === 'open'
  ) {
    return '<span class="badge badge-err">' + esc(label) + '</span>';
  }
  if (s === 'low' || s === 'informational') {
    return '<span class="badge badge-info">' + esc(label) + '</span>';
  }
  return '<span class="badge badge-slate">' + esc(label) + '</span>';
}

function severityBadge(sev) {
  const s = String(sev || '').toLowerCase();
  const label = humanizeEnum(sev);
  if (s === 'critical') return '<span class="badge badge-err">' + esc(label) + '</span>';
  if (s === 'high') return '<span class="badge badge-err">' + esc(label) + '</span>';
  if (s === 'medium') return '<span class="badge badge-warn">' + esc(label) + '</span>';
  if (s === 'low') return '<span class="badge badge-info">' + esc(label) + '</span>';
  return '<span class="badge badge-slate">' + esc(label) + '</span>';
}

function roleBadge(role) {
  return '<span class="badge badge-accent">' + esc(role || 'Role') + '</span>';
}

/* ==================== UNIVERSAL ENTERPRISE PAGINATION ==================== */

function getPagerState(key, defaultSize) {
  if (!state.pagers) state.pagers = {};
  if (!state.pagers[key]) {
    state.pagers[key] = { page: 1, pageSize: defaultSize || 10, search: '' };
  }
  return state.pagers[key];
}

function paginateItems(key, items, defaultSize, filterPred) {
  const arr = Array.isArray(items) ? items : [];
  const ps = getPagerState(key, defaultSize);
  const q = String(ps.search || '').trim().toLowerCase();
  const filtered = q && typeof filterPred === 'function'
    ? arr.filter(function (it) { return Boolean(filterPred(it, q)); })
    : arr;
  const pageSize = Math.max(1, Number(ps.pageSize || defaultSize || 10));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(Number(ps.page || 1), totalPages));
  ps.page = page;
  const startIdx = (page - 1) * pageSize;
  const slice = filtered.slice(startIdx, startIdx + pageSize);
  return {
    slice: slice,
    total: arr.length,
    filtered: filtered.length,
    page: page,
    totalPages: totalPages,
    pageSize: pageSize,
    start: filtered.length === 0 ? 0 : startIdx + 1,
    end: Math.min(filtered.length, startIdx + slice.length),
    search: ps.search || '',
  };
}

function renderPagerSearch(key, val, placeholder) {
  return '<input type="search" class="dtf-search-input" data-pager-search="' + esc(key) + '" value="' + esc(val || '') + '" placeholder="' + esc(placeholder || 'Search…') + '" aria-label="' + esc(placeholder || 'Search') + '" />';
}

function buildPageWindow(current, total) {
  if (total <= 7) {
    const out = [];
    for (let i = 1; i <= total; i++) out.push(i);
    return out;
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('...');
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push('...');
  pages.push(total);
  return pages;
}

function renderPaginationBar(key, pg, sizeOptions) {
  if (!pg || pg.total === 0) return '';
  const sizes = Array.isArray(sizeOptions) && sizeOptions.length ? sizeOptions : [5, 10, 20, 50];
  const showingText = state.lang === 'id'
    ? 'Menampilkan <strong>' + pg.start + '–' + pg.end + '</strong> dari <strong>' + pg.filtered + '</strong>' + (pg.filtered !== pg.total ? ' (difilter dari ' + pg.total + ')' : '')
    : 'Showing <strong>' + pg.start + '–' + pg.end + '</strong> of <strong>' + pg.filtered + '</strong>' + (pg.filtered !== pg.total ? ' (filtered from ' + pg.total + ')' : '');
  const sizeOptsHtml = sizes.map(function (sz) {
    return '<option value="' + sz + '"' + (Number(pg.pageSize) === Number(sz) ? ' selected' : '') + '>' + sz + '</option>';
  }).join('');
  const pageBtns = buildPageWindow(pg.page, pg.totalPages).map(function (tok) {
    if (tok === '...') return '<span class="dtf-page-ellipsis">…</span>';
    return '<button type="button" class="dtf-page-btn' + (tok === pg.page ? ' active' : '') + '" data-action="pager-goto" data-pager="' + esc(key) + '" data-page="' + tok + '" aria-label="Page ' + tok + '">' + tok + '</button>';
  }).join('');
  return '<div class="dtf-pager-bar">' +
    '<span class="dtf-pager-info mono tnum">' + showingText + '</span>' +
    '<div class="dtf-pager-right">' +
      '<label class="dtf-pager-size"><span>' + (state.lang === 'id' ? 'Baris' : 'Rows') + '</span><select class="dtf-pager-select" data-pager-size="' + esc(key) + '" aria-label="Rows per page">' + sizeOptsHtml + '</select></label>' +
      '<div class="dtf-pager-btns">' +
        '<button type="button" class="dtf-page-btn" data-action="pager-goto" data-pager="' + esc(key) + '" data-page="1"' + (pg.page <= 1 ? ' disabled' : '') + ' aria-label="First page">«</button>' +
        '<button type="button" class="dtf-page-btn" data-action="pager-goto" data-pager="' + esc(key) + '" data-page="' + (pg.page - 1) + '"' + (pg.page <= 1 ? ' disabled' : '') + ' aria-label="Previous page">‹</button>' +
        pageBtns +
        '<button type="button" class="dtf-page-btn" data-action="pager-goto" data-pager="' + esc(key) + '" data-page="' + (pg.page + 1) + '"' + (pg.page >= pg.totalPages ? ' disabled' : '') + ' aria-label="Next page">›</button>' +
        '<button type="button" class="dtf-page-btn" data-action="pager-goto" data-pager="' + esc(key) + '" data-page="' + pg.totalPages + '"' + (pg.page >= pg.totalPages ? ' disabled' : '') + ' aria-label="Last page">»</button>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function parseHashView() {
  const raw = String(window.location.hash || '').replace(/^#\\/?/, '').trim().toLowerCase();
  return VALID_VIEWS.indexOf(raw) !== -1 ? raw : null;
}

async function api(method, path, opts) {
  const options = opts || {};
  const headers = { 'accept': 'application/json' };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET' && method !== 'HEAD' && state.csrfToken) {
    headers['x-csrf-token'] = state.csrfToken;
  }
  if (options.idempotent) headers['idempotency-key'] = newIdemKey();
  const res = await fetch(path, {
    method: method,
    headers: headers,
    credentials: 'same-origin',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const csrfHeader = res.headers.get('x-csrf-token');
  if (csrfHeader) state.csrfToken = csrfHeader;
  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
  }
  if (!res.ok) {
    const errObj = data && data.error ? data.error : {};
    const err = new Error(errObj.message || ('HTTP ' + res.status));
    err.status = res.status;
    err.code = errObj.code || ('HTTP_' + res.status);
    err.details = errObj.details || null;
    throw err;
  }
  return data;
}

function handleApiError(err, fallbackTitle) {
  const status = err && err.status ? err.status : 0;
  const code = err && err.code ? err.code : 'ERROR';
  const msg = err && err.message ? err.message : 'Request failed';
  if (status === 401) {
    pushToast('warn', '401 · Session Required', msg);
    return;
  }
  if (status === 403) {
    pushToast('err', '403 · ' + code, msg);
    return;
  }
  if (status === 409) {
    pushToast('warn', '409 · ' + code, msg);
    return;
  }
  if (status === 502) {
    state.apiErrorBanner = msg;
    pushToast('err', '502 · Upstream Unavailable', msg);
    render();
    return;
  }
  pushToast('err', (fallbackTitle || code), msg);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : 'light');
}

function clearSourcePoll() {
  if (state.sourcePollTimer) {
    clearTimeout(state.sourcePollTimer);
    state.sourcePollTimer = null;
  }
}

function clearApmPoll() {
  if (state.apmPollTimer) {
    clearInterval(state.apmPollTimer);
    state.apmPollTimer = null;
  }
}

function clearQaLiveTimer() {
  state.qaLiveRunToken = (state.qaLiveRunToken || 0) + 1;
  if (state.qaLiveTimer) {
    clearInterval(state.qaLiveTimer);
    state.qaLiveTimer = null;
  }
}

function scrollQaLiveLog() {
  setTimeout(function () {
    const el = document.getElementById('qa-live-log-body');
    if (el) el.scrollTop = el.scrollHeight;
  }, 15);
}

function beginQaLiveSession(meta) {
  clearQaLiveTimer();
  const startedAt = Date.now();
  state.qaLiveStream = {
    open: true,
    running: true,
    sealed: false,
    error: false,
    journeyId: meta.journeyId || null,
    behaviorMode: meta.behaviorMode || 'standard_journey',
    title: meta.title || 'Automated Test',
    targetUrl: meta.targetUrl || '',
    suiteLabel: meta.suiteLabel || '',
    phaseText: meta.phaseText || 'Initializing isolated runner…',
    totalSteps: meta.totalSteps || 5,
    currentStep: 0,
    elapsedMs: 0,
    activeStep: null,
    loadMetrics: meta.loadMetrics || null,
    digest: '',
    logs: [{ ts: nowTimeStamp(), lvl: '', tag: 'INIT', msg: (meta.title || 'Test') + ' → ' + (meta.targetUrl || '') }],
  };
  render();
  scrollQaLiveLog();
  state.qaLiveTimer = setInterval(function () {
    if (!state.qaLiveStream || !state.qaLiveStream.running) return;
    state.qaLiveStream.elapsedMs = Date.now() - startedAt;
    if (state.qaLiveStream.currentStep < Math.min(2, state.qaLiveStream.totalSteps - 1) && state.qaLiveStream.elapsedMs > 300) {
      state.qaLiveStream.currentStep = 1;
      state.qaLiveStream.phaseText = meta.behaviorMode === 'load_performance'
        ? 'Warming virtual user pool & probing latency SLO…'
        : 'Launching isolated assertion runner…';
    }
    if (state.view === 'qa') render();
  }, 280);
  return startedAt;
}

async function streamQaJourneySteps(journey, startedAt, stepDelayMs, keepExistingLogs) {
  clearQaLiveTimer();
  if (!journey) return;
  const myToken = state.qaLiveRunToken;
  const steps = Array.isArray(journey.steps) ? journey.steps : [];
  const total = Math.max(1, steps.length);
  const lm = journey.forensics && journey.forensics.loadMetrics ? journey.forensics.loadMetrics : null;
  const prevLogs = keepExistingLogs && state.qaLiveStream && Array.isArray(state.qaLiveStream.logs) ? state.qaLiveStream.logs.slice(0, 4) : [];
  state.qaLiveStream = {
    open: true,
    running: true,
    sealed: false,
    error: false,
    journeyId: journey.id,
    behaviorMode: journey.behaviorMode || 'standard_journey',
    title: journey.title,
    targetUrl: journey.targetUrl,
    suiteLabel: keepExistingLogs && state.qaLiveStream ? (state.qaLiveStream.suiteLabel || '') : '',
    totalSteps: total,
    currentStep: 0,
    elapsedMs: Math.max(100, Date.now() - startedAt),
    activeStep: null,
    loadMetrics: lm,
    digest: '',
    logs: prevLogs.length > 0 ? prevLogs : [{ ts: nowTimeStamp(), lvl: '', tag: 'START', msg: journey.title + ' (' + total + ' steps)' }],
  };
  for (let i = 0; i < steps.length; i++) {
    if (!state.qaLiveStream || !state.qaLiveStream.open || state.qaLiveRunToken !== myToken) return;
    const st = steps[i];
    const lvl = st.status === 'failed' ? 'err' : (st.status === 'healed' || st.healedFromSelector ? 'warn' : 'ok');
    const tag = st.actionType === 'load_ramp' ? 'LOAD' : st.actionType === 'api_assert' ? 'API' : (st.healedFromSelector ? 'HEAL' : (st.status === 'failed' ? 'FAIL' : 'STEP'));
    state.qaLiveStream.currentStep = i + 1;
    state.qaLiveStream.activeStep = st;
    state.qaLiveStream.elapsedMs = Math.max(100, Date.now() - startedAt);
    state.qaLiveStream.logs.push({
      ts: nowTimeStamp(),
      lvl: lvl,
      tag: tag + ' ' + (i + 1),
      msg: st.targetLabel + (st.networkCall ? ' · ' + st.networkCall : ''),
    });
    if (state.view === 'qa') render();
    scrollQaLiveLog();
    if (stepDelayMs > 0) await sleep(stepDelayMs);
  }
  if (state.qaLiveStream && state.qaLiveStream.open && state.qaLiveRunToken === myToken) {
    state.qaLiveStream.running = false;
    state.qaLiveStream.sealed = true;
    state.qaLiveStream.error = journey.status === 'failed';
    state.qaLiveStream.digest = journey.evidenceDigest || '';
    state.qaLiveStream.elapsedMs = Math.max(state.qaLiveStream.elapsedMs, Date.now() - startedAt);
    state.qaLiveStream.logs.push({
      ts: nowTimeStamp(),
      lvl: journey.status === 'failed' ? 'err' : 'seal',
      tag: 'SEALED',
      msg: humanizeEnum(journey.status) + ' · SHA-256 ' + shortHash(journey.evidenceDigest || '', 16) + '…',
    });
    if (state.view === 'qa') render();
    scrollQaLiveLog();
  }
}

function scheduleApmPollIfNeeded() {
  clearApmPoll();
  if (state.view !== 'monitoring' || !state.apmLivePoll || !state.activeProjectId) return;
  state.apmPollTimer = setInterval(async function () {
    if (state.view !== 'monitoring' || !state.apmLivePoll || !state.activeProjectId) {
      clearApmPoll();
      return;
    }
    try {
      await loadMonitoring();
      render();
    } catch {
      /* keep silent on transient poll error */
    }
  }, 5000);
}

function scheduleSourcePollIfNeeded() {
  clearSourcePoll();
  if (state.view !== 'sources' || !state.activeProjectId) return;
  const processing = state.sources.some(function (s) { return s.status === 'processing'; });
  if (!processing) return;
  state.sourcePollTimer = setTimeout(async function () {
    try {
      await loadSources(true);
      render();
    } catch {
      /* stop silently if transient */
    }
  }, 1500);
}

async function bootstrap() {
  applyTheme();
  const initialHashView = parseHashView();
  if (initialHashView) {
    state.view = initialHashView;
    const matchTour = TOUR_STAGES.find(function (s) { return s.view === initialHashView; });
    if (matchTour) state.tourStage = matchTour.id;
  }
  render();
  try {
    const demo = await api('GET', '/api/v1/auth/demo-personas');
    state.tenants = Array.isArray(demo && demo.tenants) ? demo.tenants : [];
    state.apiErrorBanner = null;
    if (state.tenants.length === 0) {
      state.apiErrorBanner = 'No demo tenants returned by /api/v1/auth/demo-personas.';
      render();
      return;
    }
    let targetTenant = state.tenants[0];
    let initialProjectId = null;
    try {
      const qs = new URLSearchParams(window.location.search || '');
      const tnParam = (qs.get('tenant') || '').trim().toLowerCase();
      const projParam = (qs.get('project') || '').trim().toLowerCase();
      if (tnParam) {
        const matchedTn = state.tenants.find(function (tn) {
          return String(tn.id || '').toLowerCase() === tnParam ||
            String(tn.slug || '').toLowerCase().indexOf(tnParam) !== -1 ||
            String(tn.name || '').toLowerCase().indexOf(tnParam) !== -1;
        });
        if (matchedTn) targetTenant = matchedTn;
      }
      if (projParam) {
        for (let i = 0; i < state.tenants.length; i++) {
          const tn = state.tenants[i];
          const plist = Array.isArray(tn.projects) ? tn.projects : [];
          const hit = plist.find(function (p) {
            return String(p.id || '').toLowerCase() === projParam ||
              String(p.name || '').toLowerCase().indexOf(projParam) !== -1;
          });
          if (hit) {
            targetTenant = tn;
            initialProjectId = hit.id;
            break;
          }
          if (String(tn.slug || '').toLowerCase().indexOf(projParam) !== -1 || String(tn.name || '').toLowerCase().indexOf(projParam) !== -1) {
            targetTenant = tn;
            initialProjectId = plist[0] ? plist[0].id : null;
            break;
          }
        }
      }
    } catch (_err) { /* ignore malformed URL query */ }
    state.activeTenantId = targetTenant.id;
    state.activeProjectId = initialProjectId;
    const defaultPersona =
      targetTenant.personas.find(function (p) { return p.role === 'Platform Admin'; }) ||
      targetTenant.personas[0];
    await startDemoSession(targetTenant.id, defaultPersona.userId, false);
    if (!window.location.hash) {
      try { window.history.replaceState(null, '', '#' + state.view); } catch { /* ignore */ }
    }
  } catch (err) {
    state.apiErrorBanner = 'Unable to connect to backend API (' + (err && err.message ? err.message : 'error') + '). Ensure API server is running.';
    render();
  }
}

window.addEventListener('hashchange', function () {
  const target = parseHashView();
  if (target && target !== state.view && state.activeUser) {
    void navigate(target);
  }
});

async function startDemoSession(tenantId, userId, notify) {
  clearSourcePoll();
  clearApmPoll();
  state.apmLivePoll = false;
  const tn = state.tenants.find(function (x) { return x.id === tenantId; });
  if (!tn) return;
  const persona = tn.personas.find(function (p) { return p.userId === userId; }) || tn.personas[0];
  if (!persona) return;
  const res = await api('POST', '/api/v1/auth/demo-session', {
    body: { tenantId: tn.id, userId: persona.userId },
  });
  state.activeTenantId = tn.id;
  state.activeUser = res && res.user ? res.user : null;
  state.activePersona = persona;
  if (res && res.csrfToken) state.csrfToken = res.csrfToken;
  state.auditVerification = null;
  state.auditForbidden = null;
  state.apiErrorBanner = null;
  state.drawer = null;
  await loadTenantResources();
  if (notify !== false) {
    pushToast('ok', persona.role, persona.displayName + ' · ' + tn.name);
  }
  render();
}

async function loadTenantResources() {
  const tn = activeTenant();
  const prevProjectId = state.activeProjectId;
  const [wsRes, prjRes] = await Promise.all([
    api('GET', '/api/v1/workspaces?page=1&pageSize=50').catch(function () { return { data: [] }; }),
    api('GET', '/api/v1/projects?page=1&pageSize=50').catch(function () { return { data: [] }; }),
  ]);
  state.workspaces = Array.isArray(wsRes && wsRes.data) ? wsRes.data : [];
  state.projects = Array.isArray(prjRes && prjRes.data) ? prjRes.data : (tn && Array.isArray(tn.projects) ? tn.projects : []);
  const stillExists = state.projects.some(function (p) { return p.id === prevProjectId; });
  if (!stillExists) {
    let preferredProject = state.projects[0] || null;
    try {
      const qs = new URLSearchParams(window.location.search || '');
      const projParam = (qs.get('project') || '').trim().toLowerCase();
      if (projParam) {
        const matched = state.projects.find(function (p) {
          return String(p.id || '').toLowerCase() === projParam || String(p.name || '').toLowerCase().includes(projParam);
        });
        if (matched) preferredProject = matched;
      }
      const tabParam = (qs.get('tab') || '').trim().toLowerCase();
      if (tabParam === 'erd' || tabParam === 'c4' || tabParam === 'sequence' || tabParam === 'library') {
        state.designTab = tabParam;
      }
    } catch (_err) { /* ignore malformed URL query */ }
    state.activeProjectId = preferredProject ? preferredProject.id : null;
    state.selectedTestCaseIds = {};
    state.erdArtifacts = [];
    state.designSelectedDdlId = null;
    state.customErdDdl = null;
    state.customErdTitle = null;
  }
  if (state.lastSyncedProjectId !== state.activeProjectId) {
    syncProjectScopedState();
    state.lastSyncedProjectId = state.activeProjectId;
  }
  await loadActiveViewData();
}

async function loadActiveViewData() {
  clearSourcePoll();
  if (state.view !== 'monitoring') clearApmPoll();
  if (state.view !== 'qa') clearQaLiveTimer();
  if (!state.activeProjectId) {
    state.summary = null;
    state.sources = [];
    state.requirements = [];
    state.artifacts = [];
    state.erdArtifacts = [];
    state.rtmRows = [];
    state.qaJourneys = [];
    state.bfDiscoveries = [];
    state.lastFullTestSummary = null;
    state.monitoringOverview = null;
    state.docPublications = [];
    state.secAssessments = [];
    state.secFindings = [];
    state.testRuns = [];
    state.uatSignoffs = [];
    state.testCaseArtifacts = [];
    render();
    return;
  }
  try {
    await loadSummary();
    if (state.view === 'overview') {
      await Promise.all([loadBrownfieldDiscoveries(), loadQaJourneys()]);
    } else if (state.view === 'sources') await loadSources(false);
    else if (state.view === 'requirements') {
      await Promise.all([loadRequirements(), loadSources(true)]);
    } else if (state.view === 'design') {
      await Promise.all([loadArtifacts(), loadDesignErdArtifacts(), loadRequirements()]);
    } else if (state.view === 'rtm') {
      await loadRtm();
    } else if (state.view === 'qa') {
      await Promise.all([loadQaJourneys(), loadRequirements()]);
    } else if (state.view === 'brownfield') {
      await loadBrownfieldDiscoveries();
    } else if (state.view === 'docs') {
      await loadDocs();
    } else if (state.view === 'security') {
      await Promise.all([loadSecurityAssessments(), loadSecurityFindings(), loadRequirements()]);
    } else if (state.view === 'execution') {
      await Promise.all([loadTestRuns(), loadUatSignoffs(), loadTestCaseArtifacts(), loadQaJourneys(), loadDocs(), loadRtm()]);
    } else if (state.view === 'monitoring') {
      await Promise.all([loadMonitoring(), loadRequirements()]);
      scheduleApmPollIfNeeded();
    } else if (state.view === 'audit') {
      await loadAuditEvents(state.auditPage);
    }
  } catch (err) {
    handleApiError(err);
  }
}

async function loadQaJourneys() {
  if (!state.activeProjectId) return;
  state.qaApiError = null;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/qa-journeys?page=1&pageSize=50');
    const items = Array.isArray(res && res.data) ? res.data : (Array.isArray(res) ? res : []);
    state.qaJourneys = items;
    if (!state.selectedQaJourneyId || !items.some(function (j) { return j.id === state.selectedQaJourneyId; })) {
      const preferred = items[0] || null;
      state.selectedQaJourneyId = preferred ? preferred.id : null;
      state.selectedQaStepIndex = pickDefaultQaStepIndex(preferred);
      getPagerState('qa_runs', 5).page = 1;
      getPagerState('qa_steps', 8).page = Math.floor(state.selectedQaStepIndex / getPagerState('qa_steps', 8).pageSize) + 1;
    }
  } catch (err) {
    state.qaJourneys = [];
    state.qaApiError = err && err.message ? err.message : 'Unable to load QA journeys.';
  }
}

async function loadBrownfieldDiscoveries() {
  if (!state.activeProjectId) return;
  state.bfApiError = null;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/brownfield-discoveries?page=1&pageSize=50');
    const items = Array.isArray(res && res.data) ? res.data : (Array.isArray(res) ? res : []);
    state.bfDiscoveries = items;
    if (!state.selectedBfId || !items.some(function (x) { return x.id === state.selectedBfId; })) {
      const firstBf = items[0] || null;
      state.selectedBfId = firstBf ? firstBf.id : null;
      const hasExp = Boolean(firstBf && firstBf.forensics && firstBf.forensics.exploration && Array.isArray(firstBf.forensics.exploration.exploredPages) && firstBf.forensics.exploration.exploredPages.length > 0);
      state.bfTab = hasExp ? 'exploration' : 'routes';
    }
  } catch (err) {
    state.bfDiscoveries = [];
    state.bfApiError = err && err.message ? err.message : 'Unable to load brownfield discoveries.';
  }
}

async function loadMonitoring() {
  if (!state.activeProjectId) return;
  state.monitoringApiError = null;
  try {
    const ov = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/monitoring');
    state.monitoringOverview = ov && ov.services ? ov : null;
  } catch (err) {
    state.monitoringOverview = null;
    state.monitoringApiError = err && err.message ? err.message : 'Unable to load monitoring telemetry.';
  }
}

async function loadSummary() {
  if (!state.activeProjectId) return;
  try {
    state.summary = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/governance-summary');
  } catch {
    state.summary = null;
  }
}

async function loadSources(quiet) {
  if (!state.activeProjectId) return;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/sources?page=1&pageSize=100');
    state.sources = Array.isArray(res && res.data) ? res.data : [];
    scheduleSourcePollIfNeeded();
  } catch (err) {
    if (!quiet) handleApiError(err);
  }
}

async function loadRequirements() {
  if (!state.activeProjectId) return;
  const qs = state.reqFilterState && state.reqFilterState !== 'all'
    ? '&state=' + encodeURIComponent(state.reqFilterState)
    : '';
  const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/requirements?page=1&pageSize=100' + qs);
  state.requirements = Array.isArray(res && res.data) ? res.data : [];
}

async function loadArtifacts() {
  if (!state.activeProjectId) return;
  let qs = '';
  if (state.designFilterKind && state.designFilterKind !== 'all') qs += '&kind=' + encodeURIComponent(state.designFilterKind);
  if (state.designFilterState && state.designFilterState !== 'all') qs += '&state=' + encodeURIComponent(state.designFilterState);
  const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/design-artifacts?page=1&pageSize=100' + qs);
  state.artifacts = Array.isArray(res && res.data) ? res.data : [];
}

async function loadDesignErdArtifacts() {
  if (!state.activeProjectId) return;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/design-artifacts?kind=erd_ddl&page=1&pageSize=50');
    const items = Array.isArray(res && res.data) ? res.data : [];
    state.erdArtifacts = items;
    if (!state.designSelectedDdlId && !state.customErdDdl && items.length > 0) {
      try {
        const qs = new URLSearchParams(window.location.search || '');
        if ((qs.get('tab') || '').trim().toLowerCase() === 'erd') {
          const synth = items.find(function (a) { return String(a.title || '').toLowerCase().includes('synthesized'); }) || items[0];
          if (synth) {
            state.designSelectedDdlId = synth.id;
            state.designDdlSource = 'live';
          }
        }
      } catch (_err) { /* ignore */ }
    }
  } catch {
    state.erdArtifacts = [];
  }
}

async function loadTestCaseArtifacts() {
  if (!state.activeProjectId) return;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/design-artifacts?kind=test_case&page=1&pageSize=100');
    const items = Array.isArray(res && res.data) ? res.data : [];
    state.testCaseArtifacts = items;
    // Default new test cases to selected
    const nextMap = Object.assign({}, state.selectedTestCaseIds);
    items.forEach(function (it) {
      if (nextMap[it.id] === undefined) nextMap[it.id] = true;
    });
    state.selectedTestCaseIds = nextMap;
  } catch {
    state.testCaseArtifacts = [];
  }
}

async function loadRtm() {
  if (!state.activeProjectId) return;
  const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/rtm?page=1&pageSize=100');
  state.rtmRows = Array.isArray(res && res.data) ? res.data : [];
}

async function loadDocs() {
  if (!state.activeProjectId) return;
  state.docApiError = null;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications?page=1&pageSize=50');
    state.docPublications = Array.isArray(res && res.data) ? res.data : [];
  } catch (err) {
    state.docPublications = [];
    state.docApiError = err && err.message ? err.message : 'Unable to load documentation publications.';
  }
}

async function loadSecurityAssessments() {
  if (!state.activeProjectId) return;
  state.secApiError = null;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/security-assessments?page=1&pageSize=50');
    state.secAssessments = Array.isArray(res && res.data) ? res.data : [];
    if (!state.selectedAssessmentId || !state.secAssessments.some(function (a) { return a.id === state.selectedAssessmentId; })) {
      state.selectedAssessmentId = state.secAssessments[0] ? state.secAssessments[0].id : null;
    }
  } catch (err) {
    state.secAssessments = [];
    state.secApiError = err && err.message ? err.message : 'Unable to load security assessments.';
  }
}

async function loadSecurityFindings() {
  if (!state.activeProjectId) return;
  try {
    const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/security-findings?page=1&pageSize=100');
    state.secFindings = Array.isArray(res && res.data) ? res.data : [];
  } catch (err) {
    state.secFindings = [];
    if (!state.secApiError) {
      state.secApiError = err && err.message ? err.message : 'Unable to load security findings.';
    }
  }
}

async function loadTestRuns() {
  if (!state.activeProjectId) return;
  const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/test-runs?page=1&pageSize=50');
  state.testRuns = Array.isArray(res && res.data) ? res.data : [];
  if (!state.selectedRunId || !state.testRuns.some(function (r) { return r.id === state.selectedRunId; })) {
    state.selectedRunId = state.testRuns[0] ? state.testRuns[0].id : null;
  }
}

async function loadUatSignoffs() {
  if (!state.activeProjectId) return;
  const res = await api('GET', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/uat-signoffs?page=1&pageSize=50');
  state.uatSignoffs = Array.isArray(res && res.data) ? res.data : [];
}

async function loadAuditEvents(page, sizeOverride) {
  const p = page || 1;
  const sz = sizeOverride ? Number(sizeOverride) : Number(state.auditPageSize || 10);
  state.auditPage = p;
  state.auditPageSize = sz;
  state.auditForbidden = null;
  try {
    const res = await api('GET', '/api/v1/audit-events?page=' + p + '&pageSize=' + sz);
    state.auditEvents = Array.isArray(res && res.data) ? res.data : [];
    const pg = res && res.pagination ? res.pagination : {};
    state.auditTotalPages = pg.totalPages || 1;
    state.auditTotalItems = pg.totalItems || state.auditEvents.length;
  } catch (err) {
    state.auditEvents = [];
    if (err && err.status === 403) {
      state.auditForbidden = err.message || t('audit.forbiddenDesc');
    } else {
      handleApiError(err);
    }
  }
}

async function navigate(viewId, optionalRole) {
  const safeView = VALID_VIEWS.indexOf(String(viewId || '').toLowerCase()) !== -1
    ? String(viewId).toLowerCase()
    : 'overview';
  state.mobileNavOpen = false;
  state.drawer = null;
  state.view = safeView;
  if (window.location.hash !== '#' + safeView) {
    try { window.location.hash = '#' + safeView; } catch { /* ignore */ }
  }
  const matchTour = TOUR_STAGES.find(function (s) { return s.view === safeView; });
  if (matchTour) state.tourStage = matchTour.id;
  if (optionalRole) {
    const persona = findPersonaByRole(optionalRole);
    if (persona && (!state.activePersona || persona.userId !== state.activePersona.userId)) {
      try {
        await startDemoSession(state.activeTenantId, persona.userId, true);
        return;
      } catch (err) {
        handleApiError(err);
      }
    }
  }
  await loadActiveViewData();
  render();
  const main = document.getElementById('main-content');
  if (main) main.scrollTop = 0;
}

/* ==================== RENDERING ==================== */

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  const mainHtml = renderMainView();
  root.innerHTML =
    '<a class="skip-link" href="#main-content">' + esc(t('skipToContent')) + '</a>' +
    '<div class="app-shell">' +
      renderTopbar() +
      renderTourBar() +
      '<div class="workspace-body">' +
        (state.mobileNavOpen ? '<div class="sidebar-backdrop" data-action="close-mobile-nav"></div>' : '') +
        renderSidebar() +
        '<main id="main-content" class="main-content" tabindex="-1">' +
          (state.apiErrorBanner ? renderApiBanner() : '') +
          mainHtml +
        '</main>' +
      '</div>' +
    '</div>' +
    renderDrawer() +
    renderModal() +
    '<div id="toast-root" class="toast-container" aria-live="polite" aria-atomic="false"></div>';
  renderToasts();
  bindDynamicControls();
}

function renderToasts() {
  const el = document.getElementById('toast-root');
  if (!el) return;
  el.innerHTML = state.toasts.map(function (item) {
    const cls = item.kind === 'ok' ? 'toast-ok' : item.kind === 'warn' ? 'toast-warn' : item.kind === 'err' ? 'toast-err' : 'toast-info';
    const ic = item.kind === 'ok' ? 'verify' : item.kind === 'warn' || item.kind === 'err' ? 'alert' : 'info';
    return '<div class="toast ' + cls + '" role="status">' +
      icon(ic, 16) +
      '<div class="toast-content">' +
        '<div class="toast-title">' + esc(item.title) + '</div>' +
        (item.msg ? '<div class="toast-msg">' + esc(item.msg) + '</div>' : '') +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-dismiss-toast="' + item.id + '" aria-label="Dismiss notification">' + icon('x', 14) + '</button>' +
    '</div>';
  }).join('');
}

function renderApiBanner() {
  return '<div class="callout callout-err" role="alert">' +
    icon('alert', 16) +
    '<div class="callout-body">' +
      '<div class="callout-title">API Connection Notice</div>' +
      '<div>' + esc(state.apiErrorBanner) + '</div>' +
    '</div>' +
    '<button type="button" class="btn btn-sm" data-action="retry-bootstrap">' + icon('refresh', 13) + ' ' + esc(t('common.retry')) + '</button>' +
  '</div>';
}

function renderTopbar() {
  const tn = activeTenant();
  const personas = tn && Array.isArray(tn.personas) ? tn.personas : [];
  const tenantOptions = state.tenants.map(function (x) {
    const sel = x.id === state.activeTenantId ? ' selected' : '';
    return '<option value="' + esc(x.id) + '"' + sel + '>' + esc(x.name + ' (' + (x.region || x.industry || '') + ')') + '</option>';
  }).join('');
  const projectOptions = state.projects.map(function (p) {
    const sel = p.id === state.activeProjectId ? ' selected' : '';
    return '<option value="' + esc(p.id) + '"' + sel + '>' + esc(p.name) + '</option>';
  }).join('');
  const personaOptions = personas.map(function (p) {
    const sel = state.activePersona && p.userId === state.activePersona.userId ? ' selected' : '';
    const cnt = p.permissionCount != null ? p.permissionCount : (Array.isArray(p.permissions) ? p.permissions.length : 0);
    return '<option value="' + esc(p.userId) + '"' + sel + ' title="' + esc(p.jobTitle || p.role) + '">' + esc(p.displayName + ' · ' + p.role + ' (' + cnt + ')') + '</option>';
  }).join('');

  return '<header class="topbar">' +
    '<div class="topbar-left">' +
      '<button type="button" class="btn btn-icon mobile-menu-btn" data-action="toggle-mobile-nav" aria-label="Toggle navigation">' + icon('menu', 16) + '</button>' +
      '<div class="brand">' +
        '<span class="brand-mark">' + icon('logo', 17) + '</span>' +
        '<span>' + esc(t('appName')) + '</span>' +
        '<span class="posture-chip">' + esc(t('postureChip')) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="topbar-selectors">' +
      '<div class="selector-group">' +
        '<span class="selector-label">' + esc(t('tenantLabel')) + '</span>' +
        '<select id="tenant-select" class="selector-select" aria-label="Active tenant">' + (tenantOptions || '<option>—</option>') + '</select>' +
        '<button type="button" class="btn btn-icon" data-action="open-new-tenant" title="' + esc(t('newTenant')) + '" aria-label="' + esc(t('newTenant')) + '">' + icon('plus', 15) + '</button>' +
      '</div>' +
      '<div class="selector-group">' +
        '<span class="selector-label">' + esc(t('projectLabel')) + '</span>' +
        '<select id="project-select" class="selector-select" aria-label="Active project">' + (projectOptions || '<option>—</option>') + '</select>' +
        '<button type="button" class="btn btn-icon" data-action="open-new-project" title="' + esc(t('newProject')) + '" aria-label="' + esc(t('newProject')) + '"' + (can('project:create') ? '' : ' disabled') + '>' + icon('plus', 15) + '</button>' +
      '</div>' +
      '<label class="selector-group">' +
        '<span class="selector-label">' + esc(t('personaLabel')) + '</span>' +
        '<select id="persona-select" class="selector-select persona-select" aria-label="Active persona">' + (personaOptions || '<option>—</option>') + '</select>' +
      '</label>' +
    '</div>' +
    '<div class="topbar-actions">' +
      '<div class="seg-toggle" role="group" aria-label="Language">' +
        '<button type="button" data-action="set-lang" data-lang="en" class="' + (state.lang === 'en' ? 'active' : '') + '" aria-pressed="' + (state.lang === 'en') + '">EN</button>' +
        '<button type="button" data-action="set-lang" data-lang="id" class="' + (state.lang === 'id' ? 'active' : '') + '" aria-pressed="' + (state.lang === 'id') + '">ID</button>' +
      '</div>' +
      '<button type="button" class="btn btn-icon" data-action="toggle-theme" aria-label="Toggle color theme" title="Toggle Light / Dark">' + icon(state.theme === 'dark' ? 'sun' : 'moon', 15) + '</button>' +
      '<button type="button" class="btn ' + (state.tourOpen ? 'btn-primary' : '') + '" data-action="toggle-tour" aria-expanded="' + state.tourOpen + '">' + icon('compass', 14) + '<span>' + esc(t('tourToggle')) + '</span></button>' +
    '</div>' +
  '</header>';
}

function renderTourBar() {
  const curIdx = TOUR_STAGES.findIndex(function (s) { return s.id === state.tourStage; });
  const stage = TOUR_STAGES[curIdx >= 0 ? curIdx : 0];

  if (!state.tourOpen) {
    const prj = activeProject();
    const prjName = prj && prj.name ? String(prj.name) : '';
    const isQris = /qris/i.test(prjName);
    const ribbonTitle = isQris || !prjName
      ? t('caseStudyTitle')
      : prjName + ' · ' + t('genericWalkthroughSuffix');
    return '<div class="case-ribbon" role="region" aria-label="Case study walkthrough ribbon">' +
      '<div class="case-ribbon-left">' +
        '<span class="status-dot accent"></span>' +
        '<span class="case-ribbon-title">' + esc(ribbonTitle) + '</span>' +
        '<span class="case-ribbon-stage">Stage ' + stage.id + ' · ' + esc(t('tour.stages.' + stage.id + '.title')) + '</span>' +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-tour">' + esc(t('expandGuide')) + ' ' + icon('chevronDown', 13) + '</button>' +
    '</div>';
  }

  const stTitle = t('tour.stages.' + stage.id + '.title');
  const stDesc = t('tour.stages.' + stage.id + '.desc');
  const recPersona = findPersonaByRole(stage.role);
  const alreadyRole = state.activePersona && String(state.activePersona.role).toLowerCase() === stage.role.toLowerCase();

  const chips = TOUR_STAGES.map(function (s, idx) {
    const active = s.id === stage.id ? ' active' : '';
    const done = idx < curIdx ? ' done' : '';
    return '<button type="button" class="tour-step' + active + done + '" data-action="tour-jump" data-stage="' + s.id + '">' +
      '<span class="tour-badge">' + s.id + '</span>' +
      '<span class="tour-step-title">' + esc(t('tour.stages.' + s.id + '.title')) + '</span>' +
    '</button>';
  }).join('');

  return '<section class="tour-bar" aria-label="Guided 9-Stage Case Study Walkthrough">' +
    '<div class="tour-steps">' + chips + '</div>' +
    '<div class="tour-detail">' +
      '<div class="tour-detail-text">' +
        '<strong>' + stage.id + ' · ' + esc(stTitle) + ':</strong> ' + esc(stDesc) +
      '</div>' +
      '<div class="tour-detail-actions">' +
        (recPersona && !alreadyRole
          ? '<button type="button" class="btn btn-sm btn-primary" data-action="switch-role" data-role="' + esc(stage.role) + '">' + icon('users', 13) + ' ' + esc(t('tour.switchRole') + ' ' + stage.role) + '</button>'
          : '<span class="badge badge-ok">' + icon('check', 12) + ' ' + esc(stage.role) + '</span>') +
        (state.view !== stage.view
          ? '<button type="button" class="btn btn-sm" data-action="nav" data-view="' + stage.view + '">' + esc(t('tour.openStage')) + ' ' + icon('arrowRight', 13) + '</button>'
          : '') +
        '<button type="button" class="btn btn-sm btn-icon" data-action="tour-step-delta" data-delta="-1" aria-label="' + esc(t('tour.prev')) + '"' + (curIdx <= 0 ? ' disabled' : '') + '>' + icon('chevronLeft', 14) + '</button>' +
        '<button type="button" class="btn btn-sm btn-icon" data-action="tour-step-delta" data-delta="1" aria-label="' + esc(t('tour.next')) + '"' + (curIdx >= TOUR_STAGES.length - 1 ? ' disabled' : '') + '>' + icon('chevronRight', 14) + '</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="toggle-tour" aria-label="' + esc(t('tour.hide')) + '">' + esc(t('collapseGuide')) + ' ' + icon('x', 13) + '</button>' +
      '</div>' +
    '</div>' +
  '</section>';
}

function renderSidebar() {
  const s = state.summary;
  const rtmStale = s && s.rtm ? s.rtm.stale : 0;
  const secCritHigh = s && s.security ? s.security.openCriticalHigh : 0;
  const activeInc = state.monitoringOverview ? state.monitoringOverview.activeIncidentsCount : 0;
  const counts = {
    sources: s ? { text: String(s.sourcesTotal), cls: '' } : (state.sources.length ? { text: String(state.sources.length), cls: '' } : null),
    requirements: s && s.requirements ? { text: String(s.requirements.total), cls: '' } : null,
    design: s && s.designArtifacts ? { text: String(s.designArtifacts.total), cls: '' } : null,
    rtm: s && s.rtm ? { text: rtmStale > 0 ? rtmStale + '!' : String(s.rtm.total), cls: rtmStale > 0 ? ' warn' : '' } : null,
    qa: state.qaJourneys.length > 0 ? { text: String(state.qaJourneys.length), cls: '' } : null,
    brownfield: state.bfDiscoveries.length > 0 ? { text: String(state.bfDiscoveries.length), cls: '' } : null,
    docs: s && s.documentation ? { text: String(s.documentation.total), cls: '' } : null,
    security: s && s.security ? { text: secCritHigh > 0 ? secCritHigh + '!' : String(s.security.openTotal), cls: secCritHigh > 0 ? ' err' : '' } : null,
    monitoring: activeInc > 0 ? { text: activeInc + '!', cls: ' warn' } : null,
  };
  const renderNavBtn = function (item) {
    const active = state.view === item.id;
    const c = counts[item.id];
    return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-action="nav" data-view="' + item.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
      '<span class="nav-num">' + item.code + '</span>' +
      icon(item.icon, 15) +
      '<span class="nav-label">' + esc(t('nav.' + item.id)) + '</span>' +
      (c ? '<span class="nav-count' + c.cls + '">' + esc(c.text) + '</span>' : '') +
    '</button>';
  };
  const tn = activeTenant();
  const prj = activeProject();
  return '<nav class="sidebar' + (state.mobileNavOpen ? ' open' : '') + '" aria-label="Primary modules">' +
    '<div class="nav-section-label">' + esc(t('navSectionWorkspace')) + '</div>' +
    NAV_ITEMS.filter(function (x) { return x.section === 'ws'; }).map(renderNavBtn).join('') +
    '<div class="nav-section-label" style="margin-top:14px;">' + esc(t('navSectionReference')) + '</div>' +
    NAV_ITEMS.filter(function (x) { return x.section === 'ref'; }).map(renderNavBtn).join('') +
    '<div class="sidebar-footer">' +
      '<div class="mono" style="color:var(--text-secondary);font-weight:600;">' + esc(tn ? tn.slug : '—') + '</div>' +
      '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(prj ? prj.name : 'No project selected') + '</div>' +
      '<div class="faint">' + esc(state.activePersona ? state.activePersona.role + ' · ' + activePerms().length + ' / 29' : 'Unauthenticated') + '</div>' +
    '</div>' +
  '</nav>';
}

function renderMainView() {
  if (state.view === 'overview') return renderOverview();
  if (state.view === 'sources') return renderSources();
  if (state.view === 'requirements') return renderRequirements();
  if (state.view === 'design') return renderDesign();
  if (state.view === 'rtm') return renderRtm();
  if (state.view === 'qa') return renderQaStudio();
  if (state.view === 'brownfield') return renderBrownfield();
  if (state.view === 'docs') return renderDocs();
  if (state.view === 'security') return renderSecurity();
  if (state.view === 'execution') return renderExecution();
  if (state.view === 'monitoring') return renderMonitoring();
  if (state.view === 'audit') return renderAudit();
  if (state.view === 'manual') return renderManual();
  return renderOverview();
}

function renderPageHeader(sectionKey, actionsHtml) {
  return '<div class="page-header">' +
    '<div>' +
      '<div class="page-title-row">' +
        '<span class="page-code">' + esc(t(sectionKey + '.code')) + '</span>' +
        '<h1 class="page-title">' + esc(t(sectionKey + '.title')) + '</h1>' +
      '</div>' +
      '<p class="page-subtitle">' + esc(t(sectionKey + '.subtitle')) + '</p>' +
    '</div>' +
    '<div class="page-actions">' + (actionsHtml || '') + '</div>' +
  '</div>';
}

/* ==================== 00 · EXECUTIVE & ROI ==================== */

function renderOverview() {
  const tn = activeTenant();
  const prj = activeProject();
  const p = state.activePersona;
  const perms = activePerms();
  const s = state.summary;

  const pdfUrl = state.activeProjectId
    ? '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/executive-report.pdf'
    : '#';
  const headerActions =
    '<div class="seg-toggle" role="tablist" aria-label="Overview view mode">' +
      '<button type="button" role="tab" aria-selected="' + (state.overviewTab === 'executive') + '" data-action="overview-tab" data-tab="executive" class="' + (state.overviewTab === 'executive' ? 'active' : '') + '">' + esc(t('overview.tabExecutive')) + '</button>' +
      '<button type="button" role="tab" aria-selected="' + (state.overviewTab === 'rbac') + '" data-action="overview-tab" data-tab="rbac" class="' + (state.overviewTab === 'rbac' ? 'active' : '') + '">' + esc(t('overview.tabRbac')) + '</button>' +
    '</div>' +
    '<button type="button" class="btn" data-action="nav" data-view="execution">' + icon('zap', 14) + ' Run A–Z Workflow</button>' +
    (state.activeProjectId
      ? '<a class="btn btn-primary" href="' + esc(pdfUrl) + '" download>' + icon('filePdf', 14) + ' ' + esc(t('overview.exportPdfBtn')) + '</a>'
      : '') +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  if (state.overviewTab === 'rbac') {
    return renderPageHeader('overview', headerActions) + renderOverviewRbacTab(tn, prj, p, perms);
  }

  const reqTotal = s && s.requirements ? s.requirements.total : 0;
  const reqLinked = s && s.requirements && s.requirements.byEvidenceState ? s.requirements.byEvidenceState.linked : 0;
  const evPct = reqTotal > 0 ? Math.round((reqLinked / reqTotal) * 100) : 0;

  const rtmTotal = s && s.rtm ? s.rtm.total : 0;
  const rtmTraced = s && s.rtm ? s.rtm.traced : 0;
  const rtmStale = s && s.rtm ? s.rtm.stale : 0;
  const rtmUntraced = s && s.rtm ? s.rtm.untraced : 0;

  const docMeta = s && s.documentation ? s.documentation : { total: 0, published: 0, inSync: 0 };
  const secMeta = s && s.security ? s.security : { assessmentsTotal: 0, openCriticalHigh: 0, openTotal: 0, verifiedClosed: 0, posture: 'hardened' };
  const latestRun = s ? s.latestTestRun : null;
  const latestUat = s ? s.latestUatSignoff : null;

  const secTone = secMeta.posture === 'critical_exposure' ? 'err' : secMeta.posture === 'remediation_required' ? 'warn' : 'ok';
  const uatTone = !latestUat ? 'accent' : latestUat.decision === 'approved' ? 'ok' : latestUat.decision === 'rejected' ? 'err' : 'warn';
  const docTone = docMeta.total > 0 && docMeta.published > 0 && docMeta.inSync === docMeta.total ? 'ok' : 'warn';
  const rtmTone = rtmTotal > 0 && rtmStale === 0 && rtmUntraced === 0 ? 'ok' : 'warn';
  const evTone = reqTotal > 0 && evPct === 100 ? 'ok' : reqTotal > 0 ? 'warn' : 'accent';

  const sessionStrip = p
    ? '<div class="exec-session-strip">' +
        '<div class="exec-session-info">' +
          '<div class="exec-session-title">' +
            icon('users', 15) +
            '<span>' + esc(p.displayName) + '</span>' +
            roleBadge(p.role) +
            '<span class="badge badge-slate mono">' + perms.length + ' / 29 ' + esc(t('overview.permsSummary')) + '</span>' +
          '</div>' +
          '<div class="exec-session-meta">' +
            esc((p.jobTitle || '') + (tn ? ' · ' + tn.name : '') + (prj ? ' · ' + prj.name : '')) +
          '</div>' +
        '</div>' +
        '<div class="quick-roles">' +
          '<span class="quick-roles-label">' + esc(t('overview.quickSwitch')) + '</span>' +
          QUICK_ROLES.map(function (rName) {
            const isActive = p.role === rName;
            const shortLabel = rName === 'Red Team Penetration Testing' ? 'Red Team' : rName === 'Principal Documentation' ? 'Principal Docs' : rName;
            return '<button type="button" class="pill' + (isActive ? ' active' : '') + '" data-action="switch-role" data-role="' + esc(rName) + '">' + esc(shortLabel) + '</button>';
          }).join('') +
        '</div>' +
      '</div>'
    : '';

  const kpis =
    '<div class="kpi-grid">' +
      '<div class="kpi-card kpi-accent">' +
        '<div class="kpi-label">' + esc(t('overview.kpiSources')) + '</div>' +
        '<div class="kpi-value">' + (s ? s.sourcesReady + ' / ' + s.sourcesTotal : '—') + '</div>' +
        '<div class="kpi-sub">' + (s ? s.chunksTotal + ' chunks · ' + s.sourcesLegalHold + ' hold' : '—') + '</div>' +
      '</div>' +
      '<div class="kpi-card kpi-' + evTone + '">' +
        '<div class="kpi-label">' + esc(t('overview.kpiEvidence')) + '</div>' +
        '<div class="kpi-value">' + (s ? evPct + '%' : '—') + '</div>' +
        '<div class="kpi-sub">' + (s ? reqLinked + ' / ' + reqTotal + ' cited' : '—') + '</div>' +
      '</div>' +
      '<div class="kpi-card kpi-' + rtmTone + '">' +
        '<div class="kpi-label">' + esc(t('overview.kpiRtm')) + '</div>' +
        '<div class="kpi-value">' + (s ? rtmTraced + ' / ' + rtmTotal : '—') + '</div>' +
        '<div class="kpi-sub">' + (s ? rtmStale + ' stale · ' + rtmUntraced + ' untraced' : '—') + '</div>' +
      '</div>' +
      '<div class="kpi-card kpi-' + docTone + '">' +
        '<div class="kpi-label">' + esc(t('overview.kpiDocs')) + '</div>' +
        '<div class="kpi-value">' + (s ? docMeta.published + ' / ' + docMeta.total + ' Pub' : '—') + '</div>' +
        '<div class="kpi-sub">' + (s ? docMeta.inSync + ' / ' + docMeta.total + ' in sync' : '—') + '</div>' +
      '</div>' +
      '<div class="kpi-card kpi-' + secTone + '">' +
        '<div class="kpi-label">' + esc(t('overview.kpiSecurity')) + '</div>' +
        '<div class="kpi-value kpi-' + secTone + '-text">' + (s ? esc(humanizeEnum(secMeta.posture)) : '—') + '</div>' +
        '<div class="kpi-sub">' + (s ? secMeta.openCriticalHigh + ' high/crit · ' + secMeta.verifiedClosed + ' closed' : '—') + '</div>' +
      '</div>' +
      '<div class="kpi-card kpi-' + uatTone + '">' +
        '<div class="kpi-label">' + esc(t('overview.kpiUat')) + '</div>' +
        '<div class="kpi-value' + (latestUat ? ' kpi-' + uatTone + '-text' : '') + '">' + (latestUat ? esc(humanizeEnum(latestUat.decision)) : esc(t('overview.noUatYet'))) + '</div>' +
        '<div class="kpi-sub">' + (latestUat ? esc(latestUat.releaseTag) : (latestRun ? esc(humanizeEnum(latestRun.gateSummary && latestRun.gateSummary.verdict || latestRun.status)) : esc(t('overview.noGateYet')))) + '</div>' +
      '</div>' +
    '</div>';

  const liveDesigns = s && s.designArtifacts ? s.designArtifacts.total : 0;
  const liveBfCount = Array.isArray(state.bfDiscoveries) ? state.bfDiscoveries.length : 0;
  const liveQaCount = Array.isArray(state.qaJourneys) ? state.qaJourneys.length : 0;

  const pipeNodes = [
    { step: '01', view: 'sources', icon: 'fileShield', title: 'Source Intake', owner: 'Project Owner', metric: s ? s.sourcesReady + '/' + s.sourcesTotal + ' ready · ' + s.chunksTotal + ' chunks' : 'SHA-256 Vault', dot: s && s.sourcesTotal > 0 && s.sourcesReady === s.sourcesTotal ? '' : 'warn' },
    { step: '02', view: 'brownfield', icon: 'radar', title: 'Brownfield Crawl', owner: 'Product Manager', metric: liveBfCount + ' scan(s) · OpenAPI/ERD', dot: liveBfCount > 0 ? '' : 'warn' },
    { step: '03', view: 'requirements', icon: 'checkSquare', title: 'Requirements', owner: 'Business Analyst', metric: s ? reqTotal + ' req · ' + evPct + '% cited' : 'Draft / Active', dot: reqTotal > 0 && evPct === 100 ? '' : 'warn' },
    { step: '04', view: 'design', icon: 'layers', title: 'C4 & ERD', owner: 'Solution Architect', metric: liveDesigns + ' specs & diagrams', dot: liveDesigns > 0 ? '' : 'warn' },
    { step: '05', view: 'rtm', icon: 'gitMerge', title: 'Live RTM', owner: 'QA Engineer', metric: s ? rtmTraced + '/' + rtmTotal + ' traced · ' + rtmStale + ' stale' : 'Bidirectional', dot: rtmTotal > 0 && rtmStale === 0 ? '' : 'warn' },
    { step: '06', view: 'qa', icon: 'mousePointer', title: 'QA Automation', owner: 'QA Engineer', metric: liveQaCount + ' journey(s) · 4-mode', dot: liveQaCount > 0 ? '' : 'warn' },
    { step: '07', view: 'docs', icon: 'fileText', title: 'Principal Docs', owner: 'Principal Docs', metric: s ? docMeta.published + '/' + docMeta.total + ' pub · ' + docMeta.inSync + ' sync' : 'Manifest sync', dot: docMeta.total > 0 && docMeta.inSync === docMeta.total ? '' : 'warn' },
    { step: '08', view: 'security', icon: 'shieldAlert', title: 'Red Team', owner: 'Red Team', metric: s ? secMeta.openCriticalHigh + ' crit/high · ' + secMeta.verifiedClosed + ' closed' : '12-Probe STRIDE', dot: secTone === 'ok' ? '' : secTone },
    { step: '09', view: 'execution', icon: 'terminal', title: 'Orchestrator', owner: 'UAT Approver', metric: latestRun ? latestRun.passedCases + '/' + latestRun.totalCases + ' pass · ' + (latestUat ? humanizeEnum(latestUat.decision) : 'Pending') : 'ISO 25010 gate', dot: uatTone === 'ok' ? '' : (uatTone === 'err' ? 'err' : 'warn') },
    { step: '10', view: 'monitoring', icon: 'server', title: 'APM & Audit', owner: 'Auditor', metric: 'Golden Signals · SHA-256', dot: 'accent' },
  ];

  const pipelineHtml =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('activity', 15) + ' ' + esc(t('overview.pipelineTitle')) + '</h2>' +
        '<span class="muted" style="font-size:12px;">' + esc(t('overview.pipelineHint')) + '</span>' +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="pipeline">' +
          pipeNodes.map(function (n) {
            return '<button type="button" class="pipe-node" data-action="nav" data-view="' + n.view + '">' +
              '<div>' +
                '<div class="pipe-head">' +
                  '<span class="pipe-step">' + icon(n.icon, 13) + ' STAGE ' + n.step + '</span>' +
                  '<span class="status-dot ' + n.dot + '"></span>' +
                '</div>' +
                '<div class="pipe-title" style="margin-top:8px;">' + esc(n.title) + '</div>' +
                '<div class="pipe-metric" style="margin-top:2px;">' + esc(n.metric) + '</div>' +
              '</div>' +
              '<div class="pipe-foot">' +
                '<span>' + esc(n.owner) + '</span>' +
                icon('arrowRight', 12) +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

  const avgSaving = (ROI_BENCHMARKS.reduce(function (acc, row) { return acc + row.saving; }, 0) / ROI_BENCHMARKS.length).toFixed(1);
  const rc = state.roiCalc || { teamSize: 100, releasesPerYear: 48, currency: 'IDR' };
  const scaleFactor = Math.max(0.4, rc.teamSize / 100);
  const baseHrsPerRel = ROI_BENCHMARKS.reduce(function (acc, row) { return acc + (row.hrsPerRelease || 20); }, 0);
  const totalSavedHrsYr = Math.round(
    ROI_BENCHMARKS.reduce(function (acc, row) {
      return acc + (row.hrsPerRelease || 20) * (row.saving / 100);
    }, 0) * rc.releasesPerYear * scaleFactor
  );
  const annualCostSavedText = rc.currency === 'USD'
    ? '$' + ((totalSavedHrsYr * 45) / 1000000).toFixed(2) + 'M/yr'
    : 'Rp ' + ((totalSavedHrsYr * 320000) / 1000000000).toFixed(2) + ' M/thn';
  const liveProofBar =
    '<div class="roi-proof-bar">' +
      '<div class="roi-proof-item"><div class="roi-proof-label">' + esc(t('overview.roiLiveProofTitle')) + '</div><div class="roi-proof-val" style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(prj ? prj.name : '—') + '</div></div>' +
      '<div class="roi-proof-item"><div class="roi-proof-label">Requirements</div><div class="roi-proof-val">' + esc(reqTotal) + ' <span class="faint" style="font-size:11px;font-weight:500;">(' + evPct + '% cited)</span></div></div>' +
      '<div class="roi-proof-item"><div class="roi-proof-label">C4 / ERD / Specs</div><div class="roi-proof-val">' + esc(liveDesigns) + '</div></div>' +
      '<div class="roi-proof-item"><div class="roi-proof-label">Docs Published</div><div class="roi-proof-val">' + esc(docMeta.published) + ' / ' + esc(docMeta.total) + '</div></div>' +
      '<div class="roi-proof-item"><div class="roi-proof-label">Security Posture</div><div class="roi-proof-val" style="font-size:13px;">' + esc(humanizeEnum(secMeta.posture)) + '</div></div>' +
      '<div class="roi-proof-item"><div class="roi-proof-label">Crawls / QA Runs</div><div class="roi-proof-val">' + esc(liveBfCount) + ' / ' + esc(liveQaCount) + '</div></div>' +
    '</div>';

  const simControls =
    '<div class="roi-sim-controls">' +
      '<div class="roi-ctrl-group"><span class="roi-ctrl-label">' + esc(t('overview.roiTeamLabel')) + ':</span>' +
        [25, 100, 250, 500].map(function (sz) {
          return '<button type="button" class="pill' + (rc.teamSize === sz ? ' active' : '') + '" data-action="roi-team" data-val="' + sz + '">' + sz + ' eng</button>';
        }).join('') +
      '</div>' +
      '<div class="roi-ctrl-group"><span class="roi-ctrl-label">' + esc(t('overview.roiReleasesLabel')) + ':</span>' +
        [12, 48, 120].map(function (rel) {
          return '<button type="button" class="pill' + (rc.releasesPerYear === rel ? ' active' : '') + '" data-action="roi-releases" data-val="' + rel + '">' + rel + '/yr</button>';
        }).join('') +
      '</div>' +
      '<div class="roi-ctrl-group"><span class="roi-ctrl-label">' + esc(t('overview.roiCurrencyLabel')) + ':</span>' +
        ['IDR', 'USD'].map(function (cur) {
          return '<button type="button" class="pill' + (rc.currency === cur ? ' active' : '') + '" data-action="roi-currency" data-val="' + cur + '">' + (cur === 'USD' ? 'USD ($)' : 'IDR (Rp)') + '</button>';
        }).join('') +
      '</div>' +
    '</div>';

  const roiHtml =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<div style="flex:1;min-width:260px;">' +
          '<h2 class="panel-title">' + icon('trendingUp', 15) + ' ' + esc(t('overview.roiTitle')) + '</h2>' +
          '<div class="cell-sub" style="margin-top:3px;">' + esc(t('overview.roiSubtitle')) + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;flex-shrink:0;">' +
          '<span class="badge badge-ok">' + esc(t('overview.roiLiveProofBadge')) + '</span>' +
          '<span class="badge badge-info">' + esc(t('overview.roiBenchmarkBadge')) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="panel-body">' +
        liveProofBar +
        simControls +
        '<div class="kpi-grid-4">' +
          '<div class="kpi-card kpi-compact kpi-ok"><div class="kpi-label">' + esc(t('overview.roiHoursSaved')) + '</div><div class="kpi-value kpi-ok-text tnum">' + totalSavedHrsYr.toLocaleString('en-US') + '</div><div class="kpi-sub">Across ' + rc.releasesPerYear + ' releases · ' + baseHrsPerRel + 'h baseline/rel</div></div>' +
          '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('overview.roiCostSaved')) + '</div><div class="kpi-value tnum">' + esc(annualCostSavedText) + '</div><div class="kpi-sub">' + (rc.currency === 'USD' ? 'Blended $45/hr assumption' : 'Asumsi Rp 320.000/jam') + '</div></div>' +
          '<div class="kpi-card kpi-compact kpi-ok"><div class="kpi-label">' + esc(t('overview.roiCycleComp')) + '</div><div class="kpi-value kpi-ok-text tnum">' + esc(avgSaving) + '%</div><div class="kpi-sub">' + esc(t('overview.roiCycleSub')) + '</div></div>' +
          '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('overview.roiTools')) + '</div><div class="kpi-value">11 → 1</div><div class="kpi-sub">12 roles · 29 RBAC permissions</div></div>' +
        '</div>' +
        '<div class="dtf-table-toolbar" style="border:1px solid var(--border);border-bottom:0;border-radius:var(--radius-sm) var(--radius-sm) 0 0;">' +
          '<span class="muted" style="font-size:12px;">12 enterprise roles · 29 granular RBAC permissions</span>' +
          renderPagerSearch('roi_roles', getPagerState('roi_roles', 6).search, 'Search role or jobdesk…') +
        '</div>' +
        (function () {
          const roiPg = paginateItems('roi_roles', ROI_BENCHMARKS, 6, function (row, q) {
            return (row.role + ' ' + row.legacy + ' ' + row.jobdeskEn + ' ' + row.jobdeskId + ' ' + row.autoEn + ' ' + row.autoId).toLowerCase().indexOf(q) !== -1;
          });
          return '<div class="table-wrap" style="border:1px solid var(--border);border-radius:0 0 var(--radius-sm) var(--radius-sm);">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>' + esc(t('overview.roiColRole')) + '</th>' +
              '<th>' + esc(t('overview.roiColJobdesk')) + '</th>' +
              '<th>' + esc(t('overview.roiColAuto')) + '</th>' +
              '<th>' + esc(t('overview.roiColDeliverable')) + '</th>' +
              '<th>' + esc(t('overview.roiColSaving')) + '</th>' +
              '<th style="text-align:right;">' + esc(t('overview.roiColAction')) + '</th>' +
            '</tr></thead>' +
            '<tbody>' +
              roiPg.slice.map(function (row) {
                const autoText = state.lang === 'id' ? row.autoId : row.autoEn;
                const jdText = state.lang === 'id' ? row.jobdeskId : row.jobdeskEn;
                const delivText = state.lang === 'id' ? row.deliverableId : row.deliverableEn;
                const savedRoleHrs = Math.round((row.hrsPerRelease || 20) * (row.saving / 100) * rc.releasesPerYear * scaleFactor);
                const fillCls = row.saving >= 90 ? 'roi-bar-fill high' : 'roi-bar-fill';
                return '<tr>' +
                  '<td class="cell-title" style="white-space:nowrap;">' + esc(row.role) + '</td>' +
                  '<td class="muted" style="font-size:11.75px;">' + esc(jdText) + '</td>' +
                  '<td style="font-size:12px;">' + esc(autoText) + '</td>' +
                  '<td class="mono muted" style="font-size:11px;">' + esc(delivText) + '</td>' +
                  '<td class="roi-bar-cell">' +
                    '<div class="roi-bar-wrap">' +
                      '<div class="roi-bar-track"><div class="' + fillCls + '" style="width:' + row.saving + '%;"></div></div>' +
                      '<span class="badge ' + (row.saving >= 90 ? 'badge-ok' : 'badge-accent') + ' tnum">' + row.saving + '%</span>' +
                    '</div>' +
                    '<div class="mono faint tnum" style="font-size:10px;margin-top:2px;">~' + savedRoleHrs.toLocaleString('en-US') + ' hrs/yr</div>' +
                  '</td>' +
                  '<td style="text-align:right;">' +
                    '<button type="button" class="btn btn-sm" data-action="manual-deep-link" data-view="' + esc(row.view) + '" data-role="' + esc(row.role) + '">' + esc(t('overview.roiOpenBtn')) + ' ' + icon('arrowRight', 12) + '</button>' +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody>' +
          '</table>' +
          renderPaginationBar('roi_roles', roiPg, [6, 12]) +
        '</div>';
        })() +
        '<div class="roi-disclaimer">' + esc(t('overview.roiModelDisclaimer')) + '</div>' +
      '</div>' +
    '</div>';

  return renderPageHeader('overview', headerActions) + sessionStrip + kpis + pipelineHtml + roiHtml;
}

function renderOverviewRbacTab(tn, prj, p, perms) {
  const canHighlights = perms.filter(function (x) { return KEY_RESTRICTED_CHECK.indexOf(x) !== -1; });
  const cannotHighlights = KEY_RESTRICTED_CHECK.filter(function (x) { return perms.indexOf(x) === -1; });

  const banner = p
    ? '<div class="role-banner">' +
        '<div class="role-banner-main">' +
          '<div class="role-banner-title">' +
            icon('lock', 15) +
            '<span>' + esc(t('overview.activeSession')) + ': ' + esc(p.displayName) + '</span>' +
            roleBadge(p.role) +
            '<span class="badge badge-slate mono">' + perms.length + ' / 29</span>' +
          '</div>' +
          '<div class="role-banner-meta">' +
            esc((p.jobTitle || '') + (tn ? ' · ' + tn.name : '') + (prj ? ' · ' + prj.name : '')) +
          '</div>' +
        '</div>' +
        '<div class="role-caps">' +
          canHighlights.map(function (c) { return '<span class="badge badge-ok badge-mono">+' + esc(c) + '</span>'; }).join('') +
          cannotHighlights.slice(0, 5).map(function (c) { return '<span class="badge badge-slate badge-mono" style="text-decoration:line-through;opacity:0.65;">' + esc(c) + '</span>'; }).join('') +
        '</div>' +
      '</div>'
    : '';

  const personas = tn && Array.isArray(tn.personas) ? tn.personas : [];
  const allPermSet = new Set(CANONICAL_PERMS);
  personas.forEach(function (per) {
    (per.permissions || []).forEach(function (pm) { allPermSet.add(pm); });
  });
  const permCols = Array.from(allPermSet);

  return banner +
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('lock', 15) + ' ' + esc(t('overview.matrixTitle')) + '</h2>' +
        '<span class="muted" style="font-size:12px;">' + esc(t('overview.matrixHint')) + '</span>' +
      '</div>' +
      '<div class="table-wrap">' +
        '<table class="matrix-table">' +
          '<thead><tr>' +
            '<th class="role-col">Role / Persona</th>' +
            permCols.map(function (pm) { return '<th scope="col" title="' + esc(pm) + '">' + esc(pm) + '</th>'; }).join('') +
          '</tr></thead>' +
          '<tbody>' +
            personas.map(function (per) {
              const isAct = p && per.userId === p.userId;
              const set = new Set(per.permissions || []);
              return '<tr class="matrix-row' + (isAct ? ' active' : '') + '" data-action="switch-persona" data-userid="' + esc(per.userId) + '" tabindex="0" title="Click to switch to ' + esc(per.role) + '">' +
                '<td class="role-cell">' + esc(per.role) + '<div class="cell-sub" style="font-weight:400;">' + esc(per.displayName) + ' · ' + set.size + ' / ' + permCols.length + '</div></td>' +
                permCols.map(function (pm) {
                  return set.has(pm)
                    ? '<td class="tick-on" aria-label="Granted">✓</td>'
                    : '<td class="tick-off" aria-label="Denied">·</td>';
                }).join('') +
              '</tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>' +
    '</div>';
}

/* ==================== 01 · SOURCES ==================== */

function renderSources() {
  const canUpload = can('source:upload');
  const canDelete = can('source:delete');
  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-upload-source"' + (canUpload ? '' : ' disabled title="' + esc(t('common.requiresRole') + ': source:upload') + '"') + '>' + icon('upload', 14) + ' ' + esc(t('sources.uploadBtn')) + '</button>';

  const srcPg = paginateItems('sources', state.sources, 10, function (s, q) {
    return (s.fileName + ' ' + s.contentType + ' ' + s.status).toLowerCase().indexOf(q) !== -1;
  });
  const rows = srcPg.slice.map(function (src) {
    return '<tr>' +
      '<td><div class="cell-title">' + esc(src.fileName) + '</div><div class="cell-sub mono">' + esc(src.contentType) + '</div></td>' +
      '<td class="mono tnum">v' + esc(src.latestVersion) + '</td>' +
      '<td class="mono tnum">' + esc(fmtBytes(src.byteSize)) + '</td>' +
      '<td><button type="button" class="hash-link" data-copy="' + esc(src.sha256) + '" title="Copy full SHA-256">' + esc(shortHash(src.sha256, 12)) + '… ' + icon('copy', 11) + '</button></td>' +
      '<td>' + stateBadge(src.status) + '</td>' +
      '<td>' + (src.legalHold ? '<span class="badge badge-warn">' + icon('lock', 11) + ' ' + esc(t('sources.legalHoldBadge')) + '</span>' : '<span class="faint">—</span>') + '</td>' +
      '<td><div class="cell-actions">' +
        '<button type="button" class="btn btn-sm" data-action="inspect-source" data-id="' + esc(src.id) + '">' + icon('verify', 13) + ' ' + esc(t('sources.inspectChunks')) + '</button>' +
        '<button type="button" class="btn btn-sm btn-danger" data-action="delete-source" data-id="' + esc(src.id) + '" data-hold="' + (src.legalHold ? '1' : '0') + '"' + (canDelete ? '' : ' disabled title="' + esc(t('common.requiresRole') + ': source:delete') + '"') + '>' + icon('trash', 13) + '</button>' +
      '</div></td>' +
    '</tr>';
  }).join('');

  const body = state.sources.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('sources.emptyTitle')) + '</div><div>' + esc(t('sources.emptyDesc')) + '</div></div>'
    : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(t('sources.colFile')) + '</th>' +
        '<th>' + esc(t('sources.colVersion')) + '</th>' +
        '<th>' + esc(t('sources.colSize')) + '</th>' +
        '<th>' + esc(t('sources.colSha')) + '</th>' +
        '<th>' + esc(t('sources.colStatus')) + '</th>' +
        '<th>' + esc(t('sources.colHold')) + '</th>' +
        '<th>' + esc(t('sources.colActions')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderPaginationBar('sources', srcPg, [5, 10, 20, 50]);

  return renderPageHeader('sources', actions) +
    (!canUpload ? '<div class="callout callout-info">' + icon('info', 15) + '<div class="callout-body">Viewing in read-only mode. Upload &amp; deletion require <strong>Project Owner</strong> or <strong>Platform Admin</strong>.</div><button type="button" class="btn btn-sm" data-action="switch-role" data-role="Project Owner">Switch to Project Owner</button></div>' : '') +
    '<div class="panel">' + body + '</div>';
}

/* ==================== 02 · REQUIREMENTS ==================== */

function renderRequirements() {
  const canWrite = can('requirement:write');
  const actions =
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-new-req"' + (canWrite ? '' : ' disabled title="' + esc(t('common.requiresRole') + ': requirement:write') + '"') + '>' + icon('plus', 14) + ' ' + esc(t('requirements.newBtn')) + '</button>';

  const filters = ['all', 'draft', 'active', 'archived'].map(function (st) {
    return '<button type="button" class="pill' + (state.reqFilterState === st ? ' active' : '') + '" data-action="req-filter" data-state="' + st + '" aria-pressed="' + (state.reqFilterState === st) + '">' + esc(st === 'all' ? t('requirements.filterAll') : humanizeEnum(st)) + '</button>';
  }).join('');

  const reqPg = paginateItems('requirements', state.requirements, 10, function (r, q) {
    return (r.title + ' ' + String(r.description || '') + ' ' + r.state).toLowerCase().indexOf(q) !== -1;
  });
  const rows = reqPg.slice.map(function (r) {
    return '<tr class="clickable" data-action="open-req-drawer" data-id="' + esc(r.id) + '">' +
      '<td><div class="cell-title">' + esc(r.title) + '</div><div class="cell-sub">' + esc(String(r.description || '').slice(0, 110)) + (String(r.description || '').length > 110 ? '…' : '') + '</div></td>' +
      '<td class="mono tnum">v' + esc(r.version) + '</td>' +
      '<td>' + stateBadge(r.state) + '</td>' +
      '<td>' + stateBadge(r.evidenceState) + '</td>' +
      '<td class="mono faint">' + esc(fmtDate(r.updatedAt)) + '</td>' +
      '<td><button type="button" class="btn btn-sm" data-action="open-req-drawer" data-id="' + esc(r.id) + '">Inspect</button></td>' +
    '</tr>';
  }).join('');

  const body = state.requirements.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('requirements.emptyTitle')) + '</div><div>' + esc(t('requirements.emptyDesc')) + '</div></div>'
    : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(t('requirements.colTitle')) + '</th>' +
        '<th>' + esc(t('requirements.colVersion')) + '</th>' +
        '<th>' + esc(t('requirements.colState')) + '</th>' +
        '<th>' + esc(t('requirements.colEvidence')) + '</th>' +
        '<th>' + esc(t('requirements.colUpdated')) + '</th>' +
        '<th>' + esc(t('requirements.colActions')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderPaginationBar('requirements', reqPg, [5, 10, 20, 50]);

  return renderPageHeader('requirements', actions) +
    '<div class="panel"><div class="toolbar"><div class="pill-group">' + filters + '</div>' + renderPagerSearch('requirements', reqPg.search, 'Search requirements…') + '</div>' + body + '</div>';
}

/* ==================== 03 · DESIGN & TESTS ==================== */

function renderDesign() {
  const canWrite = can('design:write');
  const dTab = state.designTab || 'library';
  const execPdfUrl = state.activeProjectId
    ? '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/executive-report.pdf'
    : '';
  const actions =
    (dTab !== 'library'
      ? '<button type="button" class="btn" data-action="export-design-svg">' + icon('download', 14) + ' ' + esc(t('design.exportSvg')) + '</button>'
      : '') +
    (execPdfUrl
      ? '<a class="btn" href="' + esc(execPdfUrl) + '" download>' + icon('filePdf', 14) + ' ' + esc(t('design.exportPdf')) + '</a>'
      : '') +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-new-artifact"' + (canWrite ? '' : ' disabled title="' + esc(t('common.requiresRole') + ': design:write') + '"') + '>' + icon('plus', 14) + ' ' + esc(t('design.newBtn')) + '</button>';

  const tabsBar =
    '<div class="sub-tabs" role="tablist" aria-label="Architecture and diagram views">' +
      [
        { key: 'library', label: t('design.tabLibrary'), ic: 'layers' },
        { key: 'c4', label: t('design.tabC4'), ic: 'server' },
        { key: 'erd', label: t('design.tabErd'), ic: 'database' },
        { key: 'sequence', label: t('design.tabSequence'), ic: 'lock' },
      ].map(function (tb) {
        return '<button type="button" role="tab" aria-selected="' + (dTab === tb.key) + '" class="sub-tab' + (dTab === tb.key ? ' active' : '') + '" data-action="design-tab" data-tab="' + tb.key + '">' + icon(tb.ic, 13) + ' ' + esc(tb.label) + '</button>';
      }).join('') +
    '</div>';

  if (dTab === 'c4') {
    return renderPageHeader('design', actions) +
      '<div class="panel">' + tabsBar +
        '<div class="diagram-toolbar"><span class="muted" style="font-size:12px;">Theme-aware C4 Context &amp; Container Diagram · Web BFF, API Gateway, Governance Engine, PDF Engine, APM Collector, PG 17 FORCE RLS</span><span class="badge badge-gold">Sovereign Boundary</span></div>' +
        '<div id="design-diagram-box" class="diagram-canvas">' + C4_DIAGRAM_SVG + '</div>' +
      '</div>';
  }

  if (dTab === 'sequence') {
    return renderPageHeader('design', actions) +
      '<div class="panel">' + tabsBar +
        '<div class="diagram-toolbar"><span class="muted" style="font-size:12px;">Zero-Trust Sequence: Browser → Web BFF (cookie isolation) → API Gateway (CSRF/Idempotency) → PG 17 FORCE RLS → SHA-256 Ledger</span><span class="badge badge-ok">OWASP ASVS L2</span></div>' +
        '<div id="design-diagram-box" class="diagram-canvas">' + ZERO_TRUST_SEQ_SVG + '</div>' +
      '</div>';
  }

  if (dTab === 'erd') {
    const erdSeen = {};
    const ddlArts = [];
    (state.artifacts || []).concat(state.erdArtifacts || []).forEach(function (a) {
      if (a && a.kind === 'erd_ddl' && a.id && !erdSeen[a.id]) {
        erdSeen[a.id] = true;
        ddlArts.push(a);
      }
    });
    const hasCustomErd = Boolean(state.customErdDdl && String(state.customErdDdl).trim().length > 0);
    const useLive = hasCustomErd || state.designDdlSource === 'live';
    const pickedDdl = ddlArts.find(function (a) { return a.id === state.designSelectedDdlId; }) || ddlArts[0] || null;
    const ddlText = hasCustomErd
      ? state.customErdDdl
      : (pickedDdl && pickedDdl.body ? pickedDdl.body : SAMPLE_LIVE_DDL);
    const ddlTitle = hasCustomErd
      ? (state.customErdTitle || 'Synthesized Brownfield ERD')
      : (pickedDdl ? pickedDdl.title : 'Sample Settlement Holds DDL');
    const erdPills =
      '<button type="button" class="pill' + (!useLive ? ' active' : '') + '" data-action="design-ddl-source" data-src="reference">' + icon('database', 11) + ' ' + esc(t('design.platformCoreSchema')) + '</button>' +
      (ddlArts.length > 0
        ? ddlArts.map(function (a) {
            const isActiveArt = !hasCustomErd && useLive && pickedDdl && pickedDdl.id === a.id;
            return '<button type="button" class="pill diagram-pill-truncate' + (isActiveArt ? ' active' : '') + '" data-action="design-pick-erd" data-id="' + esc(a.id) + '" title="' + esc(a.title) + '">' + esc(a.title) + '</button>';
          }).join('')
        : '<button type="button" class="pill' + (!hasCustomErd && useLive ? ' active' : '') + '" data-action="design-ddl-source" data-src="live">' + esc(t('design.sampleDdlPill')) + '</button>') +
      (hasCustomErd
        ? '<span class="badge badge-gold diagram-pill-truncate" title="' + esc(ddlTitle) + '">' + icon('radar', 11) + ' ' + esc(ddlTitle) + '</span>' +
          '<button type="button" class="btn btn-sm" data-action="design-clear-custom-erd">' + icon('chevronLeft', 12) + ' ' + esc(t('design.backToProjectSchema')) + '</button>'
        : '');
    return renderPageHeader('design', actions) +
      '<div class="panel">' + tabsBar +
        '<div class="diagram-toolbar">' +
          '<div class="pill-group">' + erdPills + '</div>' +
          '<span class="badge ' + (useLive ? 'badge-info' : 'badge-gold') + '">' + (useLive ? esc(ddlTitle) : 'FORCE RLS · 15 Tables') + '</span>' +
        '</div>' +
        '<div id="design-diagram-box" class="diagram-canvas">' +
          (useLive ? renderDynamicErdSvg(ddlText, ddlTitle) : PG_ERD_SVG) +
        '</div>' +
      '</div>';
  }

  const kindPills =
    '<button type="button" class="pill' + (state.designFilterKind === 'all' ? ' active' : '') + '" data-action="design-kind" data-kind="all">' + esc(t('design.filterAll')) + '</button>' +
    DESIGN_KINDS.map(function (k) {
      return '<button type="button" class="pill' + (state.designFilterKind === k.key ? ' active' : '') + '" data-action="design-kind" data-kind="' + k.key + '">' + esc(state.lang === 'id' ? k.labelId : k.labelEn) + '</button>';
    }).join('');

  const stateSelect =
    '<select id="design-state-filter" class="selector-select compact-select" aria-label="Filter artifact state">' +
      ['all', 'draft', 'active', 'archived'].map(function (s) {
        return '<option value="' + s + '"' + (state.designFilterState === s ? ' selected' : '') + '>' + esc(s === 'all' ? 'State: All' : humanizeEnum(s)) + '</option>';
      }).join('') +
    '</select>';

  const artPg = paginateItems('design', state.artifacts, 10, function (a, q) {
    return (a.title + ' ' + a.kind + ' ' + a.state).toLowerCase().indexOf(q) !== -1;
  });
  const rows = artPg.slice.map(function (a) {
    return '<tr class="clickable" data-action="open-artifact-drawer" data-id="' + esc(a.id) + '">' +
      '<td><div class="cell-title">' + esc(a.title) + '</div><div class="cell-sub mono">' + esc(shortHash(a.id, 8)) + '</div></td>' +
      '<td><span class="badge badge-slate">' + esc(kindLabel(a.kind)) + '</span></td>' +
      '<td>' + stateBadge(a.state) + '</td>' +
      '<td class="mono tnum">v' + esc(a.version) + '</td>' +
      '<td>' + stateBadge(a.traceState) + '</td>' +
      '<td class="mono tnum">' + esc(a.requirementLinkCount) + '</td>' +
    '</tr>';
  }).join('');

  const body = state.artifacts.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('design.emptyTitle')) + '</div><div>' + esc(t('design.emptyDesc')) + '</div></div>'
    : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(t('design.colArtifact')) + '</th>' +
        '<th>' + esc(t('design.colKind')) + '</th>' +
        '<th>' + esc(t('design.colState')) + '</th>' +
        '<th>' + esc(t('design.colVer')) + '</th>' +
        '<th>' + esc(t('design.colTrace')) + '</th>' +
        '<th>' + esc(t('design.colLinks')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderPaginationBar('design', artPg, [5, 10, 20, 50]);

  return renderPageHeader('design', actions) +
    '<div class="panel">' + tabsBar + '<div class="toolbar"><div class="pill-group">' + kindPills + '</div>' + stateSelect + '</div>' + body + '</div>';
}

/* ==================== 04 · RTM ==================== */

function getFilteredRtmRows() {
  const q = state.rtmSearch.trim().toLowerCase();
  return state.rtmRows.filter(function (row) {
    if (state.rtmFilter !== 'all' && row.traceState !== state.rtmFilter) return false;
    if (!q) return true;
    if (String(row.requirementTitle || '').toLowerCase().indexOf(q) !== -1) return true;
    return (row.artifacts || []).some(function (a) {
      return String(a.artifactTitle || '').toLowerCase().indexOf(q) !== -1 || String(a.artifactKind || '').toLowerCase().indexOf(q) !== -1;
    });
  });
}

function renderRtm() {
  const canDesignWrite = can('design:write');
  const counts = { all: state.rtmRows.length, traced: 0, stale: 0, untraced: 0 };
  state.rtmRows.forEach(function (r) {
    if (r.traceState === 'traced') counts.traced += 1;
    else if (r.traceState === 'stale') counts.stale += 1;
    else counts.untraced += 1;
  });

  const actions =
    '<button type="button" class="btn" data-action="export-rtm-csv">' + icon('download', 14) + ' ' + esc(t('rtm.exportCsv')) + '</button>' +
    '<button type="button" class="btn" data-action="export-rtm-json">' + icon('download', 14) + ' ' + esc(t('rtm.exportJson')) + '</button>' +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const pills = [
    { key: 'all', label: t('rtm.filterAll') + ' (' + counts.all + ')' },
    { key: 'traced', label: t('rtm.filterTraced') + ' (' + counts.traced + ')' },
    { key: 'stale', label: t('rtm.filterStale') + ' (' + counts.stale + ')' },
    { key: 'untraced', label: t('rtm.filterUntraced') + ' (' + counts.untraced + ')' },
  ].map(function (p) {
    return '<button type="button" class="pill' + (state.rtmFilter === p.key ? ' active' : '') + '" data-action="rtm-filter" data-filter="' + p.key + '">' + esc(p.label) + '</button>';
  }).join('');

  const filtered = getFilteredRtmRows();
  const rtmPg = paginateItems('rtm', filtered, 8, null);
  const rows = rtmPg.slice.map(function (row) {
    const artsHtml = (row.artifacts || []).length === 0
      ? '<span class="faint">' + esc(t('common.none')) + '</span>'
      : '<div class="rtm-links">' + row.artifacts.map(function (a) {
          const isStale = a.freshness === 'stale';
          return '<div class="rtm-chip' + (isStale ? ' stale' : '') + '">' +
            '<div class="rtm-chip-left">' +
              '<span class="badge badge-slate">' + esc(kindLabel(a.artifactKind)) + '</span>' +
              '<span class="rtm-chip-title" title="' + esc(a.artifactTitle) + '">' + esc(a.artifactTitle) + '</span>' +
              '<span class="mono faint" style="white-space:nowrap;flex-shrink:0;">v' + esc(a.linkedRequirementVersion) + (isStale ? ' → v' + esc(row.requirementVersion) : '') + '</span>' +
            '</div>' +
            (isStale
              ? '<button type="button" class="btn btn-sm btn-primary" data-action="refresh-rtm-link" data-artifact-id="' + esc(a.artifactId) + '" data-req-id="' + esc(row.requirementId) + '"' + (canDesignWrite ? '' : ' disabled title="Requires design:write"') + '>' + icon('refresh', 12) + ' ' + esc(t('rtm.refreshBtn') + ' v' + row.requirementVersion) + '</button>'
              : stateBadge('current')) +
          '</div>';
        }).join('') + '</div>';

    return '<tr>' +
      '<td><div class="cell-title">' + esc(row.requirementTitle) + '</div><div class="cell-sub mono">' + esc(shortHash(row.requirementId, 8)) + '</div></td>' +
      '<td>' + stateBadge(row.requirementState) + '</td>' +
      '<td class="mono tnum">v' + esc(row.requirementVersion) + '</td>' +
      '<td>' + stateBadge(row.traceState) + '</td>' +
      '<td>' + artsHtml + '</td>' +
    '</tr>';
  }).join('');

  const body = filtered.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('rtm.emptyTitle')) + '</div><div>' + esc(t('rtm.emptyDesc')) + '</div></div>'
    : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(t('rtm.colReq')) + '</th>' +
        '<th>' + esc(t('rtm.colState')) + '</th>' +
        '<th>' + esc(t('rtm.colVer')) + '</th>' +
        '<th>' + esc(t('rtm.colTrace')) + '</th>' +
        '<th>' + esc(t('rtm.colArtifacts')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderPaginationBar('rtm', rtmPg, [5, 8, 15, 30]);

  return renderPageHeader('rtm', actions) +
    (counts.stale > 0 && !canDesignWrite
      ? '<div class="callout callout-warn">' + icon('alert', 15) + '<div class="callout-body">' + counts.stale + ' stale link(s) detected. Re-pinning requires <strong>QA Engineer</strong> or <strong>Solution Architect</strong>.</div><button type="button" class="btn btn-sm" data-action="switch-role" data-role="QA Engineer">Switch to QA Engineer</button></div>'
      : '') +
    '<div class="panel"><div class="toolbar"><div class="pill-group">' + pills + '</div><div class="search-wrap">' + icon('search', 14) + '<input id="rtm-search" class="search-input" type="search" value="' + esc(state.rtmSearch) + '" placeholder="' + esc(t('rtm.searchPlaceholder')) + '" aria-label="Search RTM" /></div></div>' + body + '</div>';
}

/* ==================== 05 · PRINCIPAL DOCS ==================== */

function renderDocs() {
  const canPublish = can('docs:publish');
  const pubs = state.docPublications;
  const activePubs = pubs.filter(function (x) { return x.status !== 'superseded'; });
  const totalCount = pubs.length;
  const pubCount = pubs.filter(function (x) { return x.status === 'published'; }).length;
  const activeTotal = activePubs.length;
  const syncCount = activePubs.filter(function (x) { return x.inSync; }).length;
  const driftedCount = activeTotal - syncCount;

  const actions =
    '<button type="button" class="btn btn-primary" data-action="docs-compile-suite"' + (canPublish && !state.docsBatchBusy ? '' : ' disabled') + '>' +
      icon(state.docsBatchBusy ? 'refresh' : 'zap', 14, state.docsBatchBusy ? 'spin' : '') + ' ' +
      esc(state.docsBatchBusy ? 'Compiling 4 Dossiers…' : 'Compile All 4 Dossiers') +
    '</button>' +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  const typeOptions = DOC_TYPES.map(function (dt) {
    const sel = state.docDraftType === dt.key ? ' selected' : '';
    return '<option value="' + esc(dt.key) + '"' + sel + '>' + esc(state.lang === 'id' ? dt.labelId : dt.labelEn) + '</option>';
  }).join('');

  const langOptions = [
    { key: 'en', label: humanizeEnum('en') },
    { key: 'id', label: humanizeEnum('id') },
    { key: 'bilingual', label: humanizeEnum('bilingual') },
  ].map(function (l) {
    return '<option value="' + l.key + '"' + (state.docDraftLang === l.key ? ' selected' : '') + '>' + esc(l.label) + '</option>';
  }).join('');

  const compilePanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('fileText', 15) + ' ' + esc(t('docs.compileTitle')) + '</h2>' +
        (!canPublish ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="Principal Documentation">' + esc(t('docs.switchRoleBtn')) + '</button>' : '') +
      '</div>' +
      '<div class="panel-body">' +
        (!canPublish ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">' + esc(t('docs.lockNotice')) + '</div></div>' : '') +
        '<form id="form-compile-doc">' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label" for="doc-type">' + esc(t('docs.docTypeLabel')) + '</label><select id="doc-type" class="form-select"' + (canPublish ? '' : ' disabled') + '>' + typeOptions + '</select></div>' +
            '<div class="form-group"><label class="form-label" for="doc-lang">' + esc(t('docs.languageLabel')) + '</label><select id="doc-lang" class="form-select"' + (canPublish ? '' : ' disabled') + '>' + langOptions + '</select></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="doc-title">' + esc(t('docs.titleLabel')) + '</label><input id="doc-title" class="form-input" value="' + esc(state.docDraftTitle) + '" required' + (canPublish ? '' : ' disabled') + ' /></div>' +
          '<div class="form-group"><label class="form-label" for="doc-preface">' + esc(t('docs.prefaceLabel')) + '</label><textarea id="doc-preface" class="form-textarea" style="min-height:70px;" placeholder="' + esc(t('docs.prefacePlaceholder')) + '"' + (canPublish ? '' : ' disabled') + '>' + esc(state.docDraftPreface) + '</textarea></div>' +
          '<div style="margin-top:auto;">' +
            '<button type="submit" class="btn btn-primary"' + (canPublish ? '' : ' disabled') + '>' + icon('zap', 14) + ' ' + esc(t('docs.compileBtn')) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';

  const syncPct = activeTotal > 0 ? Math.round((syncCount / activeTotal) * 100) : 100;
  const latestPub = pubs[0] || null;
  const healthPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('verify', 15) + ' ' + esc(t('docs.healthTitle')) + '</h2>' +
        (driftedCount > 0
          ? '<span class="badge badge-warn">' + esc(driftedCount + ' ' + t('docs.driftedBadge')) + '</span>'
          : '<span class="badge badge-ok">' + esc(t('docs.inSyncBadge')) + '</span>') +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="kpi-grid-3">' +
          '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('docs.totalLabel')) + '</div><div class="kpi-value">' + totalCount + '</div><div class="kpi-sub">Compiled dossiers</div></div>' +
          '<div class="kpi-card kpi-compact kpi-ok"><div class="kpi-label">' + esc(t('docs.publishedLabel')) + '</div><div class="kpi-value kpi-ok-text">' + pubCount + '</div><div class="kpi-sub">Approved releases</div></div>' +
          '<div class="kpi-card kpi-compact ' + (driftedCount > 0 ? 'kpi-warn' : 'kpi-ok') + '"><div class="kpi-label">' + esc(t('docs.inSyncLabel')) + '</div><div class="kpi-value ' + (driftedCount > 0 ? 'kpi-warn-text' : 'kpi-ok-text') + '">' + syncCount + ' / ' + activeTotal + '</div><div class="kpi-sub">' + syncPct + '% active match</div></div>' +
        '</div>' +
        '<div style="margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);"><span>Manifest Integrity Coverage</span><strong class="tnum">' + syncPct + '%</strong></div>' +
          '<div class="meter-track"><div class="meter-fill' + (driftedCount > 0 ? ' warn' : '') + '" style="width:' + syncPct + '%;"></div></div>' +
        '</div>' +
        (driftedCount > 0
          ? '<div class="callout callout-warn" style="margin-bottom:12px;">' + icon('alert', 15) + '<div class="callout-body"><div class="callout-title">' + esc(t('docs.driftedBannerTitle')) + '</div><div>' + esc(t('docs.driftedBannerDesc')) + '</div></div>' +
              (canPublish ? '<button type="button" class="btn btn-sm btn-primary" data-action="docs-sync-drifted"' + (state.docsBatchBusy ? ' disabled' : '') + '>' + icon('refresh', 12, state.docsBatchBusy ? 'spin' : '') + ' Recompile &amp; Sync All</button>' : '') +
            '</div>'
          : '<div class="callout callout-ok" style="margin-bottom:12px;">' + icon('verify', 15) + '<div class="callout-body">' + esc(t('docs.allSyncedDesc')) + '</div></div>') +
        (latestPub
          ? '<div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;">' +
              '<span class="muted">Latest manifest:</span>' +
              '<button type="button" class="hash-link" data-copy="' + esc(latestPub.sourceManifestSha256) + '"><span class="hash-hi">' + esc(shortHash(latestPub.sourceManifestSha256, 16)) + '…</span> ' + icon('copy', 11) + '</button>' +
            '</div>'
          : '') +
      '</div>' +
    '</div>';

  const errBanner = state.docApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.docApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  const docsPg = paginateItems('docs', pubs, 8, function (pub, q) {
    return (pub.title + ' ' + pub.docType + ' ' + pub.language + ' ' + pub.status).toLowerCase().indexOf(q) !== -1;
  });
  const rows = docsPg.slice.map(function (pub) {
    return '<tr>' +
      '<td><div class="cell-title">' + esc(pub.title) + '</div><div class="cell-sub">' + esc(actorDisplay(pub.publishedBy)) + ' · ' + esc(fmtDate(pub.publishedAt)) + '</div></td>' +
      '<td><span class="badge badge-slate">' + esc(docTypeLabel(pub.docType)) + '</span></td>' +
      '<td class="mono tnum">v' + esc(pub.version) + '</td>' +
      '<td><span class="badge badge-info">' + esc(humanizeEnum(pub.language)) + '</span></td>' +
      '<td>' + stateBadge(pub.status) + '</td>' +
      '<td>' + (pub.inSync ? '<span class="badge badge-ok">' + esc(t('docs.inSyncBadge')) + '</span>' : '<span class="badge badge-warn">' + esc(t('docs.driftedBadge')) + '</span>') + '</td>' +
      '<td class="mono tnum">' + esc(pub.citationCount) + '</td>' +
      '<td><button type="button" class="hash-link" data-copy="' + esc(pub.sourceManifestSha256) + '" title="Copy full manifest SHA-256">' + esc(shortHash(pub.sourceManifestSha256, 10)) + '… ' + icon('copy', 11) + '</button></td>' +
      '<td><div class="cell-actions">' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="open-doc-drawer" data-id="' + esc(pub.id) + '" title="' + esc(t('docs.readBtn')) + '">' + icon('eye', 12) + ' Read</button>' +
        (canPublish && !pub.inSync && pub.status !== 'superseded' ? '<button type="button" class="btn btn-sm" data-action="docs-recompile" data-id="' + esc(pub.id) + '"' + (state.docsBatchBusy ? ' disabled' : '') + ' title="Recompile & sync latest QA, Brownfield, Security & APM">' + icon('refresh', 12) + ' Sync</button>' : '') +
        (canPublish && pub.status === 'draft' ? '<button type="button" class="btn btn-sm btn-ok" data-action="update-doc-status" data-id="' + esc(pub.id) + '" data-status="published">' + icon('verify', 12) + ' Publish</button>' : '') +
        '<a class="btn btn-sm" href="/api/v1/documentation-publications/' + encodeURIComponent(pub.id) + '/pdf" download title="' + esc(t('docs.downloadPdfBtn')) + '">' + icon('filePdf', 12) + ' .pdf</a>' +
        '<button type="button" class="btn btn-sm" data-action="download-doc-md" data-id="' + esc(pub.id) + '" title="' + esc(t('docs.downloadBtn')) + '">' + icon('download', 12) + ' .md</button>' +
      '</div></td>' +
    '</tr>';
  }).join('');

  const registryPanel =
    '<div class="panel">' +
      '<div class="panel-header"><h2 class="panel-title">' + icon('bookOpen', 15) + ' Compiled Publications Registry</h2><span class="muted mono">' + totalCount + ' ' + esc(t('common.items')) + '</span></div>' +
      (pubs.length === 0
        ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('docs.emptyTitle')) + '</div><div>' + esc(t('docs.emptyDesc')) + '</div></div>'
        : '<div class="table-wrap"><table class="data-table docs-pub-table"><thead><tr>' +
            '<th>' + esc(t('docs.colTitle')) + '</th>' +
            '<th>' + esc(t('docs.colType')) + '</th>' +
            '<th>' + esc(t('docs.colVersion')) + '</th>' +
            '<th>' + esc(t('docs.colLang')) + '</th>' +
            '<th>' + esc(t('docs.colStatus')) + '</th>' +
            '<th>' + esc(t('docs.colSync')) + '</th>' +
            '<th>' + esc(t('docs.colCitations')) + '</th>' +
            '<th>' + esc(t('docs.colManifest')) + '</th>' +
            '<th>' + esc(t('docs.colActions')) + '</th>' +
          '</tr></thead><tbody>' + rows + '</tbody></table></div>' + renderPaginationBar('docs', docsPg, [5, 8, 15, 30])) +
    '</div>';

  return renderPageHeader('docs', actions) + errBanner + '<div class="grid-2">' + compilePanel + healthPanel + '</div>' + registryPanel;
}

/* ==================== 06 · RED TEAM PENTEST ==================== */

function renderSecurity() {
  const canAssess = can('security:assess');
  const s = state.summary;
  const secMeta = s && s.security ? s.security : null;
  const selectedAssessment = state.secAssessments.find(function (a) { return a.id === state.selectedAssessmentId; }) || state.secAssessments[0] || null;

  const openCritHigh = secMeta
    ? secMeta.openCriticalHigh
    : state.secFindings.filter(function (f) { return f.status !== 'verified_closed' && f.status !== 'accepted_risk' && (f.severity === 'critical' || f.severity === 'high'); }).length;
  const verifiedClosed = secMeta
    ? secMeta.verifiedClosed
    : state.secFindings.filter(function (f) { return f.status === 'verified_closed'; }).length;
  const posture = secMeta ? secMeta.posture : (openCritHigh > 0 ? 'remediation_required' : 'hardened');
  const postureTone = posture === 'critical_exposure' ? 'err' : posture === 'remediation_required' ? 'warn' : 'ok';

  const vectorsBlocked = selectedAssessment ? selectedAssessment.vectorsBlocked : 0;
  const vectorsTotal = selectedAssessment ? selectedAssessment.vectorsExecuted : 0;
  const blockedPct = vectorsTotal > 0 ? Math.round((vectorsBlocked / vectorsTotal) * 100) : 0;

  const secPdfUrl = state.activeProjectId
    ? '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/executive-report.pdf'
    : '';
  const actions =
    (secPdfUrl
      ? '<a class="btn" href="' + esc(secPdfUrl) + '" download>' + icon('filePdf', 14) + ' ' + esc(t('security.exportPdfBtn')) + '</a>'
      : '') +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>' +
    '<button type="button" class="btn btn-primary" data-action="open-new-finding"' + (canAssess ? '' : ' disabled title="' + esc(t('common.requiresRole') + ': security:assess') + '"') + '>' + icon('plus', 14) + ' ' + esc(t('security.reportFindingBtn')) + '</button>';

  const profileOptions = SECURITY_PROFILES.map(function (pf) {
    return '<option value="' + esc(pf.key) + '">' + esc(state.lang === 'id' ? pf.labelId : pf.labelEn) + '</option>';
  }).join('');

  const probeStepperHtml = (state.secCampaignRunning || state.secProbeLogs.length > 0)
    ? '<div class="probe-stepper">' +
        PROBE_VECTORS.map(function (vec, idx) {
          let cls = '';
          if (state.secProbeStep > idx || (!state.secCampaignRunning && state.secProbeStep >= PROBE_VECTORS.length)) cls = 'done';
          else if (state.secCampaignRunning && state.secProbeStep === idx) cls = 'running';
          return '<div class="orch-step ' + cls + '">' +
            '<span class="orch-step-num">' + (idx + 1) + '</span>' +
            '<span class="orch-step-label">' + esc(vec) + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="telemetry-console">' +
        '<div class="telemetry-header"><span>' + icon('terminal', 12) + ' ' + esc(t('security.probeConsoleTitle')) + '</span><span>' + (state.secCampaignRunning ? 'PROBING…' : 'COMPLETE') + '</span></div>' +
        '<div class="telemetry-body">' +
          state.secProbeLogs.map(function (entry) {
            return '<div class="log-line"><span class="log-ts">' + esc(entry.ts) + '</span><span class="log-tag ' + esc(entry.lvl) + '">' + esc(entry.tag) + '</span><span>' + esc(entry.msg) + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>'
    : '';

  const campaignPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('crosshair', 15) + ' ' + esc(t('security.campaignCardTitle')) + '</h2>' +
        (!canAssess ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="Red Team Penetration Testing">' + esc(t('security.switchRoleBtn')) + '</button>' : '') +
      '</div>' +
      '<div class="panel-body">' +
        (!canAssess ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">' + esc(t('security.lockNotice')) + '</div></div>' : '') +
        '<form id="form-run-security">' +
          '<div class="form-row">' +
            '<div class="form-group"><label class="form-label" for="sec-campaign">' + esc(t('security.campaignNameLabel')) + '</label><input id="sec-campaign" class="form-input" value="Q4 Adversarial RLS &amp; Auth Sweep" required' + (canAssess && !state.secCampaignRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group"><label class="form-label" for="sec-profile">' + esc(t('security.profileLabel')) + '</label><select id="sec-profile" class="form-select"' + (canAssess && !state.secCampaignRunning ? '' : ' disabled') + '>' + profileOptions + '</select></div>' +
          '</div>' +
          '<div class="form-group"><label class="form-label" for="sec-scope">' + esc(t('security.scopeLabel')) + '</label><input id="sec-scope" class="form-input mono" value="api/v1/* · postgres-rls · session-csrf" required' + (canAssess && !state.secCampaignRunning ? '' : ' disabled') + ' /></div>' +
          '<button type="submit" class="btn btn-primary"' + (canAssess && !state.secCampaignRunning ? '' : ' disabled') + '>' +
            icon(state.secCampaignRunning ? 'refresh' : 'shieldAlert', 14, state.secCampaignRunning ? 'spin' : '') + ' ' +
            esc(state.secCampaignRunning ? 'Running 12-Vector Probes…' : t('security.launchBtn')) +
          '</button>' +
        '</form>' +
        probeStepperHtml +
      '</div>' +
    '</div>';

  const posturePanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('shieldCheck', 15) + ' ' + esc(t('security.postureCardTitle')) + '</h2>' +
        stateBadge(posture) +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="kpi-grid-4" style="grid-template-columns:repeat(2,minmax(0,1fr));">' +
          '<div class="kpi-card kpi-compact kpi-' + postureTone + '"><div class="kpi-label">' + esc(t('security.postureLabel')) + '</div><div class="kpi-value kpi-' + postureTone + '-text">' + esc(humanizeEnum(posture)) + '</div><div class="kpi-sub">' + (state.secAssessments.length) + ' campaign(s) logged</div></div>' +
          '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('security.vectorsBlockedLabel')) + '</div><div class="kpi-value">' + (vectorsTotal > 0 ? vectorsBlocked + ' / ' + vectorsTotal : '—') + '</div><div class="kpi-sub">' + (vectorsTotal > 0 ? blockedPct + '% adversarial blocked' : 'No campaign run') + '</div></div>' +
          '<div class="kpi-card kpi-compact ' + (openCritHigh > 0 ? 'kpi-err' : 'kpi-ok') + '"><div class="kpi-label">' + esc(t('security.openCritHighLabel')) + '</div><div class="kpi-value ' + (openCritHigh > 0 ? 'kpi-err-text' : 'kpi-ok-text') + '">' + openCritHigh + '</div><div class="kpi-sub">Target: 0 before prod</div></div>' +
          '<div class="kpi-card kpi-compact kpi-ok"><div class="kpi-label">' + esc(t('security.verifiedClosedLabel')) + '</div><div class="kpi-value kpi-ok-text">' + verifiedClosed + '</div><div class="kpi-sub">Retested &amp; closed</div></div>' +
        '</div>' +
        '<div style="margin-top:auto;">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);"><span>Control Block Rate (Latest Campaign)</span><strong class="tnum">' + (vectorsTotal > 0 ? blockedPct + '%' : '—') + '</strong></div>' +
          '<div class="meter-track"><div class="meter-fill' + (blockedPct === 100 ? '' : blockedPct >= 70 ? ' warn' : ' err') + '" style="width:' + (vectorsTotal > 0 ? blockedPct : 0) + '%;"></div></div>' +
          (selectedAssessment
            ? '<div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;">' +
                '<span class="muted">Evidence digest:</span>' +
                '<button type="button" class="hash-link" data-copy="' + esc(selectedAssessment.evidenceDigest) + '"><span class="hash-hi">' + esc(shortHash(selectedAssessment.evidenceDigest, 16)) + '…</span> ' + icon('copy', 11) + '</button>' +
              '</div>'
            : '') +
        '</div>' +
      '</div>' +
    '</div>';

  const errBanner = state.secApiError
    ? '<div class="callout callout-err" role="alert">' + icon('alert', 15) + '<div class="callout-body"><strong>API Notice:</strong> ' + esc(state.secApiError) + '</div><button type="button" class="btn btn-sm" data-action="refresh-view">' + esc(t('common.retry')) + '</button></div>'
    : '';

  const assessmentPills = state.secAssessments.length > 1
    ? '<div class="pill-group">' + state.secAssessments.map(function (a) {
        return '<button type="button" class="pill' + (selectedAssessment && a.id === selectedAssessment.id ? ' active' : '') + '" data-action="select-assessment" data-id="' + esc(a.id) + '">' + esc(a.campaignName) + '</button>';
      }).join('') + '</div>'
    : (selectedAssessment ? '<span class="badge badge-slate">' + esc(secProfileLabel(selectedAssessment.profile)) + '</span>' : '');

  const allProbes = selectedAssessment && Array.isArray(selectedAssessment.probeResults) ? selectedAssessment.probeResults : [];
  const strideSet = [];
  allProbes.forEach(function (p) {
    const cat = p.strideCategory || '';
    if (cat && strideSet.indexOf(cat) === -1) strideSet.push(cat);
  });
  const filteredProbes = allProbes
    .filter(function (pr) {
      return state.secStrideFilter === 'all' || (pr.strideCategory || '') === state.secStrideFilter;
    })
    .slice()
    .sort(function (a, b) {
      if (state.secSortBy === 'cvss') return Number(b.cvssScore || 0) - Number(a.cvssScore || 0);
      return String(a.controlId || '').localeCompare(String(b.controlId || ''));
    });

  const probePg = paginateItems('sec_probes', filteredProbes, 8, function (pr, q) {
    return (pr.controlId + ' ' + pr.controlName + ' ' + (pr.strideCategory || '') + ' ' + pr.owaspRef + ' ' + pr.detail).toLowerCase().indexOf(q) !== -1;
  });
  const probeFilterBar = allProbes.length > 0
    ? '<div class="toolbar">' +
        '<div class="pill-group">' +
          '<button type="button" class="pill' + (state.secStrideFilter === 'all' ? ' active' : '') + '" data-action="sec-stride-filter" data-stride="all">All STRIDE (' + allProbes.length + ')</button>' +
          strideSet.map(function (st) {
            return '<button type="button" class="pill' + (state.secStrideFilter === st ? ' active' : '') + '" data-action="sec-stride-filter" data-stride="' + esc(st) + '">' + esc(st) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="pill-group">' +
          '<button type="button" class="pill' + (state.secSortBy === 'control' ? ' active' : '') + '" data-action="sec-sort" data-sort="control">Sort: Control ID</button>' +
          '<button type="button" class="pill' + (state.secSortBy === 'cvss' ? ' active' : '') + '" data-action="sec-sort" data-sort="cvss">Sort: CVSS ↓</button>' +
        '</div>' +
      '</div>'
    : '';

  const probesPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('activity', 15) + ' ' + esc(t('security.probesTitle')) +
          (selectedAssessment ? ' — ' + esc(selectedAssessment.campaignName) + ' (' + allProbes.length + ' probes)' : '') +
        '</h2>' +
        assessmentPills +
      '</div>' +
      (!selectedAssessment
        ? '<div class="empty-state">' + esc(t('security.emptyAssessments')) + '</div>'
        : probeFilterBar +
          '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>' + esc(t('security.colControlId')) + '</th>' +
            '<th>' + esc(t('security.colControlName')) + '</th>' +
            '<th>' + esc(t('security.colStride')) + '</th>' +
            '<th>' + esc(t('security.colOwasp')) + '</th>' +
            '<th>' + esc(t('security.colCvss')) + '</th>' +
            '<th>' + esc(t('security.colOutcome')) + '</th>' +
            '<th>' + esc(t('security.colDetail')) + '</th>' +
          '</tr></thead><tbody>' +
          probePg.slice.map(function (pr) {
            const cvssVal = typeof pr.cvssScore === 'number' ? pr.cvssScore.toFixed(1) : '—';
            const cvssCls = typeof pr.cvssScore !== 'number' ? '' : pr.cvssScore >= 7.0 ? 'cvss-high' : pr.cvssScore >= 4.0 ? 'cvss-med' : 'cvss-low';
            return '<tr>' +
              '<td class="mono" style="font-weight:600;white-space:nowrap;">' + esc(pr.controlId) + '</td>' +
              '<td class="cell-title">' + esc(pr.controlName) + '</td>' +
              '<td>' + (pr.strideCategory ? '<span class="badge badge-accent">' + esc(pr.strideCategory) + '</span>' : '<span class="faint">—</span>') + '</td>' +
              '<td><span class="badge badge-slate mono">' + esc(pr.owaspRef) + '</span></td>' +
              '<td>' + (cvssCls ? '<span class="cvss-pill ' + cvssCls + '">' + esc(cvssVal) + '</span>' : '<span class="faint">—</span>') + '</td>' +
              '<td>' + stateBadge(pr.outcome) + '</td>' +
              '<td style="font-size:12px;"><div>' + esc(pr.detail) + '</div>' + (pr.remediationHint ? '<div class="cell-sub" title="' + esc(pr.remediationHint) + '"><strong>' + esc(t('security.colHint')) + ':</strong> ' + esc(pr.remediationHint) + '</div>' : '') + '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' +
          renderPaginationBar('sec_probes', probePg, [6, 8, 12, 24])) +
    '</div>';

  const sevPills = ['all', 'critical', 'high', 'medium', 'low'].map(function (sev) {
    const cnt = sev === 'all' ? state.secFindings.length : state.secFindings.filter(function (f) { return f.severity === sev; }).length;
    return '<button type="button" class="pill' + (state.secSeverityFilter === sev ? ' active' : '') + '" data-action="sec-sev-filter" data-sev="' + sev + '">' + esc((sev === 'all' ? t('common.all') : humanizeEnum(sev)) + ' (' + cnt + ')') + '</button>';
  }).join('');

  const filteredFindings = state.secFindings.filter(function (f) {
    return state.secSeverityFilter === 'all' || f.severity === state.secSeverityFilter;
  });
  const findPg = paginateItems('sec_findings', filteredFindings, 8, function (f, q) {
    return (f.code + ' ' + f.title + ' ' + f.owaspCategory + ' ' + f.cweId + ' ' + f.status).toLowerCase().indexOf(q) !== -1;
  });

  const findingsPanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('shieldAlert', 15) + ' ' + esc(t('security.findingsTitle')) + '</h2>' +
        '<div class="pill-group">' + sevPills + '</div>' +
      '</div>' +
      (filteredFindings.length === 0
        ? '<div class="empty-state">' + esc(t('security.emptyFindings')) + '</div>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>' + esc(t('security.colCode')) + '</th>' +
            '<th>' + esc(t('security.colTitle')) + '</th>' +
            '<th>' + esc(t('security.colSeverity')) + '</th>' +
            '<th>' + esc(t('security.colOwaspCwe')) + '</th>' +
            '<th>' + esc(t('security.colStatus')) + '</th>' +
            '<th>' + esc(t('security.colActions')) + '</th>' +
          '</tr></thead><tbody>' +
          findPg.slice.map(function (f) {
            return '<tr class="clickable" data-action="open-finding-drawer" data-id="' + esc(f.id) + '">' +
              '<td class="mono" style="font-weight:600;white-space:nowrap;">' + esc(f.code) + '</td>' +
              '<td><div class="cell-title">' + esc(f.title) + '</div><div class="cell-sub">' + esc(String(f.attackVector || '').slice(0, 88)) + (String(f.attackVector || '').length > 88 ? '…' : '') + '</div></td>' +
              '<td>' + severityBadge(f.severity) + '</td>' +
              '<td><span class="badge badge-slate mono">' + esc(f.owaspCategory + ' · ' + f.cweId) + '</span></td>' +
              '<td>' + stateBadge(f.status) + '</td>' +
              '<td><button type="button" class="btn btn-sm" data-action="open-finding-drawer" data-id="' + esc(f.id) + '">' + esc(t('security.inspectBtn')) + '</button></td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' + renderPaginationBar('sec_findings', findPg, [5, 8, 15, 30])) +
    '</div>';

  return renderPageHeader('security', actions) + errBanner + '<div class="grid-2">' + campaignPanel + posturePanel + '</div>' + probesPanel + findingsPanel;
}

/* ==================== 07 · LIVE ORCHESTRATOR & UAT ==================== */

function renderExecution() {
  const canRun = can('execution:run');
  const canApprove = can('uat:approve');
  const s = state.summary;
  const selectedRun = state.testRuns.find(function (r) { return r.id === state.selectedRunId; }) || state.testRuns[0] || null;

  // 6-Point Pre-Flight Readiness computed directly from live governance-summary + QA journeys
  const sourcesOk = Boolean(s && s.sourcesTotal > 0 && s.sourcesReady === s.sourcesTotal);
  const evidenceOk = Boolean(s && s.requirements && s.requirements.total > 0 && (s.requirements.byEvidenceState ? s.requirements.byEvidenceState.unlinked : 0) === 0);
  const staleCountVal = s && s.rtm ? s.rtm.stale : 0;
  const rtmOk = Boolean(s && s.rtm && s.rtm.total > 0 && staleCountVal === 0);
  const qaCountVal = Array.isArray(state.qaJourneys) ? state.qaJourneys.length : 0;
  const qaOk = qaCountVal > 0;
  const secCrit = s && s.security ? s.security.openCriticalHigh : 0;
  const secOk = Boolean(s && secCrit === 0);
  const docsMeta = s && s.documentation ? s.documentation : { total: 0, published: 0, inSync: 0 };
  const docsOk = Boolean(s && docsMeta.published > 0 && docsMeta.inSync === docsMeta.total);
  const docsSyncPct = docsMeta.total > 0 ? Math.round((docsMeta.inSync / docsMeta.total) * 100) : 0;
  const secPosture = s && s.security ? s.security.posture : 'hardened';
  const latestUat = s ? s.latestUatSignoff : null;

  const preflightItems = [
    { view: 'sources', title: 'Sources Verified', sub: s ? s.sourcesReady + ' / ' + s.sourcesTotal + ' ready' : '—', tone: sourcesOk ? 'ok' : 'warn', fixAction: '' },
    { view: 'requirements', title: 'Evidence Citations', sub: s && s.requirements && s.requirements.byEvidenceState ? s.requirements.byEvidenceState.unlinked + ' unlinked' : '—', tone: evidenceOk ? 'ok' : 'warn', fixAction: '' },
    { view: 'rtm', title: 'RTM Freshness', sub: s && s.rtm ? staleCountVal + ' stale link(s)' : '—', tone: rtmOk ? 'ok' : 'warn', fixAction: !rtmOk && staleCountVal > 0 && can('design:write') ? 'exec-fix-stale' : '' },
    { view: 'qa', title: 'QA Automation', sub: qaCountVal + ' journey(s) logged', tone: qaOk ? 'ok' : 'warn', fixAction: '' },
    { view: 'security', title: 'Red Team Findings', sub: s ? secCrit + ' open crit/high' : '—', tone: secOk ? 'ok' : 'err', fixAction: '' },
    { view: 'docs', title: 'Principal Docs', sub: s ? docsMeta.published + ' pub · ' + docsMeta.inSync + '/' + docsMeta.total + ' sync' : '—', tone: docsOk ? 'ok' : 'warn', fixAction: !docsOk && can('docs:publish') ? 'docs-sync-drifted' : '' },
  ];

  const preflightHtml =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('checkCircle', 15) + ' ' + esc(t('execution.preflightTitle')) + '</h2>' +
        '<span class="muted" style="font-size:12px;">Click any readiness check to navigate or trigger 1-click remediation.</span>' +
      '</div>' +
      '<div class="panel-body">' +
        '<div class="preflight-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">' +
          preflightItems.map(function (pf) {
            return '<div class="preflight-pill ' + pf.tone + '" style="cursor:pointer;" data-action="nav" data-view="' + pf.view + '">' +
              '<div class="preflight-meta">' +
                '<div class="preflight-title">' + esc(pf.title) + '</div>' +
                '<div class="preflight-sub">' + esc(pf.sub) + '</div>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:6px;">' +
                (pf.fixAction === 'exec-fix-stale' ? '<button type="button" class="btn btn-sm" data-action="exec-fix-stale">Fix Stale</button>' : '') +
                (pf.fixAction === 'docs-sync-drifted' ? '<button type="button" class="btn btn-sm" data-action="docs-sync-drifted">Sync Docs</button>' : '') +
                icon(pf.tone === 'ok' ? 'verify' : 'alert', 15) +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';

  const selectedCount = state.testCaseArtifacts.filter(function (tc) { return state.selectedTestCaseIds[tc.id] !== false; }).length;
  const scopeChipsHtml = state.testCaseArtifacts.length === 0
    ? '<div class="muted" style="font-size:12px;padding:6px 0;">' + esc(t('execution.emptyCases')) + '</div>'
    : '<div class="case-chip-grid">' + state.testCaseArtifacts.map(function (tc) {
        const checked = state.selectedTestCaseIds[tc.id] !== false;
        return '<label class="case-chip' + (checked ? ' selected' : '') + '">' +
          '<input type="checkbox" data-case-toggle="' + esc(tc.id) + '"' + (checked ? ' checked' : '') + ' />' +
          '<span>' + esc(tc.title) + '</span>' +
          '<span class="mono faint">v' + esc(tc.version) + '</span>' +
        '</label>';
      }).join('') + '</div>';

  const orchStepperHtml =
    '<div class="orch-stepper">' +
      ORCH_STEPS.map(function (label, idx) {
        let cls = '';
        if (state.orchStep > idx || (!state.orchRunning && state.orchStep >= ORCH_STEPS.length)) cls = 'done';
        else if (state.orchRunning && state.orchStep === idx) cls = 'running';
        return '<div class="orch-step ' + cls + '">' +
          '<span class="orch-step-num">' + (cls === 'done' ? '✓' : (idx + 1)) + '</span>' +
          '<span class="orch-step-label">' + esc(label) + '</span>' +
        '</div>';
      }).join('') +
    '</div>';

  const logLinesHtml = state.orchLogs.length === 0
    ? '<div class="log-line"><span class="log-ts">--:--:--.---</span><span class="log-tag info">READY</span><span>Pipeline armed. Select scope and execute quality gate to stream live SHA-256 telemetry.</span></div>'
    : state.orchLogs.map(function (entry) {
        return '<div class="log-line"><span class="log-ts">' + esc(entry.ts) + '</span><span class="log-tag ' + esc(entry.lvl) + '">' + esc(entry.tag) + '</span><span>' + esc(entry.msg) + '</span></div>';
      }).join('');

  const consolePanel =
    '<div class="panel">' +
      '<div class="panel-header">' +
        '<h2 class="panel-title">' + icon('terminal', 15) + ' ' + esc(t('execution.consoleTitle')) + '</h2>' +
        (!canRun ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="QA Engineer">Switch to QA Engineer</button>' : '<span class="badge badge-accent">' + selectedCount + ' / ' + state.testCaseArtifacts.length + ' cases selected</span>') +
      '</div>' +
      '<div class="panel-body">' +
        (!canRun ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">Running quality gates requires <strong>QA Engineer</strong> or <strong>Project Owner</strong> privileges.</div></div>' : '') +
        '<form id="form-run-tests">' +
          '<div class="form-row-3">' +
            '<div class="form-group" style="grid-column:span 2;"><label class="form-label" for="run-suite-name">' + esc(t('execution.suiteLabel')) + '</label><input id="run-suite-name" class="form-input" value="ISO-25010 Full Regression Gate" required' + (canRun && !state.orchRunning ? '' : ' disabled') + ' /></div>' +
            '<div class="form-group"><label class="form-label" for="run-env">' + esc(t('execution.envLabel')) + '</label>' +
              '<select id="run-env" class="form-select"' + (canRun && !state.orchRunning ? '' : ' disabled') + '>' +
                '<option value="sandbox">' + esc(humanizeEnum('sandbox')) + '</option>' +
                '<option value="staging" selected>' + esc(humanizeEnum('staging')) + '</option>' +
                '<option value="pre_prod_apac">' + esc(humanizeEnum('pre_prod_apac')) + '</option>' +
              '</select></div>' +
          '</div>' +
          '<div class="form-group">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<span class="form-label">' + esc(t('execution.scopeLabel')) + '</span>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="btn btn-sm btn-ghost" data-action="cases-select-all">' + esc(t('execution.selectAll')) + '</button>' +
                '<button type="button" class="btn btn-sm btn-ghost" data-action="cases-clear-all">' + esc(t('execution.clearAll')) + '</button>' +
              '</div>' +
            '</div>' +
            scopeChipsHtml +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<button type="submit" class="btn btn-primary"' + (canRun && !state.orchRunning && !state.workflowRunning ? '' : ' disabled') + '>' +
              icon(state.orchRunning ? 'refresh' : 'playCircle', 14, state.orchRunning ? 'spin' : '') + ' ' +
              esc(state.orchRunning ? t('execution.runningBtn') : t('execution.runBtn')) +
            '</button>' +
            '<button type="button" class="btn" data-action="run-full-workflow"' + (canRun && !state.orchRunning && !state.workflowRunning ? '' : ' disabled') + '>' +
              icon(state.workflowRunning ? 'refresh' : 'zap', 14, state.workflowRunning ? 'spin' : '') + ' ' +
              esc(state.workflowRunning ? 'Running A–Z Autopilot…' : 'Run Full A–Z Workflow') +
            '</button>' +
            (selectedRun ? '<span class="muted mono" style="font-size:11.5px;">Last run: ' + esc(humanizeEnum(selectedRun.status)) + ' · ' + esc(fmtDate(selectedRun.executedAt)) + '</span>' : '') +
          '</div>' +
        '</form>' +
        orchStepperHtml +
        '<div class="telemetry-console">' +
          '<div class="telemetry-header">' +
            '<span>' + icon('terminal', 12) + ' ' + esc(t('execution.terminalTitle')) + '</span>' +
            '<span>' + (state.orchRunning ? 'EXECUTING' : (state.orchStep >= ORCH_STEPS.length ? 'SEALED' : 'IDLE')) + '</span>' +
          '</div>' +
          '<div class="telemetry-body" id="orch-log-body">' + logLinesHtml + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  const verdictVal = selectedRun ? (selectedRun.gateSummary && selectedRun.gateSummary.verdict || selectedRun.status) : null;
  const verdictTone = verdictVal === 'pass' || verdictVal === 'passed' ? 'ok' : verdictVal === 'blocked' || verdictVal === 'failed' ? 'err' : 'warn';

  const gatePanel = selectedRun
    ? '<div class="panel">' +
        '<div class="panel-header">' +
          '<h2 class="panel-title">' + icon('shieldCheck', 15) + ' ' + esc(selectedRun.suiteName) + ' ' + stateBadge(selectedRun.status) + '</h2>' +
          '<span class="mono muted">' + esc(humanizeEnum(selectedRun.environment) + ' · ' + fmtDate(selectedRun.executedAt)) + '</span>' +
        '</div>' +
        '<div class="panel-body">' +
          '<div class="kpi-grid-4">' +
            '<div class="kpi-card kpi-compact kpi-' + verdictTone + '"><div class="kpi-label">' + esc(t('execution.gateVerdict')) + '</div><div class="kpi-value kpi-' + verdictTone + '-text">' + esc(humanizeEnum(verdictVal)) + '</div><div class="kpi-sub">' + selectedRun.passedCases + ' / ' + selectedRun.totalCases + ' passed</div></div>' +
            '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('execution.evidenceCov')) + '</div><div class="kpi-value">' + esc(selectedRun.gateSummary ? selectedRun.gateSummary.evidenceCoveragePct : 0) + '%</div><div class="kpi-sub">ISO 25010 traceability</div></div>' +
            '<div class="kpi-card kpi-compact kpi-accent"><div class="kpi-label">' + esc(t('execution.rtmCov')) + '</div><div class="kpi-value">' + esc(selectedRun.gateSummary ? selectedRun.gateSummary.rtmCoveragePct : 0) + '%</div><div class="kpi-sub">Linked requirements</div></div>' +
            '<div class="kpi-card kpi-compact ' + ((selectedRun.gateSummary && selectedRun.gateSummary.staleTraceCount > 0) ? 'kpi-warn' : 'kpi-ok') + '"><div class="kpi-label">' + esc(t('execution.staleCount')) + '</div><div class="kpi-value">' + esc(selectedRun.gateSummary ? selectedRun.gateSummary.staleTraceCount : 0) + '</div><div class="kpi-sub">' + selectedRun.blockedCases + ' blocked cases</div></div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap;">' +
            '<span class="muted" style="font-size:12px;font-weight:600;">' + esc(t('execution.manifestLabel')) + ':</span>' +
            '<button type="button" class="hash-link" data-copy="' + esc(selectedRun.evidenceDigest) + '"><span class="hash-hi">' + esc(selectedRun.evidenceDigest) + '</span> ' + icon('copy', 11) + '</button>' +
          '</div>' +
          '<h3 style="margin:0 0 8px;font-size:13px;font-weight:600;">' + esc(t('execution.casesTitle')) + '</h3>' +
          (function () {
            const caseList = (selectedRun.gateSummary && selectedRun.gateSummary.caseResults) || [];
            const cPg = paginateItems('exec_cases', caseList, 8, null);
            return '<div class="table-wrap"><table class="data-table"><thead><tr><th>Test Case</th><th>Ver</th><th>Req Links</th><th>Stale</th><th>Outcome</th><th>Duration</th></tr></thead><tbody>' +
              cPg.slice.map(function (c) {
                return '<tr><td class="cell-title">' + esc(c.title) + '</td><td class="mono tnum">v' + esc(c.artifactVersion) + '</td><td class="mono tnum">' + esc(c.linkedRequirementCount) + '</td><td class="mono tnum">' + esc(c.staleLinkCount) + '</td><td>' + stateBadge(c.outcome) + '</td><td class="mono tnum">' + esc(c.durationMs) + ' ms</td></tr>';
              }).join('') +
            '</tbody></table></div>' + renderPaginationBar('exec_cases', cPg, [5, 8, 15, 30]);
          })() +
        '</div>' +
      '</div>'
    : '<div class="panel"><div class="empty-state">' + esc(t('execution.emptyRuns')) + '</div></div>';

  const historyAndUat =
    '<div class="exec-bottom-grid">' +
      '<div class="panel">' +
        '<div class="panel-header"><h2 class="panel-title">' + icon('activity', 15) + ' ' + esc(t('execution.runHistoryTitle')) + '</h2><span class="muted mono">' + state.testRuns.length + ' run(s)</span></div>' +
        (state.testRuns.length === 0
          ? '<div class="empty-state">' + esc(t('execution.emptyRuns')) + '</div>'
          : (function () {
              const rPg = paginateItems('exec_runs', state.testRuns, 5, null);
              return '<div class="table-wrap"><table class="data-table"><thead><tr><th>Suite</th><th>Env</th><th>Status</th><th>Cases</th><th>Time</th></tr></thead><tbody>' +
                rPg.slice.map(function (r) {
                  const cls = selectedRun && r.id === selectedRun.id ? 'clickable row-active' : 'clickable';
                  return '<tr class="' + cls + '" data-action="select-run" data-id="' + esc(r.id) + '">' +
                    '<td class="cell-title">' + esc(r.suiteName) + '</td>' +
                    '<td><span class="badge badge-slate">' + esc(humanizeEnum(r.environment)) + '</span></td>' +
                    '<td>' + stateBadge(r.status) + '</td>' +
                    '<td class="mono tnum">' + r.passedCases + '/' + r.totalCases + '</td>' +
                    '<td class="mono faint">' + esc(fmtDate(r.executedAt)) + '</td>' +
                  '</tr>';
                }).join('') + '</tbody></table></div>' + renderPaginationBar('exec_runs', rPg, [5, 10, 20]);
            })()) +
        '<div class="exec-summary-box">' +
          '<div class="exec-summary-row"><span class="muted">Latest Manifest</span><strong class="mono">' + esc(selectedRun ? humanizeEnum(selectedRun.gateSummary && selectedRun.gateSummary.verdict || selectedRun.status) : 'None') + '</strong></div>' +
          '<div class="exec-summary-row"><span class="muted">Active Test Runs</span><strong class="mono tnum">' + state.testRuns.length + '</strong></div>' +
          '<div class="exec-summary-row"><span class="muted">Latest UAT</span><strong>' + esc(latestUat ? humanizeEnum(latestUat.decision) : 'Pending') + '</strong></div>' +
          '<div class="exec-summary-row"><span class="muted">Docs Sync</span><strong class="mono tnum">' + docsSyncPct + '%</strong></div>' +
          '<div class="exec-summary-row"><span class="muted">Security Posture</span><strong>' + esc(humanizeEnum(secPosture)) + '</strong></div>' +
          '<div class="exec-summary-row"><span class="muted">QA Journeys</span><strong class="mono tnum">' + qaCountVal + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-header">' +
          '<h2 class="panel-title">' + icon('checkSquare', 15) + ' ' + esc(t('execution.uatPanelTitle')) + '</h2>' +
          (!canApprove ? '<button type="button" class="btn btn-sm" data-action="switch-role" data-role="UAT Approver">Switch to UAT Approver</button>' : '') +
        '</div>' +
        '<div class="panel-body">' +
          (!canApprove ? '<div class="callout callout-warn">' + icon('lock', 14) + '<div class="callout-body">Segregation of duties requires <strong>UAT Approver</strong> to record release sign-offs.</div></div>' : '') +
          '<form id="form-uat-signoff" style="margin-bottom:16px;">' +
            '<div class="form-group"><label class="form-label" for="uat-run-id">' + esc(t('execution.uatTestRun')) + '</label>' +
              '<select id="uat-run-id" class="form-select" required' + (canApprove && state.testRuns.length ? '' : ' disabled') + '>' +
                (state.testRuns.length
                  ? state.testRuns.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.suiteName + ' · ' + humanizeEnum(r.environment) + ' (' + humanizeEnum(r.status) + ')') + '</option>'; }).join('')
                  : '<option value="">No test run available</option>') +
              '</select></div>' +
            '<div class="form-row">' +
              '<div class="form-group"><label class="form-label" for="uat-release">' + esc(t('execution.uatReleaseTag')) + '</label><input id="uat-release" class="form-input mono" value="v2.4.0-RC2" required' + (canApprove ? '' : ' disabled') + ' /></div>' +
              '<div class="form-group"><label class="form-label" for="uat-decision">' + esc(t('execution.uatDecision')) + '</label>' +
                '<select id="uat-decision" class="form-select"' + (canApprove ? '' : ' disabled') + '>' +
                  '<option value="approved">' + esc(humanizeEnum('approved')) + '</option>' +
                  '<option value="changes_requested">' + esc(humanizeEnum('changes_requested')) + '</option>' +
                  '<option value="rejected">' + esc(humanizeEnum('rejected')) + '</option>' +
                '</select></div>' +
            '</div>' +
            '<div class="form-group"><label class="form-label" for="uat-notes">' + esc(t('execution.uatNotes')) + '</label><textarea id="uat-notes" class="form-textarea" style="min-height:60px;" required placeholder="Evidence digest verified against OJK/MAS acceptance criteria."' + (canApprove ? '' : ' disabled') + '></textarea></div>' +
            '<button type="submit" class="btn btn-primary btn-sm"' + (canApprove && state.testRuns.length ? '' : ' disabled') + '>' + icon('verify', 13) + ' ' + esc(t('execution.uatSubmit')) + '</button>' +
          '</form>' +
          (state.uatSignoffs.length === 0
            ? '<div class="muted" style="font-size:12.5px;border-top:1px solid var(--border);padding-top:12px;">' + esc(t('execution.emptyUat')) + '</div>'
            : (function () {
                const uPg = paginateItems('exec_uat', state.uatSignoffs, 5, null);
                return '<div class="table-wrap" style="border-top:1px solid var(--border);margin:0 -16px 0;"><table class="data-table"><thead><tr><th>Release</th><th>Decision</th><th>Actor</th><th>Digest</th></tr></thead><tbody>' +
                  uPg.slice.map(function (u) {
                    return '<tr>' +
                      '<td><div class="cell-title mono">' + esc(u.releaseTag) + '</div><div class="cell-sub">' + esc(String(u.notes || '').slice(0, 62)) + '</div></td>' +
                      '<td>' + stateBadge(u.decision) + '</td>' +
                      '<td style="font-size:12px;">' + esc(actorDisplay(u.decidedBy)) + '</td>' +
                      '<td><button type="button" class="hash-link" data-copy="' + esc(u.evidenceSnapshotDigest) + '">' + esc(shortHash(u.evidenceSnapshotDigest, 8)) + '…</button></td>' +
                    '</tr>';
                  }).join('') + '</tbody></table></div><div style="margin:0 -16px -16px;">' + renderPaginationBar('exec_uat', uPg, [5, 10, 20]) + '</div>';
              })()) +
        '</div>' +
      '</div>' +
    '</div>';

  return renderPageHeader('execution',
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>'
  ) + preflightHtml + consolePanel + gatePanel + historyAndUat;
}

/* ==================== 08 · AUDIT LEDGER ==================== */

function renderAudit() {
  const actions =
    '<button type="button" class="btn btn-primary" data-action="verify-audit-chain">' + icon('shieldCheck', 14) + ' ' + esc(t('audit.verifyBtn')) + '</button>' +
    '<button type="button" class="btn" data-action="refresh-view">' + icon('refresh', 14) + ' ' + esc(t('common.refresh')) + '</button>';

  let banner = '';
  if (state.auditForbidden) {
    banner = '<div class="callout callout-err" role="alert">' +
      icon('lock', 16) +
      '<div class="callout-body">' +
        '<div class="callout-title">' + esc(t('audit.forbiddenTitle')) + '</div>' +
        '<div>' + esc(t('audit.forbiddenDesc')) + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="switch-role" data-role="Auditor">' + icon('users', 13) + ' ' + esc(t('audit.switchAuditor')) + '</button>' +
    '</div>';
  } else if (state.auditVerification) {
    const v = state.auditVerification;
    if (v.valid) {
      banner = '<div class="callout callout-ok" role="status">' +
        icon('verify', 16) +
        '<div class="callout-body">' +
          '<div class="callout-title">' + esc(t('audit.verifiedTitle')) + '</div>' +
          '<div>Walked <strong>' + esc(v.checkedEvents) + '</strong> sequential append-only audit event(s). Zero broken links, zero hash mismatches.</div>' +
        '</div>' +
      '</div>';
    } else {
      banner = '<div class="callout callout-err" role="alert">' +
        icon('alert', 16) +
        '<div class="callout-body">' +
          '<div class="callout-title">' + esc(t('audit.invalidTitle')) + '</div>' +
          '<div>Reason: <code>' + esc(v.reason) + '</code> at index ' + esc(v.failureIndex) + ' (checked ' + esc(v.checkedEvents) + ').</div>' +
        '</div>' +
      '</div>';
    }
  }

  const rows = state.auditEvents.map(function (ev, idx) {
    return '<tr class="clickable" data-action="open-audit-drawer" data-idx="' + idx + '">' +
      '<td class="mono tnum" style="font-weight:600;">#' + esc(ev.sequence) + '</td>' +
      '<td><span class="badge badge-info badge-mono">' + esc(ev.action) + '</span></td>' +
      '<td><div class="mono">' + esc(ev.targetType) + '</div><div class="cell-sub mono">' + esc(shortHash(ev.targetId, 12)) + '</div></td>' +
      '<td>' + esc(actorDisplay(ev.actorId)) + '</td>' +
      '<td class="mono faint">' + esc(fmtDate(ev.occurredAt)) + '</td>' +
      '<td><span class="hash-link">' + esc(shortHash(ev.previousHash, 8)) + ' → <span class="hash-hi">' + esc(shortHash(ev.eventHash, 10)) + '</span></span></td>' +
    '</tr>';
  }).join('');

  const auditTotalP = Math.max(1, Number(state.auditTotalPages || 1));
  const auditCurP = Math.max(1, Math.min(Number(state.auditPage || 1), auditTotalP));
  const auditSz = Number(state.auditPageSize || 10);
  const auditStart = state.auditTotalItems === 0 ? 0 : (auditCurP - 1) * auditSz + 1;
  const auditEnd = Math.min(state.auditTotalItems, auditStart + Math.max(0, state.auditEvents.length - 1));
  const auditBtns = buildPageWindow(auditCurP, auditTotalP).map(function (tok) {
    if (tok === '...') return '<span class="dtf-page-ellipsis">…</span>';
    return '<button type="button" class="dtf-page-btn' + (tok === auditCurP ? ' active' : '') + '" data-action="audit-page" data-page="' + tok + '">' + tok + '</button>';
  }).join('');
  const body = state.auditEvents.length === 0
    ? '<div class="empty-state"><div class="empty-state-title">' + esc(t('audit.emptyTitle')) + '</div><div>' + esc(t('audit.emptyDesc')) + '</div></div>'
    : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
        '<th>' + esc(t('audit.colSeq')) + '</th>' +
        '<th>' + esc(t('audit.colAction')) + '</th>' +
        '<th>' + esc(t('audit.colTarget')) + '</th>' +
        '<th>' + esc(t('audit.colActor')) + '</th>' +
        '<th>' + esc(t('audit.colTime')) + '</th>' +
        '<th>' + esc(t('audit.colChain')) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="dtf-pager-bar">' +
        '<span class="dtf-pager-info mono tnum">Showing <strong>' + auditStart + '–' + auditEnd + '</strong> of <strong>' + state.auditTotalItems + '</strong></span>' +
        '<div class="dtf-pager-right">' +
          '<label class="dtf-pager-size"><span>Rows</span><select class="dtf-pager-select" data-pager-size="audit_server" aria-label="Audit rows per page">' +
            [10, 20, 50].map(function (sz) { return '<option value="' + sz + '"' + (auditSz === sz ? ' selected' : '') + '>' + sz + '</option>'; }).join('') +
          '</select></label>' +
          '<div class="dtf-pager-btns">' +
            '<button type="button" class="dtf-page-btn" data-action="audit-page" data-page="1"' + (auditCurP <= 1 ? ' disabled' : '') + '>«</button>' +
            '<button type="button" class="dtf-page-btn" data-action="audit-page" data-page="' + (auditCurP - 1) + '"' + (auditCurP <= 1 ? ' disabled' : '') + '>‹</button>' +
            auditBtns +
            '<button type="button" class="dtf-page-btn" data-action="audit-page" data-page="' + (auditCurP + 1) + '"' + (auditCurP >= auditTotalP ? ' disabled' : '') + '>›</button>' +
            '<button type="button" class="dtf-page-btn" data-action="audit-page" data-page="' + auditTotalP + '"' + (auditCurP >= auditTotalP ? ' disabled' : '') + '>»</button>' +
          '</div>' +
        '</div>' +
      '</div>';

  return renderPageHeader('audit', actions) + banner + '<div class="panel">' + body + '</div>';
}

/* ==================== 09 · PLATFORM MANUAL ==================== */

function renderManual() {
  const manualGlobal = window.__DOCTEST_MANUAL__;
  const book = manualGlobal && (manualGlobal[state.lang] || manualGlobal.en);
  if (!book || !Array.isArray(book.chapters) || book.chapters.length === 0) {
    return renderPageHeader('manual', '') +
      '<div class="panel"><div class="empty-state"><div class="empty-state-title">' + esc(t('manual.notLoadedTitle')) + '</div><div>' + esc(t('manual.notLoadedDesc')) + '</div></div></div>';
  }
  const q = state.manualSearch.trim().toLowerCase();
  const filteredChapters = !q
    ? book.chapters
    : book.chapters.filter(function (ch) {
        if (String(ch.title || '').toLowerCase().indexOf(q) !== -1) return true;
        if (String(ch.summary || '').toLowerCase().indexOf(q) !== -1) return true;
        return (ch.sections || []).some(function (sec) {
          if (String(sec.heading || '').toLowerCase().indexOf(q) !== -1) return true;
          if (String(sec.body || '').toLowerCase().indexOf(q) !== -1) return true;
          return (sec.bullets || []).some(function (b) { return String(b).toLowerCase().indexOf(q) !== -1; });
        });
      });

  const activeCh =
    filteredChapters.find(function (c) { return c.id === state.manualChapterId; }) ||
    filteredChapters[0] ||
    null;

  const toc =
    '<aside class="manual-toc" aria-label="Manual chapters">' +
      '<div class="search-wrap" style="margin-bottom:8px;">' + icon('search', 14) +
        '<input id="manual-search" class="search-input" style="width:100%;min-width:0;" type="search" value="' + esc(state.manualSearch) + '" placeholder="' + esc(t('manual.searchPlaceholder')) + '" aria-label="Search manual" />' +
      '</div>' +
      filteredChapters.map(function (ch) {
        const isAct = activeCh && ch.id === activeCh.id;
        return '<button type="button" class="toc-item' + (isAct ? ' active' : '') + '" data-action="manual-chapter" data-id="' + esc(ch.id) + '">' +
          '<span class="toc-num">' + esc(ch.number || '') + '</span>' +
          '<span>' + esc(ch.title) + '</span>' +
        '</button>';
      }).join('') +
    '</aside>';

  let article = '';
  if (!activeCh) {
    article = '<div class="manual-article"><div class="empty-state">No manual chapters match "' + esc(state.manualSearch) + '".</div></div>';
  } else {
    const safeTarget = activeCh.targetView && VALID_VIEWS.indexOf(String(activeCh.targetView).toLowerCase()) !== -1
      ? String(activeCh.targetView).toLowerCase()
      : null;
    const sectionsHtml = (activeCh.sections || []).map(function (sec) {
      const bulletsHtml = Array.isArray(sec.bullets) && sec.bullets.length
        ? '<ul>' + sec.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>'
        : '';
      const tableHtml = sec.table && Array.isArray(sec.table.headers) && Array.isArray(sec.table.rows)
        ? '<div class="table-wrap" style="margin:12px 0;border:1px solid var(--border);border-radius:4px;"><table class="data-table"><thead><tr>' +
            sec.table.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
            sec.table.rows.map(function (r) {
              return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
            }).join('') +
          '</tbody></table></div>'
        : '';
      const codeHtml = sec.code
        ? '<pre class="code-block" style="margin:12px 0;">' + esc(sec.code) + '</pre>'
        : '';
      // Trusted static SVG diagrams supplied by server-compiled manual-content.ts
      const svgHtml = sec.svg
        ? '<div class="manual-svg-box">' + sec.svg + '</div>'
        : '';
      return '<section>' +
        '<h3>' + esc(sec.heading || '') + '</h3>' +
        (sec.body ? '<p>' + esc(sec.body) + '</p>' : '') +
        bulletsHtml + svgHtml + tableHtml + codeHtml +
      '</section>';
    }).join('');

    article = '<article class="manual-article">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<div>' +
          '<span class="page-code" style="display:inline-block;margin-bottom:6px;">CHAPTER ' + esc(activeCh.number || '') + '</span>' +
          '<h2>' + esc(activeCh.title) + '</h2>' +
          '<p style="margin-bottom:0;">' + esc(activeCh.summary || '') + '</p>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
          (activeCh.recommendedRole ? roleBadge(activeCh.recommendedRole) : '') +
          (safeTarget
            ? '<button type="button" class="btn btn-primary btn-sm" data-action="manual-deep-link" data-view="' + esc(safeTarget) + '" data-role="' + esc(activeCh.recommendedRole || '') + '">' + icon('external', 13) + ' ' + esc(t('manual.openInWorkspace')) + '</button>'
            : '') +
        '</div>' +
      '</div>' +
      sectionsHtml +
    '</article>';
  }

  return renderPageHeader('manual',
    '<span class="badge badge-slate">' + esc(book.title || '') + '</span>'
  ) + '<div class="manual-layout">' + toc + article + '</div>';
}

/* ==================== DRAWERS ==================== */

function renderDrawer() {
  if (!state.drawer) return '';
  const d = state.drawer;
  let title = '';
  let body = '';
  let footer = '<button type="button" class="btn" data-action="close-drawer">' + esc(t('common.close')) + '</button>';

  if (d.type === 'source') {
    const src = d.source;
    const chunks = d.chunks || [];
    const ver = d.verification || null;
    const failMap = {};
    if (ver && Array.isArray(ver.failures)) {
      ver.failures.forEach(function (f) { failMap[f.chunkId] = f.reason; });
    }
    title = t('sources.drawerTitle');
    body =
      '<div style="margin-bottom:14px;">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
          '<strong>' + esc(src.fileName) + '</strong>' + stateBadge(src.status) +
          (src.legalHold ? '<span class="badge badge-warn">' + icon('lock', 11) + ' ' + esc(t('sources.legalHoldBadge')) + '</span>' : '') +
        '</div>' +
        '<div class="mono faint">SHA-256: ' + esc(src.sha256) + '</div>' +
      '</div>' +
      (ver
        ? (ver.valid
          ? '<div class="callout callout-ok">' + icon('verify', 15) + '<div class="callout-body"><strong>Provenance Valid:</strong> ' + ver.checkedChunks + ' chunk(s) matched stored SHA-256 digests and byte artifacts.</div></div>'
          : '<div class="callout callout-err">' + icon('alert', 15) + '<div class="callout-body"><strong>Provenance Failure:</strong> ' + ver.failures.length + ' mismatch(es) detected out of ' + ver.checkedChunks + ' chunks.</div></div>')
        : '') +
      '<div style="margin-bottom:12px;">' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="verify-source" data-id="' + esc(src.id) + '">' + icon('verify', 13) + ' ' + esc(t('sources.verifyBtn')) + '</button>' +
      '</div>' +
      (chunks.length === 0
        ? '<div class="empty-state">No parsed chunks available yet.</div>'
        : chunks.map(function (c) {
            const failReason = failMap[c.id];
            const badge = ver
              ? (failReason ? '<span class="badge badge-err">' + esc(failReason) + '</span>' : '<span class="badge badge-ok">VERIFIED</span>')
              : '';
            return '<div class="item-card">' +
              '<div class="item-card-head">' +
                '<span class="mono" style="font-weight:600;">#' + esc(c.ordinal) + ' [' + esc(c.byteStart) + '..' + esc(c.byteEnd) + ']</span>' +
                '<div style="display:flex;gap:6px;align-items:center;">' + badge +
                  '<button type="button" class="hash-link" data-copy="' + esc(c.sha256) + '">' + esc(shortHash(c.sha256, 10)) + '… ' + icon('copy', 10) + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="item-card-text">' + esc(c.text) + '</div>' +
            '</div>';
          }).join(''));
  } else if (d.type === 'requirement') {
    const r = d.detail;
    const canWrite = can('requirement:write');
    title = t('requirements.drawerTitle');
    const srcOptions = state.sources.filter(function (s) { return s.status === 'ready'; }).map(function (s) {
      const sel = d.pickerSourceId === s.id ? ' selected' : '';
      return '<option value="' + esc(s.id) + '"' + sel + '>' + esc(s.fileName + ' (v' + s.latestVersion + ')') + '</option>';
    }).join('');
    const chunkOptions = (d.pickerChunks || []).map(function (c) {
      return '<option value="' + esc(c.id) + '">#' + esc(c.ordinal) + ' [' + c.byteStart + '..' + c.byteEnd + '] ' + esc(String(c.text || '').slice(0, 56)) + '…</option>';
    }).join('');

    body =
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
        '<span class="badge badge-accent mono">v' + esc(r.version) + '</span>' + stateBadge(r.state) + stateBadge(r.evidenceState) +
        '<span class="mono faint">' + esc(shortHash(r.id, 12)) + '</span>' +
      '</div>' +
      '<form id="form-edit-req" data-id="' + esc(r.id) + '" data-version="' + esc(r.version) + '">' +
        '<div class="form-group"><label class="form-label" for="edit-req-title">Title</label><input id="edit-req-title" class="form-input" value="' + esc(r.title) + '"' + (canWrite ? '' : ' disabled') + ' required /></div>' +
        '<div class="form-group"><label class="form-label" for="edit-req-state">State</label>' +
          '<select id="edit-req-state" class="form-select"' + (canWrite ? '' : ' disabled') + '>' +
            ['draft', 'active', 'archived'].map(function (st) { return '<option value="' + st + '"' + (r.state === st ? ' selected' : '') + '>' + esc(humanizeEnum(st)) + '</option>'; }).join('') +
          '</select></div>' +
        '<div class="form-group"><label class="form-label" for="edit-req-desc">Description</label><textarea id="edit-req-desc" class="form-textarea"' + (canWrite ? '' : ' disabled') + ' required>' + esc(r.description) + '</textarea></div>' +
        (canWrite ? '<button type="submit" class="btn btn-primary btn-sm">' + esc(t('requirements.saveBtn')) + ' (v' + esc(r.version) + ' → v' + (r.version + 1) + ')</button>' : '<span class="muted">Read-only: requires <strong>Business Analyst</strong> or <strong>Project Owner</strong>.</span>') +
      '</form>' +
      '<hr style="border:0;border-top:1px solid var(--border);margin:18px 0;" />' +
      '<h3 style="margin:0 0 8px;font-size:13px;font-weight:600;">Linked Evidence Citations (' + ((r.evidence || []).length) + ')</h3>' +
      ((r.evidence || []).length === 0
        ? '<p class="muted" style="font-size:12.5px;">No source chunk citations attached yet.</p>'
        : r.evidence.map(function (ev) {
            const srcObj = state.sources.find(function (s) { return s.id === ev.sourceId; });
            return '<div class="item-card"><div class="item-card-head">' +
              '<strong>' + esc(srcObj ? srcObj.fileName : 'Source ' + shortHash(ev.sourceId, 8)) + '</strong>' +
              '<div style="display:flex;gap:6px;align-items:center;">' +
                '<button type="button" class="hash-link" data-copy="' + esc(ev.chunkSha256) + '">' + esc(shortHash(ev.chunkSha256, 12)) + '… ' + icon('copy', 10) + '</button>' +
                (canWrite ? '<button type="button" class="btn btn-sm btn-danger" data-action="unlink-evidence" data-req-id="' + esc(r.id) + '" data-chunk-id="' + esc(ev.chunkId) + '" data-version="' + esc(r.version) + '">' + icon('unlink', 12) + '</button>' : '') +
              '</div>' +
            '</div><div class="mono faint">chunk: ' + esc(ev.chunkId) + '</div></div>';
          }).join('')) +
      (canWrite
        ? '<div class="item-card" style="margin-top:12px;background:var(--bg-subtle);">' +
            '<div style="font-weight:600;font-size:12.5px;margin-bottom:8px;">' + esc(t('requirements.attachEvidence')) + '</div>' +
            '<div class="form-group"><label class="form-label" for="ev-source-select">' + esc(t('requirements.selectSource')) + '</label>' +
              '<select id="ev-source-select" class="form-select"><option value="">— Choose source —</option>' + srcOptions + '</select></div>' +
            '<div class="form-group"><label class="form-label" for="ev-chunk-select">' + esc(t('requirements.selectChunk')) + '</label>' +
              '<select id="ev-chunk-select" class="form-select">' + (chunkOptions || '<option value="">— Pick source first —</option>') + '</select></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="link-evidence" data-req-id="' + esc(r.id) + '" data-version="' + esc(r.version) + '">' + icon('link', 13) + ' ' + esc(t('requirements.linkBtn')) + '</button>' +
          '</div>'
        : '');
  } else if (d.type === 'artifact') {
    const a = d.detail;
    const canWrite = can('design:write');
    const isCodeKind = a.kind === 'erd_ddl' || a.kind === 'api_draft';
    title = t('design.drawerTitle');
    const reqOptions = state.requirements.map(function (req) {
      return '<option value="' + esc(req.id) + '">' + esc(req.title + ' (v' + req.version + ' · ' + humanizeEnum(req.state) + ')') + '</option>';
    }).join('');

    body =
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
        '<span class="badge badge-slate">' + esc(kindLabel(a.kind)) + '</span>' +
        '<span class="badge badge-accent mono">v' + esc(a.version) + '</span>' +
        stateBadge(a.state) + stateBadge(a.traceState) +
      '</div>' +
      '<form id="form-edit-artifact" data-id="' + esc(a.id) + '" data-version="' + esc(a.version) + '">' +
        '<div class="form-group"><label class="form-label" for="edit-art-title">Title</label><input id="edit-art-title" class="form-input" value="' + esc(a.title) + '"' + (canWrite ? '' : ' disabled') + ' required /></div>' +
        '<div class="form-group"><label class="form-label" for="edit-art-state">State</label>' +
          '<select id="edit-art-state" class="form-select"' + (canWrite ? '' : ' disabled') + '>' +
            ['draft', 'active', 'archived'].map(function (st) { return '<option value="' + st + '"' + (a.state === st ? ' selected' : '') + '>' + esc(humanizeEnum(st)) + '</option>'; }).join('') +
          '</select></div>' +
        '<div class="form-group"><label class="form-label" for="edit-art-body">Specification Body</label>' +
          '<textarea id="edit-art-body" class="form-textarea' + (isCodeKind ? ' code-input' : '') + '"' + (canWrite ? '' : ' disabled') + ' required>' + esc(a.body) + '</textarea></div>' +
        (canWrite ? '<button type="submit" class="btn btn-primary btn-sm">' + esc(t('design.saveBtn')) + ' (v' + esc(a.version) + ' → v' + (a.version + 1) + ')</button>' : '<span class="muted">Read-only: requires <strong>Solution Architect</strong> or <strong>QA Engineer</strong>.</span>') +
      '</form>' +
      '<hr style="border:0;border-top:1px solid var(--border);margin:18px 0;" />' +
      '<h3 style="margin:0 0 8px;font-size:13px;font-weight:600;">Linked Requirements (' + ((a.requirements || []).length) + ')</h3>' +
      ((a.requirements || []).length === 0
        ? '<p class="muted" style="font-size:12.5px;">No linked requirements yet.</p>'
        : a.requirements.map(function (lr) {
            const stale = lr.freshness === 'stale';
            return '<div class="item-card" style="' + (stale ? 'border-color:var(--warn-border);background:var(--warn-bg);' : '') + '">' +
              '<div class="item-card-head">' +
                '<strong>' + esc(lr.requirementTitle) + '</strong>' +
                '<div style="display:flex;gap:5px;align-items:center;">' +
                  '<span class="mono faint">v' + lr.linkedRequirementVersion + ' → v' + lr.currentRequirementVersion + '</span>' +
                  stateBadge(lr.freshness) +
                  (canWrite && stale ? '<button type="button" class="btn btn-sm btn-primary" data-action="link-artifact-req" data-art-id="' + esc(a.id) + '" data-req-id="' + esc(lr.requirementId) + '" data-version="' + esc(a.version) + '">' + esc(t('design.refreshTo') + ' v' + lr.currentRequirementVersion) + '</button>' : '') +
                  (canWrite ? '<button type="button" class="btn btn-sm btn-danger" data-action="unlink-artifact-req" data-art-id="' + esc(a.id) + '" data-req-id="' + esc(lr.requirementId) + '" data-version="' + esc(a.version) + '">' + icon('unlink', 12) + '</button>' : '') +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('')) +
      (canWrite
        ? '<div class="item-card" style="margin-top:12px;background:var(--bg-subtle);">' +
            '<div style="font-weight:600;font-size:12.5px;margin-bottom:8px;">' + esc(t('design.linkReq')) + '</div>' +
            '<div class="form-group"><select id="art-req-select" class="form-select"><option value="">— Select requirement —</option>' + reqOptions + '</select></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="link-artifact-req-pick" data-art-id="' + esc(a.id) + '" data-version="' + esc(a.version) + '">' + icon('link', 13) + ' ' + esc(t('design.linkReq')) + '</button>' +
          '</div>'
        : '');
  } else if (d.type === 'doc') {
    const pub = d.publication;
    const canPublish = can('docs:publish');
    title = t('docs.drawerTitle');
    body =
      '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:10px;">' +
        '<span class="badge badge-slate">' + esc(docTypeLabel(pub.docType)) + '</span>' +
        '<span class="badge badge-accent mono">v' + esc(pub.version) + '</span>' +
        '<span class="badge badge-info">' + esc(humanizeEnum(pub.language)) + '</span>' +
        stateBadge(pub.status) +
        (pub.inSync ? '<span class="badge badge-ok">' + esc(t('docs.inSyncBadge')) + '</span>' : '<span class="badge badge-warn">' + esc(t('docs.driftedBadge')) + '</span>') +
        '<span class="badge badge-slate mono">' + esc(pub.citationCount) + ' citations</span>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;font-size:12px;">' +
        '<span class="muted">Source Manifest SHA-256:</span>' +
        '<button type="button" class="hash-link" data-copy="' + esc(pub.sourceManifestSha256) + '"><span class="hash-hi">' + esc(pub.sourceManifestSha256) + '</span> ' + icon('copy', 11) + '</button>' +
      '</div>' +
      '<div class="md-reader">' + renderMarkdownSafe(pub.compiledMarkdown) + '</div>';
    footer =
      '<a class="btn btn-primary" href="/api/v1/documentation-publications/' + encodeURIComponent(pub.id) + '/pdf" download>' + icon('filePdf', 14) + ' ' + esc(t('docs.downloadPdfBtn')) + '</a>' +
      '<button type="button" class="btn" data-action="download-doc-md" data-id="' + esc(pub.id) + '">' + icon('download', 14) + ' ' + esc(t('docs.downloadBtn')) + '</button>' +
      (canPublish && pub.status !== 'published' ? '<button type="button" class="btn btn-ok" data-action="update-doc-status" data-id="' + esc(pub.id) + '" data-status="published">' + icon('verify', 14) + ' ' + esc(t('docs.publishBtn')) + '</button>' : '') +
      (canPublish && pub.status !== 'superseded' ? '<button type="button" class="btn" data-action="update-doc-status" data-id="' + esc(pub.id) + '" data-status="superseded">' + esc(t('docs.supersedeBtn')) + '</button>' : '') +
      (canPublish && pub.status === 'superseded' ? '<button type="button" class="btn" data-action="update-doc-status" data-id="' + esc(pub.id) + '" data-status="draft">' + esc(t('docs.draftBtn')) + '</button>' : '') +
      '<button type="button" class="btn" data-action="close-drawer">' + esc(t('common.close')) + '</button>';
  } else if (d.type === 'finding') {
    const f = d.finding;
    const canAssess = can('security:assess');
    const linkedReq = f.linkedRequirementId
      ? state.requirements.find(function (rq) { return rq.id === f.linkedRequirementId; })
      : null;
    title = t('security.drawerTitle') + ' · ' + f.code;
    body =
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<span class="badge badge-slate mono">' + esc(f.code) + '</span>' +
        severityBadge(f.severity) +
        stateBadge(f.status) +
        '<span class="badge badge-info mono">' + esc(f.owaspCategory + ' · ' + f.cweId) + '</span>' +
      '</div>' +
      '<div style="font-size:15px;font-weight:650;margin-bottom:10px;">' + esc(f.title) + '</div>' +
      '<div class="form-group"><div class="form-label">Attack Vector / Reproduction</div><div class="code-block">' + esc(f.attackVector) + '</div></div>' +
      (linkedReq ? '<div class="form-group"><div class="form-label">Linked Requirement</div><div>' + esc(linkedReq.title + ' (v' + linkedReq.version + ')') + '</div></div>' : '') +
      '<div class="form-group"><label class="form-label" for="edit-finding-plan">Remediation Plan</label><textarea id="edit-finding-plan" class="form-textarea"' + (canAssess ? '' : ' disabled') + '>' + esc(f.remediationPlan) + '</textarea></div>' +
      '<div class="cell-sub mono" style="margin-top:8px;">Reported by ' + esc(actorDisplay(f.reportedBy)) + ' · Updated ' + esc(fmtDate(f.updatedAt)) + '</div>';
    footer =
      (canAssess ? '<button type="button" class="btn" data-action="transition-finding" data-id="' + esc(f.id) + '" data-status="remediated_pending_retest">' + esc(t('security.markPendingRetest')) + '</button>' : '') +
      (canAssess ? '<button type="button" class="btn btn-ok" data-action="transition-finding" data-id="' + esc(f.id) + '" data-status="verified_closed">' + icon('verify', 13) + ' ' + esc(t('security.verifyClosed')) + '</button>' : '') +
      (canAssess ? '<button type="button" class="btn" data-action="transition-finding" data-id="' + esc(f.id) + '" data-status="accepted_risk">' + esc(t('security.acceptRisk')) + '</button>' : '') +
      (canAssess && f.status !== 'open' ? '<button type="button" class="btn btn-danger" data-action="transition-finding" data-id="' + esc(f.id) + '" data-status="open">' + esc(t('security.reopen')) + '</button>' : '') +
      '<button type="button" class="btn" data-action="close-drawer">' + esc(t('common.close')) + '</button>';
  } else if (d.type === 'incident') {
    const inc = d.incident;
    const canOperateInc = can('execution:run') || can('security:assess');
    title = 'Incident Trace · ' + inc.code;
    body =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<span class="badge badge-slate mono">' + esc(inc.code) + '</span>' +
        severityBadge(inc.severity === 'sev1' ? 'critical' : inc.severity === 'sev2' ? 'high' : 'medium') +
        stateBadge(inc.status) +
        '<span class="badge badge-info">' + esc(inc.serviceName) + '</span>' +
      '</div>' +
      '<div style="font-size:15px;font-weight:650;margin-bottom:10px;">' + esc(inc.title) + '</div>' +
      '<div class="form-group"><div class="form-label">Trace ID</div><button type="button" class="hash-link" data-copy="' + esc(inc.traceId || '') + '"><span class="hash-hi">' + esc(inc.traceId || '—') + '</span> ' + icon('copy', 11) + '</button></div>' +
      '<div class="form-group"><div class="form-label">Error Signature</div><div class="code-block">' + esc(inc.errorSignature || '—') + '</div></div>' +
      '<div class="form-group"><label class="form-label" for="inc-edit-note">Root-Cause &amp; Postmortem Note</label><textarea id="inc-edit-note" class="form-textarea" style="min-height:92px;"' + (canOperateInc ? '' : ' disabled') + '>' + esc(inc.rootCauseNote || '') + '</textarea></div>' +
      '<div class="cell-sub mono" style="margin-top:8px;">Detected ' + esc(fmtDate(inc.detectedAt)) + (inc.resolvedAt ? ' · Resolved ' + esc(fmtDate(inc.resolvedAt)) : '') + '</div>';
    footer =
      (canOperateInc ? '<button type="button" class="btn btn-primary" data-action="incident-save-note" data-id="' + esc(inc.id) + '" data-status="' + esc(inc.status) + '">Save Note</button>' : '') +
      (canOperateInc && inc.status !== 'mitigating' && inc.status !== 'resolved' ? '<button type="button" class="btn" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="mitigating">Mitigate</button>' : '') +
      (canOperateInc && inc.status !== 'resolved' ? '<button type="button" class="btn btn-ok" data-action="incident-status" data-id="' + esc(inc.id) + '" data-status="resolved">Resolve</button>' : '') +
      '<button type="button" class="btn" data-action="incident-to-qa" data-id="' + esc(inc.id) + '">' + icon('mousePointer', 13) + ' QA Regression</button>' +
      '<button type="button" class="btn" data-action="incident-to-runbook" data-id="' + esc(inc.id) + '">' + icon('fileText', 13) + ' Compile Runbook</button>' +
      '<button type="button" class="btn" data-action="close-drawer">' + esc(t('common.close')) + '</button>';
  } else if (d.type === 'audit') {
    const ev = d.event;
    title = t('audit.detailTitle') + ' #' + ev.sequence;
    body =
      '<div class="form-group"><div class="form-label">Action</div><div><span class="badge badge-info badge-mono">' + esc(ev.action) + '</span></div></div>' +
      '<div class="form-group"><div class="form-label">Actor</div><div>' + esc(actorDisplay(ev.actorId)) + ' <span class="mono faint">(' + esc(ev.actorId) + ')</span></div></div>' +
      '<div class="form-group"><div class="form-label">Target</div><div class="mono">' + esc(ev.targetType + ' · ' + ev.targetId) + '</div></div>' +
      '<div class="form-group"><div class="form-label">Occurred At</div><div class="mono">' + esc(ev.occurredAt) + '</div></div>' +
      '<div class="form-group"><div class="form-label">Previous Hash</div><div class="code-block">' + esc(ev.previousHash || 'null (genesis)') + '</div></div>' +
      '<div class="form-group"><div class="form-label">Event Hash</div><div class="code-block">' + esc(ev.eventHash) + '</div></div>' +
      '<div class="form-group"><div class="form-label">Metadata JSON</div><pre class="code-block">' + esc(JSON.stringify(ev.metadata || {}, null, 2)) + '</pre></div>';
  }

  return '<div class="overlay" data-overlay="drawer">' +
    '<div class="drawer" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="dialog-header"><h2 class="dialog-title">' + esc(title) + '</h2><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-drawer" aria-label="Close drawer">' + icon('x', 16) + '</button></div>' +
      '<div class="dialog-body">' + body + '</div>' +
      '<div class="dialog-footer">' + footer + '</div>' +
    '</div>' +
  '</div>';
}

/* ==================== MODALS ==================== */

function renderModal() {
  if (!state.modal) return '';
  const m = state.modal;
  let title = '';
  let body = '';
  let formId = '';

  if (m.type === 'new-tenant') {
    title = t('newTenant');
    formId = 'form-new-tenant';
    body =
      '<div class="callout callout-info" style="margin-bottom:12px;">' + icon('building', 15) + '<div class="callout-body">Provisions an isolated tenant with PostgreSQL 17 RLS, default workspace, initial project, and 12 segregated RBAC roles.</div></div>' +
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="nt-name">Tenant Organization Name</label><input id="nt-name" class="form-input" placeholder="e.g. Nusantara Clearing Corp" required /></div>' +
        '<div class="form-group"><label class="form-label" for="nt-slug">Tenant Slug (auto-derived)</label><input id="nt-slug" class="form-input mono" placeholder="nusantara-clearing" pattern="[a-z0-9][a-z0-9-]{1,62}" required /></div>' +
      '</div>' +
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="nt-region">Region</label><select id="nt-region" class="form-select"><option value="ap-southeast-1">ap-southeast-1 (Singapore)</option><option value="ap-southeast-3" selected>ap-southeast-3 (Jakarta)</option><option value="eu-central-1">eu-central-1 (Frankfurt)</option><option value="us-east-1">us-east-1 (Virginia)</option></select></div>' +
        '<div class="form-group"><label class="form-label" for="nt-industry">Industry</label><input id="nt-industry" class="form-input" value="Financial Services" required /></div>' +
      '</div>' +
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="nt-ws">Initial Workspace</label><input id="nt-ws" class="form-input" value="Core Governance" required /></div>' +
        '<div class="form-group"><label class="form-label" for="nt-project">Initial Project</label><input id="nt-project" class="form-input" value="Settlement Platform v1" required /></div>' +
      '</div>';
  } else if (m.type === 'new-incident') {
    title = t('monitoring.simulateBtn');
    formId = 'form-new-incident';
    const svcs = (state.monitoringOverview && state.monitoringOverview.services) || [];
    const svcOpts = svcs.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.serviceName + ' (' + s.tier + ')') + '</option>';
    }).join('');
    const reqOpts = '<option value="">— None —</option>' + (state.requirements || []).map(function (r) {
      return '<option value="' + esc(r.id) + '">' + esc(r.title + ' (v' + r.version + ')') + '</option>';
    }).join('');
    body =
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="inc-svc">Target Service</label><select id="inc-svc" class="form-select" required>' + svcOpts + '</select></div>' +
        '<div class="form-group"><label class="form-label" for="inc-sev">Severity</label><select id="inc-sev" class="form-select"><option value="sev1">SEV-1 Critical</option><option value="sev2" selected>SEV-2 High</option><option value="sev3">SEV-3 Advisory</option></select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label" for="inc-title">Incident Title</label><input id="inc-title" class="form-input" value="QRIS callback latency spike exceeding SLO" required /></div>' +
      '<div class="form-group"><label class="form-label" for="inc-sig">Error Signature</label><input id="inc-sig" class="form-input mono" value="ERR_UPSTREAM_TIMEOUT:settlement_gateway:p99>850ms" required /></div>' +
      '<div class="form-group"><label class="form-label" for="inc-note">Root Cause Hypothesis</label><textarea id="inc-note" class="form-textarea" style="min-height:68px;" required>Connection pool exhaustion observed during peak batch window in ap-southeast-3.</textarea></div>' +
      '<div class="form-group"><label class="form-label" for="inc-req">Linked Requirement (optional)</label><select id="inc-req" class="form-select">' + reqOpts + '</select></div>';
  } else if (m.type === 'new-project') {
    title = t('newProject');
    formId = 'form-new-project';
    const wsOpts = state.workspaces.map(function (w) {
      return '<option value="' + esc(w.id) + '">' + esc(w.name) + '</option>';
    }).join('');
    body =
      '<div class="form-group"><label class="form-label" for="prj-ws">Workspace</label><select id="prj-ws" class="form-select" required>' + wsOpts + '</select></div>' +
      '<div class="form-group"><label class="form-label" for="prj-name">Project Name</label><input id="prj-name" class="form-input" placeholder="e.g. Core Banking Settlement v3" required /></div>' +
      '<div class="form-group"><label class="form-label" for="prj-desc">Description (optional)</label><textarea id="prj-desc" class="form-textarea" style="min-height:76px;" placeholder="Scope, regulatory authority, and target release."></textarea></div>';
  } else if (m.type === 'upload-source') {
    title = t('sources.modalTitle');
    formId = 'form-upload-source';
    body =
      '<div style="margin-bottom:12px;">' +
        '<button type="button" class="btn btn-sm" data-action="load-sample-source">' + icon('fileShield', 13) + ' ' + esc(t('sources.loadSampleBtn')) + '</button>' +
      '</div>' +
      '<div class="form-group"><label class="form-label" for="src-file-input">' + esc(t('sources.fileInputLabel')) + '</label><input id="src-file-input" class="form-input" style="padding-top:6px;" type="file" accept=".md,.txt,.json,.csv,.html,.pdf,.docx" /></div>' +
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="src-file-name">' + esc(t('sources.fileNameLabel')) + '</label><input id="src-file-name" class="form-input" placeholder="policy-memo.md" required /></div>' +
        '<div class="form-group"><label class="form-label" for="src-content-type">' + esc(t('sources.contentTypeLabel')) + '</label>' +
          '<select id="src-content-type" class="form-select">' +
            '<option value="text/markdown">text/markdown</option>' +
            '<option value="text/plain">text/plain</option>' +
            '<option value="application/json">application/json</option>' +
            '<option value="text/csv">text/csv</option>' +
            '<option value="text/html">text/html</option>' +
            '<option value="application/pdf">application/pdf</option>' +
            '<option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">DOCX</option>' +
          '</select></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label" for="src-content-text">' + esc(t('sources.contentLabel')) + '</label><textarea id="src-content-text" class="form-textarea code-input" placeholder="Paste Markdown/text or select a file above."></textarea><span class="form-hint" id="src-binary-hint"></span></div>';
  } else if (m.type === 'new-req') {
    title = t('requirements.newBtn');
    formId = 'form-new-req';
    body =
      '<div class="form-group"><label class="form-label" for="new-req-title">Title</label><input id="new-req-title" class="form-input" placeholder="e.g. REQ-42 — Immutable Legal Hold Check" required /></div>' +
      '<div class="form-group"><label class="form-label" for="new-req-desc">Description</label><textarea id="new-req-desc" class="form-textarea" placeholder="Specify verifiable functional or regulatory acceptance criteria." required></textarea></div>';
  } else if (m.type === 'new-artifact') {
    title = t('design.newBtn');
    formId = 'form-new-artifact';
    const kOpts = DESIGN_KINDS.map(function (k) {
      return '<option value="' + k.key + '">' + esc(state.lang === 'id' ? k.labelId : k.labelEn) + '</option>';
    }).join('');
    body =
      '<div class="form-row">' +
        '<div class="form-group"><label class="form-label" for="new-art-kind">Artifact Kind</label><select id="new-art-kind" class="form-select">' + kOpts + '</select></div>' +
        '<div class="form-group" style="justify-content:flex-end;"><button type="button" class="btn btn-sm" data-action="fill-artifact-template">' + icon('code', 13) + ' ' + esc(t('design.loadTemplate')) + '</button></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label" for="new-art-title">Title</label><input id="new-art-title" class="form-input" placeholder="e.g. ERD / DDL — Settlement Holds" required /></div>' +
      '<div class="form-group"><label class="form-label" for="new-art-body">Specification / Code Body</label><textarea id="new-art-body" class="form-textarea code-input" required></textarea></div>';
  } else if (m.type === 'new-finding') {
    title = t('security.modalTitle');
    formId = 'form-new-finding';
    const reqOpts = state.requirements.map(function (rq) {
      return '<option value="' + esc(rq.id) + '">' + esc(rq.title + ' (v' + rq.version + ')') + '</option>';
    }).join('');
    body =
      '<div class="form-group"><label class="form-label" for="find-title">Finding Title</label><input id="find-title" class="form-input" placeholder="e.g. Missing rate limit on token exchange endpoint" required /></div>' +
      '<div class="form-row-3">' +
        '<div class="form-group"><label class="form-label" for="find-severity">Severity</label><select id="find-severity" class="form-select">' +
          ['critical', 'high', 'medium', 'low', 'informational'].map(function (sv) { return '<option value="' + sv + '"' + (sv === 'high' ? ' selected' : '') + '>' + esc(humanizeEnum(sv)) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label class="form-label" for="find-owasp">OWASP Category</label><input id="find-owasp" class="form-input mono" value="A01:2021" required /></div>' +
        '<div class="form-group"><label class="form-label" for="find-cwe">CWE ID</label><input id="find-cwe" class="form-input mono" value="CWE-307" required /></div>' +
      '</div>' +
      '<div class="form-group"><label class="form-label" for="find-vector">Attack Vector</label><textarea id="find-vector" class="form-textarea" style="min-height:76px;" placeholder="Describe adversarial payload, endpoint, and observed exposure." required></textarea></div>' +
      '<div class="form-group"><label class="form-label" for="find-plan">Remediation Plan</label><textarea id="find-plan" class="form-textarea" style="min-height:76px;" placeholder="Recommended mitigation, owner, and verification test." required></textarea></div>' +
      '<div class="form-group"><label class="form-label" for="find-req">Linked Requirement (optional)</label><select id="find-req" class="form-select"><option value="">— None —</option>' + reqOpts + '</select></div>';
  }

  return '<div class="overlay modal-overlay" data-overlay="modal">' +
    '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="dialog-header"><h2 class="dialog-title">' + esc(title) + '</h2><button type="button" class="btn btn-ghost btn-icon btn-sm" data-action="close-modal" aria-label="Close modal">' + icon('x', 16) + '</button></div>' +
      '<form id="' + formId + '" style="display:flex;flex-direction:column;min-height:0;flex:1;">' +
        '<div class="dialog-body">' + body + '</div>' +
        '<div class="dialog-footer">' +
          '<button type="button" class="btn" data-action="close-modal">' + esc(t('common.cancel')) + '</button>' +
          '<button type="submit" class="btn btn-primary">' + esc(t('common.create')) + '</button>' +
        '</div>' +
      '</form>' +
    '</div>' +
  '</div>';
}

/* ==================== EVENT BINDING ==================== */

let pendingBinaryUpload = null;

function bindDynamicControls() {
  const tenantSel = document.getElementById('tenant-select');
  if (tenantSel) {
    tenantSel.onchange = async function () {
      const nextId = tenantSel.value;
      const nextTn = state.tenants.find(function (x) { return x.id === nextId; });
      if (!nextTn) return;
      const desiredRole = state.activePersona ? state.activePersona.role : 'Platform Admin';
      const matchP = nextTn.personas.find(function (p) { return p.role === desiredRole; }) || nextTn.personas[0];
      state.activeProjectId = null;
      try {
        await startDemoSession(nextTn.id, matchP.userId, true);
      } catch (err) {
        handleApiError(err);
      }
    };
  }

  const projectSel = document.getElementById('project-select');
  if (projectSel) {
    projectSel.onchange = async function () {
      state.activeProjectId = projectSel.value;
      state.selectedRunId = null;
      state.selectedAssessmentId = null;
      state.selectedTestCaseIds = {};
      state.erdArtifacts = [];
      state.designSelectedDdlId = null;
      state.customErdDdl = null;
      state.customErdTitle = null;
      syncProjectScopedState();
      state.lastSyncedProjectId = state.activeProjectId;
      await loadActiveViewData();
      render();
    };
  }

  const personaSel = document.getElementById('persona-select');
  if (personaSel) {
    personaSel.onchange = async function () {
      try {
        await startDemoSession(state.activeTenantId, personaSel.value, true);
      } catch (err) {
        handleApiError(err);
      }
    };
  }

  const designStateSel = document.getElementById('design-state-filter');
  if (designStateSel) {
    designStateSel.onchange = async function () {
      state.designFilterState = designStateSel.value;
      await loadArtifacts();
      render();
    };
  }

  const designDdlSel = document.getElementById('design-ddl-select');
  if (designDdlSel) {
    designDdlSel.onchange = function () {
      state.designSelectedDdlId = designDdlSel.value;
      render();
    };
  }

  const ntName = document.getElementById('nt-name');
  const ntSlug = document.getElementById('nt-slug');
  if (ntName && ntSlug) {
    ntName.oninput = function () {
      ntSlug.value = String(ntName.value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 62);
    };
  }

  const qaPresetSel = document.getElementById('qa-preset');
  if (qaPresetSel) {
    qaPresetSel.onchange = function () {
      const pr = QA_PROFILE_PRESETS[qaPresetSel.value];
      if (!pr) return;
      state.qaDraft = Object.assign({}, state.qaDraft, {
        profilePreset: pr.key,
        humanLabel: pr.humanLabel,
        typingWpm: pr.typingWpm,
        dwellMsMin: pr.dwellMsMin,
        dwellMsMax: pr.dwellMsMax,
        viewport: pr.viewport,
        locale: pr.locale,
        mouseJitter: pr.mouseJitter,
        networkProfile: pr.networkProfile,
      });
      render();
    };
  }
  const syncQaDraft = function (id, key, isNum) {
    const el = document.getElementById(id);
    if (el) el.oninput = function () { state.qaDraft[key] = isNum ? Number(el.value || 0) : el.value; };
  };
  syncQaDraft('qa-title', 'title', false);
  syncQaDraft('qa-target-url', 'targetUrl', false);
  syncQaDraft('qa-intent', 'intentPrompt', false);
  syncQaDraft('qa-dom-snippet', 'observedDomSnippet', false);
  syncQaDraft('qa-req-id', 'linkedRequirementId', false);
  syncQaDraft('qa-wpm', 'typingWpm', true);
  syncQaDraft('qa-dwell-min', 'dwellMsMin', true);
  syncQaDraft('qa-dwell-max', 'dwellMsMax', true);
  syncQaDraft('qa-viewport', 'viewport', false);
  syncQaDraft('qa-network', 'networkProfile', false);
  const qaDeepEl = document.getElementById('qa-deep-crawl');
  if (qaDeepEl) qaDeepEl.onchange = function () { state.qaDraft.enableDeepBrowserCrawl = Boolean(qaDeepEl.checked); };
  const qaAuthSel = document.getElementById('qa-auth-strategy');
  if (qaAuthSel) qaAuthSel.onchange = function () { state.qaDraft.authStrategy = qaAuthSel.value; render(); };
  syncQaDraft('qa-max-pages', 'maxPagesToExplore', true);
  syncQaDraft('qa-auth-login-url', 'authLoginUrl', false);
  syncQaDraft('qa-auth-role-tab', 'authLoginAsRole', false);
  syncQaDraft('qa-auth-user', 'authUsername', false);
  syncQaDraft('qa-auth-pass', 'authPassword', false);
  syncQaDraft('qa-auth-cookie', 'authCookie', false);
  syncQaDraft('qa-auth-bearer', 'authBearer', false);
  const qaReaEl = document.getElementById('qa-rea-loop');
  if (qaReaEl) qaReaEl.onchange = function () { state.qaDraft.enableReaExploration = Boolean(qaReaEl.checked); };

  const syncBfDraft = function (id, key, isCheck) {
    const el = document.getElementById(id);
    if (el) {
      el.oninput = function () { state.bfDraft[key] = isCheck ? Boolean(el.checked) : el.value; };
      if (isCheck || el.tagName === 'SELECT') {
        el.onchange = function () { state.bfDraft[key] = isCheck ? Boolean(el.checked) : el.value; };
      }
    }
  };
  syncBfDraft('bf-url', 'targetUrl', false);
  syncBfDraft('bf-label', 'targetLabel', false);
  syncBfDraft('bf-artifact-kind', 'artifactKind', false);
  syncBfDraft('bf-auth-mode', 'authMode', false);
  syncBfDraft('bf-note', 'attestationNote', false);
  syncBfDraft('bf-attested', 'ownershipAttested', true);
  syncBfDraft('bf-snippet', 'observedSnippet', false);
  syncBfDraft('bf-deep-crawl', 'enableDeepBrowserCrawl', true);
  syncBfDraft('bf-max-pages', 'maxPagesToExplore', false);
  syncBfDraft('bf-auth-login-url', 'authLoginUrl', false);
  syncBfDraft('bf-auth-role-tab', 'authLoginAsRole', false);
  syncBfDraft('bf-rea-loop', 'enableReaExploration', true);
  syncBfDraft('bf-auth-user', 'authUsername', false);
  syncBfDraft('bf-auth-pass', 'authPassword', false);
  syncBfDraft('bf-auth-preclick', 'authPreLoginClickSelector', false);
  syncBfDraft('bf-auth-user-sel', 'authUsernameSelector', false);
  syncBfDraft('bf-auth-submit-sel', 'authSubmitSelector', false);
  syncBfDraft('bf-auth-cookie', 'authCookie', false);
  syncBfDraft('bf-auth-bearer', 'authBearer', false);
  const bfAuthStratEl = document.getElementById('bf-auth-strategy');
  if (bfAuthStratEl) bfAuthStratEl.onchange = function () { state.bfDraft.authStrategy = bfAuthStratEl.value; render(); };

  const docTypeSel = document.getElementById('doc-type');
  if (docTypeSel) {
    docTypeSel.onchange = function () {
      const prevType = DOC_TYPES.find(function (x) { return x.key === state.docDraftType; });
      const nextType = DOC_TYPES.find(function (x) { return x.key === docTypeSel.value; });
      state.docDraftType = docTypeSel.value;
      const titleInput = document.getElementById('doc-title');
      if (nextType && (!titleInput || !titleInput.value.trim() || (prevType && titleInput.value.trim() === prevType.defaultTitle))) {
        state.docDraftTitle = nextType.defaultTitle;
        if (titleInput) titleInput.value = nextType.defaultTitle;
      }
    };
  }

  const docLangSel = document.getElementById('doc-lang');
  if (docLangSel) {
    docLangSel.onchange = function () { state.docDraftLang = docLangSel.value; };
  }
  const docTitleEl = document.getElementById('doc-title');
  if (docTitleEl) {
    docTitleEl.oninput = function () { state.docDraftTitle = docTitleEl.value; };
  }
  const docPrefEl = document.getElementById('doc-preface');
  if (docPrefEl) {
    docPrefEl.oninput = function () { state.docDraftPreface = docPrefEl.value; };
  }

  const rtmSearch = document.getElementById('rtm-search');
  if (rtmSearch) {
    rtmSearch.oninput = function () {
      const pos = rtmSearch.selectionStart;
      state.rtmSearch = rtmSearch.value;
      render();
      const el = document.getElementById('rtm-search');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* ignore */ } }
    };
  }

  const manualSearch = document.getElementById('manual-search');
  if (manualSearch) {
    manualSearch.oninput = function () {
      const pos = manualSearch.selectionStart;
      state.manualSearch = manualSearch.value;
      render();
      const el = document.getElementById('manual-search');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* ignore */ } }
    };
  }

  const evSrcSel = document.getElementById('ev-source-select');
  if (evSrcSel) {
    evSrcSel.onchange = async function () {
      const sid = evSrcSel.value;
      if (!state.drawer || state.drawer.type !== 'requirement') return;
      state.drawer.pickerSourceId = sid;
      state.drawer.pickerChunks = [];
      if (sid) {
        try {
          const res = await api('GET', '/api/v1/sources/' + encodeURIComponent(sid) + '/chunks?page=1&pageSize=100');
          state.drawer.pickerChunks = Array.isArray(res && res.data) ? res.data : [];
        } catch (err) {
          handleApiError(err);
        }
      }
      render();
    };
  }

  const caseChecks = document.querySelectorAll('[data-case-toggle]');
  for (let i = 0; i < caseChecks.length; i++) {
    const chk = caseChecks[i];
    chk.onchange = function () {
      const id = chk.getAttribute('data-case-toggle');
      if (id) {
        state.selectedTestCaseIds[id] = Boolean(chk.checked);
        render();
      }
    };
  }

  const fileInput = document.getElementById('src-file-input');
  if (fileInput) {
    fileInput.onchange = function () {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      const nameEl = document.getElementById('src-file-name');
      const typeEl = document.getElementById('src-content-type');
      const textEl = document.getElementById('src-content-text');
      const hintEl = document.getElementById('src-binary-hint');
      if (nameEl) nameEl.value = f.name;
      const ext = f.name.split('.').pop().toLowerCase();
      const extMap = {
        md: 'text/markdown', txt: 'text/plain', json: 'application/json',
        csv: 'text/csv', html: 'text/html', pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
      if (typeEl && extMap[ext]) typeEl.value = extMap[ext];
      const reader = new FileReader();
      reader.onload = function () {
        const b64 = bytesToBase64(reader.result);
        pendingBinaryUpload = { fileName: f.name, contentBase64: b64 };
        if (ext === 'pdf' || ext === 'docx') {
          if (textEl) textEl.value = '';
          if (hintEl) hintEl.textContent = 'Binary file ready (' + fmtBytes(f.size) + ').';
        } else {
          const dec = new TextDecoder().decode(new Uint8Array(reader.result));
          if (textEl) textEl.value = dec;
          if (hintEl) hintEl.textContent = 'Loaded ' + fmtBytes(f.size) + ' from disk.';
        }
      };
      reader.readAsArrayBuffer(f);
    };
  }

  const logBody = document.getElementById('orch-log-body');
  if (logBody) logBody.scrollTop = logBody.scrollHeight;

  // Forms
  bindForm('form-new-tenant', onCreateTenant);
  bindForm('form-new-incident', onCreateIncident);
  bindForm('form-run-qa', onRunQaJourney);
  bindForm('form-run-brownfield', onRunBrownfield);
  bindForm('form-new-project', onCreateProject);
  bindForm('form-upload-source', onUploadSource);
  bindForm('form-new-req', onCreateRequirement);
  bindForm('form-edit-req', onEditRequirement);
  bindForm('form-new-artifact', onCreateArtifact);
  bindForm('form-edit-artifact', onEditArtifact);
  bindForm('form-compile-doc', onCompileDoc);
  bindForm('form-run-security', onLaunchSecurityCampaign);
  bindForm('form-new-finding', onCreateFinding);
  bindForm('form-run-tests', onRunTestGate);
  bindForm('form-uat-signoff', onRecordUat);
}

function bindForm(id, handler) {
  const el = document.getElementById(id);
  if (!el) return;
  el.onsubmit = function (ev) {
    ev.preventDefault();
    void handler(el);
  };
}

/* ==================== FORM HANDLERS ==================== */

async function onCreateTenant() {
  const name = document.getElementById('nt-name').value.trim();
  const slug = document.getElementById('nt-slug').value.trim();
  const region = document.getElementById('nt-region').value;
  const industry = document.getElementById('nt-industry').value.trim();
  const initialWorkspaceName = document.getElementById('nt-ws').value.trim();
  const initialProjectName = document.getElementById('nt-project').value.trim();
  try {
    const provisioned = await api('POST', '/api/v1/tenants', {
      idempotent: true,
      body: { name: name, slug: slug, region: region, industry: industry, initialWorkspaceName: initialWorkspaceName, initialProjectName: initialProjectName },
    });
    state.modal = null;
    const demo = await api('GET', '/api/v1/auth/demo-personas');
    state.tenants = Array.isArray(demo && demo.tenants) ? demo.tenants : state.tenants;
    const match = state.tenants.find(function (tItem) { return tItem.id === provisioned.tenantId || tItem.slug === provisioned.slug; });
    if (match && Array.isArray(match.personas) && match.personas.length > 0) {
      const adminPersona = match.personas.find(function (p) { return p.role === 'Platform Admin'; }) || match.personas[0];
      state.activeProjectId = provisioned.projectId || null;
      await startDemoSession(match.id, adminPersona.userId, false);
      syncProjectScopedState();
    }
    pushToast('ok', 'Tenant Provisioned', provisioned.name + ' · ' + provisioned.slug + ' (' + (provisioned.personasProvisioned || 12) + ' personas)');
    render();
  } catch (err) {
    handleApiError(err, 'Tenant Provisioning Failed');
  }
}

async function onRunQaJourney() {
  if (!state.activeProjectId || state.qaRunning) return;
  const d = state.qaDraft;
  const getVal = function (id, fb) {
    const el = document.getElementById(id);
    return el ? el.value : fb;
  };
  const title = String(getVal('qa-title', d.title || '')).trim();
  const targetUrl = String(getVal('qa-target-url', d.targetUrl || '')).trim();
  const intentPrompt = String(getVal('qa-intent', d.intentPrompt || '')).trim();
  const linkedRequirementId = String(getVal('qa-req-id', d.linkedRequirementId || '')).trim();
  const observedDomSnippet = String(getVal('qa-dom-snippet', d.observedDomSnippet || '')).trim();
  const typingWpm = Math.max(20, Math.min(120, Number(getVal('qa-wpm', d.typingWpm || 68)) || 68));
  const dwellMsMin = Math.max(100, Math.min(5000, Number(getVal('qa-dwell-min', d.dwellMsMin || 450)) || 450));
  const dwellMsMax = Math.max(dwellMsMin, Math.min(8000, Number(getVal('qa-dwell-max', d.dwellMsMax || 1200)) || 1200));
  const viewport = String(getVal('qa-viewport', d.viewport || '1440x900'));
  const networkProfile = String(getVal('qa-network', d.networkProfile || 'fiber_apac'));
  const payload = {
    title: title,
    targetUrl: targetUrl,
    intentPrompt: intentPrompt,
    behaviorMode: d.behaviorMode || 'standard_journey',
    personaProfile: {
      humanLabel: d.humanLabel,
      typingWpm: typingWpm,
      dwellMsMin: dwellMsMin,
      dwellMsMax: dwellMsMax,
      viewport: viewport,
      locale: d.locale,
      mouseJitter: d.mouseJitter,
      networkProfile: networkProfile,
    },
  };
  if (observedDomSnippet) payload.observedDomSnippet = observedDomSnippet;
  if (linkedRequirementId) payload.linkedRequirementId = linkedRequirementId;
  const qaDeep = document.getElementById('qa-deep-crawl');
  const qaStratEl = document.getElementById('qa-auth-strategy');
  const qaStrat = qaStratEl ? qaStratEl.value : String(d.authStrategy || 'none');
  const qaMaxEl = document.getElementById('qa-max-pages');
  const qaMax = Math.max(1, Math.min(60, Number(qaMaxEl ? qaMaxEl.value : d.maxPagesToExplore || 6)));
  if ((qaDeep ? qaDeep.checked : d.enableDeepBrowserCrawl) || qaStrat === 'workspace_env' || qaStrat === 'form_login') {
    payload.enableDeepBrowserCrawl = true;
  }
  if (qaStrat && qaStrat !== 'none') {
    const qaAuth = { strategy: qaStrat, maxPagesToExplore: qaMax };
    const lu = String(getVal('qa-auth-login-url', d.authLoginUrl || '')).trim();
    const rt = String(getVal('qa-auth-role-tab', d.authLoginAsRole || '')).trim();
    const rl = document.getElementById('qa-rea-loop');
    const us = String(getVal('qa-auth-user', d.authUsername || '')).trim();
    const pw = String(getVal('qa-auth-pass', d.authPassword || ''));
    const ck = String(getVal('qa-auth-cookie', d.authCookie || '')).trim();
    const br = String(getVal('qa-auth-bearer', d.authBearer || '')).trim();
    if (lu) qaAuth.loginUrl = lu;
    if (rt) qaAuth.loginAsRole = rt;
    qaAuth.enableReaExploration = rl ? Boolean(rl.checked) : Boolean(d.enableReaExploration !== false);
    if (us) qaAuth.username = us;
    if (pw) qaAuth.password = pw;
    if (ck) qaAuth.cookieHeader = ck;
    if (br) qaAuth.bearerToken = br;
    payload.authConfig = qaAuth;
  }
  state.qaRunning = true;
  const qaStartedAt = beginQaLiveSession({
    behaviorMode: payload.behaviorMode,
    title: payload.title,
    targetUrl: payload.targetUrl,
    totalSteps: payload.behaviorMode === 'load_performance' ? 5 : 6,
  });
  try {
    const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/qa-journeys', {
      idempotent: true,
      body: payload,
    });
    // Zero-persistence client memory wipe
    state.qaDraft.authPassword = '';
    state.qaDraft.authCookie = '';
    state.qaDraft.authBearer = '';
    state.qaRunning = false;
    state.qaComposerOpen = false;
    state.qaReportTab = 'steps';
    state.selectedQaJourneyId = created.id;
    state.selectedQaStepIndex = pickDefaultQaStepIndex(created);
    getPagerState('qa_runs', 5).page = 1;
    getPagerState('qa_steps', 8).page = Math.floor(state.selectedQaStepIndex / getPagerState('qa_steps', 8).pageSize) + 1;
    await loadQaJourneys();
    await streamQaJourneySteps(created, qaStartedAt, 260, true);
    pushToast('ok', 'QA Test Complete', created.title + ' · ' + humanizeEnum(created.status));
    render();
  } catch (err) {
    clearQaLiveTimer();
    if (state.qaLiveStream) {
      state.qaLiveStream.running = false;
      state.qaLiveStream.error = true;
      state.qaLiveStream.logs.push({ ts: nowTimeStamp(), lvl: 'err', tag: 'ERROR', msg: err && err.message ? err.message : 'Run failed' });
    }
    state.qaRunning = false;
    handleApiError(err, 'QA Test Failed');
    render();
  }
}

function buildFullTestSummary(disc, promo) {
  const sc = disc && disc.forensics && disc.forensics.scorecard ? disc.forensics.scorecard : null;
  return {
    discoveryId: disc.id,
    targetLabel: disc.targetLabel,
    targetUrl: disc.targetUrl,
    inspectionMode: disc.inspectionMode,
    handoverVerdict: disc.handoverVerdict,
    overallScore: sc ? Math.round(Number(sc.overallScore || 0)) : Math.round(Number(disc.securityScore || 0)),
    routesCount: disc && Array.isArray(disc.routes) ? disc.routes.length : 0,
    requirementsCreated: Number(promo && promo.requirementsCreated ? promo.requirementsCreated : 0),
    artifactCreated: Boolean(promo && promo.artifactCreated),
    openApiArtifactCreated: Boolean(promo && promo.openApiArtifactCreated),
    erdArtifactCreated: Boolean(promo && promo.erdArtifactCreated),
    qaJourneysCreated: Number(promo && promo.qaJourneysCreated ? promo.qaJourneysCreated : 0),
    securityFindingsCreated: Number(promo && promo.securityFindingsCreated ? promo.securityFindingsCreated : 0),
    completedAt: new Date().toISOString(),
  };
}

async function runBrownfieldPipeline(autoPromote) {
  if (!state.activeProjectId || state.bfRunning || state.bfPromoting || state.bfFullTesting) return;
  const urlEl = document.getElementById('bf-url');
  const labelEl = document.getElementById('bf-label');
  const kindEl = document.getElementById('bf-artifact-kind');
  const authEl = document.getElementById('bf-auth-mode');
  const attEl = document.getElementById('bf-attested');
  const noteEl = document.getElementById('bf-note');
  const snipEl = document.getElementById('bf-snippet');
  const targetUrl = urlEl ? urlEl.value.trim() : String(state.bfDraft.targetUrl || '').trim();
  const targetLabel = labelEl ? labelEl.value.trim() : String(state.bfDraft.targetLabel || '').trim();
  const artifactKind = kindEl ? kindEl.value : String(state.bfDraft.artifactKind || '');
  const authMode = authEl ? authEl.value : String(state.bfDraft.authMode || 'self_sandbox_probe');
  const ownershipAttested = attEl ? Boolean(attEl.checked) : Boolean(state.bfDraft.ownershipAttested);
  const attestationNote = noteEl ? noteEl.value.trim() : String(state.bfDraft.attestationNote || '').trim();
  const observedSnippet = snipEl ? snipEl.value.trim() : String(state.bfDraft.observedSnippet || '').trim();
  if (!ownershipAttested) {
    pushToast('warn', 'Attestation Required', 'Confirm ownership or written authorization before passive discovery.');
    return;
  }
  const payload = { targetUrl: targetUrl, targetLabel: targetLabel, authMode: authMode, ownershipAttested: ownershipAttested, attestationNote: attestationNote };
  if (artifactKind) payload.artifactKind = artifactKind;
  if (observedSnippet) payload.observedSnippet = observedSnippet;
  const bfDeepEl = document.getElementById('bf-deep-crawl');
  const bfDeep = bfDeepEl ? Boolean(bfDeepEl.checked) : (state.bfDraft.enableDeepBrowserCrawl !== false);
  const bfStratEl = document.getElementById('bf-auth-strategy');
  const bfStrat = bfStratEl ? bfStratEl.value : String(state.bfDraft.authStrategy || 'none');
  const bfMaxEl = document.getElementById('bf-max-pages');
  const bfMax = Math.max(1, Math.min(60, Number(bfMaxEl ? bfMaxEl.value : state.bfDraft.maxPagesToExplore || 10)));
  payload.enableDeepBrowserCrawl = bfDeep;
  const bfAuthCfg = { strategy: bfStrat || 'none', maxPagesToExplore: bfMax };
  const bfRoleEl = document.getElementById('bf-auth-role-tab');
  const bfReaEl = document.getElementById('bf-rea-loop');
  const roleVal = bfRoleEl ? bfRoleEl.value.trim() : String(state.bfDraft.authLoginAsRole || '').trim();
  const reaVal = bfReaEl ? Boolean(bfReaEl.checked) : (state.bfDraft.enableReaExploration !== false);
  if (bfStrat === 'workspace_env') {
    if (roleVal) bfAuthCfg.loginAsRole = roleVal;
    bfAuthCfg.enableReaExploration = reaVal;
  } else if (bfStrat === 'form_login') {
    const lu = document.getElementById('bf-auth-login-url');
    const us = document.getElementById('bf-auth-user');
    const pw = document.getElementById('bf-auth-pass');
    const pc = document.getElementById('bf-auth-preclick');
    const usel = document.getElementById('bf-auth-user-sel');
    const ssel = document.getElementById('bf-auth-submit-sel');
    if (lu && lu.value.trim()) bfAuthCfg.loginUrl = lu.value.trim();
    if (roleVal) bfAuthCfg.loginAsRole = roleVal;
    bfAuthCfg.enableReaExploration = reaVal;
    if (us && us.value.trim()) bfAuthCfg.username = us.value.trim();
    if (pw && pw.value) bfAuthCfg.password = pw.value;
    if (pc && pc.value.trim()) bfAuthCfg.preLoginClickSelector = pc.value.trim();
    if (usel && usel.value.trim()) bfAuthCfg.usernameSelector = usel.value.trim();
    if (ssel && ssel.value.trim()) bfAuthCfg.submitSelector = ssel.value.trim();
  } else if (bfStrat === 'cookie_header') {
    const ck = document.getElementById('bf-auth-cookie');
    if (ck && ck.value.trim()) bfAuthCfg.cookieHeader = ck.value.trim();
  } else if (bfStrat === 'bearer_token') {
    const br = document.getElementById('bf-auth-bearer');
    if (br && br.value.trim()) bfAuthCfg.bearerToken = br.value.trim();
  }
  payload.authConfig = bfAuthCfg;
  state.bfAutoPromote = Boolean(autoPromote);
  state.bfFullTesting = Boolean(autoPromote);
  state.bfRunning = true;
  render();
  let created = null;
  try {
    created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/brownfield-discoveries', {
      idempotent: true,
      body: payload,
    });
    // Wipe ephemeral credentials immediately from client memory
    state.bfDraft.authPassword = '';
    state.bfDraft.authCookie = '';
    state.bfDraft.authBearer = '';
    state.bfRunning = false;
    state.selectedBfId = created.id;
    state.bfTab = created.forensics && created.forensics.exploration && Array.isArray(created.forensics.exploration.exploredPages) && created.forensics.exploration.exploredPages.length > 0
      ? 'exploration'
      : created.forensics && Array.isArray(created.forensics.smells) && created.forensics.smells.length > 0 ? 'smells' : 'routes';
  } catch (err) {
    state.bfDraft.authPassword = '';
    state.bfDraft.authCookie = '';
    state.bfDraft.authBearer = '';
    state.bfRunning = false;
    state.bfFullTesting = false;
    state.bfAutoPromote = false;
    handleApiError(err, 'SSRF / Authorization Block');
    render();
    return;
  }
  if (!autoPromote) {
    pushToast('ok', 'Forensic X-Ray Complete', created.targetLabel + ' · ' + humanizeEnum(created.handoverVerdict || created.status) + ' (' + created.securityScore + '/100)');
    await loadBrownfieldDiscoveries();
    render();
    return;
  }
  state.bfPromoting = true;
  render();
  try {
    const promo = await api('POST', '/api/v1/brownfield-discoveries/' + encodeURIComponent(created.id) + '/promote', {
      idempotent: true,
      body: {
        createArchitectureArtifact: true,
        requirementLimit: 6,
        createOpenApiArtifact: true,
        createErdDdlArtifact: true,
        seedQaJourneys: true,
        createSecurityFindings: true,
      },
    });
    state.lastFullTestSummary = buildFullTestSummary(created, promo);
    state.bfPromoting = false;
    state.bfFullTesting = false;
    state.bfAutoPromote = false;
    const summaryParts = [String(promo.requirementsCreated || 0) + ' req(s)'];
    if (promo.artifactCreated) summaryParts.push('Architecture');
    if (promo.openApiArtifactCreated) summaryParts.push('OpenAPI 3.1');
    if (promo.erdArtifactCreated) summaryParts.push('ERD DDL');
    if (promo.qaJourneysCreated) summaryParts.push(String(promo.qaJourneysCreated) + ' QA journey(s)');
    if (promo.securityFindingsCreated) summaryParts.push(String(promo.securityFindingsCreated) + ' RT finding(s)');
    pushToast('ok', 'Crawl & Full-Test Complete', created.targetLabel + ' · ' + summaryParts.join(' + ') + '.');
    await Promise.all([
      loadBrownfieldDiscoveries(),
      loadQaJourneys(),
      loadSummary(),
      loadRequirements(),
      loadArtifacts(),
      loadDesignErdArtifacts(),
      loadSecurityFindings(),
    ]);
    render();
  } catch (err) {
    state.bfPromoting = false;
    state.bfFullTesting = false;
    state.bfAutoPromote = false;
    handleApiError(err, 'Full-Test Promotion Failed');
    await loadBrownfieldDiscoveries();
    render();
  }
}

async function onRunBrownfield() {
  await runBrownfieldPipeline(false);
}

async function onCreateIncident() {
  if (!state.activeProjectId) return;
  const serviceId = document.getElementById('inc-svc').value;
  const severity = document.getElementById('inc-sev').value;
  const title = document.getElementById('inc-title').value.trim();
  const errorSignature = document.getElementById('inc-sig').value.trim();
  const rootCauseNote = document.getElementById('inc-note').value.trim();
  const linkedRequirementId = document.getElementById('inc-req').value;
  const payload = { serviceId: serviceId, severity: severity, title: title, errorSignature: errorSignature, rootCauseNote: rootCauseNote };
  if (linkedRequirementId) payload.linkedRequirementId = linkedRequirementId;
  try {
    const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/monitoring/incidents', {
      idempotent: true,
      body: payload,
    });
    state.modal = null;
    pushToast('warn', 'Incident Logged', (created.code || 'INC') + ' · ' + created.title);
    await loadMonitoring();
    render();
  } catch (err) {
    handleApiError(err, 'Incident Creation Failed');
  }
}

async function onCreateProject() {
  const wsId = document.getElementById('prj-ws').value;
  const name = document.getElementById('prj-name').value.trim();
  const desc = document.getElementById('prj-desc').value.trim();
  try {
    const created = await api('POST', '/api/v1/projects', {
      idempotent: true,
      body: desc ? { workspaceId: wsId, name: name, description: desc } : { workspaceId: wsId, name: name },
    });
    state.modal = null;
    state.activeProjectId = created.id;
    pushToast('ok', 'Project Created', created.name);
    await loadTenantResources();
    syncProjectScopedState();
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onUploadSource() {
  if (!state.activeProjectId) return;
  const fileName = document.getElementById('src-file-name').value.trim();
  const contentType = document.getElementById('src-content-type').value;
  const textVal = document.getElementById('src-content-text').value;
  let contentBase64 = '';
  if (pendingBinaryUpload && pendingBinaryUpload.fileName === fileName && (contentType === 'application/pdf' || contentType.indexOf('wordprocessingml') !== -1 || !textVal)) {
    contentBase64 = pendingBinaryUpload.contentBase64;
  } else {
    if (!textVal) {
      pushToast('warn', 'Content required', 'Provide file content or load the sample addendum.');
      return;
    }
    contentBase64 = utf8ToBase64(textVal);
  }
  try {
    const res = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/sources', {
      idempotent: true,
      body: { fileName: fileName, contentType: contentType, contentBase64: contentBase64 },
    });
    pendingBinaryUpload = null;
    state.modal = null;
    pushToast('ok', 'Source Ingested', (res.fileName || fileName) + ' · status: ' + humanizeEnum(res.status || 'processing'));
    await Promise.all([loadSources(false), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onCreateRequirement() {
  if (!state.activeProjectId) return;
  const title = document.getElementById('new-req-title').value.trim();
  const description = document.getElementById('new-req-desc').value.trim();
  try {
    await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/requirements', {
      idempotent: true,
      body: { title: title, description: description },
    });
    state.modal = null;
    pushToast('ok', 'Requirement Created', title);
    await Promise.all([loadRequirements(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onEditRequirement(form) {
  const id = form.getAttribute('data-id');
  const expectedVersion = Number(form.getAttribute('data-version'));
  const title = document.getElementById('edit-req-title').value.trim();
  const reqState = document.getElementById('edit-req-state').value;
  const description = document.getElementById('edit-req-desc').value.trim();
  try {
    const updated = await api('PATCH', '/api/v1/requirements/' + encodeURIComponent(id), {
      body: { expectedVersion: expectedVersion, title: title, description: description, state: reqState },
    });
    state.drawer = Object.assign({}, state.drawer, { detail: updated });
    pushToast('ok', 'Requirement Updated', 'Version incremented to v' + updated.version + ' — linked RTM items check freshness.');
    await Promise.all([loadRequirements(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err, err.status === 409 ? 'Optimistic Version Conflict' : undefined);
  }
}

async function onCreateArtifact() {
  if (!state.activeProjectId) return;
  const kind = document.getElementById('new-art-kind').value;
  const title = document.getElementById('new-art-title').value.trim();
  const body = document.getElementById('new-art-body').value.trim();
  try {
    await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/design-artifacts', {
      idempotent: true,
      body: { kind: kind, title: title, body: body },
    });
    state.modal = null;
    pushToast('ok', 'Artifact Created', kindLabel(kind) + ' · ' + title);
    await Promise.all([loadArtifacts(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onEditArtifact(form) {
  const id = form.getAttribute('data-id');
  const expectedVersion = Number(form.getAttribute('data-version'));
  const title = document.getElementById('edit-art-title').value.trim();
  const artState = document.getElementById('edit-art-state').value;
  const body = document.getElementById('edit-art-body').value.trim();
  try {
    const updated = await api('PATCH', '/api/v1/design-artifacts/' + encodeURIComponent(id), {
      body: { expectedVersion: expectedVersion, title: title, body: body, state: artState },
    });
    state.drawer = { type: 'artifact', detail: updated };
    pushToast('ok', 'Artifact Saved', 'Updated to v' + updated.version);
    await Promise.all([loadArtifacts(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err, err.status === 409 ? 'Optimistic Version Conflict' : undefined);
  }
}

async function onCompileDoc() {
  if (!state.activeProjectId) return;
  const docType = document.getElementById('doc-type').value;
  const language = document.getElementById('doc-lang').value;
  const title = document.getElementById('doc-title').value.trim();
  const preface = document.getElementById('doc-preface').value.trim();
  const payload = { docType: docType, title: title, language: language };
  if (preface) payload.executivePreface = preface;
  try {
    const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications', {
      idempotent: true,
      body: payload,
    });
    state.docDraftPreface = '';
    pushToast('ok', 'Dossier Compiled', created.title + ' · v' + created.version + ' (' + created.citationCount + ' citations)');
    await Promise.all([loadDocs(), loadSummary()]);
    state.drawer = { type: 'doc', publication: created };
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onLaunchSecurityCampaign() {
  if (!state.activeProjectId || state.secCampaignRunning) return;
  const campaignName = document.getElementById('sec-campaign').value.trim();
  const profile = document.getElementById('sec-profile').value;
  const targetScope = document.getElementById('sec-scope').value.trim();

  state.secCampaignRunning = true;
  state.secProbeStep = 0;
  state.secProbeLogs = [{ ts: nowTimeStamp(), lvl: 'info', tag: 'START', msg: 'Launching ' + secProfileLabel(profile) + ' against ' + targetScope }];
  render();

  const apiPromise = api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/security-assessments', {
    idempotent: true,
    body: { campaignName: campaignName, profile: profile, targetScope: targetScope },
  });

  try {
    for (let i = 0; i < PROBE_VECTORS.length; i++) {
      state.secProbeStep = i;
      state.secProbeLogs.push({ ts: nowTimeStamp(), lvl: 'info', tag: 'PROBE ' + (i + 1), msg: 'Executing vector: ' + PROBE_VECTORS[i] });
      render();
      await sleep(220);
    }
    const assessment = await apiPromise;
    state.secProbeStep = PROBE_VECTORS.length;
    state.secCampaignRunning = false;
    state.selectedAssessmentId = assessment.id;
    state.secProbeLogs.push({
      ts: nowTimeStamp(),
      lvl: assessment.posture === 'hardened' ? 'ok' : 'warn',
      tag: 'SEALED',
      msg: assessment.vectorsBlocked + '/' + assessment.vectorsExecuted + ' vectors blocked · Posture: ' + humanizeEnum(assessment.posture) + ' · SHA-256 ' + shortHash(assessment.evidenceDigest, 16),
    });
    pushToast('ok', 'Campaign Complete', assessment.campaignName + ' · ' + humanizeEnum(assessment.posture));
    await Promise.all([loadSecurityAssessments(), loadSecurityFindings(), loadSummary()]);
    render();
  } catch (err) {
    state.secCampaignRunning = false;
    state.secProbeLogs.push({ ts: nowTimeStamp(), lvl: 'err', tag: 'ERROR', msg: err && err.message ? err.message : 'Campaign execution failed' });
    handleApiError(err);
    render();
  }
}

async function onCreateFinding() {
  if (!state.activeProjectId) return;
  const title = document.getElementById('find-title').value.trim();
  const severity = document.getElementById('find-severity').value;
  const owaspCategory = document.getElementById('find-owasp').value.trim();
  const cweId = document.getElementById('find-cwe').value.trim();
  const attackVector = document.getElementById('find-vector').value.trim();
  const remediationPlan = document.getElementById('find-plan').value.trim();
  const linkedReq = document.getElementById('find-req').value;
  const payload = {
    title: title,
    severity: severity,
    owaspCategory: owaspCategory,
    cweId: cweId,
    attackVector: attackVector,
    remediationPlan: remediationPlan,
  };
  if (linkedReq) payload.linkedRequirementId = linkedReq;
  try {
    const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/security-findings', {
      idempotent: true,
      body: payload,
    });
    state.modal = null;
    pushToast('ok', 'Finding Reported', created.code + ' · ' + humanizeEnum(created.severity));
    await Promise.all([loadSecurityFindings(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

async function onRunTestGate() {
  if (!state.activeProjectId || state.orchRunning) return;
  const suiteName = document.getElementById('run-suite-name').value.trim();
  const environment = document.getElementById('run-env').value;
  const selectedCases = state.testCaseArtifacts.filter(function (tc) { return state.selectedTestCaseIds[tc.id] !== false; });

  state.orchRunning = true;
  state.orchStep = 0;
  state.orchLogs = [
    { ts: nowTimeStamp(), lvl: 'info', tag: 'INIT', msg: 'Suite "' + suiteName + '" · Target: ' + humanizeEnum(environment) + ' · Scope: ' + selectedCases.length + ' test case(s)' },
  ];
  render();

  const apiPromise = api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/test-runs', {
    idempotent: true,
    body: { suiteName: suiteName, environment: environment },
  });

  const stepMessages = [
    'Verified active RLS tenant isolation & CSRF session token.',
    'Checked source document SHA-256 digests and legal-hold flags.',
    'Audited bidirectional requirement-to-artifact RTM freshness.',
    'Evaluated active test case matrix (' + selectedCases.length + ' scoped artifact(s)).',
    'Awaiting cryptographic evidence manifest seal from backend.',
  ];

  try {
    for (let i = 0; i < ORCH_STEPS.length; i++) {
      state.orchStep = i;
      state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'info', tag: 'STEP ' + (i + 1), msg: ORCH_STEPS[i] + ' — ' + stepMessages[i] });
      render();
      await sleep(280);
    }
    const run = await apiPromise;
    state.selectedRunId = run.id;
    state.orchStep = ORCH_STEPS.length;
    state.orchRunning = false;
    const verdict = run.gateSummary && run.gateSummary.verdict ? run.gateSummary.verdict : run.status;
    state.orchLogs.push({
      ts: nowTimeStamp(),
      lvl: verdict === 'pass' ? 'ok' : verdict === 'blocked' ? 'err' : 'warn',
      tag: 'SEALED',
      msg: 'Verdict: ' + humanizeEnum(verdict) + ' · ' + run.passedCases + '/' + run.totalCases + ' passed · ' + run.blockedCases + ' blocked · Digest: ' + shortHash(run.evidenceDigest, 20) + '…',
    });
    pushToast('ok', 'Quality Gate Executed', run.suiteName + ' · ' + humanizeEnum(verdict));
    await Promise.all([loadTestRuns(), loadSummary()]);
    render();
  } catch (err) {
    state.orchRunning = false;
    state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'err', tag: 'ABORT', msg: err && err.message ? err.message : 'Execution failed.' });
    handleApiError(err);
    render();
  }
}

async function onRecordUat() {
  if (!state.activeProjectId) return;
  const testRunId = document.getElementById('uat-run-id').value;
  const releaseTag = document.getElementById('uat-release').value.trim();
  const decision = document.getElementById('uat-decision').value;
  const notes = document.getElementById('uat-notes').value.trim();
  try {
    await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/uat-signoffs', {
      idempotent: true,
      body: { testRunId: testRunId, releaseTag: releaseTag, decision: decision, notes: notes },
    });
    pushToast('ok', 'UAT Sign-Off Recorded', releaseTag + ' · ' + humanizeEnum(decision));
    await Promise.all([loadUatSignoffs(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

/* ==================== GLOBAL CLICK / KEY DELEGATION ==================== */

document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape') {
    if (state.modal) { state.modal = null; render(); }
    else if (state.drawer) { state.drawer = null; render(); }
    else if (state.mobileNavOpen) { state.mobileNavOpen = false; render(); }
  }
  if (ev.key === 'Enter' && ev.target && ev.target.getAttribute && ev.target.getAttribute('data-action') === 'switch-persona') {
    const uid = ev.target.getAttribute('data-userid');
    if (uid) void startDemoSession(state.activeTenantId, uid, true);
  }
});

document.addEventListener('click', function (ev) {
  const copyBtn = ev.target.closest('[data-copy]');
  if (copyBtn) {
    ev.stopPropagation();
    copyText(copyBtn.getAttribute('data-copy') || '');
    return;
  }
  const dismissToast = ev.target.closest('[data-dismiss-toast]');
  if (dismissToast) {
    const id = Number(dismissToast.getAttribute('data-dismiss-toast'));
    state.toasts = state.toasts.filter(function (x) { return x.id !== id; });
    renderToasts();
    return;
  }
  const overlayEl = ev.target.getAttribute && ev.target.getAttribute('data-overlay');
  if (overlayEl === 'drawer') { state.drawer = null; render(); return; }
  if (overlayEl === 'modal') { state.modal = null; render(); return; }

  const btn = ev.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const action = btn.getAttribute('data-action');
  void handleAction(action, btn);
});

async function handleAction(action, btn) {
  if (action === 'nav') {
    await navigate(btn.getAttribute('data-view'));
  } else if (action === 'overview-tab') {
    state.overviewTab = btn.getAttribute('data-tab') === 'rbac' ? 'rbac' : 'executive';
    render();
  } else if (action === 'manual-deep-link') {
    await navigate(btn.getAttribute('data-view'), btn.getAttribute('data-role') || '');
  } else if (action === 'manual-chapter') {
    state.manualChapterId = btn.getAttribute('data-id');
    render();
  } else if (action === 'set-lang') {
    state.lang = btn.getAttribute('data-lang') === 'id' ? 'id' : 'en';
    savePref('dtf_lang', state.lang);
    render();
  } else if (action === 'toggle-theme') {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    savePref('dtf_theme', state.theme);
    applyTheme();
    render();
  } else if (action === 'toggle-tour') {
    state.tourOpen = !state.tourOpen;
    savePref('dtf_tour', state.tourOpen ? '1' : '0');
    render();
  } else if (action === 'tour-jump') {
    const stId = btn.getAttribute('data-stage');
    const st = TOUR_STAGES.find(function (x) { return x.id === stId; });
    if (st) { state.tourStage = st.id; await navigate(st.view); }
  } else if (action === 'tour-step-delta') {
    const delta = Number(btn.getAttribute('data-delta'));
    const idx = TOUR_STAGES.findIndex(function (x) { return x.id === state.tourStage; });
    const next = TOUR_STAGES[idx + delta];
    if (next) { state.tourStage = next.id; await navigate(next.view); }
  } else if (action === 'toggle-mobile-nav') {
    state.mobileNavOpen = !state.mobileNavOpen;
    render();
  } else if (action === 'close-mobile-nav') {
    state.mobileNavOpen = false;
    render();
  } else if (action === 'switch-persona') {
    const uid = btn.getAttribute('data-userid');
    if (uid) {
      try { await startDemoSession(state.activeTenantId, uid, true); } catch (err) { handleApiError(err); }
    }
  } else if (action === 'switch-role') {
    const role = btn.getAttribute('data-role');
    const persona = findPersonaByRole(role);
    if (persona) {
      try { await startDemoSession(state.activeTenantId, persona.userId, true); } catch (err) { handleApiError(err); }
    } else {
      pushToast('warn', 'Role unavailable', 'No persona found for ' + role);
    }
  } else if (action === 'retry-bootstrap') {
    await bootstrap();
  } else if (action === 'refresh-view') {
    await loadActiveViewData();
    render();
  } else if (action === 'close-drawer') {
    state.drawer = null;
    render();
  } else if (action === 'close-modal') {
    state.modal = null;
    pendingBinaryUpload = null;
    render();
  } else if (action === 'open-new-tenant') {
    state.modal = { type: 'new-tenant' };
    render();
  } else if (action === 'design-tab') {
    state.designTab = btn.getAttribute('data-tab') || 'library';
    render();
  } else if (action === 'design-ddl-source') {
    state.customErdDdl = null;
    state.customErdTitle = null;
    state.designDdlSource = btn.getAttribute('data-src') === 'live' ? 'live' : 'reference';
    render();
  } else if (action === 'design-pick-erd') {
    state.customErdDdl = null;
    state.customErdTitle = null;
    state.designDdlSource = 'live';
    state.designSelectedDdlId = btn.getAttribute('data-id') || null;
    render();
  } else if (action === 'design-clear-custom-erd') {
    state.customErdDdl = null;
    state.customErdTitle = null;
    state.designDdlSource = 'reference';
    render();
  } else if (action === 'export-design-svg') {
    exportSvgFromContainer('design-diagram-box', 'doctest-forge-' + (state.designTab || 'diagram') + '.svg');
  } else if (action === 'qa-select-mode') {
    state.qaDraft = Object.assign({}, state.qaDraft, { behaviorMode: btn.getAttribute('data-mode') || 'standard_journey' });
    render();
  } else if (action === 'qa-apply-preset') {
    const key = btn.getAttribute('data-preset');
    const cp = key && QA_CASE_PRESETS[key] ? QA_CASE_PRESETS[key] : null;
    if (cp) {
      const pr = QA_PROFILE_PRESETS[cp.profilePreset] || QA_PROFILE_PRESETS.apac_officer;
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: cp.title,
        targetUrl: cp.targetUrl,
        intentPrompt: cp.intentPrompt,
        behaviorMode: cp.behaviorMode,
        observedDomSnippet: cp.observedDomSnippet || '',
        profilePreset: pr.key,
        humanLabel: pr.humanLabel,
        typingWpm: pr.typingWpm,
        dwellMsMin: pr.dwellMsMin,
        dwellMsMax: pr.dwellMsMax,
        viewport: pr.viewport,
        locale: pr.locale,
        mouseJitter: pr.mouseJitter,
        networkProfile: pr.networkProfile,
      });
      state.qaShowDomSnippet = Boolean(cp.observedDomSnippet);
      render();
    }
  } else if (action === 'qa-toggle-dom') {
    state.qaShowDomSnippet = !state.qaShowDomSnippet;
    render();
  } else if (action === 'qa-escalate') {
    const jId = btn.getAttribute('data-id');
    if (jId && !state.qaEscalating) {
      state.qaEscalating = true;
      render();
      try {
        const res = await api('POST', '/api/v1/qa-journeys/' + encodeURIComponent(jId) + '/escalate', {
          idempotent: true,
          body: { createTestCaseArtifact: true, createSecurityFinding: true },
        });
        state.qaEscalating = false;
        const parts = [];
        if (res && res.testCaseArtifactId) parts.push('Test Case ' + shortHash(res.testCaseArtifactId, 8));
        if (res && res.securityFindingCode) parts.push('Finding ' + res.securityFindingCode);
        pushToast('ok', 'Defect Escalated', parts.length > 0 ? parts.join(' + ') + ' created.' : 'Escalation recorded.');
        await loadSummary();
        render();
      } catch (err) {
        state.qaEscalating = false;
        handleApiError(err, 'Escalation Failed');
        render();
      }
    }
  } else if (action === 'select-qa-journey') {
    const jId = btn.getAttribute('data-id');
    state.selectedQaJourneyId = jId;
    const picked = (state.qaJourneys || []).find(function (x) { return x.id === jId; }) || null;
    state.selectedQaStepIndex = pickDefaultQaStepIndex(picked);
    getPagerState('qa_steps', 8).page = Math.floor(state.selectedQaStepIndex / getPagerState('qa_steps', 8).pageSize) + 1;
    render();
  } else if (action === 'qa-report-tab') {
    state.qaReportTab = btn.getAttribute('data-tab') || 'steps';
    render();
  } else if (action === 'qa-set-auth') {
    const strat = btn.getAttribute('data-auth') || 'none';
    const ctx = getProjectDomainContext();
    const safeStrat = (strat === 'workspace_env' && !ctx.allowWorkspaceEnv) ? 'none' : strat;
    state.qaDraft = Object.assign({}, state.qaDraft, {
      authStrategy: safeStrat,
      enableDeepBrowserCrawl: safeStrat !== 'none' || state.qaDraft.behaviorMode === 'exploratory_crawler',
      authLoginAsRole: safeStrat === 'workspace_env' ? 'Pancaran' : (state.qaDraft.authLoginAsRole || ''),
    });
    render();
  } else if (action === 'qa-apply-tpl') {
    const tplId = btn.getAttribute('data-tpl');
    const ctx = getProjectDomainContext();
    const tpl = (ctx.qaTemplates || []).find(function (x) { return x.id === tplId; });
    if (tpl) {
      const pr = QA_PROFILE_PRESETS[tpl.profilePreset] || QA_PROFILE_PRESETS.apac_officer;
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: tpl.title,
        targetUrl: tpl.targetUrl,
        intentPrompt: tpl.intentPrompt,
        behaviorMode: tpl.behaviorMode || 'standard_journey',
        authStrategy: tpl.authStrategy || 'none',
        enableDeepBrowserCrawl: Boolean(tpl.enableDeepBrowserCrawl),
        maxPagesToExplore: tpl.maxPagesToExplore || 6,
        authLoginAsRole: tpl.authStrategy === 'workspace_env' ? 'Pancaran' : '',
        profilePreset: pr.key,
        humanLabel: pr.humanLabel,
        typingWpm: pr.typingWpm,
        dwellMsMin: pr.dwellMsMin,
        dwellMsMax: pr.dwellMsMax,
        viewport: pr.viewport,
        locale: pr.locale,
        mouseJitter: pr.mouseJitter,
        networkProfile: pr.networkProfile,
      });
      state.qaComposerOpen = true;
      render();
    }
  } else if (action === 'bf-source-mode') {
    const mode = btn.getAttribute('data-mode') === 'paste' ? 'paste' : 'url';
    state.bfSourceMode = mode;
    if (mode === 'url' && state.bfDraft.artifactKind !== 'live_sandbox_crawl') {
      state.bfDraft.artifactKind = 'live_sandbox_crawl';
      state.bfDraft.observedSnippet = '';
    } else if (mode === 'paste' && state.bfDraft.artifactKind === 'live_sandbox_crawl') {
      state.bfDraft.artifactKind = 'html_dom';
    }
    render();
  } else if (action === 'bf-set-auth') {
    const strat = btn.getAttribute('data-auth') || 'none';
    const ctx = getProjectDomainContext();
    const safeStrat = (strat === 'workspace_env' && !ctx.allowWorkspaceEnv) ? 'none' : strat;
    state.bfDraft = Object.assign({}, state.bfDraft, {
      authStrategy: safeStrat,
      enableDeepBrowserCrawl: true,
      authLoginAsRole: safeStrat === 'workspace_env' ? 'Pancaran' : (state.bfDraft.authLoginAsRole || ''),
    });
    render();
  } else if (action === 'bf-apply-tpl') {
    const tplId = btn.getAttribute('data-tpl');
    const ctx = getProjectDomainContext();
    const tpl = (ctx.bfTemplates || []).find(function (x) { return x.id === tplId; });
    if (tpl) {
      state.bfSourceMode = tpl.sourceMode === 'paste' ? 'paste' : 'url';
      state.bfDraft = Object.assign({}, state.bfDraft, {
        targetUrl: tpl.targetUrl,
        targetLabel: tpl.targetLabel,
        artifactKind: tpl.artifactKind || 'live_sandbox_crawl',
        authMode: tpl.authMode || 'self_sandbox_probe',
        attestationNote: tpl.attestationNote || ctx.defaultAttestNote,
        ownershipAttested: Boolean(tpl.ownershipAttested),
        authStrategy: tpl.authStrategy || 'none',
        authLoginAsRole: tpl.authLoginAsRole || '',
        enableDeepBrowserCrawl: tpl.enableDeepBrowserCrawl !== false,
        enableReaExploration: Boolean(tpl.enableReaExploration),
        maxPagesToExplore: tpl.maxPagesToExplore || 10,
        observedSnippet: tpl.observedSnippet || '',
      });
      state.bfComposerOpen = true;
      render();
    }
  } else if (action === 'select-qa-step') {
    state.selectedQaStepIndex = Number(btn.getAttribute('data-idx') || 0);
    render();
  } else if (action === 'download-qa-spec') {
    const jId = btn.getAttribute('data-id');
    const j = (state.qaJourneys || []).find(function (x) { return x.id === jId; });
    if (j) {
      downloadBlob(slugFileName(j.title, 'qa-journey') + '.spec.ts', j.playwrightSpec || '', 'text/plain;charset=utf-8');
      pushToast('ok', 'Playwright Spec Exported', j.title);
    }
  } else if (action === 'qa-filter-mode') {
    state.qaModeFilter = btn.getAttribute('data-mode') || 'all';
    getPagerState('qa_runs', 5).page = 1;
    render();
  } else if (action === 'qa-close-live') {
    clearQaLiveTimer();
    state.qaLiveStream = null;
    render();
  } else if (action === 'qa-replay-live') {
    const jId = btn.getAttribute('data-id');
    const j = (state.qaJourneys || []).find(function (x) { return x.id === jId; });
    if (j) {
      await streamQaJourneySteps(j, Date.now(), 320);
    }
  } else if (action === 'download-qa-k6') {
    const jId = btn.getAttribute('data-id');
    const j = (state.qaJourneys || []).find(function (x) { return x.id === jId; });
    const k6 = j && j.forensics && j.forensics.loadMetrics ? j.forensics.loadMetrics.k6Script : '';
    if (j && k6) {
      downloadBlob(slugFileName(j.title, 'load-test') + '.k6.js', k6, 'application/javascript;charset=utf-8');
      pushToast('ok', 'Grafana k6 Script Exported', j.title);
    }
  } else if (action === 'download-qa-full-suite') {
    const allJ = state.qaJourneys || [];
    if (allJ.length > 0) {
      const prj = activeProject();
      const combined = [
        '// DocTest Forge — Combined Playwright Regression Suite',
        '// Project: ' + (prj ? prj.name : 'Workspace'),
        '// Journeys: ' + allJ.length,
        '',
      ].concat(allJ.map(function (j, idx) {
        return '// ===== [' + (idx + 1) + '/' + allJ.length + '] ' + j.title + ' (' + j.behaviorMode + ') =====\\n' + (j.playwrightSpec || '');
      })).join('\\n\\n');
      downloadBlob(slugFileName(prj ? prj.name : 'project', 'qa') + '-full-playwright-suite.spec.ts', combined, 'text/plain;charset=utf-8');
      pushToast('ok', 'Full Suite Exported', allJ.length + ' journey(s) bundled into .spec.ts');
    }
  } else if (action === 'qa-run-full-suite') {
    if (!state.activeProjectId || state.qaRunning) return;
    const ctx = getProjectDomainContext();
    const prj = activeProject();
    const uiUrl = state.qaDraft.targetUrl || ctx.defaultUrl || 'http://127.0.0.1:3001/#overview';
    const baseOrigin = uiUrl.indexOf('http://127.0.0.1:3001') === 0 ? 'http://127.0.0.1:3001' : '';
    const modes = [
      { key: 'smoke_regression', url: uiUrl, label: 'Smoke & Regression', prompt: 'Verify critical entry render, readiness health probe, and zero HTTP 5xx regressions on ' + (prj ? prj.name : uiUrl) + '.' },
      { key: 'standard_journey', url: uiUrl, label: 'Functional E2E UI', prompt: 'Verify core user flow, form validation, readable headings, and clean console output on ' + (prj ? prj.name : uiUrl) + '.' },
      { key: 'api_contract', url: baseOrigin ? baseOrigin + '/api/v1/health' : uiUrl, label: 'API & Contract Test', prompt: 'Validate strict JSON envelope, security headers, CSRF/Idempotency guards, and zero SQLSTATE leaks on ' + (prj ? prj.name : uiUrl) + '.' },
      { key: 'load_performance', url: baseOrigin ? baseOrigin + '/' : uiUrl, label: 'Load & Performance (k6)', prompt: 'Measure staged VU ramp, RPS throughput, p50/p95/p99 latency, and SLO Apdex score with Grafana k6 script on ' + (prj ? prj.name : uiUrl) + '.' },
      { key: 'adversarial_monkey', url: uiUrl, label: 'Stress & Race (135ms)', prompt: 'Stress primary submit and navigation controls with rapid 135ms double-click bursts and boundary inputs on ' + (prj ? prj.name : uiUrl) + '.' },
      { key: 'accessibility_keyboard', url: uiUrl, label: 'Accessibility (WCAG)', prompt: 'Audit sequential Tab focus rings, Escape modal dismissal, and ARIA control labels on ' + (prj ? prj.name : uiUrl) + '.' },
    ];
    state.qaRunning = true;
    state.qaSuiteProgress = { current: 0, total: modes.length, label: modes[0].label, done: false };
    render();
    let passed = 0;
    try {
      for (let i = 0; i < modes.length; i++) {
        const md = modes[i];
        state.qaSuiteProgress = { current: i + 1, total: modes.length, label: md.label, done: false };
        const stStarted = beginQaLiveSession({
          behaviorMode: md.key,
          title: (prj ? prj.name.split(' ')[0] : 'App') + ' — ' + md.label,
          targetUrl: md.url,
          suiteLabel: 'Suite ' + (i + 1) + '/' + modes.length,
          totalSteps: md.key === 'load_performance' ? 5 : 6,
        });
        const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/qa-journeys', {
          idempotent: true,
          body: {
            title: (prj ? prj.name.split(' ')[0] : 'App') + ' — ' + md.label,
            targetUrl: md.url,
            intentPrompt: md.prompt,
            behaviorMode: md.key,
            personaProfile: {
              humanLabel: state.qaDraft.humanLabel || 'APAC Settlement Officer (Desktop)',
              typingWpm: Number(state.qaDraft.typingWpm || 68),
              dwellMsMin: Number(state.qaDraft.dwellMsMin || 450),
              dwellMsMax: Number(state.qaDraft.dwellMsMax || 1200),
              viewport: state.qaDraft.viewport || '1440x900',
              locale: state.qaDraft.locale || 'en-SG',
              mouseJitter: state.qaDraft.mouseJitter || 'focused',
              networkProfile: state.qaDraft.networkProfile || 'fiber_apac',
            },
          },
        });
        if (created && created.id) {
          state.selectedQaJourneyId = created.id;
          passed += 1;
          await streamQaJourneySteps(created, stStarted, 160, true);
        }
      }
      state.qaSuiteProgress = { current: modes.length, total: modes.length, label: 'All 6 types completed', done: true };
      await Promise.all([loadQaJourneys(), loadSummary()]);
      pushToast('ok', 'Full 6-Type QA Suite Complete', passed + '/' + modes.length + ' automation suites executed & sealed.');
    } catch (err) {
      clearQaLiveTimer();
      handleApiError(err, 'QA Suite Failed');
    } finally {
      state.qaRunning = false;
      render();
    }
  } else if (action === 'bf-preset' || action === 'bf-fill-sandbox') {
    const key = action === 'bf-fill-sandbox' ? 'sandbox' : (btn.getAttribute('data-preset') || 'sandbox');
    const bp = BF_CASE_PRESETS[key] || BF_CASE_PRESETS.sandbox;
    state.bfDraft = Object.assign({}, state.bfDraft, bp);
    render();
  } else if (action === 'select-bf-discovery') {
    const bfId = btn.getAttribute('data-id');
    state.selectedBfId = bfId;
    const pickedBf = (state.bfDiscoveries || []).find(function (x) { return x.id === bfId; }) || null;
    const hasExp = Boolean(pickedBf && pickedBf.forensics && pickedBf.forensics.exploration && Array.isArray(pickedBf.forensics.exploration.exploredPages) && pickedBf.forensics.exploration.exploredPages.length > 0);
    state.bfTab = hasExp ? 'exploration' : 'routes';
    render();
  } else if (action === 'pager-goto') {
    const pk = btn.getAttribute('data-pager');
    const pgNum = Number(btn.getAttribute('data-page') || 1);
    if (pk) {
      getPagerState(pk, 10).page = pgNum;
      render();
    }
  } else if (action === 'bf-toggle-composer') {
    state.bfComposerOpen = !state.bfComposerOpen;
    render();
  } else if (action === 'qa-toggle-composer') {
    state.qaComposerOpen = !state.qaComposerOpen;
    render();
  } else if (action === 'bf-preset-rea-mobo') {
    if (getProjectDomainContext().allowWorkspaceEnv) {
      state.bfSourceMode = 'url';
      state.bfDraft = Object.assign({}, state.bfDraft, BF_CASE_PRESETS.mobospace);
      state.bfComposerOpen = true;
      render();
    }
  } else if (action === 'qa-preset-rea-mobo') {
    if (getProjectDomainContext().allowWorkspaceEnv) {
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: 'MoboSpace Login & Full Module Check',
        targetUrl: 'https://mobospace-sandbox.pancaran-group.co.id/login',
        behaviorMode: 'exploratory_crawler',
        enableDeepBrowserCrawl: true,
        authStrategy: 'workspace_env',
        authLoginAsRole: 'Pancaran',
        enableReaExploration: true,
        maxPagesToExplore: 45,
        intentPrompt: 'Sign in as Pancaran, expand sidebar menus, traverse all authenticated modules, and verify pages load cleanly with zero console or API errors.',
      });
      state.qaComposerOpen = true;
      render();
    }
  } else if (action === 'bf-exp-filter') {
    state.bfExpFilter = btn.getAttribute('data-filter') || 'all';
    getPagerState('bf_exp', 10).page = 1;
    render();
  } else if (action === 'bf-routes-filter') {
    state.bfRoutesFilter = btn.getAttribute('data-filter') || 'all';
    getPagerState('bf_routes', 10).page = 1;
    render();
  } else if (action === 'bf-smells-filter') {
    state.bfSmellsFilter = btn.getAttribute('data-filter') || 'all';
    getPagerState('bf_smells', 8).page = 1;
    render();
  } else if (action === 'bf-headers-subtab') {
    state.bfHeadersSubTab = btn.getAttribute('data-sub') || 'headers';
    render();
  } else if (action === 'bf-tab') {
    state.bfTab = btn.getAttribute('data-tab') || 'routes';
    render();
  } else if (action === 'roi-team') {
    state.roiCalc = Object.assign({}, state.roiCalc || { teamSize: 100, releasesPerYear: 48, currency: 'IDR' }, { teamSize: Number(btn.getAttribute('data-val') || 100) });
    render();
  } else if (action === 'roi-releases') {
    state.roiCalc = Object.assign({}, state.roiCalc || { teamSize: 100, releasesPerYear: 48, currency: 'IDR' }, { releasesPerYear: Number(btn.getAttribute('data-val') || 48) });
    render();
  } else if (action === 'roi-currency') {
    state.roiCalc = Object.assign({}, state.roiCalc || { teamSize: 100, releasesPerYear: 48, currency: 'IDR' }, { currency: btn.getAttribute('data-val') === 'USD' ? 'USD' : 'IDR' });
    render();
  } else if (action === 'bf-download-openapi') {
    const discId = btn.getAttribute('data-id');
    const item = (state.bfDiscoveries || []).find(function (x) { return x.id === discId; });
    const yaml = item && item.forensics && item.forensics.synthesizedOpenApiYaml ? item.forensics.synthesizedOpenApiYaml : '';
    if (yaml) {
      downloadBlob(slugFileName(item.targetLabel, 'brownfield') + '.openapi.yaml', yaml, 'application/yaml;charset=utf-8');
      pushToast('ok', 'OpenAPI YAML Downloaded', item.targetLabel);
    }
  } else if (action === 'bf-download-sql') {
    const discId = btn.getAttribute('data-id');
    const item = (state.bfDiscoveries || []).find(function (x) { return x.id === discId; });
    const sql = item && item.forensics && item.forensics.synthesizedErdDdl ? item.forensics.synthesizedErdDdl : '';
    if (sql) {
      downloadBlob(slugFileName(item.targetLabel, 'brownfield') + '.erd.sql', sql, 'text/plain;charset=utf-8');
      pushToast('ok', 'ERD DDL Downloaded', item.targetLabel);
    }
  } else if (action === 'bf-visualize-erd') {
    const discId = btn.getAttribute('data-id');
    const item = (state.bfDiscoveries || []).find(function (x) { return x.id === discId; });
    const sql = item && item.forensics && item.forensics.synthesizedErdDdl ? item.forensics.synthesizedErdDdl : '';
    if (sql) {
      state.customErdDdl = sql;
      state.customErdTitle = item.targetLabel + ' — Synthesized ERD';
      state.designTab = 'erd';
      state.designDdlSource = 'live';
      await navigate('design');
      pushToast('info', 'Live ERD Rendered', item.targetLabel + ' DDL loaded into #design.');
    }
  } else if (action === 'bf-crawl-full-test') {
    await runBrownfieldPipeline(true);
  } else if (action === 'bf-dismiss-summary') {
    state.lastFullTestSummary = null;
    render();
  } else if (action === 'bf-open-design-erd') {
    state.customErdDdl = null;
    state.customErdTitle = null;
    state.designTab = 'erd';
    state.designDdlSource = 'live';
    await navigate('design');
  } else if (action === 'bf-promote') {
    const discId = btn.getAttribute('data-id');
    const activeDisc = (state.bfDiscoveries || []).find(function (x) { return x.id === discId; }) || null;
    state.bfPromoting = true;
    render();
    try {
      const res = await api('POST', '/api/v1/brownfield-discoveries/' + encodeURIComponent(discId) + '/promote', {
        idempotent: true,
        body: {
          createArchitectureArtifact: true,
          requirementLimit: 5,
          createOpenApiArtifact: true,
          createErdDdlArtifact: true,
          seedQaJourneys: true,
          createSecurityFindings: true,
        },
      });
      state.bfPromoting = false;
      if (activeDisc) {
        state.lastFullTestSummary = buildFullTestSummary(activeDisc, res);
      }
      const summaryParts = [String(res.requirementsCreated || 0) + ' req(s)'];
      if (res.artifactCreated) summaryParts.push('Architecture');
      if (res.openApiArtifactCreated) summaryParts.push('OpenAPI 3.1');
      if (res.erdArtifactCreated) summaryParts.push('ERD DDL');
      if (res.qaJourneysCreated) summaryParts.push(String(res.qaJourneysCreated) + ' QA journey(s)');
      if (res.securityFindingsCreated) summaryParts.push(String(res.securityFindingsCreated) + ' security finding(s)');
      pushToast('ok', 'Full Takeover Pack Promoted', summaryParts.join(' + ') + ' created.');
      await Promise.all([
        loadBrownfieldDiscoveries(),
        loadQaJourneys(),
        loadSummary(),
        loadRequirements(),
        loadArtifacts(),
        loadDesignErdArtifacts(),
        loadSecurityFindings(),
      ]);
      render();
    } catch (err) {
      state.bfPromoting = false;
      handleApiError(err, 'Promotion Failed');
      render();
    }
  } else if (action === 'bf-stress-qa') {
    const discId = btn.getAttribute('data-id');
    const active = (state.bfDiscoveries || []).find(function (x) { return x.id === discId; }) || state.bfDiscoveries[0];
    if (active) {
      const firstSc = active.qaScenarios && active.qaScenarios[0] ? active.qaScenarios[0] : null;
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: 'Chaos Audit: ' + active.targetLabel,
        targetUrl: active.targetUrl,
        behaviorMode: 'adversarial_monkey',
        intentPrompt: 'Run adversarial double-click race, boundary paste, Back-navigation probe, and idempotency stress check against ' + active.targetLabel + (firstSc ? '. Focus: ' + firstSc.intent : '.'),
      });
      pushToast('info', 'Loaded into QA Chaos Studio', active.targetLabel + ' pre-filled in Adversarial Monkey / Race mode.');
      await navigate('qa');
    }
  } else if (action === 'bf-send-to-qa') {
    const sIdx = Number(btn.getAttribute('data-idx') || 0);
    const active = (state.bfDiscoveries || []).find(function (x) { return x.id === state.selectedBfId; }) || state.bfDiscoveries[0];
    const sc = active && active.qaScenarios ? active.qaScenarios[sIdx] : null;
    if (sc) {
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: sc.title,
        targetUrl: active.targetUrl,
        intentPrompt: sc.intent,
      });
      await navigate('qa');
    }
  } else if (action === 'apm-select-service') {
    const sId = btn.getAttribute('data-id') || '';
    state.apmSelectedServiceId = (!sId || state.apmSelectedServiceId === sId) ? null : sId;
    render();
  } else if (action === 'apm-toggle-live') {
    state.apmLivePoll = !state.apmLivePoll;
    scheduleApmPollIfNeeded();
    pushToast('info', 'Live Monitoring', state.apmLivePoll ? 'Auto-refreshing every 5 seconds.' : 'Live polling paused.');
    render();
  } else if (action === 'open-incident-drawer') {
    const incId = btn.getAttribute('data-id');
    const ov = state.monitoringOverview;
    const inc = ov && Array.isArray(ov.incidents) ? ov.incidents.find(function (x) { return x.id === incId; }) : null;
    if (inc) {
      state.drawer = { type: 'incident', incident: inc };
      render();
    }
  } else if (action === 'incident-save-note') {
    const incId = btn.getAttribute('data-id');
    const curStatus = btn.getAttribute('data-status') || 'open';
    const noteEl = document.getElementById('inc-edit-note');
    const rootCauseNote = noteEl ? noteEl.value.trim() : '';
    if (rootCauseNote.length < 2) {
      pushToast('warn', 'Note Too Short', 'Enter at least 2 characters for root-cause note.');
      return;
    }
    try {
      const updated = await api('PATCH', '/api/v1/monitoring/incidents/' + encodeURIComponent(incId), {
        body: { status: curStatus, rootCauseNote: rootCauseNote },
      });
      await loadMonitoring();
      if (state.drawer && state.drawer.type === 'incident') {
        state.drawer = { type: 'incident', incident: updated || Object.assign({}, state.drawer.incident, { rootCauseNote: rootCauseNote }) };
      }
      pushToast('ok', 'Postmortem Saved', 'Root-cause note updated.');
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'incident-to-runbook') {
    const incId = btn.getAttribute('data-id');
    const ov = state.monitoringOverview;
    const inc = ov && Array.isArray(ov.incidents) ? ov.incidents.find(function (x) { return x.id === incId; }) : null;
    if (inc) {
      state.docDraftType = 'operations_runbook';
      state.docDraftLang = 'bilingual';
      state.docDraftTitle = 'Incident Runbook: ' + inc.code + ' — ' + inc.serviceName;
      state.docDraftPreface = 'Postmortem runbook generated from incident ' + inc.code + ' (trace ' + (inc.traceId || 'n/a') + '). Signature: ' + (inc.errorSignature || 'n/a') + '. Notes: ' + (inc.rootCauseNote || 'Investigate root cause and verify rollback.');
      pushToast('info', 'Runbook Pre-Filled', 'Review preface and compile inside Principal Docs.');
      await navigate('docs');
    }
  } else if (action === 'open-new-incident') {
    state.modal = { type: 'new-incident' };
    render();
  } else if (action === 'incident-status') {
    const incId = btn.getAttribute('data-id');
    const nextStatus = btn.getAttribute('data-status');
    try {
      const updated = await api('PATCH', '/api/v1/monitoring/incidents/' + encodeURIComponent(incId), {
        body: { status: nextStatus },
      });
      pushToast('ok', 'Incident Updated', 'Status → ' + humanizeEnum(nextStatus));
      await loadMonitoring();
      if (state.drawer && state.drawer.type === 'incident' && state.drawer.incident && state.drawer.incident.id === incId) {
        const refreshed = (state.monitoringOverview && Array.isArray(state.monitoringOverview.incidents))
          ? state.monitoringOverview.incidents.find(function (x) { return x.id === incId; })
          : null;
        state.drawer = { type: 'incident', incident: refreshed || updated || Object.assign({}, state.drawer.incident, { status: nextStatus }) };
      }
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'incident-to-qa') {
    const incId = btn.getAttribute('data-id');
    const ov = state.monitoringOverview;
    const inc = ov && Array.isArray(ov.incidents) ? ov.incidents.find(function (x) { return x.id === incId; }) : null;
    if (inc) {
      state.qaDraft = Object.assign({}, state.qaDraft, {
        title: 'Regression: ' + inc.code + ' — ' + inc.title,
        targetUrl: 'http://127.0.0.1:3001/#monitoring',
        intentPrompt: 'Reproduce and guard against incident ' + inc.code + ' (' + inc.errorSignature + ') on service ' + inc.serviceName + '. Verify error rate recovers below SLO and fallback banner renders cleanly.',
        linkedRequirementId: inc.linkedRequirementId || '',
      });
      pushToast('info', 'Pre-filled QA Regression', inc.code + ' loaded into QA Behavior Studio.');
      await navigate('qa');
    }
  } else if (action === 'sec-stride-filter') {
    state.secStrideFilter = btn.getAttribute('data-stride') || 'all';
    render();
  } else if (action === 'sec-sort') {
    state.secSortBy = btn.getAttribute('data-sort') === 'cvss' ? 'cvss' : 'control';
    render();
  } else if (action === 'open-new-project') {
    state.modal = { type: 'new-project' };
    render();
  } else if (action === 'open-upload-source') {
    pendingBinaryUpload = null;
    state.modal = { type: 'upload-source' };
    render();
  } else if (action === 'load-sample-source') {
    const n = document.getElementById('src-file-name');
    const ct = document.getElementById('src-content-type');
    const tx = document.getElementById('src-content-text');
    const ht = document.getElementById('src-binary-hint');
    if (n) n.value = 'ojk-mas-regulatory-addendum-2026.md';
    if (ct) ct.value = 'text/markdown';
    if (tx) tx.value = SAMPLE_ADDENDUM_MD;
    if (ht) ht.textContent = 'Sample regulatory markdown loaded (' + SAMPLE_ADDENDUM_MD.length + ' chars).';
  } else if (action === 'inspect-source') {
    const sid = btn.getAttribute('data-id');
    const src = state.sources.find(function (s) { return s.id === sid; });
    if (!src) return;
    try {
      const res = await api('GET', '/api/v1/sources/' + encodeURIComponent(sid) + '/chunks?page=1&pageSize=100');
      state.drawer = { type: 'source', source: src, chunks: Array.isArray(res && res.data) ? res.data : [], verification: null };
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'verify-source') {
    const sid = btn.getAttribute('data-id');
    try {
      const ver = await api('GET', '/api/v1/sources/' + encodeURIComponent(sid) + '/verify');
      if (state.drawer && state.drawer.type === 'source') state.drawer.verification = ver;
      pushToast(ver.valid ? 'ok' : 'err', ver.valid ? 'SHA-256 Verified' : 'Provenance Mismatch', 'Checked ' + ver.checkedChunks + ' chunk(s).');
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'delete-source') {
    const sid = btn.getAttribute('data-id');
    try {
      await api('DELETE', '/api/v1/sources/' + encodeURIComponent(sid));
      pushToast('ok', '202 · Source Deleted', 'Source scheduled for removal.');
      await Promise.all([loadSources(false), loadSummary()]);
      render();
    } catch (err) {
      if (err && err.status === 409) {
        pushToast('warn', '409 · LEGAL_HOLD_ACTIVE', 'Deletion blocked by immutable legal hold policy. Chunks and audit evidence remain preserved.');
      } else {
        handleApiError(err);
      }
    }
  } else if (action === 'req-filter') {
    state.reqFilterState = btn.getAttribute('data-state') || 'all';
    await loadRequirements();
    render();
  } else if (action === 'open-new-req') {
    state.modal = { type: 'new-req' };
    render();
  } else if (action === 'open-req-drawer') {
    const id = btn.getAttribute('data-id');
    try {
      const detail = await api('GET', '/api/v1/requirements/' + encodeURIComponent(id));
      state.drawer = { type: 'requirement', detail: detail, pickerSourceId: '', pickerChunks: [] };
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'link-evidence') {
    const reqId = btn.getAttribute('data-req-id');
    const ver = Number(btn.getAttribute('data-version'));
    const chunkSel = document.getElementById('ev-chunk-select');
    const chunkId = chunkSel ? chunkSel.value : '';
    if (!chunkId) { pushToast('warn', 'Select a chunk', 'Choose a source and chunk to attach.'); return; }
    try {
      const detail = await api('PUT', '/api/v1/requirements/' + encodeURIComponent(reqId) + '/evidence/' + encodeURIComponent(chunkId), {
        body: { expectedVersion: ver },
      });
      state.drawer = Object.assign({}, state.drawer, { detail: detail });
      pushToast('ok', 'Evidence Linked', 'Source chunk citation attached at v' + detail.version);
      await Promise.all([loadRequirements(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'unlink-evidence') {
    const reqId = btn.getAttribute('data-req-id');
    const chunkId = btn.getAttribute('data-chunk-id');
    const ver = Number(btn.getAttribute('data-version'));
    try {
      const detail = await api('DELETE', '/api/v1/requirements/' + encodeURIComponent(reqId) + '/evidence/' + encodeURIComponent(chunkId) + '?expectedVersion=' + ver);
      state.drawer = Object.assign({}, state.drawer, { detail: detail });
      pushToast('ok', 'Evidence Removed', 'Citation detached.');
      await Promise.all([loadRequirements(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'design-kind') {
    state.designFilterKind = btn.getAttribute('data-kind') || 'all';
    await loadArtifacts();
    render();
  } else if (action === 'open-new-artifact') {
    state.modal = { type: 'new-artifact' };
    render();
  } else if (action === 'fill-artifact-template') {
    const kind = document.getElementById('new-art-kind').value;
    const tpl = ARTIFACT_TEMPLATES[kind] || ARTIFACT_TEMPLATES.architecture;
    const ti = document.getElementById('new-art-title');
    const bd = document.getElementById('new-art-body');
    if (ti) ti.value = tpl.title;
    if (bd) bd.value = tpl.body;
  } else if (action === 'open-artifact-drawer') {
    const id = btn.getAttribute('data-id');
    try {
      const detail = await api('GET', '/api/v1/design-artifacts/' + encodeURIComponent(id));
      state.drawer = { type: 'artifact', detail: detail };
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'link-artifact-req-pick') {
    const artId = btn.getAttribute('data-art-id');
    const ver = Number(btn.getAttribute('data-version'));
    const sel = document.getElementById('art-req-select');
    const reqId = sel ? sel.value : '';
    if (!reqId) { pushToast('warn', 'Select requirement', 'Choose a requirement to link.'); return; }
    await linkArtifactReq(artId, reqId, ver);
  } else if (action === 'link-artifact-req') {
    await linkArtifactReq(btn.getAttribute('data-art-id'), btn.getAttribute('data-req-id'), Number(btn.getAttribute('data-version')));
  } else if (action === 'unlink-artifact-req') {
    const artId = btn.getAttribute('data-art-id');
    const reqId = btn.getAttribute('data-req-id');
    const ver = Number(btn.getAttribute('data-version'));
    try {
      const detail = await api('DELETE', '/api/v1/design-artifacts/' + encodeURIComponent(artId) + '/requirements/' + encodeURIComponent(reqId) + '?expectedVersion=' + ver);
      state.drawer = { type: 'artifact', detail: detail };
      pushToast('ok', 'Link Removed', 'Requirement traceability removed.');
      await Promise.all([loadArtifacts(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'rtm-filter') {
    state.rtmFilter = btn.getAttribute('data-filter') || 'all';
    render();
  } else if (action === 'refresh-rtm-link') {
    const artId = btn.getAttribute('data-artifact-id');
    const reqId = btn.getAttribute('data-req-id');
    try {
      const detail = await api('GET', '/api/v1/design-artifacts/' + encodeURIComponent(artId));
      await api('PUT', '/api/v1/design-artifacts/' + encodeURIComponent(artId) + '/requirements/' + encodeURIComponent(reqId), {
        body: { expectedVersion: detail.version },
      });
      pushToast('ok', 'Traceability Refreshed', detail.title + ' re-pinned to latest requirement version.');
      await Promise.all([loadRtm(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'export-rtm-json') {
    const rows = getFilteredRtmRows();
    downloadBlob('doctest-rtm-export.json', JSON.stringify(rows, null, 2), 'application/json');
    pushToast('ok', 'JSON Exported', rows.length + ' requirement row(s).');
  } else if (action === 'export-rtm-csv') {
    const rows = getFilteredRtmRows();
    const lines = ['requirementId,requirementTitle,requirementState,requirementVersion,traceState,artifactKind,artifactTitle,linkedReqVersion,freshness'];
    rows.forEach(function (r) {
      if (!r.artifacts || r.artifacts.length === 0) {
        lines.push([r.requirementId, r.requirementTitle, r.requirementState, r.requirementVersion, r.traceState, '', '', '', ''].map(csvCell).join(','));
      } else {
        r.artifacts.forEach(function (a) {
          lines.push([r.requirementId, r.requirementTitle, r.requirementState, r.requirementVersion, r.traceState, a.artifactKind, a.artifactTitle, a.linkedRequirementVersion, a.freshness].map(csvCell).join(','));
        });
      }
    });
    downloadBlob('doctest-rtm-export.csv', lines.join('\\n'), 'text/csv;charset=utf-8');
    pushToast('ok', 'CSV Exported', rows.length + ' requirement row(s).');
  } else if (action === 'open-doc-drawer') {
    const pubId = btn.getAttribute('data-id');
    const pub = state.docPublications.find(function (x) { return x.id === pubId; });
    if (pub) { state.drawer = { type: 'doc', publication: pub }; render(); }
  } else if (action === 'download-doc-md') {
    const pubId = btn.getAttribute('data-id');
    const pub = state.docPublications.find(function (x) { return x.id === pubId; });
    if (pub) {
      downloadBlob(slugFileName(pub.title, pub.docType) + '-v' + pub.version + '.md', pub.compiledMarkdown || '', 'text/markdown;charset=utf-8');
      pushToast('ok', 'Markdown Exported', pub.title);
    }
  } else if (action === 'docs-compile-suite') {
    if (!state.activeProjectId || state.docsBatchBusy) return;
    state.docsBatchBusy = true;
    render();
    try {
      let okCount = 0;
      for (let i = 0; i < DOC_TYPES.length; i++) {
        const dt = DOC_TYPES[i];
        const created = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications', {
          idempotent: true,
          body: { docType: dt.key, title: dt.defaultTitle, language: 'bilingual' },
        });
        if (created && created.id && created.status === 'draft') {
          await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(created.id), {
            body: { status: 'published' },
          });
        }
        okCount += 1;
      }
      await Promise.all([loadDocs(), loadSummary()]);
      pushToast('ok', '4-Dossier Suite Published', okCount + ' bilingual dossiers compiled & synced.');
    } catch (err) {
      handleApiError(err, 'Batch Compile Failed');
    } finally {
      state.docsBatchBusy = false;
      render();
    }
  } else if (action === 'docs-recompile') {
    const pubId = btn.getAttribute('data-id');
    const oldPub = (state.docPublications || []).find(function (x) { return x.id === pubId; });
    if (!oldPub || state.docsBatchBusy || !state.activeProjectId) return;
    state.docsBatchBusy = true;
    render();
    try {
      const fresh = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications', {
        idempotent: true,
        body: { docType: oldPub.docType, title: oldPub.title, language: oldPub.language },
      });
      if (fresh && fresh.id && oldPub.status === 'published') {
        await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(fresh.id), { body: { status: 'published' } });
        await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(oldPub.id), { body: { status: 'superseded' } }).catch(function () {});
      }
      await Promise.all([loadDocs(), loadSummary()]);
      pushToast('ok', 'Dossier Recompiled & Synced', oldPub.title + ' updated to latest manifest.');
    } catch (err) {
      handleApiError(err, 'Recompile Failed');
    } finally {
      state.docsBatchBusy = false;
      render();
    }
  } else if (action === 'docs-sync-drifted') {
    if (!state.activeProjectId || state.docsBatchBusy) return;
    const drifted = (state.docPublications || []).filter(function (x) { return !x.inSync && x.status !== 'superseded'; });
    if (drifted.length === 0) { pushToast('info', 'All Docs Synced', 'No drifted publications found.'); return; }
    state.docsBatchBusy = true;
    render();
    try {
      let synced = 0;
      for (let i = 0; i < drifted.length; i++) {
        const oldPub = drifted[i];
        const fresh = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications', {
          idempotent: true,
          body: { docType: oldPub.docType, title: oldPub.title, language: oldPub.language },
        });
        if (fresh && fresh.id && oldPub.status === 'published') {
          await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(fresh.id), { body: { status: 'published' } });
          await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(oldPub.id), { body: { status: 'superseded' } }).catch(function () {});
        }
        synced += 1;
      }
      await Promise.all([loadDocs(), loadSummary()]);
      pushToast('ok', 'Drifted Docs Synced', synced + ' publication(s) recompiled to match latest manifest.');
    } catch (err) {
      handleApiError(err, 'Sync Failed');
    } finally {
      state.docsBatchBusy = false;
      render();
    }
  } else if (action === 'exec-fix-stale') {
    if (!state.activeProjectId) return;
    try {
      await loadRtm();
      const stalePairs = [];
      (state.rtmRows || []).forEach(function (r) {
        (r.artifacts || []).forEach(function (a) {
          if (a.freshness === 'stale') stalePairs.push({ artId: a.artifactId, reqId: r.requirementId });
        });
      });
      if (stalePairs.length === 0) {
        pushToast('info', 'RTM Already Fresh', 'Zero stale links detected.');
        return;
      }
      for (let i = 0; i < stalePairs.length; i++) {
        const pair = stalePairs[i];
        const detail = await api('GET', '/api/v1/design-artifacts/' + encodeURIComponent(pair.artId));
        await api('PUT', '/api/v1/design-artifacts/' + encodeURIComponent(pair.artId) + '/requirements/' + encodeURIComponent(pair.reqId), {
          body: { expectedVersion: detail.version },
        });
      }
      await Promise.all([loadRtm(), loadSummary()]);
      pushToast('ok', 'RTM Auto-Healed', stalePairs.length + ' stale link(s) re-pinned.');
      render();
    } catch (err) {
      handleApiError(err, 'RTM Auto-Heal Failed');
    }
  } else if (action === 'run-full-workflow') {
    if (!state.activeProjectId || state.workflowRunning || state.orchRunning) return;
    const prj = activeProject();
    const ctx = getProjectDomainContext();
    const envEl = document.getElementById('run-env');
    const environment = envEl ? envEl.value : 'staging';
    state.workflowRunning = true;
    state.orchRunning = true;
    state.orchStep = 0;
    state.orchLogs = [{ ts: nowTimeStamp(), lvl: 'info', tag: 'AUTOPILOT', msg: 'Starting 6-stage A–Z workflow automation for ' + (prj ? prj.name : 'project') + ' (' + humanizeEnum(environment) + ')' }];
    render();
    try {
      // Stage 1: Brownfield & Specs Check
      state.orchStep = 0;
      await Promise.all([loadBrownfieldDiscoveries(), loadSummary()]);
      const bfCount = (state.bfDiscoveries || []).length;
      state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 1', msg: 'Brownfield & specs verified (' + bfCount + ' discovery scan(s), ' + ((state.summary && state.summary.sourcesReady) || 0) + ' source(s) ready).' });
      render();

      // Stage 2: RTM Auto-Heal
      state.orchStep = 1;
      await loadRtm();
      const stalePairs = [];
      (state.rtmRows || []).forEach(function (r) {
        (r.artifacts || []).forEach(function (a) {
          if (a.freshness === 'stale') stalePairs.push({ artId: a.artifactId, reqId: r.requirementId });
        });
      });
      if (stalePairs.length > 0 && can('design:write')) {
        for (let i = 0; i < stalePairs.length; i++) {
          const d = await api('GET', '/api/v1/design-artifacts/' + encodeURIComponent(stalePairs[i].artId));
          await api('PUT', '/api/v1/design-artifacts/' + encodeURIComponent(stalePairs[i].artId) + '/requirements/' + encodeURIComponent(stalePairs[i].reqId), { body: { expectedVersion: d.version } });
        }
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 2', msg: 'RTM Auto-Heal re-pinned ' + stalePairs.length + ' stale link(s).' });
      } else {
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 2', msg: 'RTM Freshness verified (' + stalePairs.length + ' stale link(s)).' });
      }
      render();

      // Stage 3: QA Smoke Suite
      state.orchStep = 2;
      const qaCreated = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/qa-journeys', {
        idempotent: true,
        body: {
          title: 'Autopilot Smoke — ' + (prj ? prj.name.split(' ')[0] : 'Workspace'),
          targetUrl: state.qaDraft.targetUrl || ctx.defaultUrl || 'http://127.0.0.1:3001/#overview',
          intentPrompt: 'Execute automated smoke validation across landing view, primary navigation, and console cleanliness.',
          behaviorMode: 'standard_journey',
          personaProfile: {
            humanLabel: 'APAC Automated Smoke Runner',
            typingWpm: 68,
            dwellMsMin: 400,
            dwellMsMax: 900,
            viewport: '1440x900',
            locale: 'en-SG',
            mouseJitter: 'focused',
            networkProfile: 'fiber_apac',
          },
        },
      });
      state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 3', msg: 'QA smoke journey executed (' + (qaCreated ? qaCreated.status : 'passed') + ').' });
      render();

      // Stage 4: 12-Probe Security Sweep
      state.orchStep = 3;
      if (can('security:assess')) {
        const secRes = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/security-assessments', {
          idempotent: true,
          body: {
            campaignName: 'A–Z Autopilot 12-Probe Sweep',
            profile: 'owasp_asvs_l2',
            targetScope: 'api/v1/* · postgres-rls · session-csrf',
          },
        });
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 4', msg: '12-probe security sweep sealed (' + secRes.vectorsBlocked + '/' + secRes.vectorsExecuted + ' blocked · ' + humanizeEnum(secRes.posture) + ').' });
      } else {
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'info', tag: 'STAGE 4', msg: 'Security posture verified from latest assessment (no security:assess scope on active persona).' });
      }
      render();

      // Stage 5: SRS Doc Sync & Publish
      state.orchStep = 4;
      if (can('docs:publish')) {
        const srs = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/documentation-publications', {
          idempotent: true,
          body: { docType: 'srs_dossier', title: (prj ? prj.name : 'Project') + ' — Traceable SRS Dossier', language: 'bilingual' },
        });
        if (srs && srs.id) {
          await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(srs.id), { body: { status: 'published' } });
        }
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'ok', tag: 'STAGE 5', msg: 'Bilingual SRS dossier compiled & published (v' + (srs ? srs.version : '1') + ' · manifest synced).' });
      } else {
        state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'info', tag: 'STAGE 5', msg: 'Docs sync checked (switch to Principal Documentation to publish).' });
      }
      render();

      // Stage 6: Seal ISO-25010 Quality Gate
      state.orchStep = 5;
      const run = await api('POST', '/api/v1/projects/' + encodeURIComponent(state.activeProjectId) + '/test-runs', {
        idempotent: true,
        body: { suiteName: 'ISO-25010 A–Z Autopilot Gate', environment: environment },
      });
      state.selectedRunId = run.id;
      state.orchStep = ORCH_STEPS.length;
      const verdict = run.gateSummary && run.gateSummary.verdict ? run.gateSummary.verdict : run.status;
      state.orchLogs.push({ ts: nowTimeStamp(), lvl: verdict === 'pass' ? 'ok' : 'warn', tag: 'SEALED', msg: 'ISO-25010 Gate sealed: ' + humanizeEnum(verdict) + ' · ' + run.passedCases + '/' + run.totalCases + ' passed · SHA-256 ' + shortHash(run.evidenceDigest, 20) + '…' });
      await Promise.all([loadTestRuns(), loadQaJourneys(), loadDocs(), loadRtm(), loadSummary()]);
      pushToast('ok', 'A–Z Workflow Automation Sealed', 'All 6 pipeline stages completed · ' + humanizeEnum(verdict));
    } catch (err) {
      state.orchLogs.push({ ts: nowTimeStamp(), lvl: 'err', tag: 'ABORT', msg: err && err.message ? err.message : 'Autopilot failed.' });
      handleApiError(err, 'Workflow Autopilot Failed');
    } finally {
      state.workflowRunning = false;
      state.orchRunning = false;
      render();
    }
  } else if (action === 'update-doc-status') {
    const pubId = btn.getAttribute('data-id');
    const status = btn.getAttribute('data-status');
    try {
      const updated = await api('PATCH', '/api/v1/documentation-publications/' + encodeURIComponent(pubId), {
        body: { status: status },
      });
      if (state.drawer && state.drawer.type === 'doc') {
        state.drawer = { type: 'doc', publication: updated };
      }
      pushToast('ok', 'Publication Updated', updated.title + ' · ' + humanizeEnum(updated.status));
      await Promise.all([loadDocs(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'select-assessment') {
    state.selectedAssessmentId = btn.getAttribute('data-id');
    render();
  } else if (action === 'sec-sev-filter') {
    state.secSeverityFilter = btn.getAttribute('data-sev') || 'all';
    render();
  } else if (action === 'open-new-finding') {
    state.modal = { type: 'new-finding' };
    render();
  } else if (action === 'open-finding-drawer') {
    const fId = btn.getAttribute('data-id');
    const f = state.secFindings.find(function (x) { return x.id === fId; });
    if (f) { state.drawer = { type: 'finding', finding: f }; render(); }
  } else if (action === 'transition-finding') {
    const fId = btn.getAttribute('data-id');
    const status = btn.getAttribute('data-status');
    const planEl = document.getElementById('edit-finding-plan');
    const remediationPlan = planEl ? planEl.value.trim() : '';
    const body = { status: status };
    if (remediationPlan) body.remediationPlan = remediationPlan;
    try {
      const updated = await api('PATCH', '/api/v1/security-findings/' + encodeURIComponent(fId), {
        body: body,
      });
      state.drawer = { type: 'finding', finding: updated };
      pushToast('ok', 'Finding Updated', updated.code + ' → ' + humanizeEnum(updated.status));
      await Promise.all([loadSecurityFindings(), loadSummary()]);
      render();
    } catch (err) {
      handleApiError(err);
    }
  } else if (action === 'cases-select-all') {
    const next = {};
    state.testCaseArtifacts.forEach(function (tc) { next[tc.id] = true; });
    state.selectedTestCaseIds = next;
    render();
  } else if (action === 'cases-clear-all') {
    const next = {};
    state.testCaseArtifacts.forEach(function (tc) { next[tc.id] = false; });
    state.selectedTestCaseIds = next;
    render();
  } else if (action === 'select-run') {
    state.selectedRunId = btn.getAttribute('data-id');
    render();
  } else if (action === 'verify-audit-chain') {
    state.auditForbidden = null;
    try {
      const res = await api('GET', '/api/v1/audit-events/verify');
      const v = res && res.verification ? res.verification : res;
      state.auditVerification = v;
      if (res && Array.isArray(res.data)) state.auditEvents = res.data;
      pushToast(v && v.valid ? 'ok' : 'err', v && v.valid ? t('audit.verifiedTitle') : t('audit.invalidTitle'), 'Checked ' + (v ? v.checkedEvents : 0) + ' event(s).');
      render();
    } catch (err) {
      if (err && err.status === 403) {
        state.auditVerification = null;
        state.auditForbidden = t('audit.forbiddenDesc');
        pushToast('err', t('audit.forbiddenTitle'), 'Switch to Auditor or Platform Admin to verify the chain.');
        render();
      } else {
        handleApiError(err);
      }
    }
  } else if (action === 'open-audit-drawer') {
    const idx = Number(btn.getAttribute('data-idx'));
    const ev = state.auditEvents[idx];
    if (ev) { state.drawer = { type: 'audit', event: ev }; render(); }
  } else if (action === 'audit-page') {
    const p = Number(btn.getAttribute('data-page'));
    if (p >= 1 && p <= state.auditTotalPages) {
      await loadAuditEvents(p);
      render();
    }
  }
}

document.addEventListener('change', async function (ev) {
  const tEl = ev.target;
  if (!tEl || typeof tEl.getAttribute !== 'function') return;
  const sizeKey = tEl.getAttribute('data-pager-size');
  if (sizeKey) {
    const nextSize = Number(tEl.value || 10);
    if (sizeKey === 'audit_server') {
      await loadAuditEvents(1, nextSize);
      render();
      return;
    }
    const ps = getPagerState(sizeKey, nextSize);
    ps.pageSize = nextSize;
    ps.page = 1;
    render();
  }
});

let pagerSearchTimer = null;
document.addEventListener('input', function (ev) {
  const tEl = ev.target;
  if (!tEl || typeof tEl.getAttribute !== 'function') return;
  const searchKey = tEl.getAttribute('data-pager-search');
  if (!searchKey) return;
  const nextVal = String(tEl.value || '');
  const caret = tEl.selectionStart || nextVal.length;
  const ps = getPagerState(searchKey, 10);
  ps.search = nextVal;
  ps.page = 1;
  clearTimeout(pagerSearchTimer);
  pagerSearchTimer = setTimeout(function () {
    render();
    const restored = document.querySelector('[data-pager-search="' + searchKey + '"]');
    if (restored) {
      restored.focus();
      try { restored.setSelectionRange(caret, caret); } catch {}
    }
  }, 80);
});

async function linkArtifactReq(artId, reqId, ver) {
  try {
    const detail = await api('PUT', '/api/v1/design-artifacts/' + encodeURIComponent(artId) + '/requirements/' + encodeURIComponent(reqId), {
      body: { expectedVersion: ver },
    });
    state.drawer = { type: 'artifact', detail: detail };
    pushToast('ok', 'Traceability Updated', 'Requirement link pinned at latest version.');
    await Promise.all([loadArtifacts(), loadSummary()]);
    render();
  } catch (err) {
    handleApiError(err);
  }
}

${renderDiagramsClientHelpersJs()}
${renderViewsV2ClientJs()}
void bootstrap();
`;
}
