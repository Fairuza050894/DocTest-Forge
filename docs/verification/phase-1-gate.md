# Phase 1 gate evidence

Status: **quality gates passed; end-to-end worker flow not verified**.

Run from the repository root on the Phase 1 branch:

| Gate | Result |
|---|---|
| `pnpm lint` | PASS |
| `pnpm typecheck` | PASS |
| `TEST_DATABASE_ADMIN_URL='postgresql://user@127.0.0.1:5432/postgres' pnpm test` | PASS — 42 files, 288 tests |
| `pnpm build` | PASS |
| `pnpm bundle` | PASS — bundled API, worker, and web |
| `pnpm validate:contracts` | PASS |
| `pnpm audit --audit-level=high` | PASS — no known vulnerabilities found |

Focused intake/deletion verification also passed:

```sh
TEST_DATABASE_ADMIN_URL='postgresql://user@127.0.0.1:5432/postgres' pnpm exec vitest run \
  packages/intake-evidence/src/job-queue.test.ts \
  packages/intake-evidence/src/job-consumer.test.ts \
  packages/intake-evidence/src/ingestion-pipeline.test.ts \
  packages/intake-evidence/src/ingestion-pipeline.retry.test.ts \
  tests/integration/intake-api.test.ts \
  packages/platform/src/artifact-storage.test.ts \
  packages/intake-evidence/src/source-deletion.test.ts
```

Result: 7 files, 29 tests passed. The full `pnpm test` gate subsequently passed after fixing deterministic parser failures to terminally fail while keeping transient ingestion failures retryable.

## End-to-end status

The required upload → worker ingestion → chunk listing → provenance verification → deletion flow was **not run**. The API and worker each construct separate `InMemoryArtifactStorage` instances; uploaded objects are process-local and invisible to a separately launched worker. The worker also requires `DATABASE_URL`, `WORKER_TENANT_ID`, and `WORKER_ACTOR_ID`. Do not claim a successful cross-process ingestion flow or production durability until storage is shared and persistent and the flow is exercised.

Task 6 has focused queue/consumer and pipeline tests, but no `tests/integration/intake-worker.test.ts` exists. The current tests do not prove concurrent PostgreSQL claims, lease-expiry recovery, or cancellation of a live worker job end to end. Cancellation exists as a queue state transition but has no user-facing cancel route/command. These remain gaps against the full Task 6 acceptance criteria.

Deletion spans PostgreSQL and artifact storage, which cannot be committed atomically. A storage deletion failure preserves metadata; a later database/audit failure may leave metadata referencing a deleted artifact. Phase 1 has no cross-store recovery protocol.
