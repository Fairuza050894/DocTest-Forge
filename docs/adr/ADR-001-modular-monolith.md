# ADR-001: Modular monolith with explicit module contracts

- Status: Accepted
- Date: 2026-12-21

## Context
Phase 0 needs identity, tenant/project scope, authorization, audit integrity,
API contracts, and deployment skeletons without operational scale that would
justify distributed ownership.

## Decision
Build one application repository with separate API, web, and worker processes.
Modules are `packages/*` boundaries with declared dependencies:
`identity-access → tenant-project → ...` per `spec/capability-map.md`.
Modules depend on contracts, not on each other's internals.

## Alternatives
- Microservices per capability: rejected for Phase 0 (operational overhead,
  no measured scaling evidence).
- Single flat package: rejected (no enforceable module boundary).

## Consequences
- Extraction of a module later is possible behind its contract.
- Runtime is one deployable API plus a worker; the database is shared with RLS.
- The Node HTTP transport is a deliberate Phase 0 substitution for NestJS;
  controllers are framework-agnostic and replaceable.
