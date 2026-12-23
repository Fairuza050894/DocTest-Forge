import type { PoolClient } from 'pg';
import {
  RequirementIdSchema,
  RequirementSchema,
  type CreateRequirementInput,
  type ListRequirementsQuery,
  type Page,
  type Requirement,
  type RequirementDetail,
  type RequirementEvidence,
  type RequirementId,
  type RequirementState,
  type TenantId,
  type UserId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';

export interface RequirementContext {
  tenantId: TenantId;
  actorId: UserId;
  requestId?: string;
}

export interface RequirementCreateRecord {
  requestHash: string;
  responseBody: RequirementDetail | null;
}

export type RequirementPatch = Partial<Pick<Requirement, 'title' | 'description' | 'state'>>;

interface RequirementRow {
  id: string;
  tenant_id: string;
  project_id: string;
  title: string;
  description: string;
  state: RequirementState;
  version: number;
  created_by: string;
  updated_by: string;
  created_at: Date | string;
  updated_at: Date | string;
}

interface EvidenceRow {
  requirement_id: string;
  source_id: string;
  source_version_id: string;
  chunk_id: string;
  chunk_sha256: string;
  linked_by: string;
  linked_at: Date | string;
}

interface CreateRow {
  request_hash: string;
  response_body: RequirementDetail | null;
}

const iso = (value: Date | string): string => value instanceof Date ? value.toISOString() : new Date(value).toISOString();

function toRequirement(row: RequirementRow): Requirement {
  return RequirementSchema.parse({
    id: RequirementIdSchema.parse(row.id),
    tenantId: row.tenant_id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    state: row.state,
    version: row.version,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  });
}

function toEvidence(row: EvidenceRow): RequirementEvidence {
  return {
    requirementId: RequirementIdSchema.parse(row.requirement_id),
    sourceId: row.source_id as RequirementEvidence['sourceId'],
    sourceVersionId: row.source_version_id as RequirementEvidence['sourceVersionId'],
    chunkId: row.chunk_id as RequirementEvidence['chunkId'],
    chunkSha256: row.chunk_sha256,
    linkedBy: row.linked_by as UserId,
    linkedAt: iso(row.linked_at),
  };
}

export interface RequirementRepository {
  findById(client: PoolClient, id: RequirementId): Promise<Requirement | null>;
  lockById(client: PoolClient, id: RequirementId): Promise<Requirement | null>;
  create(client: PoolClient, projectId: string, input: CreateRequirementInput): Promise<Requirement>;
  update(client: PoolClient, id: RequirementId, expectedVersion: number, patch: RequirementPatch): Promise<Requirement | null>;
  listByProject(client: PoolClient, projectId: string, query: ListRequirementsQuery): Promise<Page<Requirement>>;
}

export interface RequirementEvidenceRepository {
  listEvidence(client: PoolClient, ids: readonly RequirementId[]): Promise<RequirementEvidence[]>;
  count(client: PoolClient, id: RequirementId): Promise<number>;
  insert(client: PoolClient, input: RequirementEvidence): Promise<boolean>;
  delete(client: PoolClient, id: RequirementId, chunkId: RequirementEvidence['chunkId']): Promise<boolean>;
}

export interface RequirementIdempotencyRepository {
  claimCreate(client: PoolClient, projectId: string, key: string, requestHash: string): Promise<boolean>;
  findCreate(client: PoolClient, projectId: string, key: string): Promise<RequirementCreateRecord | null>;
  completeCreate(client: PoolClient, projectId: string, key: string, result: RequirementDetail): Promise<void>;
}

export interface RequirementRepositories {
  transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T>;
  findById(client: PoolClient, id: RequirementId): Promise<Requirement | null>;
  lockById(client: PoolClient, id: RequirementId): Promise<Requirement | null>;
  create(client: PoolClient, projectId: string, input: CreateRequirementInput): Promise<Requirement>;
  update(client: PoolClient, id: RequirementId, expectedVersion: number, patch: RequirementPatch): Promise<Requirement | null>;
  listByProject(client: PoolClient, projectId: string, query: ListRequirementsQuery): Promise<Page<Requirement>>;
  listEvidence(client: PoolClient, ids: readonly RequirementId[]): Promise<RequirementEvidence[]>;
  countEvidence(client: PoolClient, id: RequirementId): Promise<number>;
  insertEvidence(client: PoolClient, input: RequirementEvidence): Promise<boolean>;
  deleteEvidence(client: PoolClient, id: RequirementId, chunkId: RequirementEvidence['chunkId']): Promise<boolean>;
  claimCreate(client: PoolClient, projectId: string, key: string, requestHash: string): Promise<boolean>;
  findCreate(client: PoolClient, projectId: string, key: string): Promise<RequirementCreateRecord | null>;
  completeCreate(client: PoolClient, projectId: string, key: string, result: RequirementDetail): Promise<void>;
}

export function createRequirementRepositories(context: RequirementContext): RequirementRepositories {
  const tenantId = context.tenantId;
  const actorId = context.actorId;
  const transaction = <T>(work: (client: PoolClient) => Promise<T>): Promise<T> =>
    withTenantTransaction(tenantId, work);

  const findById = async (client: PoolClient, id: RequirementId, lock = false): Promise<Requirement | null> => {
    const { rows } = await client.query<RequirementRow>(
      `select id, tenant_id, project_id, title, description, state, version,
              created_by, updated_by, created_at, updated_at
         from requirements
        where tenant_id = $1 and id = $2${lock ? ' for update' : ''}`,
      [tenantId, id],
    );
    return rows[0] ? toRequirement(rows[0]) : null;
  };

  const requirements: RequirementRepository = {
    findById: (client, id) => findById(client, id),
    lockById: (client, id) => findById(client, id, true),
    async create(client, projectId, input) {
        const { rows } = await client.query<RequirementRow>(
          `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
           values ($1, $2, $3, $4, $5, $5)
           returning id, tenant_id, project_id, title, description, state, version,
                     created_by, updated_by, created_at, updated_at`,
          [tenantId, projectId, input.title, input.description, actorId],
        );
        return toRequirement(rows[0]!);
      },
      async update(client, id, expectedVersion, patch) {
        const columns: Partial<Record<keyof RequirementPatch, string>> = {
          title: 'title', description: 'description', state: 'state',
        };
        const assignments: string[] = [];
        const values: unknown[] = [tenantId, id, expectedVersion, actorId];
        for (const key of ['title', 'description', 'state'] as const) {
          if (patch[key] !== undefined) {
            values.push(patch[key]);
            assignments.push(`${columns[key]} = $${values.length}`);
          }
        }
        if (assignments.length === 0) throw new Error('requirement update patch cannot be empty');
        const { rows } = await client.query<RequirementRow>(
          `update requirements
              set ${assignments.join(', ')}, version = version + 1, updated_by = $4, updated_at = now()
            where tenant_id = $1 and id = $2 and version = $3
            returning id, tenant_id, project_id, title, description, state, version,
                      created_by, updated_by, created_at, updated_at`,
          values,
        );
        return rows[0] ? toRequirement(rows[0]) : null;
      },
      async listByProject(client, projectId, query) {
        const values: unknown[] = [tenantId, projectId];
        const filter = query.state ? ' and state = $3' : '';
        if (query.state) values.push(query.state);
        const { rows: countRows } = await client.query<{ total: string }>(
          `select count(*)::text as total from requirements where tenant_id = $1 and project_id = $2${filter}`,
          values,
        );
        values.push(query.pageSize, (query.page - 1) * query.pageSize);
        const { rows } = await client.query<RequirementRow>(
          `select id, tenant_id, project_id, title, description, state, version,
                  created_by, updated_by, created_at, updated_at
             from requirements
            where tenant_id = $1 and project_id = $2${filter}
            order by created_at desc, id desc
            limit $${values.length - 1} offset $${values.length}`,
          values,
        );
        const totalItems = Number(countRows[0]!.total);
        return {
          data: rows.map(toRequirement),
          pagination: {
            page: query.page,
            pageSize: query.pageSize,
            totalItems,
            totalPages: Math.ceil(totalItems / query.pageSize),
          },
        };
      },
    };

  const evidence: RequirementEvidenceRepository = {
      async listEvidence(client, ids) {
        if (ids.length === 0) return [];
        const { rows } = await client.query<EvidenceRow>(
          `select requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by, linked_at
             from requirement_evidence
            where tenant_id = $1 and requirement_id = any($2::uuid[])
            order by requirement_id, linked_at, chunk_id`,
          [tenantId, ids],
        );
        return rows.map(toEvidence);
      },
      async count(client, id) {
        const { rows } = await client.query<{ total: string }>(
          'select count(*)::text as total from requirement_evidence where tenant_id = $1 and requirement_id = $2',
          [tenantId, id],
        );
        return Number(rows[0]!.total);
      },
      async insert(client, input) {
        const { rowCount } = await client.query(
          `insert into requirement_evidence
             (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
           select $1, r.project_id, r.id, $3, $4, $5, $6, $7
             from requirements r
            where r.tenant_id = $1 and r.id = $2
           on conflict (tenant_id, requirement_id, chunk_id) do nothing`,
          [tenantId, input.requirementId, input.sourceId, input.sourceVersionId, input.chunkId, input.chunkSha256, actorId],
        );
        return rowCount === 1;
      },
      async delete(client, id, chunkId) {
        const { rowCount } = await client.query(
          'delete from requirement_evidence where tenant_id = $1 and requirement_id = $2 and chunk_id = $3',
          [tenantId, id, chunkId],
        );
        return rowCount === 1;
      },
    };

  const idempotency: RequirementIdempotencyRepository = {
      async claimCreate(client, projectId, key, requestHash) {
        const { rowCount } = await client.query(
          `insert into requirement_create_idempotency
             (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
           values ($1, $2, $3, 'requirement.create', $4, $5)
           on conflict (tenant_id, project_id, actor_id, operation, idempotency_key) do nothing`,
          [tenantId, projectId, actorId, key, requestHash],
        );
        return rowCount === 1;
      },
      async findCreate(client, projectId, key) {
        const { rows } = await client.query<CreateRow>(
          `select request_hash, response_body
             from requirement_create_idempotency
            where tenant_id = $1 and project_id = $2 and actor_id = $3
              and operation = 'requirement.create' and idempotency_key = $4`,
          [tenantId, projectId, actorId, key],
        );
        return rows[0] ? { requestHash: rows[0].request_hash, responseBody: rows[0].response_body } : null;
      },
      async completeCreate(client, projectId, key, result) {
        const { rowCount } = await client.query(
          `update requirement_create_idempotency
              set requirement_id = $5, response_status = 201, response_body = $6::jsonb, completed_at = now()
            where tenant_id = $1 and project_id = $2 and actor_id = $3
              and operation = 'requirement.create' and idempotency_key = $4
              and response_body is null`,
          [tenantId, projectId, actorId, key, result.id, JSON.stringify(result)],
        );
        if (rowCount !== 1) throw new Error('requirement create claim is missing or already completed');
      },
    };

  return {
    transaction,
    ...requirements,
    listEvidence: evidence.listEvidence,
    countEvidence: evidence.count,
    insertEvidence: evidence.insert,
    deleteEvidence: evidence.delete,
    claimCreate: idempotency.claimCreate,
    findCreate: idempotency.findCreate,
    completeCreate: idempotency.completeCreate,
  };
}
