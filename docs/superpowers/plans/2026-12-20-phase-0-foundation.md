# DocTest Forge Phase 0 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish a reproducible, secure, multi-tenant DocTest Forge foundation with login, scoped RBAC, tamper-evident audit logging, validated API contracts, deployment skeletons, and a green CI gate.

**Architecture:** Use a TypeScript monorepo with a Next.js web app, NestJS API, separate worker boundary, shared contract packages, PostgreSQL system of record, Redis, Temporal adapter, and S3-compatible artifact interface. Phase 0 remains a modular monolith: modules depend only on declared contracts and foundational modules; no microservice split is introduced.

**Tech Stack:** TypeScript, Next.js, NestJS, PostgreSQL, Prisma or another selected typed migration ORM after dependency review, Redis, Temporal adapter, Zod or equivalent boundary schemas, OpenAPI 3.1, pnpm workspaces, Docker Compose, Helm, Vitest/Jest, ESLint, Prettier, OpenTelemetry interfaces.

**Spec:** `spec/SPEC-phase-0-foundation.md`; capability boundaries: `spec/capability-map.md`

## Global Constraints

- Multi-tenant scope begins with the first persisted entity; all protected resources are tenant/workspace/project scoped.
- OIDC is the primary identity contract; SAML-compatible adapter is designed; MFA is delegated to the configured identity provider.
- Development identity must be visibly non-production and cannot be enabled by production configuration.
- Fixed system roles from the product specification are seeded; permission checks are explicit and scope-aware.
- Use scoped repositories plus PostgreSQL Row-Level Security as defense-in-depth; vectors, object keys, logs, and AI context are tenant-scoped.
- Audit uses one hash chain per tenant, with database sequence ordering inside the append transaction; audit deletion is not used to satisfy ordinary retention.
- Audit payloads exclude secrets and unnecessary PII; canonical serialization must be deterministic.
- All public APIs are under `/api/v1`, use camelCase, paginated lists, and one structured error envelope.
- Mutating operations that can be retried define idempotency behavior before implementation.
- LLM providers are not called in Phase 0; only policy and adapter boundaries are established.
- Use “aligned with”; never claim ISO certification or legal compliance.
- Production PII is excluded from demo/golden fixtures unless an explicit masked fixture policy is added.
- No secrets in source, fixtures, logs, CI output, or artifacts.
- No product code is added until this plan is approved.

## Review Focus

- Cross-tenant access through a valid user session must be denied even when a resource ID is guessed; Task 5 tests this.
- Concurrent audit writes must produce a verifiable per-tenant chain without ambiguous ordering; Task 6 tests this.
- A changed, removed, or reordered audit event must fail verification; Task 6 tests each mutation.
- A reused idempotency key with a different payload must fail rather than replaying the first response; Task 7 tests this.
- A malformed/expired identity callback or development identity configuration must fail closed and never grant production access; Task 4 tests this.

---

## File structure baseline

Create the following boundaries incrementally; do not create empty packages without a task that exercises them:

```text
apps/
  web/                 Next.js UI and accessibility smoke tests
  api/                 NestJS HTTP boundary and OpenAPI exposure
  worker/              Temporal worker process boundary
packages/
  contracts/           public API/domain schemas and shared types
  config/              validated environment configuration
  database/            Prisma/schema/migrations and scoped repositories
  identity-access/     identity adapter, session, authorization policies
  audit/               canonical events, append service, verifier
  platform/            health, correlation, storage/workflow interfaces
infra/
  compose/             local development topology
  helm/                Kubernetes chart and values
  ci/                  CI workflow definitions and security config
docs/
  adr/                 Phase 0 ADRs
  architecture/        C4, data flow, deployment, threat model
  operations/          local runbook and deployment notes
spec/
  capability-map.md
  SPEC-phase-0-foundation.md
tests/
  integration/         database/API boundary tests
  e2e/                 browser smoke tests
```

## Phase 0 tasks

### Task 1: Initialize reproducible monorepo and quality gates

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`
- Create: `tsconfig.base.json`, `.editorconfig`, `.gitignore`, `.env.example`
- Create: `eslint.config.*`, `prettier.config.*`
- Create: `apps/web`, `apps/api`, `apps/worker`, `packages/contracts`, `packages/config`, `packages/platform` package manifests and minimal entrypoints
- Create: `vitest.config.*` or the selected test configuration
- Test: `tests/tooling/repository-contract.test.ts`

**Interfaces:**
- Produces workspace scripts: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm validate:contracts`.
- Produces a validated configuration loader interface consumed by later tasks: `loadConfig(env: NodeJS.ProcessEnv): AppConfig`.

- [ ] **Step 1: Write the repository contract test** asserting all required workspace scripts exist, `.env.example` contains placeholders only, and TypeScript strict mode is enabled.
- [ ] **Step 2: Run `pnpm test tests/tooling/repository-contract.test.ts` and verify it fails because the repository is not initialized.**
- [ ] **Step 3: Create the workspace manifests, strict compiler settings, lint/format/test configuration, config package, and minimal package entrypoints.** Keep package scripts deterministic and avoid installing a dependency unless its use is covered by this plan.
- [ ] **Step 4: Run `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck`, `pnpm test tests/tooling/repository-contract.test.ts`, and `pnpm build`; all must pass.**
- [ ] **Step 5: Commit the repository foundation with `git add ... && git commit -m "initialize doctest forge monorepo"`.**

### Task 2: Define shared API/domain contracts and error semantics

**Files:**
- Create: `packages/contracts/src/ids.ts`
- Create: `packages/contracts/src/errors.ts`
- Create: `packages/contracts/src/pagination.ts`
- Create: `packages/contracts/src/identity.ts`
- Create: `packages/contracts/src/projects.ts`
- Create: `packages/contracts/src/audit.ts`
- Create: `packages/contracts/src/health.ts`
- Create: `packages/contracts/src/index.ts`
- Create: `packages/contracts/openapi.yaml`
- Test: `packages/contracts/src/*.test.ts`

**Interfaces:**
- `type TenantId`, `WorkspaceId`, `ProjectId`, `UserId`, `AuditEventId` branded IDs.
- `interface ApiError { error: { code: string; message: string; details?: unknown } }`.
- `interface Page<T> { data: T[]; pagination: { page: number; pageSize: number; totalItems: number; totalPages: number } }`.
- `CreateProjectInput`, `Project`, `ListProjectsQuery`, and authorization-aware project response schemas.
- `AuditEventInput`, `AuditEventRecord`, `AuditVerificationResult`.

- [ ] **Step 1: Write schema tests for valid/invalid IDs, error envelopes, pagination limits, project inputs, audit inputs, and health responses.** Assert malformed external data is rejected rather than coerced into a valid contract.
- [ ] **Step 2: Run the focused contract tests and confirm failure before implementations exist.**
- [ ] **Step 3: Implement branded IDs and boundary schemas with the selected validation library; export only stable input/output types and parsers.**
- [ ] **Step 4: Write OpenAPI 3.1 paths for `/api/v1/health`, `/api/v1/ready`, `/api/v1/me`, `/api/v1/projects`, and `/api/v1/audit-events` using the same schemas.**
- [ ] **Step 5: Run focused tests and `pnpm validate:contracts`; verify OpenAPI and runtime schemas agree.**
- [ ] **Step 6: Commit with `git commit -m "define phase zero api contracts"`.**

### Task 3: Establish database schema, migrations, and tenant context

**Files:**
- Create: `packages/database/schema.prisma` or selected ORM schema
- Create: `packages/database/migrations/*`
- Create: `packages/database/src/client.ts`
- Create: `packages/database/src/tenant-context.ts`
- Create: `packages/database/src/scoped-repositories.ts`
- Create: `packages/database/seed.ts`
- Test: `packages/database/src/*.test.ts`
- Test: `tests/integration/database-isolation.test.ts`

**Interfaces:**
- `interface TenantContext { tenantId: TenantId; workspaceId?: WorkspaceId; projectId?: ProjectId; actorId: UserId }`.
- `createScopedRepositories(context: TenantContext): ScopedRepositories`.
- Repositories expose only scoped methods for tenants, workspaces, projects, memberships, roles, permissions, sessions, and audit records.

- [ ] **Step 1: Write migration/schema tests asserting tenant, workspace, project, user identity, membership, role, permission, session, audit, and generation-manifest tables plus required unique/foreign-key constraints.**
- [ ] **Step 2: Run database tests against a disposable PostgreSQL instance; confirm failure before schema exists.**
- [ ] **Step 3: Implement the schema and migration with UUID/ULID IDs, timestamps, explicit tenant foreign keys, indexes for scope queries, and fixed role/permission seed records.** Do not store raw credentials or secrets.
- [ ] **Step 4: Enable PostgreSQL RLS policies for tenant-scoped tables.** The application transaction must set the tenant context; privileged migration/admin connections are separate and never used by request handlers.
- [ ] **Step 5: Implement `createScopedRepositories(context)` so every query includes scope and no repository accepts an unscoped resource lookup.**
- [ ] **Step 6: Run migration, seed, schema tests, and `tests/integration/database-isolation.test.ts`; verify tenant A cannot read/write tenant B data through repository or SQL paths.**
- [ ] **Step 7: Commit with `git commit -m "add tenant scoped database foundation"`.**

### Task 4: Implement identity adapter, secure session, and authentication boundary

**Files:**
- Create: `packages/identity-access/src/oidc-adapter.ts`
- Create: `packages/identity-access/src/saml-adapter.ts`
- Create: `packages/identity-access/src/development-adapter.ts`
- Create: `packages/identity-access/src/session-service.ts`
- Create: `packages/identity-access/src/claim-mapper.ts`
- Create: `packages/identity-access/src/index.ts`
- Modify: `packages/contracts/src/identity.ts`
- Test: `packages/identity-access/src/*.test.ts`
- Test: `tests/integration/authentication.test.ts`

**Interfaces:**
- `interface IdentityProvider { beginLogin(returnUrl: string): Promise<LoginRedirect>; handleCallback(input: unknown): Promise<VerifiedIdentity>; logout(sessionId: string): Promise<void> }`.
- `interface VerifiedIdentity { subject: string; email?: string; displayName?: string; tenantHints: string[]; assurance: 'MFA' | 'UNKNOWN' }`.
- `SessionService.create(identity: VerifiedIdentity): Promise<Session>` and `SessionService.revoke(sessionId: string): Promise<void>`.

- [ ] **Step 1: Write tests for valid callback verification, invalid signature/state/nonce, expired callback, logout revocation, secure cookie attributes, and production rejection of the development adapter.**
- [ ] **Step 2: Run focused auth tests and confirm failure.**
- [ ] **Step 3: Implement the provider interface and OIDC boundary using discovery/configuration validation; keep SAML behind the same interface.** Do not implement cryptography manually; use a maintained library selected after dependency review.
- [ ] **Step 4: Implement server-side sessions with opaque identifiers, secure HttpOnly SameSite cookies, bounded lifetime, revocation, and no auth tokens in browser storage.**
- [ ] **Step 5: Implement claim mapping without trusting client-supplied tenant/project claims; memberships are resolved from the database.**
- [ ] **Step 6: Run authentication integration tests and inspect response headers/cookies for the required security attributes.**
- [ ] **Step 7: Commit with `git commit -m "add identity and secure session boundary"`.**

### Task 5: Implement RBAC and protected project vertical slice

**Files:**
- Create: `packages/identity-access/src/authorization-policy.ts`
- Create: `packages/tenant-project/src/project-service.ts`
- Create: `packages/tenant-project/src/membership-service.ts`
- Create: `apps/api/src/auth/auth.controller.ts`
- Create: `apps/api/src/projects/projects.controller.ts`
- Create: `apps/api/src/common/error-filter.ts`
- Test: `packages/identity-access/src/authorization-policy.test.ts`
- Test: `tests/integration/project-rbac.test.ts`
- Test: `tests/e2e/login-project-audit.spec.ts` (audit hook is wired in Task 6)

**Interfaces:**
- `authorize(actor: ActorContext, action: PermissionName, resource: ResourceScope): AuthorizationDecision`.
- `ProjectService.create(input: CreateProjectInput, context: TenantContext): Promise<Project>`.
- `ProjectService.list(query: ListProjectsQuery, context: TenantContext): Promise<Page<Project>>`.

- [ ] **Step 1: Write an explicit role/permission matrix test for Platform Admin, Project Owner, Business Analyst/Product Manager/Solution Architect/Developer/QA Engineer, UAT Approver, Auditor, and Viewer.** Include allowed and denied operations at tenant/workspace/project scopes.
- [ ] **Step 2: Write API integration tests for unauthenticated, authenticated-but-forbidden, authorized, guessed foreign ID, pagination, and malformed input cases.**
- [ ] **Step 3: Implement policy evaluation as a pure function over verified actor context and resource scope; do not infer authorization from UI state or arbitrary claims.**
- [ ] **Step 4: Implement project create/list/read endpoints with boundary validation, scoped repository use, consistent errors, and pagination.**
- [ ] **Step 5: Add security headers, explicit CORS configuration, CSRF protection for cookie-backed mutations, request correlation IDs, and rate limiting hooks.**
- [ ] **Step 6: Run policy, integration, and browser smoke tests; prove a user from tenant A cannot access a known project ID in tenant B.**
- [ ] **Step 7: Commit with `git commit -m "add protected project rbac slice"`.**

### Task 6: Implement append-only per-tenant audit chain and verifier

**Files:**
- Create: `packages/audit/src/canonical-json.ts`
- Create: `packages/audit/src/hash-chain.ts`
- Create: `packages/audit/src/audit-service.ts`
- Create: `packages/audit/src/audit-verifier.ts`
- Create: `packages/audit/src/index.ts`
- Modify: `apps/api/src/projects/projects.controller.ts`
- Create: `apps/api/src/audit/audit.controller.ts`
- Test: `packages/audit/src/*.test.ts`
- Test: `tests/integration/audit-chain.test.ts`

**Interfaces:**
- `AuditService.append(input: AuditEventInput): Promise<AuditEventRecord>`.
- `AuditVerifier.verify(events: readonly AuditEventRecord[]): AuditVerificationResult`.
- `AuditService.list(context: TenantContext, query: AuditListQuery): Promise<Page<AuditEventRecord>>`.

- [ ] **Step 1: Write unit tests for deterministic canonical JSON, hash calculation, first event, chained event, changed payload, removed event, reordered event, and cross-tenant chain rejection.**
- [ ] **Step 2: Write an integration test that starts concurrent appends in one tenant and verifies sequence-ordered chain integrity after commit.**
- [ ] **Step 3: Implement canonical serialization with explicit field ordering and excluded secret/PII fields; calculate SHA-256 from prior hash plus canonical event payload.**
- [ ] **Step 4: Implement transactional append using a per-tenant sequence/serialization mechanism so each committed event has exactly one predecessor.** Audit records are append-only to request roles; only migration/admin controls may alter schema.
- [ ] **Step 5: Wire project creation and authorization-relevant actions to emit audit events without logging credentials, tokens, or raw sensitive content.**
- [ ] **Step 6: Implement auditor read and verification endpoint with pagination and no mutation path.**
- [ ] **Step 7: Run focused and integration tests, including the mutation cases; commit with `git commit -m "add tamper evident audit chain"`.**

### Task 7: Add idempotency and API operational semantics

**Files:**
- Create: `packages/platform/src/idempotency.ts`
- Create: `packages/platform/src/correlation.ts`
- Modify: `packages/contracts/src/errors.ts`
- Modify: `apps/api/src/projects/projects.controller.ts`
- Test: `packages/platform/src/idempotency.test.ts`
- Test: `tests/integration/api-operational-semantics.test.ts`

**Interfaces:**
- `IdempotencyStore.claim(key: string, requestHash: string): Promise<IdempotencyClaim>`.
- `IdempotencyStore.complete(key: string, response: StoredResponse): Promise<void>`.
- `IdempotencyStore.replayOrReject(key: string, requestHash: string): Promise<StoredResponse | IdempotencyConflict>`.

- [ ] **Step 1: Write tests for first claim, same-key/same-payload replay, same-key/different-payload rejection, in-flight duplicate response, concurrent claim race, and retention expiry.**
- [ ] **Step 2: Implement atomic claim with a unique key constraint in Redis or PostgreSQL; do not use check-then-insert.**
- [ ] **Step 3: Apply idempotency to project creation and any export/job mutation exposed in Phase 0; document non-idempotent operations explicitly.**
- [ ] **Step 4: Run operational semantics tests and verify structured `409`/`422` error codes.**
- [ ] **Step 5: Commit with `git commit -m "define retry safe api semantics"`.**

### Task 8: Add health, readiness, observability, and workflow/storage interfaces

**Files:**
- Create: `packages/platform/src/health.ts`
- Create: `packages/platform/src/observability.ts`
- Create: `packages/platform/src/workflow.ts`
- Create: `packages/platform/src/artifact-storage.ts`
- Create: `apps/api/src/health/health.controller.ts`
- Create: `apps/worker/src/main.ts`
- Create: `apps/worker/src/worker-runtime.ts`
- Test: `packages/platform/src/*.test.ts`
- Test: `tests/integration/health-readiness.test.ts`

**Interfaces:**
- `HealthService.checkLiveness(): HealthStatus`.
- `HealthService.checkReadiness(): Promise<ReadinessStatus>`.
- `WorkflowRunner.start<TInput, TResult>(definition: WorkflowDefinition<TInput, TResult>, input: TInput): Promise<JobHandle>`.
- `ArtifactStorage.put(input: ArtifactWrite): Promise<ArtifactRef>` and `ArtifactStorage.get(ref: ArtifactRef): Promise<ReadableStream>`.

- [ ] **Step 1: Write tests distinguishing liveness from readiness, including database/Redis unavailable states and no secret leakage in diagnostics.**
- [ ] **Step 2: Define OpenTelemetry-compatible correlation/span interfaces and no-PII logging rules without requiring a production collector in Phase 0.**
- [ ] **Step 3: Implement Temporal and S3-compatible interfaces behind adapters; do not make feature modules depend on vendor SDKs directly.**
- [ ] **Step 4: Implement API health/readiness and worker startup checks.**
- [ ] **Step 5: Run focused/integration checks and validate health responses against OpenAPI.**
- [ ] **Step 6: Commit with `git commit -m "add platform operational interfaces"`.**

### Task 9: Add Docker Compose, Helm skeleton, and CI pipeline

**Files:**
- Create: `infra/compose/docker-compose.yml`
- Create: `infra/compose/README.md`
- Create: `infra/helm/doctest-forge/Chart.yaml`
- Create: `infra/helm/doctest-forge/values.yaml`
- Create: `infra/helm/doctest-forge/templates/*`
- Create: `.github/workflows/ci.yml` or the repository's selected CI definition
- Create: `infra/ci/security-policy.md`
- Test: `tests/tooling/deployment-manifests.test.ts`

**Interfaces:**
- Compose services: web, api, worker, PostgreSQL, Redis, Temporal, and S3-compatible storage with development-only credentials.
- Helm values expose image tags, resource limits, database/Redis/storage endpoints, secret references, and allowed origins without embedding secrets.
- CI runs format/lint, typecheck, unit/integration tests, contract validation, dependency audit, secret scan, and container build.

- [ ] **Step 1: Write manifest tests asserting required services, health checks, non-root container expectations, resource limit fields, secret references, and no hardcoded credentials.**
- [ ] **Step 2: Implement Compose and Helm manifests with separate secret references and least-privilege defaults; keep provider-specific cloud resources out of the base chart.**
- [ ] **Step 3: Implement CI with frozen dependency install and fail-closed quality/security checks.** Pin the package manager version and do not blanket-approve dependency install scripts.
- [ ] **Step 4: Run manifest tests, `docker compose config`, Helm template/render validation, and the full CI-equivalent local command.**
- [ ] **Step 5: Commit with `git commit -m "add local and kubernetes deployment skeleton"`.**

### Task 10: Write Phase 0 ADRs, C4, threat model, and operational runbook

**Files:**
- Create: `docs/adr/ADR-001-modular-monolith.md` through the accepted Phase 0 ADR set
- Create: `docs/architecture/c4-context.md`
- Create: `docs/architecture/c4-container.md`
- Create: `docs/architecture/data-flow.md`
- Create: `docs/architecture/threat-model.md`
- Create: `docs/architecture/data-classification-retention.md`
- Create: `docs/operations/phase-0-runbook.md`
- Modify: `README.md`

**Interfaces:**
- Documentation names the exact module boundaries, trust boundaries, API version, identity/session contract, audit semantics, data policy, deployment assumptions, and unresolved decisions.

- [ ] **Step 1: Write ADRs for architecture, data, workflow, API, identity, isolation, audit integrity, LLM policy boundary, sandbox boundary, artifact storage, observability, and deployment.** Each includes context, decision, alternatives, consequences, and status.
- [ ] **Step 2: Write C4 context/container and data-flow descriptions that match `spec/capability-map.md` and the actual package boundaries.**
- [ ] **Step 3: Write a STRIDE-oriented threat model covering HTTP, uploads, URLs, integrations, LLM data, generated scripts, storage, and audit exports, with mitigations and residual risk.**
- [ ] **Step 4: Document data classes, retention/deletion/export/legal-hold assumptions, and the known limitation that exact retention periods remain open.**
- [ ] **Step 5: Write the local runbook and README quick start using only commands verified in the repository.**
- [ ] **Step 6: Run documentation link/path checks and review docs against the implemented contracts; commit with `git commit -m "document phase zero architecture and operations"`.**

### Task 11: Phase 0 end-to-end gate and independent review

**Files:**
- Modify: `tests/e2e/login-project-audit.spec.ts`
- Create: `tests/e2e/fixtures/identity.ts`
- Create: `tests/e2e/fixtures/project.ts`
- Create: `docs/verification/phase-0-gate.md`

**Interfaces:**
- Browser flow: login → workspace/project access → authorized project mutation → audit entry → auditor verification.
- Verification report records commands, commit/ref, pass/fail results, known limitations, and evidence locations.

- [ ] **Step 1: Write the browser E2E flow with separate allowed and denied roles and a tamper-verification assertion.**
- [ ] **Step 2: Run the focused E2E test against Compose; fix only issues in the Phase 0 scope.**
- [ ] **Step 3: Run final checks after the last edit: `pnpm lint`, `pnpm typecheck`, focused unit tests, integration tests, `pnpm validate:contracts`, deployment manifest validation, security/dependency audit, and the Phase 0 E2E test.**
- [ ] **Step 4: Record exact results in `docs/verification/phase-0-gate.md`; do not claim green checks without captured output.**
- [ ] **Step 5: Request independent code/security review of the complete Phase 0 diff.**
- [ ] **Step 6: Resolve all Critical and Required findings, rerun affected checks, and obtain stakeholder gate approval before starting Phase 1.**

## Checkpoints

### Checkpoint A — repository and contracts (after Tasks 1–2)

- [ ] Frozen install succeeds.
- [ ] Lint/typecheck/contract tests pass.
- [ ] OpenAPI validates.

### Checkpoint B — identity, tenancy, RBAC, audit (after Tasks 3–6)

- [ ] Auth boundary tests pass.
- [ ] Cross-tenant access is denied.
- [ ] Audit chain survives concurrent append and detects mutation.
- [ ] Browser vertical slice works.

### Checkpoint C — operations and deployment (after Tasks 7–10)

- [ ] Idempotency semantics pass.
- [ ] Health/readiness and no-secret logging checks pass.
- [ ] Compose and Helm render.
- [ ] CI-equivalent checks pass.
- [ ] ADR/C4/threat/runbook docs match implementation.

### Checkpoint D — Phase 0 gate (after Task 11)

- [ ] Login demo succeeds.
- [ ] RBAC and tenant isolation pass.
- [ ] Audit verification detects tampering.
- [ ] CI is green on the final revision.
- [ ] Verification report and known gaps are recorded.
- [ ] Independent review has no unresolved Critical/Required findings.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Empty repository has no established package manager or CI convention | Medium | Select pnpm in Task 1 and record it in ADR; change only before implementation begins |
| Identity provider is not selected | High | Implement stable provider interface and development adapter; keep provider-specific values in config; resolve before production |
| RLS and application scopes diverge | Critical | Test both repository and direct SQL paths, use transaction tenant context, keep admin connections separate |
| Concurrent audit append ordering is incorrect | Critical | Database sequence/transaction serialization plus concurrent integration test and independent verifier |
| Temporal/S3 dependency choice changes | Medium | Keep workflow/storage vendor SDKs behind interfaces; dependency/license review before install |
| CI scanner tools differ by hosting provider | Medium | Define scanner interface and blocking policy in repository CI; keep deployment-specific exporters configurable |
| Phase 0 expands into later product goals | High | Enforce task boundary and defer all later modules to capability map/phase gates |

## Open decisions to record before implementation

The stakeholder approved the default design direction. These operational details remain deferred but must be assigned before the relevant task begins:

- First production OIDC/SAML provider and local IdP configuration.
- Exact role-to-permission matrix values and membership administration policy.
- Final ORM/migration tool after dependency review.
- Exact retention periods and legal-hold authority.
- First cloud/on-prem target, residency regions, KMS/Vault, and collector.
- Temporal distribution/hosting and approved version.
- First Git provider and work-tracker connector.
- CI scanner products and blocking severity threshold.
- Timeline, budget, and team capacity.

No implementation task may silently convert these deferred items into an irreversible public contract; each decision is recorded in the relevant ADR before the affected feature ships.
