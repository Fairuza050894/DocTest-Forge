# DocTest Forge Phase 2 Requirements Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver manual project-scoped requirement authoring with optimistic versioning, lifecycle, and source-chunk citations through the API.

**Architecture:** Add `packages/requirements-docs` to the existing modular monolith. It owns requirements, citations and durable creation idempotency; consumes a public intake-owned evidence reader; and uses existing tenant transactions, project authorization and transactional audit. Existing Node HTTP composition exposes six operations without changing Phase 1 storage or workers.

**Tech Stack:** Existing TypeScript ESM, pnpm workspace, Zod 4, PostgreSQL/`pg`, Vitest, Node HTTP, OpenAPI 3.1. No new third-party runtime dependencies.

**Spec:** `spec/SPEC-phase-2-requirements-docs.md`; approved detailed scope and defaults per conversation. That file still contains proposed/awaiting-approval wording; do not confuse this stale wording with permission to change the approved defaults.

**Status:** Awaiting implementation-plan review. No implementation authorized by this document alone.

**Locations:** This dated document is canonical, matching existing phase-plan convention. `tasks/plan.md` is a navigation pointer, not another plan; `tasks/todo.md` is the ordered execution checklist. Neither tasks file existed when planning began.

## Global Constraints

- Project-scoped requirements; no document container, frontend, LLM/extraction, BRD/PRD/SRS generation, approval, baseline, historical bodies, or downstream traceability.
- Tenant and actor come from verified sessions. Preserve membership scope, forced PostgreSQL RLS, tenant predicates, existing audit hash-chain and retention.
- `requirement:read`: all ten fixed roles in scope. `requirement:write`: Platform Admin, Project Owner, Business Analyst, Product Manager only. Unknown roles fail closed.
- Create: draft/version 1. Transitions: draft → active/archived; active → draft/archived; archived → draft. Restore changes state only; archived field/evidence mutations fail.
- Title trimmed 1–200 Unicode code points; description trimmed 1–10,000. Strict objects, positive integer expectedVersion, no empty PATCH, pageSize maximum 100.
- Every actual field/state/evidence mutation increments version once. Equal-field PATCH, existing-link PUT and absent-link DELETE are no-ops only after authorization, expectedVersion and lifecycle checks: no version, updatedAt or mutation-audit change.
- Maximum 100 citations per requirement. Neither lifecycle nor `linked` means approved, verified or true.
- EvidenceState: unlinked when no references; linked when every reference resolves with matching tenant/project/source/version/chunk/digest; unavailable when any does not. Provider failure is a structured error, never fabricated unavailability.
- Preserve citation metadata on source deletion. No source/chunk cascading foreign key, source text copy, artifact retrieval, automatic retargeting, storage-provider or worker changes.
- Mutating POST requires durable, project-lifetime Idempotency-Key handling. Scope: tenant, actor, project, operation and client key; creation/result/audit/claim commit atomically; reauthorize every retry before replay.
- Audit metadata: IDs, old/new state/version, changed field names and evidence digest only. Never title, description, source text, artifact keys, raw idempotency keys or secrets.
- Existing API and worker each construct separate InMemoryArtifactStorage instances. Cross-process ingestion, queue recovery/cancellation and cross-store deletion recovery remain unverified; do not upgrade Phase 1 claims.

## Review Focus

1. Cached creation must not bypass revoked membership; normalized identical retries after service reconstruction still replay the original response. Task 6 tests both.
2. Citation link/delete races must serialize on the source lock: link first → reference later becomes unavailable; delete first → link 404 with no writes. Task 8 runs both orderings.
3. Same-tenant but different-project IDs, including inconsistent intake source/version associations, must never become citations. Tasks 5/8 test real IDs, not only random missing UUIDs.
4. Already-linked PUT at 100 links remains a no-op; a stale version still conflicts. Competing distinct links cannot exceed 100. Task 8 tests each.
5. Astral characters at 200/10,000 code points must survive both schemas and persistence. Blank/over-limit values fail. Tasks 1/3/4 test boundaries.

## Execution and verification rules

All paths and commands below are relative to `../DocTest-Forge-repo`. Implement only after plan approval and execution-method selection. Use an isolated execution workspace following the applicable skill.

For each task: write the specified regression tests first, implement the complete slice statically, then run its focused command after the final edit. Do not run expected-failure checks between pending edits. A task passes only with executable assertions, not comment-only tests. Scoped database tests use `createDisposableDatabase`; fixture setup may use privileged `db.pool`, but all request/RLS assertions use non-superuser `db.appPool` and `configureDatabase(db.appPool)`. Missing tenant context on an admin connection proves nothing.

Set `TEST_DATABASE_ADMIN_URL` to the existing local disposable-test-capable PostgreSQL URL using local configuration; never production. Do not hard-code a workstation username. Test races use two connections and explicit barriers/lock observation, bounded statement timeouts and cleanup in finally; never sleeps or unbounded waits. Keep fixtures minimal: seed 99 citations for the cap race rather than ingesting 100 documents.

Commands are prospective, not results. Existing repository gates are `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm bundle`, `pnpm validate:contracts`, `pnpm audit --audit-level=high`. Do not weaken them. Interactive verification uses affected tests/callers and the specified static/package checks; whole-suite execution stays with existing CI or separately requested release verification, not repeated per task. `validate:contracts` is TypeScript checking, not an OpenAPI validator; OpenAPI behavior is checked in its test file.

Commit checkpoints are proposed, not authorization to commit now. If committing during approved execution, use the eval `commit` namespace and only task-owned lines; never git add/commit or unrelated user changes.

## Dependency order and file ownership

`1 contracts → 3 migration → 4 repositories → 6 create/read → 7 edits → 8 citations → 9 controller → 10 routes → 11 OpenAPI → 12 evidence`.

Task 2 permissions joins before Task 6. Task 5 evidence reader joins before Task 6; it depends on Task 1 and existing intake persistence. Tasks 2/3/5 have separable files after contract agreement, but execution is sequential by default; no parallel editing of package manifests, exports, shared tests or lockfile.

| Owner | Files/responsibility |
|---|---|
| Contracts | `packages/contracts/src/requirements.ts`, adjacent test, `src/index.ts` |
| Authorization | `packages/identity-access/src/authorization-policy.ts`, its test, `packages/database/src/seed.ts` |
| Schema | `packages/database/migrations/0003_requirements_docs.sql`, `tests/integration/requirements-schema.test.ts` |
| Persistence | `packages/requirements-docs/package.json`, `src/index.ts`, `src/requirement-repositories.ts`, `tests/integration/requirements-repositories.test.ts`, `pnpm-lock.yaml` |
| Evidence boundary | `packages/intake-evidence/src/evidence-reader.ts`, `src/index.ts`, `tests/integration/intake-evidence-reader.test.ts` |
| Domain | `packages/requirements-docs/src/errors.ts`, `src/requirement-service.ts`, public index, `tests/integration/requirements-service.test.ts` |
| Transport | `apps/api/src/requirements/requirements.controller.ts`, `tests/integration/requirements-api.test.ts`, `apps/api/src/common/http-app.ts`, `apps/api/src/index.ts`, `apps/api/package.json`, lockfile |
| API contract | `packages/contracts/openapi.yaml`, `packages/contracts/src/openapi.test.ts` |
| Delivery evidence | `docs/verification/phase-2-gate.md`, approved spec status, execution checklist |

No runtime file is created during this planning task. New test paths below are planned files, not claims they already exist.

---

## Task 1: Strict requirement contracts

**Dependencies:** None. **Scope:** Medium, 3 files.

**Files:** Create `packages/contracts/src/requirements.ts`, `packages/contracts/src/requirements.test.ts`; modify `packages/contracts/src/index.ts`.

**Interfaces produced:** Branded `RequirementIdSchema`/`RequirementId`; title/description/state/evidence-state schemas; strict `CreateRequirementInputSchema`, `UpdateRequirementInputSchema`, `LinkRequirementEvidenceInputSchema`, `PutRequirementEvidenceBodySchema`, `RemoveRequirementEvidenceInputSchema`, `ListRequirementsQuerySchema`; `RequirementSchema`, `RequirementEvidenceSchema`, `RequirementSummarySchema`, `RequirementDetailSchema`, `RequirementPageSchema` and corresponding inferred types. Reuse existing branded intake IDs, ListPageQuerySchema and PageSchema; do not invent a permission enum or evidence-ID response field absent from the approved spec.

LinkRequirementEvidenceInput = `{ expectedVersion, chunkId }`; PUT body = `{ expectedVersion }`, adapted with the path chunkId. Remove input = `{ expectedVersion }`, chunkId remains in the path. Requirement record fields and citation fields exactly match the spec's Contracts table. Summary = Requirement + evidenceState; detail additionally has evidence array max 100. List query permits page/pageSize/state only.

- [ ] Write tests named `trims and bounds Unicode content`, `rejects client-owned and unknown fields`, `rejects empty patch and invalid versions`, `accepts only authoring states`, and `parses summaries and bounded detail citations`. Assertions cover 1/200/201 title and 1/10000/10001 description code points (ASCII and astral), blank/whitespace content, invalid/missing IDs, zero/negative/fractional/missing versions, unknown properties in every input, page 0/pageSize 101, valid defaults and forbidden approval/verification fields. Literal astral test values can use `String.fromCodePoint(0x1f600)`.
- [ ] Implement schemas and exports. Count code points with an allocation-free bounded `for...of` check, not `[...value]`; trim before checking. Require at least one supplied title/description/state in PATCH; equality is a service decision. Do not enforce lifecycle transitions in a stateless schema.
- [ ] Verify: `pnpm exec vitest run packages/contracts/src/requirements.test.ts && pnpm validate:contracts`. Expected: pass.
- [ ] Review/commit checkpoint: `define requirement authoring contracts`.

**Acceptance:** Server-owned fields cannot be set by callers; all schema boundaries above pass; API-facing and service-facing link schemas are distinct and consistent.

## Task 2: Scoped role grants

**Dependencies:** Task 1. **Scope:** Medium, 3 files.

**Files:** Modify `packages/database/src/seed.ts`, `packages/identity-access/src/authorization-policy.ts`, `packages/identity-access/src/authorization-policy.test.ts`.

**Interfaces:** Existing SYSTEM_PERMISSIONS, AUTHORIZATION_PERMISSIONS and ROLE_PERMISSION_MATRIX gain requirement:read/write without changing authorize/permissionsFor signatures. PermissionNameSchema already accepts their shape; no unnecessary contracts change.

- [ ] Extend the explicit role expectation matrix and its permission count from 17 to 19. Test all ten roles across tenant/workspace/project membership scopes, foreign tenant, sibling project/workspace and unknown roles; exactly the four approved roles can write.
- [ ] Update policy and seed together; Business Analyst and Product Manager get READ_ONLY plus requirement:write, not upload/delete permissions. Preserve scope semantics and seed convergence.
- [ ] Verify: `pnpm exec vitest run packages/identity-access/src/authorization-policy.test.ts tests/integration/project-rbac.test.ts`.
- [ ] Review/commit checkpoint: `grant scoped requirement permissions`.

**Acceptance:** Seed/policy drift test passes with the updated explicit expectations; unknown/out-of-scope roles fail closed.

## Task 3: Schema and RLS invariants

**Dependencies:** Task 1. **Scope:** Small, 2 files.

**Files:** Create `packages/database/migrations/0003_requirements_docs.sql`, `tests/integration/requirements-schema.test.ts`.

**Persistence contract:**
- requirements: spec fields in snake_case, UUID primary key, draft/v1 defaults, positive version, content checks using PostgreSQL char_length, tenant/project/user composite foreign keys, unique `(tenant_id,id)` and `(tenant_id,project_id,id)`.
- requirement_evidence: internal UUID id plus tenant_id/project_id and spec citation fields, lowercase 64-hex digest check, unique `(tenant_id,requirement_id,chunk_id)`, composite owner FK `(tenant_id,project_id,requirement_id)` → requirements and tenant-scoped linked_by FK. No source/version/chunk FK. Internal row id stays internal.
- requirement_create_idempotency: tenant_id/project_id/actor_id/operation/idempotency_key primary scope; operation fixed to `requirement.create`; normalized request_hash; result requirement_id, response_status=201, response_body, created_at/completed_at. Nullable pending result fields must be all-null together or all-complete together; completed requirement reference uses a composite project-owner FK. No TTL/eviction. Claim and completion never commit separately.
- All three tables ENABLE/FORCE RLS with the established nullif(current_setting('app.tenant_id',true),'')::uuid policy, explicit tenant predicates in consumers and project ownership cascade. User FKs remain tenant-scoped; existing audit retention is unchanged. Index requirement list by tenant/project/created_at desc/id desc, evidence by tenant/requirement. Reuse existing request-role provisioning after migration; do not assume grants apply automatically to new tables on existing installations.

- [ ] Test `isolates all three domain tables without tenant context`, `rejects cross-tenant insert and update`, `rejects cross-project evidence and idempotency owner references`, `counts astral code points`, `rejects duplicate citation/claim`, and `cascades domain project ownership`. Use the app role for RLS, admin only to establish fixtures/constraint-only checks. Audit FKs can already prevent deletion of projects with retained audit events: prove cascade on a deletable fixture, do not remove that existing safeguard.
- [ ] Write the migration without modifying old migrations. Add checks for content lengths/state/version/digest, idempotency completion consistency and FKs. Database check parity concerns code-point lengths; application normalization remains trim-before-persist.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-schema.test.ts tests/integration/database-isolation.test.ts`.
- [ ] Review/commit checkpoint: `add requirement ownership and RLS schema`.

**Acceptance:** Fresh migrations and repeated migration application succeed; raw app-role missing-context reads expose zero rows; invalid associations and boundary data are rejected.

**Checkpoint A:** Tasks 1–3 contract/permission/schema checks green. Review tenant ownership and approved role matrix before domain work.

## Task 4: Tenant-scoped repositories and package wiring

**Dependencies:** Tasks 1/3. **Scope:** Medium, 5 files.

**Files:** Create `packages/requirements-docs/package.json`, `src/index.ts`, `src/requirement-repositories.ts`, `tests/integration/requirements-repositories.test.ts`; update `pnpm-lock.yaml` through pnpm.

**Package:** Match existing private ESM workspace package/export pattern. Internal dependencies: contracts/database/audit/intake-evidence/tenant-project/platform; reuse existing pg/Zod versions only when imported. No runtime dependency additions outside the workspace/current stack.

**Interfaces produced in requirement-repositories.ts:**
- `RequirementContext = { tenantId: TenantId; actorId: UserId; requestId?: string }`.
- `createRequirementRepositories(context: RequirementContext): RequirementRepositories` captures tenant/actor; `transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T>` delegates to withTenantTransaction.
- Transaction-participating methods all take caller `client` first and never open a nested transaction: `findById(client,id): Promise<Requirement|null>`, `lockById(client,id): Promise<Requirement|null>`, `create(client,projectId,input:CreateRequirementInput): Promise<Requirement>`, `update(client,id,expectedVersion,patch:Partial<Pick<Requirement,'title'|'description'|'state'>>): Promise<Requirement|null>`, `listByProject(client,projectId,query:ListRequirementsQuery): Promise<Page<Requirement>>`.
- Citations: `listEvidence(client,ids:readonly RequirementId[]): Promise<RequirementEvidence[]>`, `countEvidence(client,id): Promise<number>`, `insertEvidence(client,input:RequirementEvidence): Promise<boolean>`, `deleteEvidence(client,id,chunkId): Promise<boolean>`.
- Idempotency: `claimCreate(client,projectId,key,requestHash): Promise<boolean>`, `findCreate(client,projectId,key): Promise<RequirementCreateRecord|null>`, `completeCreate(client,projectId,key,result:RequirementDetail): Promise<void>`. RequirementCreateRecord names requestHash and nullable responseBody; scope operation is internal constant `requirement.create`, actor from context. Existing hashRequest creates the normalized request fingerprint.

- [ ] Write repository tests with exact returned records and persisted state assertions: stable ordering with equal timestamps; state-filtered page totals; tenant isolation; version CAS one winner; duplicate citation false; batch citations scoped to requested IDs; claim uniqueness and completion; code-point boundary round trip. Repositories do not hide same-tenant sibling projects automatically: authorization is the service's job; listByProject must filter exactly its project argument.
- [ ] Implement parameterized SQL with explicit tenant predicates, row mapping and `FOR UPDATE` on lockById. update increments once using version predicate and updates actor/time. listEvidence uses one batched query, not per-requirement calls. SQL identifiers in dynamic PATCH come from a fixed internal allowlist, never input keys.
- [ ] Install only workspace links/lockfile changes via `pnpm install --offline` if cache permits; otherwise normal `pnpm install` with no version upgrades. Export the repository/context contract. Do not add unused wrappers or independently committed pending claims.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-repositories.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `add tenant scoped requirement repositories`.

**Acceptance:** Callers can combine requirement/citation/claim operations on one client; all mutation methods roll back with that transaction; pagination is deterministic and filtered before counting.

## Task 5: Public intake evidence reader

**Dependencies:** Task 1 and existing intake. **Scope:** Medium, 3 files.

**Files:** Create `packages/intake-evidence/src/evidence-reader.ts`, `tests/integration/intake-evidence-reader.test.ts`; modify `packages/intake-evidence/src/index.ts`.

**Public interfaces:**
- `CitationCandidate = { chunkId: SourceChunkId; sourceId: SourceId; sourceVersionId: SourceVersionId; projectId: ProjectId; chunkSha256: string }`.
- `EvidenceReader.resolveMany(client:PoolClient, scope:{tenantId:TenantId;projectId:ProjectId}, chunkIds:readonly SourceChunkId[]): Promise<ReadonlyMap<SourceChunkId,CitationCandidate>>`.
- `EvidenceReader.lockForCitation(client:PoolClient, scope:{tenantId:TenantId;projectId:ProjectId}, chunkId:SourceChunkId): Promise<CitationCandidate|null>`.
- `createEvidenceReader(): EvidenceReader` exported publicly. Both methods use the caller's already tenant-scoped transaction. They do not authorize actors independently: the requirements service first resolves current project visibility and requirement/source read scope using ProjectService. Passing an arbitrary foreign project does not authorize it.

A candidate is returned only if chunk→version→source tenant/source identities agree, both project identities equal scope.projectId, source is ready/non-deleted, and current text's SHA-256 equals its recorded digest. Compute using the same Node SHA-256 semantics as provenance-verifier; no artifact read. Return the recorded digest after equality, never chunk text, storage keys or a verified flag. Missing/mismatched/deleted/non-ready candidates are omitted/null; database errors propagate. lockForCitation takes `FOR SHARE OF s`, compatible with SourceDeletionService's existing `FOR UPDATE OF s`, and validates while that source lock remains held. resolveMany performs bounded batched SQL; empty input returns empty without querying. Valid older versions are allowed.

- [ ] Test same-project/tenant resolution, foreign tenant/project real IDs, non-ready/deleted/missing source, corrupt text, inconsistent source/version ownership, valid older version, empty/mixed batch and storage-free payload. Inspect SQL joins for project/identity agreement rather than assuming existing FKs imply it.
- [ ] Implement and export the reader with tenant predicates on every participating table. No imports from requirements-docs; no intake SQL in the downstream package.
- [ ] Verify: `pnpm exec vitest run tests/integration/intake-evidence-reader.test.ts tests/integration/intake-repositories.test.ts packages/intake-evidence/src/provenance-verifier.test.ts`.
- [ ] Review/commit checkpoint: `expose scoped intake citation reader`.

**Acceptance:** Only available, digest-matching citations resolve; integration tests use real PostgreSQL, not query-count mocks; transient DB failures do not become false availability states.

**Checkpoint B:** Tasks 4/5 pass. Review transaction participation and source locking before service integration.

## Task 6: Create/read with durable idempotency

**Dependencies:** Tasks 2/4/5. **Scope:** Medium, 4 files.

**Files:** Create `packages/requirements-docs/src/errors.ts`, `src/requirement-service.ts`, `tests/integration/requirements-service.test.ts`; modify `src/index.ts`.

**Interfaces:** `RequirementService` constructor accepts `{ projects: Pick<ProjectService,'getById'>; repositories:(context:RequirementContext)=>RequirementRepositories; evidenceReader:EvidenceReader; audit:Pick<AuditService,'appendInTransaction'> }`.
- `create(projectId:ProjectId,input:CreateRequirementInput,key:string,context:RequirementContext): Promise<{ requirement:RequirementDetail; replayed:boolean }>`.
- `list(projectId:ProjectId,query:ListRequirementsQuery,context:RequirementContext): Promise<Page<RequirementSummary>>`.
- `getById(id:RequirementId,context:RequirementContext): Promise<RequirementDetail>`.
- Errors: RequirementNotFoundError, RequirementAccessError, RequirementVersionConflictError, RequirementTransitionError, RequirementEvidenceLimitError, RequirementEvidenceUnavailableError, RequirementIdempotencyConflictError. Validation uses existing Zod errors at boundaries; unexpected DB/audit errors propagate to generic 500 rendering.

- [ ] Write tests proving all editor roles can create; readers get/list; revoked/unknown/wrong-scope roles fail closed; valid foreign IDs are not found; list state/order/page totals; detail/list exclude source text/artifact keys and distinguish all three evidence states, including mixed availability. Provider error rejects the read rather than returning unlinked/unavailable.
- [ ] Implement create/list/get with server-resolved ProjectService visibility and project.permissions. Missing/out-of-scope project/requirement → not found; visible project lacking mutation permission → access error. For ID reads, tenant-scoped lookup precedes project authorization; never return that row before visibility succeeds. Batch-load references for the page and resolve distinct chunks once, comparing all saved identities/digests, not digest alone.
- [ ] Implement idempotency using the unique database claim in the creation transaction. Scope includes operation constant, project and actor. Hash parsed normalized input using existing hashRequest. `INSERT ... ON CONFLICT DO NOTHING` waits for an uncommitted duplicate; after the winner commits, read and compare its completed claim in a new READ COMMITTED statement, then replay original 201 body. If the winner rolls back, the waiter can claim/create. No process cache, TTL, background task, committed pending claim or in-flight error class is needed. Reauthorize before every claim/replay; store original response, not a reconstruction of later edited content.
- [ ] Test normalized retries, different payload conflict, different actors/projects using the same key, service reconstruction replay, replay after subsequent content change, replay after membership revocation, simultaneous identical and conflicting requests, and winner audit-failure rollback followed by successful retry. Assert exact requirement and mutation-audit count (one on success, zero after failed create) and no persisted pending claim.
- [ ] Append requirement.created in the same transaction using metadata allowlist only. Inject audit failure and assert requirement/claim/audit all absent. Claim result may contain requirement content as the original API response, never source text; key never enters audit.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-service.test.ts tests/integration/project-rbac.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `implement durable requirement creation and reads`.

**Acceptance:** Concurrent identical callers return one stable result, one requirement and one mutation audit. No replay bypasses current authorization. Empty-reference reads do not call the provider.

## Task 7: Optimistic field/state edits

**Dependencies:** Task 6. **Scope:** Small, 2 files.

**Files:** Modify `packages/requirements-docs/src/requirement-service.ts`, `tests/integration/requirements-service.test.ts`.

**Interface added:** `update(id:RequirementId,input:UpdateRequirementInput,context:RequirementContext): Promise<RequirementDetail>`.

- [ ] Add parameterized tests for every allowed transition and rejected archived operation; restore-only draft succeeds, restore with fields fails; equal-field/equal-state PATCH no-op leaves version/time/audit unchanged; stale no-op still conflicts; no approval state exists. Two parallel edits at version 1 give one v2 winner and one conflict, with winner content intact.
- [ ] Implement authorization → parent row lock → version check → lifecycle → equality/delta → mutation/audit, all on one transaction. Field plus state PATCH increments once and records requirement.updated and requirement.state_changed for the two concerns, both with the same old/new version. A pure field/state mutation records only its relevant action. Return current detail on no-op.
- [ ] Inject audit failures for field-only, state-only and combined PATCH; assert original content/state/version/time and audit count remain unchanged. Metadata tests assert only changed field names/IDs/state/version appear, not body values or secrets.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-service.test.ts tests/integration/audit-chain.test.ts`.
- [ ] Review/commit checkpoint: `add optimistic requirement lifecycle edits`.

**Acceptance:** All transitions follow the spec, no lost updates, combined changes remain atomic and increment once.

**Checkpoint C:** Tasks 6/7 pass. Review durable retry behavior and audit rollback before evidence writes.

## Task 8: Atomic citation link/unlink

**Dependencies:** Tasks 5/7. **Scope:** Small, 2 files.

**Files:** Modify `packages/requirements-docs/src/requirement-service.ts`, `tests/integration/requirements-service.test.ts`.

**Interfaces added:** `linkEvidence(id:RequirementId,input:LinkRequirementEvidenceInput,context:RequirementContext): Promise<RequirementDetail>`; `unlinkEvidence(id:RequirementId,chunkId:SourceChunkId,input:RemoveRequirementEvidenceInput,context:RequirementContext): Promise<RequirementDetail>`.

- [ ] Test same-project link and valid older-version link; source/chunk foreign tenant/project, non-ready, deletion, corrupt digest, changed identity all fail without citation/version/audit writes. Archived link/unlink fail; unknown actor scope fails. Readers never receive chunk text.
- [ ] Implement link under parent requirement `FOR UPDATE`, expectedVersion and lifecycle checks. Detect an already-linked ID after these checks and return no-op without revalidating a now-deleted source. For a new link, call lockForCitation on the same client; null → not found; count/insert/version bump/evidence_linked audit commit together. Check duplicate before cap. Existing source deletion locking stays untouched. Unlink never needs intake resolution; absent link is no-op, actual removal increments once and appends evidence_unlinked.
- [ ] Test existing-link no-op at cap, absent unlink, stale-version no-ops, duplicate concurrent PUT, 99→100 competing distinct links with one same-version winner, and a 101st distinct link using the refreshed version returning evidence-limit conflict. Assert exact links/version/audits.
- [ ] Run both controlled link/delete orderings using actual SourceDeletionService and shared in-process storage: link first then deletion preserves citation identity/digest and reads unavailable; delete first then link 404 leaves no mutation. Test unlink after deletion, re-upload with new identities never retargeting, and mixed good/unavailable references. A deletion committed after a link response may naturally make that response stale; subsequent GET must report unavailable.
- [ ] Inject audit failure for link/unlink and assert both citation and parent version roll back. Assert source body, requirement text, artifact key and raw idempotency key are absent from all requirement audit metadata.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-service.test.ts tests/integration/intake-api.test.ts tests/integration/intake-evidence-reader.test.ts`.
- [ ] Review/commit checkpoint: `add atomic requirement evidence citations`.

**Acceptance:** Source deletion is not blocked permanently, provenance IDs survive it, no operation exceeds 100, and the two lock orderings have deterministic regression coverage.

## Task 9: Requirements controller boundary

**Dependencies:** Task 8. **Scope:** Small, 2 files.

**Files:** Create `apps/api/src/requirements/requirements.controller.ts`, `tests/integration/requirements-api.test.ts` (controller cases first, real HTTP cases in Task 10).

**Interfaces:** RequirementsController wraps RequirementService with methods `create(projectId,body,idempotencyKey,context)`, `list(projectId,query,context)`, `get(id,context)`, `update(id,body,context)`, `linkEvidence(id,chunkId,body,context)`, `unlinkEvidence(id,chunkId,query,context)`, all `Promise<ResponseLike>`. IDs/query strings are boundary strings; context is existing AuthenticatedRequestContext; service receives branded validated types and server-owned RequirementContext. Create returns 201 and `idempotent-replayed: true` only on durable replay; others return 200.

- [ ] Test controller validation and status mappings: invalid UUID/input/query, unknown fields, blank/over-limit content, empty PATCH and missing/malformed key → 400; unauthenticated handled by transport → 401; visible but forbidden → 403; missing/out-of-scope/unavailable chunk → 404; version/lifecycle/cap/key conflict → 409; unexpected failure → existing safe 500. Do not leak submitted content through validation details. Use existing key syntax `[A-Za-z0-9._:-]{8,200}`; no raw key in error details.
- [ ] Implement strict parsing; PUT body expectedVersion plus path chunkId becomes LinkRequirementEvidenceInput. DELETE numeric expectedVersion query is mandatory and strict; do not silently strip extra query keys. Catch Zod at this controller and render requirement-specific 400 rather than globally changing existing 422 behavior. Invalid request IDs are 400 per approved input contract; valid foreign/missing IDs are 404.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-api.test.ts && pnpm typecheck`.
- [ ] Review/commit checkpoint: `add requirement HTTP validation boundary`.

**Acceptance:** No path/query/body identity can override tenant/actor; controller and service method signatures match; six operations return spec-shaped results and errors.

**Checkpoint D:** Tasks 8/9 pass. Review cross-project leakage and 400-versus-existing-422 boundary before route exposure.

## Task 10: HTTP routes and process composition

**Dependencies:** Task 9. **Scope:** Medium, 5 files.

**Files:** Modify `apps/api/src/common/http-app.ts`, `apps/api/src/index.ts`, `apps/api/package.json`, `pnpm-lock.yaml`, `tests/integration/requirements-api.test.ts`.

**Routes:** POST/GET `/api/v1/projects/{projectId}/requirements`; GET/PATCH `/api/v1/requirements/{requirementId}`; PUT/DELETE `/api/v1/requirements/{requirementId}/evidence/{chunkId}`.

- [ ] Extend API tests to run actual Node HTTP with disposable DB, real scoped services and session resolution. Exercise create → link an in-process ingested fixture chunk → list/get → edit → unlink → archive, with response versions/evidenceState and no source text. Add all four mutation-method CSRF failures, no-session 401, viewer/read-only denial, author roles, foreign valid IDs, stale versions, missing/malformed key 400, repeated/concurrent POST and replay after revocation.
- [ ] Add optional requirementsController to existing server options; authenticate each protected operation and assertCsrf on POST/PATCH/PUT/DELETE. Pass the raw header to the validated controller/service, not runIdempotent: the existing memory wrapper evicts, expires and can replay before authorization. Leave other endpoints' idempotency behavior unchanged.
- [ ] Compose RequirementService, ProjectService, audit, repositories and public createEvidenceReader in apps/api/src/index.ts; import the new workspace package and add its workspace dependency/lock entry. No new storage instance or worker change.
- [ ] Extend CORS preflight methods to PATCH/PUT/DELETE and allowed headers to idempotency-key, preserving the allowlisted-origin boundary. Test an allowed preflight and a disallowed origin, and verify existing project/source endpoints retain their errors and behavior.
- [ ] Verify: `pnpm exec vitest run tests/integration/requirements-api.test.ts tests/integration/api-boundary.test.ts tests/integration/api-operational-semantics.test.ts tests/integration/intake-api.test.ts && pnpm typecheck && pnpm bundle`.
- [ ] Review/commit checkpoint: `wire authorized requirement API routes`.

**Acceptance:** Real HTTP flow works with durable retries independent of the optional in-memory store; CSRF, body limits, error/security headers and origin restrictions remain enforced. In-process fixture ingestion is explicitly not cross-process worker proof.

## Task 11: OpenAPI contract parity

**Dependencies:** Tasks 1/9/10. **Scope:** Small, 2 files.

**Files:** Modify `packages/contracts/openapi.yaml`, `packages/contracts/src/openapi.test.ts`.

- [ ] Add contract tests for the six requirement operation request/response/error definitions: strict field sets, Unicode length values, page/pageSize/state, 100 evidence bound, ID/version/state types, required POST idempotency and mutation CSRF headers, DELETE expectedVersion query. Include PUT path/body adaptation: body contains only expectedVersion, no chunkId or source/digest fields.
- [ ] Document all schemas and operations with 400/401/403/404/409 and safe 500 error envelope behavior; explain stable ordering, no-op/version rules, approved lifecycle, normalized durable creation replay, project-lifetime retention and client reconcile-on-409. Citation availability is not source artifact or semantic verification. Do not rewrite unrelated operation statuses.
- [ ] Verify: `pnpm exec vitest run packages/contracts/src/openapi.test.ts packages/contracts/src/requirements.test.ts tests/integration/requirements-api.test.ts && pnpm validate:contracts`.
- [ ] Review/commit checkpoint: `document requirement API contracts`.

**Acceptance:** OpenAPI and actual requirements HTTP behavior agree; typechecking is not mislabeled schema validation.

**Checkpoint E:** Tasks 10/11 pass. Review API behavior, contract parity and focused caller regressions before recording completion.

## Task 12: Focused gate and honest delivery evidence

**Dependencies:** Tasks 1–11. **Scope:** Medium, 3 files.

**Files:** Create `docs/verification/phase-2-gate.md`; modify `spec/SPEC-phase-2-requirements-docs.md` approval/implementation status only and `tasks/todo.md` completion state. Do not mark the roadmap capability complete or rewrite Phase 1 gate evidence.

- [ ] Run the final focused set once after the last implementation edit: `pnpm exec vitest run packages/contracts/src/requirements.test.ts packages/contracts/src/openapi.test.ts packages/identity-access/src/authorization-policy.test.ts tests/integration/requirements-schema.test.ts tests/integration/requirements-repositories.test.ts tests/integration/intake-evidence-reader.test.ts tests/integration/requirements-service.test.ts tests/integration/requirements-api.test.ts tests/integration/database-isolation.test.ts tests/integration/project-rbac.test.ts tests/integration/intake-repositories.test.ts tests/integration/intake-api.test.ts tests/integration/api-boundary.test.ts tests/integration/api-operational-semantics.test.ts tests/integration/audit-chain.test.ts packages/intake-evidence/src/provenance-verifier.test.ts`.
- [ ] Run static/package/dependency gates: `pnpm lint && pnpm typecheck && pnpm validate:contracts && pnpm build && pnpm bundle && pnpm audit --audit-level=high`. Record exact outcomes; retain unrelated failures explicitly rather than fixing or suppressing them. Existing CI full-suite status may be cited only if observed.
- [ ] Request fresh code review covering the five Review Focus items, dependency direction, schema migration/provisioning, durable replay and metadata minimization. Resolve task-related findings, then rerun affected checks after the final code edit. No commit or success claim before green scoped verification.
- [ ] Record command results and the acceptance mapping below. Keep fixture proof labeled in-process, Phase 1 storage/worker gaps open, and no UI/approval/baseline claim. Update spec's stale approval wording to reflect the conversation approval separately from observed implementation status. Complete the checklist only after evidence exists.
- [ ] Review/commit checkpoint: `record requirements authoring verification`.

**Acceptance:** All ten spec success criteria have executed regression evidence; no unrun checks or broader roadmap/module completion claimed. Documentation-only changes do not justify rerunning the full suite.

## Acceptance-to-task mapping

| Spec success criterion | Owning tasks and proof |
|---|---|
| 1. Editors/readers/unknown roles | 2 role matrix; 6 service scope; 10 real HTTP |
| 2. Strict contracts/limits/lifecycle | 1 schemas; 3/4 Unicode persistence; 7 transitions; 9 input status |
| 3. Tenant/project isolation/no failed-write effects | 3/4 SQL ownership; 5 candidate scope; 8 link rollback; 10 HTTP |
| 4. Missing context/raw writes/composite ownership | 3 app-role SQL checks; 4 scoped repositories |
| 5. Concurrent updates/link uniqueness/cap | 4 CAS/unique constraints; 7 edit race; 8 duplicate/cap races |
| 6. Durable retry/key conflict/concurrency/rollback | 6 claim/replay and failed-winner cases; 10 HTTP |
| 7. Delete/unlink/re-upload/link-delete ordering | 5 older-version resolution; 8 actual deletion and both races |
| 8. Archived rejection/restore/no approval semantics | 1 state vocabulary; 7 restore-only; 8 archived citations; 11 documentation |
| 9. Audit content and rollback | 6 create; 7 fields/state/combined; 8 link/unlink |
| 10. In-process fixture API flow/denials | 10 real HTTP flow; 12 gate limits |

## Risks and decisions

| Risk | Decision/mitigation |
|---|---|
| Memory idempotency bypasses durable/authorization contract | Requirements route bypasses that wrapper only; PostgreSQL owns claims and reauthorization precedes replay |
| Service holds parent/source locks while audit serializes per tenant | Keep transactions small and lock order parent → source → audit; no artifact IO or nested transaction |
| Inconsistent intake associations are possible despite individual FKs | Reader explicitly joins and compares source/version/project identities |
| Database error confused with missing source | Only actual missing/non-ready/mismatched candidate becomes unavailable; errors propagate safely |
| Existing audit FKs constrain project deletion | Preserve retention semantics; do not promise deletions already forbidden by Phase 0 |
| Shared package/export/test edits collide | Sequential execution default; task owns named files only; selective commits |
| Phase 1 storage/worker still unverified | No storage/worker edits, no stronger gate claims |

## Approval boundary

No unresolved product choices block this plan. Review the implementation approach, especially PostgreSQL duplicate waiting, requirement-specific 400 validation, and the public transaction-participating evidence reader. After plan approval, select Native or Subagent-driven execution before writing runtime code.
