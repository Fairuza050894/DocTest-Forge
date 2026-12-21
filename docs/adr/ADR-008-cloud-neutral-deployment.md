# ADR-008: Cloud-neutral deployment skeleton

- Status: Accepted
- Date: 2026-12-21

## Context
Local developers need a complete stack; production targets are not yet chosen.
The repository must not embed provider-specific resources or secrets.

## Decision
Ship Docker Compose for local development and a Helm chart skeleton for
Kubernetes. Compose binds published ports to loopback and uses documented
development-only fallback credentials. Helm embeds no secret material: workloads
reference pre-existing Secrets by name, run non-root, read-only, with all
capabilities dropped and `seccompProfile: RuntimeDefault`. CI installs frozen
with `--ignore-scripts`, runs quality/security gates, and builds (never pushes)
container images on pull requests.

## Alternatives
- Provider Terraform in the base chart: rejected (premature and non-neutral).
- Committing a `.env` with real values: rejected (secret leakage).

## Consequences
- Actual cloud provisioning, ingress/TLS, backup, and disaster recovery remain
  deployment work outside Phase 0.
- The Helm chart has not been rendered with `helm template` on this workstation
  (Helm unavailable); manifest tests validate structure statically.
