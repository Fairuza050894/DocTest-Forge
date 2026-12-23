# DocTest Forge

Multi-tenant platform for documentation-to-test automation. Phase 0 established
identity, tenant/project scope, RBAC, tamper-evident audit logging, API
contracts, and deployment foundations. Phase 1 adds document intake, deterministic
chunking, provenance verification, durable job polling, and legal-hold-aware
source deletion.

Current status: **Phase 1 intake and evidence implemented (initial slice)** on
branch `2026-12-22-phase-1-intake-evidence`. The cross-process upload → worker →
verification → deletion flow remains unverified and artifact storage is
process-local in-memory; see the
[Phase 1 runbook](docs/operations/phase-0-runbook.md), [ADR-011](docs/adr/ADR-011-intake-evidence-provenance.md),
and [Phase 1 gate evidence](docs/verification/phase-1-gate.md).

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
- `packages/intake-evidence` — intake repositories, parsers, chunker, provenance, and worker queue
- `spec/` — capability map, Phase 0, and Phase 1 intake/evidence specifications
- `docs/` — ADRs, architecture, threat model, operations guidance, and verification evidence

## Documentation

- [Architecture context](docs/architecture/c4-context.md)
- [Container view](docs/architecture/c4-container.md)
- [Data flow](docs/architecture/data-flow.md)
- [Threat model](docs/architecture/threat-model.md)
- [Data classification and retention](docs/architecture/data-classification-retention.md)
- [Phase 1 operations runbook (retains Phase 0 setup guidance)](docs/operations/phase-0-runbook.md)
- [Phase 1 intake and evidence specification](spec/SPEC-phase-1-intake-evidence.md)
- [Phase 1 implementation plan](docs/superpowers/plans/2026-12-22-phase-1-intake-evidence.md)
- [Phase 1 verification gate evidence](docs/verification/phase-1-gate.md): quality gates passed; worker end-to-end flow remains unverified.
- [ADR-011: Intake evidence provenance](docs/adr/ADR-011-intake-evidence-provenance.md)
- [ADRs](docs/adr/)

## Security posture

Aligned with OWASP ASVS/Top 10, ISO/IEC 27001/27002 references, and
GDPR/UU PDP-ready controls. This repository makes no certification or legal
compliance claim. See `infra/ci/security-policy.md`.

## License

MIT
