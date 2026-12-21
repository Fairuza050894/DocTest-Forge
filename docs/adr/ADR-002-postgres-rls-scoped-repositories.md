# ADR-002: PostgreSQL as system of record with RLS and scoped repositories

- Status: Accepted
- Date: 2026-12-21

## Context
Every persisted entity is multi-tenant from the first row. A single missed
`WHERE tenant_id` must not expose another tenant.

## Decision
PostgreSQL is the system of record. SQL migrations create explicit tenant
foreign keys and forced row-level security on tenant-owned tables. Request
paths use `createScopedRepositories(context)` inside a transaction that sets
`app.tenant_id` with `set_config(..., true)`. The request database role is
non-superuser and has no `BYPASSRLS`.

## Alternatives
- Application-only filtering: rejected as defense-in-depth is required.
- Schema/database per tenant: rejected for Phase 0 operational complexity.

## Consequences
- Two independent isolation layers (repository predicates + RLS).
- Every request transaction must set tenant context; unscoped queries return
  no rows under RLS.
- Migration/admin connections are separate from request connections.
