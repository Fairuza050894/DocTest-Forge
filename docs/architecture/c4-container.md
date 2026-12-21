# C4 Level 2: Container view

```mermaid
flowchart TB
  Browser["Web client<br/>(apps/web)"]
  API["API process<br/>(apps/api)"]
  Worker["Worker process<br/>(apps/worker)"]
  PG[("PostgreSQL<br/>system of record + RLS")]
  Redis[("Redis<br/>cache / ephemeral state")]
  Artifacts[("S3-compatible<br/>artifact storage")]
  Temporal["Temporal adapter"]
  IdP["Identity provider"]

  Browser -->|"REST /api/v1 + cookie"| API
  API -->|"scoped repositories,<br/>sessions, audit chain"| PG
  API -->|"ephemeral state"| Redis
  API -->|"artifact interface"| Artifacts
  API -->|"workflow interface"| Temporal
  API -->|"OIDC/SAML"| IdP
  Worker -->|"workflow adapter"| Temporal
  Worker -->|"scoped data"| PG
```

Module boundaries inside the API (see `spec/capability-map.md`):

- `identity-access` — adapters, sessions, fixed-role policy.
- `tenant-project` — project and membership operations.
- `audit` — canonical JSON, per-tenant chain, verifier.
- `platform` — health, correlation, idempotency, workflow/storage interfaces.
- `database` and `contracts` are foundational; `apps/*` are process boundaries.

The API transport is a Node HTTP boundary with controller classes in Phase 0;
no feature module depends on a vendor SDK.
