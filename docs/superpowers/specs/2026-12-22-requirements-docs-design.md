# Requirements Docs — Phase 2 Initial Slice Design

Status: proposed for review  
Date: 2026-12-22  
Capability: `requirements-docs` (per `spec/capability-map.md`)

## Intent

Let project members author and maintain requirements that are explicitly traceable to verified source chunks. Preserve the platform's trust rule: a requirement is not presented as supported unless its evidence links resolve to tenant/project-authorized intake evidence.

## Goals

- Create, read, edit, and list project requirements with stable IDs and explicit lifecycle state.
- Link a requirement to one or more existing source chunks and preserve the chunk/version identity used as evidence.
- Enforce tenant/project scope, role permissions, and audit events through existing repository, API, and audit patterns.
- Establish the domain boundary and contracts that later BRD/PRD/SRS composition can build on.

## Non-goals for this slice

- AI/LLM extraction or generated documents.
- BRD/PRD/SRS rendering, export, or templates.
- Review/approval workflows, baselines, version comparison, or downstream design/test traceability.
- New storage providers or changes to Phase 1 worker/storage behavior.

## Proposed approach

1. **Evidence-first requirements API and model (recommended):** add a `requirements-docs` package with tenant-scoped persistence and API contracts for manually authored requirements plus links to intake chunks. It delivers the smallest useful vertical slice and establishes evidence invariants before adding document generation.
2. **Document-first authoring:** create BRD/PRD/SRS documents as the primary records and attach requirements later. This is deferred because it weakens stable, individually reviewable traceability at the start.
3. **Automatic extraction:** derive candidate claims and requirements from source chunks. Deferred because extraction quality, confidence, and review controls are not specified and would make this first slice materially larger.

## Constraints and calls

- Follow the existing TypeScript modular-monolith, Zod/OpenAPI, PostgreSQL, tenant-scoped repository, forced-RLS, RBAC, and audit patterns.
- `requirements-docs` may consume intake contracts/repositories through explicit public interfaces; intake does not depend on the new module.
- Evidence references must identify an existing chunk and its source version; tenant and project scope must be checked server-side, never accepted from request claims.
- Authoring remains manual; no claim of validation or generated-document completeness.
- The user approved the evidence-first authoring focus. Exact requirement fields, lifecycle states, and permissions remain to be settled in the detailed spec before implementation planning.

## Initial success criteria

- An authorized project member can create and update a requirement and list/get it within the project.
- A requirement can be linked only to source chunks visible within its tenant and project; cross-tenant or cross-project references are denied/not found and persist no partial link.
- Mutations and evidence-link changes are audited without storing source text in audit payloads.
- Contracts and API documentation describe the behavior, and focused PostgreSQL integration tests prove authorization, scope isolation, and evidence integrity.

## Open questions for detailed specification

- Which existing roles may create/edit requirements, and which may only read them?
- Are requirements project-scoped only, or should they be grouped into a named document/workspace (for example, a PRD) in this initial slice?
- What minimum fields and states are needed for useful manual authoring, and should edits be mutable or revisioned?
