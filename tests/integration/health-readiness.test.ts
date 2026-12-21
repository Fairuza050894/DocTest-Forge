import { once } from 'node:events';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HealthResponseSchema } from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { HealthController } from '../../apps/api/src/health/health.controller.js';
import { WorkerRuntime } from '../../apps/worker/src/worker-runtime.js';
import { InProcessWorkflowRunner } from '../../packages/platform/src/workflow.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';

let db: DisposableDatabase;

beforeAll(async () => {
  db = await createDisposableDatabase();
});

afterAll(async () => {
  await db?.cleanup();
});

describe('health and readiness', () => {
  it('reports liveness 200 while readiness reflects the real database', async () => {
    const controller = new HealthController({ database: db.appPool });
    expect(controller.liveness()).toEqual({
      status: 200,
      body: expect.objectContaining({ status: 'ok' }),
    });
    const ready = await controller.readiness();
    expect(ready.status).toBe(200);
    expect(HealthResponseSchema.parse(ready.body)).toMatchObject({
      status: 'ok',
      dependencies: { database: 'ok' },
    });
  });

  it('returns 503 with no secret leakage when the database is unreachable', async () => {
    const broken = new Pool({
      connectionString: 'postgresql://127.0.0.1:1/does-not-exist',
      connectionTimeoutMillis: 200,
    });
    const controller = new HealthController({ database: broken, timeoutMs: 100 });
    const ready = await controller.readiness();
    expect(ready.status).toBe(503);
    expect(ready.body).toEqual({
      status: 'unavailable',
      checkedAt: expect.any(String),
      dependencies: { database: 'unavailable' },
    });
    expect(JSON.stringify(ready.body)).not.toContain('postgresql://');
    await broken.end().catch(() => undefined);
  });

  it('serves health/readiness through the API boundary with the OpenAPI shape', async () => {
    const health = new HealthController({ database: db.appPool });
    const server = createApiServer({
      authController: new AuthController({
        cookieName: '__Host-doctest_session',
        sessionService: { resolve: async () => null, revoke: async () => undefined },
      }),
      projectsController: new ProjectsController({
        projectService: {
          create: async () => {
            throw new Error('unused');
          },
          list: async () => ({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } }),
          getById: async () => null,
        },
      }),
      healthController: health,
      allowedOrigins: [],
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('expected tcp address');
    try {
      const base = `http://127.0.0.1:${address.port}`;
      const live = await fetch(`${base}/api/v1/health`);
      expect(live.status).toBe(200);
      expect(HealthResponseSchema.parse(await live.json())).toMatchObject({ status: 'ok' });
      const ready = await fetch(`${base}/api/v1/ready`);
      expect(ready.status).toBe(200);
      expect(HealthResponseSchema.parse(await ready.json())).toMatchObject({
        status: 'ok',
        dependencies: { database: 'ok' },
      });
    } finally {
      server.close();
      await once(server, 'close');
    }
  });
});

describe('worker startup', () => {
  it('refuses to hand out a runner until dependency checks pass', async () => {
    const runtime = new WorkerRuntime({
      workflows: new InProcessWorkflowRunner(),
      readinessChecks: [async () => 'ok'],
    });
    expect(() => runtime.runner()).toThrow(/not started/);
    await expect(runtime.startup()).resolves.toEqual({ ready: true, dependencies: { 'dependency-1': 'ok' } });
    expect(runtime.runner()).toBeInstanceOf(InProcessWorkflowRunner);
  });

  it('fails closed when a dependency is unavailable', async () => {
    const runtime = new WorkerRuntime({
      workflows: new InProcessWorkflowRunner(),
      readinessChecks: [async () => 'degraded', async () => Promise.reject(new Error('secret'))],
    });
    const result = await runtime.startup();
    expect(result).toEqual({
      ready: false,
      dependencies: { 'dependency-1': 'degraded', 'dependency-2': 'unavailable' },
    });
    expect(() => runtime.runner()).toThrow(/not started/);
    expect(JSON.stringify(result)).not.toContain('secret');
  });
});
