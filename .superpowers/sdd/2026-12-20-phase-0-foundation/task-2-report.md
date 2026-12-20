# Task 2 — Shared API/domain contracts and error semantics

## Changed files
- `packages/contracts/package.json` — added `zod` runtime dependency and `yaml` dev dependency for schema implementation and OpenAPI validation tests.
- `pnpm-lock.yaml` — updated workspace importer and dependency snapshots for `zod` and `yaml`.
- `packages/contracts/src/ids.ts`, `ids.test.ts` — branded tenant, workspace, project, user, and audit event IDs.
- `packages/contracts/src/errors.ts`, `errors.test.ts` — structured API error envelope.
- `packages/contracts/src/pagination.ts`, `pagination.test.ts` — pagination metadata and page schema with limits.
- `packages/contracts/src/identity.ts` — current user contract.
- `packages/contracts/src/projects.ts`, `projects.test.ts` — create/list/response project schemas.
- `packages/contracts/src/audit.ts`, `audit.test.ts` — audit event input, record, and verification result schemas.
- `packages/contracts/src/health.ts`, `health.test.ts` — health response schema.
- `packages/contracts/src/index.ts` — exports all contract modules.
- `packages/contracts/openapi.yaml` — OpenAPI 3.1 paths for `/api/v1/health`, `/api/v1/ready`, `/api/v1/me`, `/api/v1/projects`, and `/api/v1/audit-events`, aligned with runtime schemas.
- `packages/contracts/src/openapi.test.ts` — semantic comparison of OpenAPI component schemas and paths against runtime parsers.

## RED test
- RED evidence was not captured before implementation. The first Task 2 dispatch was interrupted by a provider outage after implementation and tests were written; there is no recorded failing test run before implementation.

## GREEN verification
All commands executed in `/Users/user/Projects/DocTest-Forge-repo`:

- `pnpm install --frozen-lockfile` — passed; lockfile up to date, dependencies already installed.
- `pnpm lint` — passed; exit 0, no lint errors.
- `pnpm typecheck` — passed (`tsc --noEmit -p tsconfig.json`, exit 0).
- `pnpm test packages/contracts` — passed; 7 test files, 24 tests passed (`ids`, `errors`, `pagination`, `projects`, `audit`, `health`, `openapi`).
- `pnpm validate:contracts` — passed (`tsc --noEmit -p packages/contracts/tsconfig.json`, exit 0).
- `pnpm build` — passed (`tsc --noEmit false --outDir dist -p tsconfig.json`, exit 0).

## Commit SHA(s)
- Contracts: `a535be621ab476c51b6d0c334a6a72856f6e5cfe` (`define phase zero api contracts`).
- This report is committed separately; its SHA is reported in the completion message.

## Concerns
- RED-before-GREEN evidence for Step 2 was not captured, as noted above.
- `pnpm install` reports `esbuild@0.28.2` install script ignored per pnpm's install-script policy; all required checks still pass.

## Fix round 1 (2026-12-20)

### Changed files
- `packages/contracts/src/projects.ts` — `ListProjectsQuerySchema` now extends shared `ListPageQuerySchema` (accepts documented `page`/`pageSize` defaults and bounds); removed `.trim()` from `CreateProjectInput.name` and `ListProjectsQuery.search`, keeping `.min(1).max(120).regex(/\S/)` so raw strings validate and match OpenAPI.
- `packages/contracts/src/pagination.ts` — removed cross-field `.refine()` from `PaginationMetaSchema` so runtime shape matches OpenAPI; the `totalPages` invariant is left to server construction.
- `packages/contracts/src/projects.test.ts` — asserts documented pagination defaults/bounds and that raw padded strings are preserved rather than trimmed; blank search rejected.
- `packages/contracts/src/pagination.test.ts` — replaces inconsistent-total rejection test with page metadata bound validation.
- `packages/contracts/src/openapi.test.ts` — adds `ProjectPage`/`AuditEventPage` component comparisons, query-parameter comparisons for project/audit list operations, response-schema wiring comparisons for all documented operations, and project creation request body comparison.

### Commands and exact results
Executed in `/Users/user/Projects/DocTest-Forge-repo`:
- `pnpm test packages/contracts` — passed; 7 test files, 36 tests passed (`openapi.test.ts` 26 tests, `projects.test.ts` 3, others unchanged).
- `pnpm validate:contracts` — passed (`tsc --noEmit -p packages/contracts/tsconfig.json`, exit 0).
- `pnpm lint` — passed (exit 0).
- `pnpm typecheck` — passed (`tsc --noEmit -p tsconfig.json`, exit 0).

### Commit SHA
- Fix commit: `fffeb3fbca7a2047675a0b833081ba23a9f23027` (`fix: align project query contracts with OpenAPI`).
- Report update committed separately; its SHA is reported in the completion message.
