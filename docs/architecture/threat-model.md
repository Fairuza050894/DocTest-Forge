# Threat model (STRIDE-oriented)

Scope: Phase 0 API, identity/session boundary, tenant data, audit chain,
artifacts, deployment manifests. Assets: tenant data, credentials/session
tokens, audit integrity, availability, PII.

| # | Trust boundary | Threat (STRIDE) | Mitigation | Residual risk |
|---|---|---|---|---|
| 1 | HTTP request | Spoofing: forged identity headers/claims | Only server-side session cookie is read; memberships from DB | Stolen cookie until revocation; CSRF token bound to session |
| 2 | HTTP request | Tampering: malformed body/query | Zod strict schemas at boundary; one 422 envelope | Unknown fields are rejected, not silently ignored |
| 3 | HTTP request | Repudiation | Correlation ID per request; audit events carry request ID | Client-supplied request IDs are not yet persisted for all actions |
| 4 | HTTP request | Information disclosure | No internal messages/SQL/stacks in errors; redacting logger | Timing side channels not measured |
| 5 | HTTP request | Denial of service | Body limit, rate-limit hook, dependency timeouts | Rate limiting is a hook, not a deployed limiter |
| 6 | Tenant data | Elevation: guessed foreign ID | Policy scope containment + scoped repositories + forced RLS | Cross-tenant tests cover project reads/creates |
| 7 | Tenant data | Cross-tenant SQL bypass | Request role is NOSUPERUSER/NOBYPASSRLS; transaction-local tenant setting | Admin/migration roles remain powerful by design |
| 8 | Identity callback | Spoofing/tampering: bad signature, state, nonce, expiry | Maintained `jose` verification; one-time expiring transactions; fail-closed adapters | IdP compromise is out of scope |
| 9 | Sessions | Elevation: token theft/XSS | `__Host-` HttpOnly Secure SameSite cookie; hashed token at rest; server revocation; no browser storage | XSS in the web app would still act as the user |
| 10 | Development identity | Spoofing in production | Adapter refuses anything but development/test; runtime production check; visible notice | Misconfigured NODE_ENV is a deployment risk |
| 11 | Uploads/documents (later) | Tampering/malicious content | Not in Phase 0; future parser isolation and validation required | Deferred |
| 12 | User-controlled URLs (later) | SSRF | No generic fetch helper in Phase 0; future ingestion must enforce DNS/private-range controls | Deferred |
| 13 | Integrations/webhooks (later) | Spoofing/replay | Adapter boundaries only in Phase 0; future signature + replay protection | Deferred |
| 14 | LLM context/output | Information disclosure / injection | No LLM call in Phase 0; tenant-scoped context interfaces; output treated as untrusted | Deferred |
| 15 | Generated test scripts | Elevation/RCE | Not executed in Phase 0; future constrained sandbox required | Deferred |
| 16 | Artifact storage | Information disclosure/tampering | Tenant-prefixed keys; traversal rejection; SHA-256 integrity on read; size cap | In-memory adapter only; S3 policy deferred |
| 17 | Audit export | Tampering/repudiation | Append-only grants; canonical hashing; verifier detects change/removal/reorder | Page verification is not full-chain; legal export controls deferred |
| 18 | Deployment manifests | Information disclosure | Secret references only; non-root/read-only/no capabilities; no credentials committed | Helm chart not rendered locally |
| 19 | CI supply chain | Tampering | Frozen install, `--ignore-scripts`, read-only token, no persisted checkout credentials, audit + secret scan, no push | No pinned image digests yet |

## Out of scope for Phase 0
Production penetration testing, disaster recovery drills, load proof, mobile
clients, full connectors, and LLM provider integrations.
