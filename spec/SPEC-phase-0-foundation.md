# Fase 0 Design Specification: Enterprise Foundation

Status: proposed — stakeholder-approved direction; implementation approval pending
Date: 2026-12-20

## Objective

Build the foundation of DocTest Forge: a secure, multi-tenant, cloud-neutral enterprise web platform for authorized documentation-to-test automation. The Phase 0 gate is a working vertical slice proving login, workspace/project authorization, tamper-evident audit logging, API contracts, and a green CI pipeline. The platform must establish the provenance, security, lifecycle, and quality controls required by later SDLC/STLC phases.

The primary users are Platform Admins, Project Owners, contributors, UAT Approvers, Auditors, and Viewers. The platform's core trust rule is: source content and generated AI content are untrusted until validated and linked to evidence.

## Confirmed decisions

- Backend approach: modular monolith with Next.js frontend, NestJS backend, TypeScript contracts/workers.
- Data: PostgreSQL as system of record, pgvector-ready retrieval, Redis, S3-compatible object storage.
- Workflow: Temporal for durable, retryable, resumable jobs.
- API: REST with OpenAPI 3.1; SSE for job progress.
- Deployment: cloud-neutral; Docker Compose for local/small on-premises, Helm/Kubernetes for production targets.
- LLM: provider-agnostic adapter with hybrid policy based on data classification; self-hosted or approved no-retention provider for restricted data.
- Scale design input: 100 tenants, 200 concurrent users, 1,000 jobs/day. These are design targets, not measured capacity claims.
- Compliance posture: aligned with UU PDP Indonesia, GDPR-ready controls, ISO/IEC/IEEE and OWASP references; no certification or legal-compliance claim.
- Languages: Indonesian and English UI/output with workspace glossary support.
- MVP integration priorities: OIDC/SAML, GitHub/GitLab, Jira/Azure DevOps. Full connector scope is staged after Phase 0.
- Mobile target: Android and iOS; local emulator first, device-farm adapter later.
- Data policy: Public/Internal/Confidential/Restricted classification, configurable retention, production PII blocked from demo datasets, export/delete capability required.

### Approved Phase 0 implementation defaults

- Identity: OIDC is the primary login path; SAML uses a compatible adapter; Keycloak is the proposed local development IdP; sessions are server-side with secure opaque cookies.
- Authorization: fixed system roles from the product specification; permissions are explicit and scoped to tenant, workspace, and project; membership is stored and resolved server-side.
- Isolation: scoped repositories plus PostgreSQL Row-Level Security; vectors, object keys, logs, and generated AI context carry tenant scope.
- Audit: one hash chain per tenant; committed database sequence establishes event order inside the append transaction; ordinary retention does not delete audit events; legal hold is explicit.
- Privacy lifecycle: export/deletion workflows must cover PostgreSQL, pgvector, S3, Redis, Temporal payloads, and eligible telemetry; legal hold blocks deletion of held records.
- Deployment: provider-neutral in Phase 0; Temporal and S3 remain adapter-backed; cloud/KMS/collector-specific configuration is deferred.
- Mobile and connectors: Phase 0 is web/API foundation only; Android/iOS projects and the first Git/work-tracker connector are later-phase work.

## Architecture

```text
Next.js Web UI
       |
REST/OpenAPI 3.1 + SSE
       |
NestJS Modular Monolith
       |                 \
PostgreSQL + pgvector    Redis
       |                  |
S3/MinIO artifacts   Temporal workflows/workers
       |
OpenTelemetry + security/audit controls
```

The module boundaries and dependency direction are defined in `spec/capability-map.md`. The initial deployment is one application repository with separate API and worker processes, not a microservice mesh. Each module has explicit application contracts and cannot reach downstream implementation details. A module may be extracted only after measured scaling, security isolation, deployment cadence, or ownership evidence justifies it.

## Phase 0 scope

### In scope

1. Repository and monorepo skeleton with reproducible commands.
2. Shared TypeScript configuration, linting, formatting, schema validation, and API contract conventions.
3. Identity boundary with OIDC/SAML-ready provider interface, development adapter if required, secure session contract, and MFA delegation to the configured IdP.
4. Tenant, workspace, project, membership, role, permission, and quota foundation.
5. Authorization at every protected API resource, including tenant/project isolation tests.
6. Append-only audit events with canonical serialization, SHA-256 hash chain, verifier, and auditor read path.
7. OpenAPI 3.1 skeleton, structured error envelope, pagination conventions, health/readiness endpoint, and SSE progress contract.
8. PostgreSQL schema/migration foundation and non-production seed data.
9. Docker Compose local topology; Helm/Kubernetes deployment skeleton and CI build path.
10. ADR set, C4 diagrams, trust-boundary/threat model, data classification, retention design, and runbook skeleton.
11. CI pipeline: format/lint, typecheck, focused unit/integration tests, schema/OpenAPI validation, dependency/security checks, and container build.

### Out of scope for Phase 0

- Full document parsing/OCR/audio diarization.
- BRD/PRD/SRS generation and accuracy benchmark execution.
- Full brownfield crawling, mobile reverse engineering, and repository AST reconstruction.
- Test script generation and isolated test execution engines.
- UAT reports, release notes, screenshot manuals, and stale-manual detection.
- Production-ready device farm, all external connectors, and all LLM providers.
- Final production SLO proof, load-test results, DR drill, penetration test, and certification.

These remain in the phase roadmap from the supplied product specification.

## Security and privacy boundaries

Trust boundaries include browser/API requests, uploads and parsers, user-controlled URLs, repositories/APKs/IPAs, job payloads, external integrations/webhooks, LLM context/output, generated scripts, sandbox execution, artifact downloads, and database read-only introspection.

Required controls for Phase 0 design and contracts:

- Boundary validation with typed schemas; structured 422 errors for invalid payloads.
- Authorization on every protected request; no UI-only access control.
- Secure, HttpOnly, SameSite session cookies; CSRF control for state-changing session requests.
- Explicit CORS and security headers; no wildcard credentials.
- Secrets only through environment/secret manager interfaces; never committed or logged.
- Server-side URL fetching reserved for later ingestion and must enforce SSRF protection.
- Audit events exclude secrets and unnecessary PII.
- Tenant partitioning applies to relational data, vectors, object keys, logs, and generated context.
- Retention, export, and deletion are policy-driven; legal hold can override deletion where required.
- AI output is untrusted: parse, schema-validate, authorize, and encode before use.
- Generated test code is untrusted and will execute only in a later constrained sandbox.

## Data and audit model

Phase 0 establishes the minimum relational entities: Tenant, Workspace, Project, User/Identity, Role, Permission, Membership, AuditLog, and GenerationManifest placeholder. Later modules add Source, SourceChunk, Claim, Evidence, Requirement, Document, Test artifacts, Pipeline runs, Defects, UAT, Release, Manual, Discovery, AccuracyAudit, and integrations.

Audit events contain actor, tenant/workspace/project scope, action, target type/id, timestamp, request correlation id, before/after metadata where allowed, and hash-chain fields (`previousHash`, `eventHash`). Canonical JSON serialization is deterministic. The verifier must fail on changed, removed, or reordered events. Evidence files later use SHA-256 content hashes and immutable storage policy.

## API contract

All public API paths are versioned under `/api/v1`. Responses use camelCase. State-changing operations that can be retried must define idempotency behavior before implementation. List endpoints are paginated. All errors use:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to access this resource",
    "details": {}
  }
}
```

The API contract will define login/session, current identity, workspace/project listing, project membership/authorization, audit listing/export verification, health/readiness, and job-progress event shapes. Third-party responses are validated before use.

## SDLC/STLC alignment

| SDLC activity | Phase/platform control | STLC activity |
|---|---|---|
| Discovery | scope, authorization, assumptions, risks | test basis analysis |
| Requirements | typed contracts, requirement IDs later, ADR/spec | test plan and traceability basis |
| Architecture | C4, module boundaries, threat model | scenario/case design basis |
| Implementation | CI, typed modules, migrations | test data/environment preparation |
| Verification | unit/integration/contract/security checks | execution, defect evidence |
| Release | quality gates, approval, manifests | test report and closure |
| Operation | audit, observability, retention, DR roadmap | regression and monitoring |

The platform is aligned with ISO/IEC/IEEE 29148, 12207, 15289, 42010, 29119, 26514/26515; ISO/IEC 25010/25012; ISO 27001/27002, 27701, 9001, 19011; OWASP ASVS/Top 10/MASVS; and WCAG 2.2 AA. Alignment is a design objective, not certification.

## Testing strategy

- Unit tests: canonical serialization, hash-chain append/verify, policy decisions, schema validation, and authorization predicates.
- Integration tests: database migrations, tenant isolation, session/auth adapter boundary, audit persistence, and API error semantics.
- Contract tests: OpenAPI/schema validation and frontend/backend shared contract checks.
- E2E smoke: login → select workspace/project → perform authorized action → view audit entry → verify hash chain.
- Security tests: unauthorized cross-tenant access, role escalation, malformed input, CSRF/session settings, secret/log redaction, and audit tamper detection.
- Accessibility: foundation UI must target WCAG 2.2 AA; automated checks are expanded with the dashboard in later phases.
- Coverage target: core Phase 0 domain modules at least 80% unit coverage, subject to repository measurement rather than claim.

## Commands

The exact commands become authoritative after the repository manifest is created. Proposed contract:

```text
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm test -- --runInBand
pnpm test:integration
pnpm validate:contracts
pnpm build
pnpm audit
pnpm docker:compose:up
```

No command is claimed as executable until it exists in the repository and is run successfully.

## Quality gate

Phase 0 is complete only when all are demonstrated:

- Login demo succeeds through the configured identity boundary or explicitly labeled development adapter.
- Workspace/project RBAC permits allowed operations and denies cross-scope access.
- Tenant isolation tests pass.
- Audit log is append-only at the application contract and hash-chain verifier detects mutation, deletion, and reorder.
- OpenAPI contract validates.
- CI is green on the final commit.
- ADRs, C4, threat model, data policy, and runbook skeleton exist.
- No secrets are committed or emitted in logs/artifacts.
- Known limitations and unresolved integration/provider decisions are recorded.

## Assumptions

1. The platform is multi-tenant from the first persisted entity.
2. OIDC/SAML and MFA are identity-provider responsibilities; the product consumes verified identity claims and applies local authorization.
3. PostgreSQL is the system of record; object storage holds large artifacts.
4. Temporal is the intended workflow engine, but a final implementation dependency is subject to a dependency/license/runtime check before adoption.
5. Local development may use a development identity adapter; it cannot be used in production.
6. Production PII is excluded from demo/golden datasets unless an explicit policy permits a masked fixture.
7. Scale inputs are planning targets and require load testing before capacity claims.
8. Timeline, budget, and team size are not supplied; they do not alter this technical gate but affect delivery sequencing.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Over-scoping all seven goals into the foundation | High | Enforce Phase 0 boundary and later gates |
| Tenant isolation defect | Critical | Scoped repositories, authorization tests, database policy defense-in-depth |
| Audit chain gives false assurance | High | Canonical serialization, mutation/reorder tests, independent verifier |
| LLM/provider leakage | Critical | Classification policy, redaction, adapter allowlist, no provider call in Phase 0 |
| SSRF through future URL ingestion | High | Dedicated fetch boundary, DNS/private-range controls, no generic server fetch helper |
| Workflow dependency/vendor mismatch | Medium | ADR with proof-of-concept, license/security review, adapter boundary |
| Claims of ISO compliance without evidence | High | Use “aligned with”; maintain control/evidence matrix |
| Unmeasured scale assumptions | Medium | Load-test gates before capacity commitments |

## Open questions

- Exact identity provider and local development IdP.
- Cloud/on-prem target provider and required data residency regions.
- Approved LLM provider/model inventory and no-retention terms.
- Final timeline, budget, and delivery team capacity.
- Retention periods per data class and legal-hold authority.
- Whether Temporal is available under the organization's operational and licensing policy.
- Which of GitHub/GitLab and Jira/Azure DevOps is first connector implementation.

## Approval

This document must be approved before creating implementation plans or product code. Approval should cover the scope, architecture, capability boundaries, quality gate, and assumptions. Open questions may remain if explicitly accepted as deferred decisions; they must not be silently decided during implementation.
