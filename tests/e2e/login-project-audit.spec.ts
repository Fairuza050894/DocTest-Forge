import { once } from 'node:events';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import {
  createClaimMapper,
  createSessionService,
} from '../../packages/identity-access/src/index.js';
import { MembershipDirectory } from '../../packages/tenant-project/src/membership-service.js';
import { ProjectService } from '../../packages/tenant-project/src/project-service.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

interface Fixture {
  tenantId: string;
  userId: string;
  workspaceId: string;
  projectId: string;
  sessionToken: string;
  sessionId: string;
}

let db: DisposableDatabase;
let fx: Fixture;
let baseUrl: string;
let server: ReturnType<typeof createApiServer>;

async function seedFixture(): Promise<Fixture> {
  const tenantId = (
    await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ('e2e', 'E2E') returning id`,
    )
  ).rows[0]!.id;
  const userId = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, 'e2e@example.test', 'E2E') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const workspaceId = (
    await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'main', 'Main') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const projectId = (
    await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'Seeded') returning id`,
      [tenantId, workspaceId],
    )
  ).rows[0]!.id;
  const roleId = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Project Owner'`)
  ).rows[0]!.id;
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, userId, roleId, workspaceId],
  );
  const mapper = createClaimMapper({ pool: db.appPool });
  const sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
  const identity: VerifiedIdentity = {
    subject: 'e2e-sub',
    email: 'e2e@example.test',
    displayName: 'E2E',
    tenantHints: [tenantId],
    assurance: 'MFA',
  };
  const session = await sessions.create(identity);
  return {
    tenantId,
    userId,
    workspaceId,
    projectId,
    sessionToken: session.token,
    sessionId: session.id,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
  const mapper = createClaimMapper({ pool: db.appPool });
  const sessions = createSessionService({ claimMapper: mapper, pool: db.appPool });
  const memberships = new MembershipDirectory();
  const projects = new ProjectService({ memberships });
  server = createApiServer({
    authController: new AuthController({
      sessionService: sessions,
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: () => 'e2e-csrf-token-'.padEnd(40, 'x'),
    }),
    projectsController: new ProjectsController({ projectService: projects }),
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

function cookieHeader(): string {
  return `__Host-doctest_session=${fx.sessionToken}`;
}

describe('login to project e2e smoke', () => {
  it('authenticates the session cookie and returns the server-resolved identity', async () => {
    const response = await fetch(`${baseUrl}/api/v1/me`, {
      headers: { cookie: cookieHeader() },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: UserIdSchema.parse(fx.userId),
      tenantId: TenantIdSchema.parse(fx.tenantId),
      roles: ['Project Owner'],
    });
  });

  it('creates a project with CSRF protection, then lists and reads it', async () => {
    const csrf = 'e2e-csrf-token-'.padEnd(40, 'x');
    const create = await fetch(`${baseUrl}/api/v1/projects`, {
      method: 'POST',
      headers: {
        cookie: cookieHeader(),
        'x-csrf-token': csrf,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        name: 'From E2E',
        workspaceId: WorkspaceIdSchema.parse(fx.workspaceId),
      }),
    });
    expect(create.status).toBe(201);
    const created = (await create.json()) as { id: string };
    expect(created.id).toBeTruthy();

    const list = await fetch(`${baseUrl}/api/v1/projects`, {
      headers: { cookie: cookieHeader() },
    });
    expect(list.status).toBe(200);
    const page = (await list.json()) as { data: { id: string }[]; pagination: { totalItems: number } };
    expect(page.data.map((project) => project.id)).toEqual(
      expect.arrayContaining([created.id, fx.projectId]),
    );
    expect(page.pagination.totalItems).toBe(page.data.length);

    const read = await fetch(`${baseUrl}/api/v1/projects/${created.id}`, {
      headers: { cookie: cookieHeader() },
    });
    expect(read.status).toBe(200);
    // Task 6 adds the audit-event assertion for this flow.
  });

  it('clears the session cookie on logout and rejects reuse', async () => {
    const secondDb = await createDisposableDatabase();
    try {
      const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          cookie: cookieHeader(),
          'x-csrf-token': 'e2e-csrf-token-'.padEnd(40, 'x'),
        },
      });
      expect(response.status).toBe(204);
      const clearedCookie = response.headers.get('set-cookie') ?? '';
      expect(clearedCookie).toContain('__Host-doctest_session=;');
      expect(clearedCookie).toContain('Max-Age=0');
      expect(clearedCookie).toContain('HttpOnly');
      expect(clearedCookie).toContain('Secure');
      const reuse = await fetch(`${baseUrl}/api/v1/me`, {
        headers: { cookie: cookieHeader() },
      });
      expect(reuse.status).toBe(401);
    } finally {
      await secondDb.cleanup();
    }
  });
});
