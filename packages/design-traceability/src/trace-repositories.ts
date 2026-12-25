import type { PoolClient } from 'pg';
import {
  DesignArtifactIdSchema,
  DesignArtifactSchema,
  RequirementIdSchema,
  UserIdSchema,
  type DesignArtifact,
  type DesignArtifactDetail,
  type DesignArtifactId,
  type DesignArtifactKind,
  type DesignArtifactState,
  type ListDesignArtifactsQuery,
  type Page,
  type ProjectId,
  type RequirementId,
  type TenantId,
  type UserId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';

export interface TraceContext {
  tenantId: TenantId;
  actorId: UserId;
  requestId?: string;
}

export interface ArtifactRequirementLinkRecord {
  artifactId: DesignArtifactId;
  requirementId: RequirementId;
  linkedRequirementVersion: number;
  linkedBy: UserId;
  linkedAt: string;
}

export interface InsertArtifactLinkInput {
  artifactId: DesignArtifactId;
  projectId: ProjectId;
  requirementId: RequirementId;
  linkedRequirementVersion: number;
}

export interface ArtifactCreateRecord {
  requestHash: string;
  responseBody: DesignArtifactDetail | null;
}

export type ArtifactPatch = Partial<Pick<DesignArtifact, 'title' | 'body' | 'state'>>;

interface ArtifactRow {
  id: string;
  tenant_id: string;
  project_id: string;
  kind: DesignArtifactKind;
  title: string;
  body: string;
  state: DesignArtifactState;
  version: number;
  created_by: string;
  updated_by: string;
  created_at: Date | string;
  updated_at: Date | string;
}

interface LinkRow {
  artifact_id: string;
  requirement_id: string;
  linked_requirement_version: number;
  linked_by: string;
  linked_at: Date | string;
}

interface CreateRow {
  request_hash: string;
  response_body: DesignArtifactDetail | null;
}

const iso = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : new Date(value).toISOString();

function toArtifact(row: ArtifactRow): DesignArtifact {
  return DesignArtifactSchema.parse({
    id: DesignArtifactIdSchema.parse(row.id),
    tenantId: row.tenant_id,
    projectId: row.project_id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    state: row.state,
    version: row.version,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  });
}

function toLink(row: LinkRow): ArtifactRequirementLinkRecord {
  return {
    artifactId: DesignArtifactIdSchema.parse(row.artifact_id),
    requirementId: RequirementIdSchema.parse(row.requirement_id),
    linkedRequirementVersion: row.linked_requirement_version,
    linkedBy: UserIdSchema.parse(row.linked_by),
    linkedAt: iso(row.linked_at),
  };
}

export interface TraceRepositories {
  transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T>;
  findArtifactById(client: PoolClient, id: DesignArtifactId): Promise<DesignArtifact | null>;
  lockArtifactById(client: PoolClient, id: DesignArtifactId): Promise<DesignArtifact | null>;
  listArtifactsByIds(
    client: PoolClient,
    ids: readonly DesignArtifactId[],
  ): Promise<DesignArtifact[]>;
  createArtifact(
    client: PoolClient,
    projectId: ProjectId,
    input: Pick<DesignArtifact, 'kind' | 'title' | 'body'>,
  ): Promise<DesignArtifact>;
  updateArtifact(
    client: PoolClient,
    id: DesignArtifactId,
    expectedVersion: number,
    patch: ArtifactPatch,
  ): Promise<DesignArtifact | null>;
  listArtifactsByProject(
    client: PoolClient,
    projectId: ProjectId,
    query: ListDesignArtifactsQuery,
  ): Promise<Page<DesignArtifact>>;
  listArtifactLinks(
    client: PoolClient,
    artifactId: DesignArtifactId,
  ): Promise<ArtifactRequirementLinkRecord[]>;
  listArtifactLinksForArtifacts(
    client: PoolClient,
    ids: readonly DesignArtifactId[],
  ): Promise<ArtifactRequirementLinkRecord[]>;
  countArtifactLinks(client: PoolClient, artifactId: DesignArtifactId): Promise<number>;
  countRequirementLinks(client: PoolClient, requirementId: RequirementId): Promise<number>;
  insertArtifactLink(client: PoolClient, input: InsertArtifactLinkInput): Promise<boolean>;
  refreshArtifactLink(
    client: PoolClient,
    artifactId: DesignArtifactId,
    requirementId: RequirementId,
    nextRequirementVersion: number,
  ): Promise<boolean>;
  deleteArtifactLink(
    client: PoolClient,
    artifactId: DesignArtifactId,
    requirementId: RequirementId,
  ): Promise<boolean>;
  listLinksForRequirements(
    client: PoolClient,
    requirementIds: readonly RequirementId[],
  ): Promise<ArtifactRequirementLinkRecord[]>;
  claimCreate(
    client: PoolClient,
    projectId: ProjectId,
    key: string,
    requestHash: string,
  ): Promise<'claimed' | 'existing'>;
  findCreate(client: PoolClient, projectId: ProjectId, key: string): Promise<ArtifactCreateRecord | null>;
  completeCreate(
    client: PoolClient,
    projectId: ProjectId,
    key: string,
    result: DesignArtifactDetail,
  ): Promise<void>;
}

const ARTIFACT_COLUMNS = `id, tenant_id, project_id, kind, title, body, state, version,
  created_by, updated_by, created_at, updated_at`;

export function createTraceRepositories(context: TraceContext): TraceRepositories {
  const tenantId = context.tenantId;
  const actorId = context.actorId;
  const transaction = <T>(work: (client: PoolClient) => Promise<T>): Promise<T> =>
    withTenantTransaction(tenantId, work);

  const findArtifact = async (
    client: PoolClient,
    id: DesignArtifactId,
    lock = false,
  ): Promise<DesignArtifact | null> => {
    const { rows } = await client.query<ArtifactRow>(
      `select ${ARTIFACT_COLUMNS}
         from design_artifacts
        where tenant_id = $1 and id = $2${lock ? ' for update' : ''}`,
      [tenantId, id],
    );
    return rows[0] ? toArtifact(rows[0]) : null;
  };

  return {
    transaction,
    findArtifactById: (client, id) => findArtifact(client, id),
    lockArtifactById: (client, id) => findArtifact(client, id, true),
    async listArtifactsByIds(client, ids) {
      if (ids.length === 0) return [];
      const { rows } = await client.query<ArtifactRow>(
        `select ${ARTIFACT_COLUMNS}
           from design_artifacts
          where tenant_id = $1 and id = any($2::uuid[])
          order by id`,
        [tenantId, ids],
      );
      return rows.map(toArtifact);
    },
    async createArtifact(client, projectId, input) {
      const { rows } = await client.query<ArtifactRow>(
        `insert into design_artifacts
           (tenant_id, project_id, kind, title, body, created_by, updated_by)
         values ($1, $2, $3, $4, $5, $6, $6)
         returning ${ARTIFACT_COLUMNS}`,
        [tenantId, projectId, input.kind, input.title, input.body, actorId],
      );
      return toArtifact(rows[0]!);
    },
    async updateArtifact(client, id, expectedVersion, patch) {
      const columns: Record<keyof ArtifactPatch, string> = {
        title: 'title',
        body: 'body',
        state: 'state',
      };
      const assignments: string[] = [];
      const values: unknown[] = [tenantId, id, expectedVersion, actorId];
      for (const key of ['title', 'body', 'state'] as const) {
        if (patch[key] !== undefined) {
          values.push(patch[key]);
          assignments.push(`${columns[key]} = $${values.length}`);
        }
      }
      if (assignments.length === 0) throw new Error('artifact update patch cannot be empty');
      const { rows } = await client.query<ArtifactRow>(
        `update design_artifacts
            set ${assignments.join(', ')}, version = version + 1,
                updated_by = $4, updated_at = now()
          where tenant_id = $1 and id = $2 and version = $3
          returning ${ARTIFACT_COLUMNS}`,
        values,
      );
      return rows[0] ? toArtifact(rows[0]) : null;
    },
    async listArtifactsByProject(client, projectId, query) {
      const values: unknown[] = [tenantId, projectId];
      const filters: string[] = [];
      if (query.kind) {
        values.push(query.kind);
        filters.push(`and kind = $${values.length}`);
      }
      if (query.state) {
        values.push(query.state);
        filters.push(`and state = $${values.length}`);
      }
      const filter = filters.length > 0 ? ` ${filters.join(' ')}` : '';
      const { rows: countRows } = await client.query<{ total: string }>(
        `select count(*)::text as total
           from design_artifacts
          where tenant_id = $1 and project_id = $2${filter}`,
        values,
      );
      values.push(query.pageSize, (query.page - 1) * query.pageSize);
      const { rows } = await client.query<ArtifactRow>(
        `select ${ARTIFACT_COLUMNS}
           from design_artifacts
          where tenant_id = $1 and project_id = $2${filter}
          order by created_at desc, id desc
          limit $${values.length - 1} offset $${values.length}`,
        values,
      );
      const totalItems = Number(countRows[0]!.total);
      return {
        data: rows.map(toArtifact),
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          totalItems,
          totalPages: Math.ceil(totalItems / query.pageSize),
        },
      };
    },
    async listArtifactLinks(client, artifactId) {
      const { rows } = await client.query<LinkRow>(
        `select artifact_id, requirement_id, linked_requirement_version, linked_by, linked_at
           from design_artifact_requirements
          where tenant_id = $1 and artifact_id = $2
          order by linked_at, requirement_id`,
        [tenantId, artifactId],
      );
      return rows.map(toLink);
    },
    async listArtifactLinksForArtifacts(client, ids) {
      if (ids.length === 0) return [];
      const { rows } = await client.query<LinkRow>(
        `select artifact_id, requirement_id, linked_requirement_version, linked_by, linked_at
           from design_artifact_requirements
          where tenant_id = $1 and artifact_id = any($2::uuid[])
          order by artifact_id, linked_at, requirement_id`,
        [tenantId, ids],
      );
      return rows.map(toLink);
    },
    async countArtifactLinks(client, artifactId) {
      const { rows } = await client.query<{ total: string }>(
        `select count(*)::text as total
           from design_artifact_requirements
          where tenant_id = $1 and artifact_id = $2`,
        [tenantId, artifactId],
      );
      return Number(rows[0]!.total);
    },
    async countRequirementLinks(client, requirementId) {
      const { rows } = await client.query<{ total: string }>(
        `select count(*)::text as total
           from design_artifact_requirements
          where tenant_id = $1 and requirement_id = $2`,
        [tenantId, requirementId],
      );
      return Number(rows[0]!.total);
    },
    async insertArtifactLink(client, input) {
      const { rowCount } = await client.query(
        `insert into design_artifact_requirements
           (tenant_id, project_id, artifact_id, requirement_id,
            linked_requirement_version, linked_by)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (tenant_id, artifact_id, requirement_id) do nothing`,
        [
          tenantId,
          input.projectId,
          input.artifactId,
          input.requirementId,
          input.linkedRequirementVersion,
          actorId,
        ],
      );
      return rowCount === 1;
    },
    async refreshArtifactLink(client, artifactId, requirementId, nextRequirementVersion) {
      const { rowCount } = await client.query(
        `update design_artifact_requirements
            set linked_requirement_version = $4, linked_by = $5, linked_at = now()
          where tenant_id = $1 and artifact_id = $2 and requirement_id = $3`,
        [tenantId, artifactId, requirementId, nextRequirementVersion, actorId],
      );
      return rowCount === 1;
    },
    async deleteArtifactLink(client, artifactId, requirementId) {
      const { rowCount } = await client.query(
        `delete from design_artifact_requirements
          where tenant_id = $1 and artifact_id = $2 and requirement_id = $3`,
        [tenantId, artifactId, requirementId],
      );
      return rowCount === 1;
    },
    async listLinksForRequirements(client, requirementIds) {
      if (requirementIds.length === 0) return [];
      const { rows } = await client.query<LinkRow>(
        `select artifact_id, requirement_id, linked_requirement_version, linked_by, linked_at
           from design_artifact_requirements
          where tenant_id = $1 and requirement_id = any($2::uuid[])
          order by requirement_id, linked_at, artifact_id`,
        [tenantId, requirementIds],
      );
      return rows.map(toLink);
    },
    async claimCreate(client, projectId, key, requestHash) {
      const { rowCount } = await client.query(
        `insert into design_artifact_create_idempotency
           (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
         values ($1, $2, $3, 'design_artifact.create', $4, $5)
         on conflict (tenant_id, project_id, actor_id, operation, idempotency_key) do nothing`,
        [tenantId, projectId, actorId, key, requestHash],
      );
      return rowCount === 1 ? 'claimed' : 'existing';
    },
    async findCreate(client, projectId, key) {
      const { rows } = await client.query<CreateRow>(
        `select request_hash, response_body
           from design_artifact_create_idempotency
          where tenant_id = $1 and project_id = $2 and actor_id = $3
            and operation = 'design_artifact.create' and idempotency_key = $4`,
        [tenantId, projectId, actorId, key],
      );
      return rows[0]
        ? { requestHash: rows[0].request_hash, responseBody: rows[0].response_body }
        : null;
    },
    async completeCreate(client, projectId, key, result) {
      const { rowCount } = await client.query(
        `update design_artifact_create_idempotency
            set artifact_id = $5, response_status = 201,
                response_body = $6::jsonb, completed_at = now()
          where tenant_id = $1 and project_id = $2 and actor_id = $3
            and operation = 'design_artifact.create' and idempotency_key = $4
            and response_body is null`,
        [tenantId, projectId, actorId, key, result.id, JSON.stringify(result)],
      );
      if (rowCount !== 1) {
        throw new Error('design artifact create claim is missing or already completed');
      }
    },
  };
}
