import type { PoolClient } from 'pg';
import { createHash } from 'node:crypto';
import {
  AuditEventInputSchema,
  IngestionJobIdSchema,
  ProjectIdSchema,
  SourceChunkIdSchema,
  SourceIdSchema,
  SourceVersionIdSchema,
  TenantIdSchema,
  WorkspaceIdSchema,
  UserIdSchema,
  type IngestionJob,
  type IngestionJobState,
  type Source,
  type SourceChunk,
  type SourceContentType,
  type SourceStatus,
  type SourceVersionId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';
import type { AuditEventInput } from '@doctest-forge/contracts';

export interface IntakeContext {
  tenantId: string;
  actorId: string;
  projectId?: string;
}

export interface PageQuery {
  page: number;
  pageSize: number;
}

export interface Paged<T> {
  items: T[];
  totalItems: number;
}

export interface CreateSourceInput {
  projectId: string;
  fileName: string;
  contentType: SourceContentType;
  sha256: string;
  byteSize: number;
  createdBy: string;
}

export interface CreateVersionInput {
  sourceId: string;
  projectId: string;
  version: number;
  sha256: string;
  byteSize: number;
  contentType: SourceContentType;
  storageKey: string;
  parserId: string;
  parserVersion: string;
}

export interface ChunkDraftRow {
  ordinal: number;
  text: string;
  sha256: string;
  byteStart: number;
  byteEnd: number;
  charStart: number;
  charEnd: number;
}

export interface EvidenceLinkDraftRow {
  chunkId: string | null;
  kind: 'source-hash' | 'chunk-hash' | 'offset-map';
  digest: string;
}

export interface EnqueueJobInput {
  projectId: string;
  sourceVersionId: string;
}

interface SourceRow {
  id: string;
  tenant_id: string;
  project_id: string;
  file_name: string;
  content_type: SourceContentType;
  latest_version: number;
  sha256: string;
  byte_size: number;
  status: SourceStatus;
  legal_hold: boolean;
  created_by: string;
  created_at: Date | string;
  deleted_at: Date | string | null;
}

export interface SourceVersionRecord {
  id: string;
  tenant_id: string;
  source_id: string;
  project_id: string;
  workspace_id: string;
  version: number;
  sha256: string;
  byte_size: number;
  content_type: SourceContentType;
  storage_key: string;
  parser_id: string;
  parser_version: string;
  created_at: Date | string;
}
type SourceVersionRow = SourceVersionRecord;

interface ChunkRow {
  id: string;
  tenant_id: string;
  source_id: string;
  source_version_id: string;
  ordinal: number;
  text: string;
  sha256: string;
  byte_start: number;
  byte_end: number;
  char_start: number;
  char_end: number;
}

interface JobRow {
  id: string;
  tenant_id: string;
  project_id: string;
  source_version_id: string;
  state: IngestionJobState;
  attempts: number;
  last_error: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

const iso = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : new Date(value).toISOString();

const toSource = (row: SourceRow): Source => ({
  id: SourceIdSchema.parse(row.id),
  tenantId: TenantIdSchema.parse(row.tenant_id),
  projectId: ProjectIdSchema.parse(row.project_id),
  fileName: row.file_name,
  contentType: row.content_type,
  latestVersion: row.latest_version,
  sha256: row.sha256,
  byteSize: row.byte_size,
  status: row.status,
  legalHold: row.legal_hold,
  createdBy: UserIdSchema.parse(row.created_by),
  createdAt: iso(row.created_at),
  deletedAt: row.deleted_at === null ? null : iso(row.deleted_at),
});

const toChunk = (row: ChunkRow): SourceChunk => ({
  id: SourceChunkIdSchema.parse(row.id),
  tenantId: TenantIdSchema.parse(row.tenant_id),
  sourceId: SourceIdSchema.parse(row.source_id),
  sourceVersionId: SourceVersionIdSchema.parse(row.source_version_id),
  ordinal: row.ordinal,
  text: row.text,
  sha256: row.sha256,
  byteStart: row.byte_start,
  byteEnd: row.byte_end,
  charStart: row.char_start,
  charEnd: row.char_end,
});

const toJob = (row: JobRow): IngestionJob => ({
  id: IngestionJobIdSchema.parse(row.id),
  tenantId: TenantIdSchema.parse(row.tenant_id),
  projectId: ProjectIdSchema.parse(row.project_id),
  sourceVersionId: SourceVersionIdSchema.parse(row.source_version_id),
  state: row.state,
  attempts: row.attempts,
  lastError: row.last_error,
  createdAt: iso(row.created_at),
  updatedAt: iso(row.updated_at),
});

export interface SourceRepository {
  create(input: CreateSourceInput): Promise<Source>;
  findById(id: string): Promise<Source | null>;
  findByIdForUpdate(client: PoolClient, id: string): Promise<Source | null>;
  listByProject(
    projectId: string,
    query: PageQuery,
  ): Promise<Paged<Source>>;
  setStatus(id: string, status: SourceStatus): Promise<void>;
  setLegalHold(id: string, held: boolean): Promise<void>;
  markDeleted(id: string): Promise<void>;
  deleteById(client: PoolClient, id: string): Promise<boolean>;
}

export interface VersionRepository {
  create(input: CreateVersionInput): Promise<{ id: SourceVersionId; storageKey: string }>;
  findById(id: string): Promise<SourceVersionRow | null>;
  listBySource(sourceId: string): Promise<SourceVersionRow[]>;
}

export interface ChunkRepository {
  createMany(sourceVersionId: string, sourceId: string, drafts: readonly ChunkDraftRow[]): Promise<SourceChunk[]>;
  listByVersion(sourceVersionId: string, query: PageQuery): Promise<Paged<SourceChunk>>;
  countByVersion(sourceVersionId: string): Promise<number>;
  deleteByVersion(client: PoolClient, sourceVersionId: string): Promise<number>;
}

export interface EvidenceRepository {
  createMany(sourceVersionId: string, drafts: readonly EvidenceLinkDraftRow[]): Promise<void>;
  listByVersion(sourceVersionId: string): Promise<{ id: string; chunkId: string | null; kind: string; digest: string }[]>;
}

export interface JobRepository {
  enqueue(input: EnqueueJobInput): Promise<IngestionJob>;
  findById(id: string): Promise<IngestionJob | null>;
  listByProject(projectId: string, query: PageQuery): Promise<Paged<IngestionJob>>;
}

export interface IntakeRepositories {
  ingestion: {
    complete(jobId: string, sourceId: string, sourceVersionId: string, drafts: readonly ChunkDraftRow[], audit: { appendInTransaction(client: PoolClient, input: AuditEventInput): Promise<unknown>; event: AuditEventInput }): Promise<number>;
    fail(jobId: string, errorCode: string, audit: { appendInTransaction(client: PoolClient, input: AuditEventInput): Promise<unknown>; event: AuditEventInput }, terminal?: boolean): Promise<void>;
  };
  sources: SourceRepository;
  versions: VersionRepository;
  chunks: ChunkRepository;
  evidence: EvidenceRepository;
  jobs: JobRepository;
  transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T>;
}

const pageMeta = (query: PageQuery) => ({
  limit: query.pageSize,
  offset: (query.page - 1) * query.pageSize,
});

/**
 * Tenant-scoped intake repositories. Every statement runs inside a transaction
 * where app.tenant_id is set, and every predicate repeats the tenant, so RLS
 * and the repository agree.
 */
export function createIntakeRepositories(input: IntakeContext): IntakeRepositories {
  const tenantId = TenantIdSchema.parse(input.tenantId);

  const inScope = <T>(work: (client: PoolClient) => Promise<T>): Promise<T> =>
    withTenantTransaction(tenantId, work);

  const sources: SourceRepository = {
    create: (createInput) =>
      inScope(async (client) => {
        const { rows } = await client.query<SourceRow>(
          `insert into sources
             (tenant_id, project_id, file_name, content_type, sha256, byte_size, created_by)
           values ($1, $2, $3, $4, $5, $6, $7)
           returning *`,
          [
            tenantId,
            ProjectIdSchema.parse(createInput.projectId),
            createInput.fileName,
            createInput.contentType,
            createInput.sha256,
            createInput.byteSize,
            UserIdSchema.parse(createInput.createdBy),
          ],
        );
        return toSource(rows[0]!);
      }),
    findById: (id) =>
      inScope(async (client) => {
        const { rows } = await client.query<SourceRow>(
          `select * from sources where tenant_id = $1 and id = $2 and deleted_at is null`,
          [tenantId, SourceIdSchema.parse(id)],
        );
        return rows[0] ? toSource(rows[0]) : null;
      }),
    findByIdForUpdate: async (client, id) => {
      const { rows } = await client.query<SourceRow>(
        `select * from sources where tenant_id = $1 and id = $2 for update`,
        [tenantId, SourceIdSchema.parse(id)],
      );
      return rows[0] ? toSource(rows[0]) : null;
    },
    listByProject: (projectId, query) =>
      inScope(async (client) => {
        const { limit, offset } = pageMeta(query);
        const { rows } = await client.query<SourceRow>(
          `select * from sources
            where tenant_id = $1 and project_id = $2 and deleted_at is null
            order by created_at desc, id
            limit $3 offset $4`,
          [tenantId, ProjectIdSchema.parse(projectId), limit, offset],
        );
        const count = await client.query<{ count: string }>(
          `select count(*)::text as count from sources
            where tenant_id = $1 and project_id = $2 and deleted_at is null`,
          [tenantId, ProjectIdSchema.parse(projectId)],
        );
        return { items: rows.map(toSource), totalItems: Number(count.rows[0]!.count) };
      }),
    setStatus: (id, status) =>
      inScope(async (client) => {
        await client.query(
          `update sources set status = $3 where tenant_id = $1 and id = $2`,
          [tenantId, SourceIdSchema.parse(id), status],
        );
      }),
    setLegalHold: (id, held) =>
      inScope(async (client) => {
        await client.query(
          `update sources set legal_hold = $3 where tenant_id = $1 and id = $2`,
          [tenantId, SourceIdSchema.parse(id), held],
        );
      }),
    markDeleted: (id) =>
      inScope(async (client) => {
        await client.query(
          `update sources set status = 'deleted', deleted_at = now() where tenant_id = $1 and id = $2`,
          [tenantId, SourceIdSchema.parse(id)],
        );
      }),
    deleteById: async (client, id) => {
      const result = await client.query(
        `delete from sources where tenant_id = $1 and id = $2`,
        [tenantId, SourceIdSchema.parse(id)],
      );
      return (result.rowCount ?? 0) > 0;
    },
  };

  const versions: VersionRepository = {
    create: (createInput) =>
      inScope(async (client) => {
        const { rows } = await client.query<SourceVersionRow>(
          `insert into source_versions
             (tenant_id, source_id, project_id, version, sha256, byte_size, content_type,
              storage_key, parser_id, parser_version)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           returning *`,
          [
            tenantId,
            SourceIdSchema.parse(createInput.sourceId),
            ProjectIdSchema.parse(createInput.projectId),
            createInput.version,
            createInput.sha256,
            createInput.byteSize,
            createInput.contentType,
            createInput.storageKey,
            createInput.parserId,
            createInput.parserVersion,
          ],
        );
        const row = rows[0]!;
        return { id: SourceVersionIdSchema.parse(row.id), storageKey: row.storage_key };
      }),
    findById: (id) =>
      inScope(async (client) => {
        const { rows } = await client.query<SourceVersionRow>(
          `select sv.*, p.workspace_id from source_versions sv
           join projects p on p.tenant_id = sv.tenant_id and p.id = sv.project_id
           where sv.tenant_id = $1 and sv.id = $2`,
          [tenantId, SourceVersionIdSchema.parse(id)],
        );
        return rows[0] ?? null;
      }),
    listBySource: (sourceId) =>
      inScope(async (client) => {
        const { rows } = await client.query<SourceVersionRow>(
          `select * from source_versions where tenant_id = $1 and source_id = $2 order by version`,
          [tenantId, SourceIdSchema.parse(sourceId)],
        );
        return rows;
      }),
  };

  const chunks: ChunkRepository = {
    createMany: (sourceVersionId, sourceId, drafts) =>
      inScope(async (client) => {
        const created: SourceChunk[] = [];
        for (const draft of drafts) {
          const { rows } = await client.query<ChunkRow>(
            `insert into source_chunks
               (tenant_id, source_id, source_version_id, ordinal, text, sha256,
                byte_start, byte_end, char_start, char_end)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             returning *`,
            [
              tenantId,
              SourceIdSchema.parse(sourceId),
              SourceVersionIdSchema.parse(sourceVersionId),
              draft.ordinal,
              draft.text,
              draft.sha256,
              draft.byteStart,
              draft.byteEnd,
              draft.charStart,
              draft.charEnd,
            ],
          );
          created.push(toChunk(rows[0]!));
        }
        return created;
      }),
    listByVersion: (sourceVersionId, query) =>
      inScope(async (client) => {
        const { limit, offset } = pageMeta(query);
        const { rows } = await client.query<ChunkRow>(
          `select * from source_chunks
            where tenant_id = $1 and source_version_id = $2
            order by ordinal
            limit $3 offset $4`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId), limit, offset],
        );
        const count = await client.query<{ count: string }>(
          `select count(*)::text as count from source_chunks
            where tenant_id = $1 and source_version_id = $2`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
        );
        return { items: rows.map(toChunk), totalItems: Number(count.rows[0]!.count) };
      }),
    countByVersion: (sourceVersionId) =>
      inScope(async (client) => {
        const { rows } = await client.query<{ count: string }>(
          `select count(*)::text as count from source_chunks
            where tenant_id = $1 and source_version_id = $2`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
        );
        return Number(rows[0]!.count);
      }),
    deleteByVersion: async (client, sourceVersionId) => {
      const result = await client.query(
        `delete from source_chunks where tenant_id = $1 and source_version_id = $2`,
        [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
      );
      return result.rowCount ?? 0;
    },
  };

  const evidence: EvidenceRepository = {
    createMany: (sourceVersionId, drafts) =>
      inScope(async (client) => {
        for (const draft of drafts) {
          await client.query(
            `insert into evidence_links (tenant_id, source_version_id, chunk_id, kind, digest)
             values ($1, $2, $3, $4, $5)`,
            [
              tenantId,
              SourceVersionIdSchema.parse(sourceVersionId),
              draft.chunkId === null ? null : SourceChunkIdSchema.parse(draft.chunkId),
              draft.kind,
              draft.digest,
            ],
          );
        }
      }),
    listByVersion: (sourceVersionId) =>
      inScope(async (client) => {
        const { rows } = await client.query<{ id: string; chunk_id: string | null; kind: string; digest: string }>(
          `select id, chunk_id, kind, digest from evidence_links
            where tenant_id = $1 and source_version_id = $2 order by created_at, id`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
        );
        return rows.map((row) => ({ id: row.id, chunkId: row.chunk_id, kind: row.kind, digest: row.digest }));
      }),
  };

  const jobs: JobRepository = {
    enqueue: (enqueueInput) =>
      inScope(async (client) => {
        const { rows } = await client.query<JobRow>(
          `insert into ingestion_jobs (tenant_id, project_id, source_version_id)
           values ($1, $2, $3)
           returning *`,
          [
            tenantId,
            ProjectIdSchema.parse(enqueueInput.projectId),
            SourceVersionIdSchema.parse(enqueueInput.sourceVersionId),
          ],
        );
        return toJob(rows[0]!);
      }),
    findById: (id) =>
      inScope(async (client) => {
        const { rows } = await client.query<JobRow>(
          `select * from ingestion_jobs where tenant_id = $1 and id = $2`,
          [tenantId, IngestionJobIdSchema.parse(id)],
        );
        return rows[0] ? toJob(rows[0]) : null;
      }),
    listByProject: (projectId, query) =>
      inScope(async (client) => {
        const { limit, offset } = pageMeta(query);
        const { rows } = await client.query<JobRow>(
          `select * from ingestion_jobs
            where tenant_id = $1 and project_id = $2
            order by created_at desc, id
            limit $3 offset $4`,
          [tenantId, ProjectIdSchema.parse(projectId), limit, offset],
        );
        const count = await client.query<{ count: string }>(
          `select count(*)::text as count from ingestion_jobs where tenant_id = $1 and project_id = $2`,
          [tenantId, ProjectIdSchema.parse(projectId)],
        );
        return { items: rows.map(toJob), totalItems: Number(count.rows[0]!.count) };
      }),
  };

  const ingestion: IntakeRepositories['ingestion'] = {
    complete: (jobId, sourceId, sourceVersionId, drafts, audit) =>
      inScope(async (client) => {
        const locked = await client.query<{ id: string; state: string; project_id: string; source_version_id: string }>(
          `select id, state, project_id, source_version_id from ingestion_jobs where tenant_id = $1 and id = $2 for update`,
          [tenantId, IngestionJobIdSchema.parse(jobId)],
        );
        const job = locked.rows[0];
        if (job?.state !== 'running') throw new Error('ingestion job is not running');
        const versionScope = await client.query<{ project_id: string }>(
          `select project_id from source_versions where tenant_id = $1 and id = $2 and source_id = $3`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId), SourceIdSchema.parse(sourceId)],
        );
        if (job.project_id !== versionScope.rows[0]?.project_id || job.source_version_id !== SourceVersionIdSchema.parse(sourceVersionId)) {
          throw new Error('ingestion job source scope does not match');
        }
        for (const draft of drafts) {
          await client.query(
            `insert into source_chunks
               (tenant_id, source_id, source_version_id, ordinal, text, sha256,
                byte_start, byte_end, char_start, char_end)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [tenantId, SourceIdSchema.parse(sourceId), SourceVersionIdSchema.parse(sourceVersionId), draft.ordinal,
              draft.text, draft.sha256, draft.byteStart, draft.byteEnd, draft.charStart, draft.charEnd],
          );
        }
        await client.query(
          `insert into evidence_links (tenant_id, source_version_id, chunk_id, kind, digest)
           select tenant_id, source_version_id, id, 'chunk-hash', sha256 from source_chunks
           where tenant_id = $1 and source_version_id = $2`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
        );
        const version = await client.query<{ sha256: string }>(
          `select sha256 from source_versions where tenant_id = $1 and id = $2`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId)],
        );
        await client.query(
          `insert into evidence_links (tenant_id, source_version_id, chunk_id, kind, digest)
           values ($1,$2,null,'source-hash',$3), ($1,$2,null,'offset-map',$4)`,
          [tenantId, SourceVersionIdSchema.parse(sourceVersionId), version.rows[0]!.sha256,
            createHash('sha256').update(JSON.stringify(drafts.map(({ ordinal, charStart, charEnd, byteStart, byteEnd }) => ({ ordinal, charStart, charEnd, byteStart, byteEnd })))).digest('hex')],
        );
        await client.query(
          `update ingestion_jobs set state = 'succeeded', lease_owner = null, lease_expires_at = null,
             last_error = null, updated_at = now() where tenant_id = $1 and id = $2`,
          [tenantId, IngestionJobIdSchema.parse(jobId)],
        );
        await client.query(
          `update sources set status = 'ready' where tenant_id = $1 and id = $2`,
          [tenantId, SourceIdSchema.parse(sourceId)],
        );
        await audit.appendInTransaction(client, audit.event);
        return drafts.length;
      }),
    fail: (jobId, errorCode, audit, terminal = true) =>
      inScope(async (client) => {
        const failed = await client.query<{ state: string; project_id: string; source_id: string; workspace_id: string }>(
          terminal
            ? `update ingestion_jobs j set state = 'failed', lease_owner = null, lease_expires_at = null,
                 last_error = $3, updated_at = now()
               from source_versions v join projects p on p.tenant_id = v.tenant_id and p.id = v.project_id
               where j.tenant_id = $1 and j.id = $2 and j.state in ('queued', 'running')
                 and v.tenant_id = j.tenant_id and v.id = j.source_version_id
               returning j.project_id, v.source_id, p.workspace_id`
            : `update ingestion_jobs j set last_error = $3, updated_at = now()
               from source_versions v join projects p on p.tenant_id = v.tenant_id and p.id = v.project_id
               where j.tenant_id = $1 and j.id = $2 and j.state = 'running'
                 and v.tenant_id = j.tenant_id and v.id = j.source_version_id
               returning j.project_id, v.source_id, p.workspace_id`,
          [tenantId, IngestionJobIdSchema.parse(jobId), errorCode.slice(0, 500)],
        );
        if (!failed.rows[0]) return;
        if (terminal) await client.query(
          `update sources set status = 'failed' where tenant_id = $1 and id = $2`,
          [tenantId, failed.rows[0].source_id],
        );
        await audit.appendInTransaction(client, AuditEventInputSchema.parse({
          ...audit.event,
          tenantId: TenantIdSchema.parse(tenantId),
          projectId: ProjectIdSchema.parse(failed.rows[0].project_id),
          workspaceId: WorkspaceIdSchema.parse(failed.rows[0].workspace_id),
          actorId: UserIdSchema.parse(audit.event.actorId),
          targetId: failed.rows[0].source_id,
        }));
      }),
  };

  return {
    sources,
    versions,
    chunks,
    evidence,
    jobs,
    ingestion,
    transaction: (work) => inScope(work),
  };
}
