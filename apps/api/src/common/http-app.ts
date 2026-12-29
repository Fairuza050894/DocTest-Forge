import { randomUUID } from 'node:crypto';
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import { AuthController } from '../auth/auth.controller.js';
import { DemoAuthController } from '../auth/demo-auth.controller.js';
import { AuditController } from '../audit/audit.controller.js';
import { HealthController } from '../health/health.controller.js';
import { ProjectsController } from '../projects/projects.controller.js';
import { SourceController } from '../sources/source.controller.js';
import { RequirementsController } from '../requirements/requirements.controller.js';
import { DesignTraceabilityController } from '../design-traceability/design-traceability.controller.js';
import { OrchestrationController } from '../orchestration/orchestration.controller.js';
import { EnterpriseV2Controller } from '../enterprise-v2/enterprise-v2.controller.js';
import {
  ApiError,
  IdempotencyConflictError,
  IdempotencyInFlightError,
  IdempotencyKeyRequiredError,
  RateLimitError,
  toErrorResponse,
} from './error-filter.js';
import {
  hashRequest,
  scopeIdempotencyKey,
  type IdempotencyStore,
  type StoredResponse,
} from '@doctest-forge/platform';

export interface RateLimitHook {
  /** Returns false when the request should be rejected with 429. */
  consume(key: string): boolean | Promise<boolean>;
}

export interface ApiServerOptions {
  authController: AuthController;
  demoAuthController?: DemoAuthController;
  projectsController: ProjectsController;
  sourceController?: SourceController;
  requirementsController?: RequirementsController;
  designTraceabilityController?: DesignTraceabilityController;
  orchestrationController?: OrchestrationController;
  enterpriseV2Controller?: EnterpriseV2Controller;
  auditController?: AuditController;
  healthController?: HealthController;
  onSourceUploaded?: (info: {
    jobId: string;
    tenantId: string;
    projectId: string;
    sourceVersionId: string;
    actorId: string;
  }) => void;
  idempotency?: IdempotencyStore;
  allowedOrigins: readonly string[];
  rateLimit?: RateLimitHook;
  requestIdFactory?: () => string;
  bodyLimitBytes?: number;
}

const DEFAULT_BODY_LIMIT = 1024 * 1024;
const CSRF_HEADER = 'x-csrf-token';

const SECURITY_HEADERS: Record<string, string> = {
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

interface RequestContext {
  requestId: string;
  ip: string;
}

/**
 * Minimal Node HTTP transport around the controllers. It owns cross-cutting
 * concerns only: security headers, explicit CORS, CSRF for cookie-backed
 * mutations, correlation IDs, rate limiting, body limits, and the error
 * envelope.
 */
export function createApiServer(options: ApiServerOptions): Server {
  const requestIdFactory = options.requestIdFactory ?? (() => randomUUID());
  const bodyLimit = options.bodyLimitBytes ?? DEFAULT_BODY_LIMIT;

  const handler = async (
    request: IncomingMessage,
    response: ServerResponse,
    context: RequestContext,
  ): Promise<void> => {
    const url = new URL(request.url ?? '/', 'http://api.invalid');
    const method = request.method ?? 'GET';
    const origin = firstHeader(request.headers.origin);
    const headers: Record<string, string> = {
      ...SECURITY_HEADERS,
      'x-request-id': context.requestId,
    };
    if (origin && options.allowedOrigins.includes(origin)) {
      headers['access-control-allow-origin'] = origin;
      headers['access-control-allow-credentials'] = 'true';
      headers.vary = 'Origin';
    } else if (origin) {
      const error = toErrorResponse(new ApiError(403, 'CORS_ORIGIN_DENIED', 'Origin is not allowed'));
      writeJson(response, error.status, error.body, headers);
      return;
    }
    if (method === 'OPTIONS') {
      headers['access-control-allow-methods'] = 'GET, POST, PATCH, PUT, DELETE, OPTIONS';
      headers['access-control-allow-headers'] = `content-type, ${CSRF_HEADER}, x-request-id, idempotency-key`;
      headers['access-control-max-age'] = '600';
      response.writeHead(204, headers);
      response.end();
      return;
    }

    if (options.rateLimit && !(await options.rateLimit.consume(context.ip))) {
      const error = toErrorResponse(new RateLimitError());
      headers['retry-after'] = '60';
      writeJson(response, error.status, error.body, headers);
      return;
    }

    const csrfToken = firstHeader(request.headers[CSRF_HEADER]);

    try {
      const body =
        method === 'POST' || method === 'PUT' || method === 'PATCH'
          ? await readJsonBody(request, request.url?.startsWith('/api/v1/projects/') && request.url.includes('/sources') ? Math.ceil(25 * 1024 * 1024 * 4 / 3) + 2048 : bodyLimit)
          : undefined;
      const result = await route({
        method,
        pathname: url.pathname,
        query: Object.fromEntries(url.searchParams),
        headers: request.headers,
        body,
        csrfToken,
        idempotencyKey: firstHeader(request.headers['idempotency-key']),
      });
      writeResponse(response, result.status, result.body, result.rawBody, { ...headers, ...result.headers });
    } catch (error) {
      const rendered = toErrorResponse(error);
      writeJson(response, rendered.status, rendered.body, headers);
    }
  };

  return createServer((request, response) => {
    const context = {
      requestId: requestIdFactory(),
      ip: request.socket.remoteAddress ?? 'unknown',
    };
    void handler(request, response, context).catch(() => {
      if (!response.headersSent) {
        response.writeHead(500, { 'content-type': 'application/json' });
      }
      response.end();
    });
  });

  async function route(input: {
    method: string;
    pathname: string;
    query: Record<string, string>;
    headers: IncomingMessage['headers'];
    body: unknown;
    csrfToken: string | undefined;
    idempotencyKey: string | undefined;
  }): Promise<{
    status: number;
    body?: unknown;
    rawBody?: Buffer;
    headers?: Record<string, string>;
  }> {
    const request = {
      method: input.method,
      url: input.pathname,
      headers: input.headers as Record<string, string | string[] | undefined>,
      body: input.body,
      csrfToken: input.csrfToken,
    };
    if (input.pathname === '/api/v1/health' && input.method === 'GET') {
      if (!options.healthController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      return options.healthController.liveness();
    }
    if (input.pathname === '/api/v1/ready' && input.method === 'GET') {
      if (!options.healthController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      return options.healthController.readiness();
    }
    if (input.pathname === '/api/v1/me' && input.method === 'GET') {
      return options.authController.currentUser(request);
    }
    if (input.pathname === '/api/v1/auth/logout' && input.method === 'POST') {
      return options.authController.logout(request);
    }
    if (input.pathname === '/api/v1/auth/demo-personas' && input.method === 'GET') {
      if (!options.demoAuthController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      return options.demoAuthController.listPersonas();
    }
    if (input.pathname === '/api/v1/auth/demo-session' && input.method === 'POST') {
      if (!options.demoAuthController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      return options.demoAuthController.createSession(input.body);
    }
    if (input.pathname === '/api/v1/tenants' && input.method === 'POST') {
      if (!options.enterpriseV2Controller || !options.enterpriseV2Controller.canProvisionTenant()) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      const cookieHeader = firstHeader(request.headers.cookie);
      if (cookieHeader && cookieHeader.includes('__Host-doctest_session=')) {
        const context = await options.authController.authenticate(request);
        options.authController.assertCsrf(request, context);
      }
      return options.enterpriseV2Controller.provisionTenant(input.body);
    }
    const projectQaMatch = /^\/api\/v1\/projects\/([^/]+)\/qa-journeys$/.exec(input.pathname);
    if (projectQaMatch && options.enterpriseV2Controller) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectQaMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.enterpriseV2Controller!.createQaJourney(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.enterpriseV2Controller.listQaJourneys(projectId, input.query, context);
      }
    }
    const qaEscalateMatch = /^\/api\/v1\/qa-journeys\/([^/]+)\/escalate$/.exec(input.pathname);
    if (qaEscalateMatch && options.enterpriseV2Controller && input.method === 'POST') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const journeyId = decodeURIComponent(qaEscalateMatch[1]!);
      return runIdempotent(
        {
          ...input,
          idempotencyKey: input.idempotencyKey
            ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
            : undefined,
        },
        () => options.enterpriseV2Controller!.escalateQaJourney(journeyId, input.body, context),
      );
    }
    const projectBrownfieldMatch = /^\/api\/v1\/projects\/([^/]+)\/brownfield-discoveries$/.exec(input.pathname);
    if (projectBrownfieldMatch && options.enterpriseV2Controller) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectBrownfieldMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.enterpriseV2Controller!.createBrownfieldDiscovery(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.enterpriseV2Controller.listBrownfieldDiscoveries(projectId, input.query, context);
      }
    }
    const brownfieldPromoteMatch = /^\/api\/v1\/brownfield-discoveries\/([^/]+)\/promote$/.exec(input.pathname);
    if (brownfieldPromoteMatch && options.enterpriseV2Controller && input.method === 'POST') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const discoveryId = decodeURIComponent(brownfieldPromoteMatch[1]!);
      return runIdempotent(
        {
          ...input,
          idempotencyKey: input.idempotencyKey
            ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
            : undefined,
        },
        () => options.enterpriseV2Controller!.promoteBrownfieldDiscovery(discoveryId, input.body, context),
      );
    }
    const brownfieldPdfMatch = /^\/api\/v1\/brownfield-discoveries\/([^/]+)\/forensic-dossier\.pdf$/.exec(input.pathname);
    if (brownfieldPdfMatch && options.enterpriseV2Controller && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const discoveryId = decodeURIComponent(brownfieldPdfMatch[1]!);
      return options.enterpriseV2Controller.downloadBrownfieldForensicPdf(discoveryId, context);
    }
    const projectMonitoringMatch = /^\/api\/v1\/projects\/([^/]+)\/monitoring$/.exec(input.pathname);
    if (projectMonitoringMatch && options.enterpriseV2Controller && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectMonitoringMatch[1]!);
      return options.enterpriseV2Controller.getProjectMonitoring(projectId, context);
    }
    const projectMonitoringIncidentsMatch = /^\/api\/v1\/projects\/([^/]+)\/monitoring\/incidents$/.exec(input.pathname);
    if (projectMonitoringIncidentsMatch && options.enterpriseV2Controller && input.method === 'POST') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const projectId = decodeURIComponent(projectMonitoringIncidentsMatch[1]!);
      return runIdempotent(
        {
          ...input,
          idempotencyKey: input.idempotencyKey
            ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
            : undefined,
        },
        () => options.enterpriseV2Controller!.createTelemetryIncident(projectId, input.body, context),
      );
    }
    const monitoringIncidentMatch = /^\/api\/v1\/monitoring\/incidents\/([^/]+)$/.exec(input.pathname);
    if (monitoringIncidentMatch && options.enterpriseV2Controller && input.method === 'PATCH') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const incidentId = decodeURIComponent(monitoringIncidentMatch[1]!);
      return options.enterpriseV2Controller.updateTelemetryIncident(incidentId, input.body, context);
    }
    const docPublicationPdfMatch = /^\/api\/v1\/documentation-publications\/([^/]+)\/pdf$/.exec(input.pathname);
    if (docPublicationPdfMatch && options.enterpriseV2Controller && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const publicationId = decodeURIComponent(docPublicationPdfMatch[1]!);
      return options.enterpriseV2Controller.downloadPublicationPdf(publicationId, context);
    }
    const execReportPdfMatch = /^\/api\/v1\/projects\/([^/]+)\/executive-report\.pdf$/.exec(input.pathname);
    if (execReportPdfMatch && options.enterpriseV2Controller && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(execReportPdfMatch[1]!);
      return options.enterpriseV2Controller.downloadExecutiveReportPdf(projectId, context);
    }
    const projectSourcesMatch = /^\/api\/v1\/projects\/([^/]+)\/sources$/.exec(input.pathname);
    if (projectSourcesMatch && options.sourceController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectSourcesMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        const result = await runIdempotent(
          { ...input, idempotencyKey: input.idempotencyKey ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey) : undefined },
          () => options.sourceController!.upload(projectId, input.body, context),
        );
        if (result.status === 201 && !result.headers?.['idempotent-replayed'] && options.onSourceUploaded) {
          const uploaded = result.body as { jobId?: unknown; tenantId?: unknown; projectId?: unknown; sourceVersionId?: unknown } | undefined;
          if (
            typeof uploaded?.jobId === 'string' &&
            typeof uploaded?.tenantId === 'string' &&
            typeof uploaded?.projectId === 'string' &&
            typeof uploaded?.sourceVersionId === 'string'
          ) {
            options.onSourceUploaded({
              jobId: uploaded.jobId,
              tenantId: uploaded.tenantId,
              projectId: uploaded.projectId,
              sourceVersionId: uploaded.sourceVersionId,
              actorId: context.session.userId,
            });
          }
        }
        return result;
      }
      if (input.method === 'GET') return options.sourceController.list(projectId, input.query, context);
    }
    const jobMatch = /^\/api\/v1\/ingestion-jobs\/([^/]+)$/.exec(input.pathname);
    if (jobMatch && options.sourceController && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const jobId = decodeURIComponent(jobMatch[1]!);
      return options.sourceController.getJob(jobId, context);
    }
    if (input.pathname === '/api/v1/workspaces' && input.method === 'GET' && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      return options.orchestrationController.listWorkspaces(input.query, context);
    }
    const governanceSummaryMatch = /^\/api\/v1\/projects\/([^/]+)\/governance-summary$/.exec(input.pathname);
    if (governanceSummaryMatch && options.orchestrationController && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(governanceSummaryMatch[1]!);
      return options.orchestrationController.getGovernanceSummary(projectId, context);
    }
    const projectTestRunsMatch = /^\/api\/v1\/projects\/([^/]+)\/test-runs$/.exec(input.pathname);
    if (projectTestRunsMatch && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectTestRunsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.orchestrationController!.executeTestRun(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.orchestrationController.listTestRuns(projectId, input.query, context);
      }
    }
    const projectUatSignoffsMatch = /^\/api\/v1\/projects\/([^/]+)\/uat-signoffs$/.exec(input.pathname);
    if (projectUatSignoffsMatch && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectUatSignoffsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.orchestrationController!.recordUatSignoff(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.orchestrationController.listUatSignoffs(projectId, input.query, context);
      }
    }
    const projectDocPublicationsMatch = /^\/api\/v1\/projects\/([^/]+)\/documentation-publications$/.exec(input.pathname);
    if (projectDocPublicationsMatch && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectDocPublicationsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.orchestrationController!.compileDocPublication(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.orchestrationController.listDocPublications(projectId, input.query, context);
      }
    }
    const docPublicationMatch = /^\/api\/v1\/documentation-publications\/([^/]+)$/.exec(input.pathname);
    if (docPublicationMatch && options.orchestrationController && input.method === 'PATCH') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const publicationId = decodeURIComponent(docPublicationMatch[1]!);
      return options.orchestrationController.updateDocPublication(publicationId, input.body, context);
    }
    const projectSecurityAssessmentsMatch = /^\/api\/v1\/projects\/([^/]+)\/security-assessments$/.exec(input.pathname);
    if (projectSecurityAssessmentsMatch && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectSecurityAssessmentsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.orchestrationController!.executeSecurityAssessment(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.orchestrationController.listSecurityAssessments(projectId, input.query, context);
      }
    }
    const projectSecurityFindingsMatch = /^\/api\/v1\/projects\/([^/]+)\/security-findings$/.exec(input.pathname);
    if (projectSecurityFindingsMatch && options.orchestrationController) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectSecurityFindingsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return runIdempotent(
          {
            ...input,
            idempotencyKey: input.idempotencyKey
              ? scopeIdempotencyKey(`${context.session.tenantId}:${context.session.userId}`, input.idempotencyKey)
              : undefined,
          },
          () => options.orchestrationController!.createSecurityFinding(projectId, input.body, context),
        );
      }
      if (input.method === 'GET') {
        return options.orchestrationController.listSecurityFindings(projectId, input.query, context);
      }
    }
    const securityFindingMatch = /^\/api\/v1\/security-findings\/([^/]+)$/.exec(input.pathname);
    if (securityFindingMatch && options.orchestrationController && input.method === 'PATCH') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const findingId = decodeURIComponent(securityFindingMatch[1]!);
      return options.orchestrationController.updateSecurityFinding(findingId, input.body, context);
    }
    const projectDesignArtifactsMatch = /^\/api\/v1\/projects\/([^/]+)\/design-artifacts$/.exec(input.pathname);
    if (projectDesignArtifactsMatch && options.designTraceabilityController && (input.method === 'POST' || input.method === 'GET')) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectDesignArtifactsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return options.designTraceabilityController.create(projectId, input.body, input.idempotencyKey, context);
      }
      return options.designTraceabilityController.list(projectId, input.query, context);
    }
    const artifactRequirementMatch = /^\/api\/v1\/design-artifacts\/([^/]+)\/requirements\/([^/]+)$/.exec(input.pathname);
    if (artifactRequirementMatch && options.designTraceabilityController && (input.method === 'PUT' || input.method === 'DELETE')) {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const artifactId = decodeURIComponent(artifactRequirementMatch[1]!);
      const requirementId = decodeURIComponent(artifactRequirementMatch[2]!);
      if (input.method === 'PUT') {
        return options.designTraceabilityController.linkRequirement(artifactId, requirementId, input.body, context);
      }
      return options.designTraceabilityController.unlinkRequirement(artifactId, requirementId, input.query, context);
    }
    const artifactMatch = /^\/api\/v1\/design-artifacts\/([^/]+)$/.exec(input.pathname);
    if (artifactMatch && options.designTraceabilityController && (input.method === 'GET' || input.method === 'PATCH')) {
      const context = await options.authController.authenticate(request);
      const artifactId = decodeURIComponent(artifactMatch[1]!);
      if (input.method === 'PATCH') {
        options.authController.assertCsrf(request, context);
        return options.designTraceabilityController.update(artifactId, input.body, context);
      }
      return options.designTraceabilityController.get(artifactId, context);
    }
    const projectRtmMatch = /^\/api\/v1\/projects\/([^/]+)\/rtm$/.exec(input.pathname);
    if (projectRtmMatch && options.designTraceabilityController && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectRtmMatch[1]!);
      return options.designTraceabilityController.rtm(projectId, input.query, context);
    }
    const sourceEvidenceMatch = /^\/api\/v1\/sources\/([^/]+)\/(chunks|verify)$/.exec(input.pathname);
    if (sourceEvidenceMatch && options.sourceController && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      const sourceId = decodeURIComponent(sourceEvidenceMatch[1]!);
      return sourceEvidenceMatch[2] === 'chunks'
        ? options.sourceController.chunks(sourceId, input.query, context)
        : options.sourceController.verify(sourceId, context);
    }
    const projectRequirementsMatch = /^\/api\/v1\/projects\/([^/]+)\/requirements$/.exec(input.pathname);
    if (projectRequirementsMatch && options.requirementsController && (input.method === 'POST' || input.method === 'GET')) {
      const context = await options.authController.authenticate(request);
      const projectId = decodeURIComponent(projectRequirementsMatch[1]!);
      if (input.method === 'POST') {
        options.authController.assertCsrf(request, context);
        return options.requirementsController.create(projectId, input.body, input.idempotencyKey, context);
      }
      return options.requirementsController.list(projectId, input.query, context);
    }
    const requirementEvidenceMatch = /^\/api\/v1\/requirements\/([^/]+)\/evidence\/([^/]+)$/.exec(input.pathname);
    if (requirementEvidenceMatch && options.requirementsController && (input.method === 'PUT' || input.method === 'DELETE')) {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      const requirementId = decodeURIComponent(requirementEvidenceMatch[1]!);
      const chunkId = decodeURIComponent(requirementEvidenceMatch[2]!);
      if (input.method === 'PUT') return options.requirementsController.linkEvidence(requirementId, chunkId, input.body, context);
      return options.requirementsController.unlinkEvidence(requirementId, chunkId, input.query, context);
    }
    const requirementMatch = /^\/api\/v1\/requirements\/([^/]+)$/.exec(input.pathname);
    if (requirementMatch && options.requirementsController && (input.method === 'GET' || input.method === 'PATCH')) {
      const context = await options.authController.authenticate(request);
      const requirementId = decodeURIComponent(requirementMatch[1]!);
      if (input.method === 'PATCH') {
        options.authController.assertCsrf(request, context);
        return options.requirementsController.update(requirementId, input.body, context);
      }
      return options.requirementsController.get(requirementId, context);
    }
    const sourceMatch = /^\/api\/v1\/sources\/([^/]+)$/.exec(input.pathname);
    if (sourceMatch && options.sourceController) {
      const context = await options.authController.authenticate(request);
      const sourceId = decodeURIComponent(sourceMatch[1]!);
      if (input.method === 'GET') return options.sourceController.get(sourceId, context);
      if (input.method === 'DELETE') {
        options.authController.assertCsrf(request, context);
        return options.sourceController.delete(sourceId, context);
      }
    }

    if (input.pathname === '/api/v1/projects' && input.method === 'POST') {
      const context = await options.authController.authenticate(request);
      options.authController.assertCsrf(request, context);
      return runIdempotent(
        {
          ...input,
          idempotencyKey: input.idempotencyKey
            ? scopeIdempotencyKey(
                `${context.session.tenantId}:${context.session.userId}`,
                input.idempotencyKey,
              )
            : undefined,
        },
        () => options.projectsController.create(input.body, context),
      );
    }
    const projectMatch = /^\/api\/v1\/projects\/([^/]+)$/.exec(input.pathname);
    if (input.method === 'GET' && projectMatch) {
      const context = await options.authController.authenticate(request);
      return options.projectsController.getById(decodeURIComponent(projectMatch[1]!), context);
    }
    if (input.pathname === '/api/v1/projects' && input.method === 'GET') {
      const context = await options.authController.authenticate(request);
      return options.projectsController.list(input.query, context);
    }
    if (input.pathname === '/api/v1/audit-events' && input.method === 'GET') {
      if (!options.auditController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      const context = await options.authController.authenticate(request);
      return options.auditController.list(input.query, context, false);
    }
    if (input.pathname === '/api/v1/audit-events/verify' && input.method === 'GET') {
      if (!options.auditController) {
        return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
      }
      const context = await options.authController.authenticate(request);
      return options.auditController.list(input.query, context, true);
    }
    return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Route not found' } } };
  }

  async function runIdempotent(
    input: { idempotencyKey?: string; method: string; pathname: string; body: unknown },
    execute: () => Promise<{
      status: number;
      body?: unknown;
      headers?: Record<string, string>;
    }>,
  ): Promise<{ status: number; body?: unknown; headers?: Record<string, string> }> {
    const store = options.idempotency;
    if (!store) return execute();
    const key = input.idempotencyKey;
    if (!key) throw new IdempotencyKeyRequiredError();
    const requestHash = hashRequest(input.method, input.pathname, input.body);
    const claim = await store.claim(key, requestHash);
    if ('conflict' in claim) throw new IdempotencyConflictError();
    if ('inFlight' in claim) throw new IdempotencyInFlightError();
    if (!claim.claimed && claim.response) {
      return {
        status: claim.response.status,
        body: claim.response.body,
        headers: { ...claim.response.headers, 'idempotent-replayed': 'true' },
      };
    }
    const result = await execute();
    const stored: StoredResponse = {
      status: result.status,
      body: result.body,
      headers: result.headers,
    };
    await store.complete(key, stored);
    return result;
  }
}

async function readJsonBody(request: IncomingMessage, limit: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > limit) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    chunks.push(buffer);
  }
  if (chunks.length === 0) return undefined;
  const raw = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function writeResponse(
  response: ServerResponse,
  status: number,
  body: unknown,
  rawBody: Buffer | undefined,
  headers: Record<string, string>,
): void {
  if (rawBody !== undefined) {
    response.writeHead(status, {
      ...headers,
      'content-length': rawBody.length.toString(),
    });
    response.end(rawBody);
    return;
  }
  writeJson(response, status, body, headers);
}

function writeJson(
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string>,
): void {
  if (status === 204 || body === undefined) {
    response.writeHead(status, headers);
    response.end();
    return;
  }
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    ...headers,
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload).toString(),
  });
  response.end(payload);
}
