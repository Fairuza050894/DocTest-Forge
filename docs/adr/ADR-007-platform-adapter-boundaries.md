# ADR-007: Adapter boundaries for workflows, artifacts, and LLM policy

- Status: Accepted
- Date: 2026-12-21

## Context
Temporal, S3, and LLM providers are deployment choices. Feature modules must
not depend on vendor SDKs, and Phase 0 must not call an LLM.

## Decision
`packages/platform` defines `WorkflowRunner`, `ArtifactStorage`, `HealthService`,
correlation/span, and logging interfaces. In-process implementations exercise
the contracts in Phase 0. Artifact keys are tenant-prefixed and integrity
checked. LLM policy remains an interface only; no provider is called in Phase 0.
Generated test code is untrusted and will execute only in a later sandbox.

## Alternatives
- Adopt Temporal/S3 SDKs now: rejected (dependency and runtime risk before need).
- Call a hosted LLM for demos: rejected (out of Phase 0 scope, data risk).

## Consequences
- Adapters must be implemented before production workflows.
- Feature code stays portable across providers.
