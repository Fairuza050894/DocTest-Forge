# Phase 2 requirements-docs execution checklist

Plan: [2026-12-22-phase-2-requirements-docs](../docs/superpowers/plans/2026-12-22-phase-2-requirements-docs.md).
Spec: [SPEC-phase-2-requirements-docs](../spec/SPEC-phase-2-requirements-docs.md).

Status: initial authoring slice implemented in the existing checkout (uncommitted); focused and static/package gates passed; see [phase-2-gate.md](../docs/verification/phase-2-gate.md) for evidence, review disposition, and limits. Detailed files, interfaces, acceptance criteria and focused verification commands are in each numbered plan task. Checks below mark execution, not completion of planning.
## Approval
- [x] Human approves the implementation plan.
- [x] Human selects Native or Subagent-driven execution — Subagent-driven execution was used.
- [x] Execution workspace selected: continued in the existing checkout at user selection; unrelated changes preserved (no isolated worktree).
## Contracts and ownership
- [x] Task 1: Strict requirement contracts — no dependencies; strict server-owned fields, Unicode limits, input/output/link schemas.
- [x] Task 2: Scoped role grants — depends on 1; approved four writers, all ten readers, scope/unknown-role rejection.
- [x] Task 3: Schema and RLS invariants — depends on 1; three domain tables, ownership constraints, app-role isolation.
- [x] Checkpoint A: Tasks 1–3 focused checks green; review role matrix and tenant ownership.
## Public persistence boundaries
- [x] Task 4: Tenant-scoped repositories and package wiring — depends on 1/3; caller-owned transaction, deterministic pagination, CAS/claims.
- [x] Task 5: Public intake evidence reader — depends on 1/existing intake; source/version/project identity and digest checks, source lock.
- [x] Checkpoint B: Tasks 4/5 focused checks green; review transaction participation and deletion serialization.
## Requirement authoring
- [x] Task 6: Create/read with durable idempotency — depends on 2/4/5; replay, reauthorization, concurrency, audit rollback.
- [x] Task 7: Optimistic field/state edits — depends on 6; transitions, restore-only, no-ops and atomic combined audit.
- [x] Checkpoint C: Tasks 6/7 focused checks green; review retries, scope and audit metadata.
## Citations and HTTP boundary
- [x] Task 8: Atomic citation link/unlink — depends on 5/7; no-op/cap races, deletion in both orderings, preserved metadata.
- [x] Task 9: Requirements controller boundary — depends on 8; strict path/body/query adaptation, safe 400/403/404/409/500 errors.
- [x] Checkpoint D: Tasks 8/9 focused checks green; review cross-project leaks and requirement-specific 400 mapping.
## API integration
- [x] Task 10: HTTP routes and process composition — depends on 9; six operations, session/CSRF/CORS, durable POST independent of memory cache.
- [x] Task 11: OpenAPI contract parity — depends on 1/9/10; schemas/statuses/no-op/idempotency semantics match runtime.
- [x] Checkpoint E: Tasks 10/11 focused checks green; review real HTTP flow and existing caller regressions.
## Delivery evidence
- [x] Task 12: Focused gate and honest delivery evidence — depends on 1–11; execute final focused tests/static/package checks, resolve fresh review, record outcomes.
- [x] All ten spec success criteria have executed regression evidence linked in docs/verification/phase-2-gate.md.
- [x] Phase 1 storage/worker/cross-process limitations remain explicit and unchanged.
- [x] No claim of frontend, approval/baseline workflow or complete roadmap capability.
Review note: the fresh independent whole-branch review could not complete because reviewer infrastructure was unavailable and then hit repeated rate-limit retries. A direct main-session source review found no actionable defect; this is recorded in `docs/verification/phase-2-gate.md` and is not claimed as independent review. No checkbox is complete based on a planned command or a previous phase's green gate. Selective commits only if authorized; never include unrelated user work.
