import { IngestionJobIdSchema, ListPageQuerySchema, ProjectIdSchema, SourceIdSchema } from '@doctest-forge/contracts';
import {
  DuplicateSourceError,
  InvalidSourceUploadError,
  ProvenanceSourceNotFoundError,
  SourceAccessError,
  SourceDeletionService,
  SourceLegalHoldError,
  SourceNotFoundError,
  SourceTooLargeError,
  UnsupportedSourceTypeError,
  type SourceService,
} from '@doctest-forge/intake-evidence';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';

export class SourceController {
  constructor(private readonly options: { sourceService: SourceService; deletionService?: SourceDeletionService }) {}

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
      ...(query.page !== undefined ? { page: Number(query.page) } : {}),
      ...(query.pageSize !== undefined ? { pageSize: Number(query.pageSize) } : {}),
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

  async getJob(jobId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!IngestionJobIdSchema.safeParse(jobId).success) throw new NotFoundError('Job not found');
    return this.render(async () => ({ status: 200, body: await this.options.sourceService.getJobById(jobId, toContext(context)) }));
  }

  async delete(sourceId: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    if (!SourceIdSchema.safeParse(sourceId).success) throw new NotFoundError('Source not found');
    if (!this.options.deletionService) throw new Error('Source deletion service is unavailable');
    return this.render(async () => {
      await this.options.sourceService.authorizeDelete(sourceId, toContext(context));
      await this.options.deletionService!.delete(sourceId, toContext(context));
      return { status: 202, body: { status: 'deleted' } };
    });
  }

  private async render(work: () => Promise<ResponseLike>): Promise<ResponseLike> {
    try { return await work(); } catch (error) {
      if (error instanceof SourceAccessError) throw new ForbiddenError();
      if (error instanceof SourceNotFoundError || error instanceof ProvenanceSourceNotFoundError) throw new NotFoundError('Source not found');
      if (error instanceof SourceLegalHoldError) throw new ApiError(409, 'LEGAL_HOLD_ACTIVE', 'A source under legal hold cannot be deleted');
      if (error instanceof DuplicateSourceError) throw new ApiError(409, 'DUPLICATE_SOURCE', 'This content already exists in the project');
      if (error instanceof SourceTooLargeError) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Upload exceeds the size limit');
      if (error instanceof UnsupportedSourceTypeError) throw new ApiError(422, 'UNSUPPORTED_CONTENT', 'Content type is not supported');
      if (error instanceof InvalidSourceUploadError) throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid source upload');
      throw error;
    }
  }
}

function toContext(context: AuthenticatedRequestContext) {
  return { tenantId: context.session.tenantId, actorId: context.session.userId };
}
