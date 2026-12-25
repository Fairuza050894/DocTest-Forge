import { Pool } from 'pg';
import {
  configureDatabase,
  createScopedRepositories,
  withTenantTransaction,
} from '@doctest-forge/database';
import { createClaimMapper, createSessionService } from '@doctest-forge/identity-access';
import { MembershipDirectory, ProjectService } from '@doctest-forge/tenant-project';
import { AuditService } from '@doctest-forge/audit';
import { IdempotencyStore } from '@doctest-forge/platform';
import { AuthController } from './auth/auth.controller.js';
import { AuditController } from './audit/audit.controller.js';
import { HealthController } from './health/health.controller.js';
import { ProjectsController } from './projects/projects.controller.js';
import { SourceController } from './sources/source.controller.js';
import { SourceService } from '../../../packages/intake-evidence/src/source-service.js';
import { createEvidenceReader } from '@doctest-forge/intake-evidence';
import { RequirementService, createRequirementRepositories, createRequirementTraceReader } from '@doctest-forge/requirements-docs';
import { TraceService, createTraceRepositories } from '@doctest-forge/design-traceability';
import { RequirementsController } from './requirements/requirements.controller.js';
import { DesignTraceabilityController } from './design-traceability/design-traceability.controller.js';
import { InMemoryArtifactStorage } from '@doctest-forge/platform';
import { createApiServer } from './common/http-app.js';

export { AuthController, AuditController, ProjectsController, createApiServer };
export { createServer } from 'node:http';

/**
 * Process composition root. It wires the verified-session boundary, scoped
 * repositories, policy-enforcing services, audit chain, health probes, and
 * idempotency for the API transport.
 */
export function startApiServer(): ReturnType<typeof createApiServer> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');
  const pool = new Pool({ connectionString: databaseUrl });
  configureDatabase(pool);
  const sessions = createSessionService({ claimMapper: createClaimMapper(), pool });
  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const projects = new ProjectService({ memberships, audit, requestId: 'api' });
  const requirementService = new RequirementService({
    projects,
    repositories: createRequirementRepositories,
    evidenceReader: createEvidenceReader(),
    audit,
  });
  const traceService = new TraceService({
    projects,
    repositories: createTraceRepositories,
    requirementReader: createRequirementTraceReader(),
    audit,
  });
  return createApiServer({
    authController: new AuthController({
      sessionService: sessions,
      cookieName: '__Host-doctest_session',
    }),
    projectsController: new ProjectsController({ projectService: projects }),
    requirementsController: new RequirementsController({ requirementService }),
    designTraceabilityController: new DesignTraceabilityController({ traceService }),
    sourceController: new SourceController({
      sourceService: new SourceService({
        projects,
        storage: new InMemoryArtifactStorage({ maxBytes: 25 * 1024 * 1024 }),
        audit,
        requestId: 'api',
      }),
    }),
    auditController: new AuditController({
      memberships,
      repositories: (context) =>
        createScopedRepositories({
          tenantId: context.tenantId as Parameters<typeof createScopedRepositories>[0]['tenantId'],
          actorId: context.actorId as Parameters<typeof createScopedRepositories>[0]['actorId'],
        }),
    }),
    healthController: new HealthController({ database: pool }),
    idempotency: new IdempotencyStore(),
    allowedOrigins: (process.env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean),
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = startApiServer();
  const port = Number(process.env.PORT ?? '3000');
  server.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}
