# C4 Level 1: System context

```mermaid
flowchart LR
  User["Enterprise user<br/>(Admin, Project Owner,<br/>contributor, Auditor, Viewer)"]
  IdP["Identity provider<br/>(OIDC / SAML, MFA)"]
  Forge["DocTest Forge<br/>documentation-to-test platform"]
  Sources["Authorized source systems<br/>(repos, trackers, documents)"]
  Storage["Object storage<br/>(artifacts)"]
  Workflow["Workflow engine<br/>(Temporal adapter)"]

  User -->|"HTTPS, session cookie"| Forge
  Forge -->|"authorization redirect,<br/>verified claims"| IdP
  Forge -->|"read authorized sources<br/>(later phases)"| Sources
  Forge -->|"artifacts"| Storage
  Forge -->|"durable jobs"| Workflow
```

- Primary users: Platform Admins, Project Owners, Business Analysts, Product
  Managers, Solution Architects, Developers, QA Engineers, UAT Approvers,
  Auditors, Viewers.
- External systems are untrusted. Identity claims are accepted only after the
  configured provider validates them; source content stays untrusted until
  validated and linked to evidence.
- No LLM provider is called in Phase 0 or Phase 1. Phase 1 ingests uploaded documents through deterministic parsers and records verifiable chunk provenance.
