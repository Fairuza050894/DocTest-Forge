# ADR-011: Intake evidence provenance and lifecycle

- Status: Accepted
- Date: 2026-12-22

## Context
Phase 1 turns customer-provided documents into source records and chunks that can support later requirements and tests. Uploaded bytes are untrusted, may contain sensitive information, and must remain attributable to an immutable source version. Consumers need to distinguish parser/chunker output from the original document and verify integrity. Processing is asynchronous, so duplicate work, worker crashes, cancellation, retries, and deletion must have explicit semantics. Phase 0 defines the tenant-scoped repository, audit, workflow, and artifact-storage boundaries; it does not provide durable artifact storage by itself.

## Decision

- **Parser registry:** Parsers are pure functions selected through a registry keyed by detected/validated content type. Each parser declares supported media types and a stable id/version. The parser id and version are recorded with the source version so a chunk's derivation can be identified. Unsupported or malformed content fails with a structured error; Phase 1 does not perform OCR or call an LLM.
- **Deterministic chunking:** Chunking uses configured fixed target size and overlap, respecting paragraph/sentence boundaries where possible. Given identical bytes and parser version/configuration, it must produce the same ordered chunk text and hashes. Chunk offsets retain both byte and character positions so evidence can be mapped back to the source representation.
- **Immutable versions and deduplication:** A source version is immutable. Re-uploading identical content within the tenant/project returns the existing source/version as a duplicate; changed content creates a new version rather than rewriting prior provenance. Original artifact keys are tenant/project/source/version/hash scoped.
- **Evidence links:** Each chunk records its source version, ordinal, offsets, parser provenance, and SHA-256. Evidence links record the source hash, chunk hash, and offset map. Verification recomputes the stored artifact and chunk hashes and reports per-chunk status; a hash mismatch is a failed verification, not a silently repaired record.
- **Queue and leases:** Ingestion is represented by persisted job states (`queued`, `running`, `succeeded`, `failed`, `cancelled`). Workers claim jobs with database locking (`FOR UPDATE SKIP LOCKED`) and a bounded lease; heartbeat extends ownership. An expired lease makes an eligible job reclaimable. Retryable failures return to the queue until the configured attempt maximum; terminal failures preserve the error and any already committed evidence. Phase 1 retries immediately and does not implement exponential backoff. Cancellation is an explicit state transition and must not erase committed evidence. Tenant identity is resolved from the persisted job row, not trusted from payload data.
- **Deletion and legal hold:** Deletion locks the tenant-scoped source row and checks legal hold before deleting artifacts, source metadata, versions, chunks, evidence links, and jobs. An active hold blocks deletion with `LEGAL_HOLD_ACTIVE`; success appends `source.deleted` in the database transaction. Audit records remain append-only under the existing audit policy. Artifact storage and PostgreSQL cannot participate in one atomic transaction: a storage failure leaves metadata intact, but a later database or audit failure can roll back metadata after artifacts have been removed. Phase 1 does not provide a cross-store recovery protocol, so this workflow is not safe to represent as atomic deletion with a persistent external store.

## Alternatives

- **Parse and chunk inline in the upload request:** rejected because document processing can outlive request limits and cannot recover cleanly from process failure.
- **Opaque whole-document evidence only:** rejected because it cannot identify which source region supports a chunk or verify individual chunk integrity.
- **Mutable source rows overwritten on re-upload:** rejected because historical evidence would become ambiguous and prior references could silently change.
- **Best-effort deletion or deleting rows before checking legal hold:** rejected because it can leave artifact/metadata disagreement or violate preservation requirements.
- **Nondeterministic semantic/LLM chunking:** rejected for Phase 1 because replay and provenance would not be reproducible and LLM calls are out of scope.

## Consequences

- Parser/chunker version and configuration are part of reproducibility and must be retained with provenance.
- Retry and lease behavior require operational visibility into state, attempts, lease expiry, and last error; operators must not delete/recreate rows manually to unstick jobs.
- Chunk offsets refer to the parser's documented normalized representation as well as source byte positions; transformations must not imply that normalized text is byte-identical to the original.
- Tenant-scoped database access and tenant-prefixed artifact keys are both required; neither is a substitute for the other.
- Phase 0's `InMemoryArtifactStorage` is process-local and not durable across restarts or instances. It is suitable for local/test boundary use only; production durability requires a persistent adapter and deployment configuration.
- Retention periods and storage quota values remain policy/configuration inputs, not fixed by this ADR. This decision does not claim certification or completed end-to-end verification.
