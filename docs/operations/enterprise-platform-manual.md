# DocTest Forge Enterprise Platform Manual (EN / ID)

> **Alignment Notice / Pernyataan Keselarasan:** DocTest Forge is aligned with selected software engineering, documentation, security, privacy, and accessibility controls without claiming certification or legal compliance. / Arsitektur DocTest Forge diselaraskan dengan kontrol terpilih tanpa mengklaim sertifikasi maupun kepatuhan hukum.

See also: [Phase 0 Operations Runbook](phase-0-runbook.md), [C4 Container View](../architecture/c4-container.md), [Threat Model](../architecture/threat-model.md), and [Data Classification & Retention](../architecture/data-classification-retention.md).

---

## 1. Executive Overview & Zero-Trust Principle

**Core value proposition:** *No Claim Without Cryptographic Evidence.*

DocTest Forge is a cloud-neutral modular monolith (`apps/api`, `apps/worker`, `apps/web`) enforcing **12 fixed enterprise roles and 29 canonical permissions**. Every source upload, ISO 29148 requirement, 7-kind design/test artifact, Requirements Traceability Matrix (RTM) link, Principal Documentation dossier, Red Team security assessment/finding, test quality-gate manifest, and UAT release sign-off binds to immutable SHA-256 digests and an append-only per-tenant audit chain (`audit_events`).

### Three-Tenant Enterprise Isolation

All tenant-owned tables carry explicit `tenant_id` columns, composite `(tenant_id, id)` foreign keys, and PostgreSQL 17 `FORCE ROW LEVEL SECURITY`. Request handlers execute strictly as a non-privileged database role (`NOSUPERUSER`, `NOBYPASSRLS`) with transaction-local `set_config('app.tenant_id', ..., true)`.

| Enterprise Tenant | Domain Focus | Isolation Mechanism |
|---|---|---|
| `PT Nusantara Finansial Digital Tbk` | Cross-border payments (BI-FAST ↔ PayNow QRIS) | Forced RLS, composite FKs, tenant-prefixed artifact keys, independent SHA-256 audit chain |
| `Meridian Sovereign Cloud APAC Pte. Ltd.` | Sovereign cloud infrastructure & landing zones | Forced RLS, composite FKs, tenant-prefixed artifact keys, independent SHA-256 audit chain |
| `AstraMedika Clinical Systems Tbk` | Clinical workflows & patient-safety traceability | Forced RLS, composite FKs, tenant-prefixed artifact keys, independent SHA-256 audit chain |

**Ringkasan Bahasa Indonesia:** DocTest Forge menegakkan isolasi tiga tenant korporat pada lapisan basis data melalui `FORCE ROW LEVEL SECURITY`, kunci asing komposit `(tenant_id, id)`, 12 peran / 29 izin sisi server, sesi `__Host-doctest_session`, serta rantai hash audit SHA-256 tahan manipulasi per tenant.

---

## 2. Boardroom ROI, Tool Consolidation (11→1) & >80% Efficiency Benchmark

Consolidating 11+ fragmented legacy tools (Jira, Confluence, Word, Excel RTM, TestRail, SwaggerHub, Draw.io, Burp PDF trackers, SecOps Jira, Splunk audit scripts, and email approval threads) into one evidence-bound platform yields a modeled **87.3% unweighted average cycle-time reduction** (1,048 / 12 roles; >80% modeled reduction across every role).

> **Benchmark Notice:** All percentages below are *illustrative enterprise benchmark models*, not audited customer ROI claims or guaranteed outcomes.

| Role | Modeled Cycle-Time Reduction | Primary Legacy Friction Removed |
|---|---|---|
| **Platform Admin** | 86% | Manual tenant onboarding, role-matrix drift, ad-hoc DB access scripts |
| **Project Owner** | 84% | Cross-tool status chasing across specs, docs, security, QA, and UAT |
| **Business Analyst** | 88% | Manual citation copying and Word/Excel RTM v1→v2 impact tracking |
| **Product Manager** | 83% | Siloed scope, acceptance readiness, and release traceability reconciliation |
| **Solution Architect** | 87% | Keeping Draw.io, SwaggerHub, and ERD/DDL synchronized with requirements |
| **Developer** | 85% | Hunting authoritative versions and test contracts across fragmented wikis |
| **QA Engineer** | 91% | TestRail re-linking on churn and manual quality-gate evidence packaging |
| **UAT Approver** | 89% | Verifying email PDF sign-off packets match executed run digests |
| **Principal Documentation** | 93% | Manual bilingual dossier re-compilation and silent drift detection |
| **Red Team Penetration Testing** | 84% | Reconciling Burp PDFs, SecOps tickets, probes, and retest closures |
| **Auditor** | 92% | Reconstructing chronological chains from Splunk CSVs and email archives |
| **Viewer** | 86% | Waiting for analyst-assembled point-in-time executive PDF packs |

---

## 3. A–I Case Study: QRIS Cross-Border Instant Settlement v2.4 (BI-FAST ↔ PayNow)

Nine-stage operational walkthrough for `PT Nusantara Finansial Digital Tbk`:

| Stage | Recommended Persona | Exact Action | Observable Evidence Output |
|---|---|---|---|
| **A. Multi-Tenant & Role Scope** | Platform Admin / Project Owner | Confirm session via `GET /api/v1/me` and enforce separate QA, Principal Documentation, Red Team, UAT Approver, and Auditor memberships. | `__Host-doctest_session` cookie, `x-csrf-token` header, server-resolved 29-permission matrix. |
| **B. Source Intake & Legal Hold** | Project Owner | Upload PDF, DOCX, Markdown, JSON, CSV, HTML, or TXT specs (up to 25 MiB base64) via `POST /api/v1/projects/{projectId}/sources` with `Idempotency-Key`; flag regulated circulars `legal_hold = true`. | SHA-256 source digest, ordered chunks (`/chunks`), provenance check (`/verify`), `409 LEGAL_HOLD_ACTIVE` delete safeguard. |
| **C. Requirements & Chunk Citations** | Business Analyst / Product Manager | Author draft ISO 29148 requirements via `POST /requirements`, attach SHA-256 chunks via `PUT /evidence/{chunkId}` (max 100), and activate via `PATCH`. | Requirement v1 with `evidenceState = linked`, `chunkSha256` citations, and mutation audit record. |
| **D. 7-Kind Design & Test Studio** | Solution Architect / QA Engineer | Author `architecture`, `flow`, `erd_ddl`, `api_draft`, `test_strategy`, `test_scenario`, and `test_case` artifacts and link via `PUT /design-artifacts/{artifactId}/requirements/{requirementId}`. | Seven versioned artifacts showing `traceState = traced` against current requirement versions. |
| **E. Live RTM & Stale `v1 → v2` Refresh** | Business Analyst / Solution Architect / QA Engineer | Bump requirement (`PATCH` with `expectedVersion: 1` → v2), inspect `GET /rtm` for `stale`, update affected artifacts, and re-link against v2. | RTM exposes `stale` immediately on v2 bump and returns to `traced` once re-linked. |
| **F. Principal Documentation Compilation & Publish** | Principal Documentation | Compile bilingual `srs_dossier`, `api_arch_handbook`, `operations_runbook`, or `release_manual` via `POST /documentation-publications` and promote `draft → published` via `PATCH /documentation-publications/{publicationId}`. | Versioned `DocPublication` with `sourceManifestSha256`, `citationCount`, and `inSync: true`. |
| **G. Red Team PenTest Campaign & `RT-002` Retest Closure** | Red Team Penetration Testing | Execute `POST /security-assessments` (4 profiles, 6 live control probes), record finding `RT-002` via `POST /security-findings`, and advance `open → remediated_pending_retest → verified_closed` via `PATCH /security-findings/{findingId}`. | `SecurityAssessment.evidenceDigest` + `probeResults`; `RT-002` verified closed restoring `posture: hardened`. |
| **H. Live Orchestrator Quality Gate & UAT Sign-Off** | QA Engineer → UAT Approver | Execute `POST /test-runs` (`sandbox`, `staging`, or `pre_prod_apac`); separate UAT Approver records `POST /uat-signoffs` bound to the run digest. | `TestRun.evidenceDigest` equals `UatSignoff.evidenceSnapshotDigest` with gate metrics (`evidenceCoveragePct`, `rtmCoveragePct`, `staleTraceCount`). |
| **I. Independent Auditor SHA-256 Chain Verification** | Auditor | Execute `GET /api/v1/audit-events/verify` (`audit:verify`) walking sequence `#1` through docs publish, `RT-002` closure, and UAT sign-off. | `{ valid: true, checkedEvents }` confirming no `OUT_OF_ORDER`, `BROKEN_LINK`, or `HASH_MISMATCH`. |

**Ringkasan Bahasa Indonesia:** Alur A–I *QRIS Cross-Border Instant Settlement v2.4* (BI-FAST ↔ PayNow) menuntut bukti SHA-256 pada tiap tahap, resolusi tautan `stale` pasca revisi `v1 → v2`, publikasi dokumentasi dwibahasa dengan `inSync: true`, penutupan uji ulang temuan Red Team `RT-002`, pemisahan pelaksana uji QA (`execution:run`) dan pemberi persetujuan UAT (`uat:approve`), serta verifikasi rantai hash penuh oleh `Auditor` (`audit:verify`).

---

## 4. Multi-Role & Multi-Jobdesk Matrix (12 System Roles / 29 Permissions)

Read-only baseline (11 permissions): `tenant:read`, `workspace:read`, `project:read`, `source:read`, `job:read`, `requirement:read`, `design:read`, `execution:read`, `uat:read`, `docs:read`, `security:read`.

| Role | Grants | Additional Permissions Beyond Read-Only (11) | Separation-of-Duties Boundary |
|---|---|---|---|
| **Platform Admin** | 29 / 29 | All 18 privileged grants including `tenant:manage`, `session:revoke`, `audit:read`, `audit:verify`, `docs:publish`, `security:assess` | Break-glass administration; do not reuse for routine UAT or independent audits. |
| **Project Owner** | 26 / 29 | `workspace:manage`, `project:create/update/delete`, `membership:read/manage`, `audit:read`, `source:upload/delete`, `requirement:write`, `design:write`, `execution:run`, `uat:approve`, `docs:publish`, `security:assess` | Cannot execute `tenant:manage`, `session:revoke`, or `audit:verify`. |
| **Business Analyst** | 13 / 29 | `requirement:write`, `design:write` | Authors requirements & citations; cannot upload/delete sources, publish docs, assess security, run tests, or approve UAT. |
| **Product Manager** | 13 / 29 | `requirement:write`, `design:write` | Manages scope & traceability; cannot publish docs, assess security, run tests, approve UAT, or verify audit logs. |
| **Solution Architect** | 12 / 29 | `design:write` | Maintains architecture/flow/ERD/API drafts; cannot edit requirements, publish docs, assess security, or approve UAT. |
| **Developer** | 11 / 29 | None | Read-only governance inspection during implementation. |
| **QA Engineer** | 13 / 29 | `design:write`, `execution:run` | Authors test artifacts & runs suites; cannot write requirements or approve UAT. |
| **UAT Approver** | 12 / 29 | `uat:approve` | Independent release decision bound to `evidenceDigest`; cannot execute tests. |
| **Principal Documentation** | 12 / 29 | `docs:publish` | Compiles/publishes bilingual `srs_dossier`, `api_arch_handbook`, `operations_runbook`, `release_manual`; cannot alter requirements, designs, security findings, or approve UAT. |
| **Red Team Penetration Testing** | 12 / 29 | `security:assess` | Executes 4 assessment profiles & 6 control probes, manages `RT-###` findings; cannot modify source specs, requirements, docs, UAT sign-offs, or verify audit logs. |
| **Auditor** | 13 / 29 | `audit:read`, `audit:verify` | Read-only inspection + full SHA-256 chain verification; zero write permissions. |
| **Viewer** | 11 / 29 | None | Read-only stakeholder visibility within assigned scope. |

### Dedicated Module Operating Summaries

- **Principal Documentation (`docs:publish`):** Supports `docType` ∈ `{ srs_dossier, api_arch_handbook, operations_runbook, release_manual }`, `language` ∈ `{ en, id, bilingual }`, and lifecycle `draft → published → superseded`. Drift detection computes `inSync: true | false` by comparing the stored `sourceManifestSha256` against the live project state manifest.
- **Red Team Penetration Testing (`security:assess`):** Supports 4 offensive profiles (`owasp_asvs_l2`, `multi_tenant_rls_isolation`, `api_auth_csrf_idempotency`, `mas_trm_ojk_financial`), 6 live control probes (tenant RLS isolation, `__Host-doctest_session` cookie hardening, HMAC CSRF timing-safe validation, `Idempotency-Key` conflict defense, CSP/security headers & CORS allowlisting, and SHA-256 audit chain + Legal Hold block), OWASP/CWE-mapped findings (`RT-###`), and lifecycle `open → remediated_pending_retest → verified_closed | accepted_risk`.

---

## 5. ISO, OWASP, Global & APAC Alignment Posture

All mappings reflect engineering design alignment without claiming certification or legal compliance:

- **ISO/IEC/IEEE 29148** — Structured requirement lifecycle, optimistic versioning, SHA-256 chunk citations.
- **ISO/IEC/IEEE 42010** — Seven-kind architecture/design artifacts, bidirectional RTM, C4 docs, ADRs 001–010.
- **ISO/IEC/IEEE 29119** — Test strategy/scenario/case artifacts, deterministic `TestRun` quality-gate manifests, segregated UAT sign-offs.
- **ISO/IEC/IEEE 12207 & 15289** — End-to-end lifecycle governance summary and append-only records.
- **ISO/IEC 25010** — Strict Zod validation, canonical error envelopes, probes, durable idempotency.
- **ISO/IEC/IEEE 26514 / 26515** — Traceable bilingual Principal Documentation editions with `sourceManifestSha256` drift detection (`inSync`).
- **ISO/IEC 27001 / 27002** — Forced RLS, server-side sessions, HMAC CSRF protection, 12-role least-privilege RBAC, Red Team probes, SHA-256 audit chain.
- **ISO/IEC 27701** — Data classification, log redaction, Legal Hold override, coordinated deletion boundaries.
- **OWASP ASVS v4 L2** — Hashed session tokens at rest, `jose` OIDC/SAML verification, timing-safe CSRF, strict CSP/security headers, Red Team assessment profiles & CWE/OWASP findings.
- **WCAG 2.2 AA** — Sovereign Daylight high-contrast palette, semantic tables, keyboard navigation, accessible SVG descriptions.
- **GDPR & UU PDP No. 27/2022 (Indonesia)** — Tenant isolation, purpose-bound audit metadata, redacting logs, and open retention decisions without claiming legal compliance.

---

## 6. Live Local Startup (`API :3100` & `Web BFF :3001`)

Prerequisites: Node 22+, `pnpm 10.30.3`, PostgreSQL 17.

```sh
# 1. Install, verify quality gates, and build
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm validate:contracts
pnpm test
pnpm build

# 2. Bootstrap local PostgreSQL 17 DB, 12 roles / 29 permissions, doctest_forge_app, and demo seed
node scripts/bootstrap-live.mjs

# 3. Bundle runtime entrypoints (dist/bundles/api.mjs, worker.mjs, web.mjs)
pnpm bundle

# 4. Start API on :3100
DATABASE_URL=postgresql://doctest_forge_app@127.0.0.1:5432/doctest_forge \
ALLOWED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001 PORT=3100 \
  node dist/bundles/api.mjs

# 5. Start Web BFF on :3001 pointing to API :3100
API_BASE_URL=http://127.0.0.1:3100 PORT=3001 \
  node dist/bundles/web.mjs
```

Probes: `GET /api/v1/health` (liveness) and `GET /api/v1/ready` (readiness; returns `503` when PostgreSQL is unreachable).

---

## 7. REST `/api/v1` Quick Reference

All paths use camelCase JSON, `{ data, pagination }` list envelopes, and `{ error: { code, message, details? } }` errors. Mutations require `__Host-doctest_session` + `X-CSRF-Token` (issued via `GET /api/v1/me` response header `x-csrf-token`); retry-safe creates/compilations/runs additionally require `Idempotency-Key` (`^[A-Za-z0-9._:-]{8,200}$`).

- **Health & Identity:** `GET /health`, `GET /ready`, `GET /me`, `POST /auth/logout` *(runtime `http-app.ts`)*
- **Scope & Projects:** `GET /workspaces`, `GET/POST /projects`, `GET /projects/{projectId}`, `GET /projects/{projectId}/governance-summary` *(OpenAPI)*
- **Sources & Jobs:** `GET/POST /projects/{projectId}/sources`, `GET/DELETE /sources/{sourceId}` *(`DELETE` in OpenAPI)*, `GET /sources/{sourceId}/chunks`, `GET /sources/{sourceId}/verify`, `GET /ingestion-jobs/{jobId}` *(OpenAPI)*
- **Requirements & Evidence:** `GET/POST /projects/{projectId}/requirements`, `GET/PATCH /requirements/{requirementId}`, `PUT/DELETE /requirements/{requirementId}/evidence/{chunkId}`
- **Design Studio & RTM:** `GET/POST /projects/{projectId}/design-artifacts`, `GET/PATCH /design-artifacts/{artifactId}`, `PUT/DELETE /design-artifacts/{artifactId}/requirements/{requirementId}`, `GET /projects/{projectId}/rtm`
- **Principal Documentation *(OpenAPI)*:** `GET/POST /projects/{projectId}/documentation-publications` (`docs:read` / `docs:publish`), `PATCH /documentation-publications/{publicationId}` (`docs:publish`)
- **Red Team Penetration Testing *(OpenAPI)*:** `GET/POST /projects/{projectId}/security-assessments` (`security:read` / `security:assess`), `GET/POST /projects/{projectId}/security-findings` (`security:read` / `security:assess`), `PATCH /security-findings/{findingId}` (`security:assess`)
- **Execution & UAT *(OpenAPI)*:** `GET/POST /projects/{projectId}/test-runs`, `GET/POST /projects/{projectId}/uat-signoffs`
- **Audit Ledger:** `GET /audit-events` (`audit:read`), `GET /audit-events/verify` (`audit:verify`)

---

## 8. Troubleshooting Guide

| Symptom / Code | Root Cause | Resolution |
|---|---|---|
| `401 UNAUTHENTICATED` | Missing, expired, or revoked `__Host-doctest_session` cookie | Re-authenticate and verify cookie transmission via Web BFF `http://localhost:3001`. |
| `403 CSRF_FAILED` | Missing or mismatched `X-CSRF-Token` header | Read `x-csrf-token` from `GET /api/v1/me` and echo it on every `POST`, `PUT`, `PATCH`, and `DELETE`. |
| `403 FORBIDDEN` | Missing permission (e.g., Project Owner calling `/audit-events/verify` or Principal Docs calling `/requirements` mutation) | Verify assigned role and scope against Section 4; request properly segregated role membership. |
| `409 VERSION_CONFLICT` | Stale `expectedVersion` during concurrent edit | Re-fetch with `GET`, reconcile changes against latest `version`, and retry with current `expectedVersion`. |
| `409 INVALID_TRANSITION` | Mutating an `archived` requirement/artifact | Transition `archived → draft` first before changing fields or links. |
| `409 IDEMPOTENCY_KEY_REUSED` | Same `Idempotency-Key` reused with altered payload | Keep original payload on retries, or mint a new unique key for changed intent. |
| `409 IDEMPOTENCY_IN_PROGRESS` | Concurrent request with identical key still executing | Wait briefly and retry using the identical key and payload. |
| `409 LEGAL_HOLD_ACTIVE` | Attempted deletion of a source marked `legal_hold = true` | Keep record preserved; only delete after formal authorized release of Legal Hold. |
| `unlinked` vs `unavailable` vs `stale` | Missing evidence citation vs unresolvable source/chunk metadata vs outdated `linkedRequirementVersion` | Attach chunk (`unlinked`), verify/re-upload source (`unavailable`), or re-link artifact to latest requirement version (`stale`). |
| `inSync: false` | Documentation `sourceManifestSha256` drifted after upstream source, requirement, design, or test updates | Recompile new edition via `POST /documentation-publications`, publish it, and mark prior edition `superseded`. |
| `remediation_required` / `critical_exposure` | Open high/medium/low findings or attention probes vs active critical finding or exposed control probe | Remediate controls, move findings through `remediated_pending_retest → verified_closed` (or documented `accepted_risk`), and re-run assessment; freeze release promotion during `critical_exposure`. |
| `OUT_OF_ORDER` / `BROKEN_LINK` / `HASH_MISMATCH` | Audit ledger tampering, gap, or reordering detected by `AuditVerifier` | Halt releases, preserve database snapshot, and escalate immediately to security/audit governance. |
