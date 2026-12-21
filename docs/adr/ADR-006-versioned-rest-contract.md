# ADR-006: Versioned REST contract with one error envelope

- Status: Accepted
- Date: 2026-12-21

## Context
Frontend, API, and future integrations need one stable contract. Errors must be
machine-readable and must not leak internals.

## Decision
All public paths live under `/api/v1`, fields are camelCase, lists are
paginated, and every error uses
`{ "error": { "code", "message", "details?" } }`. Zod schemas in
`packages/contracts` are the runtime authority; OpenAPI 3.1 is checked against
them by tests. Retryable mutations require an `Idempotency-Key`.

## Alternatives
- GraphQL: rejected for Phase 0 scope.
- Unversioned REST: rejected (breaking changes would be unavoidable).

## Consequences
- Contract changes require both schema and OpenAPI updates.
- SSE progress is reserved for a later task; no streaming endpoint ships yet.
