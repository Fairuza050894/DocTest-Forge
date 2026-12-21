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

## Audit export / verification

Auditors read `/api/v1/audit-events` under `audit:read`; verification requires
`audit:verify`. There is no mutation path. Exports must exclude secrets and
unnecessary PII and preserve the tenant chain order.
