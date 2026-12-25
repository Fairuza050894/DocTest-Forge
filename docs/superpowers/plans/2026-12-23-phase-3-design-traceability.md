# DocTest Forge Phase 3 Design Traceability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver project-scoped design and test-design artifact authoring with trace links to requirements and a derived requirements traceability matrix (RTM) that reports requirement-version staleness.

**Architecture:** Add `packages/design-traceability` to the existing modular monolith. It owns artifacts, requirement links, and durable creation idempotency; consumes a public requirements-owned trace reader; and uses existing tenant transactions, project authorization, and transactional audit. Existing Node HTTP composition exposes seven operations without changing Phase 1/Phase 2 storage, workers, or requirement semantics.

**Tech Stack:** Existing TypeScript ESM, pnpm workspace, Zod 4, PostgreSQL/`pg`, Vitest, Node HTTP, OpenAPI 3.1. No new third-party runtime dependencies.

**Spec:** `spec/SPEC-phase-3-design-traceability.md`; design note: `docs/superpowers/specs/2026-12-23-design-traceability-design.md`. The spec is proposed for review; this plan is not authorization to write runtime code.

**Status:** Awaiting specification and implementation-plan review. No runtime implementation is authorized by this document alone.

**Locations:** This dated document is canonical, matching existing phase-plan convention. `tasks/plan.md` is a navigation pointer, not another plan; `tasks/todo.md` is the ordered execution checklist.

## Global Constraints

- Project-scoped artifacts only; no test execution, suites, pipeline runs, RTM export, frontend, LLM generation, review/approval workflow, baseline, artifact history, or artifact dependency graph.
- Tenant and actor come from verified sessions. Preserve membership scope, forced PostgreSQL RLS, tenant predicates, existing audit hash-chain and retention.
- Artifact kinds: `architecture`, `flow`, `erd_ddl`, `api_draft`, `test_strategy`, `test_scenario`, `test_case`.
- `design:read`: all ten fixed roles in scope. `design:write`: Platform Admin, Project Owner, Business Analyst, Product Manager, Solution Architect, QA Engineer only. Unknown roles fail closed.
- Create: draft/version 1. Transitions: draft → active/archived; active → draft/archived; archived → draft. Restore changes state only; archived field/link mutations fail.
- Title trimmed 1–200 Unicode code points; body trimmed 1–20,000. Strict objects, positive integer expectedVersion, no empty PATCH, pageSize maximum 100.
- Every actual artifact field/state/link mutation increments artifact version once. Equal-field PATCH, existing-link PUT at the same requirement version, and absent-link DELETE are no-ops only after authorization, expectedVersion and lifecycle checks: no version, updatedAt or mutation-audit change.
- Maximum 100 links per artifact and 100 links per requirement. Trace links mean "references"; neither `active` nor a link means approved, satisfied, verified, or covered by passing tests.
- `freshness: current | stale` compares recorded `linkedRequirementVersion` with the requirement's current version. Artifact `traceState`: `untraced | traced | stale`. RTM `traceState`: `untraced | traced | stale`.
- A link records the requirement version at insert/refresh. Repeated PUT at a different current version refreshes the recorded version, increments artifact version once, and audits a refresh. Requirement changes never silently retarget links.
- Preserve links if a requirement is archived; project deletion cascades domain rows under the existing lifecycle. Audit retention remains unchanged.
- Mutating POST requires durable, project-lifetime Idempotency-Key handling. Scope: tenant, actor, project, operation and client key; creation/result/audit/claim commit atomically; reauthorize every retry before replay.
- Audit metadata: IDs, artifact kind, old/new state/version, changed field names, requirement ID, old/new linked requirement version only. Never artifact title/body, requirement title/description, source text, artifact keys, raw idempotency keys or secrets.
- Existing Phase 1/Phase 2 limitations remain unchanged; no claim of cross-process ingestion or full roadmap module completion.

## Review Focus

1. Artifact and RTM reads must batch-resolve requirements and links without N+1 queries, and provider failures must be structured errors, never fabricated trace states.
2. Link, refresh, unlink and artifact edit races must serialize on the artifact lock and, for insert/refresh, the requirement lock. Link-cap and 100-per-requirement caps cannot be exceeded.
3. Same-tenant but different-project requirement IDs and foreign-tenant IDs must be 404/not found, including on RTM and link operations; failed writes leave no link, version or audit change.
4. Requirement edits after a link must produce stale reads without retargeting; explicit refresh must clear staleness only when it records the current version, and repeated same-version PUT must remain a no-op.
5. Idempotent create must reauthorize before replay, survive service reconstruction, replay the original normalized response, and roll back artifact/claim/audit atomically after injected audit failure.

## Execution and verification rules

All paths and commands below are relative to `../DocTest-Forge-repo`. Implement only after spec/plan approval and execution-method selection. Use an isolated execution workspace when required by the applicable skill.

For each task: write the specified regression tests first, implement the complete slice statically, then run its focused command after the final edit. A task passes only with executable assertions, not comment-only tests. Scoped database tests use `createDisposableDatabase`; fixture setup may use privileged `db.pool`, but all request/RLS assertions use non-superuser `db.appPool` and `configureDatabase(db.appPool)`. Missing tenant context on an admin connection proves nothing.

Set `TEST_DATABASE_ADMIN_URL` to the existing local disposable-test-capable PostgreSQL URL; never production. Test races use two connections and explicit barriers/lock observation, bounded statement timeouts and cleanup in finally; never sleeps or unbounded waits. Keep fixtures minimal: seed 99 links for cap races rather than ingesting large unrelated fixtures.

Commands are prospective, not results. Existing repository gates are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm bundle`, `pnpm validate:contracts`, `pnpm audit --audit-level=high`. Do not weaken them. Interactive verification uses affected tests/callers and the specified static/package checks; whole-suite execution stays with existing CI or separately requested release verification. `validate:contracts` is TypeScript checking, not an OpenAPI validator; OpenAPI behavior is checked in its test file.

Commit checkpoints are proposed, not authorization to commit now. If committing during approved execution, use the eval `commit` namespace and only task-owned lines; never git add/commit unrelated user changes.

## Dependency order and file ownership

`1 contracts → 2 permissions → 3 migration → 4 repositories → 5 requirement trace reader → 6 create/read → 7 edits → 8 links and RTM → 9 controller → 10 routes → 11 OpenAPI → 12 evidence`.

Task 2 joins before Task 6. Task 5 joins before Task 6 and depends on Task 1 plus existing requirement persistence. Tasks 2/3/5 have separable files after contract agreement, but execution is sequential by default; no parallel editing of package manifests, exports, shared tests or lockfile.

| Owner | Files/responsibility |
|---|---|
| Contracts | `packages/contracts/src/traceability.ts`, adjacent test, `src/index.ts` |
| Authorization | `packages/identity-access/src/authorization-policy.ts`, its test, `packages/database/src/seed.ts` |
| Schema | `packages/database/migrations/0004_design_traceability.sql`, `tests/integration/traceability-schema.test.ts` |
| Persistence | `packages/design-traceability/package.json`, `src/index.ts`, `src/trace-repositories.ts`, `tests/integration/traceability-repositories.test.ts`, `pnpm-lock.yaml` |
| Requirement boundary | `packages/requirements-docs/src/requirement-trace-reader.ts`, `src/index.ts`, `tests/integration/requirement-trace-reader.test.ts` |
| Domain | `packages/design-traceability/src/errors.ts`, `src/trace-service.ts`, public index, `tests/integration/traceability-service.test.ts` |
| Transport | `apps/api/src/design-traceability/design-traceability.controller.ts`, `tests/integration/traceability-api.test.ts`, `apps/api/src/common/http-app.ts`, `apps/api/src/index.ts`, `apps/api/package.json`, lockfile |
| API contract | `packages/contracts/openapi.yaml`, `packages/contracts/src/openapi.test.ts` |
| Delivery evidence | `docs/verification/phase-3-gate.md`, approved spec status, execution checklist |

No runtime file is created during this planning task. New test paths below are planned files, not claims they already exist.

---

## Task 1: Strict traceability contracts

**Dependencies:** None. **Scope:** Medium, 3 files.

**Files:** Create `packages/contracts/src/traceability.ts`, `packages/contracts/src/traceability.test.ts`; modify `packages/contracts/src/index.ts`.

**Interfaces produced:** Branded `DesignArtifactIdSchema`/`DesignArtifactId`; `DesignArtifactKindSchema`, `DesignArtifactStateSchema` (`draft | active | archived`), `TraceStateSchema` (`untraced | traced | stale`), `TraceFreshnessSchema` (`current | stale`); title/body/kind-state schemas; strict `CreateDesignArtifactInputSchema`, `UpdateDesignArtifactInputSchema`, `TraceLinkInputSchema`, `PutTraceLinkBodySchema`, `RemoveTraceLinkInputSchema`, `ListDesignArtifactsQuerySchema`, `ListRtmQuerySchema`; `DesignArtifactSchema`, `DesignArtifactRequirementSchema`, `DesignArtifactSummarySchema`, `DesignArtifactDetailSchema`, `DesignArtifactPageSchema`, `RtmArtifactLinkSchema`, `RtmRowSchema`, `RtmPageSchema` and inferred types. Reuse existing `RequirementIdSchema`, `ListPageQuerySchema`, and `PageSchema`; do not add approval, verification, coverage or execution fields.

- `TraceLinkInput = { expectedVersion, requirementId }`; PUT body = `{ expectedVersion }`, adapted with the path requirementId. Remove input = `{ expectedVersion }`, requirementId remains in path.
- Artifact record fields and limits exactly match the spec's Contracts table. Summary = Artifact + traceState + requirementLinkCount; detail additionally has requirements array max 100. RTM row = requirement identity/state/version, traceState, artifacts array max 100 of RTMArtifactLink.
- List query permits page/pageSize/optional kind/optional state; RTM query permits page/pageSize only. Unknown fields, empty PATCH, invalid version, unsupported kind/state and over-limit arrays fail validation.

- [ ] Write tests named `trims and bounds Unicode artifact content`, `accepts only the seven artifact kinds and three states`, `rejects client-owned and unknown fields`, `rejects empty patch and invalid versions`, and `parses bounded trace summaries, details and RTM rows`. Assert 1/200/201 title, 1/20000/20001 body, ASCII and astral code points, blank/whitespace content, invalid/missing IDs, zero/negative/fractional/missing versions, unknown properties, page 0/pageSize 101, valid defaults, and forbidden approval/coverage/execution fields.
- [ ] Implement schemas and exports. Count code points with an allocation-free bounded `for...of`, trim before checking, use `z.strictObject`, and keep lifecycle transition rules out of stateless schemas.
- [ ] Verify: `pnpm exec vitest run packages/contracts/src/traceability.test.ts && pnpm validate:contracts`.
- [ ] Review/commit checkpoint: `define design traceability contracts`.

**Acceptance:** Server-owned fields cannot be set by callers; all schema boundaries pass; link, response and RTM schemas agree with the spec.

## Task 2: Scoped design permission grants

**Dependencies:** Task 1. **Scope:** Medium, 3 files.

**Files:** Modify `packages/database/src/seed.ts`, `packages/identity-access/src/authorization-policy.ts`, `packages/identity-access/src/authorization-policy.test.ts`.

**Interfaces:** Existing `SYSTEM_PERMISSIONS`, `AUTHORIZATION_PERMISSIONS` and `ROLE_PERMISSION_MATRIX` gain `design:read` and `design:write` without changing `authorize`/`permissionsFor` signatures.

- [ ] Extend the explicit role expectation matrix and permission count from 19 to 21. Test all ten roles across tenant/workspace/project scopes, foreign tenant, sibling project/workspace and unknown roles; exactly Platform Admin, Project Owner, Business Analyst, Product Manager, Solution Architect and QA Engineer can write.
- [ ] Update policy and seed together; READ_ONLY gains `design:read` for every role; `design:write` additions do not grant upload/delete/requirement-write permissions that a role did not already have. Preserve scope semantics and seed convergence.
- [ ] Verify: `pnpm exec vitest run packages/identity-access/src/authorization-policy.test.ts tests/integration/project-rbac.test.ts tests/integration/database-isolation.test.ts`.
- [ ] Review/commit checkpoint: `grant scoped design permissions`.

**Acceptance:** Seed/policy drift test passes with explicit expectations; unknown/out-of-scope roles fail closed; existing requirement permissions remain unchanged.

## Task 3: Schema and RLS invariants

**Dependencies:** Task 1. **Scope:** Medium, 2 files.

**Files:** Create `packages/database/migrations/0004_design_traceability.sql`, `tests/integration/traceability-schema.test.ts`.

**Persistence contract:**
- `design_artifacts`: spec fields in snake_case, UUID primary key, draft/v1 defaults, positive version, kind/state checks, content checks using PostgreSQL `char_length`, tenant/project/user composite foreign keys, unique `(tenant_id,id)` and `(tenant_id,project_id,id)`.
- `design_artifact_requirements`: internal UUID id plus tenant_id/project_id/artifact_id/requirement_id, linked_requirement_version positive, linked_by/linked_at, composite owner FK `(tenant_id,project_id,artifact_id)` → design_artifacts and composite requirement FK `(tenant_id,project_id,requirement_id)` → requirements, tenant-scoped linked_by FK, unique `(tenant_id,artifact_id,requirement_id)`. Index `(tenant_id,requirement_id)` for RTM and `(tenant_id,artifact_id)` for detail reads. The requirements table already has unique `(tenant_id, id)` and `(tenant_id, project_id, id)`, so the requirement FK needs no new unique index.
- `design_artifact_create_idempotency`: tenant_id/project_id/actor_id/operation/idempotency_key primary scope; operation fixed to `design_artifact.create`; normalized request_hash; nullable result fields are all-null together or completed together; completed artifact reference uses a composite project-owner FK; no TTL/eviction. Claim and completion never commit separately. On a duplicate conflict, the transaction waits on the unique key until the winner commits or rolls back, then performs a fresh READ COMMITTED claim read; it does not use an in-memory lock or retry loop.
- All three tables ENABLE/FORCE RLS with the established `nullif(current_setting('app.tenant_id',true),'')::uuid` policy, explicit tenant predicates in consumers, and project ownership cascade. Reuse existing request-role provisioning after migration; do not assume grants apply automatically to new tables on existing installations.

- [ ] Test `isolates all three domain tables without tenant context`, `rejects cross-tenant insert and update`, `rejects cross-project artifact and requirement references`, `counts astral code points`, `rejects duplicate trace links and claims`, and `cascades artifact project ownership`. Use the app role for RLS, admin only for fixtures/constraint-only checks. Audit FKs can prevent project deletion when retained events exist; prove cascade on a deletable fixture without removing that safeguard.
- [ ] Write the migration without modifying old migrations. Add checks for content lengths/kind/state/version, idempotency completion consistency, and composite FKs. Database checks must match code-point limits; application normalization trims before persistence.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-schema.test.ts tests/integration/requirements-schema.test.ts tests/integration/database-isolation.test.ts`.
- [ ] Review/commit checkpoint: `add design traceability ownership and RLS schema`.

**Acceptance:** Fresh migrations and repeated migration application succeed; raw app-role missing-context reads expose zero rows; invalid associations and boundary data are rejected.

**Checkpoint A:** Tasks 1–3 contract/permission/schema checks green. Review tenant ownership and the approved role matrix before domain work.

## Task 4: Tenant-scoped repositories and package wiring

**Dependencies:** Tasks 1/3. **Scope:** Medium, 5 files.

**Files:** Create `packages/design-traceability/package.json`, `src/index.ts`, `src/trace-repositories.ts`, `tests/integration/traceability-repositories.test.ts`; update `pnpm-lock.yaml` through pnpm.

**Package:** Match existing private ESM workspace package/export pattern. Internal dependencies: contracts/database/audit/requirements-docs/tenant-project/platform; reuse existing pg/Zod versions only when imported. No runtime dependency additions outside the workspace/current stack.

**Interfaces produced in trace-repositories.ts:**
- `TraceContext = { tenantId: TenantId; actorId: UserId; requestId?: string }`.
- `createTraceRepositories(context: TraceContext): TraceRepositories` captures tenant/actor; `transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T>` delegates to `withTenantTransaction`.
- Transaction-participating artifact methods all take caller `client` first and never open a nested transaction: `findArtifactById(client,id): Promise<DesignArtifact|null>`, `lockArtifactById(client,id): Promise<DesignArtifact|null>`, `createArtifact(client,projectId,input): Promise<DesignArtifact>`, `updateArtifact(client,id,expectedVersion,patch): Promise<DesignArtifact|null>`, `listArtifactsByProject(client,projectId,query): Promise<Page<DesignArtifact>>`.
- Links: `listArtifactLinks(client,artifactId): Promise<DesignArtifactRequirement[]>`, `listArtifactLinksForArtifacts(client,ids): Promise<DesignArtifactRequirement[]>`, `countArtifactLinks(client,artifactId): Promise<number>`, `countRequirementLinks(client,requirementId): Promise<number>`, `insertArtifactLink(client,input): Promise<boolean>`, `refreshArtifactLink(client,artifactId,requirementId,nextRequirementVersion): Promise<boolean>`, `deleteArtifactLink(client,artifactId,requirementId): Promise<boolean>`, `listLinksForRequirements(client,requirementIds): Promise<DesignArtifactRequirement[]>`.
- Idempotency: `claimCreate(client,projectId,key,requestHash): Promise<'claimed'|'existing'>`, `findCreate(client,projectId,key): Promise<ArtifactCreateRecord|null>`, `completeCreate(client,projectId,key,result): Promise<void>`. `ArtifactCreateRecord` names requestHash and nullable responseBody; operation constant is `design_artifact.create`, actor from context. `claimCreate` uses `INSERT ... ON CONFLICT DO NOTHING`: after a conflict, its caller reads the completed claim in a fresh READ COMMITTED statement because the unique-index wait ends when the winner commits or rolls back. Reuse existing `hashRequest`; raw keys and response bodies stay out of audit.

- [ ] Write repository tests with exact returned records and persisted state assertions: stable ordering with equal timestamps; kind/state-filtered page totals; tenant isolation; version CAS one winner; duplicate link false; batched links scoped to requested artifact/requirement IDs; refresh update; claim uniqueness and completion; astral boundary round trip. Repositories do not hide same-tenant sibling-project rows automatically: authorization is the service's job; list methods filter exactly their project/artifact/requirement arguments.
- [ ] Implement parameterized SQL with explicit tenant predicates, row mapping, and `FOR UPDATE` on lock methods. Artifact update increments once using a version predicate and updates actor/time. Batch link reads use one query, not per-artifact calls. SQL identifiers in dynamic PATCH come from a fixed internal allowlist, never input keys.
- [ ] Install only workspace links/lockfile changes via `pnpm install --offline` if cache permits; otherwise normal `pnpm install` with no version upgrades. Export repository/context contracts. Do not add unused wrappers or independently committed pending claims.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-repositories.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `add tenant scoped design traceability repositories`.

**Acceptance:** Callers can combine artifact/link/claim operations on one client; all mutation methods roll back with that transaction; pagination is deterministic and filtered before counting.

## Task 5: Public requirement trace reader

**Dependencies:** Task 1 and existing requirements persistence. **Scope:** Medium, 3 files.

**Files:** Create `packages/requirements-docs/src/requirement-trace-reader.ts`, `tests/integration/requirement-trace-reader.test.ts`; modify `packages/requirements-docs/src/index.ts`.

**Public interfaces:**
- `TraceableRequirement = { requirementId: RequirementId; projectId: ProjectId; title: string; state: RequirementState; version: number }`.
- `RequirementTraceReader.resolveMany(client: PoolClient, scope: { tenantId: TenantId; projectId: ProjectId }, requirementIds: readonly RequirementId[]): Promise<ReadonlyMap<RequirementId, TraceableRequirement>>`.
- `RequirementTraceReader.lockForTrace(client: PoolClient, scope: { tenantId: TenantId; projectId: ProjectId }, requirementId: RequirementId): Promise<TraceableRequirement | null>`.
- `RequirementTraceReader.listPage(client: PoolClient, scope: { tenantId: TenantId; projectId: ProjectId }, query: ListPageQuery): Promise<Page<TraceableRequirement>>`.
- `createRequirementTraceReader(): RequirementTraceReader` exported publicly. All methods use the caller's already tenant-scoped transaction. They do not authorize actors independently: the traceability service first resolves current project visibility and permissions using `ProjectService`. `requirements-docs` owns these exports; `design-traceability` imports only this module and its public types.

A requirement is returned only if its tenant and project identities agree with the scope; `resolveMany` returns only requested valid IDs, and `lockForTrace` takes `FOR UPDATE` on the requirement row while remaining compatible with existing requirement update locking. `listPage` uses stable createdAt descending then id descending ordering and the existing list pagination envelope. Empty input returns empty without querying. Missing/foreign-project rows are omitted/null; database errors propagate. Return only identity/title/state/version metadata, never requirement descriptions or evidence.

- [ ] Test same-project/tenant resolution, foreign tenant/project real IDs, missing requirement, locked row visibility to a competing transaction, empty/mixed batch, deterministic pagination with equal timestamps, and payload exclusion of descriptions/source text. Confirm that a requirement update waiting on `lockForTrace` sees the committed link and that reader failure propagates without producing a result page.
- [ ] Implement and export the reader with tenant predicates on every participating query, no imports from design-traceability, and no requirements SQL in the downstream package. Verify the lock is held by the caller's transaction until commit/rollback.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirement-trace-reader.test.ts tests/integration/requirements-repositories.test.ts tests/integration/requirements-service.test.ts`.
- [ ] Review/commit checkpoint: `expose scoped requirement trace reader`.

**Acceptance:** Only scoped current requirement identity/version/title/state resolve; reads batch in one query; requirement edit locks remain compatible.

**Checkpoint B:** Tasks 4/5 pass. Review transaction participation, lock order and provider failure behavior before service integration.

## Task 6: Artifact create/read with durable idempotency

**Dependencies:** Tasks 2/4/5. **Scope:** Medium, 4 files.

**Files:** Create `packages/design-traceability/src/errors.ts`, `src/trace-service.ts`, `tests/integration/traceability-service.test.ts`; modify `src/index.ts`.

**Interfaces:** `TraceService` constructor accepts `{ projects: Pick<ProjectService,'getById'>; repositories:(context:TraceContext)=>TraceRepositories; requirementReader: RequirementTraceReader; audit: Pick<AuditService,'appendInTransaction'> }`.
- `createArtifact(projectId: ProjectId, input: CreateDesignArtifactInput, key: string, context: TraceContext): Promise<{ artifact: DesignArtifactDetail; replayed: boolean }>`.
- `listArtifacts(projectId: ProjectId, query: ListDesignArtifactsQuery, context: TraceContext): Promise<Page<DesignArtifactSummary>>`.
- `getArtifactById(id: DesignArtifactId, context: TraceContext): Promise<DesignArtifactDetail>`.
- Errors: `TraceNotFoundError`, `TraceAccessError`, `TraceVersionConflictError`, `TraceTransitionError`, `TraceLinkLimitError`, `TraceIdempotencyConflictError`, `TraceRequirementUnavailableError`. Validation uses existing Zod errors at boundaries; unexpected DB/audit/provider errors propagate to generic 500 rendering.

- [ ] Write tests proving all six editor roles can create; readers get/list; revoked/unknown/wrong-scope roles fail closed; valid foreign IDs are not found; list kind/state/order/page totals; detail/list exclude requirement descriptions/source text and derive untraced/traced/stale correctly from links. Include an unavailable linked requirement simulated through a stubbed reader and assert a structured error, not a fabricated state.
- [ ] Implement create/list/get with server-resolved `ProjectService` visibility and `project.permissions`. Missing/out-of-scope project/artifact → not found; visible project lacking mutation permission → access error. For ID reads, tenant-scoped lookup precedes project authorization; never return that row before visibility succeeds. Batch-load artifact links and resolve distinct requirements once for each page.
- [ ] Implement idempotency with the unique database claim in the creation transaction. Scope includes operation constant, project and actor. Hash parsed normalized input with `hashRequest`. `INSERT ... ON CONFLICT DO NOTHING` waits for an uncommitted duplicate; after the winner commits, read and compare its completed claim in a new READ COMMITTED statement, then replay the original 201 body. If the winner rolls back, the waiter can claim/create. No process cache, TTL, background task, committed pending claim or in-flight error class is needed. Reauthorize before every claim/replay; store the original response, not a reconstruction of later edited content.
- [ ] Test normalized retries, different payload conflict, different actors/projects using the same key, service reconstruction replay, replay after subsequent content change, replay after membership revocation, simultaneous identical/conflicting requests, and winner audit-failure rollback followed by successful retry. Assert exact artifact and mutation-audit count (one on success, zero after failed create) and no persisted pending claim.
- [ ] Append `design_artifact.created` in the same transaction using metadata allowlist only. Inject audit failure and assert artifact/claim/audit all absent. Stored replay response may contain artifact content as the original API response, never requirement descriptions or source text; the idempotency key never enters audit.
- [ ] Implement the winning-claim protocol in `trace-service.ts`: after `claimCreate` returns `existing`, the transaction re-reads the claim in a new READ COMMITTED statement, compares its request hash, and returns the stored 201 body without recreating. A concurrent conflict that still has no completed response surfaces as a retryable conflict/in-progress safe 409; it is never treated as a new create. Roll back only the losing caller's transaction; preserve the winner's committed artifact and claim.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-service.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `implement durable design artifact creation and reads`.

**Acceptance:** Concurrent identical callers return one stable result, one artifact and one mutation audit. No replay bypasses current authorization. Empty-link reads do not call the requirement reader. A winner's audit failure leaves no artifact, claim, or audit row; a subsequent attempt can create once.

## Task 7: Optimistic artifact field/state edits

**Dependencies:** Task 6. **Scope:** Small, 2 files.

**Files:** Modify `packages/design-traceability/src/trace-service.ts`, `tests/integration/traceability-service.test.ts`.

**Interface added:** `updateArtifact(id: DesignArtifactId, input: UpdateDesignArtifactInput, context: TraceContext): Promise<DesignArtifactDetail>`.

- [ ] Add parameterized tests for every allowed transition and rejected archived operation; restore-only draft succeeds, restore with fields fails; equal-field/equal-state PATCH no-op leaves version/time/audit unchanged; stale no-op still conflicts; no approval state exists. Two parallel edits at version 1 give one v2 winner and one conflict, with winner content intact.
- [ ] Implement authorization → artifact row lock → version check → lifecycle → equality/delta → mutation/audit, all on one transaction. Field plus state PATCH increments once and records `design_artifact.updated` and `design_artifact.state_changed` for the two concerns, both with the same old/new version. A pure field/state mutation records only its relevant action. Return current detail on no-op.
- [ ] Inject audit failures for field-only, state-only and combined PATCH; assert original content/state/version/time and audit count remain unchanged. Metadata tests assert only changed field names/IDs/kind/state/version appear, not title/body values or secrets.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-service.test.ts tests/integration/audit-chain.test.ts`.
- [ ] Review/commit checkpoint: `add optimistic design artifact lifecycle edits`.

**Acceptance:** All transitions follow the spec, no lost updates, combined changes remain atomic and increment once.

**Checkpoint C:** Tasks 6/7 pass. Review durable retry behavior and audit rollback before link operations.

## Task 8: Atomic trace links and derived RTM

**Dependencies:** Tasks 5/7. **Scope:** Medium, 2 files.

**Files:** Modify `packages/design-traceability/src/trace-service.ts`, `tests/integration/traceability-service.test.ts`.

**Interfaces added:** `linkRequirement(id: DesignArtifactId, input: TraceLinkInput, context: TraceContext): Promise<DesignArtifactDetail>`; `unlinkRequirement(id: DesignArtifactId, requirementId: RequirementId, input: RemoveTraceLinkInput, context: TraceContext): Promise<DesignArtifactDetail>`; `listRtm(projectId: ProjectId, query: ListRtmQuery, context: TraceContext): Promise<Page<RtmRow>>`.

- [ ] Test same-project link recording the current requirement version; foreign tenant/project requirement 404 with no link/version/audit writes; archived link/unlink fail; unknown/insufficient actor scope fails. Readers never receive requirement descriptions or source text.
- [ ] Implement link under artifact `FOR UPDATE`, expectedVersion and lifecycle checks. Lock the artifact first, then call `lockForTrace` on the same client; null → not found. Existing link: if recorded version equals current, return no-op; if different, refresh recorded version, bump artifact version once, record `design_artifact.requirement_refreshed`. New link: check artifact cap (100) and requirement cap (100), insert link with current requirement version, bump artifact version, record `design_artifact.requirement_linked`. All within one transaction and audit.
- [ ] Unlink locks the artifact, checks expectedVersion/lifecycle, deletes by artifact+requirement identity (no requirement version read), bumps artifact version once and records `design_artifact.requirement_unlinked`; absent link is a no-op after checks. Lock order artifact → requirement → audit only; keep transactions small.
- [ ] Test existing-link no-op at artifact cap and requirement cap, stale-version no-ops, refresh clearing staleness and bumping version once, repeated same-version PUT remaining no-op, duplicate concurrent PUT, 99→100 competing distinct links with one same-version winner, and a 101st distinct link returning `TraceLinkLimitError`. Also test requirement cap across two different artifacts and concurrent link/unlink serialization. Assert exact links/version/audits.
- [ ] Test requirement edit after link makes artifact detail and RTM row stale without retargeting; explicit refresh records new version; requirement edit does not remove link or alter artifact version. Test RTM untraced/traced/stale rows, pagination with equal timestamps, batch behavior, and provider failure propagation.
- [ ] Inject audit failure for link/refresh/unlink and assert link rows and artifact version roll back. Assert artifact title/body, requirement title/description, source body, artifact key and raw idempotency key are absent from traceability audit metadata.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-service.test.ts tests/integration/requirement-trace-reader.test.ts tests/integration/requirements-service.test.ts`.
- [ ] Review/commit checkpoint: `add atomic requirement trace links and RTM`.

**Acceptance:** Trace links serialize with artifact edits and requirement changes, caps hold across both sides, staleness is derived accurately, and no operation leaks foreign-project existence.

## Task 9: Design traceability controller boundary

**Dependencies:** Task 8. **Scope:** Small, 2 files.

**Files:** Create `apps/api/src/design-traceability/design-traceability.controller.ts`, `tests/integration/traceability-api.test.ts` (controller cases first, real HTTP cases in Task 10).

**Interfaces:** `DesignTraceabilityController` wraps `TraceService` with methods `create(projectId,body,idempotencyKey,context)`, `list(projectId,query,context)`, `get(id,context)`, `update(id,body,context)`, `linkRequirement(id,requirementId,body,context)`, `unlinkRequirement(id,requirementId,query,context)`, `rtm(projectId,query,context)`, all `Promise<ResponseLike>`. IDs/query strings are boundary strings; context is existing `AuthenticatedRequestContext`; service receives branded validated types and server-owned `TraceContext`. Create returns 201 and `idempotent-replayed: true` only on durable replay; others return 200.

- [ ] Test controller validation and status mappings: invalid UUID/input/query, unknown fields, blank/over-limit content, empty PATCH, missing/malformed key, unsupported kind/state → 400; unauthenticated handled by transport → 401; visible but forbidden → 403; missing/out-of-scope/unavailable requirement → 404; version/lifecycle/cap/key conflict → 409; unexpected failure → existing safe 500. Do not leak submitted content through validation details. Use existing key syntax `[A-Za-z0-9._:-]{8,200}`; no raw key in error details.
- [ ] Implement strict parsing; PUT body expectedVersion plus path requirementId becomes `TraceLinkInput`. DELETE numeric expectedVersion query is mandatory and strict; do not silently strip extra query keys. Catch Zod at this controller and render traceability-specific 400 rather than globally changing existing 422 behavior. Invalid request IDs are 400 per input contract; valid foreign/missing IDs are 404.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-api.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `add design traceability HTTP validation boundary`.

**Acceptance:** No path/query/body identity can override tenant/actor; controller and service signatures match; seven operations return spec-shaped results and errors.

**Checkpoint D:** Tasks 8/9 pass. Review cross-project leakage and 400-versus-existing-422 boundary before route exposure.

## Task 10: HTTP routes and process composition

**Dependencies:** Task 9. **Scope:** Medium, 5 files.

**Files:** Modify `apps/api/src/common/http-app.ts`, `apps/api/src/index.ts`, `apps/api/package.json`, `pnpm-lock.yaml`, `tests/integration/traceability-api.test.ts`.

**Routes:** POST/GET `/api/v1/projects/{projectId}/design-artifacts`; GET/PATCH `/api/v1/design-artifacts/{artifactId}`; PUT/DELETE `/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}`; GET `/api/v1/projects/{projectId}/rtm`.

- [ ] Extend API tests to run actual Node HTTP with disposable DB, real scoped services and session resolution. Exercise create artifact → link requirement → list/get → edit → requirement change → RTM stale → refresh → unlink → archive, with response versions/traceState/freshness and no requirement descriptions/source text. Add all four mutation-method CSRF failures, no-session 401, viewer/read-only denial, author roles including Solution Architect and QA Engineer, foreign valid IDs, stale versions, missing/malformed key 400, repeated/concurrent POST and replay after revocation.
- [ ] Add optional `designTraceabilityController` to existing server options; authenticate each protected operation and assertCsrf on POST/PATCH/PUT/DELETE. Pass the raw header to the validated controller/service, not `runIdempotent`: the existing memory wrapper evicts, expires and can replay before authorization. Leave other endpoints' idempotency behavior unchanged.
- [ ] Compose `TraceService`, `ProjectService`, audit, trace repositories, public requirement trace reader and existing requirement service in `apps/api/src/index.ts`; import the new workspace package and add its workspace dependency/lock entry. Do not change Phase 1 storage/worker or Phase 2 requirement behavior.
- [ ] Preserve CORS and existing error behavior; test an allowed preflight and a disallowed origin, and verify existing project/source/requirement endpoints retain their errors and behavior.
- [ ] Verify: `pnpm exec vitest run tests/integration/traceability-api.test.ts tests/integration/requirements-api.test.ts tests/integration/api-boundary.test.ts tests/integration/api-operational-semantics.test.ts tests/integration/intake-api.test.ts && pnpm typecheck && pnpm bundle`.
- [ ] Review/commit checkpoint: `wire authorized design traceability API routes`.

**Acceptance:** Real HTTP flow works with durable retries independent of the optional in-memory store; CSRF, body limits, error/security headers and origin restrictions remain enforced.

## Task 11: OpenAPI contract parity

**Dependencies:** Tasks 1/9/10. **Scope:** Small, 2 files.

**Files:** Modify `packages/contracts/openapi.yaml`, `packages/contracts/src/openapi.test.ts`.

- [ ] Add contract tests for the seven traceability operation request/response/error definitions: strict field sets, artifact kinds/states, Unicode title/body values, page/pageSize/kind/state, 100-link arrays, ID/version/freshness/traceState types, required POST idempotency and mutation CSRF headers, DELETE expectedVersion query. Include PUT path/body adaptation: body contains only expectedVersion, no requirementId or requirement content fields.
- [ ] Document all schemas and operations with 400/401/403/404/409 and safe 500 error envelope behavior; explain stable ordering, no-op/version rules, approved lifecycle, normalized durable creation replay, project-lifetime retention, client reconcile-on-409, and RTM staleness semantics. State explicitly that trace links do not prove satisfaction, verification, or test coverage. Do not rewrite unrelated operation statuses.
- [ ] Verify: `pnpm exec vitest run packages/contracts/src/openapi.test.ts packages/contracts/src/traceability.test.ts tests/integration/traceability-api.test.ts && pnpm validate:contracts`.
- [ ] Review/commit checkpoint: `document design traceability API contracts`.

**Acceptance:** OpenAPI and actual traceability HTTP behavior agree; typechecking is not mislabeled schema validation.

**Checkpoint E:** Tasks 10/11 pass. Review API behavior, contract parity and focused caller regressions before recording completion.

## Task 12: Focused gate and honest delivery evidence

**Dependencies:** Tasks 1–11. **Scope:** Medium, 3 files.

**Files:** Create `docs/verification/phase-3-gate.md`; modify `spec/SPEC-phase-3-design-traceability.md` approval/implementation status only and `tasks/todo.md` completion state. Do not mark the roadmap capability complete or rewrite Phase 1/Phase 2 gate evidence.

- [ ] Run the final focused set once after the last implementation edit: `pnpm exec vitest run packages/contracts/src/traceability.test.ts packages/contracts/src/openapi.test.ts packages/identity-access/src/authorization-policy.test.ts tests/integration/traceability-schema.test.ts tests/integration/traceability-repositories.test.ts tests/integration/requirement-trace-reader.test.ts tests/integration/traceability-service.test.ts tests/integration/traceability-api.test.ts tests/integration/requirements-api.test.ts tests/integration/requirements-service.test.ts tests/integration/database-isolation.test.ts tests/integration/project-rbac.test.ts tests/integration/audit-chain.test.ts tests/integration/api-boundary.test.ts tests/integration/api-operational-semantics.test.ts`. Record actual counts and any absent paths.
- [ ] Run static/package/dependency gates: `pnpm lint && pnpm typecheck && pnpm validate:contracts && pnpm build && pnpm bundle && pnpm audit --audit-level=high`. Record exact outcomes; retain unrelated failures explicitly rather than fixing or suppressing them. Existing CI full-suite status may be cited only if observed.
- [ ] Request fresh code review covering the five Review Focus items, dependency direction, schema migration/provisioning, durable replay and metadata minimization. Resolve task-related findings, then rerun affected checks after the final code edit. No commit or success claim before green scoped verification.
- [ ] Record command results and the acceptance mapping below. Keep Phase 1 storage/worker gaps open, Phase 2 requirements limits unchanged, and no test-execution/RTM-export/approval claim. Update spec's proposed wording to reflect approval separately from observed implementation status. Complete the checklist only after evidence exists.
- [ ] Review/commit checkpoint: `record design traceability verification`.

**Acceptance:** All ten spec success criteria have executed regression evidence; no unrun checks or broader roadmap/module completion claimed. Documentation-only changes do not justify rerunning the full suite.

## Acceptance-to-task mapping

| Spec success criterion | Owning tasks and proof |
|---|---|
| 1. Editors/readers/unknown roles | 2 role matrix; 6 service scope; 10 real HTTP |
| 2. Strict contracts/kinds/limits/lifecycle | 1 schemas; 3/4 Unicode persistence; 7 transitions; 9 input status |
| 3. Tenant/project isolation/no failed-write effects | 3/4 SQL ownership; 5 requirement scope; 8 link rollback; 10 HTTP |
| 4. Missing context/raw writes/composite ownership | 3 app-role SQL checks; 4 scoped repositories |
| 5. Concurrent updates/link caps/serialization | 4 CAS/unique constraints; 7 edit race; 8 link/refresh/unlink races |
| 6. Durable retry/key conflict/concurrency/rollback | 6 claim/replay and failed-winner cases; 10 HTTP |
| 7. Requirement-version staleness/refresh/no retarget | 5 locked version read; 8 staleness/refresh/RTM; 10 HTTP flow |
| 8. Archived rejection/restore/no approval semantics | 1 state vocabulary; 7 restore-only; 8 archived links; 11 documentation |
| 9. Audit content and rollback | 6 create; 7 fields/state/combined; 8 link/refresh/unlink |
| 10. End-to-end API flow and RTM | 10 real HTTP flow; 11 API docs; 12 gate limits |

## Risks and decisions

| Risk | Decision/mitigation |
|---|---|
| Memory idempotency bypasses durable/authorization contract | Traceability POST route bypasses that wrapper only; PostgreSQL owns claims and reauthorization precedes replay |
| Link races exceed caps across artifact and requirement | Lock artifact then cited requirement; count both sides inside the same transaction before insert/refresh |
| Requirement version metadata stale immediately after read | Tolerance is a stale/current read model, not a snapshot guarantee; explicit refresh reconciles to current version |
| Requirement edits and link inserts deadlock | Fixed lock order artifact → requirement → audit; keep transactions small and bounded |
| Provider error confused with untraced/stale | Only successful scoped resolution drives traceState; reader failures propagate as structured service errors |
| Existing audit FKs constrain project deletion | Preserve retention semantics; prove domain cascade without weakening audit FKs |
| Shared package/export/test edits collide | Sequential execution default; task owns named files only; selective commits |
| Phase 1/2 limitations still open | No storage/worker/requirement edits, no stronger gate claims |

---

## Approval boundary

No unresolved product choices block this plan. Review the specification defaults, especially the fixed artifact kinds, design:write role grants, requirement-version staleness semantics, persistent 100-link caps per artifact and per requirement, and the public transaction-participating requirement trace reader. After spec and plan approval, select Native or Subagent-driven execution before writing runtime code.
