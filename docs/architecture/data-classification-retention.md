# Data classification, retention, export, and legal hold

## Classes

| Class | Examples | Handling |
|---|---|---|
| Public | Product docs, published manuals | No restriction |
| Internal | Project names, tenant metadata | Authenticated tenant scope |
| Confidential | Memberships, audit metadata, source documents | Tenant scope, least privilege, no logs |
| Restricted | Credentials, session tokens, secrets, regulated PII | Never persisted in plaintext or logged; redacted |

## Retention

- Audit events are append-only and are **not** deleted for ordinary retention.
- Exact retention periods per class are **open**: they are policy inputs, not
  hardcoded values. Configure them per deployment before production use.
- Legal hold overrides deletion for held records. Phase 1 source deletion checks
  the persisted legal_hold flag and returns `LEGAL_HOLD_ACTIVE`; deletion spans
  PostgreSQL and artifact storage and is not atomic across stores.
- Session rows expire by `expires_at` and can be revoked; expired rows may be
  purged after their retention window.

## Export and deletion

Export/deletion workflows must cover every store: PostgreSQL, pgvector
embeddings, S3-compatible object storage, Redis, Temporal payloads, and
eligible telemetry. Deletion is a coordinated workflow, not one SQL statement.
Exports must be tenant-scoped, authenticated, audited, and free of secrets and
unnecessary PII.

## Demo and test data

Production PII is excluded from demo/golden fixtures unless an explicit masked
fixture policy is approved. Integration tests use synthetic emails and
disposable databases. Logs redact secrets and direct PII by key.

## Open decisions

- Approved retention periods per data class.
- Legal-hold authority and workflow.
- Masking standard for approved PII fixtures.
- Backup tombstone handling after deletion.
