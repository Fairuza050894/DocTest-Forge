# Phase 0 operations runbook

All commands were verified in this repository unless marked otherwise.

## Prerequisites

- Node 22+, pnpm 10.30.3
- PostgreSQL 17 reachable at `postgresql://localhost:5432/postgres` (override
  with `TEST_DATABASE_ADMIN_URL`) for integration tests
- Optional: Docker Compose; Helm (not installed on this workstation)

## Quality gate

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm validate:contracts
pnpm test
pnpm build
```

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

## Rollback and recovery (Phase 0 limits)

Migrations are transactional. Reverting a deployed migration is a manual
database restore decision; no automated down migrations ship in Phase 0.
Production disaster recovery, backup restore drills, and SLOs remain outside
Phase 0.
