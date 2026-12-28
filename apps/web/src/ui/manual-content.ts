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
    | 'docs'
    | 'security'
    | 'execution'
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
  <title id="c4-en-title">DocTest Forge Modular Monolith and Three-Tenant Isolation Architecture</title>
  <desc id="c4-en-desc">Diagram showing Web BFF Client, Enterprise IdP, Worker process, eight API Modular Monolith modules covering 12 roles and 29 permissions, PostgreSQL 17 with forced row-level security across three enterprise tenants, and tenant-prefixed artifact storage.</desc>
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
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">C4 MODULAR MONOLITH &amp; ZERO-TRUST TENANT ISOLATION</text>
  <text x="860" y="23" text-anchor="end" font-size="10.5" fill="#E2E6ED">Sovereign Daylight · /api/v1</text>

  <!-- Top Boundary: Clients & External Adapters -->
  <rect x="24" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.5"/>
  <text x="148" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Web Governance BFF (apps/web :3001)</text>
  <text x="148" y="96" text-anchor="middle" font-size="10.2" fill="#475467">__Host-doctest_session + X-CSRF-Token</text>

  <rect x="316" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="440" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Enterprise IdP (OIDC / SAML)</text>
  <text x="440" y="96" text-anchor="middle" font-size="10.2" fill="#475467">jose signature check · Fail-closed claims</text>

  <rect x="608" y="54" width="248" height="58" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="732" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1220">Worker Process (apps/worker)</text>
  <text x="732" y="96" text-anchor="middle" font-size="10.2" fill="#475467">Ingestion jobs · Temporal port adapter</text>

  <!-- Arrows Top to API -->
  <line x1="148" y1="112" x2="148" y2="142" stroke="#175CD3" stroke-width="1.6" marker-end="url(#arrow-blue-en)"/>
  <text x="156" y="131" font-size="9.5" font-weight="600" fill="#175CD3">HTTPS REST /api/v1 (:3100)</text>
  <line x1="440" y1="112" x2="440" y2="142" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-en)"/>
  <text x="448" y="131" font-size="9.5" fill="#475467">Callback verify</text>
  <line x1="732" y1="142" x2="732" y2="112" stroke="#475467" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow-en)"/>
  <text x="724" y="131" text-anchor="end" font-size="9.5" fill="#475467">Workflow port</text>

  <!-- API Modular Monolith -->
  <rect x="24" y="144" width="832" height="106" rx="6" fill="#FFFFFF" stroke="#0F3D7A" stroke-width="1.6"/>
  <text x="40" y="164" font-size="10.8" font-weight="700" fill="#0F3D7A">API MODULAR MONOLITH (apps/api · Strict Zod · Security Headers · Idempotency-Key · 12 Roles / 29 Permissions)</text>

  <rect x="38" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="85.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">identity-access</text>
  <text x="85.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Sessions &amp; RBAC</text>

  <rect x="139" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="186.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">tenant-project</text>
  <text x="186.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Scope &amp; quotas</text>

  <rect x="240" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="287.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">intake-evidence</text>
  <text x="287.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Chunks &amp; Hold</text>

  <rect x="341" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="388.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">requirements</text>
  <text x="388.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">ISO 29148 &amp; ver.</text>

  <rect x="442" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="489.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">design-rtm</text>
  <text x="489.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">7-kind &amp; RTM</text>

  <rect x="543" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="590.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">principal-docs</text>
  <text x="590.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Dossiers &amp; sync</text>

  <rect x="644" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="691.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">red-team-sec</text>
  <text x="691.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Probes &amp; RT-###</text>

  <rect x="745" y="176" width="97" height="58" rx="4" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.2"/>
  <text x="793.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">audit + platform</text>
  <text x="793.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">SHA-256 chain</text>

  <!-- Arrows API to Data Plane -->
  <line x1="330" y1="250" x2="330" y2="280" stroke="#0F3D7A" stroke-width="1.6" marker-end="url(#arrow-blue-en)"/>
  <text x="340" y="269" font-size="9.5" font-weight="600" fill="#0F3D7A">SET LOCAL app.tenant_id = $1 (NOSUPERUSER / NOBYPASSRLS)</text>
  <line x1="742" y1="250" x2="742" y2="280" stroke="#475467" stroke-width="1.4" marker-end="url(#arrow-en)"/>
  <text x="750" y="269" font-size="9.5" fill="#475467">SHA-256 keyed</text>

  <!-- Data Plane: PostgreSQL RLS -->
  <rect x="24" y="282" width="612" height="92" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <text x="40" y="302" font-size="10.5" font-weight="700" fill="#0F3D7A">POSTGRESQL 17 · FORCE ROW LEVEL SECURITY + COMPOSITE (tenant_id, id) FOREIGN KEYS</text>

  <rect x="40" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="132" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant A</text>
  <text x="132" y="349" text-anchor="middle" font-size="9" fill="#475467">PT Nusantara Finansial Digital Tbk</text>

  <rect x="238" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="330" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant B</text>
  <text x="330" y="349" text-anchor="middle" font-size="8.6" fill="#475467">Meridian Sovereign Cloud APAC Pte. Ltd.</text>

  <rect x="436" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="528" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant C</text>
  <text x="528" y="349" text-anchor="middle" font-size="9" fill="#475467">AstraMedika Clinical Systems Tbk</text>

  <!-- Artifact Storage -->
  <rect x="652" y="282" width="204" height="92" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="754" y="308" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0B1220">Artifact Storage Port</text>
  <text x="754" y="326" text-anchor="middle" font-size="9.5" fill="#475467">S3-compatible boundary</text>
  <text x="754" y="343" text-anchor="middle" font-size="9.5" fill="#475467">Tenant-prefixed keys</text>
  <text x="754" y="360" text-anchor="middle" font-size="9.5" fill="#0F3D7A" font-weight="600">25 MiB cap · Digest verified</text>
</svg>`;

const C4_ARCHITECTURE_SVG_ID = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 392" width="100%" role="img" aria-labelledby="c4-id-title c4-id-desc" style="font-family: Inter, system-ui, -apple-system, sans-serif; display: block; background: #FFFFFF; border: 1px solid #E2E6ED; border-radius: 6px;">
  <title id="c4-id-title">Arsitektur Monolit Modular DocTest Forge dan Isolasi Tiga Tenant</title>
  <desc id="c4-id-desc">Diagram yang menampilkan Klien Web BFF, Penyedia Identitas, Proses Worker, delapan modul API Monolit Modular untuk 12 peran dan 29 izin, PostgreSQL 17 dengan FORCE ROW LEVEL SECURITY untuk tiga tenant korporat, serta penyimpanan artefak berprefiks tenant.</desc>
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
  <text x="20" y="23" font-size="12" font-weight="600" fill="#FFFFFF" letter-spacing="0.03em">C4 MONOLIT MODULAR &amp; ISOLASI TENANT ZERO-TRUST</text>
  <text x="860" y="23" text-anchor="end" font-size="10.5" fill="#E2E6ED">Sovereign Daylight · /api/v1</text>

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
  <text x="40" y="164" font-size="10.8" font-weight="700" fill="#0F3D7A">API MONOLIT MODULAR (apps/api · Zod Ketat · Header Keamanan · Idempotency-Key · 12 Peran / 29 Izin)</text>

  <rect x="38" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="85.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">identity-access</text>
  <text x="85.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Sesi &amp; RBAC</text>

  <rect x="139" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="186.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">tenant-project</text>
  <text x="186.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Cakupan &amp; kuota</text>

  <rect x="240" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="287.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">intake-evidence</text>
  <text x="287.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Chunk &amp; Hold</text>

  <rect x="341" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="388.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">requirements</text>
  <text x="388.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">ISO 29148 &amp; ver.</text>

  <rect x="442" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#E2E6ED"/>
  <text x="489.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0B1220">design-rtm</text>
  <text x="489.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">7-jenis &amp; RTM</text>

  <rect x="543" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="590.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">principal-docs</text>
  <text x="590.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Dossier &amp; sync</text>

  <rect x="644" y="176" width="95" height="58" rx="4" fill="#F6F7F9" stroke="#175CD3" stroke-width="1.1"/>
  <text x="691.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">red-team-sec</text>
  <text x="691.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Probe &amp; RT-###</text>

  <rect x="745" y="176" width="97" height="58" rx="4" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.2"/>
  <text x="793.5" y="199" text-anchor="middle" font-size="9.4" font-weight="700" fill="#0F3D7A">audit + platform</text>
  <text x="793.5" y="216" text-anchor="middle" font-size="8.6" fill="#475467">Rantai SHA-256</text>

  <line x1="330" y1="250" x2="330" y2="280" stroke="#0F3D7A" stroke-width="1.6" marker-end="url(#arrow-blue-id)"/>
  <text x="340" y="269" font-size="9.5" font-weight="600" fill="#0F3D7A">SET LOCAL app.tenant_id = $1 (NOSUPERUSER / NOBYPASSRLS)</text>
  <line x1="742" y1="250" x2="742" y2="280" stroke="#475467" stroke-width="1.4" marker-end="url(#arrow-id)"/>
  <text x="750" y="269" font-size="9.5" fill="#475467">Kunci SHA-256</text>

  <rect x="24" y="282" width="612" height="92" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <text x="40" y="302" font-size="10.5" font-weight="700" fill="#0F3D7A">POSTGRESQL 17 · FORCE ROW LEVEL SECURITY + KUNCI ASING KOMPOSIT (tenant_id, id)</text>

  <rect x="40" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="132" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant A</text>
  <text x="132" y="349" text-anchor="middle" font-size="9" fill="#475467">PT Nusantara Finansial Digital Tbk</text>

  <rect x="238" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="330" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant B</text>
  <text x="330" y="349" text-anchor="middle" font-size="8.6" fill="#475467">Meridian Sovereign Cloud APAC Pte. Ltd.</text>

  <rect x="436" y="314" width="184" height="46" rx="4" fill="#FFFFFF" stroke="#175CD3"/>
  <text x="528" y="333" text-anchor="middle" font-size="10" font-weight="700" fill="#0B1220">Tenant C</text>
  <text x="528" y="349" text-anchor="middle" font-size="9" fill="#475467">AstraMedika Clinical Systems Tbk</text>

  <rect x="652" y="282" width="204" height="92" rx="6" fill="#F6F7F9" stroke="#E2E6ED" stroke-width="1.5"/>
  <text x="754" y="308" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0B1220">Port Penyimpanan Artefak</text>
  <text x="754" y="326" text-anchor="middle" font-size="9.5" fill="#475467">Antarmuka kompatibel S3</text>
  <text x="754" y="343" text-anchor="middle" font-size="9.5" fill="#475467">Kunci berprefiks tenant</text>
  <text x="754" y="360" text-anchor="middle" font-size="9.5" fill="#0F3D7A" font-weight="600">Batas 25 MiB · Digest teruji</text>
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

  <!-- Seq #1 -->
  <rect x="24" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="24" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="24" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="36" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #1 · Genesis Event</text>
  <text x="36" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-weight="700" fill="#0B1220">null</tspan> (empty string)</text>
  <text x="36" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">source.uploaded</tspan></text>
  <text x="36" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="36" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="44" y="159" font-size="8.8" fill="#475467">SHA-256("" + canonicalPayload)</text>
  <text x="44" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: a4f8c2...91b0</text>

  <!-- Link 1 -> 2 -->
  <line x1="268" y1="124" x2="316" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-en)"/>
  <text x="292" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <!-- Seq #2 -->
  <rect x="318" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="318" y="54" width="244" height="28" rx="5" fill="#175CD3"/>
  <rect x="318" y="70" width="244" height="12" fill="#175CD3"/>
  <text x="330" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #2 · Chained Event</text>
  <text x="330" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">a4f8c2...91b0</tspan></text>
  <text x="330" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">requirement.created</tspan></text>
  <text x="330" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="330" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="338" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="338" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 7e21d9...04d2</text>

  <!-- Link 2 -> 3 -->
  <line x1="562" y1="124" x2="610" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-en)"/>
  <text x="586" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <!-- Seq #3 -->
  <rect x="612" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="612" y="54" width="244" height="28" rx="5" fill="#0F3D7A"/>
  <rect x="612" y="70" width="244" height="12" fill="#0F3D7A"/>
  <text x="624" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #3 · Release Sign-Off</text>
  <text x="624" y="99" font-size="9.5" fill="#475467">previousHash: <tspan font-family="ui-monospace, monospace" font-weight="700" fill="#0B1220">7e21d9...04d2</tspan></text>
  <text x="624" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">uat.signoff.recorded</tspan></text>
  <text x="624" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="624" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="632" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="632" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 91bc08...52fa</text>

  <!-- Verifier Bar -->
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
  <text x="36" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">source.uploaded</tspan></text>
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
  <text x="330" y="116" font-size="9.5" fill="#475467">action: <tspan font-weight="600" fill="#0B1220">requirement.created</tspan></text>
  <text x="330" y="133" font-size="9.5" fill="#475467">payload: <tspan font-family="ui-monospace, monospace" fill="#0B1220">canonicalJson(fields)</tspan></text>
  <rect x="330" y="144" width="220" height="38" rx="4" fill="#FFFFFF" stroke="#E2E6ED"/>
  <text x="338" y="159" font-size="8.8" fill="#475467">SHA-256(prev + canonicalPayload)</text>
  <text x="338" y="174" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#0F3D7A">eventHash: 7e21d9...04d2</text>

  <line x1="562" y1="124" x2="610" y2="124" stroke="#175CD3" stroke-width="1.8" marker-end="url(#chain-arrow-id)"/>
  <text x="586" y="113" text-anchor="middle" font-size="8.5" font-weight="700" fill="#175CD3">previousHash</text>

  <rect x="612" y="54" width="244" height="140" rx="6" fill="#F6F7F9" stroke="#0F3D7A" stroke-width="1.5"/>
  <rect x="612" y="54" width="244" height="28" rx="5" fill="#0F3D7A"/>
  <rect x="612" y="70" width="244" height="12" fill="#0F3D7A"/>
  <text x="624" y="72" font-size="11" font-weight="700" fill="#FFFFFF">Seq #3 · Persetujuan Rilis</text>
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
    title: 'DocTest Forge Enterprise Operating Manual',
    subtitle:
      'Authoritative governance, tool-consolidation ROI benchmark, 12-role separation-of-duties, Principal Documentation, Red Team Penetration Testing, and API operations guide (EN / ID).',
    chapters: [
      {
        id: 'overview-zero-trust',
        number: '01',
        title: 'Executive Overview & Sovereign Zero-Trust Architecture',
        summary:
          'Core operating rule ("No Claim Without Cryptographic Evidence"), three-tenant enterprise isolation, PostgreSQL 17 FORCE ROW LEVEL SECURITY, and tamper-evident SHA-256 audit chaining.',
        targetView: 'overview',
        recommendedRole: 'Platform Admin',
        sections: [
          {
            heading: 'Core Operating Principle: No Claim Without Cryptographic Evidence',
            body: 'DocTest Forge is an evidence-backed software delivery governance platform architected as a cloud-neutral modular monolith. Every source upload, ISO 29148 requirement, design and test artifact, Requirements Traceability Matrix (RTM) link, Principal Documentation dossier, Red Team security assessment, test quality-gate manifest, and UAT release sign-off binds directly to immutable SHA-256 digests and per-tenant append-only audit records. Lifecycle states never imply approval on their own, and evidence availability checks metadata and digest references without asserting semantic truth.',
            bullets: [
              'Every mutation requires a server-resolved session cookie (__Host-doctest_session), a session-bound X-CSRF-Token header, and—for retryable creates, compilations, and runs—a durable Idempotency-Key.',
              'Identity headers, tenant identifiers, or role claims supplied directly by clients are ignored; authorization evaluates strictly against verified server-side memberships across 12 fixed roles and 29 canonical permissions.',
              'Architecture and controls are aligned with international software, documentation, accessibility, privacy, and security standards without claiming certification or legal compliance.',
            ],
          },
          {
            heading: 'Three-Tenant Enterprise Isolation & PostgreSQL Forced RLS',
            body: 'Production and demonstration workspaces partition data across three distinct enterprise tenants using composite (tenant_id, id) foreign keys and PostgreSQL 17 FORCE ROW LEVEL SECURITY. Request handlers execute strictly under a non-privileged database role (NOSUPERUSER, NOBYPASSRLS) inside transactions that bind app.tenant_id with set_config(..., true). Even a table owner outside an explicit administrative bypass cannot query another tenant’s rows.',
            table: {
              headers: ['Enterprise Tenant', 'Primary Governance Domain', 'Isolation Controls'],
              rows: [
                [
                  'PT Nusantara Finansial Digital Tbk',
                  'Cross-border payment rails, BI-FAST ↔ PayNow QRIS settlement, and financial auditability',
                  'Tenant UUID, composite FKs, FORCE RLS, tenant-prefixed storage keys, independent SHA-256 audit chain',
                ],
                [
                  'Meridian Sovereign Cloud APAC Pte. Ltd.',
                  'Regional sovereign infrastructure, key custody controls, and multi-jurisdiction landing zones',
                  'Tenant UUID, composite FKs, FORCE RLS, tenant-prefixed storage keys, independent SHA-256 audit chain',
                ],
                [
                  'AstraMedika Clinical Systems Tbk',
                  'Clinical workflow platforms, patient-safety traceability, and hospital release verification',
                  'Tenant UUID, composite FKs, FORCE RLS, tenant-prefixed storage keys, independent SHA-256 audit chain',
                ],
              ],
            },
            svg: C4_ARCHITECTURE_SVG_EN,
          },
          {
            heading: 'Tamper-Evident Audit Foundation',
            body: 'Every privileged state transition—including documentation publication transitions and Red Team finding updates—appends a record into audit_events inside the same database transaction as the business mutation. Each event computes eventHash using SHA-256 over the previous event’s hash concatenated with canonicalized JSON (sorted keys, no whitespace), forming an unbroken per-tenant chain independently verifiable by the Auditor role.',
          },
        ],
      },
      {
        id: 'boardroom-roi-consolidation',
        number: '02',
        title: 'Boardroom ROI, Tool Consolidation (11→1) & >80% Cross-Role Efficiency Benchmark',
        summary:
          'Executive thesis explaining how replacing 11+ fragmented delivery tools with one evidence-bound platform drives an 87.3% modeled average cycle-time reduction (>80% across all 12 roles).',
        targetView: 'overview',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Executive Thesis: Consolidating 11+ Legacy Tools into One Sovereign Control Plane',
            body: 'Enterprise software delivery rarely stalls inside coding alone; it stalls in handoff friction and manual reconciliation across 11+ disconnected tools: Jira, Confluence, Word specifications, Excel RTM spreadsheets, TestRail, SwaggerHub, Draw.io, Burp Suite PDF finding trackers, SecOps Jira queues, Splunk audit-prep scripts, and email approval threads. Consolidating these workflows into one PostgreSQL RLS-isolated, SHA-256-linked platform eliminates duplicate status entry, version drift, and retrospective audit war rooms. Benchmark note: all efficiency percentages below are illustrative enterprise benchmark models derived from typical multi-tool governance cycle times, not audited customer ROI claims.',
            bullets: [
              '11→1 Consolidation: One authoritative data model connects source chunks, ISO 29148 requirements, 7-kind design/test artifacts, live RTM, bilingual documentation dossiers, Red Team probes/findings, test gates, UAT sign-offs, and audit verification.',
              '87.3% Modeled Unweighted Average (1,048 / 12 roles): Every single role crosses the >80% modeled cycle-time reduction threshold (range: 83% Product Manager to 93% Principal Documentation).',
              'Three Structural Drivers: (1) Automated link invalidation (stale / inSync: false) replaces manual drift hunts; (2) live digest-bound approvals replace email chase threads; (3) continuous SHA-256 chaining replaces quarter-end audit spreadsheet assembly.',
              'Transparent Positioning: Figures represent illustrative pre-procurement modeling baselines for executive business cases and are not guaranteed outcomes or audited customer returns.',
            ],
          },
          {
            heading: '12-Role Tool Consolidation & Modeled Efficiency Table',
            body: 'The matrix below contrasts fragmented legacy toolchains with DocTest Forge’s unified workflow across all 12 fixed system roles. Percentages represent illustrative enterprise benchmark models (not audited customer ROI claims).',
            table: {
              headers: [
                'Enterprise Role',
                'Legacy Tools Replaced (11→1 Context)',
                'Primary Bottleneck Eliminated',
                'Modeled Cycle-Time Reduction',
              ],
              rows: [
                [
                  'Platform Admin',
                  'IAM spreadsheets, ad-hoc DB scripts, Confluence SOPs, email ticket approvals',
                  'Manual tenant onboarding, role-matrix drift reconciliation, and emergency session tracking',
                  '86%',
                ],
                [
                  'Project Owner',
                  'Jira dashboards, Excel status decks, email sign-off threads, Confluence release logs',
                  'Cross-team status chasing across sources, RTM, docs, security, testing, and UAT gates',
                  '84%',
                ],
                [
                  'Business Analyst',
                  'Word SRS drafts, Jira tickets, Excel RTM matrices, Confluence feedback notes',
                  'Manual copy-pasting of citations and tracing requirement v1→v2 impacts across documents',
                  '88%',
                ],
                [
                  'Product Manager',
                  'Jira epics, slide-deck roadmaps, Confluence PRDs, stakeholder email threads',
                  'Verifying scope coverage, acceptance readiness, and downstream artifact alignment before go-live',
                  '83%',
                ],
                [
                  'Solution Architect',
                  'Draw.io files, SwaggerHub specs, Confluence ADRs, Excel interface trackers',
                  'Keeping architecture, flow, ERD/DDL, and API drafts synchronized with amended requirements',
                  '87%',
                ],
                [
                  'Developer',
                  'Jira specs, outdated Confluence pages, SwaggerHub exports, buried PDF circulars',
                  'Hunting across siloed repos and wikis for the single authoritative version and test contract',
                  '85%',
                ],
                [
                  'QA Engineer',
                  'TestRail suites, Excel traceability sheets, Jira defect links, manual screenshot packs',
                  'Re-linking test cases on requirement churn and packaging deterministic gate evidence manifests',
                  '91%',
                ],
                [
                  'UAT Approver',
                  'Email approval threads, attached PDF test summaries, Word sign-off sheets',
                  'Validating whether sign-off attachments actually match the latest executed test run digest',
                  '89%',
                ],
                [
                  'Principal Documentation',
                  'Word dossiers, Confluence manuals, translation spreadsheets, PDF release binders',
                  'Manually re-compiling bilingual handbooks and detecting silent drift against live project specs',
                  '93%',
                ],
                [
                  'Red Team Penetration Testing',
                  'Burp PDF trackers, SecOps Jira queues, standalone probe scripts, email retest logs',
                  'Reconciling offensive probe evidence, CWE/OWASP findings, requirement links, and retest closures',
                  '84%',
                ],
                [
                  'Auditor',
                  'Splunk audit scripts, exported CSV logs, email archives, manual sampling binders',
                  'Reconstructing immutable chronological evidence chains across fragmented departmental systems',
                  '92%',
                ],
                [
                  'Viewer',
                  'Scheduled PDF executive packs, slide exports, Confluence read-only portals',
                  'Waiting for analysts to compile point-in-time status snapshots across five separate tools',
                  '86%',
                ],
              ],
            },
          },
        ],
      },
      {
        id: 'qris-case-study',
        number: '03',
        title: 'End-to-End A–Z Case Study Playbook: QRIS Cross-Border Instant Settlement v2.4 (Stages A–I)',
        summary:
          'Nine-stage operational walkthrough from tenant/role scoping and Legal Hold upload through Principal Documentation publication, Red Team RT-002 retest closure, live quality-gate UAT sign-off, and Auditor SHA-256 chain verification.',
        targetView: 'sources',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Scenario Context: BI-FAST ↔ PayNow Instant Settlement v2.4',
            body: 'PT Nusantara Finansial Digital Tbk is executing release v2.4 of QRIS Cross-Border Instant Settlement connecting Indonesia’s BI-FAST rails with Singapore’s PayNow network. Delivery teams execute Stages A through I sequentially so every engineering, documentation, security, and release claim ties to verifiable SHA-256 digests.',
            table: {
              headers: ['Stage', 'Recommended Persona', 'Exact Operational Action', 'Observable Evidence Output'],
              rows: [
                [
                  'A · Multi-Tenant & Role Scope',
                  'Platform Admin / Project Owner',
                  'Confirm session maps to PT Nusantara Finansial Digital Tbk via GET /api/v1/me, verify workspace and project scope, and confirm separate memberships for QA Engineer, Principal Documentation, Red Team Penetration Testing, UAT Approver, and Auditor.',
                  '__Host-doctest_session cookie, x-csrf-token header, server-resolved 29-permission set, and project-scoped visibility.',
                ],
                [
                  'B · Source Intake & Legal Hold',
                  'Project Owner',
                  'Upload regulatory PDF, DOCX, Markdown, JSON, CSV, HTML, or TXT specs (up to 25 MiB base64) via POST /api/v1/projects/{projectId}/sources with Idempotency-Key; mark Bank Indonesia and MAS circulars legal_hold = true and verify chunks.',
                  'Source SHA-256 digest, ordered chunks via /chunks, integrity check via /verify, and 409 LEGAL_HOLD_ACTIVE deletion block.',
                ],
                [
                  'C · Requirements & Chunk Citations',
                  'Business Analyst / Product Manager',
                  'Author atomic ISO 29148 requirements (FX quote lock TTL, ISO 20022 pacs.008 timeout handling, idempotent callback replay) via POST /requirements and link chunk citations via PUT /evidence/{chunkId}.',
                  'Requirement v1 with evidenceState = linked, chunkSha256 citations (up to 100 per requirement), and draft→active audit event.',
                ],
                [
                  'D · 7-Kind Design & Test Studio',
                  'Solution Architect / QA Engineer',
                  'Author and link all seven artifact kinds: architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, and test_case via POST /design-artifacts and PUT /requirements/{requirementId}.',
                  'Seven versioned design/test artifacts with traceState = traced and linkedRequirementVersion matching current requirement versions.',
                ],
                [
                  'E · Live RTM & Stale v1 → v2 Refresh',
                  'Business Analyst / Solution Architect / QA Engineer',
                  'Amend settlement timeout requirement (PATCH /requirements/{id} with expectedVersion: 1 → v2). Inspect GET /rtm for stale links, update affected design/test artifacts, and re-link against v2.',
                  'RTM flags stale immediately on v2 mutation; re-linking restores linkedRequirementVersion = 2 and traceState = traced.',
                ],
                [
                  'F · Principal Documentation Compilation & Publish',
                  'Principal Documentation',
                  'Compile bilingual srs_dossier, api_arch_handbook, operations_runbook, and release_manual via POST /api/v1/projects/{projectId}/documentation-publications with Idempotency-Key; review manifest digest and promote draft → published via PATCH /documentation-publications/{publicationId}.',
                  'Versioned DocPublication with sourceManifestSha256, citationCount, language = bilingual, status = published, and inSync = true.',
                ],
                [
                  'G · Red Team PenTest Campaign & RT-002 Retest Closure',
                  'Red Team Penetration Testing',
                  'Execute assessment via POST /security-assessments (e.g., mas_trm_ojk_financial or owasp_asvs_l2) running 6 live control probes; log finding RT-002 via POST /security-findings with OWASP/CWE mapping, verify engineering fix, and transition open → remediated_pending_retest → verified_closed via PATCH /security-findings/{findingId}.',
                  'SecurityAssessment evidenceDigest with probeResults array; RT-002 closed as verified_closed updating posture to hardened.',
                ],
                [
                  'H · Live Orchestrator Quality Gate & UAT Sign-Off',
                  'QA Engineer → UAT Approver',
                  'QA executes POST /test-runs targeting sandbox, staging, or pre_prod_apac with Idempotency-Key to generate an evidenceDigest manifest. Separate UAT Approver records POST /uat-signoffs bound to that exact digest.',
                  'Immutable TestRun gateSummary (evidenceCoveragePct, rtmCoveragePct, staleTraceCount, verdict) and UatSignoff with matching evidenceSnapshotDigest.',
                ],
                [
                  'I · Independent Auditor SHA-256 Chain Verification',
                  'Auditor',
                  'Execute GET /api/v1/audit-events/verify (requires audit:verify) to walk the entire tenant append-only ledger from sequence #1 through docs publish, RT-002 closure, and UAT sign-off.',
                  'AuditVerificationResult returning valid: true and checkedEvents count, confirming no OUT_OF_ORDER, BROKEN_LINK, or HASH_MISMATCH fault.',
                ],
              ],
            },
          },
          {
            heading: 'Pre-Release Governance Gate Checkpoints (v2.4 Cutover)',
            body: 'Before authorizing UAT sign-off for pre_prod_apac cutover, confirm all six conditions inside GET /projects/{projectId}/governance-summary, live RTM, documentation ledger, and security posture:',
            bullets: [
              'Sources: Zero sources in failed ingestion state; regulated Bank Indonesia and MAS reference documents marked legal_hold = true.',
              'Evidence: Zero active requirements in unavailable evidence state; every release-critical requirement carries at least one SHA-256 chunk citation.',
              'Traceability: Zero stale trace links remain in the live RTM after the latest requirement amendment (v1 → v2).',
              'Documentation: Required release dossier (srs_dossier, release_manual, operations_runbook) is published with inSync = true against the current live manifest.',
              'Security: Latest Red Team assessment records zero unmitigated critical/high open findings (RT-002 verified_closed, or formally dispositioned accepted_risk).',
              'Release & Audit: QA TestRun.evidenceDigest equals UatSignoff.evidenceSnapshotDigest under distinct human identities, and Auditor chain verification returns valid: true.',
            ],
          },
        ],
      },
      {
        id: 'roles-permissions',
        number: '04',
        title: 'Multi-Role & Multi-Jobdesk Operating Manual (12 Enterprise Roles / 29 Permissions)',
        summary:
          'Complete 12-role × 29-permission matrix, dedicated deep SOPs for Principal Documentation and Red Team Penetration Testing, and non-negotiable separation-of-duties invariants.',
        targetView: 'docs',
        recommendedRole: 'Principal Documentation',
        sections: [
          {
            heading: 'Complete 12-Role × 29-Permission Matrix',
            body: 'DocTest Forge enforces 12 fixed system roles synced idempotently by seedSystemRoles against ROLE_PERMISSION_MATRIX (packages/identity-access/src/authorization-policy.ts). Unknown roles, unknown permissions, malformed scopes, and cross-tenant resources fail closed. The 11-permission read-only baseline comprises: tenant:read, workspace:read, project:read, source:read, job:read, requirement:read, design:read, execution:read, uat:read, docs:read, and security:read. The remaining 18 privileged permissions are: tenant:manage, workspace:manage, project:create, project:update, project:delete, membership:read, membership:manage, audit:read, audit:verify, session:revoke, source:upload, source:delete, requirement:write, design:write, execution:run, uat:approve, docs:publish, and security:assess (11 + 18 = 29 total).',
            table: {
              headers: ['Role', 'Count', 'Additional Grants Beyond Read-Only (11)', 'Primary Jobdesk & Hard Restrictions'],
              rows: [
                [
                  'Platform Admin',
                  '29 / 29',
                  'All 18 privileged grants (tenant:manage, session:revoke, audit:read, audit:verify, docs:publish, security:assess, plus all workspace/project/membership/source/req/design/execution/uat writes)',
                  'Break-glass tenant administration and session revocation. Avoid reusing the same human account for routine UAT sign-off or independent audits.',
                ],
                [
                  'Project Owner',
                  '26 / 29',
                  'workspace:manage, project:create/update/delete, membership:read/manage, audit:read, source:upload/delete, requirement:write, design:write, execution:run, uat:approve, docs:publish, security:assess',
                  'End-to-end delivery owner. Strictly lacks tenant:manage, session:revoke, and audit:verify—independent cryptographic audit verification stays segregated.',
                ],
                [
                  'Business Analyst',
                  '13 / 29',
                  'requirement:write, design:write',
                  'Authors ISO 29148 requirements, links chunk citations, maintains flows/traceability. Cannot upload/delete sources, publish docs, run Red Team probes, run tests, approve UAT, or read audit logs.',
                ],
                [
                  'Product Manager',
                  '13 / 29',
                  'requirement:write, design:write',
                  'Curates scope, acceptance criteria, and release traceability alignment. Cannot publish documentation dossiers, run tests, assess security, approve UAT, or verify audit logs.',
                ],
                [
                  'Solution Architect',
                  '12 / 29',
                  'design:write',
                  'Maintains architecture, flow, erd_ddl, and api_draft artifacts linked to active requirements. Cannot mutate requirements, publish docs, assess security, run tests, or approve UAT.',
                ],
                [
                  'Developer',
                  '11 / 29',
                  'None (read-only baseline)',
                  'Inspects specs, API drafts, ERD/DDL, RTM, published manuals, security findings, test results, and UAT status without modifying governance records.',
                ],
                [
                  'QA Engineer',
                  '13 / 29',
                  'design:write, execution:run',
                  'Authors test_strategy, test_scenario, and test_case artifacts; executes quality-gate runs. Cannot write requirements, approve UAT, publish dossiers, or run Red Team assessments.',
                ],
                [
                  'UAT Approver',
                  '12 / 29',
                  'uat:approve',
                  'Records approved, changes_requested, or rejected decisions bound to TestRun.evidenceDigest. Cannot execute tests, alter requirements/designs, publish docs, or assess security.',
                ],
                [
                  'Principal Documentation',
                  '12 / 29',
                  'docs:publish',
                  'Compiles and publishes traceable bilingual dossiers (srs_dossier, api_arch_handbook, operations_runbook, release_manual). Cannot alter requirements, design artifacts, tests, security findings, or UAT decisions.',
                ],
                [
                  'Red Team Penetration Testing',
                  '12 / 29',
                  'security:assess',
                  'Executes offensive assessment profiles, runs 6 live control probes, and manages RT-### findings. Cannot modify source specs, requirements, designs, docs, UAT sign-offs, or audit logs.',
                ],
                [
                  'Auditor',
                  '13 / 29',
                  'audit:read, audit:verify',
                  'Independent assurance role: inspects all project, documentation, and security records read-only and executes full SHA-256 hash-chain verification. Zero write permissions.',
                ],
                [
                  'Viewer',
                  '11 / 29',
                  'None (read-only baseline)',
                  'Executive stakeholder or observer with read visibility strictly within granted tenant, workspace, or project scope.',
                ],
              ],
            },
          },
          {
            heading: 'Principal Documentation Operating SOP (docs:read / docs:publish)',
            body: 'The Principal Documentation role owns authoritative release documentation compiled directly from live project state—never disconnected Word files. Each compilation freezes the live project manifest into sourceManifestSha256 and counts grounded SHA-256 citations (citationCount).',
            bullets: [
              'Four Supported Publication Types (docType): srs_dossier (ISO 29148 requirements & evidence citations), api_arch_handbook (architecture, flows, ERD/DDL & API drafts), operations_runbook (deployment, monitoring, probes, Legal Hold & recovery), and release_manual (executive release summary, RTM status, gate verdict & bilingual user notes).',
              'Language Modes: en (International Executive English), id (Formal Enterprise Bahasa Indonesia), or bilingual (side-by-side EN/ID compilation). Maximum compiledMarkdown payload is 100,000 characters with optional executivePreface (max 2,000 characters).',
              'Drift Detection (inSync: true | false): Every read compares the publication’s stored sourceManifestSha256 against the current live project digest. If a requirement, source, design artifact, or test gate changes after compilation, the system flags inSync: false immediately—triggering mandatory recompilation.',
              'Publication Lifecycle (draft → published → superseded): New compilations start as draft, undergo editorial verification, transition to published via PATCH /documentation-publications/{publicationId}, and move to superseded once a newer version replaces them. Principal Documentation cannot alter source requirements or approve UAT.',
            ],
          },
          {
            heading: 'Red Team Penetration Testing Operating SOP (security:read / security:assess)',
            body: 'The Red Team Penetration Testing role conducts continuous adversarial verification inside authorized project scope, mapping probes and findings directly to OWASP categories, CWE identifiers, and optional requirement UUIDs (linkedRequirementId).',
            bullets: [
              'Four Assessment Profiles: owasp_asvs_l2 (application security baseline), multi_tenant_rls_isolation (PostgreSQL 17 FORCE RLS & cross-tenant boundary checks), api_auth_csrf_idempotency (session cookie, HMAC CSRF & Idempotency-Key replay defense), and mas_trm_ojk_financial (financial-sector control checks for regional payment systems).',
              'Six Live Control Probes (probeResults): (1) Tenant isolation & FORCE RLS cross-tenant denial, (2) server-side __Host-doctest_session cookie hardening, (3) timing-safe HMAC X-CSRF-Token validation, (4) Idempotency-Key replay and payload-hash conflict defense, (5) strict CSP / security headers & CORS origin allowlisting, and (6) append-only SHA-256 audit chain integrity & Legal Hold deletion block. Each probe records outcome blocked_attack, attention, or exposed with owaspRef and detail.',
              'Finding Tracking (RT-###): Record findings via POST /security-findings with code (e.g., RT-002), severity (critical, high, medium, low, informational), owaspCategory, cweId, attackVector, remediationPlan, and optional linkedRequirementId.',
              'Finding Lifecycle (open → remediated_pending_retest → verified_closed | accepted_risk): Engineering implements remediation, status moves to remediated_pending_retest, and Red Team independently retests before marking verified_closed (or executive governance records accepted_risk with written justification). Red Team cannot modify source specs or verify audit logs.',
            ],
          },
          {
            heading: 'Mandatory Separation-of-Duties Invariants',
            body: 'Assign memberships at the narrowest effective scope (project → workspace → tenant) and enforce these non-negotiable role boundaries:',
            bullets: [
              'Principal Documentation vs. Specification / Release Authority: Principal Documentation (docs:publish) cannot alter requirements, edit design artifacts, modify security findings, or approve UAT.',
              'Red Team vs. Source / Audit Authority: Red Team Penetration Testing (security:assess) cannot upload/delete source specs, mutate requirements, publish docs, approve UAT, or verify audit logs (audit:verify).',
              'QA Engineer vs. UAT Approver: Assign execution:run and uat:approve to distinct human identities so no tester self-approves a release quality gate.',
              'Project Owner vs. Auditor: Project Owner holds audit:read for diagnostics but lacks audit:verify; Auditor remains strictly read-only on every operational artifact plus independent full-chain verification.',
              'Fail-Closed Scoping: A membership with projectId set and workspaceId = null is invalid and automatically denied; tenant-wide memberships require both workspaceId and projectId to be null.',
            ],
          },
        ],
      },
      {
        id: 'user-guide-troubleshooting',
        number: '05',
        title: 'Operational User Guide & Troubleshooting Playbook',
        summary:
          'Day-to-day triage for optimistic concurrency (409 VERSION_CONFLICT), durable Idempotency-Key retries, 409 LEGAL_HOLD_ACTIVE, RTM/evidence states, documentation drift (inSync: false), and Red Team security posture states.',
        targetView: 'security',
        recommendedRole: 'Red Team Penetration Testing',
        sections: [
          {
            heading: 'Optimistic Concurrency (expectedVersion & HTTP 409 VERSION_CONFLICT)',
            body: 'Requirements and design artifacts carry a monotonically increasing integer version starting at 1. Every PATCH mutation, evidence link/unlink, or trace link/unlink must supply expectedVersion matching the current persisted version. Equal-field no-op updates still run authorization, expectedVersion, and lifecycle checks, leaving version, updatedAt, and mutation audit untouched.',
            bullets: [
              'Concurrent edit collision: the second writer receives HTTP 409 VERSION_CONFLICT deterministically rather than silently overwriting earlier changes.',
              'Recovery procedure: issue GET on the resource, review latest version and fields, merge intentional changes locally, and re-submit with the updated expectedVersion.',
              'Archived records reject field/link mutations with 409 INVALID_TRANSITION (allowed lifecycle: draft ↔ active, draft/active → archived, archived → draft).',
            ],
          },
          {
            heading: 'Durable Idempotency-Key Retries & Legal Hold Safeguards',
            body: 'All retry-safe creation, compilation, assessment, and run mutations require an Idempotency-Key header matching ^[A-Za-z0-9._:-]{8,200}$. Keys are scoped to tenant, actor, operation, and SHA-256 request payload hash so safe network retries never duplicate database records.',
            bullets: [
              'Exact retry (same key + same normalized payload): replays the original 201 response with header idempotent-replayed: true after re-authorizing the caller.',
              'Key reuse with altered payload: returns 409 IDEMPOTENCY_KEY_REUSED—always generate a fresh key whenever request intent changes.',
              'Concurrent duplicate in flight: returns 409 IDEMPOTENCY_IN_PROGRESS—pause briefly and retry safely using the identical key.',
              'Missing or malformed key: returns 422 IDEMPOTENCY_KEY_REQUIRED (projects/sources) or 400 VALIDATION_ERROR (requirements/design/orchestration endpoints).',
              'Legal Hold safeguard: deleting a source flagged legal_hold = true returns HTTP 409 LEGAL_HOLD_ACTIVE; deletion requires explicit authorized release of legal hold first.',
            ],
          },
          {
            heading: 'State Triage Matrix: Evidence, RTM, Documentation Drift & Security Posture',
            body: 'Keep these distinct governance states separate during operational triage and release reviews:',
            table: {
              headers: ['Status Value', 'Domain Layer', 'Exact Meaning', 'Recommended Remediation'],
              rows: [
                [
                  'unlinked',
                  'Requirement evidenceState',
                  'No SHA-256 source chunk citation is currently attached to the requirement.',
                  'Attach one or more source chunks via PUT /requirements/{id}/evidence/{chunkId} (max 100).',
                ],
                [
                  'unavailable',
                  'Requirement evidenceState',
                  'A linked source, version, or chunk reference cannot be resolved or fails digest verification.',
                  'Run GET /sources/{sourceId}/verify; re-upload verified evidence or unlink obsolete references.',
                ],
                [
                  'untraced',
                  'Design / RTM traceState',
                  'Zero trace links connect this requirement to any of the seven design/test artifact kinds.',
                  'Create/link relevant architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, or test_case artifacts.',
                ],
                [
                  'stale',
                  'Design / RTM traceState',
                  'linkedRequirementVersion is older than currentRequirementVersion (e.g., linked at v1 while requirement is now v2).',
                  'Review the requirement delta, update affected artifacts, and re-link against the current version to restore traced.',
                ],
                [
                  'inSync: false',
                  'Principal Documentation',
                  'Stored sourceManifestSha256 no longer matches the live project digest because upstream sources, requirements, designs, or runs changed.',
                  'Recompile a new publication version via POST /documentation-publications, verify, publish it, and mark the old edition superseded.',
                ],
                [
                  'remediation_required',
                  'Red Team security posture',
                  'Open high/medium/low findings or attention-flagged control probes remain unresolved, without an active critical exposure.',
                  'Remediate affected controls, advance findings to remediated_pending_retest, and re-run Red Team assessment to verify closure.',
                ],
                [
                  'critical_exposure',
                  'Red Team security posture',
                  'At least one open critical finding or exposed control probe is active in the project.',
                  'Freeze release promotion immediately, remediate the vulnerable vector, retest until verified_closed (or record executive accepted_risk), and re-run probes.',
                ],
              ],
            },
          },
          {
            heading: 'Session Cookies, CSRF Token Flow & Security Headers',
            body: 'DocTest Forge never stores authentication tokens in browser localStorage or sessionStorage. Authentication uses only the __Host-doctest_session HttpOnly Secure SameSite cookie (proxied by apps/web BFF as doctest_web_session). Read x-csrf-token from GET /api/v1/me and echo it as X-CSRF-Token on every POST, PUT, PATCH, and DELETE; the server checks it via HMAC-SHA256 and timingSafeEqual. Responses enforce Content-Security-Policy (default-src \'none\'; frame-ancestors \'none\'), X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer, Cache-Control: no-store, and Permissions-Policy restrictions.',
          },
        ],
      },
      {
        id: 'governance-matrix',
        number: '06',
        title: 'ISO, OWASP, Global & APAC Governance Control Matrix',
        summary:
          'Traceable mapping of architectural controls to 12 engineering, documentation, security, privacy, and accessibility frameworks—explicitly without claiming certification or legal compliance.',
        targetView: 'audit',
        recommendedRole: 'Auditor',
        sections: [
          {
            heading: 'Alignment Posture Notice',
            body: 'The control matrix below documents how DocTest Forge’s engineering architecture is aligned with selected framework controls without claiming certification or legal compliance. Formal audits, external penetration tests, legal opinions, retention period approvals, and statutory filings remain the responsibility of the operating organization.',
            table: {
              headers: ['Framework / Regulation', 'Control Focus', 'Platform Architectural Alignment (No Certification / Legal Compliance Claim)'],
              rows: [
                [
                  'ISO/IEC/IEEE 29148',
                  'Requirements engineering & lifecycle',
                  'Structured requirement records, draft/active/archived state machine, optimistic versioning, and SHA-256 source chunk citations.',
                ],
                [
                  'ISO/IEC/IEEE 42010',
                  'Architecture description',
                  'Typed architecture, flow, erd_ddl, and api_draft artifacts linked via bidirectional RTM; C4 docs and ADRs 001–010.',
                ],
                [
                  'ISO/IEC/IEEE 29119',
                  'Software testing processes',
                  'Typed test_strategy, test_scenario, and test_case artifacts, deterministic TestRun manifests, evidenceDigest hashing, and separate UAT sign-off.',
                ],
                [
                  'ISO/IEC/IEEE 12207 & 15289',
                  'Lifecycle & information items',
                  'Unified governance summary across intake, requirements, design, documentation, security, testing, UAT, and append-only audit records.',
                ],
                [
                  'ISO/IEC 25010',
                  'System quality characteristics',
                  'Strict Zod boundary validation, deterministic error envelopes, health/readiness probes, idempotent retries, and non-privileged DB execution.',
                ],
                [
                  'ISO/IEC/IEEE 26514 / 26515',
                  'User documentation & agile docs',
                  'Principal Documentation role compiles bilingual srs_dossier, api_arch_handbook, operations_runbook, and release_manual editions with sourceManifestSha256 drift detection (inSync).',
                ],
                [
                  'ISO/IEC 27001 / 27002',
                  'Information security controls',
                  'Zero-trust server sessions, HMAC CSRF protection, 12-role least-privilege RBAC, forced RLS tenant isolation, Red Team control probes, and SHA-256 audit chaining.',
                ],
                [
                  'ISO/IEC 27701',
                  'Privacy information management',
                  'Data classification taxonomy, secret/PII log redaction, Legal Hold override semantics, and coordinated multi-store deletion boundaries.',
                ],
                [
                  'OWASP ASVS v4 L2',
                  'Application security verification',
                  'Hashed server-side session tokens, jose OIDC/SAML validation, timing-safe CSRF, strict CSP/headers, and continuous Red Team assessment profiles with CWE/OWASP findings.',
                ],
                [
                  'WCAG 2.2 AA',
                  'Digital accessibility',
                  'High-contrast Sovereign Daylight palette, semantic headings/tables, keyboard-reachable navigation, and labeled accessible inline SVG diagrams.',
                ],
                [
                  'GDPR',
                  'EU data protection principles',
                  'Tenant-scoped boundaries, purpose-bound audit metadata, explicit open-decision tracking for retention periods, and coordinated deletion design without claiming legal compliance.',
                ],
                [
                  'UU PDP No. 27/2022 (Indonesia)',
                  'Personal data protection law',
                  'Redacting logs, tenant data isolation for Indonesian entities (e.g., PT Nusantara Finansial Digital Tbk), and Legal Hold safeguards aligned with control expectations without claiming legal compliance.',
                ],
              ],
            },
          },
          {
            heading: 'SHA-256 Tamper-Evident Audit Hash Chain Mechanics',
            body: 'Each audit event hashes ten allowlisted fields (tenantId, workspaceId, projectId, actorId, action, targetType, targetId, occurredAt, requestId, metadata) serialized via canonicalJson (sorted object keys, no whitespace, undefined omitted). The digest chains directly from the preceding sequence event hash (empty string for sequence #1). AuditVerifier walks the entire tenant chain page by page and reports OUT_OF_ORDER, BROKEN_LINK, or HASH_MISMATCH on any insertion, deletion, reordering, or payload alteration.',
            svg: HASH_CHAIN_SVG_EN,
          },
        ],
      },
      {
        id: 'api-deployment-reference',
        number: '07',
        title: 'REST API /api/v1 Contract & Deployment Reference',
        summary:
          'Complete /api/v1 endpoint matrix including the 5 new Principal Documentation & Red Team route paths (8 HTTP operations), security headers, curl examples, and live local startup (API :3100, Web BFF :3001).',
        targetView: 'execution',
        recommendedRole: 'Developer',
        sections: [
          {
            heading: 'Complete /api/v1 Endpoint Matrix',
            body: 'All API paths are versioned under /api/v1, use camelCase JSON payloads, return { data, pagination } lists, and render failures via ApiError ({ error: { code, message, details? } }). Routes marked "Contract (OpenAPI)" are defined in packages/contracts/openapi.yaml; "Runtime + Contract" routes are mounted in apps/api/src/common/http-app.ts. POST /api/v1/auth/logout is mounted in http-app.ts for session termination.',
            table: {
              headers: ['Method & Path', 'Permission', 'Headers Required', 'Layer Status'],
              rows: [
                ['GET /api/v1/health · GET /api/v1/ready', 'Public probe', 'None', 'Runtime + Contract'],
                ['GET /api/v1/me', 'Authenticated session', 'Cookie __Host-doctest_session', 'Runtime + Contract (emits x-csrf-token)'],
                ['POST /api/v1/auth/logout', 'Authenticated session', 'Cookie + X-CSRF-Token', 'Runtime (http-app.ts, 204 clears cookie)'],
                ['GET /api/v1/workspaces', 'Authenticated scope', 'Cookie', 'Runtime + Contract'],
                ['GET /api/v1/projects · GET /api/v1/projects/{projectId}', 'project:read', 'Cookie', 'Runtime + Contract'],
                ['POST /api/v1/projects', 'project:create', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Contract'],
                ['GET /api/v1/projects/{projectId}/sources', 'source:read', 'Cookie', 'Runtime + Contract'],
                ['POST /api/v1/projects/{projectId}/sources', 'source:upload', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Contract (25 MiB base64)'],
                ['GET /api/v1/sources/{sourceId}', 'source:read', 'Cookie', 'Runtime + Contract'],
                ['DELETE /api/v1/sources/{sourceId}', 'source:delete', 'Cookie + X-CSRF-Token (opt. Idempotency-Key)', 'Contract (OpenAPI; 409 on Legal Hold)'],
                ['GET /api/v1/sources/{sourceId}/chunks · /verify', 'source:read', 'Cookie', 'Runtime + Contract'],
                ['GET /api/v1/ingestion-jobs/{jobId}', 'job:read', 'Cookie', 'Contract (OpenAPI)'],
                ['GET /api/v1/projects/{projectId}/requirements · GET /api/v1/requirements/{requirementId}', 'requirement:read', 'Cookie', 'Runtime + Contract'],
                ['POST /api/v1/projects/{projectId}/requirements', 'requirement:write', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Contract'],
                ['PATCH /api/v1/requirements/{requirementId}', 'requirement:write', 'Cookie + X-CSRF-Token', 'Runtime + Contract (expectedVersion)'],
                ['PUT / DELETE /api/v1/requirements/{requirementId}/evidence/{chunkId}', 'requirement:write', 'Cookie + X-CSRF-Token', 'Runtime + Contract (body/query expectedVersion)'],
                ['GET /api/v1/projects/{projectId}/design-artifacts · GET /api/v1/design-artifacts/{artifactId}', 'design:read', 'Cookie', 'Runtime + Contract'],
                ['POST /api/v1/projects/{projectId}/design-artifacts', 'design:write', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Contract'],
                ['PATCH /api/v1/design-artifacts/{artifactId}', 'design:write', 'Cookie + X-CSRF-Token', 'Runtime + Contract (expectedVersion)'],
                ['PUT / DELETE /api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'design:write', 'Cookie + X-CSRF-Token', 'Runtime + Contract (body/query expectedVersion)'],
                ['GET /api/v1/projects/{projectId}/rtm', 'design:read', 'Cookie', 'Runtime + Contract'],
                ['GET /api/v1/projects/{projectId}/governance-summary', 'project:read', 'Cookie', 'Contract (OpenAPI; includes docs & security)'],
                ['GET /api/v1/projects/{projectId}/documentation-publications', 'docs:read', 'Cookie', 'Contract (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/documentation-publications', 'docs:publish', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Contract (OpenAPI; compiles manifest SHA-256)'],
                ['PATCH /api/v1/documentation-publications/{publicationId}', 'docs:publish', 'Cookie + X-CSRF-Token', 'Contract (OpenAPI; draft/published/superseded)'],
                ['GET /api/v1/projects/{projectId}/security-assessments', 'security:read', 'Cookie', 'Contract (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/security-assessments', 'security:assess', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Contract (OpenAPI; 4 profiles / 6 probes)'],
                ['GET /api/v1/projects/{projectId}/security-findings', 'security:read', 'Cookie', 'Contract (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/security-findings', 'security:assess', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Contract (OpenAPI; OWASP/CWE RT-###)'],
                ['PATCH /api/v1/security-findings/{findingId}', 'security:assess', 'Cookie + X-CSRF-Token', 'Contract (OpenAPI; finding status & remediation)'],
                ['GET /api/v1/projects/{projectId}/test-runs', 'execution:read', 'Cookie', 'Contract (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/test-runs', 'execution:run', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Contract (OpenAPI)'],
                ['GET /api/v1/projects/{projectId}/uat-signoffs', 'uat:read', 'Cookie', 'Contract (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/uat-signoffs', 'uat:approve', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Contract (OpenAPI)'],
                ['GET /api/v1/audit-events', 'audit:read', 'Cookie', 'Runtime + Contract'],
                ['GET /api/v1/audit-events/verify', 'audit:verify', 'Cookie', 'Runtime + Contract (full-chain walk)'],
              ],
            },
          },
          {
            heading: 'Sample curl Workflows (Session + CSRF + Idempotency-Key)',
            body: 'Replace placeholders with your local session cookie and target project UUID. Read x-csrf-token from GET /api/v1/me before issuing any state-changing request against API :3100:',
            code: `# 1. Read identity & obtain session-bound CSRF token header
curl -i -sS "http://127.0.0.1:3100/api/v1/me" \\
  -H "Cookie: __Host-doctest_session=<SESSION_TOKEN>"

# 2. Compile a bilingual SRS dossier (Principal Documentation · docs:publish)
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<PROJECT_UUID>/documentation-publications" \\
  -H "Cookie: __Host-doctest_session=<DOCS_SESSION_TOKEN>" \\
  -H "X-CSRF-Token: <CSRF_TOKEN_FROM_ME>" \\
  -H "Idempotency-Key: qris-doc-srs-v24-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "docType": "srs_dossier",
    "title": "QRIS Cross-Border v2.4 SRS Dossier",
    "language": "bilingual"
  }'

# 3. Execute a Red Team control-probe campaign (Red Team · security:assess)
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<PROJECT_UUID>/security-assessments" \\
  -H "Cookie: __Host-doctest_session=<REDTEAM_SESSION_TOKEN>" \\
  -H "X-CSRF-Token: <CSRF_TOKEN_FROM_ME>" \\
  -H "Idempotency-Key: qris-sec-mas-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "campaignName": "QRIS v2.4 Pre-Prod Cutover Assessment",
    "profile": "mas_trm_ojk_financial",
    "targetScope": "/api/v1/projects/<PROJECT_UUID>"
  }'

# 4. Verify full tenant audit chain (Auditor · audit:verify)
curl -sS "http://127.0.0.1:3100/api/v1/audit-events/verify?page=1&pageSize=20" \\
  -H "Cookie: __Host-doctest_session=<AUDITOR_SESSION_TOKEN>"`,
          },
          {
            heading: 'Live Local Startup (API :3100 & Web BFF :3001)',
            body: 'Local live execution separates the API server on port 3100 (non-privileged PostgreSQL 17 role doctest_forge_app) from the Web BFF proxy on port 3001 (proxying /api/v1 to API_BASE_URL=http://127.0.0.1:3100). Run scripts/bootstrap-live.mjs to apply migrations, seed 12 system roles / 29 permissions, provision doctest_forge_app, and load enterprise demo data. Bundle deployment artifacts via pnpm bundle (dist/bundles/api.mjs, worker.mjs, web.mjs).',
            code: `# 1. Bootstrap PostgreSQL 17 database, 12 roles / 29 permissions & demo data
node scripts/bootstrap-live.mjs

# 2. Build bundles and start API on :3100
pnpm bundle
DATABASE_URL=postgresql://doctest_forge_app@127.0.0.1:5432/doctest_forge \\
ALLOWED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001 PORT=3100 \\
  node dist/bundles/api.mjs

# 3. Start Web BFF on :3001 pointing to API :3100
API_BASE_URL=http://127.0.0.1:3100 PORT=3001 \\
  node dist/bundles/web.mjs`,
          },
        ],
      },
    ],
  },
  id: {
    title: 'Manual Operasi Korporat DocTest Forge',
    subtitle:
      'Panduan otoritatif tata kelola, tolok ukur ROI konsolidasi alat, pemisahan tugas 12 peran, Principal Documentation, Red Team Penetration Testing, dan operasi API (EN / ID).',
    chapters: [
      {
        id: 'overview-zero-trust',
        number: '01',
        title: 'Ikhtisar Eksekutif & Arsitektur Zero-Trust Berdaulat',
        summary:
          'Prinsip operasi inti ("Tanpa Klaim Tanpa Bukti Kriptografis"), isolasi tiga tenant korporat, PostgreSQL 17 FORCE ROW LEVEL SECURITY, dan rantai hash audit SHA-256 tahan manipulasi.',
        targetView: 'overview',
        recommendedRole: 'Platform Admin',
        sections: [
          {
            heading: 'Prinsip Operasi Inti: Tanpa Klaim Tanpa Bukti Kriptografis',
            body: 'DocTest Forge adalah platform tata kelola pengiriman perangkat lunak berbasis bukti yang dibangun sebagai monolit modular netral-awan. Setiap unggahan sumber, kebutuhan ISO 29148, artefak desain dan uji, tautan Matriks Ketertelusuran Kebutuhan (RTM), dossier Principal Documentation, asesmen keamanan Red Team, manifes gerbang kualitas pengujian, dan persetujuan rilis UAT terikat langsung pada digest SHA-256 imutabel serta rekaman audit append-only per tenant. Status siklus hidup tidak pernah menyiratkan persetujuan secara otomatis, dan pemeriksaan ketersediaan bukti memverifikasi metadata serta referensi digest tanpa menyatakan kebenaran semantik.',
            bullets: [
              'Setiap mutasi wajib membawa cookie sesi hasil resolusi server (__Host-doctest_session), header X-CSRF-Token yang terikat pada sesi, serta Idempotency-Key tahan uji untuk pembuatan, kompilasi, dan eksekusi.',
              'Header identitas, pengenal tenant, atau klaim peran yang dikirim langsung oleh klien diabaikan; otorisasi hanya dievaluasi terhadap keanggotaan sisi server pada 12 peran tetap dan 29 izin kanonis.',
              'Arsitektur dan kontrol diselaraskan dengan standar rekayasa, dokumentasi, aksesibilitas, privasi, dan keamanan internasional tanpa mengklaim sertifikasi maupun kepatuhan hukum.',
            ],
          },
          {
            heading: 'Isolasi Tiga Tenant Korporat & PostgreSQL FORCE ROW LEVEL SECURITY',
            body: 'Lingkungan produksi maupun demonstrasi mempartisi data ke dalam tiga tenant korporat terpisah melalui kunci asing komposit (tenant_id, id) dan PostgreSQL 17 FORCE ROW LEVEL SECURITY. Penangan permintaan berjalan secara ketat di bawah peran basis data non-istimewa (NOSUPERUSER, NOBYPASSRLS) di dalam transaksi yang menetapkan app.tenant_id melalui set_config(..., true). Bahkan pemilik tabel di luar bypass administratif eksplisit tidak dapat membaca baris milik tenant lain.',
            table: {
              headers: ['Tenant Korporat', 'Domain Tata Kelola Utama', 'Kontrol Isolasi'],
              rows: [
                [
                  'PT Nusantara Finansial Digital Tbk',
                  'Rel pembayaran lintas batas, penyelesaian QRIS BI-FAST ↔ PayNow, dan auditabilitas finansial',
                  'UUID tenant, kunci asing komposit, FORCE RLS, kunci penyimpanan berprefiks tenant, rantai audit SHA-256 independen',
                ],
                [
                  'Meridian Sovereign Cloud APAC Pte. Ltd.',
                  'Infrastruktur berdaulat regional, tata kelola kustodi kunci, dan zona pendaratan multi-yurisdiksi',
                  'UUID tenant, kunci asing komposit, FORCE RLS, kunci penyimpanan berprefiks tenant, rantai audit SHA-256 independen',
                ],
                [
                  'AstraMedika Clinical Systems Tbk',
                  'Platform alur kerja klinis, ketertelusuran keselamatan pasien, dan verifikasi rilis rumah sakit',
                  'UUID tenant, kunci asing komposit, FORCE RLS, kunci penyimpanan berprefiks tenant, rantai audit SHA-256 independen',
                ],
              ],
            },
            svg: C4_ARCHITECTURE_SVG_ID,
          },
          {
            heading: 'Fondasi Audit Tahan Manipulasi',
            body: 'Setiap transisi status penting—termasuk perubahan publikasi dokumentasi dan temuan Red Team—menambahkan rekaman ke audit_events di dalam transaksi basis data yang sama dengan mutasi bisnis. Setiap peristiwa menghitung eventHash memakai SHA-256 atas hash peristiwa sebelumnya yang digabungkan dengan JSON kanonis (kunci terurut tanpa spasi), membentuk rantai per tenant yang tidak terputus dan dapat diverifikasi secara independen oleh peran Auditor.',
          },
        ],
      },
      {
        id: 'boardroom-roi-consolidation',
        number: '02',
        title: 'ROI Dewan Direksi, Konsolidasi Alat (11→1) & Tolok Ukur Efisiensi >80% Lintas Peran',
        summary:
          'Tesis eksekutif mengenai bagaimana menggantikan 11+ alat pengiriman terfragmentasi menjadi satu platform berbasis bukti menghasilkan pemodelan rata-rata penurunan waktu siklus 87,3% (>80% pada seluruh 12 peran).',
        targetView: 'overview',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Tesis Eksekutif: Mengonsolidasikan 11+ Alat Warisan ke Satu Bidang Kontrol Berdaulat',
            body: 'Pengiriman perangkat lunak korporat jarang terhambat di penulisan kode semata; hambatan terbesar muncul dari rekonsiliasi manual lintas 11+ alat terpisah: Jira, Confluence, dokumen Word, spreadsheet RTM Excel, TestRail, SwaggerHub, Draw.io, pelacak PDF Burp Suite, antrean Jira SecOps, skrip audit Splunk, dan utas persetujuan email. Mengonsolidasikan seluruh alur kerja tersebut ke satu platform berisolasi PostgreSQL RLS dan bertaut SHA-256 menghilangkan entri ganda, penyimpangan versi, dan ruang perang audit akhir kuartal. Catatan tolok ukur: seluruh persentase efisiensi di bawah ini adalah model tolok ukur korporat ilustratif, bukan klaim ROI pelanggan yang telah diaudit.',
            bullets: [
              'Konsolidasi 11→1: Satu model data otoritatif menghubungkan potongan sumber, kebutuhan ISO 29148, 7 jenis artefak desain/uji, RTM langsung, dossier dokumentasi dwibahasa, probe/temuan Red Team, gerbang uji, persetujuan UAT, dan verifikasi audit.',
              'Rata-rata Tertimbang Sama 87,3% (1.048 / 12 peran): Seluruh 12 peran melampaui ambang pemodelan penurunan waktu siklus >80% (rentang: 83% Product Manager hingga 93% Principal Documentation).',
              'Tiga Penggerak Struktural: (1) Invalidasi tautan otomatis (stale / inSync: false) menggantikan perburuan penyimpangan manual; (2) persetujuan terikat digest menggantikan utas email panjang; (3) rantai SHA-256 berkelanjutan menggantikan perakitan spreadsheet audit akhir kuartal.',
              'Posisi Transparan: Angka ini merupakan model ilustrasi pra-pengadaan untuk kajian bisnis eksekutif dan bukan jaminan hasil maupun imbal hasil pelanggan teraudit.',
            ],
          },
          {
            heading: 'Tabel Konsolidasi Alat & Model Efisiensi 12 Peran',
            body: 'Matriks berikut membandingkan rantai alat warisan yang terfragmentasi terhadap alur terpadu DocTest Forge untuk seluruh 12 peran tetap. Persentase bersifat model tolok ukur korporat ilustratif (bukan klaim ROI pelanggan teraudit).',
            table: {
              headers: [
                'Peran Korporat',
                'Alat Warisan yang Digantikan (Konteks 11→1)',
                'Hambatan Utama yang Dihilangkan',
                'Model Penurunan Waktu Siklus',
              ],
              rows: [
                [
                  'Platform Admin',
                  'Spreadsheet IAM, skrip DB ad-hoc, SOP Confluence, persetujuan tiket email',
                  'Onboarding tenant manual, rekonsiliasi matriks peran, dan pelacakan sesi darurat',
                  '86%',
                ],
                [
                  'Project Owner',
                  'Dasbor Jira, dek status Excel, utas persetujuan email, log rilis Confluence',
                  'Pengejaran status lintas tim dari sumber, RTM, dokumen, keamanan, pengujian, hingga UAT',
                  '84%',
                ],
                [
                  'Business Analyst',
                  'Draf SRS Word, tiket Jira, matriks RTM Excel, catatan tinjauan Confluence',
                  'Salin-tempel sitasi manual dan pelacakan dampak perubahan v1→v2 lintas dokumen',
                  '88%',
                ],
                [
                  'Product Manager',
                  'Epic Jira, roadmap salindia, PRD Confluence, utas email pemangku kepentingan',
                  'Memastikan cakupan lingkup, kesiapan kriteria penerimaan, dan keselarasan artefak sebelum rilis',
                  '83%',
                ],
                [
                  'Solution Architect',
                  'Berkas Draw.io, spesifikasi SwaggerHub, ADR Confluence, pelacak antarmuka Excel',
                  'Menjaga arsitektur, alur, ERD/DDL, dan draf API tetap sinkron dengan revisi kebutuhan',
                  '87%',
                ],
                [
                  'Developer',
                  'Spesifikasi Jira, halaman Confluence usang, ekspor SwaggerHub, PDF regulasi terpisah',
                  'Mencari satu versi otoritatif dan kontrak pengujian di antara repositori serta wiki terpisah',
                  '85%',
                ],
                [
                  'QA Engineer',
                  'Suite TestRail, lembar ketertelusuran Excel, tautan cacat Jira, paket tangkapan layar manual',
                  'Menautkan ulang kasus uji saat kebutuhan berubah dan menyusun manifes bukti gerbang deterministik',
                  '91%',
                ],
                [
                  'UAT Approver',
                  'Utas persetujuan email, lampiran PDF ringkasan uji, lembar tanda tangan Word',
                  'Memverifikasi bahwa lampiran persetujuan benar-benar cocok dengan digest eksekusi uji terbaru',
                  '89%',
                ],
                [
                  'Principal Documentation',
                  'Dossier Word, manual Confluence, spreadsheet terjemahan, binder rilis PDF',
                  'Menyusun ulang buku panduan dwibahasa secara manual dan mendeteksi penyimpangan diam-diam dari spesifikasi',
                  '93%',
                ],
                [
                  'Red Team Penetration Testing',
                  'Pelacak PDF Burp, antrean Jira SecOps, skrip probe terpisah, log uji ulang email',
                  'Merekonsiliasi bukti probe ofensif, temuan CWE/OWASP, tautan kebutuhan, dan penutupan uji ulang',
                  '84%',
                ],
                [
                  'Auditor',
                  'Skrip audit Splunk, log CSV ekspor, arsip email, binder pengambilan sampel manual',
                  'Menyusun ulang rantai bukti kronologis imutabel dari sistem departemen yang terfragmentasi',
                  '92%',
                ],
                [
                  'Viewer',
                  'Paket PDF eksekutif terjadwal, ekspor salindia, portal baca-saja Confluence',
                  'Menunggu analis mengompilasi cuplikan status dari lima alat terpisah',
                  '86%',
                ],
              ],
            },
          },
        ],
      },
      {
        id: 'qris-case-study',
        number: '03',
        title: 'Panduan Studi Kasus A–Z: Penyelesaian Instan QRIS Lintas Batas v2.4 (Tahap A–I)',
        summary:
          'Alur operasional sembilan tahap dari cakupan tenant/peran dan unggahan Legal Hold hingga publikasi Principal Documentation, penutupan uji ulang RT-002 Red Team, persetujuan UAT gerbang kualitas, dan verifikasi rantai SHA-256 Auditor.',
        targetView: 'sources',
        recommendedRole: 'Project Owner',
        sections: [
          {
            heading: 'Konteks Skenario: Penyelesaian Instan BI-FAST ↔ PayNow v2.4',
            body: 'PT Nusantara Finansial Digital Tbk mengeksekusi rilis v2.4 QRIS Lintas Batas yang menghubungkan jaringan BI-FAST Indonesia dengan PayNow Singapura. Tim lintas fungsi menjalankan Tahap A sampai I secara berurutan agar setiap klaim rekayasa, dokumentasi, keamanan, dan rilis terikat pada digest SHA-256 yang dapat diverifikasi.',
            table: {
              headers: ['Tahap', 'Persona yang Disarankan', 'Tindakan Operasional Tepat', 'Keluaran Bukti Teramati'],
              rows: [
                [
                  'A · Cakupan Multi-Tenant & Peran',
                  'Platform Admin / Project Owner',
                  'Pastikan sesi terpetakan ke PT Nusantara Finansial Digital Tbk melalui GET /api/v1/me, verifikasi cakupan workspace dan proyek, serta pisahkan keanggotaan QA Engineer, Principal Documentation, Red Team Penetration Testing, UAT Approver, dan Auditor.',
                  'Cookie __Host-doctest_session, header x-csrf-token, kumpulan 29 izin sisi server, dan visibilitas terbatas pada proyek.',
                ],
                [
                  'B · Ingesti Sumber & Legal Hold',
                  'Project Owner',
                  'Unggah dokumen regulasi PDF, DOCX, Markdown, JSON, CSV, HTML, atau TXT (maks. 25 MiB base64) melalui POST /api/v1/projects/{projectId}/sources dengan Idempotency-Key; tandai edaran Bank Indonesia dan MAS sebagai legal_hold = true lalu verifikasi potongan.',
                  'Digest SHA-256 sumber, chunk terurut via /chunks, hasil uji integritas via /verify, dan penolakan hapus 409 LEGAL_HOLD_ACTIVE.',
                ],
                [
                  'C · Kebutuhan & Sitasi Chunk',
                  'Business Analyst / Product Manager',
                  'Susun kebutuhan atomik ISO 29148 (TTL kunci kurs FX, timeout ISO 20022 pacs.008, idempotensi callback) melalui POST /requirements dan tautkan sitasi chunk via PUT /evidence/{chunkId}.',
                  'Kebutuhan v1 dengan evidenceState = linked, sitasi chunkSha256 (maks. 100 per kebutuhan), dan audit transisi draft→active.',
                ],
                [
                  'D · Studio Desain & Uji 7 Jenis',
                  'Solution Architect / QA Engineer',
                  'Susun dan tautkan ketujuh jenis artefak: architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, dan test_case melalui POST /design-artifacts dan PUT /requirements/{requirementId}.',
                  'Tujuh artefak berversi dengan traceState = traced dan linkedRequirementVersion selaras dengan versi kebutuhan aktif.',
                ],
                [
                  'E · RTM Langsung & Penyegaran v1 → v2',
                  'Business Analyst / Solution Architect / QA Engineer',
                  'Perbarui kebutuhan batas waktu penyelesaian (PATCH /requirements/{id} dengan expectedVersion: 1 → v2). Periksa GET /rtm untuk mendeteksi tautan stale, perbarui artefak terdampak, dan tautkan ulang ke v2.',
                  'RTM langsung menandai stale setelah mutasi v2; penautan ulang memulihkan linkedRequirementVersion = 2 dan traceState = traced.',
                ],
                [
                  'F · Kompilasi & Publikasi Principal Documentation',
                  'Principal Documentation',
                  'Kompilasi srs_dossier, api_arch_handbook, operations_runbook, dan release_manual dwibahasa via POST /api/v1/projects/{projectId}/documentation-publications dengan Idempotency-Key; tinjau digest manifes lalu promosikan draft → published via PATCH /documentation-publications/{publicationId}.',
                  'DocPublication berversi dengan sourceManifestSha256, citationCount, language = bilingual, status = published, dan inSync = true.',
                ],
                [
                  'G · Kampanye Red Team PenTest & Penutupan RT-002',
                  'Red Team Penetration Testing',
                  'Jalankan asesmen via POST /security-assessments (mis. mas_trm_ojk_financial atau owasp_asvs_l2) berisi 6 probe kontrol langsung; catat temuan RT-002 via POST /security-findings bermeta OWASP/CWE, verifikasi perbaikan, dan ubah open → remediated_pending_retest → verified_closed via PATCH /security-findings/{findingId}.',
                  'SecurityAssessment evidenceDigest beserta array probeResults; RT-002 ditutup sebagai verified_closed sehingga posture menjadi hardened.',
                ],
                [
                  'H · Gerbang Kualitas Orkestrator & Persetujuan UAT',
                  'QA Engineer → UAT Approver',
                  'QA menjalankan POST /test-runs pada sandbox, staging, atau pre_prod_apac dengan Idempotency-Key untuk membentuk manifes evidenceDigest. Identitas UAT Approver terpisah mencatat POST /uat-signoffs terikat digest tersebut.',
                  'Ringkasan gateSummary imutabel (evidenceCoveragePct, rtmCoveragePct, staleTraceCount, verdict) dan UatSignoff dengan evidenceSnapshotDigest identik.',
                ],
                [
                  'I · Verifikasi Rantai SHA-256 Independen Auditor',
                  'Auditor',
                  'Jalankan GET /api/v1/audit-events/verify (wajib izin audit:verify) untuk menelusuri seluruh buku besar append-only tenant dari urutan #1 hingga publikasi dokumen, penutupan RT-002, dan persetujuan UAT.',
                  'AuditVerificationResult bernilai valid: true beserta jumlah checkedEvents, memastikan bebas OUT_OF_ORDER, BROKEN_LINK, maupun HASH_MISMATCH.',
                ],
              ],
            },
          },
          {
            heading: 'Titik Periksa Gerbang Tata Kelola Pra-Rilis (Pengalihan v2.4)',
            body: 'Sebelum mengesahkan persetujuan UAT untuk pengalihan pre_prod_apac, konfirmasi keenam syarat berikut pada GET /projects/{projectId}/governance-summary, RTM langsung, buku besar dokumentasi, dan postur keamanan:',
            bullets: [
              'Sumber: Tidak ada sumber berstatus failed pada ingesti; dokumen acuan regulasi Bank Indonesia dan MAS wajib berstatus legal_hold = true.',
              'Bukti: Tidak ada kebutuhan aktif dengan status bukti unavailable; setiap kebutuhan kritis rilis wajib memiliki minimal satu sitasi chunk SHA-256.',
              'Ketertelusuran: Tidak ada tautan stale tersisa di RTM langsung setelah perubahan versi kebutuhan terakhir (v1 → v2).',
              'Dokumentasi: Dossier rilis wajib (srs_dossier, release_manual, operations_runbook) berstatus published dengan inSync = true terhadap manifes aktif.',
              'Keamanan: Asesmen Red Team terbaru menunjukkan nol temuan critical/high terbuka tanpa mitigasi (RT-002 berstatus verified_closed, atau accepted_risk tercatat resmi).',
              'Rilis & Audit: TestRun.evidenceDigest identik dengan UatSignoff.evidenceSnapshotDigest oleh identitas manusia berbeda, dan verifikasi rantai Auditor menghasilkan valid: true.',
            ],
          },
        ],
      },
      {
        id: 'roles-permissions',
        number: '04',
        title: 'Manual Operasi Multi-Peran & Multi-Jobdesk (12 Peran Korporat / 29 Izin)',
        summary:
          'Matriks lengkap 12 peran × 29 izin, SOP mendalam khusus Principal Documentation dan Red Team Penetration Testing, serta aturan wajib pemisahan tugas (separation of duties).',
        targetView: 'docs',
        recommendedRole: 'Principal Documentation',
        sections: [
          {
            heading: 'Matriks Lengkap 12 Peran × 29 Izin Sistem Tetap',
            body: 'DocTest Forge menegakkan 12 peran sistem tetap yang disinkronkan secara idempoten oleh seedSystemRoles terhadap ROLE_PERMISSION_MATRIX (packages/identity-access/src/authorization-policy.ts). Peran tak dikenal, izin tak dikenal, cakupan cacat, dan permintaan lintas tenant ditolak secara tertutup (fail-closed). Basis baca-saja kanonis (11 izin) terdiri atas: tenant:read, workspace:read, project:read, source:read, job:read, requirement:read, design:read, execution:read, uat:read, docs:read, dan security:read. Delapan belas izin tambahan meliputi: tenant:manage, workspace:manage, project:create, project:update, project:delete, membership:read, membership:manage, audit:read, audit:verify, session:revoke, source:upload, source:delete, requirement:write, design:write, execution:run, uat:approve, docs:publish, dan security:assess (11 + 18 = 29 total).',
            table: {
              headers: ['Peran', 'Jumlah', 'Izin Tambahan di Atas Baca-Saja (11)', 'Jobdesk Utama & Batasan Ketat'],
              rows: [
                [
                  'Platform Admin',
                  '29 / 29',
                  'Seluruh 18 izin khusus (tenant:manage, session:revoke, audit:read, audit:verify, docs:publish, security:assess, serta seluruh penulisan workspace/project/membership/source/req/design/execution/uat)',
                  'Administrasi tenant darurat dan pencabutan sesi. Hindari pemakaian ulang akun manusia yang sama untuk UAT rutin maupun audit independen.',
                ],
                [
                  'Project Owner',
                  '26 / 29',
                  'workspace:manage, project:create/update/delete, membership:read/manage, audit:read, source:upload/delete, requirement:write, design:write, execution:run, uat:approve, docs:publish, security:assess',
                  'Pemilik pengiriman menyeluruh. Tidak memiliki tenant:manage, session:revoke, maupun audit:verify sehingga verifikasi audit kriptografis tetap terpisah.',
                ],
                [
                  'Business Analyst',
                  '13 / 29',
                  'requirement:write, design:write',
                  'Menyusun kebutuhan ISO 29148, menautkan sitasi chunk, menjaga alur ketertelusuran. Tidak dapat mengunggah/menghapus sumber, menerbitkan dokumen, menjalankan probe Red Team, menjalankan uji, menyetujui UAT, atau membaca audit.',
                ],
                [
                  'Product Manager',
                  '13 / 29',
                  'requirement:write, design:write',
                  'Menata cakupan produk, kriteria penerimaan, dan keselarasan rilis. Tidak dapat menerbitkan dossier dokumentasi, menjalankan uji, menilai keamanan, menyetujui UAT, atau memverifikasi audit.',
                ],
                [
                  'Solution Architect',
                  '12 / 29',
                  'design:write',
                  'Memelihara artefak architecture, flow, erd_ddl, dan api_draft tertaut ke kebutuhan aktif. Tidak dapat mengubah kebutuhan, menerbitkan dokumen, menilai keamanan, menjalankan uji, atau menyetujui UAT.',
                ],
                [
                  'Developer',
                  '11 / 29',
                  'Tidak ada (basis baca-saja)',
                  'Meninjau spesifikasi, draf API, ERD/DDL, RTM, manual terbitan, temuan keamanan, hasil uji, dan status UAT tanpa mengubah catatan tata kelola.',
                ],
                [
                  'QA Engineer',
                  '13 / 29',
                  'design:write, execution:run',
                  'Menyusun test_strategy, test_scenario, dan test_case serta menjalankan pengujian gerbang kualitas. Tidak dapat menulis kebutuhan, menyetujui UAT, menerbitkan dossier, atau menjalankan asesmen Red Team.',
                ],
                [
                  'UAT Approver',
                  '12 / 29',
                  'uat:approve',
                  'Mencatat keputusan approved, changes_requested, atau rejected yang terikat pada TestRun.evidenceDigest. Tidak dapat menjalankan uji, mengubah kebutuhan/desain, menerbitkan dokumen, atau menilai keamanan.',
                ],
                [
                  'Principal Documentation',
                  '12 / 29',
                  'docs:publish',
                  'Mengompilasi dan menerbitkan dossier dwibahasa tertelusur (srs_dossier, api_arch_handbook, operations_runbook, release_manual). Tidak dapat mengubah kebutuhan, artefak desain, pengujian, temuan keamanan, atau keputusan UAT.',
                ],
                [
                  'Red Team Penetration Testing',
                  '12 / 29',
                  'security:assess',
                  'Menjalankan profil asesmen ofensif, mengeksekusi 6 probe kontrol langsung, dan mengelola temuan RT-###. Tidak dapat memodifikasi dokumen sumber, kebutuhan, desain, publikasi dokumen, UAT, atau log audit.',
                ],
                [
                  'Auditor',
                  '13 / 29',
                  'audit:read, audit:verify',
                  'Peran asurans independen: meninjau seluruh catatan proyek, dokumentasi, dan keamanan secara baca-saja serta menjalankan verifikasi penuh rantai hash SHA-256. Tanpa izin tulis.',
                ],
                [
                  'Viewer',
                  '11 / 29',
                  'Tidak ada (basis baca-saja)',
                  'Pemangku kepentingan eksekutif atau pengamat dengan akses baca terbatas pada cakupan tenant, workspace, atau proyek yang diberikan.',
                ],
              ],
            },
          },
          {
            heading: 'SOP Operasi Principal Documentation (docs:read / docs:publish)',
            body: 'Peran Principal Documentation bertanggung jawab atas dokumentasi rilis otoritatif yang dikompilasi langsung dari status proyek aktif—bukan berkas Word terpisah. Setiap kompilasi membekukan manifes proyek aktif ke dalam sourceManifestSha256 dan menghitung jumlah sitasi SHA-256 (citationCount).',
            bullets: [
              'Empat Jenis Publikasi (docType): srs_dossier (kebutuhan ISO 29148 & sitasi bukti), api_arch_handbook (arsitektur, alur, ERD/DDL & draf API), operations_runbook (penerapan, pemantauan, probe, Legal Hold & pemulihan), serta release_manual (ringkasan rilis eksekutif, status RTM, putusan gerbang & catatan dwibahasa).',
              'Mode Bahasa: en (Inggris Eksekutif Internasional), id (Bahasa Indonesia Formal Korporat), atau bilingual (kompilasi berdampingan EN/ID). Batas maksimum compiledMarkdown adalah 100.000 karakter dengan executivePreface opsional (maks. 2.000 karakter).',
              'Deteksi Penyimpangan (inSync: true | false): Setiap pembacaan membandingkan sourceManifestSha256 tersimpan terhadap digest proyek aktif terkini. Apabila sumber, kebutuhan, artefak desain, atau eksekusi uji berubah pasca-kompilasi, sistem langsung menandai inSync: false sebagai pemicu kompilasi ulang.',
              'Siklus Hidup Publikasi (draft → published → superseded): Kompilasi baru dimulai sebagai draft, melewati tinjauan editorial, dipromosikan ke published via PATCH /documentation-publications/{publicationId}, lalu diubah menjadi superseded saat edisi baru menggantikannya. Principal Documentation tidak dapat mengubah kebutuhan atau menyetujui UAT.',
            ],
          },
          {
            heading: 'SOP Operasi Red Team Penetration Testing (security:read / security:assess)',
            body: 'Peran Red Team Penetration Testing menjalankan verifikasi adversarial berkelanjutan dalam cakupan proyek terotorisasi, memetakan probe dan temuan langsung ke kategori OWASP, pengenal CWE, serta UUID kebutuhan opsional (linkedRequirementId).',
            bullets: [
              'Empat Profil Asesmen: owasp_asvs_l2 (tolok dasar keamanan aplikasi), multi_tenant_rls_isolation (pengujian batas PostgreSQL 17 FORCE RLS & lintas tenant), api_auth_csrf_idempotency (perlindungan cookie sesi, CSRF HMAC & replay Idempotency-Key), dan mas_trm_ojk_financial (pemeriksaan kontrol sektor finansial untuk pembayaran regional).',
              'Enam Probe Kontrol Langsung (probeResults): (1) Isolasi tenant & penolakan lintas tenant FORCE RLS, (2) pengerasan cookie sisi server __Host-doctest_session, (3) validasi HMAC X-CSRF-Token timing-safe, (4) pertahanan replay & konflik hash payload Idempotency-Key, (5) CSP ketat / header keamanan & allowlist origin CORS, serta (6) integritas rantai audit SHA-256 append-only & blokir hapus Legal Hold. Tiap probe menghasilkan outcome blocked_attack, attention, atau exposed beserta owaspRef dan detail.',
              'Pencatatan Temuan (RT-###): Laporkan temuan via POST /security-findings dengan code (mis. RT-002), severity (critical, high, medium, low, informational), owaspCategory, cweId, attackVector, remediationPlan, dan linkedRequirementId opsional.',
              'Siklus Hidup Temuan (open → remediated_pending_retest → verified_closed | accepted_risk): Rekayasa menuntaskan perbaikan, status berpindah ke remediated_pending_retest, lalu Red Team menguji ulang secara independen sebelum menutup ke verified_closed (atau tata kelola eksekutif mencatat accepted_risk secara tertulis). Red Team tidak dapat mengubah dokumen sumber maupun memverifikasi log audit.',
            ],
          },
          {
            heading: 'Invarian Wajib Pemisahan Tugas',
            body: 'Tetapkan keanggotaan pada cakupan paling sempit (proyek → workspace → tenant) dan tegakkan batas peran berikut tanpa kompromi:',
            bullets: [
              'Principal Documentation vs. Wewenang Spesifikasi / Rilis: Principal Documentation (docs:publish) tidak dapat mengubah kebutuhan, menyunting artefak desain, memodifikasi temuan keamanan, maupun menyetujui UAT.',
              'Red Team vs. Wewenang Sumber / Audit: Red Team Penetration Testing (security:assess) tidak dapat mengunggah/menghapus dokumen sumber, mengubah kebutuhan, menerbitkan dokumen, menyetujui UAT, atau menjalankan audit:verify.',
              'QA Engineer vs. UAT Approver: Tetapkan execution:run dan uat:approve pada identitas manusia berbeda agar tidak ada penguji yang menyetujui gerbang rilisnya sendiri.',
              'Project Owner vs. Auditor: Project Owner memiliki audit:read untuk diagnostik namun tidak memiliki audit:verify; Auditor tetap baca-saja atas seluruh artefak operasional ditambah verifikasi rantai penuh.',
              'Cakupan Fail-Closed: Keanggotaan dengan projectId terisi namun workspaceId = null tidak sah dan otomatis ditolak; keanggotaan tingkat tenant mewajibkan keduanya bernilai null.',
            ],
          },
        ],
      },
      {
        id: 'user-guide-troubleshooting',
        number: '05',
        title: 'Panduan Pengguna Operasional & Pemecahan Masalah',
        summary:
          'Triase harian untuk konkurensi optimis (409 VERSION_CONFLICT), percobaan ulang Idempotency-Key tahan uji, 409 LEGAL_HOLD_ACTIVE, status bukti/RTM, penyimpangan dokumen (inSync: false), dan postur keamanan Red Team.',
        targetView: 'security',
        recommendedRole: 'Red Team Penetration Testing',
        sections: [
          {
            heading: 'Konkurensi Optimis (expectedVersion & HTTP 409 VERSION_CONFLICT)',
            body: 'Kebutuhan dan artefak desain memiliki nomor versi bilangan bulat yang naik mulai dari 1. Setiap mutasi PATCH, penautan/pelepasan bukti, atau penautan/pelepasan ketertelusuran wajib menyertakan expectedVersion yang sesuai versi tersimpan saat ini. Pembaruan bernilai sama (no-op) tetap melewati pemeriksaan otorisasi, expectedVersion, dan siklus hidup tanpa mengubah versi, updatedAt, maupun audit mutasi.',
            bullets: [
              'Tabrakan penyuntingan bersamaan: penulis kedua menerima HTTP 409 VERSION_CONFLICT secara deterministik tanpa menimpa perubahan sebelumnya.',
              'Prosedur pemulihan: lakukan GET pada sumber daya, tinjau versi dan isi terbaru, gabungkan perubahan yang disengaja, lalu kirim ulang dengan expectedVersion terkini.',
              'Rekaman berstatus archived menolak mutasi isi maupun tautan dengan 409 INVALID_TRANSITION (transisi sah: draft ↔ active, draft/active → archived, archived → draft).',
            ],
          },
          {
            heading: 'Percobaan Ulang Idempotency-Key & Pengaman Legal Hold',
            body: 'Seluruh mutasi pembuatan, kompilasi, asesmen, dan eksekusi yang aman diulang wajib membawa header Idempotency-Key berpola ^[A-Za-z0-9._:-]{8,200}$. Kunci dikaitkan pada tenant, aktor, operasi, dan hash SHA-256 payload permintaan sehingga percobaan ulang jaringan tidak menggandakan rekaman.',
            bullets: [
              'Percobaan ulang identik (kunci sama + payload kanonis sama): memutar ulang respons 201 awal dengan header idempotent-replayed: true setelah otorisasi ulang.',
              'Penggunaan ulang kunci dengan payload berbeda: mengembalikan 409 IDEMPOTENCY_KEY_REUSED—selalu buat kunci baru saat maksud berubah.',
              'Permintaan duplikat bersamaan yang masih diproses: mengembalikan 409 IDEMPOTENCY_IN_PROGRESS—tunggu sejenak lalu ulangi dengan kunci identik.',
              'Kunci kosong atau tidak valid: mengembalikan 422 IDEMPOTENCY_KEY_REQUIRED (proyek/sumber) atau 400 VALIDATION_ERROR (kebutuhan/desain/orkestrasi).',
              'Pengaman Legal Hold: penghapusan sumber dengan legal_hold = true menghasilkan HTTP 409 LEGAL_HOLD_ACTIVE; penghapusan hanya sah setelah pelepasan penahanan hukum secara resmi.',
            ],
          },
          {
            heading: 'Matriks Triase Status: Bukti, RTM, Penyimpangan Dokumen & Postur Keamanan',
            body: 'Pisahkan makna setiap status tata kelola berikut saat melakukan triase operasional dan tinjauan rilis:',
            table: {
              headers: ['Nilai Status', 'Lapisan Domain', 'Makna Eksak', 'Tindakan Perbaikan'],
              rows: [
                [
                  'unlinked',
                  'evidenceState kebutuhan',
                  'Belum ada sitasi potongan sumber SHA-256 yang tertaut pada kebutuhan.',
                  'Tautkan minimal satu chunk sumber via PUT /requirements/{id}/evidence/{chunkId} (maks. 100).',
                ],
                [
                  'unavailable',
                  'evidenceState kebutuhan',
                  'Referensi sumber, versi, atau chunk tertaut tidak dapat diresolusi atau gagal verifikasi digest.',
                  'Jalankan GET /sources/{sourceId}/verify; unggah ulang bukti terverifikasi atau lepaskan referensi usang.',
                ],
                [
                  'untraced',
                  'traceState desain / RTM',
                  'Tidak ada tautan ketertelusuran antara kebutuhan ini dan ketujuh jenis artefak desain/uji.',
                  'Buat atau tautkan artefak architecture, flow, erd_ddl, api_draft, test_strategy, test_scenario, atau test_case.',
                ],
                [
                  'stale',
                  'traceState desain / RTM',
                  'linkedRequirementVersion lebih lama dari currentRequirementVersion (mis. tertaut di v1 sementara kebutuhan kini v2).',
                  'Tinjau perubahan kebutuhan, perbarui artefak terdampak, lalu tautkan ulang ke versi aktif agar kembali traced.',
                ],
                [
                  'inSync: false',
                  'Principal Documentation',
                  'sourceManifestSha256 tersimpan tidak lagi cocok dengan digest proyek aktif akibat perubahan sumber, kebutuhan, desain, atau hasil uji.',
                  'Kompilasi versi baru via POST /documentation-publications, verifikasi, terbitkan, lalu tandai edisi lama sebagai superseded.',
                ],
                [
                  'remediation_required',
                  'Postur keamanan Red Team',
                  'Terdapat temuan high/medium/low terbuka atau probe berstatus attention tanpa paparan kritis aktif.',
                  'Perbaiki kontrol terdampak, geser temuan ke remediated_pending_retest, lalu jalankan ulang asesmen Red Team untuk memverifikasi penutupan.',
                ],
                [
                  'critical_exposure',
                  'Postur keamanan Red Team',
                  'Minimal satu temuan critical terbuka atau probe kontrol berstatus exposed aktif pada proyek.',
                  'Bekukan promosi rilis segera, remediasi celah, uji ulang hingga verified_closed (atau catat accepted_risk resmi), lalu jalankan ulang probe.',
                ],
              ],
            },
          },
          {
            heading: 'Cookie Sesi, Alur Token CSRF & Header Keamanan',
            body: 'DocTest Forge tidak pernah menyimpan token autentikasi di localStorage maupun sessionStorage peramban. Autentikasi hanya menggunakan cookie __Host-doctest_session (HttpOnly, Secure, SameSite; diproksi oleh BFF apps/web sebagai doctest_web_session). Baca x-csrf-token dari GET /api/v1/me dan kirim kembali sebagai X-CSRF-Token pada setiap POST, PUT, PATCH, serta DELETE; server memvalidasinya dengan HMAC-SHA256 dan timingSafeEqual. Respons menegakkan Content-Security-Policy (default-src \'none\'; frame-ancestors \'none\'), X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer, Cache-Control: no-store, serta pembatasan Permissions-Policy.',
          },
        ],
      },
      {
        id: 'governance-matrix',
        number: '06',
        title: 'Matriks Kontrol Tata Kelola ISO, OWASP, Global & APAC',
        summary:
          'Pemetaan arsitektur kontrol terhadap 12 kerangka rekayasa, dokumentasi, keamanan, privasi, dan aksesibilitas—tanpa mengklaim sertifikasi maupun kepatuhan hukum.',
        targetView: 'audit',
        recommendedRole: 'Auditor',
        sections: [
          {
            heading: 'Pernyataan Posisi Keselarasan',
            body: 'Matriks di bawah ini mendokumentasikan bagaimana arsitektur rekayasa DocTest Forge diselaraskan dengan kontrol kerangka kerja terpilih tanpa mengklaim sertifikasi maupun kepatuhan hukum. Audit formal, uji penetrasi eksternal, opini hukum, persetujuan masa retensi, dan pelaporan regulasi tetap menjadi tanggung jawab organisasi pengoperasi.',
            table: {
              headers: ['Kerangka / Regulasi', 'Fokus Kontrol', 'Keselarasan Arsitektur Platform (Tanpa Klaim Sertifikasi / Kepatuhan Hukum)'],
              rows: [
                [
                  'ISO/IEC/IEEE 29148',
                  'Rekayasa & siklus hidup kebutuhan',
                  'Rekaman kebutuhan terstruktur, mesin status draft/active/archived, pemversian optimis, dan sitasi chunk sumber SHA-256.',
                ],
                [
                  'ISO/IEC/IEEE 42010',
                  'Deskripsi arsitektur',
                  'Artefak bertipe architecture, flow, erd_ddl, dan api_draft terhubung melalui RTM dua arah; dokumen C4 dan ADR 001–010.',
                ],
                [
                  'ISO/IEC/IEEE 29119',
                  'Proses pengujian perangkat lunak',
                  'Artefak bertipe test_strategy, test_scenario, dan test_case, manifes TestRun deterministik, hash evidenceDigest, serta persetujuan UAT terpisah.',
                ],
                [
                  'ISO/IEC/IEEE 12207 & 15289',
                  'Siklus hidup & butir informasi',
                  'Ringkasan tata kelola terpadu lintas ingesti, kebutuhan, desain, dokumentasi, keamanan, pengujian, UAT, dan rekaman audit append-only.',
                ],
                [
                  'ISO/IEC 25010',
                  'Karakteristik kualitas sistem',
                  'Validasi batas Zod ketat, amplop galat deterministik, probe health/readiness, percobaan ulang idempoten, dan eksekusi DB non-istimewa.',
                ],
                [
                  'ISO/IEC/IEEE 26514 / 26515',
                  'Dokumentasi pengguna & dokumentasi agile',
                  'Peran Principal Documentation mengompilasi edisi dwibahasa srs_dossier, api_arch_handbook, operations_runbook, dan release_manual dengan deteksi penyimpangan sourceManifestSha256 (inSync).',
                ],
                [
                  'ISO/IEC 27001 / 27002',
                  'Kontrol keamanan informasi',
                  'Sesi server zero-trust, perlindungan CSRF HMAC, RBAC 12 peran hak minimum, isolasi tenant FORCE RLS, probe kontrol Red Team, dan rantai audit SHA-256.',
                ],
                [
                  'ISO/IEC 27701',
                  'Manajemen informasi privasi',
                  'Taksonomi klasifikasi data, redaksi rahasia/PII pada log, semantik Legal Hold, dan batas penghapusan terkoordinasi lintas penyimpanan.',
                ],
                [
                  'OWASP ASVS v4 L2',
                  'Verifikasi keamanan aplikasi',
                  'Token sesi sisi server ter-hash, validasi OIDC/SAML jose, CSRF timing-safe, header keamanan/CSP ketat, dan profil asesmen Red Team berkelanjutan bermeta CWE/OWASP.',
                ],
                [
                  'WCAG 2.2 AA',
                  'Aksesibilitas digital',
                  'Palet Sovereign Daylight berkontras tinggi, tajuk/tabel semantik, navigasi papan ketik, serta diagram SVG sebaris berlabel aksesibilitas.',
                ],
                [
                  'GDPR',
                  'Prinsip perlindungan data UE',
                  'Batas cakupan tenant, metadata audit sesuai tujuan, pencatatan keputusan terbuka untuk masa retensi, dan desain penghapusan terkoordinasi tanpa mengklaim kepatuhan hukum.',
                ],
                [
                  'UU PDP No. 27/2022 (Indonesia)',
                  'Perlindungan data pribadi nasional',
                  'Redaksi log, isolasi data tenant untuk entitas Indonesia (mis. PT Nusantara Finansial Digital Tbk), dan pengaman Legal Hold yang selaras dengan kontrol perlindungan data tanpa mengklaim kepatuhan hukum.',
                ],
              ],
            },
          },
          {
            heading: 'Mekanisme Rantai Hash Audit SHA-256',
            body: 'Setiap peristiwa audit meng-hash sepuluh bidang terdaftar (tenantId, workspaceId, projectId, actorId, action, targetType, targetId, occurredAt, requestId, metadata) yang diserialisasi lewat canonicalJson (kunci terurut, tanpa spasi, nilai undefined dihilangkan). Digest dirangkai langsung dari hash peristiwa sebelumnya (string kosong untuk urutan #1). AuditVerifier menelusuri seluruh rantai tenant per halaman dan melaporkan OUT_OF_ORDER, BROKEN_LINK, atau HASH_MISMATCH apabila ditemukan penyisipan, penghapusan, perubahan urutan, maupun manipulasi isi.',
            svg: HASH_CHAIN_SVG_ID,
          },
        ],
      },
      {
        id: 'api-deployment-reference',
        number: '07',
        title: 'Referensi Kontrak REST API /api/v1 & Penerapan',
        summary:
          'Matriks endpoint /api/v1 lengkap termasuk 5 jalur rute baru Principal Documentation & Red Team (8 operasi HTTP), header keamanan, contoh curl, dan startup lokal langsung (API :3100, Web BFF :3001).',
        targetView: 'execution',
        recommendedRole: 'Developer',
        sections: [
          {
            heading: 'Matriks Lengkap Endpoint /api/v1',
            body: 'Seluruh jalur API diberi versi di bawah /api/v1, memakai muatan JSON camelCase, mengembalikan daftar { data, pagination }, dan menyajikan kegagalan lewat ApiError ({ error: { code, message, details? } }). Rute bertanda "Kontrak (OpenAPI)" dideklarasikan di packages/contracts/openapi.yaml; rute "Runtime + Kontrak" terpasang di apps/api/src/common/http-app.ts. POST /api/v1/auth/logout terpasang di http-app.ts untuk penghentian sesi.',
            table: {
              headers: ['Metode & Jalur', 'Izin Wajib', 'Header Wajib', 'Status Lapisan'],
              rows: [
                ['GET /api/v1/health · GET /api/v1/ready', 'Probe publik', 'Tidak ada', 'Runtime + Kontrak'],
                ['GET /api/v1/me', 'Sesi terautentikasi', 'Cookie __Host-doctest_session', 'Runtime + Kontrak (mengirim x-csrf-token)'],
                ['POST /api/v1/auth/logout', 'Sesi terautentikasi', 'Cookie + X-CSRF-Token', 'Runtime (http-app.ts, 204 menghapus cookie)'],
                ['GET /api/v1/workspaces', 'Cakupan terautentikasi', 'Cookie', 'Runtime + Kontrak'],
                ['GET /api/v1/projects · GET /api/v1/projects/{projectId}', 'project:read', 'Cookie', 'Runtime + Kontrak'],
                ['POST /api/v1/projects', 'project:create', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Kontrak'],
                ['GET /api/v1/projects/{projectId}/sources', 'source:read', 'Cookie', 'Runtime + Kontrak'],
                ['POST /api/v1/projects/{projectId}/sources', 'source:upload', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Kontrak (base64 maks. 25 MiB)'],
                ['GET /api/v1/sources/{sourceId}', 'source:read', 'Cookie', 'Runtime + Kontrak'],
                ['DELETE /api/v1/sources/{sourceId}', 'source:delete', 'Cookie + X-CSRF-Token (ops. Idempotency-Key)', 'Kontrak (OpenAPI; 409 saat Legal Hold)'],
                ['GET /api/v1/sources/{sourceId}/chunks · /verify', 'source:read', 'Cookie', 'Runtime + Kontrak'],
                ['GET /api/v1/ingestion-jobs/{jobId}', 'job:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['GET /api/v1/projects/{projectId}/requirements · GET /api/v1/requirements/{requirementId}', 'requirement:read', 'Cookie', 'Runtime + Kontrak'],
                ['POST /api/v1/projects/{projectId}/requirements', 'requirement:write', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Kontrak'],
                ['PATCH /api/v1/requirements/{requirementId}', 'requirement:write', 'Cookie + X-CSRF-Token', 'Runtime + Kontrak (expectedVersion)'],
                ['PUT / DELETE /api/v1/requirements/{requirementId}/evidence/{chunkId}', 'requirement:write', 'Cookie + X-CSRF-Token', 'Runtime + Kontrak (body/query expectedVersion)'],
                ['GET /api/v1/projects/{projectId}/design-artifacts · GET /api/v1/design-artifacts/{artifactId}', 'design:read', 'Cookie', 'Runtime + Kontrak'],
                ['POST /api/v1/projects/{projectId}/design-artifacts', 'design:write', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Runtime + Kontrak'],
                ['PATCH /api/v1/design-artifacts/{artifactId}', 'design:write', 'Cookie + X-CSRF-Token', 'Runtime + Kontrak (expectedVersion)'],
                ['PUT / DELETE /api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'design:write', 'Cookie + X-CSRF-Token', 'Runtime + Kontrak (body/query expectedVersion)'],
                ['GET /api/v1/projects/{projectId}/rtm', 'design:read', 'Cookie', 'Runtime + Kontrak'],
                ['GET /api/v1/projects/{projectId}/governance-summary', 'project:read', 'Cookie', 'Kontrak (OpenAPI; memuat docs & security)'],
                ['GET /api/v1/projects/{projectId}/documentation-publications', 'docs:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/documentation-publications', 'docs:publish', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Kontrak (OpenAPI; manifes SHA-256)'],
                ['PATCH /api/v1/documentation-publications/{publicationId}', 'docs:publish', 'Cookie + X-CSRF-Token', 'Kontrak (OpenAPI; draft/published/superseded)'],
                ['GET /api/v1/projects/{projectId}/security-assessments', 'security:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/security-assessments', 'security:assess', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Kontrak (OpenAPI; 4 profil / 6 probe)'],
                ['GET /api/v1/projects/{projectId}/security-findings', 'security:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/security-findings', 'security:assess', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Kontrak (OpenAPI; OWASP/CWE RT-###)'],
                ['PATCH /api/v1/security-findings/{findingId}', 'security:assess', 'Cookie + X-CSRF-Token', 'Kontrak (OpenAPI; status & remediasi)'],
                ['GET /api/v1/projects/{projectId}/test-runs', 'execution:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/test-runs', 'execution:run', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Kontrak (OpenAPI)'],
                ['GET /api/v1/projects/{projectId}/uat-signoffs', 'uat:read', 'Cookie', 'Kontrak (OpenAPI)'],
                ['POST /api/v1/projects/{projectId}/uat-signoffs', 'uat:approve', 'Cookie + X-CSRF-Token + Idempotency-Key', 'Kontrak (OpenAPI)'],
                ['GET /api/v1/audit-events', 'audit:read', 'Cookie', 'Runtime + Kontrak'],
                ['GET /api/v1/audit-events/verify', 'audit:verify', 'Cookie', 'Runtime + Kontrak (penelusuran penuh)'],
              ],
            },
          },
          {
            heading: 'Contoh Alur curl (Sesi + CSRF + Idempotency-Key)',
            body: 'Ganti placeholder dengan cookie sesi lokal dan UUID proyek tujuan. Baca nilai x-csrf-token dari GET /api/v1/me sebelum mengirim mutasi ke API :3100:',
            code: `# 1. Baca identitas & ambil token CSRF yang terikat pada sesi
curl -i -sS "http://127.0.0.1:3100/api/v1/me" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI>"

# 2. Kompilasi dossier SRS dwibahasa (Principal Documentation · docs:publish)
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<UUID_PROYEK>/documentation-publications" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI_DOCS>" \\
  -H "X-CSRF-Token: <TOKEN_CSRF_DARI_ME>" \\
  -H "Idempotency-Key: qris-doc-srs-v24-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "docType": "srs_dossier",
    "title": "Dossier SRS QRIS Lintas Batas v2.4",
    "language": "bilingual"
  }'

# 3. Jalankan kampanye probe kontrol Red Team (Red Team · security:assess)
curl -sS -X POST "http://127.0.0.1:3100/api/v1/projects/<UUID_PROYEK>/security-assessments" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI_REDTEAM>" \\
  -H "X-CSRF-Token: <TOKEN_CSRF_DARI_ME>" \\
  -H "Idempotency-Key: qris-sec-mas-0001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "campaignName": "Asesmen Pra-Produksi QRIS v2.4",
    "profile": "mas_trm_ojk_financial",
    "targetScope": "/api/v1/projects/<UUID_PROYEK>"
  }'

# 4. Verifikasi penuh rantai audit tenant (Auditor · audit:verify)
curl -sS "http://127.0.0.1:3100/api/v1/audit-events/verify?page=1&pageSize=20" \\
  -H "Cookie: __Host-doctest_session=<TOKEN_SESI_AUDITOR>"`,
          },
          {
            heading: 'Startup Lokal Langsung (API :3100 & Web BFF :3001)',
            body: 'Eksekusi lokal memisahkan server API di port 3100 (peran PostgreSQL 17 non-istimewa doctest_forge_app) dari proksi Web BFF di port 3001 (meneruskan /api/v1 ke API_BASE_URL=http://127.0.0.1:3100). Jalankan scripts/bootstrap-live.mjs untuk menerapkan migrasi, menyemai 12 peran sistem / 29 izin, menyediakan doctest_forge_app, dan memuat data demo korporat. Bundel penerapan dibuat lewat pnpm bundle (dist/bundles/api.mjs, worker.mjs, web.mjs).',
            code: `# 1. Bootstrap basis data PostgreSQL 17, 12 peran / 29 izin & data demo
node scripts/bootstrap-live.mjs

# 2. Bangun bundel dan jalankan API pada :3100
pnpm bundle
DATABASE_URL=postgresql://doctest_forge_app@127.0.0.1:5432/doctest_forge \\
ALLOWED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001 PORT=3100 \\
  node dist/bundles/api.mjs

# 3. Jalankan Web BFF pada :3001 yang mengarah ke API :3100
API_BASE_URL=http://127.0.0.1:3100 PORT=3001 \\
  node dist/bundles/web.mjs`,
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
