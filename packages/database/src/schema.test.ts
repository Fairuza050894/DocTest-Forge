import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDisposableDatabase, type DisposableDatabase } from './testing.js';

let db: DisposableDatabase;

beforeAll(async () => {
  db = await createDisposableDatabase();
});

afterAll(async () => {
  await db?.cleanup();
});

describe('database schema', () => {
  it('creates every Phase 0 relational table', async () => {
    const { rows } = await db.pool.query<{ tablename: string }>(
      `select tablename from pg_tables where schemaname = 'public' order by tablename`,
    );
    expect(rows.map((row) => row.tablename)).toEqual(
      expect.arrayContaining([
        'audit_events',
        'generation_manifests',
        'memberships',
        'permissions',
        'projects',
        'role_permissions',
        'roles',
        'sessions',
        'tenants',
        'users',
        'workspaces',
      ]),
    );
  });

  it('keeps tenant scope on every tenant-owned table', async () => {
    const { rows } = await db.pool.query<{ table_name: string }>(
      `select table_name from information_schema.columns
       where table_schema = 'public' and column_name = 'tenant_id' order by table_name`,
    );
    expect(rows.map((row) => row.table_name)).toEqual(
      expect.arrayContaining([
        'audit_events',
        'generation_manifests',
        'memberships',
        'projects',
        'sessions',
        'users',
        'workspaces',
      ]),
    );
  });

  it('enforces unique and foreign-key constraints for scope integrity', async () => {
    const { rows } = await db.pool.query<{ kind: string; name: string }>(
      `select 'unique' as kind, conname as name from pg_constraint where contype = 'u'
       union all
       select 'foreign-key' as kind, conname as name from pg_constraint where contype = 'f'`,
    );
    const names = rows.map((row) => row.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'workspaces_tenant_id_slug_key',
        'users_tenant_id_email_key',
        'audit_events_tenant_id_sequence_key',
        'projects_tenant_id_workspace_id_fkey',
      ]),
    );
  });

  it('forces row-level security on tenant-owned tables', async () => {
    const { rows } = await db.pool.query<{ relname: string; forced: boolean }>(
      `select c.relname, c.relforcerowsecurity as forced
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity`,
    );
    expect(rows.map((row) => row.relname).sort()).toEqual(
      expect.arrayContaining([
        'audit_events',
        'generation_manifests',
        'memberships',
        'projects',
        'sessions',
        'tenants',
        'users',
        'workspaces',
      ]),
    );
    expect(rows.every((row) => row.forced)).toBe(true);
  });

  it('rejects an audit event whose project is in another workspace', async () => {
    const tenant = await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ('audit-tenant', 'Audit') returning id`,
    );
    const tenantId = tenant.rows[0]!.id;
    const user = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, 'a@example.test', 'A') returning id`,
      [tenantId],
    );
    const first = await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'one', 'One') returning id`,
      [tenantId],
    );
    const second = await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'two', 'Two') returning id`,
      [tenantId],
    );
    const project = await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'P') returning id`,
      [tenantId, first.rows[0]!.id],
    );
    await expect(
      db.pool.query(
        `insert into audit_events
           (tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
            target_id, occurred_at, request_id, event_hash)
         values ($1, 1, $2, $3, $4, 'x', 'project', 'p', now(), 'r', $5)`,
        [tenantId, second.rows[0]!.id, project.rows[0]!.id, user.rows[0]!.id, 'a'.repeat(64)],
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it('seeds the fixed system roles and their permissions', async () => {
    const roles = await db.pool.query<{ name: string }>(`select name from roles order by name`);
    expect(roles.rows.map((row) => row.name)).toEqual(
      expect.arrayContaining([
        'Auditor',
        'Business Analyst',
        'Developer',
        'Platform Admin',
        'Product Manager',
        'Project Owner',
        'QA Engineer',
        'Solution Architect',
        'UAT Approver',
        'Viewer',
      ]),
    );
    const grants = await db.pool.query<{ count: string }>(`select count(*) from role_permissions`);
    expect(Number(grants.rows[0]?.count)).toBeGreaterThan(0);
  });
});
