export interface ManualTable {
  headers: string[];
  rows: string[][];
}

export interface ManualSection {
  heading: string;
  body: string;
  bullets?: string[];
  code?: string;
  table?: ManualTable;
  svg?: string;
}

export interface ManualChapter {
  id: string;
  number: string;
  title: string;
  summary: string;
  targetView?:
    | 'overview'
    | 'sources'
    | 'requirements'
    | 'design'
    | 'rtm'
    | 'qa'
    | 'brownfield'
    | 'docs'
    | 'security'
    | 'execution'
    | 'monitoring'
    | 'audit'
    | 'manual';
  recommendedRole?: string;
  sections: ManualSection[];
}

export interface ManualLocale {
  title: string;
  subtitle: string;
  chapters: ManualChapter[];
}

const C4_ARCHITECTURE_SVG_EN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 392" width="100%" role="img" aria-labelledby="c4-en-title c4-en-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="c4-en-title">DocTest Forge V2 Modular Monolith and Multi-Tenant Isolation Architecture</title>
  <desc id="c4-en-desc">Diagram showing Web Governance BFF with 13 sidebar modules, Enterprise IdP, Worker process, API Modular Monolith with 12 roles and 29 permissions including QA Studio, Brownfield Discovery, PDF 1.4 Engine, 12-Probe Security, and APM Monitoring, PostgreSQL 17 with forced row-level security and dynamic tenant provisioning, and tenant-prefixed artifact storage.</desc>
  <defs>
    <marker id="arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475467"/>
    </marker>
    <marker id="arrow-blue-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="36" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="20" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">C4 MODULAR MONOLITH &amp; ZERO-TRUST TENANT ISOLATION (V2)</text>
  <text x="860" y="23" text-anchor="end" font-size="10.5" fill="#E2E6ED">Sovereign Daylight · /api/v1 · 13 Modules</text>

  <rect x="24" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.5"/>
  <text x="148" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Web Governance BFF (apps/web :3001)</text>
  <text x="148" y="96" text-anchor="middle" font-size="10.2" fill="#475467">__Host-doctest_session + X-CSRF-Token</text>

  <rect x="316" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="440" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Enterprise IdP (OIDC / SAML)</text>
  <text x="440" y="96" text-anchor="middle" font-size="10.2" fill="#475467">jose signature check · Fail-closed claims</text>

  <rect x="608" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="732" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Worker Process (apps/worker)</text>
  <text x="732" y="96" text-anchor="middle" font-size="10.2" fill="#475467">Ingestion jobs · Temporal port adapter</text>

  <line x1="148" y1="112" x2="148" y2="142" stroke="#175CD3" stroke-width="1.6" marker-end="url(#arrow-blue-en)"/>
  <text x="156" y="131" font-size="9.5" font-weight="600" fill="#175CD3">HTTPS REST /api/v1 (:3100)</text>
  <line x1="440" y1="112" x2="440" y2="142" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-en)"/>
  <text x="448" y="131" font-size="9.5" fill="#475467">Callback verify</text>
  <line x1="732" y1="142" x2="732" y2="112" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-en)"/>
  <text x="724" y="131" text-anchor="end" font-size="9.5" fill="#475467">Workflow port</text>

  <rect x="24" y="144" width="832" height="106" rx="6" fill="#FFFFFF" stroke="#0F3D7A" stroke-width="1.6"/>
  <text x="40" y="164" font-size="10.8" font-weight="700" fill="#0F3D7A">API MODULAR MONOLITH (apps/api · Strict Zod · Pure-TS PDF 1.4 · SSRF Blocklist · 12 Roles / 29 Permissions)</text>

  <rect x="38" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="85.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">identity-access</text>
  <text x="85.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Sessions &amp; RBAC</text>

  <rect x="139" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="186.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">tenant-project</text>
  <text x="186.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">POST /tenants</text>

  <rect x="240" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="287.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">intake-evidence</text>
  <text x="287.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Chunks &amp; Hold</text>

  <rect x="341" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="388.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">req &amp; design</text>
  <text x="388.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">RTM · C4 / ERD</text>

  <rect x="442" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="489.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">qa &amp; brownfield</text>
  <text x="489.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Spec · SSRF gate</text>

  <rect x="543" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="590.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">principal-docs</text>
  <text x="590.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Sync · PDF 1.4</text>

  <rect x="644" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="691.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">security-12p</text>
  <text x="691.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">STRIDE · CVSS</text>

  <rect x="745" y="176" width="97" height="58" rx="4" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.2"/>
  <text x="793.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">apm &amp; audit</text>
  <text x="793.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Signals · SHA-256</text>

  <line x1="330" y1="250" x2="330" y2="280" stroke="#0F3D7A" stroke-width="1.6" marker-end="url(#arrow-blue-en)"/>
  <text x="340" y="269" font-size="9.5" font-weight="600" fill="#0F3D7A">SET LOCAL app.tenant_id = $1 (NOSUPERUSER / NOBYPASSRLS)</text>
  <line x1="742" y1="250" x2="742" y2="280" stroke="#475467" stroke-width="1.4" marker-end="url(#arrow-en)"/>
  <text x="750" y="269" font-size="9.5" fill="#475467">SHA-256 keyed</text>

  <rect x="24" y="282" width="612" height="92" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <text x="40" y="302" font-size="10.5" font-weight="700" fill="#0F3D7A">POSTGRESQL 17 · FORCE ROW LEVEL SECURITY + COMPOSITE (tenant_id, id) FOREIGN KEYS</text>

  <rect x="40" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="108" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">PT Nusantara</text>
  <text x="108" y="349" text-anchor="middle" font-size="8.3" fill="#475467">QRIS BI-FAST</text>

  <rect x="186" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="254" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">Meridian APAC</text>
  <text x="254" y="349" text-anchor="middle" font-size="8.3" fill="#475467">Sovereign Cloud</text>

  <rect x="332" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="400" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">AstraMedika</text>
  <text x="400" y="349" text-anchor="middle" font-size="8.3" fill="#475467">Clinical Systems</text>

  <rect x="478" y="314" width="142" height="46" rx="4" fill="#FFFFFF" stroke="#0F3D7A" stroke-dasharray="4 2"/>
  <text x="549" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0F3D7A">+ New Tenants</text>
  <text x="549" y="349" text-anchor="middle" font-size="8.3" fill="#475467">tenant_registry</text>

  <rect x="652" y="282" width="204" height="92" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="754" y="308" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0B1220">Artifact Storage Port</text>
  <text x="754" y="326" text-anchor="middle" font-size="9.5" fill="#475467">S3-compatible boundary</text>
  <text x="754" y="343" text-anchor="middle" font-size="9.5" fill="#475467">Tenant-prefixed keys</text>
  <text x="754" y="360" text-anchor="middle" font-size="9.5" fill="#0F3D7A" font-weight="600">25 MiB cap · Digest verified</text>
</svg>`;

const C4_ARCHITECTURE_SVG_ID = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 392" width="100%" role="img" aria-labelledby="c4-id-title c4-id-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="c4-id-title">Arsitektur Monolit Modular DocTest Forge V2 dan Isolasi Multi-Tenant</title>
  <desc id="c4-id-desc">Diagram yang menampilkan Web BFF dengan 13 modul sidebar, Penyedia Identitas, Proses Worker, API Monolit Modular untuk 12 peran dan 29 izin mencakup QA Studio, Brownfield Discovery, Mesin PDF 1.4, Keamanan 12-Probe, dan Monitoring APM, PostgreSQL 17 dengan FORCE ROW LEVEL SECURITY serta penyediaan tenant dinamis, dan penyimpanan artefak berprefiks tenant.</desc>
  <defs>
    <marker id="arrow-id" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#475467"/>
    </marker>
    <marker id="arrow-blue-id" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="36" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="20" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">C4 MONOLIT MODULAR &amp; ISOLASI TENANT ZERO-TRUST (V2)</text>
  <text x="860" y="23" text-anchor="end" font-size="10.5" fill="#E2E6ED">Sovereign Daylight · /api/v1 · 13 Modul</text>

  <rect x="24" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.5"/>
  <text x="148" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Web BFF Tata Kelola (apps/web :3001)</text>
  <text x="148" y="96" text-anchor="middle" font-size="10.2" fill="#475467">__Host-doctest_session + X-CSRF-Token</text>

  <rect x="316" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="440" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">IdP Korporat (OIDC / SAML)</text>
  <text x="440" y="96" text-anchor="middle" font-size="10.2" fill="#475467">Verifikasi jose · Klaim fail-closed</text>

  <rect x="608" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="732" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Proses Worker (apps/worker)</text>
  <text x="732" y="96" text-anchor="middle" font-size="10.2" fill="#475467">Ingesti dokumen · Adaptor Temporal</text>

  <line x1="148" y1="112" x2="148" y2="142" stroke="#175CD3" stroke-width="1.6" marker-end="url(#arrow-blue-id)"/>
  <text x="156" y="131" font-size="9.5" font-weight="600" fill="#175CD3">HTTPS REST /api/v1 (:3100)</text>
  <line x1="440" y1="112" x2="440" y2="142" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-id)"/>
  <text x="448" y="131" font-size="9.5" fill="#475467">Verifikasi callback</text>
  <line x1="732" y1="142" x2="732" y2="112" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-id)"/>
  <text x="724" y="131" text-anchor="end" font-size="9.5" fill="#475467">Port workflow</text>

  <rect x="24" y="144" width="832" height="106" rx="6" fill="#FFFFFF" stroke="#0F3D7A" stroke-width="1.6"/>
  <text x="40" y="164" font-size="10.8" font-weight="700" fill="#0F3D7A">API MONOLIT MODULAR (apps/api · Zod Ketat · PDF 1.4 Murni TS · Blokir SSRF · 12 Peran / 29 Izin)</text>

  <rect x="38" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="85.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">identity-access</text>
  <text x="85.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Sesi &amp; RBAC</text>

  <rect x="139" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="186.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">tenant-project</text>
  <text x="186.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">POST /tenants</text>

  <rect x="240" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="287.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">intake-evidence</text>
  <text x="287.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Chunk &amp; Hold</text>

  <rect x="341" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="388.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0B1220">req &amp; design</text>
  <text x="388.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">RTM · C4 / ERD</text>

  <rect x="442" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="489.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">qa &amp; brownfield</text>
  <text x="489.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Spec · Gerbang SSRF</text>

  <rect x="543" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="590.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">principal-docs</text>
  <text x="590.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Sinkron · PDF 1.4</text>

  <rect x="644" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="691.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">security-12p</text>
  <text x="691.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">STRIDE · CVSS</text>

  <rect x="745" y="176" width="97" height="58" rx="4" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.2"/>
  <text x="793.5" y="199" text-anchor="middle" font-size="9.2" font-weight="700" fill="#0F3D7A">apm &amp; audit</text>
  <text x="793.5" y="216" text-anchor="middle" font-size="8.4" fill="#475467">Sinyal · SHA-256</text>

  <line x1="330" y1="250" x2="330" y2="280" stroke="#0F3D7A" stroke-width="1.6" marker-end="url(#arrow-blue-id)"/>
  <text x="340" y="269" font-size="9.5" font-weight="600" fill="#0F3D7A">SET LOCAL app.tenant_id = $1 (NOSUPERUSER / NOBYPASSRLS)</text>
  <line x1="742" y1="250" x2="742" y2="280" stroke="#475467" stroke-width="1.4" marker-end="url(#arrow-id)"/>
  <text x="750" y="269" font-size="9.5" fill="#475467">Kunci SHA-256</text>

  <rect x="24" y="282" width="612" height="92" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <text x="40" y="302" font-size="10.5" font-weight="700" fill="#0F3D7A">POSTGRESQL 17 · FORCE ROW LEVEL SECURITY + KUNCI ASING KOMPOSIT (tenant_id, id)</text>

  <rect x="40" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="108" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">PT Nusantara</text>
  <text x="108" y="349" text-anchor="middle" font-size="8.3" fill="#475467">QRIS BI-FAST</text>

  <rect x="186" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="254" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">Meridian APAC</text>
  <text x="254" y="349" text-anchor="middle" font-size="8.3" fill="#475467">Sovereign Cloud</text>

  <rect x="332" y="314" width="136" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="400" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0B1220">AstraMedika</text>
  <text x="400" y="349" text-anchor="middle" font-size="8.3" fill="#475467">Sistem Klinis</text>

  <rect x="478" y="314" width="142" height="46" rx="4" fill="#FFFFFF" stroke="#0F3D7A" stroke-dasharray="4 2"/>
  <text x="549" y="333" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0F3D7A">+ Tenant Baru</text>
  <text x="549" y="349" text-anchor="middle" font-size="8.3" fill="#475467">tenant_registry</text>

  <rect x="652" y="282" width="204" height="92" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="754" y="308" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0B1220">Port Penyimpanan Artefak</text>
  <text x="754" y="326" text-anchor="middle" font-size="9.5" fill="#475467">Antarmuka kompatibel S3</text>
  <text x="754" y="343" text-anchor="middle" font-size="9.5" fill="#475467">Kunci berprefiks tenant</text>
  <text x="754" y="360" text-anchor="middle" font-size="9.5" fill="#0F3D7A" font-weight="600">Batas 25 MiB · Digest teruji</text>
</svg>`;

const POSTGRES_ERD_SVG_EN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 442" width="100%" role="img" aria-labelledby="erd-en-title erd-en-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="erd-en-title">PostgreSQL 17 Forced-RLS Entity Relationship Diagram</title>
  <desc id="erd-en-desc">Entity relationship diagram covering global tenant_registry and RLS-enforced tables tenants, workspaces, projects, sources, requirements, design_artifacts, qa_automation_journeys, brownfield_discoveries, documentation_publications, security_assessments and findings, telemetry_services and incidents, and append-only audit_events linked via composite (tenant_id, id) foreign keys.</desc>
  <defs>
    <marker id="erd-fk-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="36" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="20" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">POSTGRESQL 17 ENTITY RELATIONSHIP DIAGRAM · FORCED RLS (0001–0007)</text>
  <text x="860" y="23" text-anchor="end" font-size="10" fill="#E2E6ED">Composite FK (tenant_id, id)</text>

  <!-- Row 1: Provisioning & Scope -->
  <rect x="24" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 2"/>
  <rect x="24" y="54" width="192" height="22" rx="4" fill="#475467"/>
  <rect x="24" y="66" width="192" height="10" fill="#475467"/>
  <text x="34" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">tenant_registry (Global)</text>
  <text x="34" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">PK id uuid</text>
  <text x="34" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">UQ slug text</text>
  <text x="34" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">name, region, industry</text>
  <text x="34" y="132" font-size="7.6" fill="#475467">Non-RLS switcher directory</text>

  <rect x="242" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="242" y="54" width="192" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="242" y="66" width="192" height="10" fill="#0F3D7A"/>
  <text x="252" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">tenants [FORCE RLS]</text>
  <text x="252" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">PK id uuid</text>
  <text x="252" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">users / roles / sessions</text>
  <text x="252" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">12 roles · 29 permissions</text>
  <text x="252" y="132" font-size="7.6" fill="#0F3D7A">app.tenant_id boundary</text>

  <rect x="460" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="460" y="54" width="192" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="460" y="66" width="192" height="10" fill="#0F3D7A"/>
  <text x="470" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">workspaces [FORCE RLS]</text>
  <text x="470" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant_id, id)</text>
  <text x="470" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">FK tenant_id -&gt; tenants</text>
  <text x="470" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">memberships scoped</text>
  <text x="470" y="132" font-size="7.6" fill="#0F3D7A">Fail-closed scope guard</text>

  <rect x="678" y="54" width="178" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="678" y="54" width="178" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="678" y="66" width="178" height="10" fill="#0F3D7A"/>
  <text x="688" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">projects [FORCE RLS]</text>
  <text x="688" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant_id, id)</text>
  <text x="688" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">FK (tenant_id, ws_id)</text>
  <text x="688" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">name, status, owner</text>
  <text x="688" y="132" font-size="7.6" fill="#0F3D7A">Root governance scope</text>

  <!-- Row 1 Connectors -->
  <line x1="216" y1="96" x2="242" y2="96" stroke="#475467" stroke-width="1.2" stroke-dasharray="3 2"/>
  <line x1="434" y1="96" x2="460" y2="96" stroke="#175CD3" stroke-width="1.5" marker-end="url(#erd-fk-en)"/>
  <line x1="652" y1="96" x2="678" y2="96" stroke="#175CD3" stroke-width="1.5" marker-end="url(#erd-fk-en)"/>

  <!-- Spine down from projects -->
  <line x1="767" y1="138" x2="767" y2="152" stroke="#175CD3" stroke-width="1.4"/>
  <line x1="120" y1="152" x2="767" y2="152" stroke="#175CD3" stroke-width="1.4"/>
  <line x1="120" y1="152" x2="120" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-en)"/>
  <line x1="338" y1="152" x2="338" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-en)"/>
  <line x1="556" y1="152" x2="556" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-en)"/>
  <line x1="767" y1="152" x2="767" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-en)"/>

  <!-- Row 2: Evidence, Requirements, Design, QA Studio -->
  <rect x="24" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="24" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="24" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="34" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">sources &amp; source_chunks</text>
  <text x="34" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">FK (tenant_id, project_id)</text>
  <text x="34" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">sha256 · legal_hold bool</text>
  <text x="34" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">chunk_index · byte_offset</text>
  <text x="34" y="252" font-size="7.8" fill="#0F3D7A">409 LEGAL_HOLD_ACTIVE</text>

  <rect x="242" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="242" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="242" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="252" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">requirements [ISO 29148]</text>
  <text x="252" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant, project, id)</text>
  <text x="252" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">version int · state</text>
  <text x="252" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">evidence_links -&gt; chunks</text>
  <text x="252" y="252" font-size="7.8" fill="#0F3D7A">409 VERSION_CONFLICT</text>

  <rect x="460" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="460" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="460" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="470" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">design_artifacts &amp; rtm</text>
  <text x="470" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">FK (tenant_id, project_id)</text>
  <text x="470" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">7 kinds (C4 / ERD / DDL)</text>
  <text x="470" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">linked_req_version</text>
  <text x="470" y="252" font-size="7.8" fill="#0F3D7A">Auto stale detection</text>

  <rect x="678" y="170" width="178" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="678" y="170" width="178" height="22" rx="4" fill="#175CD3"/>
  <rect x="678" y="182" width="178" height="10" fill="#175CD3"/>
  <text x="688" y="185" font-size="9.4" font-weight="700" fill="#FFFFFF">qa_automation_journeys</text>
  <text x="688" y="208" font-size="8.3" font-family="ui-monospace, monospace" fill="#0B1220">persona_profile jsonb</text>
  <text x="688" y="222" font-size="8.3" font-family="ui-monospace, monospace" fill="#475467">steps_json · self_healed</text>
  <text x="688" y="236" font-size="8.3" font-family="ui-monospace, monospace" fill="#475467">playwright_spec text</text>
  <text x="688" y="252" font-size="7.7" fill="#0F3D7A">FK -&gt; requirements</text>

  <!-- Row 2 cross-links -->
  <line x1="216" y1="218" x2="242" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-en)"/>
  <line x1="434" y1="218" x2="460" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-en)"/>
  <line x1="652" y1="218" x2="678" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-en)"/>

  <!-- Row 3: V2 Discovery, Docs, Security, APM, Audit -->
  <rect x="24" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="24" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="24" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="32" y="309" font-size="8.7" font-weight="700" fill="#FFFFFF">brownfield_discoveries</text>
  <text x="32" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">ownership_attested=true</text>
  <text x="32" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">auth_mode · routes_json</text>
  <text x="32" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">header_checks · blueprint</text>
  <text x="32" y="376" font-size="7.5" fill="#0F3D7A">SSRF blocklist enforced</text>

  <rect x="196" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="196" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="196" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="204" y="309" font-size="8.8" font-weight="700" fill="#FFFFFF">doc_publications</text>
  <text x="204" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">doc_type · language</text>
  <text x="204" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">source_manifest_sha256</text>
  <text x="204" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">in_sync · status</text>
  <text x="204" y="376" font-size="7.5" fill="#0F3D7A">Pure-TS %PDF-1.4 export</text>

  <rect x="368" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="368" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="368" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="376" y="309" font-size="8.6" font-weight="700" fill="#FFFFFF">security_assess / findings</text>
  <text x="376" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">probe_results (12)</text>
  <text x="376" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">RLS-01..FIND-12</text>
  <text x="376" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">stride · cvss_v4 · RT-###</text>
  <text x="376" y="376" font-size="7.5" fill="#0F3D7A">Zero exploit payloads</text>

  <rect x="540" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="540" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="540" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="548" y="309" font-size="8.6" font-weight="700" fill="#FFFFFF">telemetry_svc / incidents</text>
  <text x="548" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">p50/p95/p99 · rps · err%</text>
  <text x="548" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">series_json (24 pts)</text>
  <text x="548" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">sev1..3 · trace_id</text>
  <text x="548" y="376" font-size="7.5" fill="#0F3D7A">FK -&gt; requirements</text>

  <rect x="712" y="294" width="144" height="96" rx="5" fill="#FFFFFF" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="712" y="294" width="144" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="712" y="306" width="144" height="10" fill="#0F3D7A"/>
  <text x="720" y="309" font-size="8.8" font-weight="700" fill="#FFFFFF">audit_events &amp; uat</text>
  <text x="720" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">sequence_no bigint</text>
  <text x="720" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">prev_hash -&gt; hash</text>
  <text x="720" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">test_runs · uat_signoff</text>
  <text x="720" y="376" font-size="7.5" fill="#0F3D7A">NO UPDATE / DELETE</text>

  <!-- Spine down to Row 3 -->
  <line x1="338" y1="266" x2="338" y2="280" stroke="#475467" stroke-width="1.2"/>
  <line x1="104" y1="280" x2="784" y2="280" stroke="#475467" stroke-width="1.2"/>
  <line x1="104" y1="280" x2="104" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-en)"/>
  <line x1="276" y1="280" x2="276" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-en)"/>
  <line x1="448" y1="280" x2="448" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-en)"/>
  <line x1="620" y1="280" x2="620" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-en)"/>
  <line x1="784" y1="280" x2="784" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-en)"/>

  <!-- Footer bar -->
  <rect x="24" y="406" width="832" height="24" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="38" y="421" font-size="8.7" fill="#475467">Isolation invariant: every tenant-owned table enforces <tspan font-weight="700" fill="#0F3D7A">FORCE ROW LEVEL SECURITY</tspan> + <tspan font-family="ui-monospace, monospace" fill="#0B1220">nullif(current_setting('app.tenant_id', true), '')::uuid</tspan> · DB role: <tspan font-weight="700" fill="#0B1220">NOSUPERUSER / NOBYPASSRLS</tspan></text>
</svg>`;

const POSTGRES_ERD_SVG_ID = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 442" width="100%" role="img" aria-labelledby="erd-id-title erd-id-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="erd-id-title">Diagram Relasi Entitas PostgreSQL 17 dengan FORCE ROW LEVEL SECURITY</title>
  <desc id="erd-id-desc">Diagram ERD yang mencakup direktori global tenant_registry serta tabel berisolasi RLS tenants, workspaces, projects, sources, requirements, design_artifacts, qa_automation_journeys, brownfield_discoveries, doc_publications, security_assessments dan findings, telemetry_services dan incidents, serta audit_events append-only dengan kunci asing komposit (tenant_id, id).</desc>
  <defs>
    <marker id="erd-fk-id" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="36" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="20" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">DIAGRAM ERD POSTGRESQL 17 · FORCE RLS (MIGRASI 0001–0007)</text>
  <text x="860" y="23" text-anchor="end" font-size="10" fill="#E2E6ED">Kunci Asing Komposit (tenant_id, id)</text>

  <rect x="24" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 2"/>
  <rect x="24" y="54" width="192" height="22" rx="4" fill="#475467"/>
  <rect x="24" y="66" width="192" height="10" fill="#475467"/>
  <text x="34" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">tenant_registry (Global)</text>
  <text x="34" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">PK id uuid</text>
  <text x="34" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">UQ slug text</text>
  <text x="34" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">name, region, industry</text>
  <text x="34" y="132" font-size="7.6" fill="#475467">Direktori non-RLS switcher</text>

  <rect x="242" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="242" y="54" width="192" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="242" y="66" width="192" height="10" fill="#0F3D7A"/>
  <text x="252" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">tenants [FORCE RLS]</text>
  <text x="252" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">PK id uuid</text>
  <text x="252" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">users / roles / sessions</text>
  <text x="252" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">12 peran · 29 izin</text>
  <text x="252" y="132" font-size="7.6" fill="#0F3D7A">Batas app.tenant_id</text>

  <rect x="460" y="54" width="192" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="460" y="54" width="192" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="460" y="66" width="192" height="10" fill="#0F3D7A"/>
  <text x="470" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">workspaces [FORCE RLS]</text>
  <text x="470" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant_id, id)</text>
  <text x="470" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">FK tenant_id -&gt; tenants</text>
  <text x="470" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">keanggotaan bercakupan</text>
  <text x="470" y="132" font-size="7.6" fill="#0F3D7A">Penjaga cakupan fail-closed</text>

  <rect x="678" y="54" width="178" height="84" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.4"/>
  <rect x="678" y="54" width="178" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="678" y="66" width="178" height="10" fill="#0F3D7A"/>
  <text x="688" y="69" font-size="9.6" font-weight="700" fill="#FFFFFF">projects [FORCE RLS]</text>
  <text x="688" y="92" font-size="8.6" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant_id, id)</text>
  <text x="688" y="106" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">FK (tenant_id, ws_id)</text>
  <text x="688" y="120" font-size="8.6" font-family="ui-monospace, monospace" fill="#475467">nama, status, pemilik</text>
  <text x="688" y="132" font-size="7.6" fill="#0F3D7A">Akar cakupan tata kelola</text>

  <line x1="216" y1="96" x2="242" y2="96" stroke="#475467" stroke-width="1.2" stroke-dasharray="3 2"/>
  <line x1="434" y1="96" x2="460" y2="96" stroke="#175CD3" stroke-width="1.5" marker-end="url(#erd-fk-id)"/>
  <line x1="652" y1="96" x2="678" y2="96" stroke="#175CD3" stroke-width="1.5" marker-end="url(#erd-fk-id)"/>

  <line x1="767" y1="138" x2="767" y2="152" stroke="#175CD3" stroke-width="1.4"/>
  <line x1="120" y1="152" x2="767" y2="152" stroke="#175CD3" stroke-width="1.4"/>
  <line x1="120" y1="152" x2="120" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-id)"/>
  <line x1="338" y1="152" x2="338" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-id)"/>
  <line x1="556" y1="152" x2="556" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-id)"/>
  <line x1="767" y1="152" x2="767" y2="168" stroke="#175CD3" stroke-width="1.4" marker-end="url(#erd-fk-id)"/>

  <rect x="24" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="24" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="24" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="34" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">sources &amp; source_chunks</text>
  <text x="34" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">FK (tenant_id, project_id)</text>
  <text x="34" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">sha256 · legal_hold bool</text>
  <text x="34" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">chunk_index · byte_offset</text>
  <text x="34" y="252" font-size="7.8" fill="#0F3D7A">409 LEGAL_HOLD_ACTIVE</text>

  <rect x="242" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="242" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="242" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="252" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">requirements [ISO 29148]</text>
  <text x="252" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">UQ (tenant, project, id)</text>
  <text x="252" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">version int · state</text>
  <text x="252" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">evidence_links -&gt; chunks</text>
  <text x="252" y="252" font-size="7.8" fill="#0F3D7A">409 VERSION_CONFLICT</text>

  <rect x="460" y="170" width="192" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="460" y="170" width="192" height="22" rx="4" fill="#175CD3"/>
  <rect x="460" y="182" width="192" height="10" fill="#175CD3"/>
  <text x="470" y="185" font-size="9.5" font-weight="700" fill="#FFFFFF">design_artifacts &amp; rtm</text>
  <text x="470" y="208" font-size="8.5" font-family="ui-monospace, monospace" fill="#0B1220">FK (tenant_id, project_id)</text>
  <text x="470" y="222" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">7 jenis (C4 / ERD / DDL)</text>
  <text x="470" y="236" font-size="8.5" font-family="ui-monospace, monospace" fill="#475467">linked_req_version</text>
  <text x="470" y="252" font-size="7.8" fill="#0F3D7A">Deteksi stale otomatis</text>

  <rect x="678" y="170" width="178" height="96" rx="5" fill="#FFFFFF" stroke="#175CD3" stroke-width="1.4"/>
  <rect x="678" y="170" width="178" height="22" rx="4" fill="#175CD3"/>
  <rect x="678" y="182" width="178" height="10" fill="#175CD3"/>
  <text x="688" y="185" font-size="9.4" font-weight="700" fill="#FFFFFF">qa_automation_journeys</text>
  <text x="688" y="208" font-size="8.3" font-family="ui-monospace, monospace" fill="#0B1220">persona_profile jsonb</text>
  <text x="688" y="222" font-size="8.3" font-family="ui-monospace, monospace" fill="#475467">steps_json · self_healed</text>
  <text x="688" y="236" font-size="8.3" font-family="ui-monospace, monospace" fill="#475467">playwright_spec text</text>
  <text x="688" y="252" font-size="7.7" fill="#0F3D7A">FK -&gt; requirements</text>

  <line x1="216" y1="218" x2="242" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-id)"/>
  <line x1="434" y1="218" x2="460" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-id)"/>
  <line x1="652" y1="218" x2="678" y2="218" stroke="#175CD3" stroke-width="1.3" marker-end="url(#erd-fk-id)"/>

  <rect x="24" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="24" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="24" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="32" y="309" font-size="8.7" font-weight="700" fill="#FFFFFF">brownfield_discoveries</text>
  <text x="32" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">ownership_attested=true</text>
  <text x="32" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">auth_mode · routes_json</text>
  <text x="32" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">header_checks · blueprint</text>
  <text x="32" y="376" font-size="7.5" fill="#0F3D7A">Blokir SSRF ditegakkan</text>

  <rect x="196" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="196" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="196" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="204" y="309" font-size="8.8" font-weight="700" fill="#FFFFFF">doc_publications</text>
  <text x="204" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">doc_type · language</text>
  <text x="204" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">source_manifest_sha256</text>
  <text x="204" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">in_sync · status</text>
  <text x="204" y="376" font-size="7.5" fill="#0F3D7A">Ekspor %PDF-1.4 murni TS</text>

  <rect x="368" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="368" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="368" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="376" y="309" font-size="8.6" font-weight="700" fill="#FFFFFF">security_assess / findings</text>
  <text x="376" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">probe_results (12)</text>
  <text x="376" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">RLS-01..FIND-12</text>
  <text x="376" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">stride · cvss_v4 · RT-###</text>
  <text x="376" y="376" font-size="7.5" fill="#0F3D7A">Nol payload eksploit</text>

  <rect x="540" y="294" width="160" height="96" rx="5" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.3"/>
  <rect x="540" y="294" width="160" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="540" y="306" width="160" height="10" fill="#0F3D7A"/>
  <text x="548" y="309" font-size="8.6" font-weight="700" fill="#FFFFFF">telemetry_svc / incidents</text>
  <text x="548" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">p50/p95/p99 · rps · err%</text>
  <text x="548" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">series_json (24 titik)</text>
  <text x="548" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">sev1..3 · trace_id</text>
  <text x="548" y="376" font-size="7.5" fill="#0F3D7A">FK -&gt; requirements</text>

  <rect x="712" y="294" width="144" height="96" rx="5" fill="#FFFFFF" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="712" y="294" width="144" height="22" rx="4" fill="#0F3D7A"/>
  <rect x="712" y="306" width="144" height="10" fill="#0F3D7A"/>
  <text x="720" y="309" font-size="8.8" font-weight="700" fill="#FFFFFF">audit_events &amp; uat</text>
  <text x="720" y="331" font-size="8" font-family="ui-monospace, monospace" fill="#0B1220">sequence_no bigint</text>
  <text x="720" y="345" font-size="8" font-family="ui-monospace, monospace" fill="#475467">prev_hash -&gt; hash</text>
  <text x="720" y="359" font-size="8" font-family="ui-monospace, monospace" fill="#475467">test_runs · uat_signoff</text>
  <text x="720" y="376" font-size="7.5" fill="#0F3D7A">TANPA UPDATE / DELETE</text>

  <line x1="338" y1="266" x2="338" y2="280" stroke="#475467" stroke-width="1.2"/>
  <line x1="104" y1="280" x2="784" y2="280" stroke="#475467" stroke-width="1.2"/>
  <line x1="104" y1="280" x2="104" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-id)"/>
  <line x1="276" y1="280" x2="276" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-id)"/>
  <line x1="448" y1="280" x2="448" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-id)"/>
  <line x1="620" y1="280" x2="620" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-id)"/>
  <line x1="784" y1="280" x2="784" y2="294" stroke="#175CD3" stroke-width="1.2" marker-end="url(#erd-fk-id)"/>

  <rect x="24" y="406" width="832" height="24" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="38" y="421" font-size="8.7" fill="#475467">Invarian isolasi: setiap tabel milik tenant menegakkan <tspan font-weight="700" fill="#0F3D7A">FORCE ROW LEVEL SECURITY</tspan> + <tspan font-family="ui-monospace, monospace" fill="#0B1220">nullif(current_setting('app.tenant_id', true), '')::uuid</tspan> · Peran DB: <tspan font-weight="700" fill="#0B1220">NOSUPERUSER / NOBYPASSRLS</tspan></text>
</svg>`;

const HASH_CHAIN_SVG_EN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 264" width="100%" role="img" aria-labelledby="chain-en-title chain-en-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="chain-en-title">Tamper-Evident SHA-256 Audit Hash Chain</title>
  <desc id="chain-en-desc">Three sequential audit records linked through previousHash and SHA-256 over canonicalJson payloads, verified end-to-end by AuditVerifier for OUT_OF_ORDER, BROKEN_LINK, and HASH_MISMATCH.</desc>
  <defs>
    <marker id="chain-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="34" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="18" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="22" font-size="11.5" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">SHA-256 AUDIT HASH CHAIN (packages/audit/src/canonical-json.ts)</text>
  <text x="860" y="22" text-anchor="end" font-size="10" fill="#E2E6ED">Append-Only · Per-Tenant Sequence</text>

  <rect x="24" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="24" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="24" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="36" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #1 · Genesis Event</text>
  <text x="36" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-weight="700" fill="#0B1220">null</tspan> (empty string)</text>
  <text x="36" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">tenant.provisioned</tspan></text>
  <text x="36" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="36" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="44" y="159" font-size="8.8" fill="#475467">SHA-256("" + canonicalPayload)</text>
  <text x="44" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: a4f8c2...91b0</text>

  <line x1="268" y1="124" x2="316" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-en)"/>
  <text x="292" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <rect x="318" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="318" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="318" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="330" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #2 · Chained Event</text>
  <text x="330" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">a4f8c2...91b0</tspan></text>
  <text x="330" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">qa_journey.executed</tspan></text>
  <text x="330" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="330" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="338" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="338" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 7e21d9...04d2</text>

  <line x1="562" y1="124" x2="610" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-en)"/>
  <text x="586" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <rect x="612" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="612" y="54" width="244" height="28" rx="5" fill="#0F3D7A"/>
  <rect x="612" y="70" width="244" height="12" fill="#0F3D7A"/>
  <text x="624" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #3 · Release &amp; APM</text>
  <text x="624" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">7e21d9...04d2</tspan></text>
  <text x="624" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">uat.signoff.recorded</tspan></text>
  <text x="624" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="624" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="632" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="632" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 91bc08...52fa</text>

  <rect x="24" y="210" width="832" height="38" rx="5" fill="#FFFFFF" stroke="#E2E6ED" stroke-width="1.3"/>
  <text x="40" y="233" font-size="10" font-weight="700" fill="#0B1220">AuditVerifier (GET /api/v1/audit-events/verify · audit:verify)</text>
  <text x="462" y="233" font-size="9.5" fill="#475467">Detects tampering:  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">OUT_OF_ORDER</tspan>  ·  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">BROKEN_LINK</tspan>  ·  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">HASH_MISMATCH</tspan></text>
</svg>`;

const HASH_CHAIN_SVG_ID = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 264" width="100%" role="img" aria-labelledby="chain-id-title chain-id-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="chain-id-title">Rantai Hash Audit SHA-256 Tahan Manipulasi</title>
  <desc id="chain-id-desc">Tiga rekaman audit berurutan yang saling tertaut melalui previousHash dan SHA-256 atas payload canonicalJson, diverifikasi menyeluruh oleh AuditVerifier untuk OUT_OF_ORDER, BROKEN_LINK, dan HASH_MISMATCH.</desc>
  <defs>
    <marker id="chain-arrow-id" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#175CD3"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="880" height="34" fill="#0F3D7A" rx="5"/>
  <rect x="0" y="18" width="880" height="16" fill="#0F3D7A"/>
  <text x="20" y="22" font-size="11.5" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">RANTAI HASH AUDIT SHA-256 (packages/audit/src/canonical-json.ts)</text>
  <text x="860" y="22" text-anchor="end" font-size="10" fill="#E2E6ED">Append-Only · Urutan per Tenant</text>

  <rect x="24" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="24" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="24" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="36" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #1 · Rekaman Genesis</text>
  <text x="36" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-weight="700" fill="#0B1220">null</tspan> (string kosong)</text>
  <text x="36" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">tenant.provisioned</tspan></text>
  <text x="36" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="36" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="44" y="159" font-size="8.8" fill="#475467">SHA-256("" + canonicalPayload)</text>
  <text x="44" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: a4f8c2...91b0</text>

  <line x1="268" y1="124" x2="316" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-id)"/>
  <text x="292" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <rect x="318" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="318" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="318" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="330" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #2 · Rekaman Tertaut</text>
  <text x="330" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">a4f8c2...91b0</tspan></text>
  <text x="330" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">qa_journey.executed</tspan></text>
  <text x="330" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="330" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="338" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="338" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 7e21d9...04d2</text>

  <line x1="562" y1="124" x2="610" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-id)"/>
  <text x="586" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <rect x="612" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="612" y="54" width="244" height="28" rx="5" fill="#0F3D7A"/>
  <rect x="612" y="70" width="244" height="12" fill="#0F3D7A"/>
  <text x="624" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #3 · Rilis &amp; APM</text>
  <text x="624" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">7e21d9...04d2</tspan></text>
  <text x="624" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">uat.signoff.recorded</tspan></text>
  <text x="624" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="624" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="632" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="632" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 91bc08...52fa</text>

  <rect x="24" y="210" width="832" height="38" rx="5" fill="#FFFFFF" stroke="#E2E6ED" stroke-width="1.3"/>
  <text x="40" y="233" font-size="10" font-weight="700" fill="#0B1220">AuditVerifier (GET /api/v1/audit-events/verify · audit:verify)</text>
  <text x="462" y="233" font-size="9.5" fill="#475467">Mendeteksi anomali:  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">OUT_OF_ORDER</tspan>  ·  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">BROKEN_LINK</tspan>  ·  <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">HASH_MISMATCH</tspan></text>
</svg>`;

const MANUAL_CONTENT: { en: ManualLocale; id: ManualLocale } = {
  en: {
    title: 'DocTest Forge Enterprise Operating Manual (V2)',
    subtitle:
      'Eight-chapter executive and engineering guide covering 13 governance modules (00–12), multi-tenant provisioning, C4/ERD visuals, QA human-behavior automation, SSRF-gated brownfield discovery, pure-TS PDF 1.4 export, 12-probe defensive security, and post-deploy APM monitoring (EN / ID).',
    chapters: [
      {
        id: 'overview-roi-provisioning',
        number: '01',
        title: 'Executive Overview, ROI Consolidation & Multi-Tenant Provisioning',
        summary:
          'Zero-trust operating principle ("No Claim Without Cryptographic Evidence"), 11→1 tool consolidation yielding >80% modeled cycle-time reduction across 12 roles, and self-service isolated tenant provisioning via POST /api/v1/tenants.',
        targetView: 'overview',
        recommendedRole: 'Platform Admin',
        sections: [
          {
            heading: 'Core Principle & Modular Monolith Topology',
            body: 'DocTest Forge operates as a cloud-neutral modular monolith across 13 sidebar workbenches (00–12), enforcing server-resolved sessions (__Host-doctest_session), HMAC-verified X-CSRF-Token headers, durable Idempotency-Key replay protection, and 12 fixed system roles / 29 canonical permissions. Every artifact—from source chunks and requirements to QA journeys, brownfield blueprints, PDF dossiers, 12-probe assessments, UAT sign-offs, and APM incidents—binds to tenant-scoped PostgreSQL 17 rows and append-only SHA-256 audit events.',
            bullets: [
              '11+ Legacy Tools Consolidated to 1 Control Plane: Jira, Confluence, Word SRS, Excel RTM, TestRail, SwaggerHub, Draw.io, Burp PDF trackers, SecOps queues, Splunk CSV scripts, and email sign-off threads.',
              'Modeled Efficiency Benchmark: 87.3% unweighted average cycle-time reduction (1,048 / 12 roles; range 83% Product Manager to 93% Principal Documentation). Figures are illustrative pre-procurement benchmark models, not audited customer ROI claims.',
              'Alignment Posture: Engineered in alignment with selected ISO, OWASP ASVS v4 L2, WCAG 2.2 AA, GDPR, and UU PDP controls without claiming regulatory certification or legal compliance.',
            ],
            svg: C4_ARCHITECTURE_SVG_EN,
          },
          {
            heading: 'Dynamic Multi-Tenant Provisioning (POST /api/v1/tenants)',
            body: 'Alongside the three pre-seeded enterprise tenants (PT Nusantara Finansial Digital Tbk, Meridian Sovereign Cloud APAC Pte. Ltd., and AstraMedika Clinical Systems Tbk), authorized operators can provision brand-new isolated tenants directly from the topbar "+" button or POST /api/v1/tenants. Each provisioning transaction creates seven atomic foundations inside PostgreSQL 17:',
            table: {
              headers: ['Provisioned Object', 'Isolation & Schema Mechanism', 'Operational Outcome'],
              rows: [
                [
                  'Tenant Row + tenant_registry Entry',
                  'RLS-enforced row in tenants plus global lookup record (id, slug, name, region, industry) in tenant_registry',
                  'Enables instant workspace-switcher discovery without weakening FORCE RLS on tenant data tables.',
                ],
                [
                  'Default Workspace & Initial Project',
                  'Composite (tenant_id, workspace_id) and (tenant_id, id) ownership foreign keys',
                  'Clean greenfield scope ready for source intake, requirements, QA journeys, and discovery.',
                ],
                [
                  '12 Role Personas (29 Permissions)',
                  'Synced idempotently against ROLE_PERMISSION_MATRIX with isolated server memberships',
                  'Immediate least-privilege testing across Platform Admin, Principal Docs, Red Team, QA, UAT, and Auditor.',
                ],
                [
                  'Genesis Audit Event (#1)',
                  'Append-only SHA-256 chain root (previousHash: null) inside audit_events',
                  'Cryptographically anchors the tenant ledger from creation onward.',
                ],
                [
                  'Baseline APM Telemetry Services',
                  'Default rows in telemetry_services (edge, core_api, ledger, async_worker)',
                  'Populates #monitoring with initial 24-interval Golden Signals ready for post-deploy observation.',
                ],
              ],
            },
          },
          {
            heading: '12-Role Tool Consolidation & Modeled Cycle-Time Benchmark',
            body: 'Every role remains strictly scoped by server-verified memberships. Percentages below represent illustrative enterprise benchmark models (not audited customer ROI claims).',
            table: {
              headers: ['Enterprise Role', 'Grants', 'Key Segregation Rule', 'Modeled Reduction'],
              rows: [
                ['Platform Admin', '29 / 29', 'Break-glass admin; avoid reusing for routine UAT/audit sign-off', '86%'],
                ['Project Owner', '26 / 29', 'Lacks tenant:manage, session:revoke, and audit:verify', '84%'],
                ['Business Analyst', '13 / 29', 'requirement:write + design:write; no publish, assess, run, or UAT', '88%'],
                ['Product Manager', '13 / 29', 'requirement:write + design:write; no publish, assess, run, or UAT', '83%'],
                ['Solution Architect', '12 / 29', 'design:write only; maintains C4/ERD/DDL and API drafts', '87%'],
                ['Developer', '11 / 29', 'Read-only baseline; inspects specs, RTM, and findings', '85%'],
                ['QA Engineer', '13 / 29', 'design:write + execution:run; cannot self-approve UAT', '91%'],
                ['UAT Approver', '12 / 29', 'uat:approve only; bound to immutable TestRun.evidenceDigest', '89%'],
                ['Principal Documentation', '12 / 29', 'docs:publish only; compiles dossiers & .pdf without altering specs', '93%'],
                ['Red Team Penetration Testing', '12 / 29', 'security:assess only; runs 12 defensive probes & RT-### triage', '84%'],
                ['Auditor', '13 / 29', 'audit:read + audit:verify; zero write permissions', '92%'],
                ['Viewer', '11 / 29', 'Read-only baseline across assigned scope', '86%'],
              ],
            },
          },
        ],
      },
      {
        id: 'qris-11-stage-walkthrough',
        number: '02',
        title: 'End-to-End 11-Stage (A–K) QRIS Cross-Border Settlement Walkthrough',
        summary:
          'Complete A–K operational playbook for BI-FAST ↔ PayNow Instant Settlement v2.4 spanning all 13 sidebar modules (00–12), from tenant provisioning through post-deploy APM monitoring and Auditor SHA-256 chain verification.',
        targetView: 'sources',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Scenario: PT Nusantara Finansial Digital Tbk — QRIS v2.4 (Stages A–K)',
            body: 'Teams execute Stages A through K sequentially so every source, requirement, diagram, automated QA journey, brownfield blueprint, PDF dossier, 12-probe security assessment, release sign-off, and post-deploy incident links into one verifiable SHA-256 chain.',
            table: {
              headers: ['Stage', 'Sidebar Module', 'Primary Role', 'Key Action & Observable Evidence'],
              rows: [
                [
                  'A · Scope & Provisioning',
                  '00 Executive & ROI (#overview)',
                  'Platform Admin',
                  'Verify GET /api/v1/me scope or provision a fresh tenant via POST /api/v1/tenants (+ button). Confirm 12 personas, genesis audit #1, and baseline telemetry services.',
                ],
                [
                  'B · Source Intake & Hold',
                  '01 Source Intake (#sources)',
                  'Project Owner',
                  'Upload regulatory PDF/DOCX/MD/JSON/CSV/HTML/TXT (max 25 MiB base64) with Idempotency-Key; mark BI/MAS circulars legal_hold = true and verify chunk digests.',
                ],
                [
                  'C · Requirements & Evidence',
                  '02 Requirements (#requirements)',
                  'Business Analyst',
                  'Author ISO 29148 requirements (FX lock TTL, ISO 20022 timeout) via POST /requirements and attach chunkSha256 citations via PUT /evidence/{chunkId}.',
                ],
                [
                  'D · Design & Visuals',
                  '03 Design & Diagrams (#design)',
                  'Solution Architect',
                  'Author 7 artifact kinds; inspect C4 Context/Container, PostgreSQL 17 ERD, and Zero-Trust Sequence SVGs; test live DDL→ERD parser and export SVG.',
                ],
                [
                  'E · Live RTM & Churn',
                  '04 Traceability RTM (#rtm)',
                  'BA / Architect / QA',
                  'Amend timeout requirement (expectedVersion: 1 → v2), catch stale trace alerts immediately on GET /rtm, update artifacts, and re-link to restore traced.',
                ],
                [
                  'F · Human-Behavior QA',
                  '05 QA Studio (#qa)',
                  'QA Engineer',
                  'Run natural-language intent journey with persona WPM/dwell/jitter and network profile; inspect 6-step visual filmstrip, self-healed selectors, and export Playwright .spec.ts.',
                ],
                [
                  'G · Brownfield Discovery',
                  '06 Brownfield (#brownfield)',
                  'Solution Architect',
                  'Attest ownership, run SSRF-safe blueprint analysis (or passive GET strictly to self-sandbox :3001), review 4 tabs, and 1-click promote requirements & architecture artifact.',
                ],
                [
                  'H · Docs & Native PDF',
                  '07 Principal Docs (#docs)',
                  'Principal Documentation',
                  'Compile bilingual srs_dossier / release_manual with sourceManifestSha256 sync check, publish draft → published, and download pure-TS %PDF-1.4 boardroom dossier.',
                ],
                [
                  'I · 12-Probe Security',
                  '08 Security PenTest (#security)',
                  'Red Team Penetration Testing',
                  'Execute 12 non-destructive defensive probes (RLS-01..FIND-12) mapped to STRIDE, OWASP ASVS v4 L2 / API Top 10, and CVSS v4.0 indicators; close RT-002 to verified_closed.',
                ],
                [
                  'J · Orchestrator & UAT',
                  '09 Live Orchestrator (#execution)',
                  'QA → UAT Approver',
                  'Run 5-point pre-flight & POST /test-runs generating TestRun.evidenceDigest; distinct UAT Approver records POST /uat-signoffs bound to that exact digest.',
                ],
                [
                  'K · APM & Audit Chain',
                  '10 Monitoring (#monitoring) & 11 Audit (#audit)',
                  'SRE / Auditor',
                  'Monitor Golden Signals & 24-interval latency charts, drive simulated incident open → mitigating → resolved + QA regression journey, and run Auditor GET /audit-events/verify.',
                ],
              ],
            },
          },
          {
            heading: 'Pre-Release Cutover Checklist (v2.4)',
            body: 'Confirm all seven release checkpoints before authorizing pre_prod_apac cutover and distributing the executive PDF report:',
            bullets: [
              'Zero failed source ingestions; regulated circulars retain legal_hold = true.',
              'Zero active requirements in unavailable evidence state; zero stale RTM links after v1 → v2 updates.',
              'Required Principal Documentation editions are published with inSync = true and export cleanly via /pdf.',
              'Latest 12-probe security assessment reports zero unmitigated critical/high open findings (RT-002 verified_closed or accepted_risk).',
              'QA regression journey covers critical settlement flow with self-healing selectors verified and Playwright .spec.ts archived.',
              'TestRun.evidenceDigest matches UatSignoff.evidenceSnapshotDigest under separate human identities.',
              'Auditor full-chain verification returns valid: true with zero OUT_OF_ORDER, BROKEN_LINK, or HASH_MISMATCH faults.',
            ],
          },
        ],
      },
      {
        id: 'evidence-requirements-architecture',
        number: '03',
        title: 'Evidence Intake, Requirements & Architecture Visuals (C4, ERD SVG & Sequence)',
        summary:
          'Content-addressed SHA-256 ingestion with Legal Hold enforcement, ISO 29148 versioned requirements, 7-kind design studio, interactive C4/ERD/Zero-Trust Sequence diagrams, live DDL→ERD parser, and SVG export.',
        targetView: 'design',
        recommendedRole: 'Solution Architect',
        sections: [
          {
            heading: 'PostgreSQL 17 Forced-RLS Schema & Inline ERD (Migrations 0001–0007)',
            body: 'Every tenant-owned table enforces composite (tenant_id, id) ownership foreign keys and PostgreSQL 17 FORCE ROW LEVEL SECURITY evaluated against app.tenant_id. Only tenant_registry operates as a non-RLS directory holding minimal slug/name/region metadata for workspace switching. Request handlers run under NOSUPERUSER / NOBYPASSRLS role doctest_forge_app.',
            svg: POSTGRES_ERD_SVG_EN,
          },
          {
            heading: 'Visual Architecture Suite & Live DDL→ERD Parser (#design)',
            body: 'The #design workbench extends the 7-kind artifact studio (architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, test_case) with native vector architecture diagrams generated with zero external CDNs or rendering services:',
            bullets: [
              'C4 Context & Container SVG: Displays actors, Web BFF (:3001), API monolith (:3100), worker process, PostgreSQL 17 Forced-RLS store, and S3-compatible artifact port.',
              'PostgreSQL 17 Forced-RLS ERD SVG + Live DDL→ERD Parser: Paste CREATE TABLE SQL statements directly inside #design to parse tables, columns, primary keys, and foreign keys into an interactive inline SVG diagram.',
              'Zero-Trust Sequence Diagram SVG: Traces cookie authentication, HMAC X-CSRF-Token verification, Idempotency-Key deduplication, SET LOCAL app.tenant_id scoping, and transactional audit_events append.',
              '1-Click SVG Export: Download any rendered diagram as a self-contained .svg file for architecture review boards, ADRs, or stakeholder packs.',
            ],
          },
          {
            heading: 'Source Provenance, Legal Hold & Optimistic Concurrency',
            body: 'Uploads accept UTF-8/base64 documents up to 25 MiB, split into byte-offset ordered chunks indexed by SHA-256. Deleting a source flagged legal_hold = true deterministically fails with 409 LEGAL_HOLD_ACTIVE. Requirements and design artifacts increment integer version numbers starting at 1; mutations pass expectedVersion so concurrent writes fail closed with 409 VERSION_CONFLICT rather than silently clobbering edits.',
          },
        ],
      },
      {
        id: 'qa-human-behavior-studio',
        number: '04',
        title: 'QA Human-Behavior, Chaos & Exploratory Studio (#qa)',
        summary:
          'Five behavior modes (standard human, adversarial monkey/race, WCAG keyboard audit, slow 4G chaos, zero-docs DOM explorer), 11 action types, 4-strategy self-healing locator matrix, Web Vitals & anomaly forensics, defect escalation, and Playwright .spec.ts export.',
        targetView: 'qa',
        recommendedRole: 'QA Engineer',
        sections: [
          {
            heading: '5 Behavior Modes, Forensic Presets & Persona Cadence',
            body: 'QA Engineers author test intent in plain natural language (intentPrompt) linked to an optional requirement UUID (linkedRequirementId) and optional observedDomSnippet for zero-docs selector synthesis. Three quick forensic presets (Self-Healing Checkout, Vendor 135ms Double-Click Bug, Keyboard Focus-Trap Audit) pre-fill realistic scenarios across five execution modes:',
            table: {
              headers: ['Behavior Mode / Profile Field', 'Values / Bounds', 'Behavioral & Chaos Purpose'],
              rows: [
                ['smoke_regression', 'SMOKE · Critical path', 'Entry render, /api/v1/health readiness check, and zero HTTP 5xx regression gate.'],
                ['api_contract', 'API · Integration contract', 'Strict JSON schema check, security headers (nosniff/DENY), CSRF/idempotency, and SQLSTATE leak guard.'],
                ['load_performance', 'LOAD · k6 VU Ramp & SLO', 'Staged virtual-user ramp measuring RPS, p50/p95/p99, error %, Apdex, and Grafana .k6.js export (real loopback micro-probe only on self-sandbox; modeled SLO profile on external URLs).'],
                ['standard_journey', 'E2E UI · Human cadence', 'Baseline end-to-end journey with realistic dwell and locator fallback.'],
                ['adversarial_monkey', 'RACE · Chaos & race', 'Rapid double_click_race (135ms), paste_boundary payloads, and back_nav_probe checks.'],
                ['accessibility_keyboard', 'WCAG · Keyboard audit', 'Sequential keyboard_tab traversal, focus-ring visibility, and Escape dismissal probes.'],
                ['slow_network_chaos', '4G · Throttled chaos', 'Injects network_throttle latency spikes to surface double-submit and timeout gaps.'],
                ['exploratory_crawler', 'DOM · Zero-docs explorer', 'Synthesizes candidate locators directly from optional observedDomSnippet HTML.'],
                ['typingWpm / dwellMsMin–Max', '20–120 WPM · 100–8,000 ms', 'Bounded human keystroke pacing and reading pauses across APAC network profiles.'],
              ],
            },
          },
          {
            heading: '11-Action Filmstrip, 4-Strategy Self-Healing Matrix & Defect Escalation',
            body: 'Executing POST /api/v1/projects/{projectId}/qa-journeys persists a SHA-256 hashed QaJourney with forensic Web Vitals (lcpMs, clsScore, inpMs), console/network/a11y trap counters, domTestabilityScore, and anomalies:',
            bullets: [
              '11-Action Visual Filmstrip: Supports navigate (NAV), hover (HOV), click (CLK), type_human (TYP), wait_dwell (DWL), assert_visual (AST), double_click_race (DBL-RACE), keyboard_tab (TAB), paste_boundary (PASTE), back_nav_probe (BACK), and network_throttle (4G). The studio focuses the first failed step, then first healed step.',
              '3-Pane Forensic Trace Inspector: Combines (1) inline SVG replay overlay with Bezier pointer curves, concentric double-click ripples, focus-ring highlights, and networkCall/consoleSignal trap footer; (2) 4-strategy locatorCandidates matrix (ARIA Role, Label, data-testid, CSS/XPath with confidence % and Selected/Fallback/Missing/Brittle status) plus a11yNote; and (3) detected anomaly cards above downloadable Playwright .spec.ts.',
              '1-Click Full 6-Type Suite, Live Execution Stream & k6 Export: Run Smoke, Functional E2E UI, API Contract, Load & Performance (k6), Race Stress, and WCAG A11y sequentially through the dark-slate Sovereign Live Execution Stream Theater (also replayable on any saved run with zero DB writes).',
              '1-Click Defect Escalation: POST /api/v1/qa-journeys/{journeyId}/escalate (CSRF + Idempotency-Key) converts detected anomalies into a traceable Test Case artifact and a Red Team RT-### security finding.',
              'Operational Honesty: Filmstrips, Web Vitals, self-healing matrices, and chaos anomalies run as deterministic built-in simulations rather than outbound Chromium clusters; export generated .spec.ts files into real CI runners for live browser testing.',
            ],
          },
        ],
      },
      {
        id: 'brownfield-ssrf-governance',
        number: '05',
        title: 'Brownfield Forensic X-Ray & Takeover Lab (#brownfield)',
        summary:
          'Mandatory ownership attestation, SSRF IP blocklist, 6 artifact kinds (incl. legacy HTML/JS dumps & vendor HAR traces), 5-axis handover readiness scorecard, synthesized OpenAPI 3.1 & ERD DDL, live #design visualization, full takeover pack promotion, and Forensic PDF export.',
        targetView: 'brownfield',
        recommendedRole: 'Solution Architect',
        sections: [
          {
            heading: 'Forensic Artifact Kinds, Presets & Mandatory Attestation',
            body: 'DocTest Forge strictly prohibits unauthorized scanning or active probing of external vendor domains. Every discovery request (POST /api/v1/projects/{projectId}/brownfield-discoveries) requires ownershipAttested = true (enforced in Zod and PostgreSQL CHECK ownership_attested = true), a written attestationNote (5–500 chars), authMode, and optional artifactKind (url_only, html_dom, har_trace, openapi_spec, curl_script, or live_sandbox_crawl). Three built-in forensic case presets cover typical handover audits:',
            bullets: [
              'Self-Sandbox (:3001) & Authorized Public HTTPS (live_sandbox_crawl): Runs 2-stage static SPA bundle deconstruction plus the 2-Tier Authenticated Multi-Route Explorer (Headless Chrome CDP with automatic pure-Node HTTP cookie-jar fallback). Supports ephemeral zero-persistence login (form_login, cookie_header, bearer_token) or credential-free public + protected auth-guard verification.',
              'Legacy HTML/JS (No Docs) (html_dom): Analyzes pasted PHP/jQuery markup containing localStorage JWT storage, inline onclick handlers (#btn_kirim_2), missing CSRF tokens, and unlabelled inputs.',
              'Sloppy Vendor HAR (har_trace): Audits captured HAR JSON surfacing slow unindexed endpoints (1,840 ms), wildcard CORS, missing Idempotency-Key headers, and HTTP 200 responses leaking SQLSTATE[23505] errors.',
            ],
          },
          {
            heading: 'Strict SSRF IP Blocklist & Hard Network Guardrails',
            body: 'Server-side URL validation runs before any socket call. Any non-HTTP(S) scheme, credentialed URL, cloud metadata endpoint, link-local range, RFC 1918 private LAN range, IPv6 loopback/ULA, or non-allowlisted host is rejected fail-closed with HTTP 400.',
            table: {
              headers: ['Target Class', 'Example Pattern', 'Policy Decision'],
              rows: [
                ['Cloud Metadata Endpoints', '169.254.169.254, metadata.google.internal', 'Blocked (SSRF deny list)'],
                ['Private LAN / Carrier NAT', '10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 100.64.0.0/10', 'Blocked (SSRF deny list)'],
                ['Loopback / Arbitrary Ports', '127.0.0.1:<other>, ::1, file://, gopher://', 'Blocked except explicit self-sandbox/allowlisted origins'],
                ['External Authorized HTTPS', 'https://sandbox.company.co.id', 'DNS-verified public crawl + CDP Fetch.enable SSRF sub-request interception; single-attempt ephemeral auth only (never guesses credentials or bypasses CAPTCHA)'],
                ['Self-Sandbox Allowlist', 'http://127.0.0.1:3001 · http://localhost:3001', 'Full Headless Chrome CDP + HTTP fallback exploration allowed'],
              ],
            },
          },
          {
            heading: '5-Axis Scorecard, 6-Tab Explorer, Live ERD & Takeover Pack Promotion',
            body: 'Each forensic discovery computes a handoverVerdict (takeover_ready, conditional_remediation, or reject_vendor_handover) and a 5-axis scorecard (overallScore, apiClarityScore, domTestabilityScore, securityHygieneScore, resilienceIdempotencyScore, docsCompletenessScore) across six tabs: (1) Routes, (2) Handover Smells (severity, category, mono evidence, concrete takeoverAction), (3) DOM Locators (raw brittle selector → recommended Playwright locator + testability badge), (4) OpenAPI 3.1 (copy / .yaml download), (5) ERD DDL (inline interactive SVG diagram via renderDynamicErdSvg, copy, .sql download, and 1-click Visualize in Live ERD inside #design), and (6) Headers, Reqs & QA (including Blueprint Summary sub-tab and 1-click Stress-Test in QA Chaos Studio pre-filled in adversarial_monkey mode). Selecting any discovery switches automatically to Exploration (when explored pages exist) or Routes. Downloadable Forensic Dossier PDFs are served via GET /api/v1/brownfield-discoveries/{id}/forensic-dossier.pdf. Calling POST /api/v1/brownfield-discoveries/{id}/promote with createArchitectureArtifact, createOpenApiArtifact, createErdDdlArtifact, and seedQaJourneys atomically promotes the full takeover pack.',
          },
        ],
      },
      {
        id: 'docs-pdf-security-12-probes',
        number: '06',
        title: 'Principal Documentation, Native .pdf Export & Deep 12-Probe Security',
        summary:
          'Bilingual dossier compilation with manifest drift detection (inSync), zero-dependency pure-TypeScript %PDF-1.4 boardroom report generation, and 12 strictly non-destructive defensive control probes (RLS-01..FIND-12) mapped to STRIDE, OWASP ASVS v4 L2 / API Top 10, and CVSS v4.0.',
        targetView: 'security',
        recommendedRole: 'Red Team Penetration Testing',
        sections: [
          {
            heading: 'Principal Documentation & Drift Detection (#docs)',
            body: 'The Principal Documentation role (docs:publish) compiles four authoritative publication types (srs_dossier, api_arch_handbook, operations_runbook, release_manual) in en, id, or bilingual mode—individually or via 1-Click Compile All 4 Dossiers. Generated markdown and PDF dossiers automatically embed redacted QA Automation runs, Brownfield Discovery summaries, latest 12-probe Security campaign metrics, and APM services/incidents. Every publication pins sourceManifestSha256 and citationCount against live project state; if upstream artifacts change, inSync: false triggers 1-Click Recompile & Sync (draft → published → superseded) plus inline Publish buttons.',
          },
          {
            heading: 'Native Pure-TypeScript %PDF-1.4 Export Engine (Zero External Dependencies)',
            body: 'DocTest Forge generates crisp A4 boardroom-ready PDF 1.4 binaries directly in TypeScript (apps/api/src/common/pdf-generator.ts) with zero external PDF binaries, headless browsers, or third-party rendering packages. Features include Admiralty Navy header banners, Type-1 Helvetica/Courier WinAnsi-safe encoding, multi-page pagination, styled tables, wrapped markdown blocks, exact byte-offset xref tables, and SHA-256 integrity footers.',
            bullets: [
              'GET /api/v1/documentation-publications/{publicationId}/pdf — Exports any compiled Principal Documentation publication (srs_dossier, api_arch_handbook, operations_runbook, release_manual) with manifest hash and preface.',
              'GET /api/v1/projects/{projectId}/executive-report.pdf — Exports the unified boardroom executive report combining governance KPIs, RTM status, documentation sync, 12-probe security posture, QA quality gates, UAT sign-offs, and APM health.',
            ],
          },
          {
            heading: 'Deep 12-Probe Defensive Security Assessment (#security)',
            body: 'Security campaigns execute 12 strictly non-destructive defensive control probes (RLS-01 through FIND-12) with zero exploit payloads, zero credential stuffing, and zero destructive writes. Each probe maps to OWASP ASVS v4 L2 / API Security Top 10 references, STRIDE threat categories (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege), and CVSS v4.0 risk indicators (cvssScore, strideCategory, remediationHint).',
            bullets: [
              'Core Database & Auth Probes (RLS-01..CSRF-05): RLS-01 checks PostgreSQL FORCE ROW LEVEL SECURITY table coverage; PRIV-02 enforces least-privilege fail-closed RBAC; AUDT-03 verifies SHA-256 hash-chained audit ledger integrity and append-only revocation; AUTH-04 confirms hashed sessions.token_hash constraint; CSRF-05 validates HMAC CSRF enforcement on state-changing routes.',
              'Edge, Invariant & Remediation Probes (CORS-06..FIND-12): CORS-06 verifies strict origin allowlisting; CSP-07 checks Content-Security-Policy frame-ancestors none; HDR-08 checks nosniff/DENY/no-store headers; IDEM-09 validates Idempotency-Key replay safety; SSRF-10 confirms Brownfield private/metadata IP blocklist; HOLD-11 verifies Legal Hold immutability; FIND-12 gates on open critical/high findings.',
              'Finding Remediation Gate (FIND-12): Aggregates open critical/high findings (RT-###) across open → remediated_pending_retest → verified_closed | accepted_risk and drives overall project security posture (hardened, remediation_required, or critical_exposure).',
            ],
          },
        ],
      },
      {
        id: 'orchestrator-uat-apm-monitoring',
        number: '07',
        title: 'Live Orchestrator, UAT Sign-Off & Post-Deploy APM Monitoring (#execution / #monitoring)',
        summary:
          'Deterministic ISO 25010 quality gates, segregated UAT release sign-off, Datadog-style Golden Signals, 24-interval throughput/error and p50/p95/p99 latency charts, incident response loop linked to REQ-ID, and SHA-256 audit chain verification.',
        targetView: 'monitoring',
        recommendedRole: 'UAT Approver',
        sections: [
          {
            heading: '6-Point Pre-Flight, A–Z Workflow Autopilot & UAT Sign-Off (#execution)',
            body: 'QA Engineers (execution:run) trigger deterministic POST /api/v1/projects/{projectId}/test-runs quality gates or launch the 1-Click 6-Stage A–Z Workflow Automation (Brownfield & Specs check → RTM Auto-Heal → QA Smoke Suite → 12-Probe Security Sweep → Bilingual SRS Sync & Publish → Seal ISO-25010 Gate). Pre-Flight exposes 6 live readiness tiles with inline Fix Stale and Sync Docs auto-remediation controls. A distinct human UAT Approver (uat:approve) records POST /api/v1/projects/{projectId}/uat-signoffs bound strictly to the sealed TestRun.evidenceDigest.',
          },
          {
            heading: 'Datadog-Style Post-Deploy Live Monitoring (#monitoring)',
            body: 'After release cutover, GET /api/v1/projects/{projectId}/monitoring surfaces Golden Signals (throughput RPS, error rate %, p50/p95/p99 latency ms, saturation %, availability %) across the four service tiers (edge, core_api, ledger, async_worker), accompanied by 24-interval inline SVG time-series charts and a live service health matrix (healthy, degraded, critical).',
            bullets: [
              'Traced Incidents Linked to REQ-ID: Simulate or record incidents (sev1, sev2, sev3) via POST /api/v1/projects/{projectId}/monitoring/incidents referencing a serviceId, errorSignature, rootCauseNote, and optional linkedRequirementId.',
              'Mitigate & Resolve Loop: Transition incidents open → mitigating → resolved via PATCH /api/v1/monitoring/incidents/{incidentId}; service and overall project health statuses recalculate automatically inside PostgreSQL 17.',
              'Interactive Drill-Down, Live 5s Poll & Incident Trace Drawer: Click any un-truncated service card to filter Golden Signals charts and incidents (with All Services reset), toggle Live 5s auto-refresh, or open the Incident Trace & Postmortem Drawer to edit root-cause notes, mitigate/resolve status, launch QA Regression, or compile an Operations Runbook.',
              '1-Click QA Regression Loop: From any traced incident, operators launch a pre-filled QA Human-Behavior regression journey inside #qa targeting the impacted service flow and linked requirement.',
              'Transparency Note: Post-deploy series points and simulated incident injections represent built-in observability workbench telemetry for governance demonstration, not live ingestion from an external Datadog agent or production APM collector.',
            ],
          },
          {
            heading: 'Tamper-Evident SHA-256 Audit Chain Verification (#audit)',
            body: 'Every provisioning action, upload, edit, QA journey, brownfield promotion, publication transition, security finding update, UAT sign-off, and incident transition appends to audit_events in the same database transaction. Auditors (audit:verify) run GET /api/v1/audit-events/verify to walk every sequence event and detect OUT_OF_ORDER, BROKEN_LINK, or HASH_MISMATCH anomalies.',
            svg: HASH_CHAIN_SVG_EN,
          },
        ],
      },
      {
        id: 'api-v2-boundaries-limitations',
        number: '08',
        title: 'REST API V2 Reference, Security Boundaries & Honest Operational Limitations',
        summary:
          'Complete /api/v1 endpoint inventory including all V2 enterprise routes, curl examples, live startup (:3100 / :3001), troubleshooting codes, and transparent disclaimer of platform boundaries.',
        targetView: 'audit',
        recommendedRole: 'Developer',
        sections: [
          {
            heading: 'REST /api/v1 Endpoint Inventory (Core + Enterprise V2)',
            body: 'All responses use camelCase JSON, { data, pagination } lists, and canonical ApiError envelopes ({ error: { code, message, details? } }). State-changing routes require __Host-doctest_session + X-CSRF-Token; retry-safe creates/compilations/runs additionally require Idempotency-Key (^[A-Za-z0-9._:-]{8,200}$).',
            table: {
              headers: ['Method & Path', 'Permission', 'Purpose / Contract Notes'],
              rows: [
                ['GET /api/v1/health · GET /api/v1/ready', 'Public probe', 'Liveness and PostgreSQL 17 readiness (503 if DB down)'],
                ['GET /api/v1/me · POST /api/v1/auth/logout', 'Authenticated', 'Identity, permissions, x-csrf-token header, cookie revocation'],
                ['POST /api/v1/tenants', 'Admin / demo flow', 'Provision isolated tenant, tenant_registry, 12 personas, genesis #1, APM baseline'],
                ['GET /api/v1/workspaces · GET/POST /api/v1/projects', 'project:read/create', 'Workspace and project listing/creation'],
                ['GET/POST /api/v1/projects/{projectId}/sources · GET/DELETE /sources/{sourceId}', 'source:*', 'SHA-256 intake (25 MiB cap), /chunks, /verify, 409 Legal Hold block'],
                ['GET/POST /api/v1/projects/{projectId}/requirements · GET/PATCH /requirements/{id}', 'requirement:*', 'ISO 29148 lifecycle, expectedVersion, /evidence/{chunkId}'],
                ['GET/POST /api/v1/projects/{projectId}/design-artifacts · GET /projects/{id}/rtm', 'design:*', '7-kind studio, /requirements/{reqId} trace links, live RTM'],
                ['GET/POST /api/v1/projects/{projectId}/qa-journeys · POST /qa-journeys/{id}/escalate', 'execution:read/run', '5 behavior modes, 11-action filmstrip, 4-strategy self-healing, Web Vitals, defect escalation, Playwright .spec.ts'],
                ['GET/POST /api/v1/projects/{projectId}/brownfield-discoveries', 'design:read/write', 'Forensic X-Ray (6 artifact kinds), 5-axis scorecard, handover smells, OpenAPI 3.1/ERD DDL, SSRF IP blocklist'],
                ['POST /api/v1/brownfield-discoveries/{discoveryId}/promote', 'design:write', 'Promote full takeover pack (reqs + Architecture + OpenAPI + ERD DDL + seeded QA journeys)'],
                ['GET /api/v1/brownfield-discoveries/{discoveryId}/forensic-dossier.pdf', 'design:read', 'Binary %PDF-1.4 forensic handover dossier download'],
                ['GET/POST /api/v1/projects/{projectId}/documentation-publications · PATCH /documentation-publications/{id}', 'docs:read/publish', 'Bilingual dossiers, manifest SHA-256 drift detection (inSync)'],
                ['GET /api/v1/documentation-publications/{publicationId}/pdf', 'docs:read', 'Native pure-TS %PDF-1.4 dossier download'],
                ['GET /api/v1/projects/{projectId}/executive-report.pdf', 'project:read', 'Native pure-TS %PDF-1.4 boardroom executive report'],
                ['GET/POST /api/v1/projects/{projectId}/security-assessments · /security-findings · PATCH /{findingId}', 'security:read/assess', '12-probe defensive suite (RLS-01..FIND-12), STRIDE, CVSS v4.0, RT-###'],
                ['GET/POST /api/v1/projects/{projectId}/test-runs · /uat-signoffs', 'execution:* / uat:*', 'ISO 25010 quality gates & segregated digest-bound UAT sign-off'],
                ['GET /api/v1/projects/{projectId}/monitoring', 'project:read', 'Golden Signals, 24-interval latency series, service health matrix, incidents'],
                ['POST /api/v1/projects/{projectId}/monitoring/incidents · PATCH /monitoring/incidents/{incidentId}', 'execution:run', 'Record/simulate & transition sev1–3 incidents (open/mitigating/resolved)'],
                ['GET /api/v1/audit-events · GET /api/v1/audit-events/verify', 'audit:read / verify', 'Append-only ledger inspection & full SHA-256 chain verification'],
              ],
            },
          },
          {
            heading: 'V2 Quickstart curl Commands & Local Startup (:3100 / :3001)',
            body: 'Bootstrap PostgreSQL 17 with node scripts/bootstrap-live.mjs, bundle with pnpm bundle, start API on :3100 (doctest_forge_app) and Web BFF on :3001. Sample V2 calls:',
            code: `# 1. Provision a new isolated tenant
curl -sS -X POST "http://127.0.0.1:3100/api/v1/tenants" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Garuda Digital Bank Tbk",
    "slug": "garuda-digital-bank",
    "region": "ap-southeast-3",
    "industry": "Banking & Payments",
    "initialWorkspaceName": "Core Settlement",
    "initialProjectName": "BI-FAST v3"
  }'

# 2. Download native PDF 1.4 executive boardroom report
curl -sS "http://127.0.0.1:3100/api/v1/projects/<PROJECT_UUID>/executive-report.pdf" \\
  -H "Cookie: __Host-doctest_session=<SESSION_TOKEN>" \\
  -o executive-report.pdf

# 3. Run an attested self-sandbox brownfield blueprint discovery
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<PROJECT_UUID>/brownfield-discoveries" \\
  -H "Cookie: __Host-doctest_session=<ARCH_SESSION_TOKEN>" \\
  -H "X-CSRF-Token: <CSRF_TOKEN_FROM_ME>" \\
  -H "Idempotency-Key: bf-sandbox-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "targetUrl": "http://127.0.0.1:3001",
    "targetLabel": "Local Web BFF Sandbox",
    "authMode": "self_sandbox_probe",
    "ownershipAttested": true,
    "attestationNote": "Self-hosted local governance BFF sandbox verified by architecture lead."
  }'`,
          },
          {
            heading: 'Security Boundaries, Troubleshooting & Honest Operational Limitations',
            body: 'Board, security, and procurement stakeholders must distinguish implemented controls from modeling or demonstration boundaries. No regulatory certification or legal compliance is claimed by this software.',
            bullets: [
              'Non-Certification Disclaimer: Alignment references to ISO/IEC/IEEE 29148/42010/29119/26514/27001/27701, OWASP ASVS v4 L2, WCAG 2.2 AA, GDPR, and UU PDP No. 27/2022 indicate engineering design intent; no certification or legal compliance is claimed.',
              'Defensive Probes Only: The 12-probe security suite executes read-only configuration/invariant checks and finding-gate aggregation with zero exploit payloads or offensive network scanning.',
              'Brownfield SSRF Boundary: External vendor domains are never actively probed; live passive HTTP GET is strictly limited to the local self-sandbox (:3001) after mandatory ownership attestation.',
              'Simulated Studio & APM Data: QA visual filmstrips, self-healing confidence scores, and APM 24-interval telemetry/incident simulations run deterministically inside the platform without requiring external Chromium clusters or live Datadog collectors; production deployments should wire exported Playwright .spec.ts files and OpenTelemetry/APM collectors.',
              'Illustrative ROI & Open Governance Decisions: All >80% cycle-time reduction numbers are illustrative benchmark models (not audited ROI). Statutory retention periods, KMS provider bindings, and external SIEM exports remain documented deployment decisions.',
              'Common Error Codes: 401 UNAUTHENTICATED (re-authenticate), 403 CSRF_FAILED (refresh x-csrf-token from /me), 403 FORBIDDEN (segregated role check), 409 VERSION_CONFLICT (re-fetch expectedVersion), 409 LEGAL_HOLD_ACTIVE (release hold before delete), 409 IDEMPOTENCY_KEY_REUSED (mint new key on altered payload).',
            ],
          },
        ],
      },
    ],
  },
  id: {
    title: 'Manual Operasi Korporat DocTest Forge (V2)',
    subtitle:
      'Panduan eksekutif dan rekayasa delapan bab yang mencakup 13 modul tata kelola (00–12), penyediaan tenant dinamis, visual C4/ERD, otomasi QA perilaku manusia, penemuan brownfield terjaga SSRF, ekspor PDF 1.4 murni TS, keamanan defensif 12-probe, dan monitoring APM pasca-rilis (EN / ID).',
    chapters: [
      {
        id: 'overview-roi-provisioning',
        number: '01',
        title: 'Ikhtisar Eksekutif, Konsolidasi ROI & Penyediaan Multi-Tenant',
        summary:
          'Prinsip zero-trust ("Tanpa Klaim Tanpa Bukti Kriptografis"), konsolidasi alat 11→1 dengan model penurunan waktu siklus >80% pada 12 peran, serta penyediaan tenant terisolasi mandiri melalui POST /api/v1/tenants.',
        targetView: 'overview',
        recommendedRole: 'Platform Admin',
        sections: [
          {
            heading: 'Prinsip Inti & Topologi Monolit Modular',
            body: 'DocTest Forge berjalan sebagai monolit modular netral-awan pada 13 modul sidebar (00–12) dengan sesi terverifikasi server (__Host-doctest_session), header X-CSRF-Token HMAC, perlindungan replay Idempotency-Key tahan uji, serta 12 peran tetap / 29 izin kanonis. Setiap artefak—mulai dari potongan sumber dan kebutuhan hingga perjalanan QA, cetak biru brownfield, dossier PDF, asesmen 12-probe, persetujuan UAT, dan insiden APM—terikat ke baris PostgreSQL 17 berisolasi tenant serta rekaman audit SHA-256 append-only.',
            bullets: [
              '11+ Alat Warisan Dikonsolidasikan ke 1 Bidang Kontrol: Jira, Confluence, SRS Word, RTM Excel, TestRail, SwaggerHub, Draw.io, pelacak PDF Burp, antrean SecOps, skrip CSV Splunk, dan utas email persetujuan.',
              'Tolok Ukur Efisiensi Terpemodel: Rata-rata penurunan waktu siklus tak tertimbang 87,3% (1.048 / 12 peran; rentang 83% Product Manager hingga 93% Principal Documentation). Angka ini adalah model tolok ukur ilustratif pra-pengadaan, bukan klaim ROI pelanggan teraudit.',
              'Posisi Keselarasan: Dirancang selaras dengan kontrol terpilih ISO, OWASP ASVS v4 L2, WCAG 2.2 AA, GDPR, dan UU PDP tanpa mengklaim sertifikasi regulasi maupun kepatuhan hukum.',
            ],
            svg: C4_ARCHITECTURE_SVG_ID,
          },
          {
            heading: 'Penyediaan Multi-Tenant Dinamis (POST /api/v1/tenants)',
            body: 'Di samping tiga tenant korporat awal (PT Nusantara Finansial Digital Tbk, Meridian Sovereign Cloud APAC Pte. Ltd., dan AstraMedika Clinical Systems Tbk), operator berwenang dapat membuat tenant terisolasi baru langsung lewat tombol "+" di topbar atau POST /api/v1/tenants. Setiap transaksi atomik membangun lima fondasi di dalam PostgreSQL 17:',
            table: {
              headers: ['Objek yang Disediakan', 'Mekanisme Isolasi & Skema', 'Hasil Operasional'],
              rows: [
                [
                  'Baris Tenant + Entri tenant_registry',
                  'Baris RLS di tabel tenants ditambah catatan direktori global (id, slug, name, region, industry) di tenant_registry',
                  'Memungkinkan penemuan instan di pemilih workspace tanpa melemahkan FORCE RLS tabel data tenant.',
                ],
                [
                  'Workspace Bawaan & Proyek Awal',
                  'Kunci asing kepemilikan komposit (tenant_id, workspace_id) dan (tenant_id, id)',
                  'Cakupan greenfield bersih yang siap untuk ingesti sumber, kebutuhan, perjalanan QA, dan discovery.',
                ],
                [
                  '12 Persona Peran (29 Izin)',
                  'Disinkronkan secara idempoten terhadap ROLE_PERMISSION_MATRIX dengan keanggotaan server terisolasi',
                  'Siap diuji seketika dengan hak minimum lintas Platform Admin, Principal Docs, Red Team, QA, UAT, dan Auditor.',
                ],
                [
                  'Rekaman Audit Genesis (#1)',
                  'Akar rantai SHA-256 append-only (previousHash: null) di dalam audit_events',
                  'Menjangkarkan buku besar tenant secara kriptografis sejak detik penciptaan.',
                ],
                [
                  'Layanan Telemetri APM Awal',
                  'Baris awal di telemetry_services (edge, core_api, ledger, async_worker)',
                  'Mengisi #monitoring dengan 24 interval Sinyal Emas awal yang siap diamati pasca-rilis.',
                ],
              ],
            },
          },
          {
            heading: 'Konsolidasi Alat 12 Peran & Model Penurunan Waktu Siklus',
            body: 'Setiap peran dibatasi ketat oleh keanggotaan sisi server. Persentase di bawah ini merupakan model tolok ukur korporat ilustratif (bukan klaim ROI pelanggan teraudit).',
            table: {
              headers: ['Peran Korporat', 'Izin', 'Aturan Pemisahan Utama', 'Model Penurunan'],
              rows: [
                ['Platform Admin', '29 / 29', 'Admin darurat; hindari pemakaian ulang untuk UAT/audit rutin', '86%'],
                ['Project Owner', '26 / 29', 'Tidak memiliki tenant:manage, session:revoke, dan audit:verify', '84%'],
                ['Business Analyst', '13 / 29', 'requirement:write + design:write; tanpa terbit, asesmen, uji, UAT', '88%'],
                ['Product Manager', '13 / 29', 'requirement:write + design:write; tanpa terbit, asesmen, uji, UAT', '83%'],
                ['Solution Architect', '12 / 29', 'Hanya design:write; memelihara diagram C4/ERD/DDL dan draf API', '87%'],
                ['Developer', '11 / 29', 'Basis baca-saja; meninjau spesifikasi, RTM, dan temuan', '85%'],
                ['QA Engineer', '13 / 29', 'design:write + execution:run; tidak boleh menyetujui UAT sendiri', '91%'],
                ['UAT Approver', '12 / 29', 'Hanya uat:approve; terikat pada TestRun.evidenceDigest imutabel', '89%'],
                ['Principal Documentation', '12 / 29', 'Hanya docs:publish; menyusun dossier & .pdf tanpa mengubah spesifikasi', '93%'],
                ['Red Team Penetration Testing', '12 / 29', 'Hanya security:assess; menjalankan 12 probe defensif & triase RT-###', '84%'],
                ['Auditor', '13 / 29', 'audit:read + audit:verify; nol izin tulis', '92%'],
                ['Viewer', '11 / 29', 'Basis baca-saja sesuai cakupan penugasan', '86%'],
              ],
            },
          },
        ],
      },
      {
        id: 'qris-11-stage-walkthrough',
        number: '02',
        title: 'Panduan Ujung-ke-Ujung 11 Tahap (A–K) QRIS Lintas Batas',
        summary:
          'Buku panduan operasional lengkap A–K untuk Penyelesaian Instan BI-FAST ↔ PayNow v2.4 yang melintasi seluruh 13 modul sidebar (00–12), dari penyediaan tenant hingga monitoring APM pasca-rilis dan verifikasi rantai SHA-256 Auditor.',
        targetView: 'sources',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Skenario: PT Nusantara Finansial Digital Tbk — QRIS v2.4 (Tahap A–K)',
            body: 'Tim menjalankan Tahap A sampai K secara berurutan agar setiap sumber, kebutuhan, diagram, perjalanan QA otomatis, cetak biru brownfield, dossier PDF, asesmen keamanan 12-probe, persetujuan rilis, dan insiden pasca-rilis tertaut dalam satu rantai SHA-256 terverifikasi.',
            table: {
              headers: ['Tahap', 'Modul Sidebar', 'Peran Utama', 'Tindakan Kunci & Bukti Teramati'],
              rows: [
                [
                  'A · Cakupan & Penyediaan',
                  '00 Eksekutif & ROI (#overview)',
                  'Platform Admin',
                  'Verifikasi cakupan GET /api/v1/me atau sediakan tenant baru via POST /api/v1/tenants (tombol +). Konfirmasi 12 persona, audit genesis #1, dan layanan telemetri awal.',
                ],
                [
                  'B · Ingesti Sumber & Hold',
                  '01 Ingesti Sumber (#sources)',
                  'Project Owner',
                  'Unggah PDF/DOCX/MD/JSON/CSV/HTML/TXT regulasi (maks. 25 MiB base64) dengan Idempotency-Key; tandai edaran BI/MAS legal_hold = true lalu verifikasi digest potongan.',
                ],
                [
                  'C · Kebutuhan & Bukti',
                  '02 Kebutuhan (#requirements)',
                  'Business Analyst',
                  'Susun kebutuhan ISO 29148 (TTL kunci FX, timeout ISO 20022) via POST /requirements dan tautkan sitasi chunkSha256 via PUT /evidence/{chunkId}.',
                ],
                [
                  'D · Desain & Visual',
                  '03 Desain & Diagram (#design)',
                  'Solution Architect',
                  'Susun 7 jenis artefak; tinjau SVG C4 Context/Container, ERD PostgreSQL 17, dan Sequence Zero-Trust; uji parser DDL→ERD langsung serta ekspor SVG.',
                ],
                [
                  'E · RTM Langsung & Revisi',
                  '04 Ketertelusuran RTM (#rtm)',
                  'BA / Architect / QA',
                  'Ubah kebutuhan timeout (expectedVersion: 1 → v2), tangkap peringatan stale di GET /rtm, perbarui artefak, dan tautkan ulang hingga kembali traced.',
                ],
                [
                  'F · QA Perilaku Manusia',
                  '05 Studio QA (#qa)',
                  'QA Engineer',
                  'Jalankan perjalanan niat bahasa alami dengan profil WPM/dwell/jitter & jaringan persona; tinjau filmstrip visual 6 langkah, selektor swa-pulih, dan ekspor Playwright .spec.ts.',
                ],
                [
                  'G · Penemuan Brownfield',
                  '06 Brownfield (#brownfield)',
                  'Solution Architect',
                  'Atestasi kepemilikan, jalankan analisis cetak biru aman SSRF (atau GET pasif hanya ke self-sandbox :3001), tinjau 4 tab, dan promosi 1-klik ke kebutuhan serta artefak arsitektur.',
                ],
                [
                  'H · Dokumen & PDF Murni',
                  '07 Dokumen Utama (#docs)',
                  'Principal Documentation',
                  'Kompilasi srs_dossier / release_manual dwibahasa dengan cek sinkronisasi sourceManifestSha256, terbitkan draft → published, dan unduh dossier %PDF-1.4 murni TS.',
                ],
                [
                  'I · Keamanan 12-Probe',
                  '08 Keamanan PenTest (#security)',
                  'Red Team Penetration Testing',
                  'Jalankan 12 probe defensif non-destruktif (RLS-01..FIND-12) bermeta STRIDE, OWASP ASVS v4 L2 / API Top 10, dan indikator CVSS v4.0; tutup RT-002 menjadi verified_closed.',
                ],
                [
                  'J · Orkestrator & UAT',
                  '09 Orkestrator (#execution)',
                  'QA → UAT Approver',
                  'Jalankan pra-terbang 5 titik & POST /test-runs untuk menghasilkan TestRun.evidenceDigest; UAT Approver berbeda mencatat POST /uat-signoffs terikat digest tersebut.',
                ],
                [
                  'K · APM & Rantai Audit',
                  '10 Monitoring (#monitoring) & 11 Audit (#audit)',
                  'SRE / Auditor',
                  'Pantau Sinyal Emas & grafik latensi 24 interval, jalankan siklus insiden simulasi open → mitigating → resolved + perjalanan regresi QA, lalu jalankan GET /audit-events/verify.',
                ],
              ],
            },
          },
          {
            heading: 'Daftar Periksa Pra-Pengalihan Rilis (v2.4)',
            body: 'Konfirmasi ketujuh titik periksa rilis sebelum menyetujui pengalihan pre_prod_apac dan mendistribusikan laporan PDF eksekutif:',
            bullets: [
              'Nol kegagalan ingesti sumber; dokumen regulasi tetap berstatus legal_hold = true.',
              'Nol kebutuhan aktif berstatus bukti unavailable; nol tautan RTM stale tersisa pasca pembaruan v1 → v2.',
              'Edisi Principal Documentation wajib telah berstatus published dengan inSync = true dan dapat diunduh lewat /pdf.',
              'Asesmen keamanan 12-probe terbaru mencatat nol temuan critical/high terbuka tanpa mitigasi (RT-002 verified_closed atau accepted_risk).',
              'Perjalanan regresi QA mencakup alur penyelesaian kritis dengan selektor swa-pulih terverifikasi dan arsip .spec.ts.',
              'TestRun.evidenceDigest identik dengan UatSignoff.evidenceSnapshotDigest oleh identitas manusia berbeda.',
              'Verifikasi rantai penuh Auditor mengembalikan valid: true bebas OUT_OF_ORDER, BROKEN_LINK, maupun HASH_MISMATCH.',
            ],
          },
        ],
      },
      {
        id: 'evidence-requirements-architecture',
        number: '03',
        title: 'Ingesti Bukti, Kebutuhan & Visual Arsitektur (C4, SVG ERD & Sequence)',
        summary:
          'Ingesti SHA-256 teralamati konten dengan penegakan Legal Hold, kebutuhan berversi ISO 29148, studio desain 7 jenis, diagram interaktif C4/ERD/Sequence Zero-Trust, parser DDL→ERD langsung, dan ekspor SVG.',
        targetView: 'design',
        recommendedRole: 'Solution Architect',
        sections: [
          {
            heading: 'Skema PostgreSQL 17 FORCE RLS & ERD Inline (Migrasi 0001–0007)',
            body: 'Setiap tabel milik tenant menegakkan kunci asing komposit (tenant_id, id) dan PostgreSQL 17 FORCE ROW LEVEL SECURITY terhadap app.tenant_id. Hanya tenant_registry yang bekerja sebagai direktori non-RLS berisi metadata minimal slug/nama/wilayah untuk peralihan workspace. Penangan permintaan berjalan di bawah peran basis data NOSUPERUSER / NOBYPASSRLS doctest_forge_app.',
            svg: POSTGRES_ERD_SVG_ID,
          },
          {
            heading: 'Rangkaian Arsitektur Visual & Parser DDL→ERD Langsung (#design)',
            body: 'Workbench #design memperluas studio artefak 7 jenis (architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, test_case) dengan diagram arsitektur vektor murni tanpa CDN maupun layanan render eksternal:',
            bullets: [
              'SVG C4 Context & Container: Menampilkan aktor, Web BFF (:3001), monolit API (:3100), proses worker, PostgreSQL 17 Forced-RLS, dan port penyimpanan kompatibel S3.',
              'SVG ERD PostgreSQL 17 + Parser DDL→ERD Langsung: Tempel pernyataan SQL CREATE TABLE di #design untuk mengurai tabel, kolom, kunci primer, dan kunci asing menjadi diagram SVG inline interaktif.',
              'SVG Sequence Diagram Zero-Trust: Menelusuri autentikasi cookie, verifikasi HMAC X-CSRF-Token, deduplikasi Idempotency-Key, cakupan SET LOCAL app.tenant_id, dan penambahan audit_events transaksional.',
              'Ekspor SVG 1-Klik: Unduh diagram apa pun sebagai berkas .svg mandiri untuk tinjauan dewan arsitektur, ADR, atau paket pemangku kepentingan.',
            ],
          },
          {
            heading: 'Provenansi Sumber, Legal Hold & Konkurensi Optimistis',
            body: 'Unggahan menerima dokumen UTF-8/base64 hingga 25 MiB yang dipotong berdasarkan offset byte dengan indeks SHA-256. Penghapusan sumber bertanda legal_hold = true otomatis ditolak dengan 409 LEGAL_HOLD_ACTIVE. Kebutuhan dan artefak desain meningkatkan nomor versi bilangan bulat mulai dari 1; setiap mutasi wajib mengirim expectedVersion sehingga benturan penulisan gagal tertutup dengan 409 VERSION_CONFLICT alih-alih menimpa perubahan secara diam-diam.',
          },
        ],
      },
      {
        id: 'qa-human-behavior-studio',
        number: '04',
        title: 'Studio Perilaku Manusia, Chaos & Eksplorasi QA (#qa)',
        summary:
          'Lima mode perilaku (manusia standar, monkey/race adversarial, audit keyboard WCAG, chaos 4G lambat, eksplorer DOM tanpa dok), 11 tipe aksi, matriks self-healing 4-strategi, telemetri Web Vitals & anomali, eskalasi defek, dan ekspor Playwright .spec.ts.',
        targetView: 'qa',
        recommendedRole: 'QA Engineer',
        sections: [
          {
            heading: '5 Mode Perilaku, Preset Forensik & Ritme Persona',
            body: 'QA Engineer menulis niat uji dalam bahasa alami (intentPrompt) tertaut UUID kebutuhan opsional (linkedRequirementId) dan cuplikan DOM opsional (observedDomSnippet) untuk sintesis selektor tanpa kode sumber. Tiga preset forensik cepat (Checkout Self-Healing, Bug Klik-Ganda Vendor 135md, Audit Jebakan Fokus Keyboard) mengisi skenario realistis pada lima mode eksekusi:',
            table: {
              headers: ['Mode Perilaku / Medan Profil', 'Nilai / Batas', 'Tujuan Perilaku & Chaos'],
              rows: [
                ['smoke_regression', 'SMOKE · Jalur kritis', 'Render halaman awal, probe /api/v1/health, dan gerbang nol HTTP 5xx.'],
                ['api_contract', 'API · Kontrak integrasi', 'Validasi skema JSON ketat, header keamanan (nosniff/DENY), CSRF/idempotensi, dan cegah bocor SQLSTATE.'],
                ['load_performance', 'LOAD · k6 VU Ramp & SLO', 'Ramp virtual user bertahap (RPS, p50/p95/p99, error %, Apdex) + ekspor Grafana .k6.js (micro-probe loopback nyata hanya di self-sandbox; profil SLO terukur pada URL eksternal).'],
                ['standard_journey', 'E2E UI · Ritme manusia', 'Perjalanan ujung-ke-ujung dasar dengan jeda baca realistis dan fallback lokator.'],
                ['adversarial_monkey', 'RACE · Chaos & balapan', 'Uji klik-ganda cepat double_click_race (135md), paste_boundary, dan back_nav_probe.'],
                ['accessibility_keyboard', 'WCAG · Audit keyboard', 'Navigasi keyboard_tab berurutan, visibilitas fokus, dan uji penutupan Escape.'],
                ['slow_network_chaos', '4G · Chaos jaringan', 'Lonjakan latensi network_throttle untuk mengungkap duplikasi kirim dan timeout.'],
                ['exploratory_crawler', 'DOM · Eksplorer tanpa dok', 'Menyintesis kandidat lokator langsung dari HTML observedDomSnippet opsional.'],
                ['typingWpm / dwellMsMin–Max', '20–120 WPM · 100–8.000 md', 'Kecepatan ketik dan jeda baca terukur lintas profil jaringan regional APAC.'],
              ],
            },
          },
          {
            heading: 'Filmstrip 11-Aksi, Matriks Self-Healing 4-Strategi & Eskalasi Defek',
            body: 'Eksekusi POST /api/v1/projects/{projectId}/qa-journeys menyimpan QaJourney ber-hash SHA-256 lengkap dengan Web Vitals (lcpMs, clsScore, inpMs), penghitung jebakan console/network/a11y, domTestabilityScore, serta daftar anomali:',
            bullets: [
              'Filmstrip Visual 11-Aksi: Mendukung navigate (NAV), hover (HOV), click (CLK), type_human (TYP), wait_dwell (DWL), assert_visual (AST), double_click_race (DBL-RACE), keyboard_tab (TAB), paste_boundary (PASTE), back_nav_probe (BACK), dan network_throttle (4G). Fokus otomatis jatuh ke langkah gagal pertama, lalu langkah healed pertama.',
              'Inspektor Forensik 3 Panel: (1) Wireframe replay SVG dengan kurva Bezier kursor, riak konsentris klik-ganda, sorotan fokus, serta footer networkCall/consoleSignal; (2) matriks locatorCandidates 4-strategi (ARIA Role, Label, data-testid, CSS/XPath dengan % keyakinan dan status Selected/Fallback/Missing/Brittle) serta a11yNote; dan (3) kartu anomali di atas .spec.ts siap unduh.',
              'Suite Penuh 6-Jenis 1-Klik, Live Execution Stream & Ekspor k6: Jalankan Smoke, E2E UI, Kontrak API, Load & Performa (k6), Race Stress, dan WCAG A11y secara berurutan lewat Teater Live Execution Stream bergaya dark-slate (juga dapat diputar ulang pada run tersimpan tanpa menulis ulang DB).',
              'Eskalasi Defek 1-Klik: POST /api/v1/qa-journeys/{journeyId}/escalate (CSRF + Idempotency-Key) mengubah anomali menjadi artefak Test Case terlacak dan temuan keamanan Red Team RT-###.',
              'Kejujuran Operasional: Filmstrip, Web Vitals, matriks swa-pulih, dan anomali chaos berjalan sebagai simulasi deterministik internal tanpa klaster Chromium keluar; ekspor .spec.ts ke runner CI nyata untuk pengujian browser produksi.',
            ],
          },
        ],
      },
      {
        id: 'brownfield-ssrf-governance',
        number: '05',
        title: 'Lab X-Ray Forensik & Serah Terima Brownfield (#brownfield)',
        summary:
          'Atestasi kepemilikan wajib, daftar blokir IP SSRF, 6 jenis artefak (termasuk dump HTML/JS warisan & jejak HAR vendor), kartu skor 5-sumbu, sintesis OpenAPI 3.1 & ERD DDL, visualisasi ERD live di #design, promosi paket serah terima penuh, dan ekspor PDF Forensik.',
        targetView: 'brownfield',
        recommendedRole: 'Solution Architect',
        sections: [
          {
            heading: 'Jenis Artefak Forensik, Preset & Atestasi Wajib',
            body: 'DocTest Forge melarang tegas pemindaian tanpa izin maupun probe aktif ke domain vendor eksternal. Setiap permintaan (POST /api/v1/projects/{projectId}/brownfield-discoveries) mewajibkan ownershipAttested = true (Zod + CHECK PostgreSQL ownership_attested = true), catatan attestationNote (5–500 karakter), authMode, serta artifactKind opsional (url_only, html_dom, har_trace, openapi_spec, curl_script, atau live_sandbox_crawl). Tiga preset forensik mencakup kasus audit umum:',
            bullets: [
              'Self-Sandbox (:3001) & HTTPS Publik Terotorisasi (live_sandbox_crawl): Menjalankan dekonstruksi bundel SPA statis 2-tahap plus Mesin Eksplorasi Multi-Rute Terautentikasi 2-Tier (Headless Chrome CDP dengan fallback cookie-jar HTTP Node murni). Mendukung login ephemeral zero-persistence (form_login, cookie_header, bearer_token) atau verifikasi auth-guard publik tanpa kredensial.',
              'HTML/JS Warisan (Tanpa Dok) (html_dom): Menganalisis markup PHP/jQuery tempelan yang memuat localStorage JWT, onclick inline (#btn_kirim_2), tanpa token CSRF, dan input tanpa label.',
              'HAR Vendor Bermasalah (har_trace): Mengaudit rekaman HAR JSON yang mengungkap titik akhir lambat tanpa indeks (1.840 md), CORS wildcard, ketiadaan Idempotency-Key, dan HTTP 200 yang membocorkan SQLSTATE[23505].',
            ],
          },
          {
            heading: 'Daftar Blokir IP SSRF Ketat & Pagar Jaringan Keras',
            body: 'Validasi URL sisi server dijalankan sebelum pemanggilan soket apa pun. Skema non-HTTP(S), URL berkredensial, titik akhir metadata awan, rentang link-local, rentang LAN privat RFC 1918, loopback/ULA IPv6, atau host di luar daftar izin ditolak fail-closed dengan HTTP 400.',
            table: {
              headers: ['Kelas Target', 'Contoh Pola', 'Keputusan Kebijakan'],
              rows: [
                ['Titik Akhir Metadata Awan', '169.254.169.254, metadata.google.internal', 'Diblokir (daftar tolak SSRF)'],
                ['LAN Privat / Carrier NAT', '10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 100.64.0.0/10', 'Diblokir (daftar tolak SSRF)'],
                ['Loopback / Port Sembarang', '127.0.0.1:<lain>, ::1, file://, gopher://', 'Diblokir kecuali self-sandbox/allowlist eksplisit'],
                ['HTTPS Eksternal Terotorisasi', 'https://sandbox.company.co.id', 'Crawl publik terverifikasi DNS + intersepsi sub-request SSRF Fetch.enable CDP; login ephemeral 1-percobaan saja (tanpa tebakan sandi atau bypass CAPTCHA)'],
                ['Daftar Izin Self-Sandbox', 'http://127.0.0.1:3001 · http://localhost:3001', 'Eksplorasi penuh Headless Chrome CDP + fallback HTTP diizinkan'],
              ],
            },
          },
          {
            heading: 'Skor 5-Sumbu, Penjelajah 6 Tab, ERD Live & Promosi Paket Penuh',
            body: 'Setiap temuan forensik menghitung handoverVerdict (takeover_ready, conditional_remediation, atau reject_vendor_handover) dan kartu skor 5-sumbu (overallScore, apiClarityScore, domTestabilityScore, securityHygieneScore, resilienceIdempotencyScore, docsCompletenessScore) pada enam tab: (1) Rute, (2) Bau Serah Terima (keparahan, kategori, bukti mono, tindakan takeoverAction), (3) Lokator DOM (selektor rapuh → lokator Playwright + testabilitas), (4) OpenAPI 3.1 (salin / unduh .yaml), (5) ERD DDL (diagram SVG interaktif inline via renderDynamicErdSvg, salin, unduh .sql, dan 1-klik Visualisasikan di ERD Live #design), dan (6) Header, Req & QA (mencakup sub-tab Blueprint Summary serta 1-klik Uji Stres di Studio Chaos QA mode adversarial_monkey). Memilih temuan secara otomatis membuka tab Eksplorasi (bila ada halaman tereksplor) atau Rute. Dossier PDF Forensik diunduh lewat GET /api/v1/brownfield-discoveries/{id}/forensic-dossier.pdf. POST /api/v1/brownfield-discoveries/{id}/promote mempromosikan paket serah terima penuh secara atomik (kebutuhan + Arsitektur + OpenAPI + ERD DDL + perjalanan QA).',
          },
        ],
      },
      {
        id: 'docs-pdf-security-12-probes',
        number: '06',
        title: 'Dokumentasi Utama, Ekspor .pdf Murni & Keamanan Mendalam 12-Probe',
        summary:
          'Kompilasi dossier dwibahasa dengan deteksi penyimpangan manifes (inSync), mesin %PDF-1.4 TypeScript murni tanpa dependensi eksternal, serta 12 probe kontrol defensif non-destruktif (RLS-01..FIND-12) bermeta STRIDE, OWASP ASVS v4 L2 / API Top 10, dan CVSS v4.0.',
        targetView: 'security',
        recommendedRole: 'Red Team Penetration Testing',
        sections: [
          {
            heading: 'Principal Documentation & Deteksi Penyimpangan (#docs)',
            body: 'Peran Principal Documentation (docs:publish) mengompilasi empat jenis publikasi resmi (srs_dossier, api_arch_handbook, operations_runbook, release_manual) dalam mode en, id, atau bilingual—satuan maupun 1-Klik Kompilasi 4 Dossier. Dokumen markdown dan PDF otomatis memuat ringkasan QA Automation, Brownfield Discovery, asesmen keamanan 12-Probe terbaru, serta layanan/insiden APM yang telah diredaksi. Tiap publikasi mengunci sourceManifestSha256 dan citationCount; jika artefak hulu berubah, status inSync: false menyediakan 1-Klik Recompile & Sync serta tombol Publish langsung di baris tabel.',
          },
          {
            heading: 'Mesin Ekspor %PDF-1.4 Murni TypeScript (Nol Dependensi Eksternal)',
            body: 'DocTest Forge membangun biner PDF 1.4 A4 siap ruang direksi langsung di TypeScript (apps/api/src/common/pdf-generator.ts) tanpa biner PDF eksternal, browser headless, maupun pustaka pihak ketiga. Fitur meliputi spanduk header Admiralty Navy, pengodean Type-1 Helvetica/Courier aman WinAnsi, paginasi multi-halaman, tabel terformat, blok markdown terbungkus, tabel xref offset byte presisi, serta footer integritas SHA-256.',
            bullets: [
              'GET /api/v1/documentation-publications/{publicationId}/pdf — Mengekspor publikasi Principal Documentation mana pun (srs_dossier, api_arch_handbook, operations_runbook, release_manual) lengkap dengan hash manifes dan kata pengantar.',
              'GET /api/v1/projects/{projectId}/executive-report.pdf — Mengekspor laporan eksekutif dewan direksi terpadu berisi KPI tata kelola, status RTM, sinkronisasi dokumen, postur keamanan 12-probe, gerbang QA, persetujuan UAT, dan kesehatan APM.',
            ],
          },
          {
            heading: 'Asesmen Keamanan Defensif 12-Probe (#security)',
            body: 'Kampanye keamanan menjalankan 12 probe kontrol defensif yang sepenuhnya non-destruktif (RLS-01 sampai FIND-12) tanpa payload eksploit, tanpa credential stuffing, dan tanpa penulisan destruktif. Tiap probe dipetakan ke rujukan OWASP ASVS v4 L2 / API Security Top 10, kategori ancaman STRIDE, dan indikator risiko CVSS v4.0 (cvssScore, strideCategory, remediationHint).',
            bullets: [
              'Probe Inti Basis Data & Auth (RLS-01..CSRF-05): RLS-01 memeriksa cakupan tabel FORCE ROW LEVEL SECURITY PostgreSQL; PRIV-02 menegakkan RBAC least-privilege fail-closed; AUDT-03 memverifikasi rantai hash audit SHA-256 & pencabutan hak ubah/hapus; AUTH-04 mengonfirmasi konstrain sessions.token_hash; CSRF-05 memvalidasi penegakan CSRF HMAC.',
              'Probe Edge, Invarian & Remediasi (CORS-06..FIND-12): CORS-06 memeriksa allowlist origin ketat; CSP-07 memeriksa frame-ancestors none; HDR-08 memeriksa header nosniff/DENY/no-store; IDEM-09 memvalidasi keamanan replay Idempotency-Key; SSRF-10 memastikan blokir IP privat/metadata Brownfield; HOLD-11 memverifikasi immutabilitas Legal Hold; FIND-12 mengecek temuan kritikal/tinggi terbuka.',
              'Gerbang Remediasi Temuan (FIND-12): Mengagregasi temuan critical/high terbuka (RT-###) pada siklus open → remediated_pending_retest → verified_closed | accepted_risk serta menentukan postur proyek akhir (hardened, remediation_required, atau critical_exposure).',
            ],
          },
        ],
      },
      {
        id: 'orchestrator-uat-apm-monitoring',
        number: '07',
        title: 'Orkestrator Langsung, Persetujuan UAT & Monitoring APM Pasca-Rilis (#execution / #monitoring)',
        summary:
          'Gerbang kualitas ISO 25010 deterministik, persetujuan UAT terpisah, Sinyal Emas bergaya Datadog, grafik throughput/galat dan latensi p50/p95/p99 24 interval, siklus respons insiden tertaut REQ-ID, dan verifikasi rantai audit SHA-256.',
        targetView: 'monitoring',
        recommendedRole: 'UAT Approver',
        sections: [
          {
            heading: 'Pra-Terbang 6 Titik, Autopilot Alur A–Z & Persetujuan UAT (#execution)',
            body: 'QA Engineer (execution:run) memicu gerbang kualitas deterministik POST /api/v1/projects/{projectId}/test-runs atau menjalankan Autopilot Alur Kerja A–Z 6-Tahap 1-Klik (Cek Brownfield & Spek → Auto-Heal RTM → Smoke QA → Sweep Keamanan 12-Probe → Sinkronisasi & Terbit SRS Dwibahasa → Segel Gerbang ISO-25010). Pra-Terbang menampilkan 6 kartu kesiapan dengan tombol perbaikan cepat Fix Stale dan Sync Docs. Identitas UAT Approver terpisah (uat:approve) mencatat POST /api/v1/projects/{projectId}/uat-signoffs yang terikat ketat pada TestRun.evidenceDigest.',
          },
          {
            heading: 'Monitoring Langsung Pasca-Rilis Bergaya Datadog (#monitoring)',
            body: 'Pasca pengalihan rilis, GET /api/v1/projects/{projectId}/monitoring menampilkan Sinyal Emas (RPS, rasio galat %, latensi p50/p95/p99 md, saturasi %, ketersediaan %) lintas empat lapis layanan (edge, core_api, ledger, async_worker), dilengkapi grafik deret waktu SVG inline 24 interval dan matriks kesehatan layanan (healthy, degraded, critical).',
            bullets: [
              'Insiden Tertelusur Tertaut REQ-ID: Simulasikan atau catat insiden (sev1, sev2, sev3) via POST /api/v1/projects/{projectId}/monitoring/incidents yang merujuk serviceId, errorSignature, rootCauseNote, dan linkedRequirementId opsional.',
              'Siklus Mitigasi & Pemulihan: Pindahkan insiden open → mitigating → resolved via PATCH /api/v1/monitoring/incidents/{incidentId}; status kesehatan layanan dan proyek dihitung ulang secara otomatis di PostgreSQL 17.',
              'Drill-Down Interaktif, Polling Langsung 5 Detik & Laci Trace Insiden: Klik kartu layanan mana pun untuk memfilter grafik Sinyal Emas dan daftar insiden (dengan tombol reset All Services), aktifkan polling Live 5s, atau buka Laci Trace & Postmortem untuk menyunting catatan akar masalah, mitigasi/selesai, jalankan Regresi QA, atau kompilasi Runbook Operasi.',
              'Putaran Regresi QA 1-Klik: Dari insiden tertelusur mana pun, operator dapat langsung membuka perjalanan regresi QA perilaku manusia di #qa yang tertuju pada alur layanan dan kebutuhan terdampak.',
              'Catatan Transparansi: Titik deret pasca-rilis dan simulasi insiden merupakan telemetri bawaan meja kerja observabilitas untuk demonstrasi tata kelola, bukan ingesti langsung dari agen Datadog eksternal maupun kolektor APM produksi.',
            ],
          },
          {
            heading: 'Verifikasi Rantai Hash Audit SHA-256 Tahan Manipulasi (#audit)',
            body: 'Setiap penyediaan tenant, unggahan, suntingan, perjalanan QA, promosi brownfield, perubahan publikasi, pembaruan temuan keamanan, persetujuan UAT, dan transisi insiden dicatat ke audit_events dalam transaksi basis data yang sama. Auditor (audit:verify) menjalankan GET /api/v1/audit-events/verify untuk menelusuri seluruh urutan dan mendeteksi anomali OUT_OF_ORDER, BROKEN_LINK, atau HASH_MISMATCH.',
            svg: HASH_CHAIN_SVG_ID,
          },
        ],
      },
      {
        id: 'api-v2-boundaries-limitations',
        number: '08',
        title: 'Referensi REST API V2, Batas Keamanan & Keterbatasan Operasional Jujur',
        summary:
          'Inventaris lengkap titik akhir /api/v1 mencakup seluruh rute korporat V2, contoh curl, startup lokal (:3100 / :3001), kode pemecahan masalah, dan pernyataan transparan atas batas platform.',
        targetView: 'audit',
        recommendedRole: 'Developer',
        sections: [
          {
            heading: 'Inventaris Titik Akhir REST /api/v1 (Inti + Korporat V2)',
            body: 'Seluruh respons memakai JSON camelCase, daftar { data, pagination }, dan amplop ApiError kanonis ({ error: { code, message, details? } }). Rute pengubah status wajib membawa __Host-doctest_session + X-CSRF-Token; pembuatan/kompilasi/eksekusi aman-ulang mewajibkan Idempotency-Key (^[A-Za-z0-9._:-]{8,200}$).',
            table: {
              headers: ['Metode & Path', 'Izin', 'Tujuan / Catatan Kontrak'],
              rows: [
                ['GET /api/v1/health · GET /api/v1/ready', 'Probe publik', 'Liveness dan kesiapan PostgreSQL 17 (503 jika DB tidak tersedia)'],
                ['GET /api/v1/me · POST /api/v1/auth/logout', 'Terautentikasi', 'Identitas, izin, header x-csrf-token, pencabutan cookie'],
                ['POST /api/v1/tenants', 'Admin / alur demo', 'Buat tenant terisolasi, tenant_registry, 12 persona, genesis #1, APM awal'],
                ['GET /api/v1/workspaces · GET/POST /api/v1/projects', 'project:read/create', 'Daftar dan pembuatan workspace serta proyek'],
                ['GET/POST /api/v1/projects/{projectId}/sources · GET/DELETE /sources/{sourceId}', 'source:*', 'Ingesti SHA-256 (batas 25 MiB), /chunks, /verify, blokir 409 Legal Hold'],
                ['GET/POST /api/v1/projects/{projectId}/requirements · GET/PATCH /requirements/{id}', 'requirement:*', 'Siklus ISO 29148, expectedVersion, /evidence/{chunkId}'],
                ['GET/POST /api/v1/projects/{projectId}/design-artifacts · GET /projects/{id}/rtm', 'design:*', 'Studio 7 jenis, tautan /requirements/{reqId}, RTM langsung'],
                ['GET/POST /api/v1/projects/{projectId}/qa-journeys · POST /qa-journeys/{id}/escalate', 'execution:read/run', '5 mode perilaku, filmstrip 11-aksi, matriks 4-strategi, Web Vitals, eskalasi defek, Playwright .spec.ts'],
                ['GET/POST /api/v1/projects/{projectId}/brownfield-discoveries', 'design:read/write', 'X-Ray forensik (6 jenis artefak), skor 5-sumbu, bau kode, OpenAPI 3.1/ERD DDL, daftar blokir SSRF'],
                ['POST /api/v1/brownfield-discoveries/{discoveryId}/promote', 'design:write', 'Promosi paket serah terima penuh (req + Arsitektur + OpenAPI + ERD DDL + perjalanan QA)'],
                ['GET /api/v1/brownfield-discoveries/{discoveryId}/forensic-dossier.pdf', 'design:read', 'Unduhan dossier forensik serah terima %PDF-1.4 biner'],
                ['GET/POST /api/v1/projects/{projectId}/documentation-publications · PATCH /documentation-publications/{id}', 'docs:read/publish', 'Dossier dwibahasa, deteksi penyimpangan SHA-256 (inSync)'],
                ['GET /api/v1/documentation-publications/{publicationId}/pdf', 'docs:read', 'Unduhan dossier %PDF-1.4 murni TS'],
                ['GET /api/v1/projects/{projectId}/executive-report.pdf', 'project:read', 'Unduhan laporan eksekutif dewan direksi %PDF-1.4 murni TS'],
                ['GET/POST /api/v1/projects/{projectId}/security-assessments · /security-findings · PATCH /{findingId}', 'security:read/assess', 'Suite defensif 12-probe (RLS-01..FIND-12), STRIDE, CVSS v4.0, RT-###'],
                ['GET/POST /api/v1/projects/{projectId}/test-runs · /uat-signoffs', 'execution:* / uat:*', 'Gerbang kualitas ISO 25010 & persetujuan UAT terikat digest'],
                ['GET /api/v1/projects/{projectId}/monitoring', 'project:read', 'Sinyal Emas, deret latensi 24 interval, matriks layanan, insiden'],
                ['POST /api/v1/projects/{projectId}/monitoring/incidents · PATCH /monitoring/incidents/{incidentId}', 'execution:run', 'Catat/simulasikan & ubah insiden sev1–3 (open/mitigating/resolved)'],
                ['GET /api/v1/audit-events · GET /api/v1/audit-events/verify', 'audit:read / verify', 'Inspeksi buku besar append-only & verifikasi penuh rantai SHA-256'],
              ],
            },
          },
          {
            heading: 'Contoh Perintah curl V2 & Startup Lokal (:3100 / :3001)',
            body: 'Lakukan bootstrap PostgreSQL 17 memakai node scripts/bootstrap-live.mjs, bangun bundel dengan pnpm bundle, jalankan API pada :3100 (doctest_forge_app) dan Web BFF pada :3001. Contoh pemanggilan V2:',
            code: `# 1. Sediakan tenant terisolasi baru
curl -sS -X POST "http://127.0.0.1:3100/api/v1/tenants" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Garuda Digital Bank Tbk",
    "slug": "garuda-digital-bank",
    "region": "ap-southeast-3",
    "industry": "Perbankan & Pembayaran",
    "initialWorkspaceName": "Core Settlement",
    "initialProjectName": "BI-FAST v3"
  }'

# 2. Unduh laporan eksekutif PDF 1.4 murni
curl -sS "http://127.0.0.1:3100/api/v1/projects/<UUID_PROYEK>/executive-report.pdf" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI>" \\
  -o executive-report.pdf

# 3. Jalankan penemuan cetak biru brownfield self-sandbox teratestas
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<UUID_PROYEK>/brownfield-discoveries" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI_ARCH>" \\
  -H "X-CSRF-Token: <TOKEN_CSRF_DARI_ME>" \\
  -H "Idempotency-Key: bf-sandbox-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "targetUrl": "http://127.0.0.1:3001",
    "targetLabel": "Sandbox Web BFF Lokal",
    "authMode": "self_sandbox_probe",
    "ownershipAttested": true,
    "attestationNote": "Sandbox BFF tata kelola lokal diverifikasi oleh pimpinan arsitektur."
  }'`,
          },
          {
            heading: 'Batas Keamanan, Pemecahan Masalah & Keterbatasan Operasional Jujur',
            body: 'Pemangku kepentingan dewan direksi, keamanan, dan pengadaan wajib membedakan kontrol yang telah diterapkan dari batas pemodelan maupun demonstrasi. Tidak ada sertifikasi regulasi maupun kepatuhan hukum yang diklaim oleh perangkat lunak ini.',
            bullets: [
              'Pernyataan Non-Sertifikasi: Acuan keselarasan terhadap ISO/IEC/IEEE 29148/42010/29119/26514/27001/27701, OWASP ASVS v4 L2, WCAG 2.2 AA, GDPR, dan UU PDP No. 27/2022 mencerminkan niat desain rekayasa; tidak ada sertifikasi maupun kepatuhan hukum yang diklaim.',
              'Hanya Probe Defensif: Suite keamanan 12-probe hanya menjalankan pemeriksaan konfigurasi/invarian baca-saja dan agregasi gerbang temuan tanpa payload eksploit maupun pemindaian jaringan ofensif.',
              'Batas SSRF Brownfield: Domain vendor eksternal tidak pernah di-probe secara aktif; GET HTTP pasif langsung dibatasi ketat pada self-sandbox lokal (:3001) setelah atestasi kepemilikan wajib.',
              'Data Studio & APM Simulasi: Filmstrip visual QA, skor keyakinan swa-pulih, serta simulasi telemetri/insiden APM 24 interval berjalan deterministik di dalam platform tanpa klaster Chromium eksternal atau kolektor Datadog produksi; penerapan produksi disarankan menghubungkan berkas .spec.ts hasil ekspor dan kolektor OpenTelemetry/APM nyata.',
              'ROI Ilustratif & Keputusan Terbuka: Seluruh angka penurunan waktu siklus >80% merupakan model tolok ukur ilustratif (bukan ROI teraudit). Periode retensi hukum, pengikatan penyedia KMS, dan ekspor SIEM eksternal tetap menjadi keputusan penerapan yang terdokumentasi.',
              'Kode Galat Umum: 401 UNAUTHENTICATED (autentikasi ulang), 403 CSRF_FAILED (segarkan x-csrf-token dari /me), 403 FORBIDDEN (periksa pemisahan peran), 409 VERSION_CONFLICT (ambil ulang expectedVersion), 409 LEGAL_HOLD_ACTIVE (lepaskan hold sebelum hapus), 409 IDEMPOTENCY_KEY_REUSED (gunakan kunci baru saat payload berubah).',
            ],
          },
        ],
      },
    ],
  },
};

export function renderManualModuleJs(): string {
  const serialized = JSON.stringify(MANUAL_CONTENT)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return `globalThis.__DOCTEST_MANUAL__ = ${serialized};\n`;
}
