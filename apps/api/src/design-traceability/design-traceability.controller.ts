import { z } from 'zod';
import {
  CreateDesignArtifactInputSchema,
  DesignArtifactIdSchema,
  ListDesignArtifactsQuerySchema,
  ListRtmQuerySchema,
  ProjectIdSchema,
  PutTraceLinkBodySchema,
  RemoveTraceLinkInputSchema,
  RequirementIdSchema,
  TenantIdSchema,
  UpdateDesignArtifactInputSchema,
  UserIdSchema,
  type ListDesignArtifactsQuery,
  type ListRtmQuery,
  type TraceLinkInput,
} from '@doctest-forge/contracts';
import {
  TraceAccessError,
  TraceIdempotencyConflictError,
  TraceLinkLimitError,
  TraceNotFoundError,
  TraceRequirementUnavailableError,
  TraceTransitionError,
  TraceVersionConflictError,
  type TraceContext,
  type TraceService,
} from '@doctest-forge/design-traceability';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';

const idempotencyKeyPattern = /^[A-Za-z0-9._:-]{8,200}$/;
const PAGE_KEYS = new Set(['page', 'pageSize', 'kind', 'state']);
const REMOVE_KEYS = new Set(['expectedVersion']);

export interface DesignTraceabilityControllerOptions {
  traceService: TraceService;
}

export class DesignTraceabilityController {
  constructor(private readonly options: DesignTraceabilityControllerOptions) {}

  async create(
    projectId: string,
    body: unknown,
    idempotencyKey: string | undefined,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseId(ProjectIdSchema, projectId, 'project');
    const parsedBody = parseBody(CreateDesignArtifactInputSchema, body);
    if (!idempotencyKey || !idempotencyKeyPattern.test(idempotencyKey)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'A valid Idempotency-Key header is required');
    }
    return this.render(async () => {
      const result = await this.options.traceService.createArtifact(
        parsedProjectId,
        parsedBody,
        idempotencyKey,
        toTraceContext(context),
      );
      return {
        status: 201,
        body: result.artifact,
        ...(result.replayed ? { headers: { 'idempotent-replayed': 'true' } } : {}),
      };
    });
  }

  async list(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseId(ProjectIdSchema, projectId, 'project');
    const parsed = parsePageQuery(ListDesignArtifactsQuerySchema, query, PAGE_KEYS);
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.listArtifacts(
        parsedProjectId,
        parsed as ListDesignArtifactsQuery,
        toTraceContext(context),
      ),
    }));
  }

  async get(id: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseId(DesignArtifactIdSchema, id, 'artifact');
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.getArtifactById(parsedId, toTraceContext(context)),
    }));
  }

  async update(id: string, body: unknown, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedId = parseId(DesignArtifactIdSchema, id, 'artifact');
    const parsedBody = parseBody(UpdateDesignArtifactInputSchema, body);
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.updateArtifact(
        parsedId,
        parsedBody,
        toTraceContext(context),
      ),
    }));
  }

  async linkRequirement(
    id: string,
    requirementId: string,
    body: unknown,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedId = parseId(DesignArtifactIdSchema, id, 'artifact');
    const parsedRequirementId = parseId(RequirementIdSchema, requirementId, 'requirement');
    const parsedBody = parseBody(PutTraceLinkBodySchema, body);
    const input: TraceLinkInput = {
      expectedVersion: parsedBody.expectedVersion,
      requirementId: parsedRequirementId,
    };
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.linkRequirement(
        parsedId,
        input,
        toTraceContext(context),
      ),
    }));
  }

  async unlinkRequirement(
    id: string,
    requirementId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedId = parseId(DesignArtifactIdSchema, id, 'artifact');
    const parsedRequirementId = parseId(RequirementIdSchema, requirementId, 'requirement');
    const parsedQuery = parseStrictQuery(RemoveTraceLinkInputSchema, query, REMOVE_KEYS, new Set(['expectedVersion']));
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.unlinkRequirement(
        parsedId,
        parsedRequirementId,
        parsedQuery,
        toTraceContext(context),
      ),
    }));
  }

  async rtm(
    projectId: string,
    query: Record<string, string>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsedProjectId = parseId(ProjectIdSchema, projectId, 'project');
    const parsed = parsePageQuery(ListRtmQuerySchema, query, new Set(['page', 'pageSize']));
    return this.render(async () => ({
      status: 200,
      body: await this.options.traceService.listRtm(
        parsedProjectId,
        parsed as ListRtmQuery,
        toTraceContext(context),
      ),
    }));
  }

  private async render(work: () => Promise<ResponseLike>): Promise<ResponseLike> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof TraceAccessError) throw new ForbiddenError();
      if (error instanceof TraceNotFoundError || error instanceof TraceRequirementUnavailableError) {
        throw new NotFoundError('Design artifact or requirement not found');
      }
      if (error instanceof TraceVersionConflictError) {
        throw new ApiError(409, 'VERSION_CONFLICT', 'Design artifact version conflict');
      }
      if (error instanceof TraceTransitionError) {
        throw new ApiError(409, 'INVALID_TRANSITION', 'Design artifact state does not allow this change');
      }
      if (error instanceof TraceLinkLimitError) {
        throw new ApiError(409, 'TRACE_LINK_LIMIT_REACHED', 'Trace link limit reached');
      }
      if (error instanceof TraceIdempotencyConflictError) {
        throw new ApiError(409, 'IDEMPOTENCY_KEY_REUSED', 'The idempotency key was already used with a different request');
      }
      if (error instanceof z.ZodError) throw validationError();
      if (error instanceof ApiError) throw error;
      throw new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
    }
  }
}

function parseId<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  value: string,
  resource: string,
): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, 'VALIDATION_ERROR', `Invalid ${resource} identifier`);
  return result.data;
}

function parseBody<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  body: unknown,
): T {
  const result = schema.safeParse(body);
  if (!result.success) throw validationError();
  return result.data;
}

function parsePageQuery<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  query: Record<string, string>,
  allowedKeys: ReadonlySet<string>,
): T {
  return parseStrictQuery(schema, query, allowedKeys, new Set(['page', 'pageSize']));
}

function parseStrictQuery<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  query: Record<string, string>,
  allowedKeys: ReadonlySet<string>,
  numericKeys: ReadonlySet<string> = new Set(),
): T {
  const adapted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (!allowedKeys.has(key)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
    }
    adapted[key] = numericKeys.has(key) && /^\d+$/.test(value) ? Number(value) : value;
  }
  const result = schema.safeParse(adapted);
  if (!result.success) throw validationError();
  return result.data;
}

function validationError(): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed');
}

function toTraceContext(context: AuthenticatedRequestContext): TraceContext {
  return {
    tenantId: TenantIdSchema.parse(context.session.tenantId),
    actorId: UserIdSchema.parse(context.session.userId),
    requestId: context.session.id,
  };
}
