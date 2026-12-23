# Phase 2 Specification: Requirements Docs — V1 Initial Slice

Status: approved; initial authoring slice implemented in the existing checkout (uncommitted); quality gates passed; see `docs/verification/phase-2-gate.md` for evidence and limits
Date: 2026-12-22
Capability: `requirements-docs`
Design: `docs/superpowers/specs/2026-12-22-requirements-docs-design.md`
Roadmap: `spec/capability-map.md`

## Objective

Deliver manual, project-scoped requirement authoring through the API: create → read/list → edit → attach/remove source-chunk evidence. Business Analysts and Product Managers author requirements; other project members can inspect them. Preserve tenant isolation, authorization, audit integrity, and source-version provenance. This is the initial slice of requirements-docs, not completion of the roadmap module.

Success means a permitted user can maintain a requirement with stable identity and inspect exactly which source chunks it cites, without presenting a citation or an authoring state as factual validation.

## Approved defaults resolving the initial design questions

- Requirements belong directly to a project; no document/container entity in this slice.
- `requirement:read` is granted to every existing fixed role within its server-resolved membership scope.
- `requirement:write` is granted only to Platform Admin, Project Owner, Business Analyst, and Product Manager. It covers field edits and evidence-link mutations, not approval.
- Content is mutable with an optimistic version counter, not immutable content history. The audit trail records actions and changed field names, not previous document bodies.
- Lifecycle is `draft | active | archived`, independent of evidentiary support. Neither `active` nor a link means approved, verified, or true.

These defaults were approved with the implementation plan and govern this initial slice.

## Scope and lifecycle

A create always starts in `draft`, version 1. Allowed transitions: draft → active/archived, active → draft/archived, archived → draft. Archived requirements remain readable; field or evidence changes require restoring to draft first. A restore request changes only state. No hard-delete endpoint.

A requirement can exist without evidence. Its read model reports `evidenceState: unlinked | linked | unavailable`:
- `unlinked`: no evidence references.
- `linked`: every reference resolves to the same tenant/project, source/version/chunk identity and recorded chunk digest; this is citation availability, not semantic verification.
- `unavailable`: at least one reference is missing, no longer accessible, or differs from its recorded identity/digest.

Reads derive evidenceState rather than persisting a durable "verified" flag. An intake/storage error is a structured service error, not a fabricated linked/unlinked result. This slice does not certify artifact bytes, freshness relative to a newer source version, or that cited text entails the requirement.

## Contracts

All IDs are branded UUIDs; requests use strict Zod objects and matching OpenAPI schemas. Tenant, actor, timestamps, evidence identity and version counters are server-owned.

| Record/input | Fields and limits |
|---|---|
| Requirement | id, tenantId, projectId, title, description, state, version, createdBy, updatedBy, createdAt, updatedAt |
| Content | title: trimmed 1–200 Unicode code points; description: trimmed 1–10,000 Unicode code points; plain text, not executable HTML |
| CreateRequirementInput | title, description only |
| UpdateRequirementInput | expectedVersion: positive integer; one or more of title, description, state |
| RequirementEvidence | requirementId, sourceId, sourceVersionId, chunkId, chunkSha256, linkedBy, linkedAt |
| LinkRequirementEvidenceInput | expectedVersion, chunkId only; all source/version/digest fields resolved server-side |
| RemoveRequirementEvidenceInput | expectedVersion in query; chunkId in path |
| RequirementDetail | Requirement fields, evidenceState, evidence array (maximum 100 references) |
| Requirement list | existing page envelope; entries contain Requirement fields and evidenceState, not chunk text |

Unknown fields, empty updates, blank content, invalid UUIDs, out-of-range versions and unsupported states fail validation. Limits count Unicode code points consistently in Zod and PostgreSQL. Lists reuse existing page/pageSize contracts (maximum 100), optional state filter, stable createdAt descending then id descending ordering.

Every successful field/state/evidence change increments the requirement version once. A mismatched expectedVersion returns 409 without writes. Setting already-equal fields, adding an already-linked chunk, and removing an absent link are successful no-ops after authorization and version checks, with no version increment or mutation audit. Maximum 100 links per requirement; a 101st distinct link returns 409 without partial changes.

## API

All routes use existing session, authorization, request limits and structured error-envelope conventions. Resolve the project/workspace on the server.

| Method | Path | Input | Success |
|---|---|---|---|
| POST | /api/v1/projects/{projectId}/requirements | CreateRequirementInput | 201 RequirementDetail |
| GET | /api/v1/projects/{projectId}/requirements | page, pageSize, optional state | 200 paged requirement summaries |
| GET | /api/v1/requirements/{requirementId} | — | 200 RequirementDetail |
| PATCH | /api/v1/requirements/{requirementId} | UpdateRequirementInput | 200 RequirementDetail |
| PUT | /api/v1/requirements/{requirementId}/evidence/{chunkId} | expectedVersion body | 200 RequirementDetail |
| DELETE | /api/v1/requirements/{requirementId}/evidence/{chunkId} | expectedVersion query | 200 RequirementDetail |

The PUT boundary adapts its path chunkId and body to LinkRequirementEvidenceInput. No endpoint returns artifact keys or unrestricted source text.

401: missing/invalid session. 403: authenticated actor lacks permission in an otherwise visible project. 404: missing or out-of-scope project/requirement/chunk, including foreign tenant/project identifiers. 400: invalid input. 409: version conflict, forbidden lifecycle transition, archived mutation, evidence-link limit, or idempotency conflict. Responses must not reveal foreign-resource existence.

POST requires Idempotency-Key. Scope keys by tenant, actor, project, operation and key; atomically persist key, normalized request identity, result and audit with creation. Identical retries replay the original 201 result; reuse with another payload returns 409; concurrent in-flight duplicates cannot create a second requirement. Keys remain for the project's lifetime; no background retry/DLQ is introduced. Reauthorize before replay, including current project visibility. Do not cache source text. PATCH/PUT/DELETE use expectedVersion; an ambiguous retry can return 409, after which callers GET and reconcile. They must not blindly retry with a newer version.

## Evidence and module boundary

`requirements-docs` consumes an explicit public intake evidence-reader contract, not intake SQL or private implementation files. The provider contract belongs to intake and must expose scoped batch resolution for reads and transactional resolution for writes. Planning must name its concrete signatures and exports.

On link, resolve chunk → immutable source version → source → project under the authenticated tenant; require a ready, non-deleted source and an existing chunk. Obtain sourceId, sourceVersionId and digest from stored intake data, never from user fields. Verify identity agreement and current chunk text against its recorded digest using the established intake mechanism. Do not claim full artifact provenance verification from this check.

Lock the parent requirement and cited source during link validation in the same tenant transaction as the mutation/audit. This serializes linking against intake source deletion. A source already removed is 404; a subsequent deletion makes a previously committed reference unavailable.

Preserve reference identity/digest as citation metadata if intake deletes the original source. Do not copy source text or artifact bytes and do not block Phase 1 source deletion. References intentionally have no cascading source/chunk foreign key: server-side transactional provider validation enforces initial validity; reads report subsequent unavailability. Unlink remains possible when the source is gone. A newer source version never silently retargets an existing citation. Linking a chunk from a valid older version remains allowed and its version is explicit.

Resolve evidence in batches for each paginated requirement result, not one query per requirement/reference. No network, LLM or downstream design/test dependency is introduced.

## Persistence, authorization and audit

- PostgreSQL requirements, requirement_evidence and requirement_create_idempotency tables; every row tenant-scoped with ENABLE/FORCE RLS and tenant predicates.
- Composite tenant/project/requirement relationships prevent cross-project evidence-owner associations. Unique (tenantId, requirementId, chunkId) prevents duplicate citations.
- Requirement and idempotency rows belong to a project; evidence rows belong to a requirement. Project deletion removes these domain rows under the existing lifecycle; audit retention remains unchanged.
- Version checks, link count, mutation and appendInTransaction audit are atomic. Concurrent edits cannot overwrite one another. Audit failure rolls back all domain/idempotency writes.
- Audit actions: requirement.created, requirement.updated, requirement.state_changed, requirement.evidence_linked, requirement.evidence_unlinked. A combined field/state PATCH records both changed concerns in the same transaction.
- Audit metadata contains IDs, old/new state/version, changed field names and evidence IDs/digest only; never title, description, source text, artifact keys, session secrets, or raw idempotency keys.
- Preserve existing membership scope semantics; do not grant tenant-wide access because an actor holds a project role elsewhere.
- No new audit cryptography, storage provider, queue or worker changes.

## Project structure and code style

Follow the current TypeScript ESM/pnpm modular monolith:
- `packages/contracts/src/requirements.ts` and adjacent contract tests: branded IDs and strict schemas; OpenAPI in existing `packages/contracts/openapi.yaml`.
- `packages/requirements-docs/src/`: service, tenant-scoped repositories, public exports and focused unit tests.
- `packages/intake-evidence/src/`: provider-owned public evidence-reader adapter; no downstream import.
- `packages/database/migrations/`: next migration for requirement persistence/RLS.
- `apps/api/src/requirements/`: controller; existing HTTP composition wires routes.
- `tests/integration/requirements-*.test.ts`: disposable PostgreSQL and API integration.
- `docs/verification/`: acceptance evidence with known limits, not a claim of full module completion.

Use existing naming/formatting and strict-object pattern, for example:

```ts
export const CreateRequirementInputSchema = z.strictObject({
  title: RequirementTitleSchema,
  description: RequirementDescriptionSchema,
});
export type CreateRequirementInput = z.infer<typeof CreateRequirementInputSchema>;
```

Tech stack: existing TypeScript, Zod 4, pg/PostgreSQL, Node HTTP controllers, Vitest and OpenAPI 3.1. No new runtime dependency was introduced. Do not introduce a second HTTP framework or ORM to match aspirational architecture prose.

## Commands and testing strategy

Commands below define focused implementation verification; observed results are recorded in `docs/verification/phase-2-gate.md`. Run from the repository root. TEST_DATABASE_ADMIN_URL must point to a local disposable-test-capable PostgreSQL instance, never production.

- Contract tests: `pnpm exec vitest run packages/contracts/src/requirements.test.ts`
- Contract typecheck: `pnpm validate:contracts`
- Scoped integration tests: `pnpm exec vitest run tests/integration/requirements-repositories.test.ts tests/integration/requirements-api.test.ts`
- Static gates: `pnpm lint`, `pnpm typecheck`
- Build/package gates: `pnpm build`, `pnpm bundle`
- Dependency gate: `pnpm audit --audit-level=high`

Use Vitest with isolated disposable databases. No arbitrary new coverage percentage: every acceptance case below must have a deterministic consumer-visible regression test. Run affected unit tests and intake/authorization caller tests after the final code change. The plan must identify exact focused commands. Existing Phase 1 gate results are not Phase 2 verification.

## Success criteria

1. Authorized editors create/read/list/edit project requirements; read-only roles cannot mutate; unknown roles fail closed.
2. Contract tests cover all fields, lifecycle transitions, empty PATCH, limits (including Unicode), unknown properties, pagination and expectedVersion errors.
3. Tenant A cannot read/mutate tenant B records or attach its chunks. Same-tenant project A cannot attach project B chunks, including valid existing IDs. Failed writes leave no link, version change or audit event.
4. Missing tenant RLS context exposes no domain rows; raw cross-tenant inserts/updates fail; composite ownership constraints reject foreign project/requirement associations.
5. Two updates using one version produce one winner and one 409. Concurrent link operations enforce uniqueness and the 100-reference bound.
6. Idempotent creation retries, concurrent identical requests and key/payload conflicts produce exactly the documented requirement count and mutation audit count, including rollback after injected audit failure.
7. Deleting a linked source preserves citation identity metadata and makes evidenceState unavailable without blocking authorized deletion; unlink still succeeds. Re-upload does not retarget older citations. Link/delete concurrency resolves to a valid committed reference or 404, never a falsely available dangling reference.
8. Archived mutations are rejected, restore-to-draft succeeds, and lifecycle never implies approval or verification.
9. Audit contents exclude requirement/source bodies; audit failure rolls back field, state, evidence and idempotency writes.
10. API integration demonstrates create → link an ingested fixture chunk → list/get → edit → unlink → archive, plus permission-denied paths. Fixtures may use an in-process intake pipeline, explicitly labeled as such; this is not proof of cross-process ingestion.

## Boundaries

- Always: preserve tenant/RLS/auth/audit/provenance invariants; validate request boundaries; use public provider contracts; record focused verification.
- Ask first: dependencies, workflow/role changes beyond this spec, scope expansion, retention-policy changes, or modifications to Phase 1 deletion semantics. This spec's new tables and permission grants were approved with the implementation plan.
- Never: present citations as verified facts; bypass RLS; store source text in audit/idempotency payloads; suppress failing checks; claim unrun end-to-end proof.

## Out of scope (deferred)

- Separate claim extraction/model and AI/LLM generation: need extraction-quality and review requirements.
- BRD/PRD/SRS grouping, rendering, export and templates: follow stable requirement identity.
- Requirement linting, human review/approval and immutable baselines: later requirements-docs slices, not implemented by authoring states.
- Historical content revisions/diffs: version counter prevents lost updates only.
- Downstream design/test traceability and automated staleness propagation: later capabilities.
- Frontend authoring UI: API/domain slice only.
- Shared persistent artifact storage and cross-process worker fixes: separate Phase 1 gap, not silently included here.

## Known prerequisite limits and approval

`docs/verification/phase-1-gate.md` records passing Phase 1 quality gates but unverified cross-process upload → worker → verification → deletion. API and worker construct separate InMemoryArtifactStorage instances. Durable queue concurrency/lease/cancellation end-to-end and cross-store deletion recovery also remain unproven. This phase neither closes those gaps nor upgrades their status.

Open product questions are resolved by the approved defaults above. Implementation followed the approved plan and task checklist; see `docs/verification/phase-2-gate.md` for observed evidence and remaining limits.
