# ADR-010: Privacy lifecycle and data classification

- Status: Accepted
- Date: 2026-12-21

## Context
The platform stores tenant, identity, project, and audit data and may later
process customer documentation containing personal data. Retention periods are
policy inputs that are not yet finalized.

## Decision
Classify data as Public, Internal, Confidential, or Restricted. Production PII is
excluded from demo/golden fixtures. Logs redact secrets and direct PII by key.
Audit rows are append-only; ordinary retention never deletes them, and legal
hold overrides deletion. Export/delete workflows must cover PostgreSQL, vectors,
object storage, Redis, workflow payloads, and eligible telemetry. Exact
retention periods remain open and configurable per data class.

## Alternatives
- Best-effort deletion: rejected (incomplete across stores).
- Fixed retention now: rejected (no approved policy numbers).

## Consequences
- Deletion is a multi-store workflow, not a single SQL delete.
- Legal hold must be represented explicitly before deletion tooling ships.
