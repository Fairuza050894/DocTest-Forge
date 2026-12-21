import { once } from 'node:events';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createScopedRepositories } from '../../packages/database/src/scoped-repositories.js';
import { createClaimMapper, createSessionService } from '../../packages/identity-access/src/index.js';
import { MembershipDirectory } from '../../packages/tenant-project/src/membership-service.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { AuditVerifier } from '../../packages/audit/src/audit-verifier.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { AuditController } from '../../apps/api/src/audit/audit.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

let db: DisposableDatabase;
let baseUrl: string;
let server: ReturnType<typeof createApiServer>;
let fx: { tenantId: string; userId: string; workspaceId: string; sessionToken: string; auditSessionToken: string };

async function seed() {
  const tenantId = (
    await db.pool.query<{ id: string }>(`insert into tenants (slug, name) values ('audit-e2e', 'Audit E2E') returning id`)
  ).rows[0]!.id;
  const userId = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, 'auditor@example.test', 'Auditor') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const workspaceId = (
    await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'main', 'Main') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const ownerRole = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Project Owner'`)
  ).rows[0]!.id;
  const auditorRole = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Auditor'`)
  ).rows[0]!.id;
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, userId, ownerRole, workspaceId],
  );
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
    [tenantId, userId, auditorRole],
  );
  const mapper = createClaimMapper({ pool: db.appPool });
  const sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
  const identity: VerifiedIdentity = {
    subject: 'audit-e2e',
    email: 'auditor@example.test',
    displayName: 'Auditor',
    tenantHints: [tenantId],
    assurance: 'MFA',
  };
  const session = await sessions.create(identity);
  return { tenantId, userId, workspaceId, sessionToken: session.token, auditSessionToken: session.token, sessions };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  const seeded = await seed();
  fx = {
    tenantId: seeded.tenantId,
    userId: seeded.userId,
    workspaceId: seeded.workspaceId,
    sessionToken: seeded.sessionToken,
    auditSessionToken: seeded.auditSessionToken,
  };
  configureDatabase(db.appPool);
  const mapper = createClaimMapper({ pool: db.appPool });
  const sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const { ProjectService } = await import('../../packages/tenant-project/src/project-service.js');
  const projectService = new ProjectService({ memberships, audit, requestId: 'e2e-request' });
  const csrf = () => 'audit-e2e-csrf-token-'.padEnd(40, 'x');
  server = createApiServer({
    authController: new AuthController({
      sessionService: sessions,
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: csrf,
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

const headers = () => ({
  cookie: `__Host-doctest_session=${fx.sessionToken}`,
  'x-csrf-token': 'audit-e2e-csrf-token-'.padEnd(40, 'x'),
});

describe('project creation audit hook', () => {
  it('appends a verifiable audit event when a project is created through the API', async () => {
    const response = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: { ...headers(), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Audited', workspaceId: WorkspaceIdSchema.parse(fx.workspaceId) }),
    });
    expect(response.status).toBe(201);
    const created = (await response.json()) as { id: string };

    const events = await db.pool.query(
      `select id, tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
              target_id, occurred_at, request_id, metadata, previous_hash, event_hash
       from audit_events where tenant_id = $1 order by sequence`,
      [fx.tenantId],
    );
    expect(events.rows).toHaveLength(1);
    expect(events.rows[0]).toMatchObject({
      project_id: created.id,
      actor_id: fx.userId,
      action: 'project.created',
      request_id: 'e2e-request',
      previous_hash: null,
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
  });

  it('exposes the auditor read path with verification and no mutation', async () => {
    const response = await fetch(`${baseUrl}/api/v1/audit-events/verify?page=1&pageSize=20`, {
      headers: headers(),
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: unknown[]; verification: { valid: boolean } };
    expect(body.data).toHaveLength(1);
    expect(body.verification).toEqual({ valid: true, checkedEvents: 1 });

    const mutation = await fetch(`${baseUrl}/api/v1/audit-events`, {
      method: 'POST',
      headers: { ...headers(), 'content-type': 'application/json' },
      body: '{}',
    });
    expect(mutation.status).toBe(404);
  });
});
