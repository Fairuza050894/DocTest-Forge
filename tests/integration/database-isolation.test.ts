import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  AuditEventIdSchema,
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { migrate } from '../../packages/database/src/migrate.js';
import { provisionRequestRole } from '../../packages/database/src/provisioning.js';
import { createScopedRepositories } from '../../packages/database/src/scoped-repositories.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  userId: string;
  otherUserId: string;
  workspaceId: string;
  otherWorkspaceId: string;
  secondWorkspaceId: string;
  projectId: string;
  otherProjectId: string;
  sessionId: string;
  otherSessionId: string;
  auditEventId: string;
  otherAuditEventId: string;
}

let db: DisposableDatabase;
let fx: Fixture;

const hex64 = 'a'.repeat(64);
const tokenHash = 'b'.repeat(64);

async function seedFixture(): Promise<Fixture> {
  const insertTenant = async (slug: string, name: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ($1, $2) returning id`,
      [slug, name],
    );
    return rows[0]!.id;
  };
  const tenantId = await insertTenant('alpha', 'Alpha Corp');
  const otherTenantId = await insertTenant('beta', 'Beta Corp');

  const insertUser = async (tenantId: string, email: string, displayName: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, $2, $3) returning id`,
      [tenantId, email, displayName],
    );
    return rows[0]!.id;
  };
  const userId = await insertUser(tenantId, 'alice@example.test', 'Alice');
  const otherUserId = await insertUser(otherTenantId, 'bob@example.test', 'Bob');

  const insertWorkspace = async (tenantId: string, slug: string, name: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, $2, $3) returning id`,
      [tenantId, slug, name],
    );
    return rows[0]!.id;
  };
  const workspaceId = await insertWorkspace(tenantId, 'core', 'Core');
  const secondWorkspaceId = await insertWorkspace(tenantId, 'secondary', 'Secondary');
  const otherWorkspaceId = await insertWorkspace(otherTenantId, 'core', 'Core');

  const insertProject = async (tenantId: string, workspaceId: string, name: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id`,
      [tenantId, workspaceId, name],
    );
    return rows[0]!.id;
  };
  const projectId = await insertProject(tenantId, workspaceId, 'Alpha Project');
  const otherProjectId = await insertProject(otherTenantId, otherWorkspaceId, 'Beta Project');

  const roleId = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Viewer'`)
  ).rows[0]!.id;
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, userId, roleId, workspaceId],
  );
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [otherTenantId, otherUserId, roleId, otherWorkspaceId],
  );

  const insertSession = async (tenantId: string, userId: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into sessions (tenant_id, user_id, token_hash, expires_at)
       values ($1, $2, $3, now() + interval '1 hour') returning id`,
      [tenantId, userId, `${tokenHash.slice(0, 32)}${randomUUID().replaceAll('-', '').slice(0, 32)}`],
    );
    return rows[0]!.id;
  };
  const sessionId = await insertSession(tenantId, userId);
  const otherSessionId = await insertSession(otherTenantId, otherUserId);

  const insertAudit = async (
    tenantId: string,
    workspaceId: string,
    actorId: string,
    sequence: number,
  ) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into audit_events
         (tenant_id, sequence, workspace_id, actor_id, action, target_type, target_id,
          occurred_at, request_id, event_hash)
       values ($1, $2, $3, $4, 'project.created', 'project', $5, now(), $6, $7)
       returning id`,
      [tenantId, sequence, workspaceId, actorId, randomUUID(), randomUUID(), hex64],
    );
    return rows[0]!.id;
  };
  const auditEventId = await insertAudit(tenantId, workspaceId, userId, 1);
  const otherAuditEventId = await insertAudit(otherTenantId, otherWorkspaceId, otherUserId, 1);

  return {
    tenantId,
    otherTenantId,
    userId,
    otherUserId,
    workspaceId,
    otherWorkspaceId,
    secondWorkspaceId,
    projectId,
    otherProjectId,
    sessionId,
    otherSessionId,
    auditEventId,
    otherAuditEventId,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
});

afterAll(async () => {
  await db?.cleanup();
});

describe('request role provisioning', () => {
  it('strips privileged attributes from an existing request role', async () => {
    const fresh = await createDisposableDatabase();
    try {
      await fresh.pool.query(
        `alter role ${fresh.appRole} superuser bypassrls createdb createrole`,
      );
      await provisionRequestRole(fresh.pool, fresh.appRole);
      const { rows } = await fresh.pool.query<{
        rolsuper: boolean;
        rolbypassrls: boolean;
        rolcreatedb: boolean;
        rolcreaterole: boolean;
        rolcanlogin: boolean;
      }>(
        `select rolsuper, rolbypassrls, rolcreatedb, rolcreaterole, rolcanlogin
         from pg_roles where rolname = $1`,
        [fresh.appRole],
      );
      expect(rows[0]).toMatchObject({
        rolsuper: false,
        rolbypassrls: false,
        rolcreatedb: false,
        rolcreaterole: false,
        rolcanlogin: true,
      });
    } finally {
      await fresh.cleanup();
    }
  });
});

describe('migration runner', () => {
  it('serializes concurrent migration runs on a fresh database', async () => {
    const fresh = await createDisposableDatabase({ migrate: false, provisionAppRole: false });
    try {
      await Promise.all([migrate(fresh.pool), migrate(fresh.pool), migrate(fresh.pool)]);
      const { rows } = await fresh.pool.query<{ count: string }>(
        `select count(*) from schema_migrations`,
      );
      expect(Number(rows[0]?.count)).toBeGreaterThan(0);
    } finally {
      await fresh.cleanup();
    }
  });
});

describe('scoped repositories', () => {
  const context = () => ({
    tenantId: TenantIdSchema.parse(fx.tenantId),
    workspaceId: WorkspaceIdSchema.parse(fx.workspaceId),
    actorId: UserIdSchema.parse(fx.userId),
  });

  it('reads only rows inside the tenant and workspace scope', async () => {
    const repos = createScopedRepositories(context());
    const tenant = await repos.tenants.getCurrent();
    expect(tenant?.id).toBe(fx.tenantId);

    const workspaces = await repos.workspaces.list();
    expect(workspaces.map((row) => row.id)).toEqual([fx.workspaceId]);

    const projects = await repos.projects.list({ page: 1, pageSize: 20 });
    expect(projects.data.map((row) => row.id)).toEqual([fx.projectId]);
    expect(projects.pagination).toEqual({
      page: 1,
      pageSize: 20,
      totalItems: 1,
      totalPages: 1,
    });

    const memberships = await repos.memberships.list();
    expect(memberships.map((row) => row.userId)).toEqual([fx.userId]);

    const sessions = await repos.sessions.list();
    expect(sessions.map((row) => row.id)).toEqual([fx.sessionId]);

    const audits = await repos.auditRecords.list({ page: 1, pageSize: 20 });
    expect(audits.data.map((row) => row.id)).toEqual([fx.auditEventId]);
  });

  it('returns null for guessed IDs from another tenant', async () => {
    const repos = createScopedRepositories(context());
    await expect(repos.workspaces.getById(WorkspaceIdSchema.parse(fx.otherWorkspaceId))).resolves.toBeNull();
    await expect(repos.projects.getById(ProjectIdSchema.parse(fx.otherProjectId))).resolves.toBeNull();
    await expect(repos.sessions.getById(fx.otherSessionId)).resolves.toBeNull();
    await expect(
      repos.auditRecords.getById(AuditEventIdSchema.parse(fx.otherAuditEventId)),
    ).resolves.toBeNull();
    await expect(repos.auditRecords.getById(AuditEventIdSchema.parse(fx.auditEventId))).resolves.toMatchObject({
      id: fx.auditEventId,
      tenantId: fx.tenantId,
    });
    expect(await repos.sessions.revoke(fx.otherSessionId)).toBe(false);
  });

  it('rejects writes outside the active workspace scope', async () => {
    const workspaceScoped = createScopedRepositories(context());
    await expect(
      workspaceScoped.projects.create({
        workspaceId: WorkspaceIdSchema.parse(fx.secondWorkspaceId),
        name: 'Out of scope',
      }),
    ).rejects.toThrow(/scope/i);

    const crossTenant = createScopedRepositories(context());
    await expect(
      crossTenant.projects.create({
        workspaceId: WorkspaceIdSchema.parse(fx.otherWorkspaceId),
        name: 'Cross tenant',
      }),
    ).rejects.toThrow();
  });

  it('exposes read-only seeded roles and permissions', async () => {
    const repos = createScopedRepositories(context());
    const roles = await repos.roles.list();
    expect(roles.map((row) => row.name)).toEqual(
      expect.arrayContaining(['Platform Admin', 'Auditor', 'Viewer']),
    );
    const permissions = await repos.permissions.list();
    expect(permissions.map((row) => row.name)).toEqual(
      expect.arrayContaining(['project:read', 'audit:verify', 'tenant:manage']),
    );
    const viewer = roles.find((row) => row.name === 'Viewer');
    expect(viewer).toBeDefined();
    const grants = await repos.roles.permissionsForRole(viewer!.id);
    expect(grants.map((row) => row.name)).toEqual(
      expect.arrayContaining(['project:read', 'workspace:read', 'tenant:read']),
    );
  });

  it('includes tenant-level memberships in workspace-scoped lookups', async () => {
    const roleId = (
      await db.pool.query<{ id: string }>(`select id from roles where name = 'Platform Admin'`)
    ).rows[0]!.id;
    await db.pool.query(
      `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
      [fx.tenantId, fx.userId, roleId],
    );
    const repos = createScopedRepositories(context());
    const memberships = await repos.memberships.list();
    expect(memberships.some((row) => row.workspaceId === null)).toBe(true);
    expect(memberships.every((row) => row.tenantId === fx.tenantId)).toBe(true);
  });

  it('rejects malformed tenant context', () => {
    expect(() =>
      createScopedRepositories({
        tenantId: 'not-a-uuid' as never,
        actorId: UserIdSchema.parse(fx.userId),
      }),
    ).toThrow();
    expect(() =>
      createScopedRepositories({
        tenantId: TenantIdSchema.parse(fx.tenantId),
        projectId: ProjectIdSchema.parse(fx.projectId),
        actorId: UserIdSchema.parse(fx.userId),
      }),
    ).toThrow(/workspaceId/);
  });
});

describe('raw SQL row-level security', () => {
  it('returns no rows without a tenant context and only tenant rows with one', async () => {
    const withoutContext = await db.appPool.query<{ count: string }>(
      `select count(*) from projects`,
    );
    expect(Number(withoutContext.rows[0]?.count)).toBe(0);

    const client = await db.appPool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.tenantId]);
      const visible = await client.query<{ id: string; tenant_id: string }>(
        `select id, tenant_id from projects`,
      );
      expect(visible.rows).toEqual([{ id: fx.projectId, tenant_id: fx.tenantId }]);
      await client.query('commit');
    } finally {
      client.release();
    }

    const afterCommit = await db.appPool.query<{ count: string }>(
      `select count(*) from projects`,
    );
    expect(Number(afterCommit.rows[0]?.count)).toBe(0);
  });

  it('blocks cross-tenant reads, inserts, and updates through raw SQL', async () => {
    const client = await db.appPool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.tenantId]);

      const guessed = await client.query(`select id from projects where id = $1`, [fx.otherProjectId]);
      expect(guessed.rows).toEqual([]);

      const updated = await client.query(
        `update projects set name = 'Hijacked' where id = $1`,
        [fx.otherProjectId],
      );
      expect(updated.rowCount).toBe(0);

      await client.query('savepoint cross_tenant_insert');
      await expect(
        client.query(
          `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3)`,
          [fx.otherTenantId, fx.otherWorkspaceId, 'Injected'],
        ),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint cross_tenant_insert');

      await expect(
        client.query(
          `update projects set tenant_id = $1 where id = $2`,
          [fx.otherTenantId, fx.projectId],
        ),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback');
    } finally {
      client.release();
    }
  });

  it('denies request-role access to migration metadata and role mutation', async () => {
    await expect(db.appPool.query(`select * from schema_migrations`)).rejects.toThrow(/permission denied/i);
    await expect(
      db.appPool.query(`insert into roles (name) values ('Escalated')`),
    ).rejects.toThrow(/permission denied/i);
    await expect(
      db.appPool.query(`delete from audit_events where id = $1`, [fx.auditEventId]),
    ).rejects.toThrow(/permission denied/i);
  });
});
