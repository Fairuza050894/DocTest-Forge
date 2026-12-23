import { z } from 'zod';
import {
  CreateRequirementInputSchema,
  ListRequirementsQuerySchema,
  ProjectIdSchema,
  PutRequirementEvidenceBodySchema,
  RemoveRequirementEvidenceInputSchema,
  RequirementIdSchema,
  SourceChunkIdSchema,
  TenantIdSchema,
  UpdateRequirementInputSchema,
  UserIdSchema,
  type LinkRequirementEvidenceInput,
  type ListRequirementsQuery,
  type RequirementId,

} from '@doctest-forge/contracts';
import {
  RequirementAccessError,
  RequirementEvidenceLimitError,
  RequirementEvidenceUnavailableError,
  RequirementIdempotencyConflictError,
  RequirementNotFoundError,
  RequirementTransitionError,
  RequirementVersionConflictError,
} from '../../../../packages/requirements-docs/src/errors.js';
import type { RequirementContext } from '../../../../packages/requirements-docs/src/requirement-repositories.js';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';
import type { RequirementService } from '../../../../packages/requirements-docs/src/requirement-service.js';

const idempotencyKeyPattern = /^[A-Za-z0-9._:-]{8,200}$/;

export interface RequirementsControllerOptions {
  requirementService: RequirementService;
}

export class RequirementsController {
  constructor(private readonly options: RequirementsControllerOptions) {}

  async create(projectId: string, body: unknown, idempotencyKey: string | undefined, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedProjectId = parseId(ProjectIdSchema, projectId, 'project');
    const parsedBody = parseBody(CreateRequirementInputSchema, body);
    if (!idempotencyKey || !idempotencyKeyPattern.test(idempotencyKey)) throw validationError();
    return this.render(async () => {
      const result = await this.options.requirementService.create(parsedProjectId, parsedBody, idempotencyKey, toRequirementContext(context));
      return {
        status: 201,
        body: result.requirement,
        ...(result.replayed ? { headers: { 'idempotent-replayed': 'true' } } : {}),
      };
    });
  }

  async list(projectId: string, query: Record<string, string>, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedProjectId = parseId(ProjectIdSchema, projectId, 'project');
    const parsed = parseListQuery(query);
    return this.render(async () => ({ status: 200, body: await this.options.requirementService.list(parsedProjectId, parsed, toRequirementContext(context)) }));
  }

  async get(id: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseRequirementId(id);
    return this.render(async () => ({ status: 200, body: await this.options.requirementService.getById(parsedId, toRequirementContext(context)) }));
  }

  async update(id: string, body: unknown, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseRequirementId(id);
    const parsedBody = parseBody(UpdateRequirementInputSchema, body);
    return this.render(async () => ({ status: 200, body: await this.options.requirementService.update(parsedId, parsedBody, toRequirementContext(context)) }));
  }

  async linkEvidence(id: string, chunkId: string, body: unknown, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseRequirementId(id);
    const parsedChunkId = parseId(SourceChunkIdSchema, chunkId, 'chunk');
    const parsedBody = parseBody(PutRequirementEvidenceBodySchema, body);
    const input: LinkRequirementEvidenceInput = { ...parsedBody, chunkId: parsedChunkId };
    return this.render(async () => ({ status: 200, body: await this.options.requirementService.linkEvidence(parsedId, input, toRequirementContext(context)) }));
  }

  async unlinkEvidence(id: string, chunkId: string, query: Record<string, string>, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseRequirementId(id);
    const parsedChunkId = parseId(SourceChunkIdSchema, chunkId, 'chunk');
    const parsedQuery = parseBody(RemoveRequirementEvidenceInputSchema, numericQuery(query));
    return this.render(async () => ({ status: 200, body: await this.options.requirementService.unlinkEvidence(parsedId, parsedChunkId, parsedQuery, toRequirementContext(context)) }));
  }

  private async render(work: () => Promise<ResponseLike>): Promise<ResponseLike> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof RequirementAccessError) throw new ForbiddenError();
      if (error instanceof RequirementNotFoundError || error instanceof RequirementEvidenceUnavailableError) throw new NotFoundError('Requirement or evidence not found');
      if (error instanceof RequirementVersionConflictError) throw new ApiError(409, 'VERSION_CONFLICT', 'Requirement version conflict');
      if (error instanceof RequirementTransitionError) throw new ApiError(409, 'INVALID_TRANSITION', 'Requirement state does not allow this change');
      if (error instanceof RequirementEvidenceLimitError) throw new ApiError(409, 'EVIDENCE_LIMIT_REACHED', 'Requirement evidence limit reached');
      if (error instanceof RequirementIdempotencyConflictError) throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'The idempotency key was already used with a different request');
      if (error instanceof z.ZodError) throw validationError();
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
    }
  }
}

function parseId<T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }, value: string, resource: string): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${resource} identifier`);
  return result.data;
}

function parseRequirementId(value: string): RequirementId {
  return parseId(RequirementIdSchema, value, 'requirement');
}

function parseBody<T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw validationError();
  return result.data;
}

function numericQuery(query: Record<string, string>): Record<string, unknown> {
  const adapted: Record<string, unknown> = { ...query };
  if (typeof adapted.expectedVersion === 'string' && /^\d+$/.test(adapted.expectedVersion)) {
    adapted.expectedVersion = Number(adapted.expectedVersion);
  }
  return adapted;
}

function parseListQuery(query: Record<string, string>): ListRequirementsQuery {
  const adapted: Record<string, unknown> = { ...query };
  for (const key of ['page', 'pageSize']) {
    const value = adapted[key];
    if (typeof value === 'string' && /^\d+$/.test(value)) adapted[key] = Number(value);
  }
  const result = ListRequirementsQuerySchema.safeParse(adapted);
  if (!result.success) throw validationError();
  return result.data;
}

function validationError(): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
}

function toRequirementContext(context: AuthenticatedRequestContext): RequirementContext {
  return {
    tenantId: TenantIdSchema.parse(context.session.tenantId),
    actorId: UserIdSchema.parse(context.session.userId),
  };
}
