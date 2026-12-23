# Data flow

## Authenticated request

```mermaid
sequenceDiagram
  participant B as Browser
  participant T as API transport
  participant A as Auth boundary
  participant S as Session service
  participant P as Project service
  participant D as PostgreSQL (RLS)
  participant U as Audit chain

  B->>T: request + __Host- session cookie
  T->>T: security headers, CORS, rate limit, correlation ID
  T->>A: authenticate(cookie only)
  A->>S: resolve(token)
  S->>D: tenant transaction: session + memberships
  D-->>S: scoped rows (or none)
  S-->>A: ResolvedSession
  A-->>T: actor context (server-derived)
  T->>P: create/list/read with TenantContext
  P->>D: load memberships, then scoped repositories
  P->>P: pure authorize(actor, action, ResourceScope)
  P->>D: mutation inside tenant transaction
  P->>U: append audit event (project creation)
  U->>D: advisory lock, tail, hash, insert
  D-->>T: project / page
  T-->>B: JSON or one ApiError envelope
```

## Intake and ingestion flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant T as API transport
  participant A as Auth boundary
  participant S as Source service
  participant Q as PostgreSQL queue
  participant W as Worker
  participant P as Parser/chunker
  participant D as PostgreSQL (RLS)
  participant U as Audit chain

  B->>T: POST source upload (base64)
  T->>A: authenticate + CSRF + idempotency
  A-->>T: actor context
  T->>S: validate project/source:upload
  S->>D: insert source/version + queued job
  S->>U: append audit event
  D-->>T: 201 source + job metadata
  W->>Q: claim queued job with lease
  Q-->>W: job + tenant scope
  W->>P: fetch artifact, parse, chunk
  P->>D: store chunks/evidence, mark job succeeded
  P->>U: append ingestion audit
  T-->>B: job/source status and chunk provenance
```

## Trust transitions

1. **Browser → transport**: untrusted. Bounded body, JSON parse, headers,
   CSRF for cookie-backed mutations, explicit CORS.
2. **Transport → identity**: only the server-side session cookie is read.
   Client tenant/role/project headers are ignored.
3. **Identity → authorization**: `VerifiedIdentity` is mapped from database
   rows; `ActorContext` contains server-loaded memberships.
4. **Authorization → database**: `createScopedRepositories` sets the tenant in
   a transaction; RLS enforces the same boundary independently.
5. **Mutation → audit**: canonical payload is hashed inside the append
   transaction under a per-tenant advisory lock.
6. **Upload → worker**: uploaded bytes are untrusted; parser output is
   validated, hashed, and stored with tenant-scoped provenance. The worker
   resolves tenant context from the persisted job row, not request payload.
   In-memory artifact storage is process-local and does not provide durable
   cross-process ingestion.

## Audit export / verification

Auditors read `/api/v1/audit-events` under `audit:read`; verification requires
`audit:verify`. There is no mutation path. Exports must exclude secrets and
unnecessary PII and preserve the tenant chain order.
