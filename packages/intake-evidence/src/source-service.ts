import { createHash, randomUUID } from 'node:crypto';
import {
  MAX_UPLOAD_BYTES,
  IngestionJobIdSchema,
  ProjectIdSchema,
  SourceContentTypeSchema,
  SourceIdSchema,
  SourceSchema,
  TenantIdSchema,
  UploadSourceRequestSchema,
  UserIdSchema,
  type Page,
  type Source,
  type Project,
  type ProjectId,
} from '@doctest-forge/contracts';
import type { AuditService } from '@doctest-forge/audit';
import { withTenantTransaction } from '@doctest-forge/database';
import type { ArtifactStorage } from '@doctest-forge/platform';
import { createDefaultParserRegistry } from './parsers/registry.js';
import { createIntakeRepositories } from './intake-repositories.js';
import { verifySourceProvenance } from './provenance-verifier.js';

export class SourceAccessError extends Error {}
export class SourceNotFoundError extends Error {}
export class DuplicateSourceError extends Error {}

export interface SourceUploadContext { tenantId: string; actorId: string }
export interface SourceUploadResult extends Source { sourceVersionId: string; jobId: string }

export interface SourceServiceOptions {
  projects: { getById(id: ProjectId, context: { tenantId: import('@doctest-forge/contracts').TenantId; actorId: import('@doctest-forge/contracts').UserId }): Promise<Project | null> };
  storage: ArtifactStorage;
  audit: Pick<AuditService, 'appendInTransaction'>;
  requestId?: string;
}

export class SourceService {
  private readonly requestId: string;
  constructor(private readonly dependencies: SourceServiceOptions) {
    this.requestId = dependencies.requestId ?? 'source-service';
  }

  private async project(projectId: string, context: SourceUploadContext, action: 'source:upload' | 'source:read' | 'source:delete' | 'job:read') {
    const actor = { tenantId: TenantIdSchema.parse(context.tenantId), userId: UserIdSchema.parse(context.actorId) };
    const project = await this.dependencies.projects.getById(ProjectIdSchema.parse(projectId), { tenantId: actor.tenantId, actorId: actor.userId });
    if (!project) throw new SourceNotFoundError();
    if (!project.permissions.includes(action)) throw new SourceAccessError();
    return { actor, project };
  }

  async fromUpload(projectIdInput: string, body: unknown, context: SourceUploadContext): Promise<SourceUploadResult> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = UploadSourceRequestSchema.safeParse(body);
    if (!parsed.success) {
      if (parsed.error.issues.some((issue) => issue.path[0] === 'contentType')) throw new UnsupportedSourceTypeError();
      throw new InvalidSourceUploadError();
    }
    const input = parsed.data;
    const { actor, project } = await this.project(projectId, context, 'source:upload');
    const encoded = input.contentBase64.replace(/[\r\n]/g, '');
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new SourceTooLargeError();
    if (bytes.length === 0 || bytes.toString('base64') !== encoded || (input.declaredSize !== undefined && input.declaredSize !== bytes.byteLength)) throw new InvalidSourceUploadError();
    const contentType = SourceContentTypeSchema.parse(input.contentType);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const registry = createDefaultParserRegistry();
    const parser = registry.resolve(contentType);

    return withTenantTransaction(actor.tenantId, async (client) => {
      // Serialize both hash deduplication and file-name version creation within a project.
      await client.query('select pg_advisory_xact_lock(hashtext($1))', [`source:${actor.tenantId}:${project.id}`]);
      const duplicate = await client.query<{ id: string }>(`select s.id from sources s join source_versions v on v.tenant_id = s.tenant_id and v.source_id = s.id where s.tenant_id = $1 and s.project_id = $2 and v.sha256 = $3 and s.deleted_at is null limit 1`, [actor.tenantId, project.id, sha256]);
      if (duplicate.rows[0]) throw new DuplicateSourceError();
      const previous = await client.query<{ id: string; file_name: string; latest_version: number }>(
        `select id, file_name, latest_version from sources where tenant_id = $1 and project_id = $2 and file_name = $3 and deleted_at is null for update`,
        [actor.tenantId, project.id, input.fileName],
      );
      const sourceId = previous.rows[0]?.id ?? SourceIdSchema.parse(randomUUID());
      const version = (previous.rows[0]?.latest_version ?? 0) + 1;
      const storageKey = `tenants/${actor.tenantId}/projects/${project.id}/sources/${sourceId}/${version}/${sha256}`;
      await this.dependencies.storage.put({ tenantId: actor.tenantId, key: storageKey, contentType, body: bytes });
      if (previous.rows[0]) {
        await client.query(`update sources set latest_version = $3, sha256 = $4, byte_size = $5, content_type = $6, status = 'processing' where tenant_id = $1 and id = $2`, [actor.tenantId, sourceId, version, sha256, bytes.byteLength, contentType]);
      } else {
        await client.query(`insert into sources (id, tenant_id, project_id, file_name, content_type, sha256, byte_size, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8)`, [sourceId, actor.tenantId, project.id, input.fileName, contentType, sha256, bytes.byteLength, actor.userId]);
      }
      const insertedVersion = await client.query<{ id: string }>(
        `insert into source_versions (tenant_id, source_id, project_id, version, sha256, byte_size, content_type, storage_key, parser_id, parser_version)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
        [actor.tenantId, sourceId, project.id, version, sha256, bytes.byteLength, contentType, storageKey, parser.id, parser.version],
      );
      const sourceVersionId = insertedVersion.rows[0]!.id;
      const job = await client.query<{ id: string }>(`insert into ingestion_jobs (tenant_id, project_id, source_version_id) values ($1,$2,$3) returning id`, [actor.tenantId, project.id, sourceVersionId]);
      const result = await client.query<Record<string, unknown>>(`select * from sources where tenant_id = $1 and id = $2`, [actor.tenantId, sourceId]);
      const source = mapSource(result.rows[0]!);
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: actor.tenantId, workspaceId: project.workspaceId, projectId: project.id,
        actorId: actor.userId, action: 'source.uploaded', targetType: 'source', targetId: sourceId,
        occurredAt: new Date().toISOString(), requestId: this.requestId,
        metadata: { sha256, byteSize: bytes.byteLength, contentType },
      });
      return { ...source, sourceVersionId, jobId: job.rows[0]!.id };
    });
  }

  async getById(sourceId: string, context: SourceUploadContext): Promise<Source> {
    const source = await createIntakeRepositories(context).sources.findById(SourceIdSchema.parse(sourceId));
    if (!source) throw new SourceNotFoundError();
    await this.project(source.projectId, context, 'source:read');
    return source;
  }

  async authorizeDelete(sourceId: string, context: SourceUploadContext): Promise<void> {
    const source = await createIntakeRepositories(context).sources.findById(SourceIdSchema.parse(sourceId));
    if (!source) throw new SourceNotFoundError();
    await this.project(source.projectId, context, 'source:delete');
  }

  async getJobById(jobIdInput: string, context: SourceUploadContext) {
    const jobId = IngestionJobIdSchema.parse(jobIdInput);
    const repositories = createIntakeRepositories(context);
    const job = await repositories.jobs.findById(jobId);
    if (!job) throw new SourceNotFoundError();
    await this.project(job.projectId, context, 'job:read');
    return job;
  }

  async listChunks(sourceId: string, query: { page: number; pageSize: number }, context: SourceUploadContext) {
    const source = await this.getById(sourceId, context);
    const repositories = createIntakeRepositories(context);
    const versions = await repositories.versions.listBySource(source.id);
    const version = versions.find((item) => item.version === source.latestVersion);
    const result = version ? await repositories.chunks.listByVersion(version.id, query) : { items: [], totalItems: 0 };
    return { data: result.items, pagination: { ...query, totalItems: result.totalItems, totalPages: Math.ceil(result.totalItems / query.pageSize) } };
  }

  async verify(sourceId: string, context: SourceUploadContext) {
    await this.getById(sourceId, context);
    return verifySourceProvenance(createIntakeRepositories(context), this.dependencies.storage, sourceId);
  }

  async list(projectId: string, query: { page: number; pageSize: number }, context: SourceUploadContext): Promise<Page<Source>> {
    const { actor } = await this.project(projectId, context, 'source:read');
    const result = await createIntakeRepositories({ tenantId: actor.tenantId, actorId: actor.userId }).sources.listByProject(projectId, query);
    return { data: result.items, pagination: { page: query.page, pageSize: query.pageSize, totalItems: result.totalItems, totalPages: Math.ceil(result.totalItems / query.pageSize) } };
  }
}

function mapSource(row: Record<string, unknown>): Source {
  return SourceSchema.parse({ id: row.id, tenantId: row.tenant_id, projectId: row.project_id, fileName: row.file_name, contentType: row.content_type, latestVersion: row.latest_version, sha256: String(row.sha256).trim(), byteSize: row.byte_size, status: row.status, legalHold: row.legal_hold, createdBy: row.created_by, createdAt: new Date(String(row.created_at)).toISOString(), deletedAt: row.deleted_at === null ? null : new Date(String(row.deleted_at)).toISOString() });
}
export class InvalidSourceUploadError extends Error {}
export class UnsupportedSourceTypeError extends Error {}
export class SourceTooLargeError extends Error {}
