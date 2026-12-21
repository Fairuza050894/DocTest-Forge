# DocTest Forge

Multi-tenant enterprise foundation for documentation-to-test automation.
Phase 0 proves login, workspace/project RBAC, tamper-evident audit logging,
validated API contracts, deployment skeletons, and a green quality gate.

Current status: **Phase 0 foundation implemented** on branch
`2026-12-20-phase-0-foundation`.

## Requirements

- Node.js 22+
- pnpm 10.30.3 (`corepack enable`)
- PostgreSQL 17 for integration tests (`TEST_DATABASE_ADMIN_URL`, default
  `postgresql://localhost:5432/postgres`)
- Optional: Docker Compose for the local stack; Helm only for Kubernetes work

## Quick start

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate:contracts
```

Integration tests create and drop uniquely named disposable PostgreSQL
databases plus a non-privileged request role. They never touch an existing
database. `DATABASE_URL` is not used by tests; set `TEST_DATABASE_ADMIN_URL`
only when the default admin connection is wrong.

## Local stack

```sh
cp .env.example .env   # fill placeholders locally; never commit real values
docker compose -f infra/compose/docker-compose.yml --env-file .env up -d
```

See `infra/compose/README.md`.

## Repository map

- `apps/api` — HTTP boundary, controllers, error envelope, health routes
- `apps/web`, `apps/worker` — web and worker process boundaries
- `packages/contracts` — shared Zod contracts and OpenAPI 3.1
- `packages/database` — migrations, RLS, scoped repositories, seed
- `packages/identity-access` — OIDC/SAML/development adapters, sessions, policy
- `packages/tenant-project` — project and membership services
- `packages/audit` — canonical JSON, per-tenant hash chain, verifier
- `packages/platform` — health, correlation, idempotency, workflow/storage interfaces
- `spec/` — capability map and Phase 0 specification
- `docs/` — ADRs, architecture, threat model, operations runbook

## Documentation

- [Architecture context](docs/architecture/c4-context.md)
- [Container view](docs/architecture/c4-container.md)
- [Data flow](docs/architecture/data-flow.md)
- [Threat model](docs/architecture/threat-model.md)
- [Data classification and retention](docs/architecture/data-classification-retention.md)
- [Phase 0 runbook](docs/operations/phase-0-runbook.md)
- [ADRs](docs/adr/)

## Security posture

Aligned with OWASP ASVS/Top 10, ISO/IEC 27001/27002 references, and
GDPR/UU PDP-ready controls. This repository makes no certification or legal
compliance claim. See `infra/ci/security-policy.md`.

## License

MIT
