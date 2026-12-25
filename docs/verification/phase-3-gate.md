# Phase 3 gate evidence

Status: **focused traceability regression, lint, typecheck, contract typecheck, build, bundle, and dependency audit passed after the 2026-12-25 baseline repair; direct main-session review completed, no independent reviewer dispatched; initial project-scoped slice only**.

Run from `/Users/user/Projects/DocTest-Forge-repo` on 2026-12-24, branch `2026-12-22-phase-2-requirements-docs` at `d7ce51d`. Work remained uncommitted; Phase 1/Phase 2 work and commit topology were preserved. Disposable PostgreSQL was used; `TEST_DATABASE_ADMIN_URL` was unset and tests used the default local disposable database URL. No production database was targeted.

## Post-gate baseline repair (2026-12-25)

The pre-existing Phase 2 baseline failure recorded below was repaired in the uncommitted working tree on branch `2026-12-22-phase-2-requirements-docs` at `d3a1de3`. The repair restored the Phase 1 `source-deletion.ts` module, added `ArtifactStorage.delete`, accepted the optional `deletionService` in `SourceController`, exported the module from `@doctest-forge/intake-evidence`, and completed two test storage fakes required by the enlarged storage interface. No test assertion was removed or weakened.

Observed outcomes after the repair:

| Command | Exit | Observed result |
|---|---:|---|
| `pnpm lint && pnpm typecheck && pnpm validate:contracts && pnpm build && pnpm bundle && pnpm audit --audit-level=high` | 0 | PASS — all six gates completed; bundle reported `bundled api, worker, web`; audit reported `No known vulnerabilities found` |
| Focused Phase 3 regression command below | 0 | 15 test files passed; 270 tests passed |
| `pnpm exec vitest run tests/integration/requirements-service.test.ts tests/integration/requirements-api.test.ts` | 0 | 2 test files passed; 72 tests passed |
| `pnpm exec vitest run tests/integration/intake-api.test.ts tests/integration/intake-pipeline.test.ts packages/intake-evidence/src/ingestion-pipeline.test.ts` | 0 | 3 test files passed; 19 tests passed |

The repair remains uncommitted. No full `pnpm test` run or CI result was observed.

## Focused regression verification (original Phase 3 gate run, 2026-12-24)

Exact Task 12 command, run once after the final implementation/test edit:

```sh
cd /Users/user/Projects/DocTest-Forge-repo && pnpm exec vitest run \
  packages/contracts/src/traceability.test.ts \
  packages/contracts/src/openapi.test.ts \
  packages/identity-access/src/authorization-policy.test.ts \
  tests/integration/traceability-schema.test.ts \
  tests/integration/traceability-repositories.test.ts \
  tests/integration/requirement-trace-reader.test.ts \
  tests/integration/traceability-service.test.ts \
  tests/integration/traceability-api.test.ts \
  tests/integration/requirements-api.test.ts \
  tests/integration/requirements-service.test.ts \
  tests/integration/database-isolation.test.ts \
  tests/integration/project-rbac.test.ts \
  tests/integration/audit-chain.test.ts \
  tests/integration/api-boundary.test.ts \
  tests/integration/api-operational-semantics.test.ts
```

Observed: **exit 1**. Result: **13 test files passed (198 tests passed); 2 test files failed at import with 0 tests**. The only failures were the pre-existing Phase 2 baseline import failures:

- `tests/integration/requirements-api.test.ts` — `Cannot find module '../../packages/intake-evidence/src/source-deletion.js'`
- `tests/integration/requirements-service.test.ts` — `Cannot find module '../../packages/intake-evidence/src/source-deletion.js'`

All Phase 3 suites and the other selected regression suites passed, including `traceability-schema`, `traceability-repositories`, `requirement-trace-reader`, `traceability-service`, `traceability-api`, `database-isolation`, `project-rbac`, `audit-chain`, `api-boundary`, and `api-operational-semantics`. The missing source-deletion module belongs to the preserved Phase 2 baseline and was not created or silently repaired in this phase.

## Static, package, and dependency gates (original Phase 3 gate run, 2026-12-24)

The exact chained command `pnpm lint && pnpm typecheck && pnpm validate:contracts && pnpm build && pnpm bundle && pnpm audit --audit-level=high` was executed and observed **exit 2**, stopping at `pnpm typecheck` after `pnpm lint` passed. Each gate was also run individually so later gates could be observed without suppressing failures:

| Gate | Exit | Observed result |
|---|---:|---|
| `pnpm lint` | 0 | PASS — 7 unused-symbol findings in new Phase 3 tests were fixed; rerun clean |
| `pnpm typecheck` | 2 | FAIL — six pre-existing Phase 2 baseline errors (`source-deletion.js` missing; `deletionService` excess property; implicit `any`/untyped generic calls caused by the missing module) |
| `pnpm validate:contracts` | 0 | PASS — TypeScript contract package check only; not an OpenAPI schema validator |
| `pnpm build` | 2 | FAIL — same six Phase 2 baseline errors as `typecheck` |
| `pnpm bundle` | 0 | PASS — `bundled api, worker, web` |
| `pnpm audit --audit-level=high` | 0 | PASS — `No known vulnerabilities found` |

Exact baseline `pnpm typecheck` errors:

```text
tests/integration/requirements-api.test.ts(31,39): error TS2307: Cannot find module '../../packages/intake-evidence/src/source-deletion.js' or its corresponding type declarations.
tests/integration/requirements-api.test.ts(151,110): error TS2353: Object literal may only specify known properties, and 'deletionService' does not exist in type '{ sourceService: SourceService; }'.
tests/integration/requirements-service.test.ts(16,39): error TS2307: Cannot find module '../../packages/intake-evidence/src/source-deletion.js' or its corresponding type declarations.
tests/integration/requirements-service.test.ts(468,37): error TS7006: Parameter 'client' implicitly has an 'any' type.
tests/integration/requirements-service.test.ts(468,45): error TS7006: Parameter 'event' implicitly has an 'any' type.
tests/integration/requirements-service.test.ts(469,32): error TS2347: Untyped function calls may not accept type arguments.
```

No Phase 3 typecheck error was observed in the current traceability code. No gate was weakened or suppressed. No full `pnpm test` run or CI result was observed; this document does not claim one.

## Spec success-criteria evidence

| # | Criterion | Executed evidence |
|---|---|---|
| 1 | Authorized editors create/read/list/edit artifacts; read-only roles cannot mutate; unknown roles fail closed. | `authorization-policy.test.ts` verifies all ten fixed roles, 21 permissions, `design:read` for all roles, and `design:write` for exactly six roles. `traceability-service.test.ts` covers create/list/get/update, read-only mutation denial, unknown roles, revoked membership/replay authorization, and the explicit `requirement:read` pairing for link/unlink/RTM. `traceability-api.test.ts` verifies editor routes, viewer/developer denial, authentication, and CSRF. |
| 2 | Contract coverage for kinds, fields, lifecycle states, empty PATCH, limits including Unicode, unknown properties, pagination, `expectedVersion`, and trace-link inputs. | `traceability.test.ts` covers trimmed 200/20,000 code-point bounds (including astral characters), all seven kinds and three states, strict unknown/client-owned fields, non-empty PATCH, positive integer versions, bounded summaries/details/RTM rows. `traceability-schema.test.ts` and `traceability-repositories.test.ts` cover Unicode code-point persistence and deterministic pagination. `traceability-service.test.ts` covers transitions and version conflicts; `traceability-api.test.ts` covers 400 validation. |
| 3 | Tenant A cannot read/mutate tenant B artifacts or link tenant B requirements; same-tenant project A cannot link project B requirements; failed writes leave no link, version, or audit change. | `traceability-schema.test.ts` verifies RLS isolation and composite ownership constraints. `requirement-trace-reader.test.ts` verifies same-scope resolution only. `traceability-service.test.ts` rejects foreign tenant/project link targets and out-of-scope actors with no link, version, or audit writes; `traceability-repositories.test.ts` isolates tenant rows. `traceability-api.test.ts` verifies foreign IDs are hidden as 404 over HTTP. |
| 4 | Missing tenant RLS context exposes no domain rows; raw cross-tenant inserts/updates fail; composite ownership constraints reject foreign project/artifact/requirement associations and duplicate links. | `traceability-schema.test.ts` covers all three tables without tenant context, cross-tenant insert/update rejection, cross-project artifact/requirement references, duplicate link/claim rejection, and project ownership cascade. `database-isolation.test.ts` is included in the focused pass. |
| 5 | Two artifact updates using one version produce one winner and one 409. Concurrent link/unlink operations serialize on the artifact and requirement, and 100-link caps cannot be exceeded. | `traceability-repositories.test.ts` proves one CAS winner. `traceability-service.test.ts` covers stale-version conflicts, artifact and requirement caps with 101st rejection, full no-op at cap, and concurrent 99→100 distinct link attempts with one winner and one version conflict. `requirement-trace-reader.test.ts` proves `FOR UPDATE` hold until commit. `traceability-api.test.ts` maps conflicts and caps to the specified 409 codes. |
| 6 | Idempotent creation retries, concurrent identical requests, key/payload conflicts, and audit-failure rollback produce exact artifact, link, and audit counts. | `traceability-service.test.ts` covers durable replay across service reconstruction, identical concurrent creation producing one artifact/audit, key/payload conflicts, reauthorization before replay, and audit-failure rollback of artifact, claim, and audit. `traceability-repositories.test.ts` covers unique claims and completion. `traceability-api.test.ts` covers concurrent/replayed durable HTTP creation and revocation reauthorization. |
| 7 | Linking records the requirement's current version; a later requirement change makes the link stale on read without retargeting; explicit refresh records the current version and increments artifact version once. | `traceability-service.test.ts` covers link-at-current-version, requirement version change yielding stale detail/RTM without retargeting, explicit refresh clearing staleness, repeated same-version PUT remaining a no-op, and refresh/rollback audit counts. `traceability-api.test.ts` exercises stale → refresh over HTTP. |
| 8 | Archived artifact mutations are rejected, restore-to-draft succeeds, and lifecycle never implies approval or verification. | `traceability-service.test.ts` rejects archived field/link/unlink mutations, rejects restore with fields and archived→active, and allows restore-to-draft only. `traceability-api.test.ts` archives an artifact. Contract/RTM/OpenAPI fields use `draft | active | archived` and derived trace states without approval or verification fields; OpenAPI semantic parity test rejects approval wording. |
| 9 | Audit contents exclude artifact bodies/titles and requirement titles/descriptions; audit failure rolls back artifact, link, and idempotency writes. | `traceability-service.test.ts` asserts audit metadata excludes artifact title/body, requirement title/description, source content, and raw idempotency keys for create/update/link/refresh/unlink, and injects audit failure for create/update/link/refresh/unlink rollback. `audit-chain.test.ts` is included in the focused pass. |
| 10 | API integration demonstrates create artifact → link requirement → list/get → edit → requirement change → RTM stale → refresh → unlink → archive, plus permission-denied paths; RTM reports untraced/traced/stale accurately. | `traceability-api.test.ts` runs the full Node HTTP flow against disposable PostgreSQL and separately covers auth, CSRF on all mutation methods, permission denial, foreign IDs, cap/conflict mapping, idempotent replay, CORS, and security headers. `traceability-service.test.ts` and `requirement-trace-reader.test.ts` cover untraced/traced/stale RTM rows, pagination, batch reads, and provider-failure propagation. The fixture is in-process and does not claim cross-process ingestion. |

## Review disposition

No independent reviewer subagent was dispatched for Phase 3. Reviews recorded in the SDD ledger are **direct main-session source/test reviews**, not independent review.

Direct main-session review covered the five Task 12 Review Focus items:

1. **Batch reads and provider failures** — artifact list/detail and RTM paths batch link and requirement resolution (`listArtifactLinksForArtifacts`, `resolveMany`, `listLinksForRequirements`, `listArtifactsByIds`); task-specific reader/listing failures wrap as `TraceRequirementUnavailableError` rather than fabricated states.
2. **Races and caps** — link/refresh lock the artifact `FOR UPDATE`, then the cited requirement via `lockForRequirement`; edits/unlinks lock the artifact; cap counts and insert/refresh occur in the same transaction; 99→100 concurrency and 101st rejection are tested.
3. **Foreign-project/tenant hiding** — requirement resolution is scoped by tenant and artifact project; unknown/foreign IDs yield `TraceNotFoundError`/404; failed writes are tested for unchanged version/link/audit state.
4. **Staleness and refresh** — freshness is derived by comparing recorded and current requirement versions; requirement changes do not retarget links; explicit PUT refresh updates the recorded version and bumps artifact version once; same-version PUT is a no-op after authorization/version/lifecycle checks.
5. **Durable idempotency** — PostgreSQL claim/result/audit share the creation transaction; replay reauthorizes through the current project visibility/permission check before returning the stored normalized response; reconstruction-safe replay and audit-failure rollback are tested.

The review also checked dependency direction (`packages/requirements-docs` and `packages/contracts` contain no `design-traceability` import), migration/provisioning for existing installs (`migrate` runs before `seedSystemRoles` and `provisionRequestRole`; provisioning grants all public tables after migration), and audit metadata minimization (IDs, kind, state/version fields, changed field names, requirement ID, linked requirement versions only).

Findings resolved during this review: `TraceService.unlinkRequirement` now requires `requirement:read` in addition to `design:write` per spec; permission parameters are typed as `PermissionName`; OpenAPI declares a top-level `traceability` tag. The affected tests were rerun after the final edit and passed (2 files, 120 tests), followed by the final focused run and gates above.

## Limits not closed by this phase

- Phase 1 limitations remain: the API and worker construct separate process-local `InMemoryArtifactStorage` instances; upload → separate worker → verification → deletion remains unverified. `tests/integration/intake-worker.test.ts` and `packages/intake-evidence/src/provenance-verifier.test.ts` are absent.
- The pre-existing baseline import/typecheck failure caused by the absent `packages/intake-evidence/src/source-deletion.ts` was repaired on 2026-12-25; the affected `requirements-service` and `requirements-api` suites and the full focused command now pass as recorded above. Phase 2 remains an initial `requirements-docs` authoring slice.
- No full `pnpm test` run or CI result was obtained; no independent reviewer approval was obtained.
- Trace links are references only. They do not prove requirement satisfaction, verification, or test coverage; `active` does not mean approved or verified.
- This is an initial project-scoped API/domain slice. It does not complete the `design-traceability` roadmap capability. No frontend, LLM generation, test execution/orchestration, RTM export/UI, approval/baseline workflow, artifact history, binary/upload storage, or worker/storage-provider changes were implemented.
