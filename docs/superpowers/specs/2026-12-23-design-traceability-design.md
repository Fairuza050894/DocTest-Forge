# Design Traceability — Phase 3 Initial Slice Design

Status: proposed for review
Date: 2026-12-23
Capability: `design-traceability` (per `spec/capability-map.md`)

## Intent

Let project members maintain project-scoped architecture, flow, ERD/DDL, API draft, test strategy, scenario, and test-case artifacts, and trace them to existing requirements without pretending that a link proves satisfaction or verification.

## Goals

- Create, read, edit, list, archive, and restore design/test-design artifacts with stable IDs and explicit lifecycle state.
- Link an artifact to a project requirement and record the requirement version used when the link was established or refreshed.
- Expose a read-only RTM showing each requirement's trace state and linked artifacts, including requirement-version staleness.
- Enforce tenant/project scope, role permissions, and audit events through existing repository, API, and audit patterns.
- Establish a public requirements trace-reader boundary so `design-traceability` depends on `requirements-docs` contracts, not SQL or private implementation.

## Non-goals for this slice

- Test execution, suites, scripts, pipeline runs, results, gates, and `test-orchestration`.
- RTM export, rendering, templates, or frontend UI.
- Approval workflows, baselines, review comments, or artifact historical diffs.
- Artifact-to-artifact dependency graphs.
- Binary file uploads, image rendering, or automatic generation with LLM extraction.

## Proposed approach

1. **Single artifact model with kinds (recommended):** one project-scoped artifact record with a constrained `kind`, plain-text content, lifecycle state, and version counter, plus a requirement-link table. RTM is derived on read. This delivers the smallest useful vertical slice and makes trace links explicit before test orchestration adds execution semantics.
2. **Separate entities per artifact type:** dedicated architecture, flow, scenario, and case tables. Deferred because it multiplies schemas, endpoints, and lifecycle rules before their distinct fields are justified.
3. **Persisted RTM snapshot:** materialize matrix rows and refresh them asynchronously. Deferred because derived reads give immediate version-staleness accuracy and avoid a new consistency mechanism.

## Constraints and calls

- Follow the existing TypeScript modular-monolith, Zod/OpenAPI, PostgreSQL, tenant-scoped repository, forced-RLS, RBAC, and audit patterns.
- `design-traceability` may consume requirements through a public reader contract; `requirements-docs` does not depend on `design-traceability`.
- Trace links identify requirement identity and the version observed at link/refresh time; tenant and project scope are checked server-side, never accepted from request claims.
- A link means "references"; it never means "satisfies", "verified", or "covered by passing tests".
- Artifact content is manually authored plain text; no claim of semantic completeness or generated-document quality.
- The detailed spec settles fields, kinds, lifecycle, permissions, caps, and staleness semantics. The implementation plan must normalize inputs, transactions, and API error mappings before coding.

## Initial success criteria

- An authorized project member can create, list, read, edit, archive, and restore an artifact within the project.
- An artifact can be linked only to a requirement visible within its tenant and project; cross-tenant or cross-project references are denied/not found and persist no partial link.
- Mutations and link changes are audited without storing artifact bodies, requirement descriptions, source text, or secrets in audit payloads.
- RTM reads report untraced, traced, and stale requirements accurately, and an explicit refresh clears staleness without silently retargeting existing links.
- Contracts and OpenAPI describe the behavior, and focused PostgreSQL integration tests prove authorization, scope isolation, concurrency, idempotency, and trace integrity.

## Open questions for detailed specification

- Exact artifact kinds and content limits.
- Which fixed roles may author artifacts versus read them.
- Whether links record requirement versions and how staleness is surfaced.
- Whether RTM is derived or persisted.
