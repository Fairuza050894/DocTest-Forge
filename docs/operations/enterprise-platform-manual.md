# DocTest Forge Enterprise Platform Manual V2 (EN / ID)

> **Alignment Notice / Pernyataan Keselarasan:** DocTest Forge is aligned with selected software engineering, documentation, security, privacy, and accessibility controls without claiming certification or legal compliance. / Arsitektur DocTest Forge diselaraskan dengan kontrol terpilih tanpa mengklaim sertifikasi maupun kepatuhan hukum.

See also: [Phase 0 Operations Runbook](phase-0-runbook.md), [C4 Container View](../architecture/c4-container.md), [Threat Model](../architecture/threat-model.md), and [Data Classification & Retention](../architecture/data-classification-retention.md).

---

## 1. Executive Overview, ROI Consolidation & 13 Sidebar Modules (00–12)

**Core value proposition:** *No Claim Without Cryptographic Evidence.*

DocTest Forge is a cloud-neutral modular monolith (`apps/api`, `apps/worker`, `apps/web`) enforcing **12 fixed enterprise roles and 29 canonical permissions** across **13 sidebar governance modules (`00`–`12`)**. Every artifact binds to tenant-isolated PostgreSQL 17 rows (`FORCE ROW LEVEL SECURITY` + composite `(tenant_id, id)` foreign keys) and an append-only per-tenant SHA-256 hash chain (`audit_events`).

### 13 Sidebar Modules (`00`–`12`)

| Module | Route Hash | Primary Purpose |
|---|---|---|
| `00` Executive & ROI | `#overview` | Boardroom KPIs, 11→1 ROI benchmark, 12-role matrix, dynamic tenant switcher |
| `01` Source Intake | `#sources` | SHA-256 ingestion (25 MiB cap), byte-offset chunks, Legal Hold enforcement |
| `02` Requirements | `#requirements` | ISO 29148 lifecycle, optimistic versioning, chunk SHA-256 citations |
| `03` Design & Diagrams | `#design` | 7-kind studio, C4 Context/Container SVG, PostgreSQL 17 ERD SVG, live DDL→ERD parser, Zero-Trust Sequence SVG, SVG export |
| `04` Traceability (RTM) | `#rtm` | Live bidirectional coverage, automatic `stale` detection on v1→v2 changes |
| `05` QA Automation Studio | `#qa` | 5 behavior modes (`standard_journey`, `adversarial_monkey`, `accessibility_keyboard`, `slow_network_chaos`, `exploratory_crawler`), 11-action filmstrip, 4-strategy self-healing matrix, Web Vitals & anomaly forensics, `/escalate`, Playwright `.spec.ts` export |
| `06` Brownfield Discovery | `#brownfield` | Forensic X-Ray & Takeover Lab: 6 artifact kinds, 3 case presets (Sandbox, Legacy HTML/JS, Sloppy Vendor HAR), 5-axis handover scorecard, 6-tab explorer (OpenAPI 3.1, ERD DDL → `#design` live ERD, DOM locators, smells), `/forensic-dossier.pdf`, full takeover pack promote |
| `07` Principal Docs | `#docs` | Bilingual dossiers, `sourceManifestSha256` drift detection (`inSync`), native pure-TS `%PDF-1.4` export |
| `08` Security & PenTest | `#security` | 12 non-destructive defensive control probes (`RLS-01`..`FIND-12`), STRIDE, OWASP ASVS v4 L2 / API Top 10, CVSS v4.0 indicators, `RT-###` findings |
| `09` Live Orchestrator & UAT | `#execution` | 5-point pre-flight, ISO 25010 quality gates, segregated digest-bound UAT sign-off |
| `10` Live Monitoring (APM) | `#monitoring` | Datadog-style Golden Signals, 24-interval throughput/error & p50/p95/p99 latency charts, service health matrix, traced incidents + QA regression loop |
| `11` Audit Ledger | `#audit` | Append-only event sequence inspection and full-chain SHA-256 verification |
| `12` Platform Manual | `#manual` | Bilingual (EN / ID) 8-chapter interactive manual with embedded C4, ERD, and hash-chain SVGs |

### Boardroom ROI Consolidation Benchmark (11→1)

Consolidating 11+ fragmented legacy tools into one evidence-bound control plane yields an illustrative modeled **87.3% unweighted average cycle-time reduction** across the 12 roles (range: 83% Product Manager to 93% Principal Documentation). All percentages are *illustrative pre-procurement benchmark models*, not audited customer ROI claims.

---

## 2. Seven V2 Board & Management Capabilities

1. **QA Human-Behavior, Chaos & Exploratory Studio (`#qa`):** Supports 5 behavior modes (`standard_journey`, `adversarial_monkey`, `accessibility_keyboard`, `slow_network_chaos`, `exploratory_crawler`), 3 quick forensic presets (Self-Healing Checkout, Vendor 135ms Double-Click Bug, Keyboard Focus-Trap Audit), optional `observedDomSnippet` for zero-docs selector synthesis, human persona pacing (`typingWpm` 20–120, `dwellMsMin/Max`, `mouseJitter`, `networkProfile`), 11-action filmstrip (`NAV`, `HOV`, `CLK`, `TYP`, `DWL`, `AST`, `DBL-RACE`, `TAB`, `PASTE`, `BACK`, `4G`), inline SVG replay trajectories/ripples/focus rings with network/console traps, 4-strategy self-healing locator matrix (`ARIA Role`, `Label`, `data-testid`, `CSS/XPath`), Web Vitals (`lcpMs`, `clsScore`, `inpMs`) & anomalies, 1-click defect escalation (`POST /api/v1/qa-journeys/{journeyId}/escalate`), and runnable Playwright `.spec.ts` export.
2. **Deep 12-Probe Defensive Security (`#security`):** Runs 12 strictly non-destructive defensive control probes (`RLS-01`, `PRIV-02`, `AUDT-03`, `AUTH-04`, `CSRF-05`, `CORS-06`, `CSP-07`, `HDR-08`, `IDEM-09`, `SSRF-10`, `HOLD-11`, `FIND-12`) mapped to **STRIDE**, **OWASP ASVS v4 L2 / API Top 10**, and **CVSS v4.0** risk indicators (`strideCategory`, `cvssScore`, `remediationHint`) with **zero exploit payloads**.
3. **Brownfield Forensic X-Ray & Takeover Lab (`#brownfield`):** Requires `ownershipAttested = true` (Zod + DB `CHECK`), written `attestationNote`, explicit `authMode`, and optional `artifactKind` (`url_only`, `html_dom`, `har_trace`, `openapi_spec`, `curl_script`, `live_sandbox_crawl`). Includes 3 one-click forensic presets (Self-Sandbox `:3001`, Legacy HTML/JS dump with `localStorage` JWT / `#btn_kirim_2`, Sloppy Vendor HAR with `1840ms` unindexed query / wildcard CORS / `SQLSTATE[23505]`), handover verdict banner (`takeover_ready`, `conditional_remediation`, `reject_vendor_handover`), 5-axis readiness scorecard, 6-tab explorer (`Routes`, `Handover Smells`, `DOM Locators`, `OpenAPI 3.1`, `ERD DDL` with 1-click live `#design` ERD visualization, `Headers, Reqs & QA` with 1-click Stress-Test in QA Chaos Studio), binary PDF download (`GET /api/v1/brownfield-discoveries/{id}/forensic-dossier.pdf`), and full takeover pack promotion (`createArchitectureArtifact`, `createOpenApiArtifact`, `createErdDdlArtifact`, `seedQaJourneys`). Strict SSRF blocklist denies metadata endpoints (`169.254.169.254`), RFC 1918 / CGNAT private ranges, IPv6 loopback/ULA, and non-HTTP(S) schemes; passive `GET` runs **only** against `:3001`.
4. **Visual Architecture Diagrams (C4 & ERD) (`#design`):** Generates crisp inline C4 Context/Container SVG, PostgreSQL 17 Forced-RLS ERD SVG (with live `CREATE TABLE` DDL→ERD parser), and Zero-Trust Sequence Diagram SVG, each downloadable as standalone `.svg` with zero external CDNs.
5. **Native `.pdf` Export (Pure-TS `%PDF-1.4` Engine):** Zero-dependency generator (`apps/api/src/common/pdf-generator.ts`) produces A4 boardroom PDFs with Admiralty Navy banners, Helvetica/Courier WinAnsi-safe encoding, multi-page pagination, tables, exact byte-offset xref tables, and SHA-256 footers via `GET /api/v1/documentation-publications/{publicationId}/pdf` and `GET /api/v1/projects/{projectId}/executive-report.pdf`.
6. **Datadog-Style Post-Deploy Live Monitoring (APM) (`#monitoring`):** Tracks Golden Signals (RPS, error rate %, p50/p95/p99 latency ms, saturation %, availability %), 24-interval throughput/error and latency charts, service health matrix (`edge`, `core_api`, `ledger`, `async_worker`), traced incidents (`sev1`–`sev3`) linked to `REQ-ID`, simulate/mitigate/resolve lifecycle (`open → mitigating → resolved`), and 1-click generation of a QA regression journey.
7. **New Tenant Provisioning (`POST /api/v1/tenants` + Topbar `+` Modal):** Atomically provisions an isolated tenant row, global `tenant_registry` lookup row (preserving `FORCE RLS` on tenant data tables), default workspace, initial project, 12 role personas (29 permissions), genesis audit event `#1`, and baseline `telemetry_services`.

**Ringkasan Bahasa Indonesia:** Rilis V2 menambahkan tujuh kapabilitas utama lintas 13 modul sidebar (`00`–`12`): Studio QA perilaku manusia & ekspor Playwright `.spec.ts`, keamanan defensif 12-probe (`RLS-01`..`FIND-12`) tanpa payload eksploit, penemuan brownfield teratestas dengan blokir SSRF ketat (`:3001` self-sandbox saja), diagram visual C4/ERD/Sequence + parser DDL→ERD, mesin `%PDF-1.4` TypeScript murni tanpa dependensi eksternal, monitoring APM pasca-rilis bergaya Datadog, dan penyediaan tenant baru melalui `POST /api/v1/tenants`.

---

## 3. End-to-End 11-Stage (A–K) QRIS Cross-Border Settlement v2.4 Walkthrough

Eleven-stage walkthrough for `PT Nusantara Finansial Digital Tbk` (BI-FAST ↔ PayNow Instant Settlement v2.4):

| Stage | Sidebar Module | Recommended Persona | Action & Observable Evidence |
|---|---|---|---|
| **A. Multi-Tenant Scope & Provisioning** | `00` `#overview` | Platform Admin | Verify `GET /api/v1/me` scope or provision a new tenant via `POST /api/v1/tenants` (`+` button). Observe `tenant_registry` entry, 12 personas, genesis audit `#1`, and baseline APM services. |
| **B. Source Intake & Legal Hold** | `01` `#sources` | Project Owner | Upload PDF/DOCX/MD/JSON/CSV/HTML/TXT (max 25 MiB base64) with `Idempotency-Key`; mark BI/MAS circulars `legal_hold = true`. Observe SHA-256 chunks and `409 LEGAL_HOLD_ACTIVE`. |
| **C. Requirements & Chunk Citations** | `02` `#requirements` | Business Analyst | Author ISO 29148 requirements via `POST /requirements` and link `chunkSha256` citations via `PUT /evidence/{chunkId}` (max 100). |
| **D. Design Studio & Visual Diagrams** | `03` `#design` | Solution Architect | Author 7 artifact kinds; inspect C4, PostgreSQL 17 ERD, and Zero-Trust Sequence SVGs; test live DDL→ERD parser and download `.svg`. |
| **E. Live RTM & Stale `v1 → v2` Refresh** | `04` `#rtm` | BA / Architect / QA | Bump requirement (`expectedVersion: 1` → v2), inspect `GET /rtm` for `stale`, update affected artifacts, and re-link to restore `traced`. |
| **F. QA Human-Behavior Studio** | `05` `#qa` | QA Engineer | Execute `POST /qa-journeys` with persona WPM/dwell/jitter and network profile; inspect 6-step visual filmstrip, self-healed selectors, and download `.spec.ts`. |
| **G. Authorized Brownfield Discovery** | `06` `#brownfield` | Solution Architect | Attest ownership, run SSRF-safe blueprint analysis (or passive `GET` strictly to `:3001`), inspect 4 tabs, and 1-click promote via `/promote`. |
| **H. Principal Docs & Native `.pdf`** | `07` `#docs` | Principal Documentation | Compile bilingual dossier (`sourceManifestSha256` sync check), promote `draft → published`, and export `%PDF-1.4` via `/documentation-publications/{id}/pdf`. |
| **I. Deep 12-Probe Security & `RT-002`** | `08` `#security` | Red Team Penetration Testing | Execute 12 non-destructive probes (`RLS-01`..`FIND-12`) with STRIDE/OWASP/CVSS v4.0 indicators; drive `RT-002` through `verified_closed`. |
| **J. Live Orchestrator & UAT Sign-Off** | `09` `#execution` | QA → UAT Approver | Execute `POST /test-runs` generating `evidenceDigest`; distinct UAT Approver records `POST /uat-signoffs` bound to the identical digest. |
| **K. APM Monitoring & Audit Verification** | `10` `#monitoring` / `11` `#audit` | SRE / Auditor | Inspect Golden Signals & 24-interval latency series, drive incident `open → mitigating → resolved` + QA regression journey, and verify chain via `GET /audit-events/verify`. |

---

## 4. Multi-Role Matrix (12 Roles / 29 Permissions)

Read-only baseline (11 permissions): `tenant:read`, `workspace:read`, `project:read`, `source:read`, `job:read`, `requirement:read`, `design:read`, `execution:read`, `uat:read`, `docs:read`, `security:read`.

| Role | Grants | Key Privileged Permissions | Separation-of-Duties Boundary |
|---|---|---|---|
| **Platform Admin** | 29 / 29 | All 18 privileged grants (`tenant:manage`, `session:revoke`, `audit:read/verify`, `docs:publish`, `security:assess`, writes) | Break-glass administration; do not reuse for routine UAT or audits. |
| **Project Owner** | 26 / 29 | `workspace:manage`, `project:*`, `membership:*`, `audit:read`, `source:*`, `requirement:write`, `design:write`, `execution:run`, `uat:approve`, `docs:publish`, `security:assess` | Cannot run `tenant:manage`, `session:revoke`, or `audit:verify`. |
| **Business Analyst** | 13 / 29 | `requirement:write`, `design:write` | No source upload/delete, doc publish, security assess, test run, or UAT approve. |
| **Product Manager** | 13 / 29 | `requirement:write`, `design:write` | No doc publish, security assess, test run, UAT approve, or audit verify. |
| **Solution Architect** | 12 / 29 | `design:write` | Owns C4/ERD/DDL, API drafts, and attested brownfield promotion; cannot mutate requirements or UAT. |
| **Developer** | 11 / 29 | None | Read-only governance inspection. |
| **QA Engineer** | 13 / 29 | `design:write`, `execution:run` | Runs quality gates, QA studio journeys, and incident simulation; cannot approve UAT. |
| **UAT Approver** | 12 / 29 | `uat:approve` | Independent digest-bound release approval; cannot run tests. |
| **Principal Documentation** | 12 / 29 | `docs:publish` | Compiles/publishes bilingual dossiers and exports `.pdf`; cannot modify specs or security findings. |
| **Red Team Penetration Testing** | 12 / 29 | `security:assess` | Runs 12 non-destructive defensive probes & `RT-###` triage; cannot alter sources or verify audit chain. |
| **Auditor** | 13 / 29 | `audit:read`, `audit:verify` | Read-only inspection + full SHA-256 chain verification; zero write grants. |
| **Viewer** | 11 / 29 | None | Read-only stakeholder access. |

---

## 5. SSRF Boundary Rules & New Tenant Provisioning Guide

### Authorized Brownfield SSRF Policy

- Mandatory `ownershipAttested = true` and `attestationNote` (5–500 chars) on every discovery request.
- Blocked destinations (HTTP `400` fail-closed): cloud metadata (`169.254.169.254`, `metadata.google.internal`), RFC 1918 & CGNAT private CIDRs (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `100.64.0.0/10`), IPv6 loopback/ULA (`::1`, `fc00::/7`), credentialed URLs, non-HTTP(S) schemes (`file://`, `gopher://`), and arbitrary loopback ports (enforced on both Node `fetch` and Headless Chrome CDP `Fetch.enable` sub-requests).
- Authorized public HTTPS targets and self-sandbox (`http://127.0.0.1:3001` / `http://localhost:3001`) execute the **2-Tier Authenticated Multi-Route Explorer** (`cdp_chromium` Headless Chrome via CDP, with automatic pure-Node `http_cookie_jar` fallback).
- Ephemeral Zero-Persistence Login (`form_login`, `cookie_header`, `bearer_token`, and origin-locked `workspace_env` demo profile) never persists passwords, cookies, or Bearer tokens to PostgreSQL, JSON responses, Playwright `.spec.ts`, or `.pdf` dossiers; supports `"Masuk Sebagai"` role tab switching (`loginAsRole`), real CDP keyboard input (`Input.insertText`), **REA (Reason → Explore → Act)** sidebar accordion expansion, and fast in-app Vue/Nuxt SPA router traversal (up to `60` routes); executes strictly **1 attempt** (fail-closed, zero retries); halts immediately on any CAPTCHA/anti-bot gate; and never clicks destructive or logout buttons. No external credential guessing or active exploitation is performed, and no regulatory certification or compliance guarantee is claimed.

### Provisioning a New Isolated Tenant

Use the topbar `+` button in Web BFF (`:3001`) or call `POST /api/v1/tenants`:

```sh
curl -sS -X POST "http://127.0.0.1:3100/api/v1/tenants" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Garuda Digital Bank Tbk",
    "slug": "garuda-digital-bank",
    "region": "ap-southeast-3",
    "industry": "Banking & Payments",
    "initialWorkspaceName": "Core Settlement",
    "initialProjectName": "BI-FAST v3"
  }'
```

The transaction inserts into `tenants`, `tenant_registry` (global non-RLS directory used by the workspace switcher), `workspaces`, `projects`, 12 role personas, genesis `audit_events` `#1`, and default `telemetry_services`.

---

## 6. Live Local Startup (`API :3100` & `Web BFF :3001`)

```sh
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm validate:contracts && pnpm test && pnpm build
node scripts/bootstrap-live.mjs
pnpm bundle

DATABASE_URL=postgresql://doctest_forge_app@127.0.0.1:5432/doctest_forge \
ALLOWED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001 PORT=3100 \
  node dist/bundles/api.mjs

API_BASE_URL=http://127.0.0.1:3100 PORT=3001 \
  node dist/bundles/web.mjs
```

---

## 7. REST `/api/v1` Endpoint Reference (V1 + V2)

- **Health & Identity:** `GET /health`, `GET /ready`, `GET /me`, `POST /auth/logout`
- **Tenants & Scope:** `POST /tenants`, `GET /workspaces`, `GET/POST /projects`, `GET /projects/{projectId}`, `GET /projects/{projectId}/governance-summary`
- **Sources & Jobs:** `GET/POST /projects/{projectId}/sources`, `GET/DELETE /sources/{sourceId}`, `GET /sources/{sourceId}/chunks`, `GET /sources/{sourceId}/verify`, `GET /ingestion-jobs/{jobId}`
- **Requirements & Evidence:** `GET/POST /projects/{projectId}/requirements`, `GET/PATCH /requirements/{requirementId}`, `PUT/DELETE /requirements/{requirementId}/evidence/{chunkId}`
- **Design Studio & RTM:** `GET/POST /projects/{projectId}/design-artifacts`, `GET/PATCH /design-artifacts/{artifactId}`, `PUT/DELETE /design-artifacts/{artifactId}/requirements/{requirementId}`, `GET /projects/{projectId}/rtm`
- **QA Human-Behavior, Chaos & Exploratory Studio (V2):** `GET/POST /projects/{projectId}/qa-journeys` (`execution:read` / `execution:run` + `Idempotency-Key`), `POST /qa-journeys/{journeyId}/escalate` (`execution:run` + CSRF + `Idempotency-Key`)
- **Brownfield Forensic X-Ray Lab (V2):** `GET/POST /projects/{projectId}/brownfield-discoveries` (`Idempotency-Key` on `POST`), `POST /brownfield-discoveries/{discoveryId}/promote` (full takeover pack flags), `GET /brownfield-discoveries/{discoveryId}/forensic-dossier.pdf` (binary `%PDF-1.4`)
- **Principal Docs & Native PDF (V1 + V2):** `GET/POST /projects/{projectId}/documentation-publications`, `PATCH /documentation-publications/{publicationId}`, `GET /documentation-publications/{publicationId}/pdf`, `GET /projects/{projectId}/executive-report.pdf`
- **Deep 12-Probe Security:** `GET/POST /projects/{projectId}/security-assessments`, `GET/POST /projects/{projectId}/security-findings`, `PATCH /security-findings/{findingId}`
- **Execution & UAT:** `GET/POST /projects/{projectId}/test-runs`, `GET/POST /projects/{projectId}/uat-signoffs`
- **Post-Deploy APM Monitoring (V2):** `GET /projects/{projectId}/monitoring`, `POST /projects/{projectId}/monitoring/incidents`, `PATCH /monitoring/incidents/{incidentId}`
- **Audit Ledger:** `GET /audit-events` (`audit:read`), `GET /audit-events/verify` (`audit:verify`)

---

## 8. Alignment Posture & Honest Operational Limitations

All framework references (ISO/IEC/IEEE 29148, 42010, 29119, 12207, 15289, 26514/26515, ISO/IEC 25010, 27001/27002, 27701, OWASP ASVS v4 L2 / API Top 10, WCAG 2.2 AA, GDPR, and UU PDP No. 27/2022) describe engineering design alignment without claiming certification or legal compliance.

- **Non-Destructive Security Probes:** `RLS-01`..`FIND-12` inspect invariants and finding state with zero exploit payloads or external scanning.
- **Simulated QA Filmstrip & APM Telemetry:** QA visual filmstrips, self-healing confidence scores, and 24-interval APM metrics/incidents are deterministic platform simulations rather than outbound headless browsers or live external Datadog collectors. Export generated `.spec.ts` files to real CI runners and connect production OpenTelemetry/APM collectors when deploying live workloads.
- **Illustrative ROI Benchmarks:** Efficiency percentages (>80% modeled average 87.3%) are illustrative modeling baselines, not audited customer ROI claims.
- **Open Operational Decisions:** Retention periods, external KMS binding, and SIEM forwarding remain deployment-specific decisions outside the standalone runtime.

---

## 9. Troubleshooting Guide

| Symptom / Code | Root Cause | Resolution |
|---|---|---|
| `401 UNAUTHENTICATED` | Missing, expired, or revoked `__Host-doctest_session` cookie | Re-authenticate via Web BFF `http://localhost:3001`. |
| `403 CSRF_FAILED` | Missing or mismatched `X-CSRF-Token` header | Read `x-csrf-token` from `GET /api/v1/me` and echo on mutations. |
| `403 FORBIDDEN` | Missing role permission under segregation of duties | Switch to the role owning the required permission (Section 4). |
| `400` SSRF / Attestation Error | Missing `ownershipAttested = true` or blocked private/metadata/external target | Provide attestation and use `blueprint_deconstruction` or exact self-sandbox `:3001`. |
| `409 VERSION_CONFLICT` | Stale `expectedVersion` | Re-fetch latest resource `version` and re-submit. |
| `409 IDEMPOTENCY_KEY_REUSED` | Reused key with altered payload | Keep identical payload on retry or mint a new key. |
| `409 LEGAL_HOLD_ACTIVE` | Delete attempted on `legal_hold = true` source | Release Legal Hold via authorized governance before deleting. |
| `inSync: false` | Upstream project state changed after doc compile | Recompile new dossier edition, publish, and supersede old edition. |
| `OUT_OF_ORDER` / `BROKEN_LINK` / `HASH_MISMATCH` | Audit ledger tampering or gap detected by `AuditVerifier` | Freeze releases, preserve DB snapshot, and escalate to audit/security. |
