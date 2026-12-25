# Phase 3 Specification: Design Traceability — V1 Initial Slice

Status: approved scope; initial project-scoped implementation recorded with focused evidence in `docs/verification/phase-3-gate.md`; not roadmap capability completion
Date: 2026-12-23
Capability: `design-traceability`
Design: `docs/superpowers/specs/2026-12-23-design-traceability-design.md`
Roadmap: `spec/capability-map.md`

## Objective

Deliver a project-scoped traceability slice through the API: author design and test-design artifacts, link them to existing requirements, and read a requirements traceability matrix (RTM) that reports trace coverage and requirement-version staleness. Solution Architects and QA Engineers author the artifacts relevant to their discipline; Business Analysts, Product Managers, and Project Owners may also author them; every project member can inspect artifacts and the RTM.

This is the initial slice of `design-traceability`, not completion of the roadmap module. A trace link records that an artifact references a requirement. It does not prove that the artifact satisfies the requirement, that a test case verifies it, or that the requirement's evidence supports its content.

## Proposed defaults resolving the initial design questions

- Design artifacts belong directly to a project. There is no document container, folder, review workflow, or approval state in this slice.
- Artifact kinds are `architecture`, `flow`, `erd_ddl`, `api_draft`, `test_strategy`, `test_scenario`, and `test_case`.
- `design:read` is granted to every existing fixed role within its server-resolved membership scope.
- `design:write` is granted only to Platform Admin, Project Owner, Business Analyst, Product Manager, Solution Architect, and QA Engineer. It covers artifact edits and trace-link mutations, not approval.
- Content is mutable with an optimistic version counter. The audit trail records actions and changed field names, not previous artifact bodies.
- Lifecycle is `draft | active | archived`, independent of trace coverage. Neither `active` nor a trace link means approved, verified, or true.
- A trace link records the requirement version observed when the link is last established or refreshed. Read models compare that recorded version with the requirement's current version to report `current` or `stale`.
- The RTM is a read model derived from requirements and trace links. It is not a persisted matrix and does not add approval or coverage semantics.

## Scope and lifecycle

A create always starts in `draft`, version 1. Allowed transitions: draft → active/archived, active → draft/archived, archived → draft. Archived artifacts remain readable; field or trace-link changes require restoring to draft first. A restore request changes only state. No hard-delete endpoint.

Artifacts may exist without any requirement links. Their `traceState` is `untraced`. An artifact with links is `traced` when every linked requirement is still at the recorded version, and `stale` when at least one linked requirement's current version differs from the recorded version. `traceState` is derived on read, not persisted as a verification flag. Because links carry a tenant/project/requirement foreign key, a linked requirement remains resolvable within the same project or is removed with the project and artifact.

A requirement may exist without any design or test-design links. Its RTM `traceState` is `untraced`. It is `traced` when it has at least one link and every link's recorded requirement version equals its current version; it is `stale` when at least one link records an older requirement version. The RTM reports requirement identity, title, state, version, and linked artifacts. Requirement evidence state remains owned by `requirements-docs` and is not asserted by traceability.

## Contracts

All IDs are branded UUIDs; requests use strict Zod objects and matching OpenAPI schemas. Tenant, actor, timestamps, requirement versions, and artifact version counters are server-owned.

| Record/input | Fields and limits |
|---|---|
| DesignArtifact | id, tenantId, projectId, kind, title, body, state, version, createdBy, updatedBy, createdAt, updatedAt |
| Content | title: trimmed 1–200 Unicode code points; body: trimmed 1–20,000 Unicode code points; plain text |
| DesignArtifactKind | `architecture | flow | erd_ddl | api_draft | test_strategy | test_scenario | test_case` |
| CreateDesignArtifactInput | kind, title, body only |
| UpdateDesignArtifactInput | expectedVersion: positive integer; one or more of title, body, state |
| TraceLinkInput | expectedVersion: positive integer; requirementId in the path |
| RemoveTraceLinkInput | expectedVersion in query; requirementId in path |
| DesignArtifactRequirement | artifactId, requirementId, requirementTitle, requirementState, linkedRequirementVersion, currentRequirementVersion, freshness, linkedBy, linkedAt |
| DesignArtifactSummary | DesignArtifact fields, traceState, requirementLinkCount |
| DesignArtifactDetail | Summary fields plus requirements array (maximum 100 references) |
| RTMArtifactLink | artifactId, artifactKind, artifactTitle, artifactState, artifactVersion, linkedRequirementVersion, freshness, linkedBy, linkedAt |
| RTM row | requirementId, requirementTitle, requirementState, requirementVersion, traceState, artifacts array of RTMArtifactLink (maximum 100 references) |
| RTM page | existing page envelope over RTM rows |

`freshness` is `current | stale`. Unknown fields, empty updates, blank content, invalid UUIDs, out-of-range versions, unsupported kinds, and unsupported states fail validation. Limits count Unicode code points consistently in Zod and PostgreSQL. Lists reuse existing page/pageSize contracts (maximum 100). Artifact list supports optional `kind` and `state` filters, with stable createdAt descending then id descending ordering. RTM lists all project requirements in the same stable requirement ordering with page/pageSize only.

Every successful artifact field/state change, trace-link insert, trace-link refresh, or trace-link removal increments the artifact version once. A mismatched expectedVersion returns 409 without writes. Setting already-equal artifact fields, linking an already linked requirement at its current version, and removing an absent link are successful no-ops after authorization and version checks, with no version increment or mutation audit.

A requirement in any lifecycle state can be linked; the link records its current version from stored requirement data. A repeated PUT refreshes the recorded version to the requirement's current version when it differs, increments the artifact version, and records a refresh audit. Maximum 100 links per artifact and 100 links per requirement; a 101st distinct link returns 409 without partial changes.

## API

All routes use existing session, authorization, request limits, and structured error-envelope conventions. Resolve the project/workspace on the server.

| Method | Path | Input | Success |
|---|---|---|---|
| POST | /api/v1/projects/{projectId}/design-artifacts | CreateDesignArtifactInput | 201 DesignArtifactDetail |
| GET | /api/v1/projects/{projectId}/design-artifacts | page, pageSize, optional kind, optional state | 200 paged DesignArtifactSummary |
| GET | /api/v1/design-artifacts/{artifactId} | — | 200 DesignArtifactDetail |
| PATCH | /api/v1/design-artifacts/{artifactId} | UpdateDesignArtifactInput | 200 DesignArtifactDetail |
| PUT | /api/v1/design-artifacts/{artifactId}/requirements/{requirementId} | expectedVersion body | 200 DesignArtifactDetail |
| DELETE | /api/v1/design-artifacts/{artifactId}/requirements/{requirementId} | expectedVersion query | 200 DesignArtifactDetail |
| GET | /api/v1/projects/{projectId}/rtm | page, pageSize | 200 paged RTM rows |

The PUT boundary adapts its path requirementId and body to `TraceLinkInput`. No endpoint returns source text, artifact storage keys, or unrestricted requirement descriptions.

401: missing/invalid session. 403: authenticated actor lacks permission in an otherwise visible project. 404: missing or out-of-scope project/artifact/requirement, including foreign tenant/project identifiers. 400: invalid input. 409: version conflict, forbidden lifecycle transition, archived mutation, trace-link limit, or idempotency conflict. Responses must not reveal foreign-resource existence.

POST requires Idempotency-Key. Scope keys by tenant, actor, project, operation, and key; atomically persist key, normalized request identity, result, and audit with creation. Identical retries replay the original 201 result; reuse with another payload returns 409; concurrent in-flight duplicates cannot create a second artifact. Keys remain for the project's lifetime; no background retry/DLQ is introduced. Reauthorize before replay, including current project visibility. PATCH/PUT/DELETE use expectedVersion; an ambiguous retry can return 409, after which callers GET and reconcile. They must not blindly retry with a newer version.

RTM reads require both `design:read` and `requirement:read` in the visible project. Artifact reads require `design:read`; artifact and link mutations require `design:write` and, for links, `requirement:read`.

## Traceability and module boundary

`design-traceability` consumes an explicit public requirement trace-reader contract owned by `requirements-docs`, not requirements SQL or private implementation files. The contract must expose scoped batch resolution for reads, scoped paginated listing for RTM, and transactional locking/resolution for writes. Planning must name its concrete signatures and exports. `requirements-docs` must not import `design-traceability`.

On link, resolve the requirement under the authenticated tenant and the artifact's project; missing, foreign-tenant, or foreign-project requirements are 404. Record the requirement's current version from stored requirement data, never from user fields. Lock the artifact and, for insert or refresh, the cited requirement in the same tenant transaction as the mutation and audit. The locks serialize artifact edits, link-cap checks, refresh, and concurrent requirement version changes; a requirement change committed after the link makes the link stale on later reads. Unlink locks the artifact; the requirement link is removed by identity without requiring a requirement version read.

A requirement version change never silently retargets a link. A link remains attached to requirement identity; only an explicit refresh PUT updates its recorded version. Archiving a requirement does not remove links. Deleting a project removes artifacts, links, and idempotency claims under the existing project lifecycle; audit retention remains unchanged.

Artifact reads and lists resolve linked requirement identities in batches, not one query per artifact or link. RTM reads resolve the requirement page and all trace links for that page in batches. A provider failure or a linked requirement that the scoped reader cannot resolve is a structured service error, not a fabricated `traced` or `stale` result. No network, LLM, test execution, or storage-provider dependency is introduced.

## Persistence, authorization, and audit

- PostgreSQL `design_artifacts`, `design_artifact_requirements`, and `design_artifact_create_idempotency` tables; every row tenant-scoped with ENABLE/FORCE RLS and tenant predicates.
- Composite tenant/project/artifact and tenant/project/requirement relationships prevent cross-project links. Unique `(tenantId, artifactId, requirementId)` prevents duplicate links.
- Artifact and idempotency rows belong to a project; link rows belong to an artifact and requirement. Project deletion removes these domain rows under the existing lifecycle.
- Version checks, link counts, mutation, and `appendInTransaction` audit are atomic. Concurrent edits cannot overwrite one another. Audit failure rolls back all domain/idempotency writes.
- Audit actions: `design_artifact.created`, `design_artifact.updated`, `design_artifact.state_changed`, `design_artifact.requirement_linked`, `design_artifact.requirement_refreshed`, `design_artifact.requirement_unlinked`. A combined field/state PATCH records both changed concerns in the same transaction.
- Audit metadata contains IDs, artifact kind, old/new state/version, changed field names, requirement ID, and old/new linked requirement version only; never artifact title or body, requirement title or description, source text, artifact keys, session secrets, or raw idempotency keys.
- Preserve existing membership scope semantics; do not grant tenant-wide access because an actor holds a project role elsewhere.
- No new audit cryptography, storage provider, queue, worker, or test-execution change.

## Project structure and code style

Follow the current TypeScript ESM/pnpm modular monolith:
- `packages/contracts/src/traceability.ts` and adjacent contract tests: branded IDs and strict schemas; OpenAPI in existing `packages/contracts/openapi.yaml`.
- `packages/requirements-docs/src/requirement-trace-reader.ts`: provider-owned public trace reader; no downstream import.
- `packages/design-traceability/src/`: service, tenant-scoped repositories, public exports, and focused unit tests.
- `packages/database/migrations/`: next migration for design-traceability persistence/RLS.
- `apps/api/src/design-traceability/`: controller; existing HTTP composition wires routes.
- `tests/integration/traceability-*.test.ts`: disposable PostgreSQL and API integration.
- `docs/verification/`: acceptance evidence with known limits, not a claim of full module completion.

Use existing naming/formatting and strict-object pattern, for example:

```ts
export const CreateDesignArtifactInputSchema = z.strictObject({
  kind: DesignArtifactKindSchema,
  title: DesignArtifactTitleSchema,
  body: DesignArtifactBodySchema,
});
export type CreateDesignArtifactInput = z.infer<typeof CreateDesignArtifactInputSchema>;
```

Tech stack: existing TypeScript, Zod 4, pg/PostgreSQL, Node HTTP controllers, Vitest, and OpenAPI 3.1. No new runtime dependency is introduced. Do not introduce a second HTTP framework or ORM.

## Commands and testing strategy

Commands below define focused implementation verification; observed results will be recorded in `docs/verification/phase-3-gate.md`. Run from the repository root. TEST_DATABASE_ADMIN_URL must point to a local disposable-test-capable PostgreSQL instance, never production.

- Contract tests: `pnpm exec vitest run packages/contracts/src/traceability.test.ts`
- Contract typecheck: `pnpm validate:contracts`
- Scoped integration tests: `pnpm exec vitest run tests/integration/traceability-repositories.test.ts tests/integration/traceability-api.test.ts`
- Static gates: `pnpm lint`, `pnpm typecheck`
- Build/package gates: `pnpm build`, `pnpm bundle`
- Dependency gate: `pnpm audit --audit-level=high`

Use Vitest with isolated disposable databases. No arbitrary new coverage percentage: every acceptance case below must have a deterministic consumer-visible regression test. Run affected unit tests and requirement/authorization caller tests after the final code change. The plan must identify exact focused commands. Existing Phase 1/Phase 2 gate results are not Phase 3 verification.

## Success criteria

1. Authorized editors create/read/list/edit project design artifacts; read-only roles cannot mutate; unknown roles fail closed.
2. Contract tests cover all kinds, fields, lifecycle states, empty PATCH, limits (including Unicode), unknown properties, pagination, expectedVersion, and trace-link inputs.
3. Tenant A cannot read/mutate tenant B artifacts or link tenant B requirements. Same-tenant project A cannot link project B requirements, including valid existing IDs. Failed writes leave no link, version change, or audit event.
4. Missing tenant RLS context exposes no domain rows; raw cross-tenant inserts/updates fail; composite ownership constraints reject foreign project/artifact/requirement associations and duplicate links.
5. Two artifact updates using one version produce one winner and one 409. Concurrent link and unlink operations serialize on the artifact and requirement, and 100-link caps cannot be exceeded.
6. Idempotent creation retries, concurrent identical requests, key/payload conflicts, and audit-failure rollback produce exact artifact, link, and audit counts.
7. Linking records the requirement's current version; a subsequent requirement change makes the link stale on read without retargeting it. An explicit refresh updates the recorded version and increments the artifact version once.
8. Archived artifact mutations are rejected, restore-to-draft succeeds, and lifecycle never implies approval or verification.
9. Audit contents exclude artifact bodies/titles and requirement titles/descriptions; audit failure rolls back artifact, link, and idempotency writes.
10. API integration demonstrates create artifact → link requirement → list/get → edit → requirement change → RTM stale → refresh → unlink → archive, plus permission-denied paths. RTM reports untraced, traced, and stale requirements accurately. Fixtures may use existing PostgreSQL setup and are explicitly not proof of cross-process ingestion.

## Boundaries

- Always: preserve tenant/RLS/auth/audit invariants; validate request boundaries; use public requirement trace-reader contracts; record focused verification.
- Ask first: dependencies, workflow/role changes beyond this spec, scope expansion, retention-policy changes, or modifications to Phase 1/Phase 2 semantics. This spec's new tables and permission grants must be approved with the implementation plan.
- Never: present trace links as proof of satisfaction or test coverage; bypass RLS; store artifact bodies or requirement content in audit/idempotency payloads beyond the API response required for idempotent replay; suppress failing checks; claim unrun end-to-end proof.

## Out of scope (deferred)

- Test script generation, suites, pipeline runs, execution environments, results, and gates: `test-orchestration`.
- RTM export (CSV/PDF), rendering, templates, and UI: later slices.
- Artifact-to-artifact dependency graphs and design review/approval workflows: later traceability slices.
- Requirement linting, approval, immutable baselines, and historical content diffs: requirements-docs concerns.
- Artifact file uploads, binary diagrams, image rendering, and rich diagram editors: initial content is plain text.
- Automatic design or test-case generation via LLM: no extraction-quality or review requirements exist.
- Shared persistent artifact storage and cross-process worker fixes: separate Phase 1 gap, not silently included here.

## Known prerequisite limits and approval

`docs/verification/phase-2-gate.md` records passing Phase 2 quality gates for the initial requirements authoring slice and its limits: API and worker construct separate InMemoryArtifactStorage instances; cross-process upload → worker → verification → deletion remains unverified; `packages/intake-evidence/src/provenance-verifier.test.ts` is absent; and Phase 2 is not completion of the requirements-docs roadmap module. This phase neither closes those gaps nor upgrades their status.

Open product questions are resolved by the approved defaults above. The specification and Phase 3 implementation plan were approved before runtime implementation. Observed evidence and remaining limits are recorded in `docs/verification/phase-3-gate.md`.
