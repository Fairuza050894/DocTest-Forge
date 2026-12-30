# DocTest Forge

Multi-tenant enterprise platform for traceable documentation-to-test automation.
Includes tenant/workspace/project RBAC (**12 fixed roles, 29 permissions**, adding
**Principal Documentation** and **Red Team Penetration Testing**), dynamic
tenant provisioning (`POST /api/v1/tenants`), source intake and SHA-256
provenance verification, requirements authoring with evidence citations,
7-kind design and test traceability with visual **C4 / PostgreSQL 17 ERD /
Zero-Trust Sequence** SVG diagrams (+ live DDL-to-ERD parser) and live RTM
staleness detection, **QA Automation & Human-Behavior Studio** with the complete **8-type QA
automation matrix** (`smoke_regression`, `standard_journey` E2E UI,
`api_contract`, `load_performance` with Grafana `.k6.js` export & safe
loopback-only micro-benchmarking, `adversarial_monkey` `135ms` double-click
race, `slow_network_chaos` 4G, `accessibility_keyboard` WCAG, and
`exploratory_crawler`), **1-Click Full 6-Type QA Suite** runner, **Live
Execution Stream Theater** (`Sovereign Live Stage` with progressive VU/p95 SVG
chart & timestamped monospace log), suite KPI strip, 4-strategy ranked
self-healing locator matrix, Web Vitals/anomaly forensics, combined Playwright
`.spec.ts` suite export, and 1-click defect
escalation (`POST /api/v1/qa-journeys/{id}/escalate`), **Authorized Brownfield Forensic Takeover & Authenticated CDP Crawler Lab**
dissecting HTML/PHP/jQuery DOM dumps, HAR traces, OpenAPI specs, cURL scripts,
and authorized live HTTPS/sandbox SPAs via a **2-Tier Engine** (Headless
Chrome CDP `cdp_chromium` with automatic pure-Node `http_cookie_jar` fallback,
zero-persistence ephemeral login `form_login`/`cookie_header`/`bearer_token`/origin-locked `workspace_env`,
REA (Reason → Explore → Act) role-tab selection, CDP keyboard `Input.insertText`,
sidebar accordion expansion, and Vue/Nuxt SPA router traversal up to `60` pages,
single-attempt fail-closed auth, immediate CAPTCHA halt, and `Fetch.enable`
SSRF sub-request interception) into a 5-axis Handover Scorecard, Exploration &
Auth Matrix, Blueprint Summary, inline interactive ERD SVG diagram, technical-debt smells, synthesized OpenAPI 3.1 + PostgreSQL 17
ERD DDL, full takeover promotion, and native **Forensic Audit `.pdf`** (with
mandatory ownership attestation), auto-compiled bilingual documentation dossiers
(**1-Click Compile All 4 Dossiers**, drift auto-sync, inline publish, and
embedded QA/Brownfield/12-probe Security/APM sections)
with native **zero-dependency `%PDF-1.4` export**,
**12-probe defensive security assessment** (`RLS-01`..`FIND-12`) mapped to
STRIDE / OWASP ASVS v4 L2 / API Top 10 / CVSS v4.0 risk indicators, an
interactive live test orchestration cockpit with **6-stage A–Z workflow
automation autopilot**, 6-point pre-flight auto-remediation (`Fix Stale`, `Sync Docs`),
ISO 25010 quality gates, segregated UAT release sign-offs,
**Datadog-style post-deploy APM monitoring** with clickable service drill-down,
`Live 5s` polling toggle, Incident Trace & Postmortem drawer (`Compile Runbook`),
and 1-click QA regression generation, tamper-evident
SHA-256 audit hash chains, OpenAPI 3.1 contracts, an interactive **Investor
Funding & 12-Role × Jobdesk Efficiency Simulator** paired with live measured
execution telemetry and a symmetric **10-stage (2×5) delivery pipeline** on `#overview`, and a bilingual (English / Bahasa
Indonesia) boardroom web console with an in-platform **8-chapter manual** across
**13 sidebar modules (`00`–`12`)** and a **12-stage (A–L) walkthrough**.

## Live Local Console

After provisioning PostgreSQL 17 and bundling:

```sh
pnpm build && pnpm bundle
ADMIN_DATABASE_URL=postgresql://127.0.0.1:5432/postgres node scripts/bootstrap-live.mjs
# Terminal 1 — API (port 3100)
NODE_ENV=development ENABLE_DEMO_MODE=true PORT=3100 DATABASE_URL=postgresql://doctest_forge_app@127.0.0.1:5432/doctest_forge ALLOWED_ORIGINS=http://localhost:3001,http://127.0.0.1:3001 node dist/bundles/api.mjs
# Terminal 2 — Enterprise Web UI & BFF (port 3001)
PORT=3001 API_BASE_URL=http://127.0.0.1:3100 node dist/bundles/web.mjs
```

Open `http://localhost:3001` to explore the 3 seeded enterprise tenants (or
provision a new isolated tenant via `+`), switch across all **12 role personas**,
inspect the **11 → 1 tool consolidation** benchmark (`87.3%` illustrative modeled
average effort reduction across all roles), walk through the **QRIS Cross-Border
Instant Settlement v2.4** A–K case study, export native `.pdf` boardroom packs,
and read the built-in 8-chapter bilingual platform manual.

## Requirements

- Node.js 22+
- pnpm 10.30.3 (`corepack enable`)
- PostgreSQL 17 for integration tests (`TEST_DATABASE_ADMIN_URL`, default
  `postgresql://localhost:5432/postgres`)
- Optional: Docker Compose for the local stack; Helm only for Kubernetes work

## Quick start

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate:contracts
```

Integration tests create and drop uniquely named disposable PostgreSQL
databases plus a non-privileged request role. They never touch an existing
database. `DATABASE_URL` is not used by tests; set `TEST_DATABASE_ADMIN_URL`
only when the default admin connection is wrong.

## Local stack

```sh
cp .env.example .env   # fill placeholders locally; never commit real values
docker compose -f infra/compose/docker-compose.yml --env-file .env up -d
```

See `infra/compose/README.md`.

## Repository map

- `apps/api` — HTTP boundary, controllers, error envelope, health routes
- `apps/web`, `apps/worker` — web and worker process boundaries
- `packages/contracts` — shared Zod contracts and OpenAPI 3.1
- `packages/database` — migrations, RLS, scoped repositories, seed
- `packages/identity-access` — OIDC/SAML/development adapters, sessions, policy
- `packages/tenant-project` — project and membership services
- `packages/audit` — canonical JSON, per-tenant hash chain, verifier
- `packages/platform` — health, correlation, idempotency, workflow/storage interfaces
- `spec/` — capability map and Phase 0 specification
- `docs/` — ADRs, architecture, threat model, operations runbook

## Documentation

- [Architecture context](docs/architecture/c4-context.md)
- [Container view](docs/architecture/c4-container.md)
- [Data flow](docs/architecture/data-flow.md)
- [Threat model](docs/architecture/threat-model.md)
- [Data classification and retention](docs/architecture/data-classification-retention.md)
- [Phase 0 runbook](docs/operations/phase-0-runbook.md)
- [Enterprise platform manual (EN / ID)](docs/operations/enterprise-platform-manual.md)
- [ADRs](docs/adr/)

## Security posture

Aligned with OWASP ASVS/Top 10, ISO/IEC 27001/27002 references, and
GDPR/UU PDP-ready controls. This repository makes no certification or legal
compliance claim. See `infra/ci/security-policy.md`.

## License

MIT
