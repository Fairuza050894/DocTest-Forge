import { z } from 'zod';
import {
  CompileDocPublicationInputSchema,
  CreateSecurityFindingInputSchema,
  DocPublicationIdSchema,
  ExecuteSecurityAssessmentInputSchema,
  ExecuteTestRunInputSchema,
  ListPageQuerySchema,
  ProjectIdSchema,
  RecordUatSignoffInputSchema,
  SecurityFindingIdSchema,
  UpdateDocPublicationInputSchema,
  UpdateSecurityFindingInputSchema,
} from '@doctest-forge/contracts';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';
import {
  OrchestrationAccessError,
  OrchestrationNotFoundError,
  type OrchestrationContext,
  type OrchestrationService,
} from './orchestration.service.js';

export interface OrchestrationControllerOptions {
  orchestrationService: OrchestrationService;
}

const PAGE_KEYS = new Set(['page', 'pageSize']);

export class OrchestrationController {
  constructor(private readonly options: OrchestrationControllerOptions) {}

  async listWorkspaces(
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listWorkspaces(parsed, toContext(context)),
    }));
  }

  async getGovernanceSummary(
    projectId: string,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.getGovernanceSummary(
        parsedProjectId,
        toContext(context),
      ),
    }));
  }

  async listTestRuns(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listTestRuns(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async executeTestRun(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = ExecuteTestRunInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.orchestrationService.executeTestRun(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async listUatSignoffs(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listUatSignoffs(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async recordUatSignoff(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = RecordUatSignoffInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.orchestrationService.recordUatSignoff(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async listDocPublications(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listDocPublications(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async compileDocPublication(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = CompileDocPublicationInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.orchestrationService.compileDocPublication(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async updateDocPublication(
    publicationId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedPublicationId = parseDocPublicationId(publicationId);
    const parsedBody = UpdateDocPublicationInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.updateDocPublication(
        parsedPublicationId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async listSecurityAssessments(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listSecurityAssessments(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async executeSecurityAssessment(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = ExecuteSecurityAssessmentInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.orchestrationService.executeSecurityAssessment(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async listSecurityFindings(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsed = parsePageQuery(query);
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.listSecurityFindings(
        parsedProjectId,
        parsed,
        toContext(context),
      ),
    }));
  }

  async createSecurityFinding(
    projectId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseProjectId(projectId);
    const parsedBody = CreateSecurityFindingInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 201,
      body: await this.options.orchestrationService.createSecurityFinding(
        parsedProjectId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  async updateSecurityFinding(
    findingId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedFindingId = parseSecurityFindingId(findingId);
    const parsedBody = UpdateSecurityFindingInputSchema.safeParse(body);
    if (!parsedBody.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    return this.render(async () => ({
      status: 200,
      body: await this.options.orchestrationService.updateSecurityFinding(
        parsedFindingId,
        parsedBody.data,
        toContext(context),
      ),
    }));
  }

  private async render(work: () => Promise<ResponseLike>): Promise<ResponseLike> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof OrchestrationAccessError) throw new ForbiddenError();
      if (error instanceof OrchestrationNotFoundError) throw new NotFoundError(error.message);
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

function parseDocPublicationId(publicationId: string) {
  const parsed = DocPublicationIdSchema.safeParse(publicationId);
  if (!parsed.success) throw new NotFoundError('Documentation publication not found');
  return parsed.data;
}

function parseSecurityFindingId(findingId: string) {
  const parsed = SecurityFindingIdSchema.safeParse(findingId);
  if (!parsed.success) throw new NotFoundError('Security finding not found');
  return parsed.data;
}

function parsePageQuery(query: Record<string, string>) {
  const adapted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!PAGE_KEYS.has(key)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    }
    adapted[key] = /^\d+$/.test(value) ? Number(value) : value;
  }
  const parsed = ListPageQuerySchema.safeParse(adapted);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
  return parsed.data;
}

function toContext(context: AuthenticatedRequestContext): OrchestrationContext {
  return {
    tenantId: context.session.tenantId,
    actorId: context.session.userId,
    requestId: context.session.id,
  };
}
