# ADR-009: Idempotency for retryable mutations

- Status: Accepted
- Date: 2026-12-21

## Context
A retried project creation must not create duplicates, and a reused key with a
different payload must not replay the first response.

## Decision
Retryable mutations require an `Idempotency-Key`. `IdempotencyStore.claim`
atomically records a key with a canonical request hash. Same key + same hash
replays the stored response; same key + different hash returns
`IDEMPOTENCY_KEY_REUSED` (409); an in-flight duplicate returns
`IDEMPOTENCY_IN_PROGRESS` (409); a missing key returns
`IDEMPOTENCY_KEY_REQUIRED` (422). The Phase 0 implementation is bounded,
TTL-expiring, in-process storage behind the interface.

## Alternatives
- No idempotency: rejected for retryable writes.
- Check-then-insert: rejected (race).

## Consequences
- Multi-instance deployments need the PostgreSQL/Redis implementation of the
  same interface.
- A crash after mutation and before completion leaves the key in flight until
  TTL; clients get 409 rather than an unsafe replay.
