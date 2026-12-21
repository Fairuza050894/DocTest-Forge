import { once } from 'node:events';
import { describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  ProjectSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
} from '../../packages/contracts/src/index.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');

const session = {
  id: `sess_${tenantId}_66666666-6666-4666-8666-666666666666`,
  tenantId,
  userId,
  user: { id: userId, tenantId, email: 'owner@example.test', displayName: 'Owner' },
  roles: ['Project Owner'],
  workspaceIds: [workspaceId],
  expiresAt: '2026-12-21T00:00:00.000Z',
};

const project = ProjectSchema.parse({
  id: projectId,
  tenantId,
  workspaceId,
  name: 'API Project',
  description: null,
  createdAt: '2026-12-20T12:00:00.000Z',
  updatedAt: '2026-12-20T12:00:00.000Z',
  permissions: ['tenant:read', 'workspace:read', 'project:read'],
});

async function withServer(
  run: (baseUrl: string) => Promise<void>,
  options: { rateLimit?: { consume(key: string): boolean } } = {},
): Promise<void> {
  const authController = new AuthController({
    cookieName: '__Host-doctest_session',
    csrfTokenFactory: () => 'csrf-token-'.padEnd(40, 'x'),
    sessionService: {
      resolve: async (token) => (token === 'valid-token' ? session : null),
      revoke: async () => undefined,
    },
  });
  const projectService = {
    create: async () => project,
    list: async () => ({
      data: [project],
      pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
    }),
    getById: async (id: string) => (id === project.id ? project : null),
  };
  const server = createApiServer({
    authController,
    projectsController: new ProjectsController({ projectService }),
    allowedOrigins: ['https://app.example.test'],
    rateLimit: options.rateLimit,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('expected tcp address');
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, 'close');
  }
}

const authHeaders = {
  cookie: '__Host-doctest_session=valid-token',
  'x-csrf-token': 'csrf-token-'.padEnd(40, 'x'),
};

describe('API boundary', () => {
  it('rejects unauthenticated project access with the structured envelope', async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/projects`);
      expect(response.status).toBe(401);
      expect(response.headers.get('x-request-id')).toBeTruthy();
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await response.json()).toEqual({
        error: { code: 'UNAUTHENTICATED', message: 'Authentication is required' },
      });
    });
  });

  it('returns the current identity from the server session only', async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/me`, { headers: authHeaders });
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ id: session.userId, roles: ['Project Owner'] });
    });
  });

  it('lists with pagination and validates malformed query input', async () => {
    await withServer(async (baseUrl) => {
      const ok = await fetch(`${baseUrl}/api/v1/projects?page=1&pageSize=20`, {
        headers: authHeaders,
      });
      expect(ok.status).toBe(200);
      expect(await ok.json()).toMatchObject({ pagination: { page: 1, pageSize: 20 } });

      const bad = await fetch(`${baseUrl}/api/v1/projects?page=nope`, { headers: authHeaders });
      expect(bad.status).toBe(422);
      expect(((await bad.json()) as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR');
    });
  });

  it('creates projects only with CSRF protection and returns 201', async () => {
    await withServer(async (baseUrl) => {
      const missingCsrf = await fetch(`${baseUrl}/api/v1/projects`, {
        method: 'POST',
        headers: { cookie: authHeaders.cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'API Project', workspaceId: WorkspaceIdSchema.parse(project.workspaceId) }),
      });
      expect(missingCsrf.status).toBe(403);
      expect(((await missingCsrf.json()) as { error: { code: string } }).error.code).toBe('CSRF_FAILED');

      const created = await fetch(`${baseUrl}/api/v1/projects`, {
        method: 'POST',
        headers: { ...authHeaders, 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'API Project', workspaceId: WorkspaceIdSchema.parse(project.workspaceId) }),
      });
      expect(created.status).toBe(201);
      expect(await created.json()).toMatchObject({ id: project.id });
    });
  });

  it('hides a guessed foreign project ID behind 404', async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/api/v1/projects/77777777-7777-4777-8777-777777777777`,
        { headers: authHeaders },
      );
      expect(response.status).toBe(404);
      expect(((await response.json()) as { error: { code: string } }).error.code).toBe('NOT_FOUND');
    });
  });

  it('sets explicit CORS only for configured origins and rejects others', async () => {
    await withServer(async (baseUrl) => {
      const allowed = await fetch(`${baseUrl}/api/v1/me`, {
        headers: { ...authHeaders, origin: 'https://app.example.test' },
      });
      expect(allowed.headers.get('access-control-allow-origin')).toBe('https://app.example.test');
      expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');

      const denied = await fetch(`${baseUrl}/api/v1/me`, {
        headers: { ...authHeaders, origin: 'https://evil.example.test' },
      });
      expect(denied.status).toBe(403);
      expect(((await denied.json()) as { error: { code: string } }).error.code).toBe('CORS_ORIGIN_DENIED');
    });
  });

  it('invokes the rate limit hook before routing', async () => {
    let calls = 0;
    await withServer(
      async (baseUrl) => {
        const response = await fetch(`${baseUrl}/api/v1/me`, { headers: authHeaders });
        expect(response.status).toBe(429);
        expect(calls).toBe(1);
      },
      { rateLimit: { consume: () => { calls += 1; return false; } } },
    );
  });
});
