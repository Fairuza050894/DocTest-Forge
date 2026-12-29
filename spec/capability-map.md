# Capability Map: DocTest Forge V2

Status: active enterprise V2 baseline (aligned with engineering controls without claiming certification or legal compliance)

DocTest Forge is a multi-tenant enterprise web platform that turns authorized business and system sources into traceable documentation, visual architecture diagrams, human-behavior QA journeys, attested brownfield blueprints, native PDF 1.4 reports, non-destructive security assessments, post-deploy APM telemetry, UAT/release outputs, and auditable user manuals. A claim without cryptographic evidence is never presented as verified fact.

| Module ID | Responsibility | Depends on |
|---|---|---|
| `identity-access` | SSO (`jose` OIDC/SAML), `__Host-doctest_session` server sessions, HMAC CSRF, 12 fixed roles, 29 canonical permissions, authorization policy | — |
| `tenant-project` | Tenant, workspace, project, membership, quotas, lifecycle scope, **dynamic Tenant Provisioning** (`POST /api/v1/tenants`, global `tenant_registry` lookup, 12 personas, genesis audit `#1`, baseline APM services) | `identity-access` |
| `intake-evidence` | Source ingestion (25 MiB cap), byte-offset chunks, SHA-256 provenance, evidence links, Legal Hold (`409 LEGAL_HOLD_ACTIVE`) | `tenant-project` |
| `requirements-docs` | Claims, ISO 29148 requirements, optimistic versioning (`expectedVersion`), lifecycle state machine, chunk citations | `intake-evidence` |
| `design-traceability` | 7-kind engineering/QA studio, bidirectional RTM, stale detection, **C4/ERD Visual Architecture Diagrams** (C4 Context/Container SVG, PostgreSQL 17 Forced-RLS ERD SVG, live DDL→ERD parser, Zero-Trust Sequence SVG, `.svg` export) | `requirements-docs` |
| `qa-human-behavior-studio` | **QA Human-Behavior, Chaos & Exploratory Studio** (`#qa`, 5 `behaviorMode` options, optional `observedDomSnippet`, 11 action types incl. `double_click_race`/`keyboard_tab`/`paste_boundary`/`back_nav_probe`/`network_throttle`, 4-strategy `locatorCandidates` self-healing matrix, Web Vitals & anomaly forensics, `POST /qa-journeys/{id}/escalate`, Playwright `.spec.ts` export) | `requirements-docs`, `design-traceability` |
| `brownfield-discovery` | **Brownfield Forensic X-Ray, Authenticated CDP Crawler & Takeover Lab** (`#brownfield`, mandatory `ownershipAttested = true`, DNS-resolved SSRF blocklist + CDP `Fetch.enable` sub-request guard, 2-Tier `cdp_chromium` / `http_cookie_jar` multi-route exploration with zero-persistence ephemeral login `form_login`/`cookie_header`/`bearer_token`, 1-attempt fail-closed auth, CAPTCHA immediate halt, 6 `artifactKind` values incl. `html_dom`/`har_trace`/`live_sandbox_crawl`, `handoverVerdict` & 5-axis readiness scorecard, handover smells, DOM locator inventory, synthesized OpenAPI 3.1 & ERD DDL with live `#design` visualization, `GET /forensic-dossier.pdf`, full takeover pack promote) | `tenant-project`, `intake-evidence`, `requirements-docs`, `design-traceability` |
| `principal-documentation` | Bilingual dossiers (`srs_dossier`, `api_arch_handbook`, `operations_runbook`, `release_manual`), manifest SHA-256 drift detection (`inSync`), publication lifecycle, **Native PDF 1.4 Export** (pure-TS zero-dependency `%PDF-1.4` engine for dossiers and executive boardroom reports) | `requirements-docs`, `design-traceability`, `test-orchestration` |
| `red-team-security` | **12-Probe Defensive Security** (`#security`, strictly non-destructive probes `RLS-01`..`FIND-12` mapped to STRIDE, OWASP ASVS v4 L2 / API Top 10, CVSS v4.0 risk indicators, zero exploit payloads), `RT-###` finding triage & retest closure lifecycle | `identity-access`, `design-traceability`, `brownfield-discovery`, `principal-documentation` |
| `test-orchestration` | Test scripts, suites, 5-point pre-flight, ISO 25010 quality gates, immutable `TestRun.evidenceDigest` manifests | `design-traceability`, `qa-human-behavior-studio` |
| `uat-release-manual` | Segregated digest-bound UAT sign-offs, release notes, bilingual 8-chapter interactive manual (`#manual`, EN/ID), stale-manual detection | `test-orchestration`, `principal-documentation` |
| `post-deploy-monitoring` | **Post-Deploy APM Monitoring** (`#monitoring`, Datadog-style Golden Signals, 24-interval throughput/error & p50/p95/p99 latency charts, service health matrix, traced incidents linked to `REQ-ID`, simulate/mitigate/resolve loop, 1-click QA regression journey) | `test-orchestration`, `qa-human-behavior-studio`, `requirements-docs` |
| `accuracy-governance` | Confidence scores, evidence coverage metrics, stale-trace audits, modeled 11→1 ROI benchmarks, known gaps & honest limitations | `requirements-docs`, `test-orchestration`, `qa-human-behavior-studio` |
| `platform-operations` | Append-only SHA-256 audit hash chain (`AuditVerifier`), manifests, integrations, observability, retention/export/delete boundaries | All modules through explicit contracts |

## Dependency direction

Dependencies point toward foundational modules. Modules must not import implementation details from downstream modules. Cross-module communication uses typed application contracts and domain events. `platform-operations` provides infrastructure capabilities but does not own feature-domain decisions.

## Build order

`identity-access` → `tenant-project` (incl. `POST /api/v1/tenants`) → `intake-evidence` → `requirements-docs` → `design-traceability` (incl. C4/ERD SVG + DDL→ERD parser) → `qa-human-behavior-studio` & `test-orchestration` → `uat-release-manual`.

`brownfield-discovery`, `principal-documentation` (incl. pure-TS `%PDF-1.4` export), `red-team-security` (12 non-destructive defensive probes), `post-deploy-monitoring` (APM Golden Signals & incidents), and `accuracy-governance` build on those foundational contracts. `platform-operations` anchors cross-cutting audit integrity and operational boundaries.

## V1 → V2 boundary

Phase 0 established identity, project scope, RBAC, audit integrity, API contracts, deployment skeleton, and CI. V1 delivered intake, ISO 29148 requirements, 7-kind design/RTM, Principal Documentation, 6-probe security, orchestration, and UAT. V2 expands across 13 sidebar modules (`00`–`12`) adding dynamic tenant provisioning, C4/ERD diagrams + live DDL→ERD parser, QA human-behavior/chaos/exploratory studio (5 modes, 4-strategy self-healing matrix, defect escalation), SSRF-governed brownfield forensic X-Ray & takeover lab (6 artifact kinds, 5-axis scorecard, OpenAPI/ERD synthesis, forensic PDF dossier), pure-TS `%PDF-1.4` export, 12-probe defensive security (`RLS-01`..`FIND-12`), and Datadog-style post-deploy APM monitoring. QA filmstrips, Web Vitals, chaos anomalies, and APM telemetry run as deterministic built-in simulations rather than outbound Chromium clusters or external APM agents; external vendor domains are never actively probed.
