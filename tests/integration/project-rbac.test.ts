import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { ClaimMapper, SessionService, createClaimMapper, createSessionService } from '../../packages/identity-access/src/index.js';
import { MembershipDirectory } from '../../packages/tenant-project/src/membership-service.js';
import { ProjectAccessError, ProjectService } from '../../packages/tenant-project/src/project-service.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  userId: string;
  otherUserId: string;
  workspaceId: string;
  otherWorkspaceId: string;
  projectId: string;
  otherProjectId: string;
}

let db: DisposableDatabase;
let fx: Fixture;
let mapper: ClaimMapper;
let sessions: SessionService;

async function seedFixture(): Promise<Fixture> {
  const tenant = async (slug: string, name: string) =>
    (
      await db.pool.query<{ id: string }>(
        `insert into tenants (slug, name) values ($1, $2) returning id`,
        [slug, name],
      )
    ).rows[0]!.id;
  const tenantId = await tenant('rbac-a', 'RBAC A');
  const otherTenantId = await tenant('rbac-b', 'RBAC B');
  const user = async (tenantId: string, email: string) =>
    (
      await db.pool.query<{ id: string }>(
        `insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id`,
        [tenantId, email],
      )
    ).rows[0]!.id;
  const userId = await user(tenantId, 'owner@example.test');
  const otherUserId = await user(otherTenantId, 'outsider@example.test');
  const workspace = async (tenantId: string, slug: string) =>
    (
      await db.pool.query<{ id: string }>(
        `insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id`,
        [tenantId, slug],
      )
    ).rows[0]!.id;
  const workspaceId = await workspace(tenantId, 'shared');
  const otherWorkspaceId = await workspace(otherTenantId, 'foreign');
  const project = async (tenantId: string, workspaceId: string, name: string) =>
    (
      await db.pool.query<{ id: string }>(
        `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id`,
        [tenantId, workspaceId, name],
      )
    ).rows[0]!.id;
  const projectId = await project(tenantId, workspaceId, 'Owned Project');
  const otherProjectId = await project(otherTenantId, otherWorkspaceId, 'Foreign Project');

  const role = async (name: string) =>
    (await db.pool.query<{ id: string }>(`select id from roles where name = $1`, [name])).rows[0]!
      .id;
  const ownerRole = await role('Project Owner');
  const adminRole = await role('Platform Admin');
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, userId, ownerRole, workspaceId],
  );
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
    [otherTenantId, otherUserId, adminRole],
  );
  return {
    tenantId,
    otherTenantId,
    userId,
    otherUserId,
    workspaceId,
    otherWorkspaceId,
    projectId,
    otherProjectId,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
  mapper = createClaimMapper({ pool: db.appPool });
  sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
});

afterAll(async () => {
  await db?.cleanup();
});

function identity(overrides: Partial<VerifiedIdentity> = {}): VerifiedIdentity {
  return {
    subject: 'rbac-owner',
    email: 'owner@example.test',
    displayName: 'Owner',
    tenantHints: [fx.tenantId],
    assurance: 'MFA',
    ...overrides,
  };
}

describe('project RBAC against real PostgreSQL', () => {
  it('creates and lists only projects inside the actor workspace scope', async () => {
    const session = await sessions.create(identity());
    expect(session.tenantId).toBe(fx.tenantId);
    const resolved = await sessions.resolve(session.token);
    expect(resolved?.memberships).toEqual([
      expect.objectContaining({ role: 'Project Owner', workspaceId: WorkspaceIdSchema.parse(fx.workspaceId), projectId: null }),
    ]);

    const service = new ProjectService({
      memberships: new MembershipDirectory({ runInTenant: (tid, work) => import('../../packages/database/src/client.js').then(({ withTenantTransaction }) => withTenantTransaction(tid, work)) }),
    });
    const created = await service.create(
      { name: 'RBAC Created', workspaceId: WorkspaceIdSchema.parse(fx.workspaceId) },
      { tenantId: TenantIdSchema.parse(fx.tenantId), actorId: UserIdSchema.parse(fx.userId) },
    );
    expect(created.tenantId).toBe(fx.tenantId);
    expect(created.workspaceId).toBe(fx.workspaceId);
    const listed = await service.list(
      { page: 1, pageSize: 20 },
      { tenantId: TenantIdSchema.parse(fx.tenantId), actorId: UserIdSchema.parse(fx.userId) },
    );
    expect(listed.data.map((project) => project.id)).toEqual(expect.arrayContaining([created.id, fx.projectId as never]));
    expect(listed.data.every((project) => project.workspaceId === fx.workspaceId)).toBe(true);
    expect(listed.pagination.page).toBe(1);
    expect(listed.pagination.pageSize).toBe(20);
    expect(listed.pagination.totalPages).toBe(Math.ceil(listed.pagination.totalItems / 20));
  });

  it('cannot read a known project ID from another tenant', async () => {
    const service = new ProjectService();
    const result = await service.getById(ProjectIdSchema.parse(fx.otherProjectId), {
      tenantId: TenantIdSchema.parse(fx.tenantId),
      actorId: UserIdSchema.parse(fx.userId),
    });
    expect(result).toBeNull();
  });

  it('denies project creation outside the actor membership scope', async () => {
    const service = new ProjectService();
    await expect(
      service.create(
        { name: 'Escalated', workspaceId: WorkspaceIdSchema.parse(fx.otherWorkspaceId) },
        { tenantId: TenantIdSchema.parse(fx.tenantId), actorId: UserIdSchema.parse(fx.userId) },
      ),
    ).rejects.toBeInstanceOf(ProjectAccessError);
  });

  it('fails closed when the actor has no memberships', async () => {
    const service = new ProjectService();
    await expect(
      service.list(
        { page: 1, pageSize: 20 },
        { tenantId: TenantIdSchema.parse(fx.tenantId), actorId: UserIdSchema.parse(fx.otherUserId) },
      ),
    ).resolves.toMatchObject({ data: [], pagination: { totalItems: 0 } });
  });
});
