# ADR-003: Fixed system roles with pure, scope-aware authorization

- Status: Accepted
- Date: 2026-12-21

## Context
The product specification fixes ten system roles. Permissions must be explicit
at tenant, workspace, and project scope, and must never come from client
claims or UI state.

## Decision
`packages/identity-access/src/authorization-policy.ts` owns the fixed role and
permission matrix. `authorize(actor, action, resource)` is a pure function over
a server-derived `ActorContext` (tenant, user, membership grants) and a
validated `ResourceScope`. Unknown roles, permissions, malformed scopes, and
tenant mismatches fail closed. Memberships are loaded from PostgreSQL in a
tenant-scoped transaction; a membership covers its own scope and descendant
scopes only.

## Alternatives
- Attribute-based policy engine: deferred; adds a dependency before the fixed
  matrix is exhausted.
- Permissions embedded in session tokens: rejected (stale and client-visible).

## Consequences
- The matrix is duplicated in the seed; a test proves they cannot drift.
- Project-level membership does not authorize workspace-level actions.
- Future custom roles must extend the policy deliberately, not by string match.
