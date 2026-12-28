import {
  IngestionJobIdSchema,
  IngestionJobSchema,
  ListPageQuerySchema,
  ProjectIdSchema,
  SourceIdSchema,
  TenantIdSchema,
  UserIdSchema,
  type Project,
  type ProjectId,
  type TenantId,
  type UserId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';
import {
  DuplicateSourceError,
  InvalidSourceUploadError,
  ProvenanceSourceNotFoundError,
  SourceAccessError,
  SourceLegalHoldError,
  SourceNotFoundError,
  SourceTooLargeError,
  UnsupportedSourceTypeError,
  type SourceDeletionService,
  type SourceService,
} from '@doctest-forge/intake-evidence';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';

interface SourceProjectReader {
  getById(
    id: ProjectId,
    context: { tenantId: TenantId; actorId: UserId },
  ): Promise<Project | null>;
}

interface IngestionJobRow {
  id: string;
  tenant_id: string;
  project_id: string;
  source_version_id: string;
  state: string;
  attempts: number;
  last_error: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export class SourceController {
  constructor(
    private readonly options: {
      sourceService: SourceService;
      deletionService?: SourceDeletionService;
      projects?: SourceProjectReader;
    },
  ) {}

  async upload(projectId: string, body: unknown, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!ProjectIdSchema.safeParse(projectId).success) throw new NotFoundError('Project not found');
    return this.render(async () => ({ status: 201, body: await this.options.sourceService.fromUpload(projectId, body, toContext(context)) }));
  }

  async list(projectId: string, query: Record<string, string>, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!ProjectIdSchema.safeParse(projectId).success) throw new NotFoundError('Project not found');
    const parsed = ListPageQuerySchema.safeParse({
      ...(query.page !== undefined ? { page: /^\d+$/.test(query.page) ? Number(query.page) : query.page } : {}),
      ...(query.pageSize !== undefined ? { pageSize: /^\d+$/.test(query.pageSize) ? Number(query.pageSize) : query.pageSize } : {}),
    });
    if (!parsed.success) throw ApiError.validation(parsed.error);
    return this.render(async () => ({ status: 200, body: await this.options.sourceService.list(projectId, parsed.data, toContext(context)) }));
  }

  async chunks(sourceId: string, query: Record<string, string>, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!SourceIdSchema.safeParse(sourceId).success) throw new NotFoundError('Source not found');
    const parsed = ListPageQuerySchema.safeParse({
      ...(query.page !== undefined ? { page: /^\d+$/.test(query.page) ? Number(query.page) : query.page } : {}),
      ...(query.pageSize !== undefined ? { pageSize: /^\d+$/.test(query.pageSize) ? Number(query.pageSize) : query.pageSize } : {}),
    });
    if (!parsed.success) throw ApiError.validation(parsed.error);
    return this.render(async () => ({ status: 200, body: await this.options.sourceService.listChunks(sourceId, parsed.data, toContext(context)) }));
  }

  async verify(sourceId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!SourceIdSchema.safeParse(sourceId).success) throw new NotFoundError('Source not found');
    return this.render(async () => ({ status: 200, body: await this.options.sourceService.verify(sourceId, toContext(context)) }));
  }

  async get(sourceId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!SourceIdSchema.safeParse(sourceId).success) throw new NotFoundError('Source not found');
    return this.render(async () => ({ status: 200, body: await this.options.sourceService.getById(sourceId, toContext(context)) }));
  }

  async delete(sourceId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!SourceIdSchema.safeParse(sourceId).success) throw new NotFoundError('Source not found');
    if (!this.options.deletionService) throw new NotFoundError('Source not found');
    const scoped = toContext(context);
    return this.render(async () => {
      const source = await this.options.sourceService.getById(sourceId, scoped);
      if (this.options.projects) {
        const project = await this.options.projects.getById(source.projectId, scoped);
        if (!project) throw new NotFoundError('Source not found');
        if (!project.permissions.includes('source:delete')) throw new ForbiddenError();
      }
      await this.options.deletionService!.delete(sourceId, scoped);
      return { status: 202 };
    });
  }

  async getJob(jobId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsedJobId = IngestionJobIdSchema.safeParse(jobId);
    if (!parsedJobId.success) throw new NotFoundError('Ingestion job not found');
    const scoped = toContext(context);
    return this.render(async () => {
      const row = await withTenantTransaction(scoped.tenantId, async (client) => {
        const result = await client.query<IngestionJobRow>(
          `select id, tenant_id, project_id, source_version_id, state, attempts, last_error, created_at, updated_at
             from ingestion_jobs
            where tenant_id = $1 and id = $2`,
          [scoped.tenantId, parsedJobId.data],
        );
        return result.rows[0] ?? null;
      });
      if (!row) throw new NotFoundError('Ingestion job not found');
      if (this.options.projects) {
        const project = await this.options.projects.getById(
          ProjectIdSchema.parse(row.project_id),
          scoped,
        );
        if (!project) throw new NotFoundError('Ingestion job not found');
        if (!project.permissions.includes('job:read')) throw new ForbiddenError();
      }
      return {
        status: 200,
        body: IngestionJobSchema.parse({
          id: row.id,
          tenantId: row.tenant_id,
          projectId: row.project_id,
          sourceVersionId: row.source_version_id,
          state: row.state,
          attempts: row.attempts,
          lastError: row.last_error,
          createdAt: toIso(row.created_at),
          updatedAt: toIso(row.updated_at),
        }),
      };
    });
  }

  private async render(work: () => Promise<ResponseLike>): Promise<ResponseLike> {
    try { return await work(); } catch (error) {
      if (error instanceof SourceAccessError) throw new ForbiddenError();
      if (error instanceof SourceNotFoundError || error instanceof ProvenanceSourceNotFoundError) throw new NotFoundError('Source not found');
      if (error instanceof SourceLegalHoldError) throw new ApiError(409, 'LEGAL_HOLD_ACTIVE', 'Source is under legal hold');
      if (error instanceof DuplicateSourceError) throw new ApiError(409, 'DUPLICATE_SOURCE', 'This content already exists in the project');
      if (error instanceof SourceTooLargeError) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Upload exceeds the size limit');
      if (error instanceof UnsupportedSourceTypeError) throw new ApiError(422, 'UNSUPPORTED_CONTENT', 'Content type is not supported');
      if (error instanceof InvalidSourceUploadError) throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid source upload');
      throw error;
    }
  }
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toContext(context: AuthenticatedRequestContext) {
  return {
    tenantId: TenantIdSchema.parse(context.session.tenantId),
    actorId: UserIdSchema.parse(context.session.userId),
  };
}
