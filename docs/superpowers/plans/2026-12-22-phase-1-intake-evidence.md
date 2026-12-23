# DocTest Forge Phase 1 Intake and Evidence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the `intake-evidence` vertical slice: authorized document upload, durable ingestion, deterministic chunking, hash-verified provenance, tenant-isolated storage, and audited lifecycle.

**Architecture:** Extend the Phase 0 modular monolith. A new `packages/intake-evidence` module owns sources, versions, chunks, evidence links, parsers, and the chunker. The API exposes the source/job endpoints through a controller; the worker consumes a PostgreSQL-backed job queue using `SKIP LOCKED` leases. All persistence goes through tenant-scoped repositories with RLS; originals live in `ArtifactStorage` under tenant-prefixed keys; audit writes use the existing per-tenant chain.

**Tech Stack:** TypeScript, pnpm workspaces, PostgreSQL 17 with RLS, Zod contracts, OpenAPI 3.1, Node HTTP controllers, Vitest, `pg`, existing `ArtifactStorage`/`WorkflowRunner`/`AuditService` boundaries.

**Spec:** `spec/SPEC-phase-1-intake-evidence.md`; capability boundaries: `spec/capability-map.md`

## Global Constraints

- Multi-tenant scope for every persisted entity; repositories scope by tenant and RLS is forced on all tenant-owned tables.
- Tenant context comes only from the server-resolved session/job row, never from request or job payload claims.
- Public APIs under `/api/v1`, camelCase, paginated lists, one structured error envelope; mutating retryable operations require `Idempotency-Key`.
- Authorization on every protected route with explicit scope-aware permissions; no UI-only control.
- Uploaded content is untrusted: size limits, content-type allowlist, checksum verification, and structured errors without partial writes.
- Audit events exclude document content, secrets, and unnecessary PII; one hash chain per tenant remains append-only.
- Artifact keys are tenant-prefixed and storage reads enforce matching tenant.
- No secrets in source, fixtures, logs, or artifacts; production PII excluded from fixtures.
- Use “aligned with” for ISO/OWASP references; never claim certification or compliance.
- No LLM calls in Phase 1; chunking and parsing are deterministic.
- Quality gates: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm bundle`, `pnpm validate:contracts`, `pnpm audit --audit-level=high`.

## Review Focus

- A source or chunk ID from tenant B used by an authenticated tenant A user must return not-found/denied and never data; Task 4 tests repository and RLS paths.
- A malformed or oversized document must not leave a source version or chunks behind; Task 3 tests rollback.
- Re-uploading identical bytes must deduplicate; re-uploading changed bytes must create a new immutable version; Task 3 tests both.
- Tampered chunk text or artifact bytes must be reported per chunk by verify; Task 5 tests mutation.
- A crashed worker must have its job reclaimed after lease expiry without duplicate chunks; Task 6 tests lease recovery and ordinal uniqueness.
- A cancellation or terminal failure must preserve evidence already committed and record the error; Task 6 tests it.

---

## File structure baseline

- `packages/intake-evidence/src/`:
  - `parsers/` (registry, markdown, text, json, csv, html, pdf-text, docx-text)
  - `chunker.ts`, `ingestion-pipeline.ts`, `source-service.ts`, `job-queue.ts`, `job-consumer.ts`
  - `intake-repositories.ts`, `source-controller.ts`, `index.ts`
- `packages/contracts/src/intake.ts` (+ OpenAPI paths/components)
- `packages/database/migrations/0002_intake_evidence.sql`
- `apps/api/src/sources/source.controller.ts`, `apps/api/src/common/http-app.ts` (routes)
- `apps/worker/src/main.ts` (consumer loop)
- `tests/integration/intake-*.test.ts`, `packages/intake-evidence/src/*.test.ts`

---

## Phase 1 tasks

### Task 1: Intake contracts and permission extension

**Files:**
- Create: `packages/contracts/src/intake.ts`, `packages/contracts/src/intake.test.ts`
- Modify: `packages/contracts/src/index.ts`, `packages/contracts/openapi.yaml`, `packages/database/src/seed.ts`, `packages/identity-access/src/authorization-policy.ts`

**Interfaces:**
- Produces: `SourceIdSchema`, `SourceVersionIdSchema`, `SourceChunkIdSchema`, `IngestionJobIdSchema`, `SourceStatusSchema`, `IngestionJobStateSchema`, `UploadSourceRequestSchema`, `SourceSchema`, `SourceChunkSchema`, `IngestionJobSchema`, `SourceVerificationSchema`, `VerifySourceQuerySchema`, and new permissions `source:read`, `source:upload`, `source:delete`, `job:read`.

- [x] **Step 1: Write failing tests** in `packages/contracts/src/intake.test.ts` asserting: valid source/chunk/job payloads parse; `pageSize` above 100, unknown content types, empty file names, and oversized declared sizes are rejected; chunk offsets satisfy `byteStart < byteEnd` and `charStart < charEnd`; verification status enum parses.
- [x] **Step 2: Run** `pnpm exec vitest run packages/contracts/src/intake.test.ts` and confirm failure (module missing).
- [x] **Step 3: Implement the schemas** in `packages/contracts/src/intake.ts` with `z.strictObject`, branded ID schemas following Phase 0 conventions, exported types, and index re-exports. Add the four permissions to `SYSTEM_PERMISSIONS` and the fixed role matrix (`Project Owner` gets all four; `Business Analyst`, `QA Engineer`, `Solution Architect`, `Product Manager`, `Viewer` get `source:read` and `job:read`; `Auditor` gets `source:read`, `job:read`; `Platform Admin` gets all).
- [x] **Step 4: Update OpenAPI** with source/chunk/job/verification paths and components mirroring the Zod schemas.
- [x] **Step 5: Run** the contract test and `pnpm validate:contracts`; expect pass.
- [x] **Step 6: Commit** with `git commit -m "define intake evidence contracts"`.

### Task 2: Database schema, RLS, and scoped repositories for intake

**Files:**
- Create: `packages/database/migrations/0002_intake_evidence.sql`
- Create: `packages/intake-evidence/src/intake-repositories.ts`, `packages/intake-evidence/src/intake-repositories.test.ts` (integration under `tests/integration/intake-repositories.test.ts`)
- Modify: `packages/database/src/scoped-repositories.ts` or extend via `packages/intake-evidence` using the same `withTenantTransaction` helper.

**Interfaces:**
- Consumes: `TenantContext`, `withTenantTransaction`, `AuditService`.
- Produces: `createIntakeRepositories(context)` returning `sources`, `sourceVersions`, `sourceChunks`, `evidenceLinks`, `ingestionJobs` with typed create/find/list/count/update methods.

- [x] **Step 1: Write failing integration tests** on a disposable database asserting: tenant A cannot select tenant B sources/chunks/jobs through repositories; raw SQL without `app.tenant_id` returns zero rows; composite foreign keys reject a chunk referencing another tenant's version; unique constraints reject duplicate `(tenant_id, source_version_id, ordinal)` and duplicate active jobs.
- [x] **Step 2: Run** `pnpm exec vitest run tests/integration/intake-repositories.test.ts` and confirm failure (migration missing).
- [x] **Step 3: Write the migration** `0002_intake_evidence.sql` with the five tables from the spec, composite tenant FKs, checks (offsets, sha256 format, positive version), indexes for pagination and queue polling, `enable row level security` + `force row level security` + tenant policy per table, and grants for the request role matching Phase 0 conventions.
- [x] **Step 4: Implement repositories** using the tenant transaction helper; every query includes tenant predicates.
- [x] **Step 5: Run** the integration test; expect pass. Also run `pnpm exec vitest run tests/integration/database-isolation.test.ts` to prove no regression.
- [x] **Step 6: Commit** with `git commit -m "add intake evidence schema and scoped repositories"`.

### Task 3: Parsers, chunker, and ingestion pipeline

**Files:**
- Create: `packages/intake-evidence/src/parsers/{registry,markdown,text,json,csv,html,pdf-text,docx-text}.ts`
- Create: `packages/intake-evidence/src/chunker.ts`, `packages/intake-evidence/src/ingestion-pipeline.ts`, plus unit tests `*.test.ts` beside each.
- Modify: `packages/intake-evidence/package.json` (dependencies).

**Interfaces:**
- Produces: `DocumentParser { id; version; mediaTypes; parse(bytes: Uint8Array): ParsedDocument }`, `ParserRegistry.resolve(contentType)`, `chunkDocument(parsed, options): ChunkDraft[]`, `IngestionPipeline.run(job): Promise<IngestionOutcome>`.
- Consumes: repositories from Task 2, `ArtifactStorage`, `AuditService`.

- [x] **Step 1: Write failing unit tests:** parser selects by media type and rejects unknown types; text/Markdown/JSON/CSV/HTML produce normalized text with a stable parser version; malformed JSON/CSV fail without throwing past the boundary; PDF text-layer extraction returns text for a synthetic PDF and rejects a scanned (image-only) PDF with `UNSUPPORTED_CONTENT`; DOCX extracts `word/document.xml` text; chunker is deterministic, respects target size/overlap, never splits inside a UTF-8 sequence, and preserves ordinal ordering; pipeline stores the artifact with the tenant key, writes chunks and evidence links, marks the job succeeded, and writes audit events; a parser failure rolls back chunks and marks the job failed with the error code.
- [x] **Step 2: Run** the unit tests and confirm failure.
- [x] **Step 3: Implement parsers, chunker, and pipeline.** Parse PDF text by extracting text-showing operators from the content stream; unzip DOCX with `node:zlib` (`inflateRaw`) after reading the ZIP central directory. No network access, no shell execution.
- [x] **Step 4: Run** the unit tests and the integration pipeline test; expect pass.
- [x] **Step 5: Commit** with `git commit -m "implement document parsers and ingestion pipeline"`.

### Task 4: Source upload API and authorization

**Files:**
- Create: `apps/api/src/sources/source.controller.ts`, `tests/integration/intake-api.test.ts`
- Modify: `apps/api/src/common/http-app.ts` (routes), `apps/api/src/index.ts`

**Interfaces:**
- Consumes: `SourceService.fromUpload(input)`, session resolution, `authorize`, `IdempotencyStore`, `createIntakeRepositories`.
- Produces: routes `POST /api/v1/projects/{projectId}/sources`, `GET /api/v1/projects/{projectId}/sources`, `GET /api/v1/sources/{sourceId}`, `DELETE /api/v1/sources/{sourceId}`.

- [x] **Step 1: Write failing integration tests:** unauthenticated 401; missing CSRF on POST 403; missing `Idempotency-Key` 422; Viewer cannot upload 403; Project Owner uploads a Markdown source and receives 201 with job id; oversized body 413; unsupported content type 422 with `UNSUPPORTED_CONTENT`; cross-tenant source id 404; identical re-upload with a new key returns `DUPLICATE_SOURCE`; DELETE under legal hold returns 409 `LEGAL_HOLD_ACTIVE`; successful DELETE returns 202 and an audit event exists.
- [x] **Step 2: Run** `pnpm exec vitest run tests/integration/intake-api.test.ts` and confirm failure.
- [x] **Step 3: Implement the controller and `SourceService`** with bounded base64/multipart body handling, content-type allowlist, checksum computation, idempotent create, scoped authorization per route, and audit writes.
- [x] **Step 4: Run** the test; expect pass. Re-run `tests/integration/api-boundary.test.ts`.
- [x] **Step 5: Commit** with `git commit -m "expose authorized source upload api"`.

### Task 5: Chunk listing and provenance verification

**Files:**
- Create: `packages/intake-evidence/src/provenance-verifier.ts`, `packages/intake-evidence/src/provenance-verifier.test.ts`
- Modify: `apps/api/src/sources/source.controller.ts`, `tests/integration/intake-api.test.ts`

**Interfaces:**
- Produces: `verifySourceProvenance(repositories, storage, sourceId): Promise<SourceVerification>`; routes `GET /api/v1/sources/{sourceId}/chunks` and `GET /api/v1/sources/{sourceId}/verify`.

- [x] **Step 1: Write failing tests:** chunks list paginates with the `totalPages` invariant; verify returns `ok` for an intact source; after mutating one chunk's text in the database, verify reports that chunk `hashMismatch` and overall `failed`; after mutating artifact bytes, verify reports `artifactMismatch`; a source with a stored hash of another tenant cannot be verified.
- [x] **Step 2: Run** tests and confirm failure.
- [x] **Step 3: Implement the verifier** (recompute chunk SHA-256 and artifact SHA-256, compare with recorded values, never throw on mismatch) and the two routes with `source:read`.
- [x] **Step 4: Run** tests; expect pass.
- [x] **Step 5: Commit** with `git commit -m "verify source provenance and list chunks"`.

### Task 6: Durable job queue, worker consumer, retry, and cancellation

**Files:**
- Create: `packages/intake-evidence/src/job-queue.ts`, `packages/intake-evidence/src/job-consumer.ts`, tests beside them.
- Modify: `apps/worker/src/main.ts`, `apps/api/src/sources/source.controller.ts` (job status route `GET /api/v1/ingestion-jobs/{jobId}`), `tests/integration/intake-worker.test.ts`.

**Interfaces:**
- Produces: `JobQueue.claim(owner, leaseMs)`, `heartbeat`, `complete`, `fail(attempt)`, `cancel`; `JobConsumer.pollOnce()`, `run(signal)`.
- Consumes: `IngestionPipeline` (Task 3), repositories (Task 2).

- [ ] **Step 1: Write failing tests:** a queued job is claimed exactly once under concurrent claims (two connections, one winner); an expired lease is reclaimable; retries increment attempts and stop at the max with a terminal `failed` state and stored error; cancellation aborts a running job and marks it `cancelled` without deleting committed chunks; job status route requires `job:read` and tenant scope; worker startup consumes one job and shuts down cleanly on signal.
- [ ] **Step 2: Run** tests and confirm failure.
- [ ] **Step 3: Implement** the queue with `FOR UPDATE SKIP LOCKED`, lease owner/heartbeat, atomic state transitions with `WHERE state = expected`, and the consumer loop with graceful shutdown. Wire `apps/worker/src/main.ts` to start the consumer after readiness checks.
- [ ] **Step 4: Run** tests; expect pass. Start the bundled worker against PostgreSQL for a few seconds to confirm clean startup/shutdown.
- [ ] **Step 5: Commit** with `git commit -m "add durable ingestion queue and worker consumer"`.

### Task 7: Deletion workflow with legal hold

**Files:**
- Create: `packages/intake-evidence/src/source-deletion.ts`, `packages/intake-evidence/src/source-deletion.test.ts`
- Modify: `apps/api/src/sources/source.controller.ts`, `packages/platform/src/artifact-storage.ts` (delete method if absent).

- [ ] **Step 1: Write failing tests:** legal hold blocks deletion atomically and writes no audit success event; successful deletion removes source rows, chunks, links, jobs, and the artifact, and appends `source.deleted`; a storage failure rolls back metadata and leaves the source intact; a second delete is a 404.
- [ ] **Step 2: Run** tests and confirm failure.
- [ ] **Step 3: Implement** the deletion workflow in one tenant transaction with artifact removal ordered after metadata lock, including audit.
- [ ] **Step 4: Run** tests; expect pass.
- [ ] **Step 5: Commit** with `git commit -m "delete sources with legal hold"`.

### Task 8: Documentation and Phase 1 gate

**Files:**
- Create: `docs/adr/ADR-011-intake-evidence-provenance.md`, `docs/verification/phase-1-gate.md`
- Modify: `docs/operations/runbook.md` (ingestion operations), `README.md`, `packages/contracts/openapi.yaml` if any path changed.

- [x] **Step 1: Write the ADR** covering parser registry, deterministic chunking, immutable versions, evidence links, queue semantics, and the deletion/legal-hold flow, with alternatives and consequences.
- [x] **Step 2: Update the runbook** with ingestion triage (stuck jobs, lease expiry, retries, cancellation, deletion).
- [x] **Step 3: Run the full gate:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm bundle`, `pnpm validate:contracts`, `pnpm audit --audit-level=high`; record exact results in `docs/verification/phase-1-gate.md`.
- [ ] **Step 4: Verify the end-to-end flow** against disposable PostgreSQL: upload → worker ingestion → chunk listing → verification → deletion, capturing command output in the gate report.
- [ ] **Step 5: Commit** with `git commit -m "document intake evidence and record phase one gate"`.

## Checkpoints

- After Task 2: migrations apply on a fresh disposable database and tenant isolation tests pass.
- After Task 3: pipeline produces deterministic chunks with provenance on an intact document.
- After Task 4: authenticated upload works end to end with idempotency.
- After Task 5: verification detects both chunk and artifact tampering.
- After Task 6: worker claims, retries, and cancels durably.
- After Task 7: deletion respects legal hold and is audited.
- After Task 8: all gates green and recorded.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Parser crash on hostile input | Critical | Pure parsers, size caps, malformed fixtures, boundary error mapping |
| Partial ingestion | High | Stage statuses in one transaction, resume from persisted stage |
| Duplicate chunks | High | Unique `(tenant_id, source_version_id, ordinal)` |
| Tenant leak via artifact key | Critical | Tenant-prefixed keys, tenant check on read/delete, RLS metadata |
| Queue double-processing | Medium | `SKIP LOCKED`, lease + heartbeat, atomic transitions |
| Legal-hold bypass | High | Same-transaction check, audit, tests |

## Open decisions to record before implementation

- Per-tenant storage quota default.
- Whether MinIO/S3 adapter is in Phase 1 or deferred with the in-memory adapter for tests.
- Retention values for source artifacts.
