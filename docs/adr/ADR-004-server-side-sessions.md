# ADR-004: Server-side opaque sessions with provider-delegated identity

- Status: Accepted
- Date: 2026-12-21

## Context
OIDC is the primary identity contract, SAML must fit behind the same adapter,
MFA belongs to the identity provider, and a stolen cookie must be revocable.

## Decision
Identity adapters return a validated `VerifiedIdentity`. `ClaimMapper` resolves
tenant, user, and memberships from PostgreSQL inside a tenant transaction;
client tenant/project/role claims are discarded. `SessionService` stores only
SHA-256 of an opaque `v1.<tenant>.<row>.<secret>` token in `sessions`, issues a
`__Host-` HttpOnly Secure SameSite=Lax cookie, bounds lifetime, and supports
server-side revocation. The development adapter refuses any production
configuration and is visibly labeled.

## Alternatives
- JWT access tokens in browser storage: rejected (XSS exposure, stale roles).
- Sticky in-memory sessions: rejected (not revocable across instances).

## Consequences
- Every authenticated request performs a database lookup.
- CSRF protection is required for cookie-backed mutations.
- SAML requires a maintained driver; unconfigured use fails closed.
