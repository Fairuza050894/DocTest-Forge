import { once } from 'node:events';
import vm from 'node:vm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createWebServer } from '../../apps/web/src/server.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { DemoAuthController } from '../../apps/api/src/auth/demo-auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from '../../packages/contracts/src/index.js';
import { HealthController } from '../../apps/api/src/health/health.controller.js';

let apiServer: ReturnType<typeof createApiServer>;
let webServer: ReturnType<typeof createWebServer>;
let webUrl: string;

const tenantId = TenantIdSchema.parse('10000000-0000-4000-8000-000000000001');
const userId = UserIdSchema.parse('10000000-0000-4000-8000-000000000011');
const workspaceId = WorkspaceIdSchema.parse('10000000-0000-4000-8000-000000000021');
const projectId = ProjectIdSchema.parse('10000000-0000-4000-8000-000000000031');
const csrfToken = 'web-bff-csrf-token-'.padEnd(40, 'z');
const sessionToken = 'bff-test-session-token';

beforeAll(async () => {
  apiServer = createApiServer({
    authController: new AuthController({
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: () => csrfToken,
      sessionService: {
        resolve: async (token) =>
          token === sessionToken
            ? {
                id: 'sess-bff',
                tenantId,
                userId,
                user: { id: userId, tenantId, email: 'qa@example.test', displayName: 'QA' },
                roles: ['QA Engineer'],
                workspaceIds: [workspaceId],
                expiresAt: '2099-01-01T00:00:00.000Z',
              }
            : null,
        revoke: async () => undefined,
      },
    }),
    demoAuthController: new DemoAuthController({
      enabled: true,
      csrfTokenFactory: () => csrfToken,
      sessionService: {
        create: async () => {
          throw new Error('unused');
        },
      },
    }),
    projectsController: new ProjectsController({
      projectService: {
        create: async (input) => ({
          id: projectId,
          tenantId,
          workspaceId: input.workspaceId,
          name: input.name,
          description: input.description ?? null,
          createdAt: '2026-12-28T00:00:00.000Z',
          updatedAt: '2026-12-28T00:00:00.000Z',
          permissions: ['project:read'],
        }),
        list: async () => ({
          data: [],
          pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
        }),
        getById: async () => null,
      },
    }),
    healthController: new HealthController(),
    enterpriseV2Controller: {
      canProvisionTenant: () => false,
      downloadExecutiveReportPdf: async () => {
        const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF\n', 'latin1');
        return {
          status: 200,
          rawBody: pdf,
          headers: {
            'content-type': 'application/pdf',
            'content-disposition': 'attachment; filename="executive-report.pdf"',
            'content-length': String(pdf.length),
          },
        };
      },
    } as never,
    allowedOrigins: [],
  });
  apiServer.listen(0, '127.0.0.1');
  await once(apiServer, 'listening');
  const apiAddress = apiServer.address();
  if (!apiAddress || typeof apiAddress === 'string') throw new Error('Expected API port');

  webServer = createWebServer({ apiBaseUrl: `http://127.0.0.1:${apiAddress.port}` });
  webServer.listen(0, '127.0.0.1');
  await once(webServer, 'listening');
  const webAddress = webServer.address();
  if (!webAddress || typeof webAddress === 'string') throw new Error('Expected web port');
  webUrl = `http://127.0.0.1:${webAddress.port}`;
});

afterAll(async () => {
  if (webServer) {
    const closed = once(webServer, 'close');
    webServer.close();
    webServer.closeAllConnections();
    await closed;
  }
  if (apiServer) {
    const closed = once(apiServer, 'close');
    apiServer.close();
    apiServer.closeAllConnections();
    await closed;
  }
});

describe('web console & BFF proxy', () => {
  it('serves healthz, HTML shell, stylesheet, manual module, and syntactically valid client JS', async () => {
    const health = await fetch(`${webUrl}/healthz`);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ status: 'ok' });

    const html = await fetch(`${webUrl}/`);
    expect(html.status).toBe(200);
    expect(html.headers.get('x-content-type-options')).toBe('nosniff');
    expect(html.headers.get('x-frame-options')).toBe('DENY');
    const htmlText = await html.text();
    expect(htmlText).toContain('/assets/manual.js');
    expect(htmlText).toContain('/assets/app.js');

    const css = await fetch(`${webUrl}/assets/app.css`);
    expect(css.status).toBe(200);
    expect(await css.text()).toContain('--accent');

    const manual = await fetch(`${webUrl}/assets/manual.js`);
    expect(manual.status).toBe(200);
    const manualCode = await manual.text();
    const sandbox: Record<string, unknown> = {};
    sandbox.globalThis = sandbox;
    vm.runInNewContext(manualCode, sandbox);
    const manualObj = sandbox.__DOCTEST_MANUAL__ as { en: { chapters: unknown[] }; id: { chapters: unknown[] } };
    expect(manualObj.en.chapters).toHaveLength(8);
    expect(manualObj.id.chapters).toHaveLength(8);

    const js = await fetch(`${webUrl}/assets/app.js`);
    expect(js.status).toBe(200);
    const jsCode = await js.text();
    expect(jsCode.length).toBeGreaterThan(20_000);
    expect(() => new vm.Script(jsCode, { filename: 'app.js' })).not.toThrow();
  });

  it('proxies /api/v1 requests translating browser session cookie to __Host-doctest_session and forwarding CSRF', async () => {
    const health = await fetch(`${webUrl}/api/v1/health`);
    expect(health.status).toBe(200);

    const unauth = await fetch(`${webUrl}/api/v1/me`);
    expect(unauth.status).toBe(401);

    const me = await fetch(`${webUrl}/api/v1/me`, {
      headers: { cookie: `doctest_web_session=${sessionToken}` },
    });
    expect(me.status).toBe(200);
    expect(me.headers.get('x-csrf-token')).toBe(csrfToken);
    expect(await me.json()).toMatchObject({ email: 'qa@example.test', roles: ['QA Engineer'] });

    const created = await fetch(`${webUrl}/api/v1/projects`, {
      method: 'POST',
      headers: {
        cookie: `doctest_web_session=${sessionToken}`,
        'x-csrf-token': csrfToken,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ name: 'BFF Project', workspaceId }),
    });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ name: 'BFF Project' });

    const pdfRes = await fetch(`${webUrl}/api/v1/projects/${projectId}/executive-report.pdf`, {
      headers: { cookie: `doctest_web_session=${sessionToken}` },
    });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('content-type')).toBe('application/pdf');
    expect(pdfRes.headers.get('content-disposition')).toBe('attachment; filename="executive-report.pdf"');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    expect(pdfRes.headers.get('content-length')).toBe(String(pdfBuf.length));
    expect(pdfBuf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
    expect(pdfBuf.toString('latin1')).toContain('%%EOF');
  });
});
