import { z } from 'zod';
import {
  BrownfieldDiscoveryIdSchema,
  CreateBrownfieldDiscoveryInputSchema,
  CreateQaJourneyInputSchema,
  CreateTelemetryIncidentInputSchema,
  CreateTenantInputSchema,
  DocPublicationIdSchema,
  EscalateQaJourneyInputSchema,
  ListPageQuerySchema,
  ProjectIdSchema,
  PromoteBrownfieldInputSchema,
  QaJourneyIdSchema,
  TelemetryIncidentIdSchema,
  UpdateTelemetryIncidentInputSchema,
} from '@doctest-forge/contracts';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext } from '../common/http-types.js';
import {
  EnterpriseV2AccessError,
  EnterpriseV2NotFoundError,
  type EnterpriseV2Context,
  type EnterpriseV2Service,
} from './enterprise-v2.service.js';

export interface EnterpriseV2Response {
  status: number;
  body?: unknown;
  rawBody?: Buffer;
  headers?: Record<string, string>;
}

export interface EnterpriseV2ControllerOptions {
  enterpriseV2Service: EnterpriseV2Service;
}

const PAGE_KEYS = new Set(['page', 'pageSize']);

export class EnterpriseV2Controller {
  constructor(private readonly options: EnterpriseV2ControllerOptions) {}

  canProvisionTenant(): boolean {
    return this.options.enterpriseV2Service.canProvisionTenant();
  }

  async provisionTenant(body: unknown): Promise<EnterpriseV2Response> {
    const parsed = CreateTenantInputSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.enterpriseV2Service.provisionTenant(parsed.data),
    }));
  }

  async listQaJourneys(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.listQaJourneys(parsedProjectId, parsed, toContext(context)),
    }));
  }

  async createQaJourney(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = CreateQaJourneyInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.enterpriseV2Service.createQaJourney(parsedProjectId, parsedBody.data, toContext(context)),
    }));
  }

  async escalateQaJourney(
    journeyId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedId = QaJourneyIdSchema.safeParse(journeyId);
    if (!parsedId.success) throw new NotFoundError('QA journey not found');
    const parsedBody = EscalateQaJourneyInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.escalateQaJourney(parsedId.data, parsedBody.data, toContext(context)),
    }));
  }

  async listBrownfieldDiscoveries(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.listBrownfieldDiscoveries(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async createBrownfieldDiscovery(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = CreateBrownfieldDiscoveryInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.enterpriseV2Service.createBrownfieldDiscovery(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async promoteBrownfieldDiscovery(
    discoveryId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedId = BrownfieldDiscoveryIdSchema.safeParse(discoveryId);
    if (!parsedId.success) throw new NotFoundError('Brownfield discovery not found');
    const parsedBody = PromoteBrownfieldInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.promoteBrownfieldDiscovery(
        parsedId.data,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async downloadBrownfieldForensicPdf(
    discoveryId: string,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedId = BrownfieldDiscoveryIdSchema.safeParse(discoveryId);
    if (!parsedId.success) throw new NotFoundError('Brownfield discovery not found');
    return this.render(async () => {
      const { filename, buffer } = await this.options.enterpriseV2Service.downloadBrownfieldForensicPdf(
        parsedId.data,
        toContext(context),
      );
      return {
        status: 200,
        rawBody: buffer,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${filename}"`,
          'content-length': String(buffer.length),
        },
      };
    });
  }

  async getProjectMonitoring(
    projectId: string,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.getProjectMonitoring(parsedProjectId, toContext(context)),
    }));
  }

  async createTelemetryIncident(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = CreateTelemetryIncidentInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.enterpriseV2Service.createTelemetryIncident(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async updateTelemetryIncident(
    incidentId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedId = TelemetryIncidentIdSchema.safeParse(incidentId);
    if (!parsedId.success) throw new NotFoundError('Telemetry incident not found');
    const parsedBody = UpdateTelemetryIncidentInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 200,
      body: await this.options.enterpriseV2Service.updateTelemetryIncident(
        parsedId.data,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async downloadPublicationPdf(
    publicationId: string,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedId = DocPublicationIdSchema.safeParse(publicationId);
    if (!parsedId.success) throw new NotFoundError('Documentation publication not found');
    return this.render(async () => {
      const { filename, buffer } = await this.options.enterpriseV2Service.downloadPublicationPdf(
        parsedId.data,
        toContext(context),
      );
      return {
        status: 200,
        rawBody: buffer,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${filename}"`,
          'content-length': String(buffer.length),
        },
      };
    });
  }

  async downloadExecutiveReportPdf(
    projectId: string,
    context: AuthenticatedRequestContext,
  ): Promise<EnterpriseV2Response> {
    const parsedProjectId = parseProjectId(projectId);
    return this.render(async () => {
      const { filename, buffer } = await this.options.enterpriseV2Service.downloadExecutiveReportPdf(
        parsedProjectId,
        toContext(context),
      );
      return {
        status: 200,
        rawBody: buffer,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${filename}"`,
          'content-length': String(buffer.length),
        },
      };
    });
  }

  private async render(work: () => Promise<EnterpriseV2Response>): Promise<EnterpriseV2Response> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof EnterpriseV2AccessError) throw new ForbiddenError();
      if (error instanceof EnterpriseV2NotFoundError) throw new NotFoundError(error.message);
      if (error instanceof z.ZodError) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
      }
      if (error instanceof ApiError) throw error;
      throw error;
    }
  }
}

function parseProjectId(projectId: string) {
  const parsed = ProjectIdSchema.safeParse(projectId);
  if (!parsed.success) throw new NotFoundError('Project not found');
  return parsed.data;
}

function parsePageQuery(query: Record<string, string>) {
  const adapted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!PAGE_KEYS.has(key)) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    adapted[key] = /^\d+$/.test(value) ? Number(value) : value;
  }
  const parsed = ListPageQuerySchema.safeParse(adapted);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
  return parsed.data;
}

function toContext(context: AuthenticatedRequestContext): EnterpriseV2Context {
  return {
    tenantId: context.session.tenantId,
    actorId: context.session.userId,
    requestId: context.session.id,
  };
}
