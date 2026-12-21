# CI security policy

- CI runs on pull requests and `main` pushes with `contents: read` only; no workflow receives write tokens, secrets, or repository credentials.
- Checkout uses `persist-credentials: false`.
- `pnpm install` is frozen and runs with `--ignore-scripts`; dependency install scripts are not blanket-approved. Adding a dependency that needs a build script requires an explicit review.
- Gates are fail-closed: lint, typecheck, contract validation, tests, build, `pnpm audit --audit-level=high`, secret scan, and container builds.
- The secret scan blocks private key blocks, AWS access keys, GitHub tokens, and OpenAI-style keys. It is a backstop; secrets never belong in source, fixtures, logs, or artifacts.
- Container images are built but not pushed from pull requests.
- Production PII is never used in CI fixtures; integration tests create disposable local databases.
- CI Postgres credentials are throwaway values for the ephemeral service container only.
