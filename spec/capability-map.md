# Capability Map: DocTest Forge V1

Status: proposed for stakeholder review

DocTest Forge is a multi-tenant enterprise web platform that turns authorized business and system sources into traceable documentation, design artifacts, test assets, execution evidence, UAT/release outputs, and auditable user manuals. The product supports greenfield and authorized brownfield work. A claim without evidence is never presented as verified fact.

| Module ID | Responsibility | Depends on |
|---|---|---|
| `identity-access` | SSO, session, MFA delegation, roles, permissions, authorization policy | — |
| `tenant-project` | Tenant, workspace, project, membership, quotas, lifecycle scope | `identity-access` |
| `intake-evidence` | Source ingestion, parsing, chunks, provenance, evidence links, source hashes | `tenant-project` |
| `requirements-docs` | Claims, BRD, PRD, SRS, requirement linting, review, approval, baselines | `intake-evidence` |
| `design-traceability` | Architecture, flows, ERD/DDL, API drafts, test strategy, scenarios, cases, RTM | `requirements-docs` |
| `test-orchestration` | Scripts, suites, pipeline runs, stages, isolated execution, result/evidence capture, gates | `design-traceability` |
| `uat-release-manual` | UAT sessions/reports, release notes, manuals, screenshots, stale-manual detection | `test-orchestration` |
| `principal-documentation` | Bilingual dossiers (`srs_dossier`, `api_arch_handbook`, `operations_runbook`, `release_manual`), manifest SHA-256 drift detection (`inSync`), publication lifecycle | `requirements-docs`, `design-traceability`, `test-orchestration` |
| `red-team-security` | Offensive assessment profiles, live control probes, OWASP/CWE findings (`RT-###`), remediation & retest closure lifecycle, security posture | `identity-access`, `design-traceability` |
| `brownfield-discovery` | Authorized web, mobile, repository, and read-only database discovery | `tenant-project`, `intake-evidence` |
| `accuracy-governance` | Confidence, sampling, accuracy audits, golden datasets, quality gates, known gaps | `requirements-docs`, `test-orchestration` |
| `platform-operations` | Audit chain, manifests, integrations, notifications, observability, retention/export/delete | All modules through explicit contracts |

## Dependency direction

Dependencies point toward foundational modules. Modules must not import implementation details from downstream modules. Cross-module communication uses typed application contracts and domain events. `platform-operations` provides infrastructure capabilities but does not own feature-domain decisions.

## Build order

`identity-access` → `tenant-project` → `intake-evidence` → `requirements-docs` → `design-traceability` → `test-orchestration` → `uat-release-manual`.

`brownfield-discovery`, `accuracy-governance`, `principal-documentation`, and `red-team-security` join after the foundational contracts exist. `platform-operations` is established incrementally as a cross-cutting boundary, starting with audit integrity in Phase 0.

## V1 boundary

Phase 0 establishes identity, project scope, RBAC, audit integrity, API contracts, deployment skeleton, and CI. Later phases implement the product modules in the order above. Full mobile analysis, full test-engine integration, and production-grade disaster recovery are not Phase 0 deliverables.
