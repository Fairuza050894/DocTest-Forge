import type { PoolClient } from 'pg';
import {
  RequirementIdSchema,
  RequirementStateSchema,
  TenantIdSchema,
  ProjectIdSchema,
  type Page,
  type ProjectId,
  type RequirementId,
  type RequirementState,
  type TenantId,
} from '@doctest-forge/contracts';

export interface TraceableRequirement {
  requirementId: RequirementId;
  projectId: ProjectId;
  title: string;
  state: RequirementState;
  version: number;
}

export interface RequirementTraceScope {
  tenantId: TenantId;
  projectId: ProjectId;
}

export interface ListPageQuery {
  page: number;
  pageSize: number;
}

export interface RequirementTraceReader {
  resolveMany(
    client: PoolClient,
    scope: RequirementTraceScope,
    requirementIds: readonly RequirementId[],
  ): Promise<ReadonlyMap<RequirementId, TraceableRequirement>>;
  lockForTrace(
    client: PoolClient,
    scope: RequirementTraceScope,
    requirementId: RequirementId,
  ): Promise<TraceableRequirement | null>;
  listPage(
    client: PoolClient,
    scope: RequirementTraceScope,
    query: ListPageQuery,
  ): Promise<Page<TraceableRequirement>>;
}

interface TraceRow {
  id: string;
  project_id: string;
  title: string;
  state: RequirementState;
  version: number;
}

function toTraceable(row: TraceRow): TraceableRequirement {
  return {
    requirementId: RequirementIdSchema.parse(row.id),
    projectId: ProjectIdSchema.parse(row.project_id),
    title: row.title,
    state: RequirementStateSchema.parse(row.state),
    version: row.version,
  };
}

export function createRequirementTraceReader(): RequirementTraceReader {
  return {
    async resolveMany(client, scope, requirementIds) {
      if (requirementIds.length === 0) return new Map();
      const parsedTenant = TenantIdSchema.parse(scope.tenantId);
      const parsedProject = ProjectIdSchema.parse(scope.projectId);
      const ids = requirementIds.map((id) => RequirementIdSchema.parse(id));
      const { rows } = await client.query<TraceRow>(
        `select id, project_id, title, state, version
           from requirements
          where tenant_id = $1 and project_id = $2 and id = any($3::uuid[])`,
        [parsedTenant, parsedProject, ids],
      );
      return new Map(rows.map((row) => {
        const item = toTraceable(row);
        return [item.requirementId, item];
      }));
    },
    async lockForTrace(client, scope, requirementId) {
      const parsedTenant = TenantIdSchema.parse(scope.tenantId);
      const parsedProject = ProjectIdSchema.parse(scope.projectId);
      const parsedId = RequirementIdSchema.parse(requirementId);
      const { rows } = await client.query<TraceRow>(
        `select id, project_id, title, state, version
           from requirements
          where tenant_id = $1 and project_id = $2 and id = $3
          for update`,
        [parsedTenant, parsedProject, parsedId],
      );
      return rows[0] ? toTraceable(rows[0]) : null;
    },
    async listPage(client, scope, query) {
      const parsedTenant = TenantIdSchema.parse(scope.tenantId);
      const parsedProject = ProjectIdSchema.parse(scope.projectId);
      const { rows: countRows } = await client.query<{ total: string }>(
        `select count(*)::text as total
           from requirements
          where tenant_id = $1 and project_id = $2`,
        [parsedTenant, parsedProject],
      );
      const { rows } = await client.query<TraceRow>(
        `select id, project_id, title, state, version
           from requirements
          where tenant_id = $1 and project_id = $2
          order by created_at desc, id desc
          limit $3 offset $4`,
        [parsedTenant, parsedProject, query.pageSize, (query.page - 1) * query.pageSize],
      );
      const totalItems = Number(countRows[0]!.total);
      return {
        data: rows.map(toTraceable),
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          totalItems,
          totalPages: Math.ceil(totalItems / query.pageSize),
        },
      };
    },
  };
}
