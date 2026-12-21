import type { PoolClient } from 'pg';
import {
  AuditEventRecordSchema,
  CreateProjectInputSchema,
  type AuditEventId,
  type AuditEventRecord,
  type CreateProjectInput,
  type Page,
  type ProjectId,
  type TenantId,
  type UserId,
  type WorkspaceId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from './client.js';
import { parseTenantContext, type TenantContext } from './tenant-context.js';

type Timestamp = Date | string;

interface TenantRow {
  id: string;
  slug: string;
  name: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

interface WorkspaceRow {
  id: string;
  tenant_id: string;
  slug: string;
  name: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

interface ProjectRow {
  id: string;
  tenant_id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

interface MembershipRow {
  id: string;
  tenant_id: string;
  user_id: string;
  role_id: string;
  workspace_id: string | null;
  project_id: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

interface RoleRow {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  created_at: Timestamp;
}

interface PermissionRow {
  id: string;
  name: string;
  description: string;
  created_at: Timestamp;
}

interface SessionRow {
  id: string;
  tenant_id: string;
  user_id: string;
  expires_at: Timestamp;
  revoked_at: Timestamp | null;
  created_at: Timestamp;
  last_seen_at: Timestamp;
}

interface AuditRow {
  id: string;
  tenant_id: string;
  sequence: string | number;
  workspace_id: string | null;
  project_id: string | null;
  actor_id: string;
  action: string;
  target_type: string;
  target_id: string;
  occurred_at: Timestamp;
  request_id: string;
  metadata: Record<string, unknown>;
  previous_hash: string | null;
  event_hash: string;
}

export interface TenantView {
  id: TenantId;
  slug: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceView {
  id: WorkspaceId;
  tenantId: TenantId;
  slug: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectView {
  id: ProjectId;
  tenantId: TenantId;
  workspaceId: WorkspaceId;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipView {
  id: string;
  tenantId: TenantId;
  userId: UserId;
  roleId: string;
  workspaceId: WorkspaceId | null;
  projectId: ProjectId | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoleView {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  createdAt: string;
}

export interface PermissionView {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface SessionView {
  id: string;
  tenantId: TenantId;
  userId: UserId;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  lastSeenAt: string;
}

export interface AuditPageQuery {
  page: number;
  pageSize: number;
}

export interface ListProjectsInput {
  page: number;
  pageSize: number;
  workspaceId?: WorkspaceId;
  search?: string;
}

export interface ScopedRepositories {
  tenants: {
    getCurrent(): Promise<TenantView | null>;
  };
  workspaces: {
    list(): Promise<WorkspaceView[]>;
    getById(id: WorkspaceId): Promise<WorkspaceView | null>;
  };
  projects: {
    list(input: ListProjectsInput): Promise<Page<ProjectView>>;
    getById(id: ProjectId): Promise<ProjectView | null>;
    create(input: CreateProjectInput): Promise<ProjectView>;
  };
  memberships: {
    list(): Promise<MembershipView[]>;
  };
  roles: {
    list(): Promise<RoleView[]>;
    permissionsForRole(roleId: string): Promise<PermissionView[]>;
  };
  permissions: {
    list(): Promise<PermissionView[]>;
  };
  sessions: {
    list(): Promise<SessionView[]>;
    getById(id: string): Promise<SessionView | null>;
    revoke(id: string): Promise<boolean>;
  };
  auditRecords: {
    list(input: AuditPageQuery): Promise<Page<AuditEventRecord>>;
    getById(id: AuditEventId): Promise<AuditEventRecord | null>;
  };
}

function iso(value: Timestamp): string {
  return new Date(value).toISOString();
}

function toTenant(row: TenantRow): TenantView {
  return {
    id: row.id as TenantId,
    slug: row.slug,
    name: row.name,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toWorkspace(row: WorkspaceRow): WorkspaceView {
  return {
    id: row.id as WorkspaceId,
    tenantId: row.tenant_id as TenantId,
    slug: row.slug,
    name: row.name,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toProject(row: ProjectRow): ProjectView {
  return {
    id: row.id as ProjectId,
    tenantId: row.tenant_id as TenantId,
    workspaceId: row.workspace_id as WorkspaceId,
    name: row.name,
    description: row.description,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toMembership(row: MembershipRow): MembershipView {
  return {
    id: row.id,
    tenantId: row.tenant_id as TenantId,
    userId: row.user_id as UserId,
    roleId: row.role_id,
    workspaceId: row.workspace_id as WorkspaceId | null,
    projectId: row.project_id as ProjectId | null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function toRole(row: RoleRow): RoleView {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isSystem: row.is_system,
    createdAt: iso(row.created_at),
  };
}

function toPermission(row: PermissionRow): PermissionView {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: iso(row.created_at),
  };
}

function toSession(row: SessionRow): SessionView {
  return {
    id: row.id,
    tenantId: row.tenant_id as TenantId,
    userId: row.user_id as UserId,
    expiresAt: iso(row.expires_at),
    revokedAt: row.revoked_at === null ? null : iso(row.revoked_at),
    createdAt: iso(row.created_at),
    lastSeenAt: iso(row.last_seen_at),
  };
}

function toAudit(row: AuditRow): AuditEventRecord {
  return AuditEventRecordSchema.parse({
    id: row.id,
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id ?? undefined,
    projectId: row.project_id ?? undefined,
    sequence: Number(row.sequence),
    actorId: row.actor_id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    occurredAt: iso(row.occurred_at),
    requestId: row.request_id,
    metadata: row.metadata,
    previousHash: row.previous_hash,
    eventHash: row.event_hash,
  });
}

function pageOf<T>(data: T[], page: number, pageSize: number, totalItems: number): Page<T> {
  return {
    data,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
}

function assertPageInput(input: { page: number; pageSize: number }): void {
  if (
    !Number.isInteger(input.page) ||
    input.page < 1 ||
    !Number.isInteger(input.pageSize) ||
    input.pageSize < 1 ||
    input.pageSize > 100
  ) {
    throw new Error('invalid pagination input');
  }
}

const TENANT_COLUMNS = `id, slug, name, created_at, updated_at`;
const WORKSPACE_COLUMNS = `id, tenant_id, slug, name, created_at, updated_at`;
const PROJECT_COLUMNS = `id, tenant_id, workspace_id, name, description, created_at, updated_at`;
const MEMBERSHIP_COLUMNS = `id, tenant_id, user_id, role_id, workspace_id, project_id, created_at, updated_at`;
const ROLE_COLUMNS = `id, name, description, is_system, created_at`;
const PERMISSION_COLUMNS = `id, name, description, created_at`;
const SESSION_COLUMNS = `id, tenant_id, user_id, expires_at, revoked_at, created_at, last_seen_at`;
const AUDIT_COLUMNS = `id, tenant_id, sequence, workspace_id, project_id, actor_id, action,
  target_type, target_id, occurred_at, request_id, metadata, previous_hash, event_hash`;

export function createScopedRepositories(contextInput: TenantContext): ScopedRepositories {
  const context = parseTenantContext(contextInput);

  const queryInScope = <T>(
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> => withTenantTransaction(context.tenantId, work);

  function assertProjectWorkspaceScope(workspaceId: WorkspaceId): void {
    if (context.workspaceId && context.workspaceId !== workspaceId) {
      throw new Error('workspace is outside the active scope');
    }
    if (context.projectId) {
      throw new Error('cannot create a project inside a project-scoped context');
    }
  }

  return {
    tenants: {
      async getCurrent() {
        return queryInScope(async (client) => {
          const { rows } = await client.query<TenantRow>(
            `select ${TENANT_COLUMNS} from tenants where id = $1`,
            [context.tenantId],
          );
          return rows[0] ? toTenant(rows[0]) : null;
        });
      },
    },

    workspaces: {
      async list() {
        return queryInScope(async (client) => {
          if (context.workspaceId) {
            const { rows } = await client.query<WorkspaceRow>(
              `select ${WORKSPACE_COLUMNS} from workspaces
               where tenant_id = $1 and id = $2 order by created_at, id`,
              [context.tenantId, context.workspaceId],
            );
            return rows.map(toWorkspace);
          }
          const { rows } = await client.query<WorkspaceRow>(
            `select ${WORKSPACE_COLUMNS} from workspaces
             where tenant_id = $1 order by created_at, id`,
            [context.tenantId],
          );
          return rows.map(toWorkspace);
        });
      },

      async getById(id) {
        if (context.workspaceId && context.workspaceId !== id) return null;
        return queryInScope(async (client) => {
          const { rows } = await client.query<WorkspaceRow>(
            `select ${WORKSPACE_COLUMNS} from workspaces
             where tenant_id = $1 and id = $2`,
            [context.tenantId, id],
          );
          return rows[0] ? toWorkspace(rows[0]) : null;
        });
      },
    },

    projects: {
      async list(input) {
        assertPageInput(input);
        if (input.workspaceId && context.workspaceId && input.workspaceId !== context.workspaceId) {
          throw new Error('workspace is outside the active scope');
        }
        return queryInScope(async (client) => {
          const conditions = ['tenant_id = $1'];
          const values: unknown[] = [context.tenantId];
          const workspaceId = input.workspaceId ?? context.workspaceId;
          if (workspaceId) {
            values.push(workspaceId);
            conditions.push(`workspace_id = $${values.length}`);
          }
          if (context.projectId) {
            values.push(context.projectId);
            conditions.push(`id = $${values.length}`);
          }
          if (input.search) {
            values.push(`%${input.search.replaceAll(/[%_\\]/g, (match) => `\\${match}`)}%`);
            conditions.push(`name ilike $${values.length} escape '\\'`);
          }
          const where = conditions.join(' and ');
          const countResult = await client.query<{ total_items: string }>(
            `select count(*) as total_items from projects where ${where}`,
            values,
          );
          const totalItems = Number(countResult.rows[0]?.total_items ?? 0);
          const limitIndex = values.length + 1;
          const offsetIndex = values.length + 2;
          const pageValues = [...values, input.pageSize, (input.page - 1) * input.pageSize];
          const { rows } = await client.query<ProjectRow>(
            `select ${PROJECT_COLUMNS} from projects where ${where}
             order by created_at desc, id
             limit $${limitIndex} offset $${offsetIndex}`,
            pageValues,
          );
          return pageOf(rows.map(toProject), input.page, input.pageSize, totalItems);
        });
      },

      async getById(id) {
        if (context.projectId && context.projectId !== id) return null;
        return queryInScope(async (client) => {
          const conditions = ['tenant_id = $1', 'id = $2'];
          const values: unknown[] = [context.tenantId, id];
          if (context.workspaceId) {
            values.push(context.workspaceId);
            conditions.push(`workspace_id = $${values.length}`);
          }
          const { rows } = await client.query<ProjectRow>(
            `select ${PROJECT_COLUMNS} from projects where ${conditions.join(' and ')}`,
            values,
          );
          return rows[0] ? toProject(rows[0]) : null;
        });
      },

      async create(input) {
        const parsed = CreateProjectInputSchema.parse(input);
        assertProjectWorkspaceScope(parsed.workspaceId);
        return queryInScope(async (client) => {
          const { rows } = await client.query<ProjectRow>(
            `insert into projects (tenant_id, workspace_id, name, description)
             values ($1, $2, $3, $4)
             returning ${PROJECT_COLUMNS}`,
            [context.tenantId, parsed.workspaceId, parsed.name, parsed.description ?? null],
          );
          return toProject(rows[0]!);
        });
      },
    },

    memberships: {
      async list() {
        return queryInScope(async (client) => {
          const conditions = ['tenant_id = $1'];
          const values: unknown[] = [context.tenantId];
          if (context.workspaceId) {
            values.push(context.workspaceId);
            conditions.push(`(workspace_id is null or workspace_id = $${values.length})`);
          }
          if (context.projectId) {
            values.push(context.projectId);
            conditions.push(`(project_id is null or project_id = $${values.length})`);
          }
          const { rows } = await client.query<MembershipRow>(
            `select ${MEMBERSHIP_COLUMNS} from memberships
             where ${conditions.join(' and ')} order by created_at, id`,
            values,
          );
          return rows.map(toMembership);
        });
      },
    },

    roles: {
      async list() {
        return queryInScope(async (client) => {
          const { rows } = await client.query<RoleRow>(
            `select ${ROLE_COLUMNS} from roles order by name`,
          );
          return rows.map(toRole);
        });
      },

      async permissionsForRole(roleId) {
        return queryInScope(async (client) => {
          const { rows } = await client.query<PermissionRow>(
            `select p.id, p.name, p.description, p.created_at
             from permissions p
             join role_permissions rp on rp.permission_id = p.id
             where rp.role_id = $1
             order by p.name`,
            [roleId],
          );
          return rows.map(toPermission);
        });
      },
    },

    permissions: {
      async list() {
        return queryInScope(async (client) => {
          const { rows } = await client.query<PermissionRow>(
            `select ${PERMISSION_COLUMNS} from permissions order by name`,
          );
          return rows.map(toPermission);
        });
      },
    },

    sessions: {
      async list() {
        return queryInScope(async (client) => {
          const { rows } = await client.query<SessionRow>(
            `select ${SESSION_COLUMNS} from sessions
             where tenant_id = $1 order by created_at desc, id`,
            [context.tenantId],
          );
          return rows.map(toSession);
        });
      },

      async getById(id) {
        return queryInScope(async (client) => {
          const { rows } = await client.query<SessionRow>(
            `select ${SESSION_COLUMNS} from sessions
             where tenant_id = $1 and id = $2`,
            [context.tenantId, id],
          );
          return rows[0] ? toSession(rows[0]) : null;
        });
      },

      async revoke(id) {
        return queryInScope(async (client) => {
          const result = await client.query(
            `update sessions set revoked_at = now()
             where tenant_id = $1 and id = $2 and revoked_at is null`,
            [context.tenantId, id],
          );
          return (result.rowCount ?? 0) > 0;
        });
      },
    },

    auditRecords: {
      async list(input) {
        assertPageInput(input);
        return queryInScope(async (client) => {
          const conditions = ['tenant_id = $1'];
          const values: unknown[] = [context.tenantId];
          if (context.workspaceId) {
            values.push(context.workspaceId);
            conditions.push(`workspace_id = $${values.length}`);
          }
          if (context.projectId) {
            values.push(context.projectId);
            conditions.push(`project_id = $${values.length}`);
          }
          const where = conditions.join(' and ');
          const countResult = await client.query<{ total_items: string }>(
            `select count(*) as total_items from audit_events where ${where}`,
            values,
          );
          const totalItems = Number(countResult.rows[0]?.total_items ?? 0);
          const pageValues = [...values, input.pageSize, (input.page - 1) * input.pageSize];
          const { rows } = await client.query<AuditRow>(
            `select ${AUDIT_COLUMNS} from audit_events where ${where}
             order by sequence asc
             limit $${values.length + 1} offset $${values.length + 2}`,
            pageValues,
          );
          return pageOf(rows.map(toAudit), input.page, input.pageSize, totalItems);
        });
      },

      async getById(id) {
        return queryInScope(async (client) => {
          const conditions = ['tenant_id = $1', 'id = $2'];
          const values: unknown[] = [context.tenantId, id];
          if (context.workspaceId) {
            values.push(context.workspaceId);
            conditions.push(`workspace_id = $${values.length}`);
          }
          if (context.projectId) {
            values.push(context.projectId);
            conditions.push(`project_id = $${values.length}`);
          }
          const { rows } = await client.query<AuditRow>(
            `select ${AUDIT_COLUMNS} from audit_events where ${conditions.join(' and ')}`,
            values,
          );
          return rows[0] ? toAudit(rows[0]) : null;
        });
      },
    },
  };
}
