# Phase 2 gate evidence
Status: **quality gates passed; independent whole-branch review not completed because reviewer infrastructure failed; direct main-session source review completed; initial slice only; cross-process ingestion/storage remains unverified**.
Run from `/Users/user/Projects/DocTest-Forge-repo` on 2026-12-22. Work continued in the existing checkout; no commit was created and unrelated Phase 1 changes were preserved.
| Gate | Result |
|---|---|
| `pnpm lint` | PASS |
| `pnpm typecheck` | PASS |
| `pnpm validate:contracts` | PASS — TypeScript contract check, not an OpenAPI schema validator |
| `pnpm build` | PASS |
| `pnpm bundle` | PASS — bundled API, worker, and web |
| `pnpm audit --audit-level=high` | PASS — no known vulnerabilities found |
Static/package/dependency command:
```sh
cd /Users/user/Projects/DocTest-Forge-repo && \
  pnpm lint && pnpm typecheck && pnpm validate:contracts && \
  pnpm build && pnpm bundle && pnpm audit --audit-level=high
```
Observed exit 0; reported `bundled api, worker, web` and `No known vulnerabilities found` (8.94s).
Focused requirement/caller verification:
```sh
cd /Users/user/Projects/DocTest-Forge-repo && pnpm exec vitest run \
  packages/contracts/src/requirements.test.ts \
  packages/contracts/src/openapi.test.ts \
  packages/identity-access/src/authorization-policy.test.ts \
  tests/integration/requirements-schema.test.ts \
  tests/integration/requirements-repositories.test.ts \
  tests/integration/intake-evidence-reader.test.ts \
  tests/integration/requirements-service.test.ts \
  tests/integration/requirements-api.test.ts \
  tests/integration/database-isolation.test.ts \
  tests/integration/project-rbac.test.ts \
  tests/integration/intake-repositories.test.ts \
  tests/integration/intake-api.test.ts \
  tests/integration/api-boundary.test.ts \
  tests/integration/api-operational-semantics.test.ts \
  tests/integration/audit-chain.test.ts \
  packages/intake-evidence/src/provenance-verifier.test.ts
```
Result: **15 files, 225 tests passed (2.59s)**. The listed path `packages/intake-evidence/src/provenance-verifier.test.ts` is absent and did not run; `packages/intake-evidence/src/provenance-verifier.ts` exists. No full `pnpm test` run or CI result was observed for Phase 2; this document does not claim one.
## Spec success-criteria evidence
| # | Criterion | Executed evidence (included in the focused pass above) |
|---|---|---|
| 1 | Authorized editors create/read/list/edit; read-only roles cannot mutate; unknown roles fail closed. | `authorization-policy.test.ts` verifies the ten-role matrix, requirement grants, scope containment, and unknown-role/foreign-scope denial. `requirements-service.test.ts` covers editor create, reader list/read, reader-write denial, unknown roles, and revoked memberships; `requirements-api.test.ts` verifies author-role mutation and read-only denial on HTTP routes. |
| 2 | Contract coverage for fields, lifecycle states, empty PATCH, Unicode limits, unknown properties, pagination, and expectedVersion. | `requirements.test.ts` covers trimmed Unicode bounds, client-owned/unknown field rejection, empty PATCH, invalid versions, authoring states, summaries, and the 100/101 citation cap. `requirements-schema.test.ts` and `requirements-repositories.test.ts` cover astral code-point boundaries and persistence; `requirements-service.test.ts` covers allowed and rejected transitions; repository/service tests cover pagination and `expectedVersion` conflicts. |
| 3 | Tenant A cannot read/mutate tenant B records or attach its chunks; project A cannot attach project B chunks; failed writes leave no link, version, or audit change. | `intake-evidence-reader.test.ts` omits foreign-tenant and foreign-project rows and rejects corrupt/inconsistent candidates. `requirements-service.test.ts` rejects foreign project/tenant IDs plus foreign-source-project/foreign-version-project candidates without writes, checks failed links leave no citation or audit change, and hides valid foreign IDs. `requirements-api.test.ts` verifies foreign resource hiding over HTTP. |
| 4 | Missing tenant RLS context exposes no domain rows; cross-tenant writes fail; composite ownership constraints reject foreign associations. | `requirements-schema.test.ts` isolates all three domain tables without tenant context, rejects cross-tenant inserts and tenant-changing updates for all three tables, rejects cross-project evidence and idempotency owner references, and verifies project cascade. `database-isolation.test.ts` is included in the focused pass. |
| 5 | Concurrent updates using one version produce one winner and one 409; concurrent links enforce uniqueness and the 100-reference bound. | `requirements-repositories.test.ts` proves a single CAS winner. `requirements-service.test.ts` serializes duplicate concurrent links into one citation/version/audit change, serializes distinct links at the cap and rejects the 101st, and serializes concurrent version-one edits to one winner with a version conflict for the loser. |
| 6 | Idempotent retries, concurrent identical requests, key/payload conflicts, and audit-failure rollback produce exact counts. | `requirements-service.test.ts` covers normalized durable replay, payload conflicts, same-key isolation by actor and project, reauthorization before replay, requirement/claim/audit rollback after injected audit failure, and concurrent identical/conflicting/rollback scenarios with exact requirement, audit, and claim counts. `requirements-api.test.ts` covers durable concurrent retry with service reconstruction, replay authorization, and the replay header; `requirements-repositories.test.ts` covers scoped claim/complete. |
| 7 | Deleting a linked source preserves citation identity metadata and makes evidence unavailable without blocking deletion; unlink still succeeds; re-upload never retargets; link/delete races resolve to a committed reference or 404. | `requirements-service.test.ts` runs the actual `SourceDeletionService` in deterministic link-first and deletion-first lock orderings, verifies mixed references become unavailable, rejects linking after committed deletion, preserves citation identity through deletion, verifies re-upload does not retarget, and confirms unlink remains possible. |
| 8 | Archived mutations fail; restore-to-draft succeeds; lifecycle never implies approval or verification. | `requirements-service.test.ts` rejects archived field/combined/evidence changes, requires restore-only draft, rejects restore with fields, and exercises all allowed transitions. `requirements-api.test.ts` archives over HTTP. Contract states are only `draft`, `active`, and `archived`; evidence state reports citation availability, not approval or semantic verification. |
| 9 | Audit excludes requirement/source bodies; audit failure rolls back field, state, evidence, and idempotency writes. | `requirements-service.test.ts` covers private audit metadata and injected audit-failure rollback for create, update, link, and unlink, including version/citation/claim restoration. `audit-chain.test.ts` is included in the focused pass. `requirements-api.test.ts` verifies submitted content and idempotency keys are not reflected in errors. |
| 10 | API integration demonstrates create → link an ingested fixture chunk → list/get → edit → unlink → archive plus permission-denied paths. | `requirements-api.test.ts` runs the Node HTTP flow against PostgreSQL with an **in-process** ingestion fixture, and separately covers auth, read-only denial, CSRF on all four mutation methods, input privacy, foreign IDs, CORS, body limits, and existing endpoint behavior. The fixture proves the HTTP/domain path only; it is not cross-process worker or shared-storage evidence. |
## Review disposition
The fresh whole-branch review was requested three times. `FinalRequirementsBranchReview` failed because the reviewer model was unavailable; `FinalBranchReviewRetry` and `FinalBranchReviewRetry2` exhausted retries on `429 Too many concurrent requests for this API key` (the last ran 2h20m without producing a review). **No independent reviewer approval was obtained.**
A direct main-session source review instead covered the five Task 12 Review Focus items: (1) revoked-membership checks before creation/replay and reconstruction-safe durable replay; (2) link/delete serialization on the source lock in both orderings; (3) same-tenant cross-project and inconsistent intake associations; (4) existing-link no-op at the 100-link cap with stale-version conflicts and cap enforcement under competing links; (5) astral 200/10,000 code-point boundaries through contracts, schema, and repositories. It also checked dependency direction (`packages/intake-evidence` has no reference to `requirements-docs`), migration/RLS predicates and ownership constraints, durable replay reauthorization, audit metadata minimization, and HTTP/OpenAPI parity. No actionable defect was identified. No implementation edit followed the observed final gates; this direct review is recorded as such, not as independent review.
## Limits not closed by this phase
- Phase 1 gate evidence remains as written in `docs/verification/phase-1-gate.md`. The API and worker each construct separate in-memory artifact stores; upload → separate worker ingestion → chunk listing → provenance verification → deletion was not exercised end to end. Durable queue concurrency/lease/cancellation recovery and cross-store deletion recovery remain unverified.
- The API proof uses an in-process fixture ingestion, not cross-process worker execution or shared persistent storage.
- `packages/intake-evidence/src/provenance-verifier.test.ts` is absent and unrun; the focused pass covers the existing 15 files/225 tests only.
- No full-suite, CI, browser/frontend, approval/baseline workflow, LLM extraction, immutable content history, historical diff, downstream traceability, or staleness-propagation claim is made. This is the approved initial authoring slice, not completion of the requirements-docs roadmap module.
