import { once } from 'node:events';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createScopedRepositories } from '../../packages/database/src/scoped-repositories.js';
import { createClaimMapper, createSessionService, type Session } from '../../packages/identity-access/src/index.js';
import { MembershipDirectory, ProjectService } from '../../packages/tenant-project/src/index.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { AuditVerifier } from '../../packages/audit/src/audit-verifier.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { AuditController } from '../../apps/api/src/audit/audit.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';
import { identityFixture, type E2eIdentity } from './fixtures/identity.js';
import { projectFixture } from './fixtures/project.js';

let db: DisposableDatabase;
let baseUrl: string;
let server: ReturnType<typeof createApiServer>;
let owner: E2eIdentity;
let viewer: E2eIdentity;
let ownerSession: Session;
let viewerSession: Session;
let workspaceId: string;

const CSRF = 'audit-e2e-csrf-token-'.padEnd(40, 'x');

async function insertUser(tenantId: string, email: string, role: string) {
  const user = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id`,
      [tenantId, email],
    )
  ).rows[0]!.id;
  const roleId = (
    await db.pool.query<{ id: string }>(`select id from roles where name = $1`, [role])
  ).rows[0]!.id;
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, user, roleId, workspaceId],
  );
  return user;
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  const tenantId = (
    await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ('audit-e2e', 'Audit E2E') returning id`,
    )
  ).rows[0]!.id;
  workspaceId = (
    await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'main', 'Main') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const ownerUserId = await insertUser(tenantId, 'owner@example.test', 'Project Owner');
  const viewerUserId = await insertUser(tenantId, 'viewer@example.test', 'Viewer');
  owner = identityFixture({
    tenantId,
    userId: ownerUserId,
    workspaceId,
    email: 'owner@example.test',
    role: 'Project Owner',
  });
  viewer = identityFixture({
    tenantId,
    userId: viewerUserId,
    workspaceId,
    email: 'viewer@example.test',
    role: 'Viewer',
  });
  configureDatabase(db.appPool);
  const mapper = createClaimMapper({ pool: db.appPool });
  const sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
  ownerSession = await sessions.create(owner.identity);
  viewerSession = await sessions.create(viewer.identity);
  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const projectService = new ProjectService({ memberships, audit, requestId: 'e2e-request' });
  server = createApiServer({
    authController: new AuthController({
      sessionService: sessions,
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: () => CSRF,
    }),
    projectsController: new ProjectsController({ projectService }),
    auditController: new AuditController({
      memberships,
      repositories: (context) => createScopedRepositories(context as never),
    }),
    allowedOrigins: ['https://app.example.test'],
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('expected tcp address');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  server.close();
  await once(server, 'close');
  await db?.cleanup();
});

const headers = (session: Session, csrf = true) => ({
  cookie: `__Host-doctest_session=${session.token}`,
  ...(csrf ? { 'x-csrf-token': CSRF } : {}),
});

describe('login to project to audit e2e flow', () => {
  it('authenticates owner and viewer with their server-resolved roles', async () => {
    const ownerMe = await fetch(`${baseUrl}/api/v1/me`, { headers: headers(ownerSession) });
    expect(ownerMe.status).toBe(200);
    expect(await ownerMe.json()).toMatchObject({ roles: ['Project Owner'] });

    const viewerMe = await fetch(`${baseUrl}/api/v1/me`, { headers: headers(viewerSession) });
    expect(viewerMe.status).toBe(200);
    expect(await viewerMe.json()).toMatchObject({ roles: ['Viewer'] });
  });

  it('allows an owner mutation and denies the same mutation for a viewer', async () => {
    const allowed = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: { ...headers(ownerSession), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'E2E Project', workspaceId }),
    });
    expect(allowed.status).toBe(201);
    const project = projectFixture(
      (await allowed.json()) as Parameters<typeof projectFixture>[0],
      { name: 'E2E Project' },
    );

    const denied = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: { ...headers(viewerSession), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Denied Project', workspaceId }),
    });
    expect(denied.status).toBe(403);
    expect(((await denied.json()) as { error: { code: string } }).error.code).toBe('FORBIDDEN');

    const read = await fetch(`${baseUrl}/api/v1/projects/${project.id}`, {
      headers: headers(ownerSession),
    });
    expect(read.status).toBe(200);
  });

  it('requires CSRF for the mutation', async () => {
    const response = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: { ...headers(ownerSession, false), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'No CSRF', workspaceId }),
    });
    expect(response.status).toBe(403);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('CSRF_FAILED');
  });

  it('records a verifiable audit entry and exposes auditor verification', async () => {
    const events = await db.pool.query(
      `select id, tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
              target_id, occurred_at, request_id, metadata, previous_hash, event_hash
       from audit_events where tenant_id = $1 order by sequence`,
      [owner.tenantId],
    );
    expect(events.rows).toHaveLength(1);
    expect(events.rows[0]).toMatchObject({
      action: 'project.created',
      actor_id: owner.userId,
      request_id: 'e2e-request',
    });
    const records = events.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      workspaceId: row.workspace_id ?? undefined,
      projectId: row.project_id ?? undefined,
      actorId: row.actor_id,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      occurredAt: new Date(row.occurred_at).toISOString(),
      requestId: row.request_id,
      metadata: row.metadata,
      sequence: Number(row.sequence),
      previousHash: row.previous_hash,
      eventHash: row.event_hash,
    }));
    expect(new AuditVerifier().verify(records)).toEqual({ valid: true, checkedEvents: 1 });

    const tampered = records.map((record) => ({ ...record, action: 'project.deleted' }));
    expect(new AuditVerifier().verify(tampered)).toMatchObject({ valid: false, reason: 'HASH_MISMATCH' });

    const response = await fetch(`${baseUrl}/api/v1/audit-events/verify`, {
      headers: headers(ownerSession),
    });
    expect(response.status).toBe(403);
  });

  it('rejects the audit mutation path and session reuse after logout', async () => {
    const mutation = await fetch(`${baseUrl}/api/v1/audit-events`, {
      method: 'POST',
      headers: { ...headers(ownerSession), 'content-type': 'application/json' },
      body: '{}',
    });
    expect(mutation.status).toBe(404);

    const logout = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: headers(ownerSession),
    });
    expect(logout.status).toBe(204);
    const reuse = await fetch(`${baseUrl}/api/v1/me`, { headers: headers(ownerSession) });
    expect(reuse.status).toBe(401);
  });
});
