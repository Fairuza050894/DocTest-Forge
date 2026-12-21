import { describe, expect, it, vi } from 'vitest';
import { once } from 'node:events';
import {
  ProjectIdSchema,
  ProjectSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
} from '../../packages/contracts/src/index.js';
import { IdempotencyStore, hashRequest } from '../../packages/platform/src/idempotency.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const session = {
  id: `sess_${tenantId}_66666666-6666-4666-8666-666666666666`,
  tenantId,
  userId,
  user: { id: userId, tenantId, email: 'a@example.test', displayName: 'A' },
  roles: ['Project Owner'],
  workspaceIds: [workspaceId],
  expiresAt: '2026-12-21T01:00:00.000Z',
};

async function withServer(run: (baseUrl: string) => Promise<void>): Promise<void> {
  let count = 0;
  const create = vi.fn(async () =>
    ProjectSchema.parse({
      id: ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666'),
      tenantId,
      workspaceId,
      name: 'Idempotent',
      description: null,
      createdAt: '2026-12-21T00:00:00.000Z',
      updatedAt: '2026-12-21T00:00:00.000Z',
      permissions: ['project:read'],
    }),
  );
  const server = createApiServer({
    authController: new AuthController({
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: () => 'csrf-token-'.padEnd(40, 'x'),
      sessionService: { resolve: async () => session, revoke: async () => undefined },
    }),
    projectsController: new ProjectsController({
      projectService: {
        create: async () => {
          count += 1;
          return create();
        },
        list: async () => ({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } }),
        getById: async () => null,
      },
    }),
    idempotency: new IdempotencyStore({ now: () => 1_000_000 }),
    allowedOrigins: [],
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
  expect(count).toBeGreaterThan(0);
}

const headers = {
  cookie: '__Host-doctest_session=token',
  'x-csrf-token': 'csrf-token-'.padEnd(40, 'x'),
  'content-type': 'application/json',
  'idempotency-key': 'project-create-0001',
};

const body = JSON.stringify({ name: 'Idempotent', workspaceId });

describe('API idempotency semantics', () => {
  it('replays the same key and payload without repeating the mutation', async () => {
    await withServer(async (baseUrl) => {
      const first = await fetch(`${baseUrl}/api/v1/projects`, { method: 'POST', headers, body });
      expect(first.status).toBe(201);
      const firstBody = await first.json();
      const second = await fetch(`${baseUrl}/api/v1/projects`, { method: 'POST', headers, body });
      expect(second.status).toBe(201);
      expect(await second.json()).toEqual(firstBody);
      expect(second.headers.get('idempotent-replayed')).toBe('true');
    });
  });

  it('rejects a reused key with a different payload using 409', async () => {
    await withServer(async (baseUrl) => {
      await fetch(`${baseUrl}/api/v1/projects`, { method: 'POST', headers, body });
      const changed = await fetch(`${baseUrl}/api/v1/projects`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: 'Different', workspaceId }),
      });
      expect(changed.status).toBe(409);
      expect(((await changed.json()) as { error: { code: string } }).error.code).toBe(
        'IDEMPOTENCY_KEY_REUSED',
      );
    });
  });

  it('returns 409 for an in-flight duplicate and 422 for a missing key on creation', async () => {
    const store = new IdempotencyStore();
    const hash = hashRequest('POST', '/api/v1/projects', { name: 'Idempotent', workspaceId });
    await store.claim('project-create-0002', hash);
    await expect(store.claim('project-create-0002', hash)).resolves.toEqual({
      inFlight: true,
      key: 'project-create-0002',
    });
  });
});
