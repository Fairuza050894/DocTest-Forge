# Phase 1 Design Specification: Intake and Evidence

Status: proposed
Date: 2026-12-22
Owner: DocTest Forge engineering

## Objective

Implement the `intake-evidence` module: the authorized, auditable path that turns customer-supplied documents into tenant-scoped, hash-verified source records and chunks with provenance. Phase 1 builds on the Phase 0 foundation (identity, tenant/project scope, RBAC, audit chain, API contracts, deployment skeleton) and ends at a working vertical slice: a Project Owner uploads a document into a project, the worker parses and chunks it, every chunk links back to its source hash and offsets, and an Auditor can list and verify the evidence through the API.

The core trust rule continues: uploaded content is untrusted until validated, size-limited, hash-verified, and linked to evidence. No claim about a document is presented as verified without its evidence record.

Primary users: Project Owner and Platform Admin (manage sources), Business Analyst / QA Engineer (view sources and chunks), Auditor (read and verify provenance), Viewer (read-only listing).

## Scope

### In scope

1. Source ingestion API for text-like documents (Markdown, plain text, JSON, CSV, HTML, PDF text layer, DOCX) with bounded size, allowed content types, and streaming checksum.
2. Durable ingestion jobs through the existing `WorkflowRunner` boundary: parse → normalize → chunk → persist, with retryable stages and failure records.
3. Tenant-scoped storage of sources, source chunks, and evidence links; object storage for original artifacts via `ArtifactStorage` (tenant-prefixed keys).
4. Deduplication by content hash per tenant/project and immutable source versions.
5. Provenance: every chunk records source id, source version, byte offsets, character offsets, parser id/version, and source SHA-256.
6. Audit events for source upload, ingestion start/success/failure, and source deletion request, in the existing per-tenant hash chain.
7. API surface under `/api/v1`: source upload, source list/get, chunk list with pagination, ingestion job status, and provenance verification endpoint.
8. RBAC extension: new permissions `source:read`, `source:upload`, `source:delete`, `job:read` granted by scope to existing fixed roles.
9. Worker process actually consumes queued ingestion jobs (the in-process runner is replaced behind the same interface for multi-process operation via the database queue table).
10. OpenAPI 3.1 updates, integration tests on disposable PostgreSQL, and documentation (ADR + runbook updates).

### Out of scope for Phase 1

- OCR for scanned documents and audio diarization (Phase 1 accepts only text-bearing formats; scanned PDFs fail with a clear `UNSUPPORTED_CONTENT` error).
- Repository/APK/IPA discovery and crawling (later `brownfield-discovery` phase).
- Requirement/claim extraction, BRD/PRD/SRS generation (later `requirements-docs` phase).
- LLM calls of any kind; chunking is deterministic.
- Malware scanning engine integration and sandboxed document rendering.
- Connectors to GitHub/Jira/Azure DevOps.

## Confirmed decisions

- Module boundary: `intake-evidence` depends on `tenant-project` contracts only; it does not import implementation details from downstream modules.
- Parsers are pure functions behind a `DocumentParser` registry keyed by detected content type; each declares supported media types and a version string recorded in provenance.
- Chunking is deterministic (fixed target size with paragraph/sentence boundaries, overlapping window), so the same input and parser version always produce identical chunk hashes.
- Original artifacts are stored via `ArtifactStorage` with keys `tenants/<tenantId>/projects/<projectId>/sources/<sourceId>/<version>/<sha256>.<ext>`.
- Source records are immutable per version; re-upload of an identical hash returns the existing source (`DUPLICATE_SOURCE`), a changed hash creates a new version.
- Ingestion runs as a durable job; job state is persisted (`queued`, `running`, `succeeded`, `failed`, `cancelled`) so the worker can resume after restart.
- Deletion is a request with audit and legal-hold awareness: while a legal hold flag is set, deletion returns `LEGAL_HOLD_ACTIVE`; otherwise artifacts, chunks, and source rows are removed in one workflow and the deletion is audited.
- Evidence verification recomputes SHA-256 over each stored artifact and chunk text and compares to recorded hashes; it returns per-chunk status rather than a single boolean.

## Architecture

```text
apps/api  ── SourceController ── SourceService ── ScopedRepositories
   │                                     │
   │                                     └── AuditService (hash chain)
   │
   └── IngestionJobController ── JobQueueRepository (Postgres queue table)
                                      │
apps/worker ── JobConsumer ── IngestionPipeline ── ParserRegistry ── Chunker
                                      │
                              ArtifactStorage (S3 adapter / in-memory)
                                      │
                              PostgreSQL (sources, source_versions, source_chunks, evidence_links)
```

Jobs use `SELECT ... FOR UPDATE SKIP LOCKED` for at-most-once concurrent consumption, a bounded lease with heartbeat, and exponential retry with a max attempt count; terminal failure keeps the error and partial evidence. Every database transaction runs with tenant context and RLS (`app.tenant_id`), and the worker resolves the tenant from the persisted job row, never from the job payload alone.

## Data model (conceptual)

- `sources`: id, tenant_id, project_id, created_by, created_at, deleted_at, legal_hold.
- `source_versions`: id, tenant_id, source_id, version, sha256, byte_size, content_type, storage_key, parser_id, parser_version, status, created_at.
- `source_chunks`: id, tenant_id, source_version_id, ordinal, text, sha256, byte_start, byte_end, char_start, char_end.
- `evidence_links`: id, tenant_id, source_version_id, chunk_id, kind (`source-hash`, `chunk-hash`, `offset-map`), digest, created_at.
- `ingestion_jobs`: id, tenant_id, project_id, source_version_id, state, attempts, lease_owner, lease_expires_at, last_error, created_at, updated_at.

All tenant-owned tables carry `tenant_id` with composite foreign keys and forced RLS, following Phase 0 conventions.

## API contract (summary)

- `POST /api/v1/projects/{projectId}/sources` (multipart or base64 JSON body; `Idempotency-Key` required) → 201 source with version and job id.
- `GET /api/v1/projects/{projectId}/sources` → paginated list.
- `GET /api/v1/sources/{sourceId}` → source with latest version.
- `GET /api/v1/sources/{sourceId}/chunks?page=&pageSize=` → paginated chunks.
- `GET /api/v1/sources/{sourceId}/verify` → per-chunk hash verification result.
- `GET /api/v1/ingestion-jobs/{jobId}` → job status.
- `DELETE /api/v1/sources/{sourceId}` → 202 deletion accepted / 409 legal hold.

All errors use the existing structured envelope; all list responses use the existing pagination meta with the `totalPages` invariant enforced server-side.

## SDLC/STLC alignment

| SDLC activity | Phase 1 control | STLC activity |
|---|---|---|
| Discovery | source inventory, content-type allowlist, size limits | test basis analysis |
| Requirements | traceable source/chunk/evidence requirements | test plan traceability |
| Design | parser registry, chunking algorithm, queue state machine | scenario/case design |
| Implementation | TDD per task, migrations with RLS | test data and fixtures |
| Verification | unit + integration + tenant isolation + tamper tests | execution and evidence |
| Release | quality gates, OpenAPI validation | test report |
| Operation | audit, retries, cancellation, runbook | regression and monitoring |

The platform remains **aligned with** ISO/IEC/IEEE 29148, 12207, 15289, 29119, 25010; ISO/IEC 27001/27002; OWASP ASVS. Alignment is a design objective, not certification.

## Commands

Authoritative repository commands (unchanged conventions):

```text
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm validate:contracts
pnpm build
pnpm bundle
pnpm audit --audit-level=high
```

## Quality gate

Phase 1 is complete only when all are demonstrated:

- Upload → ingestion → chunk listing → verification works end to end on disposable PostgreSQL.
- Cross-tenant access to sources, chunks, jobs, and artifacts is denied by repository scope and by RLS.
- Re-uploading identical content deduplicates; a modified document creates a new immutable version.
- Tampered chunk text or artifact bytes are detected by the verify endpoint.
- Unsupported content type, oversized payload, and malformed document return structured 4xx errors without partial writes.
- Job retry, lease expiry recovery, and cancellation are tested.
- Legal hold blocks deletion; deletion removes all stores and is audited.
- OpenAPI validates; all tests, lint, typecheck, build, bundle, and audit pass.
- No secrets or document content in logs; artifacts are tenant-prefixed.

## Assumptions

1. Phase 0 contracts (`TenantContext`, `ScopedRepositories`, `AuditService`, `ArtifactStorage`, `WorkflowRunner`, error envelope, pagination) are stable and reused.
2. Local PostgreSQL with a disposable-database test harness is available; Docker is not required for tests.
3. PDF parsing covers the text layer only; scanned pages are rejected rather than silently producing empty text.
4. Multipart parsing is implemented at the HTTP boundary with bounded buffers; no third-party web framework is required.
5. Chunk size and overlap are configuration values with documented defaults, not magic constants.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Malicious document exploits parser | Critical | Allowlist, size caps, pure parsers, fuzz-ish malformed fixtures, no shell/network access |
| Partial ingestion leaves inconsistent evidence | High | One transaction per stage with status, retry resumes from persisted stage |
| Duplicate or reordered chunks | High | Deterministic chunking and ordinal uniqueness constraints |
| Cross-tenant artifact key guess | Critical | Tenant-prefixed keys plus storage-level tenant check and RLS on metadata |
| Unbounded payload exhausts memory | High | Streaming checksum, body limit, per-file and per-project quotas |
| Job starvation or duplicate processing | Medium | SKIP LOCKED, lease + heartbeat, unique active job per source version |
| Legal-hold bypass | High | Legal hold checked in the same transaction as deletion, audited |

## Open questions

- Final per-tenant storage quota values (Phase 1 ships a configurable default).
- Whether a real S3/MinIO adapter ships in Phase 1 or the in-memory adapter remains for tests with an S3 adapter in Phase 2.
- Approved retention period for source artifacts (currently inherits the platform data policy with no hardcoded values).

## Approval

This document must be approved before the Phase 1 implementation plan is executed. Approval covers scope, architecture, data model direction, quality gate, and assumptions. Open questions may remain if explicitly accepted as deferred.
