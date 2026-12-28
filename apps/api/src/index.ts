import { createHmac, randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import {
  configureDatabase,
  createScopedRepositories,
  hydrateDemoArtifactStorage,
  withTenantTransaction,
} from '@doctest-forge/database';
import { createClaimMapper, createSessionService } from '@doctest-forge/identity-access';
import { MembershipDirectory, ProjectService } from '@doctest-forge/tenant-project';
import { AuditService } from '@doctest-forge/audit';
import { IdempotencyStore, InMemoryArtifactStorage } from '@doctest-forge/platform';
import {
  SourceDeletionService,
  SourceService,
  createEvidenceReader,
} from '@doctest-forge/intake-evidence';
import {
  RequirementService,
  createRequirementRepositories,
  createRequirementTraceReader,
} from '@doctest-forge/requirements-docs';
import { TraceService, createTraceRepositories } from '@doctest-forge/design-traceability';
import { AuthController } from './auth/auth.controller.js';
import { DemoAuthController } from './auth/demo-auth.controller.js';
import { AuditController } from './audit/audit.controller.js';
import { HealthController } from './health/health.controller.js';
import { ProjectsController } from './projects/projects.controller.js';
import { SourceController } from './sources/source.controller.js';
import { createIngestionDispatcher } from './sources/ingestion-dispatcher.js';
import { RequirementsController } from './requirements/requirements.controller.js';
import { DesignTraceabilityController } from './design-traceability/design-traceability.controller.js';
import { OrchestrationService } from './orchestration/orchestration.service.js';
import { OrchestrationController } from './orchestration/orchestration.controller.js';
import { EnterpriseV2Service } from './enterprise-v2/enterprise-v2.service.js';
import { EnterpriseV2Controller } from './enterprise-v2/enterprise-v2.controller.js';
import { createApiServer } from './common/http-app.js';

export {
  AuthController,
  AuditController,
  DemoAuthController,
  EnterpriseV2Controller,
  EnterpriseV2Service,
  OrchestrationController,
  ProjectsController,
  createApiServer,
};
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
  const csrfSecret = randomBytes(32);
  const csrfTokenFactory = (sessionId: string): string =>
    createHmac('sha256', csrfSecret).update(sessionId).digest('base64url');

  const sessions = createSessionService({ claimMapper: createClaimMapper(), pool });
  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const projects = new ProjectService({ memberships, audit, requestId: 'api' });
  const storage = new InMemoryArtifactStorage({ maxBytes: 25 * 1024 * 1024 });
  const dispatcher = createIngestionDispatcher({ storage, audit });
  const demoEnabled =
    process.env.ENABLE_DEMO_MODE === 'true' || process.env.NODE_ENV === 'development';
  if (demoEnabled) {
    void hydrateDemoArtifactStorage(storage).catch(() => {
      console.error(JSON.stringify({ event: 'demo_storage_hydration_failed' }));
    });
  }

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
  const orchestrationService = new OrchestrationService({
    projects,
    memberships,
    audit,
  });
  const enterpriseV2Service = new EnterpriseV2Service({
    projects,
    audit,
    provisionEnabled: demoEnabled,
  });
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : process.env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:3001', 'http://127.0.0.1:3001'];

  return createApiServer({
    authController: new AuthController({
      sessionService: sessions,
      cookieName: '__Host-doctest_session',
      csrfTokenFactory,
    }),
    demoAuthController: new DemoAuthController({
      enabled: demoEnabled,
      sessionService: sessions,
      csrfTokenFactory,
    }),
    projectsController: new ProjectsController({ projectService: projects }),
    requirementsController: new RequirementsController({ requirementService }),
    designTraceabilityController: new DesignTraceabilityController({ traceService }),
    orchestrationController: new OrchestrationController({ orchestrationService }),
    enterpriseV2Controller: new EnterpriseV2Controller({ enterpriseV2Service }),
    sourceController: new SourceController({
      sourceService: new SourceService({
        projects,
        storage,
        audit,
        requestId: 'api',
      }),
      deletionService: new SourceDeletionService({
        storage,
        audit,
        requestId: 'api',
      }),
      projects,
    }),
    onSourceUploaded: (info) => dispatcher.schedule(info),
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
    allowedOrigins,
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = startApiServer();
  const port = Number(process.env.PORT ?? '3000');
  server.listen(port, () => {
    console.log(`API listening on port ${port}`);
  });
}
