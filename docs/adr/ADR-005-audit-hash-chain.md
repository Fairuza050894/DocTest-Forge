# ADR-005: Per-tenant SHA-256 audit hash chain

- Status: Accepted
- Date: 2026-12-21

## Context
Audit evidence must be tamper-evident, deterministically ordered, and
tenant-isolated. Concurrent appends must not fork a chain.

## Decision
Each tenant has one chain. `AuditService.append` runs inside the tenant
transaction, takes `pg_advisory_xact_lock(hashtext('audit-chain:<tenant>'))`,
reads the tail, assigns `sequence = tail + 1`, and computes
`SHA-256(previousHash || canonicalPayload)`. Canonical JSON sorts object keys,
preserves array order, rejects non-finite numbers and non-plain objects. The
request role has no UPDATE/DELETE on `audit_events`. `AuditVerifier` detects
changed payloads (`HASH_MISMATCH`), removed events (`BROKEN_LINK`/`OUT_OF_ORDER`),
and reordering (`OUT_OF_ORDER`).

## Alternatives
- External append-only log: deferred; database provides transactional ordering.
- Merkle tree: more complexity without Phase 0 need.

## Consequences
- Appends for one tenant serialize on the advisory lock.
- Verification of a page is not full-chain verification; the auditor endpoint
  currently verifies the returned page.
- Hash metadata must exclude secrets/PII by allowlist at the caller.
