# Phase 0 verification gate

- Date: 2026-12-21
- Branch: `2026-12-20-phase-0-foundation`
- Reference: Phase 0 end-to-end gate (plan Task 11)
- Environment: macOS arm64, Node 22.17.1, pnpm 10.30.3, PostgreSQL 17.11 at `postgresql://localhost:5432/postgres`, Vitest 5.1.2
- Docker daemon: unavailable; Helm CLI: unavailable

## Commands and exact results

| Command | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0 — 30 test files, 204 tests passed |
| `pnpm build` | exit 0 |
| `pnpm bundle` | exit 0 — api, worker, web entrypoints bundled |
| `pnpm validate:contracts` | exit 0 |
| `pnpm audit --audit-level=high` | exit 0 — "No known vulnerabilities found" |
| `pnpm exec vitest run tests/e2e/login-project-audit.spec.ts` | exit 0 — 5 tests passed |
| `docker compose -f infra/compose/docker-compose.yml config` | exit 0 |
| `helm template` | NOT RUN — Helm is not installed on this workstation |

## E2E flow evidence

`tests/e2e/login-project-audit.spec.ts` runs against real PostgreSQL through the
HTTP boundary:

1. Owner and Viewer log in (server-side session cookies) and `/api/v1/me`
   returns their server-resolved roles.
2. Owner project creation succeeds (201); the same mutation by Viewer is
   denied (403 `FORBIDDEN`).
3. A mutation without CSRF is rejected (403 `CSRF_FAILED`).
4. The created project produces exactly one `project.created` audit event;
   `AuditVerifier` validates the chain, and a tampered payload fails with
   `HASH_MISMATCH`.
5. A non-auditor audit verification request is denied (403); the audit
   mutation route is 404; logout revokes the session and reuse returns 401.

## Quality gate checklist

- [x] Login demo through the explicitly labeled development/identity boundary
      (session created from verified identity; development adapter tests).
- [x] Workspace/project RBAC permits allowed operations and denies cross-scope
      access.
- [x] Tenant isolation integration tests pass.
- [x] Append-only audit contract and hash-chain verifier detect mutation,
      removal, and reorder.
- [x] OpenAPI contract validates.
- [ ] CI green on the final commit — the workflow is defined, but no CI run is
      available from this workstation.
- [x] ADRs, C4, threat model, data policy, and runbook exist.
- [x] No secrets committed; `.env.example` is placeholder-only.
- [x] Known limitations and unresolved decisions recorded (below).

## Known limitations

- Docker daemon unavailable: no container image build or Compose startup was
  executed; only `docker compose config` validated.
- Helm CLI unavailable: chart was validated by static manifest tests, not
  `helm template`.
- No browser automation dependency: the E2E flow is an HTTP-level smoke test
  against real PostgreSQL, not a rendered-UI browser test.
- Vitest was upgraded to 5.1.2 to clear known critical dev-dependency
  advisories (tinypool); all suites pass on it.
- Idempotency storage is in-process for Phase 0; multi-instance deployments
  need the PostgreSQL/Redis implementation of the same interface.
- Exact retention periods, legal-hold workflow, and PII masking policy remain
  open decisions.
- Final whole-branch review was performed by the controller inline after five
  subagent review dispatches failed on provider outages. Stakeholder gate
  approval is still required before Phase 1 (plan Task 11 Steps 5-6).

## Evidence locations

- Unit/integration/E2E suites: `packages/**/*.test.ts`, `tests/**/*.test.ts`,
  `tests/e2e/login-project-audit.spec.ts`.
- Contracts: `packages/contracts/openapi.yaml` and
  `packages/contracts/src/openapi.test.ts`.
- Architecture and threat model: `docs/architecture/`.
- Decisions: `docs/adr/`.
- Operations: `docs/operations/phase-0-runbook.md`.
