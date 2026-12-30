import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BrownfieldDiscoveryPageSchema,
  BrownfieldDiscoverySchema,
  EscalateQaJourneyResultSchema,
  ProjectMonitoringOverviewSchema,
  PromoteBrownfieldResultSchema,
  ProvisionedTenantSchema,
  QaJourneyPageSchema,
  QaJourneySchema,
  TelemetryIncidentSchema,
} from '../../packages/contracts/src/index.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import {
  DEMO_TENANT_IDS,
  seedEnterpriseDemoData,
} from '../../packages/database/src/demo-seed.js';
import { createScopedRepositories } from '../../packages/database/src/scoped-repositories.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import {
  SessionService,
  createClaimMapper,
  createSessionService,
} from '../../packages/identity-access/src/index.js';
import { MembershipDirectory, ProjectService } from '../../packages/tenant-project/src/index.js';
import { IdempotencyStore } from '../../packages/platform/src/index.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { DemoAuthController } from '../../apps/api/src/auth/demo-auth.controller.js';
import { AuditController } from '../../apps/api/src/audit/audit.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { EnterpriseV2Service } from '../../apps/api/src/enterprise-v2/enterprise-v2.service.js';
import { EnterpriseV2Controller } from '../../apps/api/src/enterprise-v2/enterprise-v2.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

let db: DisposableDatabase;
let server: ReturnType<typeof createApiServer>;
let baseUrl: string;
let mockSpaServer: Server;
let mockSpaOrigin: string;
let mockAuthServer: Server;
let mockAuthOrigin: string;
let authLoginAttempts = 0;
const EPHEMERAL_TEST_PASS = 'Ephem3ral-Vault-Pass!99';
const SYNTHETIC_MAPS_KEY = `AIza${'B'.repeat(35)}`;
const csrf = 'enterprise-v2-csrf-'.padEnd(40, 'k');
const tenantA = DEMO_TENANT_IDS[0];
const tenantB = DEMO_TENANT_IDS[1];

let projectAId: string;
let projectBId: string;
let publicationAId: string;
let adminACookie = '';
let qaACookie = '';
let redteamACookie = '';
let viewerACookie = '';
let adminBCookie = '';

async function createPersonaSession(tenantId: string, role: string): Promise<string> {
  const row = (
    await db.pool.query<{ user_id: string }>(
      `select m.user_id from memberships m
       join roles r on r.id = m.role_id
       where m.tenant_id = $1 and r.name = $2
       limit 1`,
      [tenantId, role],
    )
  ).rows[0]!;
  const sessionId = randomUUID();
  const token = `v1.${tenantId}.${sessionId}.${randomBytes(32).toString('base64url')}`;
  await db.pool.query(
    `insert into sessions (id, tenant_id, user_id, token_hash, expires_at)
     values ($1, $2, $3, $4, $5)`,
    [sessionId, tenantId, row.user_id, createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 3600_000)],
  );
  return `__Host-doctest_session=${token}`;
}

const headers = (cookie: string, idempotencyKey?: string): Record<string, string> => ({
  cookie,
  'x-csrf-token': csrf,
  'content-type': 'application/json',
  ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
});

beforeAll(async () => {
  db = await createDisposableDatabase();
  await seedEnterpriseDemoData(db.pool);
  configureDatabase(db.appPool);

  projectAId = (
    await db.pool.query<{ id: string }>(
      `select id from projects where tenant_id = $1 and name like 'QRIS%' limit 1`,
      [tenantA],
    )
  ).rows[0]!.id;
  projectBId = (
    await db.pool.query<{ id: string }>(
      `select id from projects where tenant_id = $1 limit 1`,
      [tenantB],
    )
  ).rows[0]!.id;
  publicationAId = (
    await db.pool.query<{ id: string }>(
      `select id from documentation_publications where tenant_id = $1 and project_id = $2 limit 1`,
      [tenantA, projectAId],
    )
  ).rows[0]!.id;

  mockSpaServer = createServer((req, res) => {
    const reqUrl = (req.url ?? '/').split('?')[0];
    if (reqUrl === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-powered-by': 'Nuxt' });
      res.end(
        [
          '<!DOCTYPE html><html><head>',
          '<link rel="modulepreload" href="/_nuxt/entry.js">',
          '<script type="module" src="/_nuxt/entry.js"></script>',
          '</head><body><div id="__nuxt" data-ssr="false"></div>',
          `<script>window.__NUXT__={config:{public:{appVersion:"2.0.0",siteUrl:"http://10.10.15.75:3100",googleMapsKey:"${SYNTHETIC_MAPS_KEY}",googleMapsMapId:"DEMO_MAP_ID",i18n:{locales:[{code:"id"},{code:"en"}]}}}}</script>`,
          '</body></html>',
        ].join(''),
      );
      return;
    }
    if (reqUrl === '/_nuxt/entry.js') {
      res.writeHead(200, { 'content-type': 'application/javascript' });
      res.end(
        'const routes=[{path:`/login`,component:()=>import("./login.js")},{path:`/tracking/:id()`},{path:`/shipmentactivity`},{path:`/driverinspection`}];' +
          'async function f(){await fetch(`/api/_auth/session`);await fetch(`/api/auth/login`);}',
      );
      return;
    }
    if (reqUrl === '/_nuxt/login.js') {
      res.writeHead(200, { 'content-type': 'application/javascript' });
      res.end('import "./LoginForm.js"; export default { name: `login` };');
      return;
    }
    if (reqUrl === '/_nuxt/LoginForm.js') {
      res.writeHead(200, { 'content-type': 'application/javascript' });
      res.end(
        'const el={id:`username`,type:`text`,placeholder:`User ID`};' +
          'const pw={id:`password`,type:`password`,placeholder:`Sandi`};' +
          'const forgot={href:`http://servicedesk.example.org/`};' +
          'const redir=q.redirect.startsWith(`/`)?q.redirect:`/home`;' +
          'const btn={type:`submit`,ariaLabel:`Masuk`};',
      );
      return;
    }
    res.writeHead(404);
    res.end('not found');
  });
  mockSpaServer.listen(0, '127.0.0.1');
  await once(mockSpaServer, 'listening');
  const spaAddr = mockSpaServer.address();
  if (!spaAddr || typeof spaAddr === 'string') throw new Error('Expected SPA mock port');
  mockSpaOrigin = `http://127.0.0.1:${spaAddr.port}`;

  mockAuthServer = createServer((req, res) => {
    const reqUrl = (req.url ?? '/').split('?')[0];
    const hasSession = Boolean(req.headers.cookie?.includes('sid=ok_session_1'));
    if (reqUrl === '/' || reqUrl === '/login') {
      if (req.method === 'POST' && reqUrl === '/login') {
        authLoginAttempts += 1;
        let body = '';
        req.on('data', (chunk: Buffer) => {
          body += chunk.toString('utf8');
        });
        req.on('end', () => {
          const params = new URLSearchParams(body);
          if (params.get('username') === 'qa_lead' && params.get('password') === EPHEMERAL_TEST_PASS) {
            res.writeHead(302, {
              'set-cookie': 'sid=ok_session_1; HttpOnly; Path=/',
              location: '/dashboard',
            });
            res.end();
            return;
          }
          res.writeHead(401, { 'content-type': 'text/html; charset=utf-8' });
          res.end(
            '<!DOCTYPE html><html><head><title>Login Failed</title></head><body>' +
              '<div role="alert">Invalid credentials</div>' +
              '<form action="/login" method="POST"><input id="username" name="username" type="text" />' +
              '<input id="password" name="password" type="password" /><button type="submit">Sign In</button></form></body></html>',
          );
        });
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(
        '<!DOCTYPE html><html><head><title>Control Tower Login</title></head><body>' +
          '<div role="tablist"><button type="button" role="tab" onclick="document.getElementById(\'role-in\').value=\'Pancaran\'">Pancaran</button>' +
          '<button type="button" role="tab" onclick="document.getElementById(\'role-in\').value=\'External\'">External</button></div>' +
          '<form action="/login" method="POST">' +
          '<input id="role-in" name="role" type="hidden" value="" />' +
          '<label for="username">User ID</label><input id="username" name="username" type="text" />' +
          '<label for="password">Password</label><input id="password" name="password" type="password" />' +
          '<button type="submit">Sign In</button></form></body></html>',
      );
      return;
    }
    if (reqUrl === '/logout') {
      res.writeHead(302, { 'set-cookie': 'sid=; Max-Age=0; Path=/', location: '/login' });
      res.end();
      return;
    }
    if (reqUrl === '/api/shipments') {
      if (!hasSession) {
        res.writeHead(401, { 'content-type': 'application/json' });
        res.end('{"error":"unauthorized"}');
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"items":[{"id":"SHP-01","status":"IN_TRANSIT"}]}');
      return;
    }
    if (reqUrl === '/dashboard' || reqUrl === '/shipments' || reqUrl === '/audit-settings' || reqUrl === '/rea-operations') {
      if (!hasSession) {
        res.writeHead(302, { location: '/login' });
        res.end();
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      if (reqUrl === '/dashboard') {
        res.end(
          '<!DOCTYPE html><html><head><title>Operations Dashboard</title></head><body>' +
            '<nav><a href="/shipments">Shipments</a><a href="/audit-settings">Audit Settings</a><a href="/logout">Logout</a>' +
            '<button type="button" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',\'true\');document.getElementById(\'rea-sub\').innerHTML=\'<a href=/rea-operations>REA Operations</a>\'">REA Menu</button>' +
            '<div id="rea-sub"></div></nav>' +
            '<form id="dispatch-filter"><input id="awb-search" name="awb" placeholder="Search AWB"/><button type="submit">Filter Dispatch</button></form>' +
            '<script>fetch("/api/shipments").catch(function(){});</script></body></html>',
        );
      } else if (reqUrl === '/rea-operations') {
        res.end(
          '<!DOCTYPE html><html><head><title>REA Operations</title></head><body>' +
            '<button data-testid="rea-dispatch-btn">Verify Dispatch</button></body></html>',
        );
      } else if (reqUrl === '/shipments') {
        res.end(
          '<!DOCTYPE html><html><head><title>Active Shipments</title></head><body>' +
            '<nav><a href="/dashboard">Dashboard</a><a href="/audit-settings">Audit Settings</a></nav>' +
            '<button data-testid="export-manifest-btn">Export Manifest</button></body></html>',
        );
      } else {
        res.end(
          '<!DOCTYPE html><html><head><title>Audit Settings</title></head><body>' +
            '<button aria-label="Verify Ledger">Verify Ledger</button></body></html>',
        );
      }
      return;
    }
    res.writeHead(404);
    res.end('not found');
  });
  mockAuthServer.listen(0, '127.0.0.1');
  await once(mockAuthServer, 'listening');
  const authAddr = mockAuthServer.address();
  if (!authAddr || typeof authAddr === 'string') throw new Error('Expected Auth mock port');
  mockAuthOrigin = `http://127.0.0.1:${authAddr.port}`;

  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const projects = new ProjectService({ memberships, audit, requestId: 'v2-test' });
  const sessions = createSessionService({ claimMapper: createClaimMapper(), pool: db.appPool });
  const enterpriseV2Service = new EnterpriseV2Service({
    projects,
    audit,
    provisionEnabled: true,
    allowedLoopbackOrigins: [mockSpaOrigin, mockAuthOrigin],
    runInTenant: withTenantTransaction,
    getPool: () => db.appPool,
  });

  server = createApiServer({
    authController: new AuthController({
      sessionService: new SessionService({ pool: db.appPool }),
      cookieName: '__Host-doctest_session',
      csrfTokenFactory: () => csrf,
    }),
    demoAuthController: new DemoAuthController({
      sessionService: sessions,
      enabled: true,
      csrfTokenFactory: () => csrf,
    }),
    projectsController: new ProjectsController({ projectService: projects }),
    enterpriseV2Controller: new EnterpriseV2Controller({ enterpriseV2Service }),
    auditController: new AuditController({
      memberships,
      repositories: (ctx) => createScopedRepositories(ctx as never),
    }),
    idempotency: new IdempotencyStore(),
    allowedOrigins: ['http://localhost:3001'],
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP address');
  baseUrl = `http://127.0.0.1:${address.port}`;

  adminACookie = await createPersonaSession(tenantA, 'Platform Admin');
  qaACookie = await createPersonaSession(tenantA, 'QA Engineer');
  redteamACookie = await createPersonaSession(tenantA, 'Red Team Penetration Testing');
  viewerACookie = await createPersonaSession(tenantA, 'Viewer');
  adminBCookie = await createPersonaSession(tenantB, 'Platform Admin');
});

afterAll(async () => {
  if (mockSpaServer) {
    const closed = once(mockSpaServer, 'close');
    mockSpaServer.close();
    mockSpaServer.closeAllConnections();
    await closed;
  }
  if (mockAuthServer) {
    const closed = once(mockAuthServer, 'close');
    mockAuthServer.close();
    mockAuthServer.closeAllConnections();
    await closed;
  }
  if (server) {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  }
  await db?.cleanup();
});

describe('Enterprise V2 API — Tenants, QA Studio, Brownfield, APM & Native PDF', () => {
  it('provisions a new isolated tenant with 12 personas, registry discovery, genesis audit chain, and rejects duplicates', async () => {
    const payload = {
      name: 'Nusantara Clearing Corp',
      slug: 'nusantara-clearing',
      region: 'APAC-ID',
      industry: 'Financial Infrastructure',
      initialWorkspaceName: 'Core Settlement',
      initialProjectName: 'BI-FAST Settlement v1',
    };
    const res = await fetch(`${baseUrl}/api/v1/tenants`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(res.status).toBe(201);
    const provisioned = ProvisionedTenantSchema.parse(await res.json());
    expect(provisioned.personasProvisioned).toBe(12);
    expect(provisioned.slug).toBe('nusantara-clearing');

    // Duplicate slug -> 409
    const dup = await fetch(`${baseUrl}/api/v1/tenants`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(dup.status).toBe(409);

    // Appears in demo-personas discovery
    const personasRes = await fetch(`${baseUrl}/api/v1/auth/demo-personas`);
    expect(personasRes.status).toBe(200);
    const personas = (await personasRes.json()) as {
      tenants: Array<{ id: string; slug: string; personas: unknown[] }>;
    };
    const found = personas.tenants.find((t) => t.id === provisioned.tenantId);
    expect(found).toBeDefined();
    expect(found!.personas).toHaveLength(12);

    // Verify genesis audit hash chain and telemetry baseline via authenticated HTTP routes
    const newAdminCookie = await createPersonaSession(provisioned.tenantId, 'Platform Admin');
    const verifyRes = await fetch(`${baseUrl}/api/v1/audit-events/verify?page=1&pageSize=100`, {
      headers: { cookie: newAdminCookie },
    });
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as {
      data: unknown[];
      verification: { valid: boolean; checkedEvents: number };
    };
    expect(verifyBody.verification.valid).toBe(true);
    expect(verifyBody.verification.checkedEvents).toBeGreaterThanOrEqual(1);

    const monRes = await fetch(`${baseUrl}/api/v1/projects/${provisioned.projectId}/monitoring`, {
      headers: { cookie: newAdminCookie },
    });
    expect(monRes.status).toBe(200);
    const mon = ProjectMonitoringOverviewSchema.parse(await monRes.json());
    expect(mon.services).toHaveLength(4);
    expect(mon.overallStatus).toBe('healthy');
  });

  it('executes QA human-behavior journeys with self-healing, Playwright spec, RBAC, and tenant isolation', async () => {
    // Seeded journeys present
    const listRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      headers: { cookie: viewerACookie },
    });
    expect(listRes.status).toBe(200);
    const seeded = QaJourneyPageSchema.parse(await listRes.json());
    expect(seeded.data.length).toBeGreaterThanOrEqual(3);

    // Viewer denied execute
    const denied = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(viewerACookie, `qa-deny-${randomUUID()}`),
      body: JSON.stringify({
        title: 'Unauthorized journey',
        targetUrl: 'http://127.0.0.1:3001',
        intentPrompt: 'Verify settlement submit button flow',
        personaProfile: {
          humanLabel: 'Finance Officer',
          typingWpm: 58,
          dwellMsMin: 400,
          dwellMsMax: 1200,
          viewport: '1440x900',
          locale: 'id-ID',
          mouseJitter: 'natural',
          networkProfile: 'fiber_apac',
        },
      }),
    });
    expect(denied.status).toBe(403);

    // QA executes self-healing journey
    const execRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(qaACookie, `qa-run-${randomUUID()}`),
      body: JSON.stringify({
        title: 'Cross-Border Settlement Submit Check',
        targetUrl: 'http://127.0.0.1:3001/#execution',
        intentPrompt: 'Navigate to settlement form, type amount, wait dwell, and click submit button to verify quote.',
        personaProfile: {
          humanLabel: 'SG Treasury Analyst',
          typingWpm: 62,
          dwellMsMin: 450,
          dwellMsMax: 1400,
          viewport: '1440x900',
          locale: 'en-SG',
          mouseJitter: 'cautious',
          networkProfile: 'corp_vpn',
        },
      }),
    });
    expect(execRes.status).toBe(201);
    const journey = QaJourneySchema.parse(await execRes.json());
    expect(journey.steps).toHaveLength(6);
    expect(journey.status).toBe('healed_passed');
    expect(journey.selfHealedCount).toBeGreaterThanOrEqual(1);
    expect(journey.playwrightSpec).toContain('@playwright/test');

    // Cross-tenant RLS blocks Tenant B from seeing Tenant A project journeys
    const crossRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      headers: { cookie: adminBCookie },
    });
    expect([403, 404]).toContain(crossRes.status);
  });

  it('enforces ownership attestation and SSRF blocklist on brownfield discovery, allows blueprint deconstruction, and promotes records', async () => {
    // Missing ownership attestation -> 400
    const noAttest = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(redteamACookie, `bf-noatt-${randomUUID()}`),
      body: JSON.stringify({
        targetUrl: 'https://partner.example.com/portal',
        targetLabel: 'Partner Portal',
        authMode: 'vendor_written_consent',
        ownershipAttested: false,
        attestationNote: 'No consent yet',
      }),
    });
    expect(noAttest.status).toBe(400);

    // SSRF targets MUST be blocked with 400
    for (const blockedUrl of [
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.5/admin',
      'http://192.168.1.10/internal',
      'http://127.0.0.1:5432/',
    ]) {
      const ssrf = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
        method: 'POST',
        headers: headers(redteamACookie, `bf-ssrf-${randomUUID()}`),
        body: JSON.stringify({
          targetUrl: blockedUrl,
          targetLabel: 'Blocked SSRF Probe',
          authMode: 'authorized_internal_division',
          ownershipAttested: true,
          attestationNote: 'Authorized internal test ticket SEC-999',
        }),
      });
      expect(ssrf.status, `Expected SSRF block for ${blockedUrl}`).toBe(400);
    }

    // External vendor URL -> blueprint_deconstruction (zero outbound network probing)
    const createRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-ext-${randomUUID()}`),
      body: JSON.stringify({
        targetUrl: 'https://vendor-clearing.example.com/api/docs',
        targetLabel: 'Vendor Clearing Portal',
        authMode: 'vendor_written_consent',
        ownershipAttested: true,
        attestationNote: 'Written consent letter Ref #VCL-2026-118 on file.',
        observedSnippet: '<html><form action="/login"><input name="email"/></form><a href="/settlements">Settlements</a></html>',
      }),
    });
    expect(createRes.status).toBe(201);
    const disc = BrownfieldDiscoverySchema.parse(await createRes.json());
    expect(disc.inspectionMode).toBe('blueprint_deconstruction');
    expect(disc.routes.length).toBeGreaterThanOrEqual(2);
    expect(disc.inferredRequirements.length).toBeGreaterThanOrEqual(2);

    // Promote into project requirements + architecture artifact
    const promoRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${disc.id}/promote`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-promo-${randomUUID()}`),
      body: JSON.stringify({ createArchitectureArtifact: true, requirementLimit: 2 }),
    });
    expect(promoRes.status).toBe(200);
    const promo = PromoteBrownfieldResultSchema.parse(await promoRes.json());
    expect(promo.status).toBe('promoted');
    expect(promo.requirementsCreated).toBeGreaterThanOrEqual(1);
    expect(promo.artifactCreated).toBe(true);

    // List confirms Tenant A sees seeded + created discoveries, Tenant B isolated
    const listA = BrownfieldDiscoveryPageSchema.parse(
      await (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
          headers: { cookie: viewerACookie },
        })
      ).json(),
    );
    expect(listA.data.length).toBeGreaterThanOrEqual(3);

    const listB = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      headers: { cookie: adminBCookie },
    });
    expect([403, 404]).toContain(listB.status);
  });

  it('tracks APM monitoring telemetry, simulates incidents degrading service health, resolves back to healthy, and enforces RLS', async () => {
    const monRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/monitoring`, {
      headers: { cookie: viewerACookie },
    });
    expect(monRes.status).toBe(200);
    const before = ProjectMonitoringOverviewSchema.parse(await monRes.json());
    expect(before.services).toHaveLength(4);
    expect(before.incidents.length).toBeGreaterThanOrEqual(2);

    const healthyService = before.services.find((s) => s.healthStatus === 'healthy')!;
    const createIncRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/monitoring/incidents`, {
      method: 'POST',
      headers: headers(qaACookie, `inc-sim-${randomUUID()}`),
      body: JSON.stringify({
        serviceId: healthyService.id,
        title: 'Synthetic gateway timeout spike',
        severity: 'sev1',
        errorSignature: 'ERR_GATEWAY_TIMEOUT_504',
        rootCauseNote: 'Simulated surge drill for boardroom APM verification.',
      }),
    });
    expect(createIncRes.status).toBe(201);
    const inc = TelemetryIncidentSchema.parse(await createIncRes.json());
    expect(inc.status).toBe('open');

    const degradedView = ProjectMonitoringOverviewSchema.parse(
      await (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/monitoring`, {
          headers: { cookie: viewerACookie },
        })
      ).json(),
    );
    expect(degradedView.services.find((s) => s.id === healthyService.id)?.healthStatus).toBe('critical');

    // Mitigate -> Resolve restores service back to healthy
    const mitRes = await fetch(`${baseUrl}/api/v1/monitoring/incidents/${inc.id}`, {
      method: 'PATCH',
      headers: headers(qaACookie),
      body: JSON.stringify({ status: 'mitigating' }),
    });
    expect(mitRes.status).toBe(200);

    const resRes = await fetch(`${baseUrl}/api/v1/monitoring/incidents/${inc.id}`, {
      method: 'PATCH',
      headers: headers(qaACookie),
      body: JSON.stringify({ status: 'resolved', rootCauseNote: 'Auto-scaled edge pool restored SLA.' }),
    });
    expect(resRes.status).toBe(200);
    const resolved = TelemetryIncidentSchema.parse(await resRes.json());
    expect(resolved.status).toBe('resolved');
    expect(resolved.resolvedAt).toBeTruthy();

    const afterView = ProjectMonitoringOverviewSchema.parse(
      await (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/monitoring`, {
          headers: { cookie: viewerACookie },
        })
      ).json(),
    );
    expect(afterView.services.find((s) => s.id === healthyService.id)?.healthStatus).toBe('healthy');

    // Tenant B isolated from Tenant A monitoring
    const crossMon = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/monitoring`, {
      headers: { cookie: adminBCookie },
    });
    expect([403, 404]).toContain(crossMon.status);

    // Tenant B's own monitoring works
    const bMon = await fetch(`${baseUrl}/api/v1/projects/${projectBId}/monitoring`, {
      headers: { cookie: adminBCookie },
    });
    expect(bMon.status).toBe(200);
  });

  it('streams valid native PDF 1.4 binaries for both documentation publications and executive boardroom reports', async () => {
    const pubPdf = await fetch(`${baseUrl}/api/v1/documentation-publications/${publicationAId}/pdf`, {
      headers: { cookie: viewerACookie },
    });
    expect(pubPdf.status).toBe(200);
    expect(pubPdf.headers.get('content-type')).toBe('application/pdf');
    expect(pubPdf.headers.get('content-disposition')).toContain('attachment; filename=');
    const pubBuf = Buffer.from(await pubPdf.arrayBuffer());
    expect(pubBuf.length).toBeGreaterThan(1000);
    expect(pubBuf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
    expect(pubBuf.toString('latin1')).toContain('%%EOF');

    const execPdf = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/executive-report.pdf`, {
      headers: { cookie: viewerACookie },
    });
    expect(execPdf.status).toBe(200);
    expect(execPdf.headers.get('content-type')).toBe('application/pdf');
    expect(execPdf.headers.get('content-disposition')).toContain('attachment; filename=');
    const execBuf = Buffer.from(await execPdf.arrayBuffer());
    expect(execBuf.length).toBeGreaterThan(1500);
    expect(execBuf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
    expect(execBuf.toString('latin1')).toContain('%%EOF');
    expect(execBuf.toString('latin1')).toContain('Evidence SHA-256');

    // Cross-tenant PDF download denied
    const crossPdf = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/executive-report.pdf`, {
      headers: { cookie: adminBCookie },
    });
    expect([403, 404]).toContain(crossPdf.status);
  });

  it('deconstructs legacy HTML/JS and sloppy vendor HAR traces, promotes full takeover pack, and downloads forensic PDF', async () => {
    const legacyHtml = [
      '<html><body>',
      '<form action="/legacy/payout/submit.php" method="POST">',
      '<input id="txt_amt_9" name="payout_amount" type="number" />',
      '<button id="btn_kirim_2" class="css-19b5e" onclick="sendNow()">Kirim</button>',
      '</form>',
      "<script>localStorage.setItem('jwt', token); fetch('/api/legacy/v1/recon');</script>",
      '</body></html>',
    ].join('');

    const htmlRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-html-${randomUUID()}`),
      body: JSON.stringify({
        targetUrl: 'https://legacy-recon.example.com/portal',
        targetLabel: 'Resigned Engineer Legacy Recon',
        authMode: 'authorized_internal_division',
        ownershipAttested: true,
        attestationNote: 'Handover ticket ENG-2026-881',
        observedSnippet: legacyHtml,
      }),
    });
    expect(htmlRes.status).toBe(201);
    const htmlDisc = BrownfieldDiscoverySchema.parse(await htmlRes.json());
    expect(htmlDisc.artifactKind).toBe('html_dom');
    expect(htmlDisc.handoverVerdict).toBe('reject_vendor_handover');
    expect(htmlDisc.forensics?.smells.length).toBeGreaterThanOrEqual(3);
    expect(htmlDisc.forensics?.domInventory.length).toBeGreaterThanOrEqual(1);
    expect(htmlDisc.forensics?.synthesizedOpenApiYaml).toContain('openapi:');
    expect(htmlDisc.forensics?.synthesizedErdDdl.toLowerCase()).toContain('create table');

    // Sloppy vendor HAR trace catching silent HTTP 200 SQL error & slow query
    const sloppyHar = JSON.stringify({
      log: {
        entries: [
          {
            time: 1840,
            request: {
              method: 'POST',
              url: 'https://vendor-payout.example.com/api/payouts/98234',
              headers: [],
              postData: { text: JSON.stringify({ amount: 500000, beneficiary_account: '123456' }) },
            },
            response: {
              status: 200,
              headers: [{ name: 'Access-Control-Allow-Origin', value: '*' }],
              content: { text: '{"ok":true,"err":"SQLSTATE[23505] duplicate key"}' },
            },
          },
        ],
      },
    });
    const harRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-har-${randomUUID()}`),
      body: JSON.stringify({
        targetUrl: 'https://vendor-payout.example.com/api',
        targetLabel: 'Vendor Payout HAR Audit',
        authMode: 'vendor_written_consent',
        ownershipAttested: true,
        attestationNote: 'Vendor sandbox consent VSC-2026-44',
        observedSnippet: sloppyHar,
      }),
    });
    expect(harRes.status).toBe(201);
    const harDisc = BrownfieldDiscoverySchema.parse(await harRes.json());
    expect(harDisc.artifactKind).toBe('har_trace');
    expect(harDisc.routes.some((r) => r.path.includes('{id}'))).toBe(true);
    expect(harDisc.forensics?.smells.some((s) => s.category === 'silent_error_contract')).toBe(true);

    // Promote full takeover pack (architecture + OpenAPI + ERD DDL + 2 QA journeys)
    const promoRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${htmlDisc.id}/promote`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-full-${randomUUID()}`),
      body: JSON.stringify({
        createArchitectureArtifact: true,
        requirementLimit: 3,
        createOpenApiArtifact: true,
        createErdDdlArtifact: true,
        seedQaJourneys: true,
      }),
    });
    expect(promoRes.status).toBe(200);
    const promo = PromoteBrownfieldResultSchema.parse(await promoRes.json());
    expect(promo.openApiArtifactCreated).toBe(true);
    expect(promo.erdArtifactCreated).toBe(true);
    expect(promo.qaJourneysCreated).toBe(4);

    // Download native forensic handover PDF
    const pdfRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${htmlDisc.id}/forensic-dossier.pdf`, {
      headers: { cookie: viewerACookie },
    });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('content-type')).toBe('application/pdf');
    expect(pdfRes.headers.get('content-disposition')).toContain('attachment; filename=');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    expect(pdfBuf.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
    expect(pdfBuf.toString('latin1')).toContain('%%EOF');
    expect(pdfBuf.length).toBeGreaterThan(1500);

    // Cross-tenant forensic PDF denied
    const crossPdf = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${htmlDisc.id}/forensic-dossier.pdf`, {
      headers: { cookie: adminBCookie },
    });
    expect([403, 404]).toContain(crossPdf.status);
  });

  it('runs adversarial monkey QA race probe catching defects, populates 4-strategy locator matrix, and escalates to test case and RT finding', async () => {
    const chaosRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(qaACookie, `qa-chaos-${randomUUID()}`),
      body: JSON.stringify({
        title: 'Vendor Payout 135ms Double-Click Race',
        targetUrl: 'https://vendor-payout.example.com/submit',
        intentPrompt: 'Double click submit button rapidly and test browser back button mid-flight on vendor payout form.',
        behaviorMode: 'adversarial_monkey',
        observedDomSnippet: '<button id="btn_kirim_2" class="css-19b5e" onclick="pay()">Kirim</button>',
        personaProfile: {
          humanLabel: 'Impatient Mobile User',
          typingWpm: 44,
          dwellMsMin: 150,
          dwellMsMax: 400,
          viewport: '390x844',
          locale: 'id-ID',
          mouseJitter: 'natural',
          networkProfile: 'mobile_4g_id',
        },
      }),
    });
    expect(chaosRes.status).toBe(201);
    const chaos = QaJourneySchema.parse(await chaosRes.json());
    expect(chaos.behaviorMode).toBe('adversarial_monkey');
    expect(chaos.status).toBe('failed');
    expect(chaos.steps.some((s) => s.actionType === 'double_click_race')).toBe(true);
    expect(chaos.steps[0]?.locatorCandidates?.length).toBe(4);
    expect(chaos.forensics?.anomalies.length).toBeGreaterThanOrEqual(1);

    // Escalate failed chaos journey into design test_case artifact + Red Team RT-### finding
    const escRes = await fetch(`${baseUrl}/api/v1/qa-journeys/${chaos.id}/escalate`, {
      method: 'POST',
      headers: headers(qaACookie, `qa-esc-${randomUUID()}`),
      body: JSON.stringify({
        createTestCaseArtifact: true,
        createSecurityFinding: true,
      }),
    });
    expect(escRes.status).toBe(200);
    const escalated = EscalateQaJourneyResultSchema.parse(await escRes.json());
    expect(escalated.testCaseArtifactId).toBeTruthy();
    expect(escalated.securityFindingCode).toMatch(/^RT-\d{3}$/);

    // Cross-tenant escalate blocked
    const crossEsc = await fetch(`${baseUrl}/api/v1/qa-journeys/${chaos.id}/escalate`, {
      method: 'POST',
      headers: headers(adminBCookie, `qa-xesc-${randomUUID()}`),
      body: JSON.stringify({
        createTestCaseArtifact: true,
        createSecurityFinding: false,
      }),
    });
    expect([403, 404]).toContain(crossEsc.status);
  });

  it('passively crawls a Nuxt 3 SPA sandbox, redacts exposed API keys, flags leaks, and promotes full takeover + RT findings', async () => {
    const crawlRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-spa-${randomUUID()}`),
      body: JSON.stringify({
        targetUrl: mockSpaOrigin,
        targetLabel: 'Mock Nuxt 3 Logistics Tower',
        authMode: 'self_sandbox_probe',
        artifactKind: 'live_sandbox_crawl',
        ownershipAttested: true,
        attestationNote: 'Test suite authorized loopback SPA crawl',
      }),
    });
    expect(crawlRes.status).toBe(201);
    const discRawText = await crawlRes.text();
    expect(discRawText).not.toContain(SYNTHETIC_MAPS_KEY);
    const disc = BrownfieldDiscoverySchema.parse(JSON.parse(discRawText));
    expect(disc.inspectionMode).toBe('live_safe_get_sandbox');
    expect(disc.artifactKind).toBe('live_sandbox_crawl');

    const routePaths = disc.routes.map((r) => r.path);
    expect(routePaths).toEqual(
      expect.arrayContaining(['/login', '/tracking/:id()', '/shipmentactivity', '/driverinspection', '/api/_auth/session', '/api/auth/login']),
    );
    const smells = disc.forensics?.smells ?? [];
    expect(smells.some((s) => /10\.10\.15\.75|internal|rfc1918/i.test(`${s.title} ${s.evidence}`))).toBe(true);
    expect(smells.some((s) => /key|redacted/i.test(`${s.title} ${s.evidence}`))).toBe(true);
    expect(smells.some((s) => /http:\/\//i.test(`${s.title} ${s.evidence}`) || /downgrade|plain http/i.test(s.title))).toBe(true);
    expect(disc.forensics?.domInventory.length).toBeGreaterThanOrEqual(2);

    // Promote full takeover pack including RT-### security findings
    const promoRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${disc.id}/promote`, {
      method: 'POST',
      headers: headers(adminACookie, `bf-spa-promo-${randomUUID()}`),
      body: JSON.stringify({
        createArchitectureArtifact: true,
        requirementLimit: 6,
        createOpenApiArtifact: true,
        createErdDdlArtifact: true,
        seedQaJourneys: true,
        createSecurityFindings: true,
      }),
    });
    expect(promoRes.status).toBe(200);
    const promo = PromoteBrownfieldResultSchema.parse(await promoRes.json());
    expect(promo.openApiArtifactCreated).toBe(true);
    expect(promo.erdArtifactCreated).toBe(true);
    expect(promo.qaJourneysCreated).toBe(4);
    expect(promo.securityFindingsCreated ?? 0).toBeGreaterThanOrEqual(1);

    // Forensic PDF also never leaks the unmasked synthetic key
    const pdfRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${disc.id}/forensic-dossier.pdf`, {
      headers: { cookie: viewerACookie },
    });
    expect(pdfRes.status).toBe(200);
    const pdfText = Buffer.from(await pdfRes.arrayBuffer()).toString('latin1');
    expect(pdfText).toContain('%PDF-1.4');
    expect(pdfText).toContain('%%EOF');
    expect(pdfText).not.toContain(SYNTHETIC_MAPS_KEY);
  });

  it('authenticates via ephemeral form_login, unlocks protected routes, and never persists passwords in DB, specs, or PDF', async () => {
    authLoginAttempts = 0;
    const bfRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        targetUrl: `${mockAuthOrigin}/login`,
        targetLabel: 'Auth Control Tower Sandbox',
        authMode: 'self_sandbox_probe',
        ownershipAttested: true,
        attestationNote: 'AUTH-TEST-LOOPBACK-2026',
        enableDeepBrowserCrawl: true,
        authConfig: {
          strategy: 'form_login',
          loginUrl: `${mockAuthOrigin}/login`,
          loginAsRole: 'Pancaran',
          enableReaExploration: true,
          username: 'qa_lead',
          password: EPHEMERAL_TEST_PASS,
          maxPagesToExplore: 6,
        },
      }),
    });
    expect(bfRes.status).toBe(201);
    const discRaw = await bfRes.text();
    expect(discRaw).not.toContain(EPHEMERAL_TEST_PASS);
    const disc = BrownfieldDiscoverySchema.parse(JSON.parse(discRaw));
    expect(authLoginAttempts).toBe(1);
    expect(disc.forensics?.exploration?.authenticated).toBe(true);
    expect(disc.forensics?.exploration?.authenticatedRoutesUnlockedCount ?? 0).toBeGreaterThanOrEqual(3);
    expect((disc.forensics?.exploration?.reaStepsLog ?? []).length).toBeGreaterThan(0);
    expect((disc.forensics?.exploration?.reaStepsLog ?? []).join(' ')).toContain('Pancaran');
    const routePaths = disc.routes.map((r) => r.path);
    expect(routePaths).toContain('/dashboard');
    expect(routePaths).toContain('/shipments');
    expect(routePaths).toContain('/audit-settings');
    expect(routePaths).toContain('/rea-operations');
    expect(routePaths.some((p) => p.includes('/logout'))).toBe(false);
    const domSels = (disc.forensics?.domInventory ?? []).map((d) => d.rawSelector).join(' ');
    expect(domSels).toMatch(/export-manifest-btn|awb-search/);

    const qaRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(qaACookie, randomUUID()),
      body: JSON.stringify({
        title: 'Authenticated Post-Login Exploration',
        targetUrl: `${mockAuthOrigin}/login`,
        intentPrompt: 'Log in once with ephemeral credentials, verify dashboard and shipments unlock, and export Playwright env-var spec.',
        behaviorMode: 'exploratory_crawler',
        enableDeepBrowserCrawl: true,
        authConfig: {
          strategy: 'form_login',
          loginUrl: `${mockAuthOrigin}/login`,
          username: 'qa_lead',
          password: EPHEMERAL_TEST_PASS,
          maxPagesToExplore: 5,
        },
        personaProfile: {
          humanLabel: 'QA Automation Lead',
          typingWpm: 62,
          dwellMsMin: 300,
          dwellMsMax: 700,
          viewport: '1440x900',
          locale: 'en-SG',
          mouseJitter: 'focused',
          networkProfile: 'fiber_apac',
        },
      }),
    });
    expect(qaRes.status).toBe(201);
    const journeyRaw = await qaRes.text();
    expect(journeyRaw).not.toContain(EPHEMERAL_TEST_PASS);
    const journey = QaJourneySchema.parse(JSON.parse(journeyRaw));
    expect(journey.playwrightSpec).toContain('process.env.SANDBOX_USER');
    expect(journey.playwrightSpec).not.toContain(EPHEMERAL_TEST_PASS);
    expect(journey.forensics?.exploration?.authenticated).toBe(true);

    const pdfRes = await fetch(`${baseUrl}/api/v1/brownfield-discoveries/${disc.id}/forensic-dossier.pdf`, {
      headers: { cookie: adminACookie },
    });
    expect(pdfRes.status).toBe(200);
    const pdfText = Buffer.from(await pdfRes.arrayBuffer()).toString('latin1');
    expect(pdfText).toContain('%PDF-1.4');
    expect(pdfText).not.toContain(EPHEMERAL_TEST_PASS);

    const leakPattern = `%${EPHEMERAL_TEST_PASS}%`;
    const bfLeaks = await db.pool.query<{ c: string }>(
      `select count(*)::text as c from brownfield_discoveries where forensics_json::text like $1 or architecture_blueprint like $1 or routes_json::text like $1`,
      [leakPattern],
    );
    const qaLeaks = await db.pool.query<{ c: string }>(
      `select count(*)::text as c from qa_automation_journeys where forensics_json::text like $1 or playwright_spec like $1 or steps_json::text like $1`,
      [leakPattern],
    );
    const auditLeaks = await db.pool.query<{ c: string }>(
      `select count(*)::text as c from audit_events where metadata::text like $1`,
      [leakPattern],
    );
    expect(Number(bfLeaks.rows[0]?.c ?? 0)).toBe(0);
    expect(Number(qaLeaks.rows[0]?.c ?? 0)).toBe(0);
    expect(Number(auditLeaks.rows[0]?.c ?? 0)).toBe(0);
  }, 30_000);

  it('enforces single-attempt fail-closed authentication on wrong password without brute-force retries', async () => {
    authLoginAttempts = 0;
    const res = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        targetUrl: `${mockAuthOrigin}/login`,
        targetLabel: 'Wrong Password Fail-Closed Probe',
        authMode: 'self_sandbox_probe',
        ownershipAttested: true,
        attestationNote: 'SINGLE-ATTEMPT-VERIFY-2026',
        enableDeepBrowserCrawl: true,
        authConfig: {
          strategy: 'form_login',
          loginUrl: `${mockAuthOrigin}/login`,
          username: 'qa_lead',
          password: 'Wrong-Password-Once!',
          maxPagesToExplore: 4,
        },
      }),
    });
    expect(res.status).toBe(201);
    const disc = BrownfieldDiscoverySchema.parse(await res.json());
    expect(authLoginAttempts).toBe(1);
    expect(disc.forensics?.exploration?.loginAttempted).toBe(true);
    expect(disc.forensics?.exploration?.authenticated).toBe(false);
    expect(JSON.stringify(disc)).not.toContain('Wrong-Password-Once!');
  }, 20_000);

  it('falls back seamlessly to pure-Node http_cookie_jar engine when CHROME_DISABLE=1', async () => {
    authLoginAttempts = 0;
    const prev = process.env.CHROME_DISABLE;
    process.env.CHROME_DISABLE = '1';
    try {
      const res = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/brownfield-discoveries`, {
        method: 'POST',
        headers: headers(adminACookie, randomUUID()),
        body: JSON.stringify({
          targetUrl: `${mockAuthOrigin}/login`,
          targetLabel: 'HTTP Cookie Jar Fallback Test',
          authMode: 'self_sandbox_probe',
          ownershipAttested: true,
          attestationNote: 'HTTP-FALLBACK-VERIFY-2026',
          enableDeepBrowserCrawl: true,
          authConfig: {
            strategy: 'form_login',
            loginUrl: `${mockAuthOrigin}/login`,
            username: 'qa_lead',
            password: EPHEMERAL_TEST_PASS,
            maxPagesToExplore: 6,
          },
        }),
      });
      expect(res.status).toBe(201);
      const disc = BrownfieldDiscoverySchema.parse(await res.json());
      expect(authLoginAttempts).toBe(1);
      expect(disc.forensics?.exploration?.engine).toBe('http_cookie_jar');
      expect(disc.forensics?.exploration?.authenticated).toBe(true);
      expect(disc.forensics?.exploration?.authenticatedRoutesUnlockedCount ?? 0).toBeGreaterThanOrEqual(3);
    } finally {
      if (prev === undefined) delete process.env.CHROME_DISABLE;
      else process.env.CHROME_DISABLE = prev;
    }
  });

  it('supports smoke_regression, api_contract, and load_performance with anti-DoS loopback guard', async () => {
    const persona = {
      humanLabel: 'QA Performance Engineer',
      typingWpm: 68,
      dwellMsMin: 300,
      dwellMsMax: 600,
      viewport: '1440x900',
      locale: 'en-SG',
      mouseJitter: 'focused',
      networkProfile: 'fiber_apac',
    };

    const smokeRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        title: 'Smoke Critical Entry Check',
        targetUrl: `${mockAuthOrigin}/`,
        intentPrompt: 'Verify entry page loads with HTTP 200 and zero console or 5xx errors.',
        behaviorMode: 'smoke_regression',
        personaProfile: persona,
      }),
    });
    expect(smokeRes.status).toBe(201);
    const smoke = QaJourneySchema.parse(await smokeRes.json());
    expect(smoke.behaviorMode).toBe('smoke_regression');
    expect(smoke.steps.length).toBeGreaterThanOrEqual(5);

    const apiRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        title: 'API Contract & Header Audit',
        targetUrl: `${mockAuthOrigin}/api/data`,
        intentPrompt: 'Validate strict JSON envelope, security headers, and zero SQLSTATE leaks.',
        behaviorMode: 'api_contract',
        personaProfile: persona,
      }),
    });
    expect(apiRes.status).toBe(201);
    const apiJourney = QaJourneySchema.parse(await apiRes.json());
    expect(apiJourney.behaviorMode).toBe('api_contract');
    expect(apiJourney.steps.some((s) => s.actionType === 'api_assert')).toBe(true);

    const localLoadRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        title: 'Loopback Load Micro-Probe',
        targetUrl: `${mockAuthOrigin}/`,
        intentPrompt: 'Measure real loopback VU ramp throughput and p50/p95/p99 latencies.',
        behaviorMode: 'load_performance',
        personaProfile: persona,
      }),
    });
    expect(localLoadRes.status).toBe(201);
    const localLoad = QaJourneySchema.parse(await localLoadRes.json());
    expect(localLoad.behaviorMode).toBe('load_performance');
    expect(localLoad.forensics?.loadMetrics?.executionKind).toBe('measured_loopback_probe');
    expect(localLoad.forensics?.loadMetrics?.stages.length).toBeGreaterThanOrEqual(4);
    expect(localLoad.forensics?.loadMetrics?.k6Script).toContain('http_req_duration');

    const extLoadRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/qa-journeys`, {
      method: 'POST',
      headers: headers(adminACookie, randomUUID()),
      body: JSON.stringify({
        title: 'External Modeled Load Profile',
        targetUrl: 'https://load-target.example.com/api/v1/health',
        intentPrompt: 'Generate modeled k6 SLO load profile without flooding external host.',
        behaviorMode: 'load_performance',
        personaProfile: persona,
      }),
    });
    expect(extLoadRes.status).toBe(201);
    const extLoad = QaJourneySchema.parse(await extLoadRes.json());
    expect(extLoad.forensics?.loadMetrics?.executionKind).toBe('modeled_slo_profile');
    expect(extLoad.forensics?.loadMetrics?.stages.length).toBe(4);
  });
});
