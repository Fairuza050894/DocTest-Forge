# Phase 1 operations runbook

This guide preserves Phase 0 setup and access-control procedures and adds the
operational model for Phase 1 intake and evidence. The initial Phase 1 slice
is implemented on the Phase 1 branch; the procedures below describe its
behavior and operational limits as recorded in the
[Phase 1 gate](../verification/phase-1-gate.md). They are not proof that every
flow is deployed or that cross-process ingestion is available.

## Prerequisites

- Node 22+, pnpm 10.30.3
- PostgreSQL 17 reachable at `postgresql://localhost:5432/postgres` (override
  with `TEST_DATABASE_ADMIN_URL`) for integration tests
- Optional: Docker Compose; Helm (not installed on this workstation)

## Quality gate reference

The Phase 0 repository commands are:

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm validate:contracts
pnpm test
pnpm build
```

Phase 1 additionally calls for `pnpm bundle` and
`pnpm audit --audit-level=high`. These are release/check commands, not
operational recovery actions. Phase 1 quality gate results are recorded in `docs/verification/phase-1-gate.md`;
the cross-process worker end-to-end flow remains unverified. See
`docs/verification/phase-0-gate.md` for the separate Phase 0 evidence.

Integration tests create a uniquely named disposable database and app role,
then drop them. Never point them at a shared database. If tests are interrupted,
clean leftovers with an admin connection:

```sh
psql postgresql://localhost:5432/postgres -c '\l' | grep doctest_forge_test
```

## Database setup (local)

```sh
createdb doctest_forge
DATABASE_URL=postgresql://localhost:5432/doctest_forge \
  pnpm --filter @doctest-forge/database db:setup
```

`db:setup` runs migrations, seeds the fixed system roles, and reconciles the
non-privileged request role (`APP_DATABASE_ROLE`, default `doctest_forge_app`).
Request handlers must connect as that role, never as the migration/admin role.

## API process

```sh
DATABASE_URL=postgresql://doctest_forge_app@localhost:5432/doctest_forge \
ALLOWED_ORIGINS=http://localhost:3001 PORT=3000 \
  node dist/apps/api/src/index.js
```

Probes: `GET /api/v1/health` (liveness), `GET /api/v1/ready` (readiness, 503 when
the database is unavailable).

## Development stack

```sh
cp .env.example .env   # fill locally; never commit values
docker compose -f infra/compose/docker-compose.yml --env-file .env config
docker compose -f infra/compose/docker-compose.yml --env-file .env up -d postgres redis temporal minio
```

## Phase 1 ingestion operations

### Storage boundary

The `ArtifactStorage` interface has an in-memory implementation in Phase 0.
It stores objects in the current process and is not durable across process
restarts or shared across API/worker instances. Tenant-prefixed keys and hash
checks do not make that adapter persistent. Do not treat an upload as durably
retained or run a multi-instance production intake workflow on the in-memory
adapter. A persistent artifact adapter and its deployment configuration must
be confirmed before production use. Database durability of job metadata does
not imply durability of the original artifact.

### Stuck or apparently stalled jobs

1. Confirm API and worker readiness and inspect worker/database logs for the
   job id, tenant-safe correlation data, last error, and current state. Never
   log document text, secrets, or full uploaded payloads.
2. If the job remains `running`, check whether the recorded lease has expired
   and whether a worker is still heartbeating it. A live, unexpired lease is
   owned work; do not start a second execution or edit its row.
3. After expiry, the queue is designed to make eligible work reclaimable by a
   worker. Confirm that the worker is running and observe the persisted state
   and attempts through the supported job-status interface before escalating.
   Do not manually change lease fields or reset status in SQL.
4. If no supported job-status or operator controls are deployed, preserve the
   job id and relevant redacted logs and escalate to the service owner. This
   runbook does not define an admin endpoint or SQL recovery procedure.

### Retry and terminal failure

Retryable failures return to the queue immediately, up to the configured attempt
maximum; Phase 1 does not implement exponential backoff. Terminal failure retains
the error and any evidence already committed. Inspect the structured error, attempt count, and worker
availability first. Do not create a replacement source or delete the job to
force another attempt: that can obscure provenance or duplicate work. No
operator-triggered retry API/command is specified here. If the job is terminal
and no supported retry control is deployed, capture the job id and sanitized
error and escalate rather than mutating queue state directly.

### Cancellation

Cancellation is intended to transition a job to `cancelled`; committed evidence
is retained and is not implicitly rolled back. Use only a deployed, authorized
cancellation control and verify the resulting job state. The plan defines queue
cancellation behavior but does not establish an operator-facing cancel route or
command. If none is exposed, escalate; do not kill database rows or delete
source data as a substitute for cancellation.

### Deletion and legal hold

A source deletion request is intended to check legal hold and audit the
outcome. An active hold blocks deletion with `LEGAL_HOLD_ACTIVE`; do not remove
the hold or manually delete records/artifacts to work around it. For an
unheld source, use only the deployed authorized deletion workflow and confirm
its reported outcome. Deletion spans database metadata and artifact storage. A storage deletion
failure leaves the database metadata intact, but a later database or audit
failure can leave a source row whose artifacts have already been removed. There
is no cross-store recovery protocol in Phase 1. If the workflow fails after
artifact removal, preserve the source id and sanitized error and escalate; do
not retry blindly or claim atomic rollback. Do not claim deletion complete
based only on a database row disappearing. Verify the deployed storage adapter
and recovery procedure before production use.

## Troubleshooting

| Symptom | Check |
|---|---|
| `ECONNREFUSED` in DB tests | PostgreSQL running; `TEST_DATABASE_ADMIN_URL` correct |
| `permission denied` on audit rows | Request role is right; only admin may alter audit schema |
| `row-level security` violation | Transaction set `app.tenant_id`; do not bypass RLS |
| 401 on API | `__Host-` cookie present; session not expired/revoked |
| 403 `CSRF_FAILED` | Send the `x-csrf-token` issued by `/api/v1/me` |
| 409 `IDEMPOTENCY_KEY_REUSED` | New key per distinct request payload |
| readiness 503 | Database reachable from the API process |
| Intake job appears stuck | Follow the stuck-job steps above; check lease/worker state, do not edit queue rows |
| Artifact missing after restart | In-memory storage is process-local; do not assume the artifact can be recovered from job metadata |

## Rollback and recovery limits

Migrations are transactional. Reverting a deployed migration is a manual
database restore decision; no automated down migrations are documented here.
Production disaster recovery, backup restore drills, and SLOs remain outside
this runbook. Phase 1 ingestion recovery additionally depends on a persistent
artifact adapter; the in-memory implementation cannot recover artifact bytes
after process loss.
