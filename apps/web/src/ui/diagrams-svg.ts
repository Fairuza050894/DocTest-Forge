/**
 * Pure TypeScript, zero-dependency, theme-aware SVG diagram generators and
 * client-side JS helpers (DDL -> ERD parser, Datadog-style APM charts, sparklines,
 * and standalone SVG exporter). Compatible with lib: ["ES2022"].
 */

const SHARED_SVG_DEFS = `<defs>
  <marker id="dtf-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
    <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent, #0F3D7A)"/>
  </marker>
  <marker id="dtf-arr-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--text-muted, #667085)"/>
  </marker>
  <marker id="dtf-arr-ok" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--ok-bar, #12B76A)"/>
  </marker>
  <marker id="dtf-arr-gold" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--gold, #9A6F1B)"/>
  </marker>
</defs>`;

/**
 * C4 Context & Container architecture SVG showing Enterprise Roles,
 * DocTest Forge Sovereign Control Plane containers, PostgreSQL 17 Forced RLS,
 * and SSRF-guarded Authorized Sandbox target.
 */
export function renderC4DiagramSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 450" class="dtf-diagram-svg" role="img" aria-label="C4 Context and Container Architecture Diagram">
${SHARED_SVG_DEFS}
<rect x="0" y="0" width="1000" height="450" rx="6" fill="var(--bg-canvas, #F6F7F9)"/>

<!-- Subtle title strip -->
<text x="24" y="28" font-family="Inter, -apple-system, sans-serif" font-size="13" font-weight="700" fill="var(--text-primary, #0B1220)">DocTest Forge · C4 Context &amp; Container Architecture</text>
<text x="24" y="45" font-family="JetBrains Mono, monospace" font-size="10.5" fill="var(--text-muted, #667085)">Sovereign Multi-Tenant Boundary · TLS 1.3 · PostgreSQL 17 FORCE RLS · Zero External CDN</text>

<!-- Enterprise Actors Column -->
<rect x="20" y="64" width="186" height="360" rx="6" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border, #E2E6ED)" stroke-dasharray="4 3"/>
<text x="34" y="84" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600" fill="var(--text-muted, #667085)">ENTERPRISE ACTORS</text>

<g transform="translate(34, 98)">
  <rect width="158" height="66" rx="5" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border-strong, #CBD2DC)"/>
  <rect width="4" height="66" rx="2" fill="var(--accent, #0F3D7A)"/>
  <text x="14" y="23" font-family="Inter, sans-serif" font-size="11.5" font-weight="650" fill="var(--text-primary, #0B1220)">Product &amp; BA</text>
  <text x="14" y="39" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">Owner · BA · PM</text>
  <text x="14" y="54" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--accent, #0F3D7A)">Sources · Requirements</text>
</g>
<g transform="translate(34, 178)">
  <rect width="158" height="66" rx="5" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border-strong, #CBD2DC)"/>
  <rect width="4" height="66" rx="2" fill="var(--accent-bright, #175CD3)"/>
  <text x="14" y="23" font-family="Inter, sans-serif" font-size="11.5" font-weight="650" fill="var(--text-primary, #0B1220)">Architect &amp; QA</text>
  <text x="14" y="39" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">Architect · Dev · QA</text>
  <text x="14" y="54" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--accent-bright, #175CD3)">C4/ERD · RTM · QA Studio</text>
</g>
<g transform="translate(34, 258)">
  <rect width="158" height="66" rx="5" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border-strong, #CBD2DC)"/>
  <rect width="4" height="66" rx="2" fill="var(--err-bar, #D92D20)"/>
  <text x="14" y="23" font-family="Inter, sans-serif" font-size="11.5" font-weight="650" fill="var(--text-primary, #0B1220)">Red Team &amp; Auditor</text>
  <text x="14" y="39" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">PenTest · SecOps · Audit</text>
  <text x="14" y="54" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--err-text, #B42318)">STRIDE · CVSS · Hash Chain</text>
</g>
<g transform="translate(34, 338)">
  <rect width="158" height="66" rx="5" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border-strong, #CBD2DC)"/>
  <rect width="4" height="66" rx="2" fill="var(--gold, #9A6F1B)"/>
  <text x="14" y="23" font-family="Inter, sans-serif" font-size="11.5" font-weight="650" fill="var(--text-primary, #0B1220)">Executive &amp; UAT</text>
  <text x="14" y="39" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">Admin · UAT · Principal Docs</text>
  <text x="14" y="54" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--gold, #9A6F1B)">PDF Dossiers · Sign-Off</text>
</g>

<!-- Platform Trust Boundary -->
<rect x="252" y="64" width="466" height="360" rx="6" fill="var(--bg-surface, #FFFFFF)" stroke="var(--accent, #0F3D7A)" stroke-width="1.5" stroke-dasharray="6 3"/>
<rect x="266" y="54" width="268" height="20" rx="3" fill="var(--accent, #0F3D7A)"/>
<text x="276" y="68" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#FFFFFF">TRUST BOUNDARY · DOCTEST FORGE PLATFORM</text>

<!-- Web BFF -->
<g transform="translate(274, 96)">
  <rect width="194" height="92" rx="5" fill="var(--accent-soft, #EFF4FF)" stroke="var(--accent-border, #B2CCFF)" stroke-width="1.2"/>
  <text x="14" y="22" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="var(--accent, #0F3D7A)">Web BFF Server</text>
  <text x="14" y="37" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--text-secondary, #475467)">Node HTTP · :3001</text>
  <text x="14" y="55" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• Strict CSP &amp; Security Headers</text>
  <text x="14" y="70" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• doctest_web_session Rewrite</text>
  <text x="14" y="83" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• Binary PDF Stream Pass-through</text>
</g>

<!-- API Gateway -->
<g transform="translate(502, 96)">
  <rect width="194" height="92" rx="5" fill="var(--accent-soft, #EFF4FF)" stroke="var(--accent-border, #B2CCFF)" stroke-width="1.2"/>
  <text x="14" y="22" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="var(--accent, #0F3D7A)">API Gateway</text>
  <text x="14" y="37" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--text-secondary, #475467)">REST /api/v1 · :3100</text>
  <text x="14" y="55" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• __Host-doctest_session HMAC</text>
  <text x="14" y="70" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• CSRF &amp; Idempotency Store</text>
  <text x="14" y="83" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• Zod Strict Contract Filter</text>
</g>

<!-- Governance Engine -->
<g transform="translate(274, 218)">
  <rect width="422" height="82" rx="5" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border-strong, #CBD2DC)" stroke-width="1.2"/>
  <rect width="422" height="4" rx="2" fill="var(--accent, #0F3D7A)"/>
  <text x="14" y="25" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="var(--text-primary, #0B1220)">Core Governance &amp; Assurance Engine</text>
  <text x="14" y="42" font-family="JetBrains Mono, monospace" font-size="8.7" fill="var(--text-secondary, #475467)">12-Role × 29-Perm RBAC · SHA-256 Intake · Live RTM · 12-Probe STRIDE/CVSS</text>
  <rect x="14" y="53" width="122" height="20" rx="3" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border, #E2E6ED)"/>
  <text x="23" y="66" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--text-primary, #0B1220)">QA Behavior Studio</text>
  <rect x="146" y="53" width="126" height="20" rx="3" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border, #E2E6ED)"/>
  <text x="155" y="66" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--text-primary, #0B1220)">Brownfield SSRF Guard</text>
  <rect x="282" y="53" width="126" height="20" rx="3" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border, #E2E6ED)"/>
  <text x="292" y="66" font-family="JetBrains Mono, monospace" font-size="9.2" fill="var(--text-primary, #0B1220)">SHA-256 Audit Chain</text>
</g>

<!-- PDF Engine -->
<g transform="translate(274, 326)">
  <rect width="198" height="78" rx="5" fill="var(--gold-soft, #FDF8EC)" stroke="var(--gold-border, #E8D2A2)" stroke-width="1.2"/>
  <text x="14" y="24" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="var(--gold, #9A6F1B)">Native PDF Engine</text>
  <text x="14" y="40" font-family="JetBrains Mono, monospace" font-size="9.3" fill="var(--text-secondary, #475467)">application/pdf</text>
  <text x="14" y="56" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">Executive Boardroom Report</text>
  <text x="14" y="69" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">Traceable Dossier Publications</text>
</g>

<!-- APM Collector -->
<g transform="translate(498, 326)">
  <rect width="198" height="78" rx="5" fill="var(--ok-bg, #ECFDF3)" stroke="var(--ok-border, #ABEFC6)" stroke-width="1.2"/>
  <text x="14" y="24" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="var(--ok-text, #067647)">APM Telemetry Collector</text>
  <text x="14" y="40" font-family="JetBrains Mono, monospace" font-size="9.3" fill="var(--text-secondary, #475467)">Golden Signals · 24 Intervals</text>
  <text x="14" y="56" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">RPS · Error % · p50 / p95 / p99</text>
  <text x="14" y="69" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">Incident → QA Regression Loop</text>
</g>

<!-- Right Data & External Column -->
<g transform="translate(766, 96)">
  <rect width="212" height="176" rx="6" fill="var(--bg-surface, #FFFFFF)" stroke="var(--ok-bar, #12B76A)" stroke-width="1.5"/>
  <rect width="212" height="28" rx="5" fill="var(--ok-bg, #ECFDF3)"/>
  <text x="14" y="18" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="var(--ok-text, #067647)">PostgreSQL 17 (FORCE RLS)</text>
  <text x="14" y="48" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--text-primary, #0B1220)">SET LOCAL app.tenant_id</text>
  <text x="14" y="66" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• 15 Tenant-Scoped Tables</text>
  <text x="14" y="83" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• Append-Only audit_events</text>
  <text x="14" y="100" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• QA Journeys &amp; Brownfield</text>
  <text x="14" y="117" font-family="Inter, sans-serif" font-size="10" fill="var(--text-secondary, #475467)">• Telemetry Services &amp; Incidents</text>
  <rect x="14" y="132" width="184" height="28" rx="4" fill="var(--bg-subtle, #F0F2F5)" stroke="var(--border, #E2E6ED)"/>
  <text x="24" y="150" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--ok-text, #067647)">0 Cross-Tenant Row Leakage</text>
</g>

<g transform="translate(766, 304)">
  <rect width="212" height="100" rx="6" fill="var(--bg-surface, #FFFFFF)" stroke="var(--warn-bar, #D97706)" stroke-width="1.3" stroke-dasharray="5 3"/>
  <rect width="212" height="26" rx="5" fill="var(--warn-bg, #FFFAEB)"/>
  <text x="14" y="17" font-family="Inter, sans-serif" font-size="11.2" font-weight="700" fill="var(--warn-text, #B54708)">Authorized Sandbox Target</text>
  <text x="14" y="45" font-family="JetBrains Mono, monospace" font-size="9.3" fill="var(--text-secondary, #475467)">127.0.0.1:3001 / Written Consent</text>
  <text x="14" y="63" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">• Strict SSRF Blocklist (No IMDS)</text>
  <text x="14" y="79" font-family="Inter, sans-serif" font-size="9.8" fill="var(--text-secondary, #475467)">• Safe GET Header Inspection Only</text>
</g>

<!-- Connectors -->
<line x1="206" y1="142" x2="272" y2="142" stroke="var(--accent, #0F3D7A)" stroke-width="1.5" marker-end="url(#dtf-arr)"/>
<text x="212" y="135" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--accent, #0F3D7A)">HTTPS</text>

<line x1="468" y1="142" x2="500" y2="142" stroke="var(--accent, #0F3D7A)" stroke-width="1.5" marker-end="url(#dtf-arr)"/>
<text x="470" y="133" font-family="JetBrains Mono, monospace" font-size="8.2" fill="var(--text-muted, #667085)">BFF</text>

<line x1="599" y1="188" x2="599" y2="216" stroke="var(--accent, #0F3D7A)" stroke-width="1.4" marker-end="url(#dtf-arr)"/>
<line x1="373" y1="300" x2="373" y2="324" stroke="var(--gold, #9A6F1B)" stroke-width="1.4" marker-end="url(#dtf-arr-gold)"/>
<line x1="597" y1="300" x2="597" y2="324" stroke="var(--ok-bar, #12B76A)" stroke-width="1.4" marker-end="url(#dtf-arr-ok)"/>

<line x1="696" y1="242" x2="764" y2="194" stroke="var(--ok-bar, #12B76A)" stroke-width="1.5" marker-end="url(#dtf-arr-ok)"/>
<rect x="703" y="191" width="54" height="15" rx="2" fill="var(--bg-canvas, #F6F7F9)"/>
<text x="730" y="201" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="600" fill="var(--ok-text, #067647)">RLS SQL</text>

<line x1="696" y1="365" x2="764" y2="245" stroke="var(--ok-bar, #12B76A)" stroke-width="1.2" stroke-dasharray="3 2" marker-end="url(#dtf-arr-ok)"/>

<line x1="696" y1="276" x2="764" y2="342" stroke="var(--warn-bar, #D97706)" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#dtf-arr-muted)"/>
<rect x="702" y="317" width="60" height="14" rx="2" fill="var(--bg-canvas, #F6F7F9)"/>
<text x="732" y="327" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.6" font-weight="600" fill="var(--warn-text, #B54708)">CDP / GET</text>
<text x="719" y="330" font-family="JetBrains Mono, monospace" font-size="8.2" fill="var(--warn-text, #B54708)">GET</text>
</svg>`;
}

interface ErdTableSpec {
  name: string;
  col: number;
  row: number;
  rls: boolean;
  fields: readonly string[];
}

const PG17_ERD_TABLES: readonly ErdTableSpec[] = [
  // Row 0: Identity & Scope
  { name: 'tenants', col: 0, row: 0, rls: false, fields: ['PK id (uuid)', 'UQ slug (text)', '   name, region', '   industry'] },
  { name: 'users', col: 1, row: 0, rls: true, fields: ['PK id (uuid)', 'FK tenant_id', 'UQ email', '   display_name'] },
  { name: 'workspaces', col: 2, row: 0, rls: true, fields: ['PK id (uuid)', 'FK tenant_id', 'UQ slug', '   name'] },
  { name: 'projects', col: 3, row: 0, rls: true, fields: ['PK id (uuid)', 'FK tenant_id', 'FK workspace_id', '   name'] },
  { name: 'audit_events', col: 4, row: 0, rls: true, fields: ['PK id (uuid)', 'FK tenant_id', 'UQ sequence', '   prev → event_hash'] },
  // Row 1: Governance & Execution
  { name: 'requirements', col: 0, row: 1, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   version (int)', '   state, evidence'] },
  { name: 'design_artifacts', col: 1, row: 1, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   kind, version', '   body, trace_state'] },
  { name: 'trace_links', col: 2, row: 1, rls: true, fields: ['PK id (uuid)', 'FK artifact_id', 'FK requirement_id', '   linked_req_ver'] },
  { name: 'test_runs', col: 3, row: 1, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   environment', '   evidence_digest'] },
  { name: 'uat_signoffs', col: 4, row: 1, rls: true, fields: ['PK id (uuid)', 'FK test_run_id', '   release_tag', '   decision, digest'] },
  // Row 2: Enterprise V2 Assurance & APM
  { name: 'security_assessments', col: 0, row: 2, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   profile, posture', '   probe_results[]'] },
  { name: 'qa_automation_journeys', col: 1, row: 2, rls: true, fields: ['PK id (uuid)', 'FK project_id', 'FK linked_req_id', '   steps[], spec_ts'] },
  { name: 'brownfield_discoveries', col: 2, row: 2, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   auth_mode', '   routes[], score'] },
  { name: 'telemetry_services', col: 3, row: 2, rls: true, fields: ['PK id (uuid)', 'FK project_id', '   service_key', '   rps, p95, avail'] },
  { name: 'telemetry_incidents', col: 4, row: 2, rls: true, fields: ['PK id (uuid)', 'FK service_id', 'FK linked_req_id', '   severity, trace_id'] },
];

const PG17_EDGES: readonly (readonly [string, string])[] = [
  ['tenants', 'users'],
  ['tenants', 'workspaces'],
  ['workspaces', 'projects'],
  ['tenants', 'audit_events'],
  ['projects', 'requirements'],
  ['projects', 'design_artifacts'],
  ['design_artifacts', 'trace_links'],
  ['requirements', 'trace_links'],
  ['projects', 'test_runs'],
  ['test_runs', 'uat_signoffs'],
  ['projects', 'security_assessments'],
  ['projects', 'qa_automation_journeys'],
  ['projects', 'brownfield_discoveries'],
  ['projects', 'telemetry_services'],
  ['telemetry_services', 'telemetry_incidents'],
];

/**
 * Full 15-table PostgreSQL 17 Schema ERD with PK/FK/RLS badges.
 */
export function renderPostgresErdSvg(): string {
  const boxW = 192;
  const boxH = 122;
  const gapX = 22;
  const gapY = 44;
  const padX = 24;
  const padY = 66;
  const pos = new Map<string, { x: number; y: number }>();
  for (const tbl of PG17_ERD_TABLES) {
    pos.set(tbl.name, {
      x: padX + tbl.col * (boxW + gapX),
      y: padY + tbl.row * (boxH + gapY),
    });
  }

  const edgeSvg = PG17_EDGES.map(([from, to]) => {
    const a = pos.get(from);
    const b = pos.get(to);
    if (!a || !b) return '';
    if (a.y === b.y) {
      const startX = a.x + boxW;
      const startY = a.y + 40;
      const endX = b.x;
      const endY = b.y + 40;
      const midX = (startX + endX) / 2;
      if (Math.abs(b.x - a.x) > boxW + gapX + 5) {
        const arcY = a.y - 12;
        return `<path d="M ${a.x + boxW / 2} ${a.y} V ${arcY} H ${b.x + boxW / 2} V ${b.y}" fill="none" stroke="var(--accent-border, #B2CCFF)" stroke-width="1.2" stroke-dasharray="3 2" marker-end="url(#dtf-arr-muted)"/>`;
      }
      return `<path d="M ${startX} ${startY} H ${midX} V ${endY} H ${endX}" fill="none" stroke="var(--accent, #0F3D7A)" stroke-width="1.25" marker-end="url(#dtf-arr)"/>`;
    }
    const startX = a.x + boxW / 2;
    const startY = a.y + boxH;
    const endX = b.x + boxW / 2;
    const endY = b.y;
    const midY = startY + (endY - startY) / 2;
    if (Math.abs(b.y - a.y) > boxH + gapY + 5) {
      // Cross-row project edge routed cleanly along horizontal corridor
      return `<path d="M ${a.x + boxW - 22} ${startY} V ${a.y + boxH + 16} H ${b.x + 18} V ${endY}" fill="none" stroke="var(--border-strong, #CBD2DC)" stroke-width="1" stroke-dasharray="2 2" opacity="0.72" marker-end="url(#dtf-arr-muted)"/>`;
    }
    return `<path d="M ${startX} ${startY} V ${midY} H ${endX} V ${endY}" fill="none" stroke="var(--accent-bright, #175CD3)" stroke-width="1.25" marker-end="url(#dtf-arr)"/>`;
  }).join('');

  const tablesSvg = PG17_ERD_TABLES.map((tbl) => {
    const p = pos.get(tbl.name)!;
    const rlsBadge = tbl.rls
      ? `<rect x="${boxW - 38}" y="6" width="31" height="15" rx="2.5" fill="var(--gold-soft, #FDF8EC)" stroke="var(--gold-border, #E8D2A2)" stroke-width="0.9"/><text x="${boxW - 22.5}" y="17" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="700" fill="var(--gold, #9A6F1B)">RLS</text>`
      : `<rect x="${boxW - 44}" y="6" width="37" height="15" rx="2.5" fill="var(--slate-bg, #F2F4F7)" stroke="var(--slate-border, #D0D5DD)" stroke-width="0.9"/><text x="${boxW - 25.5}" y="17" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="600" fill="var(--slate-text, #344054)">ROOT</text>`;
    const fieldsSvg = tbl.fields
      .map((line, i) => {
        const y = 46 + i * 19;
        const prefix = line.slice(0, 2);
        const rest = line.slice(2).trim();
        const badgeFill =
          prefix === 'PK'
            ? 'var(--accent-soft, #EFF4FF)'
            : prefix === 'FK'
              ? 'var(--ok-bg, #ECFDF3)'
              : prefix === 'UQ'
                ? 'var(--info-bg, #EFF8FF)'
                : '';
        const badgeColor =
          prefix === 'PK'
            ? 'var(--accent, #0F3D7A)'
            : prefix === 'FK'
              ? 'var(--ok-text, #067647)'
              : prefix === 'UQ'
                ? 'var(--info-text, #175CD3)'
                : 'var(--text-muted, #667085)';
        const tag = badgeFill
          ? `<rect x="8" y="${y - 10}" width="22" height="13" rx="2" fill="${badgeFill}"/><text x="19" y="${y}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.8" font-weight="700" fill="${badgeColor}">${prefix}</text>`
          : '';
        return `${tag}<text x="${badgeFill ? 36 : 12}" y="${y}" font-family="JetBrains Mono, monospace" font-size="9.5" fill="var(--text-primary, #0B1220)">${rest.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
      })
      .join('');
    return `<g transform="translate(${p.x}, ${p.y})">
  <rect width="${boxW}" height="${boxH}" rx="5" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border-strong, #CBD2DC)" stroke-width="1.15"/>
  <path d="M 0 5 A 5 5 0 0 1 5 0 H ${boxW - 5} A 5 5 0 0 1 ${boxW} 5 V 27 H 0 Z" fill="var(--bg-subtle, #F0F2F5)"/>
  <line x1="0" y1="27" x2="${boxW}" y2="27" stroke="var(--border, #E2E6ED)" stroke-width="1"/>
  <text x="10" y="17.5" font-family="JetBrains Mono, monospace" font-size="9.6" font-weight="700" fill="var(--text-primary, #0B1220)">${tbl.name}</text>
  ${rlsBadge}
  ${fieldsSvg}
</g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1096 558" class="dtf-diagram-svg" role="img" aria-label="PostgreSQL 17 Multi-Tenant ERD">
${SHARED_SVG_DEFS}
<rect x="0" y="0" width="1096" height="558" rx="6" fill="var(--bg-canvas, #F6F7F9)"/>
<text x="24" y="27" font-family="Inter, -apple-system, sans-serif" font-size="13" font-weight="700" fill="var(--text-primary, #0B1220)">PostgreSQL 17 Entity-Relationship Diagram (15 Core &amp; Enterprise V2 Tables)</text>
<text x="24" y="43" font-family="JetBrains Mono, monospace" font-size="10.2" fill="var(--text-muted, #667085)">PK = Primary Key · FK = Foreign Key · UQ = Unique · RLS = FORCE ROW LEVEL SECURITY (tenant_id = current_setting)</text>
<g transform="translate(808, 16)">
  <rect width="74" height="19" rx="3" fill="var(--accent-soft, #EFF4FF)" stroke="var(--accent-border, #B2CCFF)"/>
  <text x="37" y="13" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" fill="var(--accent, #0F3D7A)">15 Tables</text>
  <rect x="82" width="90" height="19" rx="3" fill="var(--gold-soft, #FDF8EC)" stroke="var(--gold-border, #E8D2A2)"/>
  <text x="127" y="13" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" fill="var(--gold, #9A6F1B)">14 FORCE RLS</text>
  <rect x="180" width="84" height="19" rx="3" fill="var(--ok-bg, #ECFDF3)" stroke="var(--ok-border, #ABEFC6)"/>
  <text x="222" y="13" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600" fill="var(--ok-text, #067647)">PG 17 Strict</text>
</g>
${edgeSvg}
${tablesSvg}
</svg>`;
}

/**
 * Zero-Trust Security Request Sequence Diagram (Browser -> BFF -> API -> PG17 RLS -> Audit Chain).
 */
export function renderZeroTrustSequenceSvg(): string {
  const actors = [
    { x: 100, label: 'Browser Client', sub: 'SameSite=Lax Cookie' },
    { x: 295, label: 'Web BFF (:3001)', sub: 'CSP · Cookie Rewrite' },
    { x: 495, label: 'API Gateway (:3100)', sub: 'CSRF · RBAC · Idemp.' },
    { x: 695, label: 'PostgreSQL 17', sub: 'FORCE RLS Policy' },
    { x: 880, label: 'SHA-256 Ledger', sub: 'Append-Only Chain' },
  ];
  const steps = [
    { n: '1', from: 0, to: 1, y: 120, label: 'POST /api/v1/... + doctest_web_session + x-csrf-token', color: 'var(--accent, #0F3D7A)', marker: 'dtf-arr' },
    { n: '2', from: 1, to: 2, y: 158, label: 'Rewrite → __Host-doctest_session + Idempotency-Key', color: 'var(--accent-bright, #175CD3)', marker: 'dtf-arr' },
    { n: '3', from: 2, to: 2, y: 192, label: 'Verify Session HMAC, CSRF, RBAC (29 perms), Zod schema', color: 'var(--gold, #9A6F1B)', marker: 'dtf-arr-gold' },
    { n: '4', from: 2, to: 3, y: 230, label: 'BEGIN; SET LOCAL app.current_tenant_id = $tenantId', color: 'var(--ok-bar, #12B76A)', marker: 'dtf-arr-ok' },
    { n: '5', from: 3, to: 3, y: 264, label: 'FORCE RLS filters rows strictly to active tenant', color: 'var(--ok-bar, #12B76A)', marker: 'dtf-arr-ok' },
    { n: '6', from: 3, to: 2, y: 298, label: 'Scoped rows (0 cross-tenant leakage possible)', color: 'var(--text-muted, #667085)', marker: 'dtf-arr-muted', dash: true },
    { n: '7', from: 2, to: 4, y: 334, label: 'SHA-256(prev_hash || canonical_event) → APPEND seq+1', color: 'var(--gold, #9A6F1B)', marker: 'dtf-arr-gold' },
    { n: '8', from: 4, to: 2, y: 368, label: 'Immutable event_hash sealed inside same TXN', color: 'var(--text-muted, #667085)', marker: 'dtf-arr-muted', dash: true },
    { n: '9', from: 2, to: 1, y: 400, label: 'COMMIT; HTTP 200/201 JSON or application/pdf', color: 'var(--accent, #0F3D7A)', marker: 'dtf-arr', dash: true },
    { n: '10', from: 1, to: 0, y: 432, label: 'Response + CSP + nosniff + X-Frame-Options: DENY', color: 'var(--accent, #0F3D7A)', marker: 'dtf-arr', dash: true },
  ];

  const lifelines = actors
    .map(
      (a) => `<g>
  <rect x="${a.x - 76}" y="58" width="152" height="42" rx="5" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border-strong, #CBD2DC)" stroke-width="1.2"/>
  <rect x="${a.x - 76}" y="58" width="152" height="4" rx="2" fill="var(--accent, #0F3D7A)"/>
  <text x="${a.x}" y="77" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="700" fill="var(--text-primary, #0B1220)">${a.label}</text>
  <text x="${a.x}" y="91" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.7" fill="var(--text-muted, #667085)">${a.sub}</text>
  <line x1="${a.x}" y1="100" x2="${a.x}" y2="452" stroke="var(--border-strong, #CBD2DC)" stroke-width="1.1" stroke-dasharray="4 4"/>
</g>`,
    )
    .join('');

  const stepSvg = steps
    .map((st) => {
      const x1 = actors[st.from]!.x;
      const x2 = actors[st.to]!.x;
      if (st.from === st.to) {
        return `<g>
  <path d="M ${x1} ${st.y} H ${x1 + 36} V ${st.y + 18} H ${x1 + 2}" fill="none" stroke="${st.color}" stroke-width="1.35" marker-end="url(#${st.marker})"/>
  <circle cx="${x1 - 12}" cy="${st.y + 8}" r="8.5" fill="${st.color}"/>
  <text x="${x1 - 12}" y="${st.y + 11.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="700" fill="#FFFFFF">${st.n}</text>
  <text x="${x1 + 42}" y="${st.y + 12}" font-family="JetBrains Mono, monospace" font-size="9.3" font-weight="500" fill="var(--text-primary, #0B1220)">${st.label}</text>
</g>`;
      }
      const midX = (x1 + x2) / 2;
      const dash = st.dash ? ' stroke-dasharray="4 3"' : '';
      return `<g>
  <line x1="${x1}" y1="${st.y}" x2="${x2}" y2="${st.y}" stroke="${st.color}" stroke-width="1.45"${dash} marker-end="url(#${st.marker})"/>
  <rect x="${midX - 175}" y="${st.y - 16}" width="350" height="14" rx="2" fill="var(--bg-canvas, #F6F7F9)" opacity="0.92"/>
  <circle cx="${Math.min(x1, x2) + 14}" cy="${st.y}" r="8.2" fill="${st.color}"/>
  <text x="${Math.min(x1, x2) + 14}" y="${st.y + 3.2}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="#FFFFFF">${st.n}</text>
  <text x="${midX}" y="${st.y - 5.5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.1" fill="var(--text-primary, #0B1220)">${st.label}</text>
</g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 468" class="dtf-diagram-svg" role="img" aria-label="Zero-Trust Security Sequence Diagram">
${SHARED_SVG_DEFS}
<rect x="0" y="0" width="980" height="468" rx="6" fill="var(--bg-canvas, #F6F7F9)"/>
<text x="24" y="27" font-family="Inter, -apple-system, sans-serif" font-size="13" font-weight="700" fill="var(--text-primary, #0B1220)">Zero-Trust Security Request Sequence</text>
<text x="24" y="43" font-family="JetBrains Mono, monospace" font-size="10.2" fill="var(--text-muted, #667085)">OWASP ASVS L2 · Cookie Isolation · Double-Submit CSRF · Idempotency-Key · FORCE RLS · SHA-256 Chain</text>
${lifelines}
${stepSvg}
</svg>`;
}

/**
 * Emits browser-safe ES2022 JS helpers for:
 * - Static C4 / ERD / Zero-Trust SVG access
 * - Dynamic CREATE TABLE DDL -> ERD SVG parser
 * - Datadog-style APM dual bar/line charts & sparklines
 * - Standalone theme-resolved SVG file exporter
 */
export function renderDiagramsClientHelpersJs(): string {
  const c4Json = JSON.stringify(renderC4DiagramSvg());
  const erdJson = JSON.stringify(renderPostgresErdSvg());
  const seqJson = JSON.stringify(renderZeroTrustSequenceSvg());

  return `
const C4_DIAGRAM_SVG = ${c4Json};
const PG_ERD_SVG = ${erdJson};
const ZERO_TRUST_SEQ_SVG = ${seqJson};

const SAMPLE_LIVE_DDL = [
  'CREATE TABLE settlement_batches (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  tenant_id UUID NOT NULL REFERENCES tenants(id),',
  '  project_id UUID NOT NULL REFERENCES projects(id),',
  '  batch_code VARCHAR(48) NOT NULL UNIQUE,',
  '  status VARCHAR(24) NOT NULL,',
  '  evidence_sha256 CHAR(64) NOT NULL',
  ');',
  'ALTER TABLE settlement_batches FORCE ROW LEVEL SECURITY;',
  '',
  'CREATE TABLE settlement_legs (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  tenant_id UUID NOT NULL REFERENCES tenants(id),',
  '  batch_id UUID NOT NULL REFERENCES settlement_batches(id),',
  '  amount_minor BIGINT NOT NULL,',
  '  currency CHAR(3) NOT NULL',
  ');',
  'ALTER TABLE settlement_legs FORCE ROW LEVEL SECURITY;',
  '',
  'CREATE TABLE regulatory_holds (',
  '  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),',
  '  tenant_id UUID NOT NULL REFERENCES tenants(id),',
  '  leg_id UUID NOT NULL REFERENCES settlement_legs(id),',
  '  reason TEXT NOT NULL,',
  '  active BOOLEAN NOT NULL DEFAULT TRUE',
  ');',
  'ALTER TABLE regulatory_holds ENABLE ROW LEVEL SECURITY;',
].join('\\n');

function svgEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseDdlToTables(ddlText) {
  const src = String(ddlText || '');
  const rlsSet = {};
  const rlsRe = /ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?(?:[\\w"]+\\.)?"?([\\w]+)"?\\s+(?:ENABLE|FORCE)\\s+ROW\\s+LEVEL\\s+SECURITY/gi;
  let rm;
  while ((rm = rlsRe.exec(src)) !== null) {
    rlsSet[String(rm[1]).toLowerCase()] = true;
  }
  const tables = [];
  const edges = [];
  const createRe = /CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(?:[\\w"]+\\.)?"?([\\w]+)"?\\s*\\(/gi;
  let cm;
  while ((cm = createRe.exec(src)) !== null) {
    const tableName = String(cm[1]);
    let depth = 1;
    let idx = cm.index + cm[0].length;
    while (idx < src.length && depth > 0) {
      const ch = src.charAt(idx);
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      idx++;
    }
    const body = src.slice(cm.index + cm[0].length, Math.max(cm.index + cm[0].length, idx - 1));
    const lines = [];
    let cur = '';
    let ld = 0;
    for (let i = 0; i < body.length; i++) {
      const ch = body.charAt(i);
      if (ch === '(') ld++;
      else if (ch === ')') ld--;
      if (ch === ',' && ld === 0) {
        if (cur.trim()) lines.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) lines.push(cur.trim());

    const cols = [];
    const tblFks = [];
    for (let j = 0; j < lines.length; j++) {
      const raw = lines[j].replace(/--[^\\n]*/g, '').replace(/\\s+/g, ' ').trim();
      if (!raw) continue;
      if (/^CONSTRAINT\\b|^UNIQUE\\b|^CHECK\\b|^PRIMARY\\s+KEY\\s*\\(/i.test(raw)) {
        const fkRef = /FOREIGN\\s+KEY\\s*\\([^)]+\\)\\s*REFERENCES\\s+(?:[\\w"]+\\.)?"?([\\w]+)"?/i.exec(raw);
        if (fkRef) tblFks.push(String(fkRef[1]));
        continue;
      }
      if (/^FOREIGN\\s+KEY\\b/i.test(raw)) {
        const fkRef = /REFERENCES\\s+(?:[\\w"]+\\.)?"?([\\w]+)"?/i.exec(raw);
        if (fkRef) tblFks.push(String(fkRef[1]));
        continue;
      }
      const colMatch = /^"?([\\w]+)"?\\s+([\\w]+(?:\\s*\\([^)]+\\))?)/.exec(raw);
      if (!colMatch) continue;
      const colName = String(colMatch[1]);
      const colType = String(colMatch[2]).toUpperCase();
      const isPk = /\\bPRIMARY\\s+KEY\\b/i.test(raw);
      const isUq = /\\bUNIQUE\\b/i.test(raw);
      const refM = /\\bREFERENCES\\s+(?:[\\w"]+\\.)?"?([\\w]+)"?/i.exec(raw);
      if (refM) tblFks.push(String(refM[1]));
      cols.push({
        name: colName,
        type: colType,
        badge: isPk ? 'PK' : (refM ? 'FK' : (isUq ? 'UQ' : '')),
      });
    }
    tables.push({
      name: tableName,
      rls: Boolean(rlsSet[tableName.toLowerCase()]),
      cols: cols.slice(0, 8),
      fks: tblFks,
    });
    for (let k = 0; k < tblFks.length; k++) {
      edges.push([tableName, tblFks[k]]);
    }
  }
  return { tables: tables, edges: edges };
}

function renderDynamicErdSvg(ddlText, labelTitle) {
  const parsed = parseDdlToTables(ddlText);
  if (parsed.tables.length === 0) {
    return '<div class="empty-state"><div class="empty-state-title">No CREATE TABLE statements detected</div><div>Select an ERD/DDL artifact containing SQL CREATE TABLE definitions to render a live diagram.</div></div>';
  }
  const colsPerRow = Math.min(3, Math.max(1, parsed.tables.length));
  const boxW = 282;
  const gapX = 36;
  const gapY = 44;
  const padX = 28;
  const padY = 66;
  const rowHeights = [];
  const positions = {};

  for (let i = 0; i < parsed.tables.length; i++) {
    const r = Math.floor(i / colsPerRow);
    const h = 44 + Math.max(1, parsed.tables[i].cols.length) * 19;
    rowHeights[r] = Math.max(rowHeights[r] || 0, h);
  }
  const rowY = [padY];
  for (let r = 1; r < rowHeights.length; r++) {
    rowY[r] = rowY[r - 1] + rowHeights[r - 1] + gapY;
  }
  for (let i = 0; i < parsed.tables.length; i++) {
    const r = Math.floor(i / colsPerRow);
    const c = i % colsPerRow;
    const tbl = parsed.tables[i];
    positions[tbl.name.toLowerCase()] = {
      x: padX + c * (boxW + gapX),
      y: rowY[r],
      h: 44 + Math.max(1, tbl.cols.length) * 19,
    };
  }
  const totalW = Math.max(660, padX * 2 + colsPerRow * boxW + (colsPerRow - 1) * gapX);
  const lastR = rowHeights.length - 1;
  const totalH = rowY[lastR] + rowHeights[lastR] + 34;

  const edgesSvg = parsed.edges.map(function (pair) {
    const fromP = positions[String(pair[0]).toLowerCase()];
    const toP = positions[String(pair[1]).toLowerCase()];
    if (!fromP || !toP || fromP === toP) return '';
    const sx = fromP.x + boxW / 2;
    const sy = fromP.y;
    const tx = toP.x + boxW / 2;
    const ty = toP.y + toP.h;
    if (fromP.y === toP.y) {
      const lx = fromP.x > toP.x ? fromP.x : fromP.x + boxW;
      const rx = fromP.x > toP.x ? toP.x + boxW : toP.x;
      return '<path d="M ' + lx + ' ' + (fromP.y + 42) + ' H ' + rx + '" fill="none" stroke="var(--accent-bright, #175CD3)" stroke-width="1.35" marker-end="url(#dtf-arr)"/>';
    }
    const midY = (sy + ty) / 2;
    return '<path d="M ' + sx + ' ' + sy + ' V ' + midY + ' H ' + tx + ' V ' + ty + '" fill="none" stroke="var(--accent-bright, #175CD3)" stroke-width="1.35" marker-end="url(#dtf-arr)"/>';
  }).join('');

  const tablesSvg = parsed.tables.map(function (tbl) {
    const p = positions[tbl.name.toLowerCase()];
    const rlsTag = tbl.rls
      ? '<rect x="' + (boxW - 40) + '" y="6" width="32" height="15" rx="2.5" fill="var(--gold-soft, #FDF8EC)" stroke="var(--gold-border, #E8D2A2)"/><text x="' + (boxW - 24) + '" y="16.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="var(--gold, #9A6F1B)">RLS</text>'
      : '';
    const colRows = tbl.cols.map(function (col, idx) {
      const y = 47 + idx * 19;
      let tag = '';
      if (col.badge) {
        const fill = col.badge === 'PK' ? 'var(--accent-soft, #EFF4FF)' : col.badge === 'FK' ? 'var(--ok-bg, #ECFDF3)' : 'var(--info-bg, #EFF8FF)';
        const tc = col.badge === 'PK' ? 'var(--accent, #0F3D7A)' : col.badge === 'FK' ? 'var(--ok-text, #067647)' : 'var(--info-text, #175CD3)';
        tag = '<rect x="10" y="' + (y - 10) + '" width="22" height="13" rx="2" fill="' + fill + '"/><text x="21" y="' + (y - 0.5) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7.6" font-weight="700" fill="' + tc + '">' + col.badge + '</text>';
      }
      return tag +
        '<text x="38" y="' + y + '" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="500" fill="var(--text-primary, #0B1220)">' + svgEsc(col.name) + '</text>' +
        '<text x="' + (boxW - 10) + '" y="' + y + '" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="8.6" fill="var(--text-muted, #667085)">' + svgEsc(col.type.slice(0, 14)) + '</text>';
    }).join('');
    return '<g transform="translate(' + p.x + ',' + p.y + ')">' +
      '<rect width="' + boxW + '" height="' + p.h + '" rx="5" fill="var(--bg-surface, #FFFFFF)" stroke="var(--border-strong, #CBD2DC)" stroke-width="1.2"/>' +
      '<path d="M 0 5 A 5 5 0 0 1 5 0 H ' + (boxW - 5) + ' A 5 5 0 0 1 ' + boxW + ' 5 V 27 H 0 Z" fill="var(--bg-subtle, #F0F2F5)"/>' +
      '<line x1="0" y1="27" x2="' + boxW + '" y2="27" stroke="var(--border, #E2E6ED)"/>' +
      '<text x="10" y="17.5" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="var(--text-primary, #0B1220)">' + svgEsc(tbl.name) + '</text>' +
      rlsTag + colRows +
    '</g>';
  }).join('');

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + totalW + ' ' + totalH + '" class="dtf-diagram-svg" role="img" aria-label="Live Parsed SQL DDL ERD">' +
    '<defs><marker id="dtf-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent-bright, #175CD3)"/></marker></defs>' +
    '<rect width="' + totalW + '" height="' + totalH + '" rx="6" fill="var(--bg-canvas, #F6F7F9)"/>' +
    '<text x="28" y="27" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="var(--text-primary, #0B1220)">Live DDL → ERD Renderer · ' + svgEsc(labelTitle || 'Parsed SQL Schema') + '</text>' +
    '<text x="28" y="43" font-family="JetBrains Mono, monospace" font-size="9.8" fill="var(--text-muted, #667085)">' + parsed.tables.length + ' table(s) · ' + parsed.edges.length + ' foreign key relation(s) parsed dynamically in-browser</text>' +
    edgesSvg + tablesSvg +
  '</svg>';
}

function renderThroughputErrorChartSvg(series) {
  const pts = Array.isArray(series) && series.length > 0 ? series : [];
  if (pts.length === 0) {
    return '<div class="empty-state">No telemetry intervals available.</div>';
  }
  const W = 620, H = 224, padL = 46, padR = 46, padT = 22, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxRps = Math.max(10, Math.ceil(pts.reduce(function (m, p) { return Math.max(m, Number(p.rps || 0)); }, 0) * 1.15));
  const maxErr = Math.max(1, Math.ceil(pts.reduce(function (m, p) { return Math.max(m, Number(p.errorPct || 0)); }, 0) * 1.25 * 10) / 10);
  const stepX = plotW / pts.length;
  const barW = Math.max(6, Math.min(18, stepX * 0.58));

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    const rpsVal = Math.round(maxRps * (1 - i / 4));
    const errVal = (maxErr * (1 - i / 4)).toFixed(1);
    grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--border, #E2E6ED)" stroke-dasharray="' + (i === 4 ? '' : '3 3') + '"/>';
    grid += '<text x="' + (padL - 8) + '" y="' + (y + 3.5) + '" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--text-muted, #667085)">' + rpsVal + '</text>';
    grid += '<text x="' + (W - padR + 8) + '" y="' + (y + 3.5) + '" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--err-text, #B42318)">' + errVal + '%</text>';
  }

  let bars = '';
  let errPath = '';
  let errDots = '';
  let xLabels = '';
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const cx = padL + stepX * i + stepX / 2;
    const bh = Math.max(2, (Number(p.rps || 0) / maxRps) * plotH);
    const by = padT + plotH - bh;
    const ey = padT + plotH - (Number(p.errorPct || 0) / maxErr) * plotH;
    bars += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" fill="var(--accent, #0F3D7A)" opacity="0.82"><title>' + svgEsc(p.label) + ': ' + p.rps + ' RPS · ' + Number(p.errorPct).toFixed(2) + '% err</title></rect>';
    errPath += (i === 0 ? 'M ' : ' L ') + cx.toFixed(1) + ' ' + ey.toFixed(1);
    if (Number(p.errorPct || 0) >= maxErr * 0.5 || i === pts.length - 1) {
      errDots += '<circle cx="' + cx.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="2.8" fill="var(--err-bar, #D92D20)"/>';
    }
    if (i === 0 || i === pts.length - 1 || i % Math.max(1, Math.floor(pts.length / 6)) === 0) {
      xLabels += '<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.7" fill="var(--text-muted, #667085)">' + svgEsc(p.label) + '</text>';
    }
  }

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="apm-chart-svg" role="img" aria-label="Throughput and Error Rate 24-Interval Chart">' +
    grid + bars +
    '<path d="' + errPath + '" fill="none" stroke="var(--err-bar, #D92D20)" stroke-width="2" stroke-linejoin="round"/>' +
    errDots + xLabels +
    '<g transform="translate(' + padL + ', 10)">' +
      '<rect x="0" y="-6" width="9" height="7" rx="1.5" fill="var(--accent, #0F3D7A)"/>' +
      '<text x="13" y="1" font-family="Inter, sans-serif" font-size="9.5" fill="var(--text-secondary, #475467)">Throughput (RPS)</text>' +
      '<line x1="118" y1="-2" x2="132" y2="-2" stroke="var(--err-bar, #D92D20)" stroke-width="2"/>' +
      '<text x="136" y="1" font-family="Inter, sans-serif" font-size="9.5" fill="var(--text-secondary, #475467)">Error Rate (%)</text>' +
    '</g>' +
  '</svg>';
}

function renderLatencyPercentilesChartSvg(series) {
  const pts = Array.isArray(series) && series.length > 0 ? series : [];
  if (pts.length === 0) {
    return '<div class="empty-state">No latency percentiles available.</div>';
  }
  const W = 620, H = 224, padL = 46, padR = 20, padT = 22, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxMs = Math.max(50, Math.ceil(pts.reduce(function (m, p) { return Math.max(m, Number(p.p99Ms || 0)); }, 0) * 1.15));
  const stepX = pts.length > 1 ? plotW / (pts.length - 1) : plotW;

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH * i) / 4;
    const val = Math.round(maxMs * (1 - i / 4));
    grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="var(--border, #E2E6ED)" stroke-dasharray="' + (i === 4 ? '' : '3 3') + '"/>';
    grid += '<text x="' + (padL - 8) + '" y="' + (y + 3.5) + '" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--text-muted, #667085)">' + val + 'ms</text>';
  }

  let d50 = '', d95 = '', d99 = '', xLabels = '', tips = '';
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const x = padL + stepX * i;
    const y50 = padT + plotH - (Number(p.p50Ms || 0) / maxMs) * plotH;
    const y95 = padT + plotH - (Number(p.p95Ms || 0) / maxMs) * plotH;
    const y99 = padT + plotH - (Number(p.p99Ms || 0) / maxMs) * plotH;
    d50 += (i === 0 ? 'M ' : ' L ') + x.toFixed(1) + ' ' + y50.toFixed(1);
    d95 += (i === 0 ? 'M ' : ' L ') + x.toFixed(1) + ' ' + y95.toFixed(1);
    d99 += (i === 0 ? 'M ' : ' L ') + x.toFixed(1) + ' ' + y99.toFixed(1);
    tips += '<circle cx="' + x.toFixed(1) + '" cy="' + y99.toFixed(1) + '" r="4" fill="transparent"><title>' + svgEsc(p.label) + ': p50 ' + p.p50Ms + 'ms · p95 ' + p.p95Ms + 'ms · p99 ' + p.p99Ms + 'ms</title></circle>';
    if (i === 0 || i === pts.length - 1 || i % Math.max(1, Math.floor(pts.length / 6)) === 0) {
      xLabels += '<text x="' + x.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.7" fill="var(--text-muted, #667085)">' + svgEsc(p.label) + '</text>';
    }
  }
  const area99 = d99 + ' L ' + (padL + plotW).toFixed(1) + ' ' + (padT + plotH) + ' L ' + padL + ' ' + (padT + plotH) + ' Z';

  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" class="apm-chart-svg" role="img" aria-label="Latency Percentiles p50 p95 p99 Chart">' +
    grid +
    '<path d="' + area99 + '" fill="var(--warn-bar, #D97706)" opacity="0.09"/>' +
    '<path d="' + d99 + '" fill="none" stroke="var(--warn-bar, #D97706)" stroke-width="1.9" stroke-linejoin="round"/>' +
    '<path d="' + d95 + '" fill="none" stroke="var(--accent-bright, #175CD3)" stroke-width="1.9" stroke-linejoin="round"/>' +
    '<path d="' + d50 + '" fill="none" stroke="var(--ok-bar, #12B76A)" stroke-width="1.9" stroke-linejoin="round"/>' +
    tips + xLabels +
    '<g transform="translate(' + padL + ', 10)">' +
      '<line x1="0" y1="-2" x2="14" y2="-2" stroke="var(--ok-bar, #12B76A)" stroke-width="2"/><text x="18" y="1" font-family="Inter, sans-serif" font-size="9.5" fill="var(--text-secondary, #475467)">p50</text>' +
      '<line x1="56" y1="-2" x2="70" y2="-2" stroke="var(--accent-bright, #175CD3)" stroke-width="2"/><text x="74" y="1" font-family="Inter, sans-serif" font-size="9.5" fill="var(--text-secondary, #475467)">p95</text>' +
      '<line x1="112" y1="-2" x2="126" y2="-2" stroke="var(--warn-bar, #D97706)" stroke-width="2"/><text x="130" y="1" font-family="Inter, sans-serif" font-size="9.5" fill="var(--text-secondary, #475467)">p99</text>' +
    '</g>' +
  '</svg>';
}

function renderSparklineSvg(values, tone) {
  const arr = Array.isArray(values) && values.length > 1 ? values : [0, 0];
  const W = 120, H = 30, pad = 3;
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < arr.length; i++) {
    const v = Number(arr[i] || 0);
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = Math.max(1, max - min);
  const stepX = (W - pad * 2) / (arr.length - 1);
  let d = '';
  for (let i = 0; i < arr.length; i++) {
    const x = pad + i * stepX;
    const y = pad + (H - pad * 2) - ((Number(arr[i] || 0) - min) / span) * (H - pad * 2);
    d += (i === 0 ? 'M ' : ' L ') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  const stroke = tone === 'err' ? 'var(--err-bar, #D92D20)' : tone === 'warn' ? 'var(--warn-bar, #D97706)' : 'var(--ok-bar, #12B76A)';
  return '<svg class="apm-spark" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' +
    '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' +
  '</svg>';
}

function exportSvgFromContainer(containerId, filename) {
  const box = document.getElementById(containerId);
  const svg = box ? box.querySelector('svg') : null;
  if (!svg) {
    pushToast('warn', 'No diagram active', 'Switch to a C4, ERD, or Sequence tab to export.');
    return;
  }
  let xml = new XMLSerializer().serializeToString(svg);
  const cs = window.getComputedStyle(document.documentElement);
  xml = xml.replace(/var\\(--([a-z0-9-]+)(?:,\\s*([^)]+))?\\)/gi, function (_, name, fallback) {
    const resolved = cs.getPropertyValue('--' + name).trim();
    return resolved || (fallback ? fallback.trim() : '#475467');
  });
  downloadBlob(filename, xml, 'image/svg+xml;charset=utf-8');
  pushToast('ok', 'SVG Exported', filename);
}
`;
}
