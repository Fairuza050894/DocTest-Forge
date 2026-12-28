import { once } from 'node:events';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DocPublicationPageSchema,
  DocPublicationSchema,
  ProjectGovernanceSummarySchema,
  SecurityAssessmentPageSchema,
  SecurityAssessmentSchema,
  SecurityFindingPageSchema,
  SecurityFindingSchema,
  SourceVerificationSchema,
  TestRunPageSchema,
  TestRunSchema,
  UatSignoffPageSchema,
  UatSignoffSchema,
  WorkspacePageSchema,
} from '../../packages/contracts/src/index.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import {
  DEMO_TENANT_IDS,
  hydrateDemoArtifactStorage,
  seedEnterpriseDemoData,
} from '../../packages/database/src/demo-seed.js';
import { createScopedRepositories } from '../../packages/database/src/scoped-repositories.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { AuditVerifier } from '../../packages/audit/src/audit-verifier.js';
import {
  SessionService,
  createClaimMapper,
  createSessionService,
} from '../../packages/identity-access/src/index.js';
import { MembershipDirectory, ProjectService } from '../../packages/tenant-project/src/index.js';
import { IdempotencyStore, InMemoryArtifactStorage } from '../../packages/platform/src/index.js';
import {
  SourceDeletionService,
  SourceService,
} from '../../packages/intake-evidence/src/index.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { DemoAuthController } from '../../apps/api/src/auth/demo-auth.controller.js';
import { AuditController } from '../../apps/api/src/audit/audit.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { SourceController } from '../../apps/api/src/sources/source.controller.js';
import { OrchestrationService } from '../../apps/api/src/orchestration/orchestration.service.js';
import { OrchestrationController } from '../../apps/api/src/orchestration/orchestration.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

let db: DisposableDatabase;
let server: ReturnType<typeof createApiServer>;
let baseUrl: string;
const storage = new InMemoryArtifactStorage({ maxBytes: 25 * 1024 * 1024 });
const csrf = 'orchestration-csrf-'.padEnd(40, 'x');
const tenantA = DEMO_TENANT_IDS[0];
const tenantB = DEMO_TENANT_IDS[1];

let projectAId: string;
let projectBId: string;
let heldSourceId: string;
let removableSourceId: string;
let sessionCookieByRole: Record<string, string> = {};
let tenantBPersCookie = '';

async function createPersonaSession(tenantId: string, role: string): Promise<{ cookie: string; userId: string }> {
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
  return { cookie: `__Host-doctest_session=${token}`, userId: row.user_id };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  await seedEnterpriseDemoData(db.pool);
  await hydrateDemoArtifactStorage(storage);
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
  heldSourceId = (
    await db.pool.query<{ id: string }>(
      `select id from sources where tenant_id = $1 and legal_hold = true limit 1`,
      [tenantA],
    )
  ).rows[0]!.id;
  removableSourceId = (
    await db.pool.query<{ id: string }>(
      `select id from sources where tenant_id = $1 and legal_hold = false order by file_name limit 1`,
      [tenantA],
    )
  ).rows[0]!.id;

  const memberships = new MembershipDirectory();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const projects = new ProjectService({ memberships, audit, requestId: 'orch-test' });
  const sessions = createSessionService({ claimMapper: createClaimMapper(), pool: db.appPool });
  const sourceService = new SourceService({ projects, storage, audit, requestId: 'orch-test' });
  const deletionService = new SourceDeletionService({ storage, audit, requestId: 'orch-test' });
  const orchestrationService = new OrchestrationService({ projects, memberships, audit });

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
    sourceController: new SourceController({ sourceService, deletionService, projects }),
    orchestrationController: new OrchestrationController({ orchestrationService }),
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

  sessionCookieByRole = {
    admin: (await createPersonaSession(tenantA, 'Platform Admin')).cookie,
    owner: (await createPersonaSession(tenantA, 'Project Owner')).cookie,
    qa: (await createPersonaSession(tenantA, 'QA Engineer')).cookie,
    uat: (await createPersonaSession(tenantA, 'UAT Approver')).cookie,
    docs: (await createPersonaSession(tenantA, 'Principal Documentation')).cookie,
    redteam: (await createPersonaSession(tenantA, 'Red Team Penetration Testing')).cookie,
    auditor: (await createPersonaSession(tenantA, 'Auditor')).cookie,
    viewer: (await createPersonaSession(tenantA, 'Viewer')).cookie,
  };
  tenantBPersCookie = (await createPersonaSession(tenantB, 'Platform Admin')).cookie;
});

afterAll(async () => {
  if (server) {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  }
  await db?.cleanup();
});

const headers = (cookie: string, idempotencyKey?: string): Record<string, string> => ({
  cookie,
  'x-csrf-token': csrf,
  'content-type': 'application/json',
  ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
});

describe('orchestration, UAT, enterprise seed, and demo auth', () => {
  it('lists 3 demo tenants with all 12 role personas and establishes verified sessions', async () => {
    const listRes = await fetch(`${baseUrl}/api/v1/auth/demo-personas`);
    expect(listRes.status).toBe(200);
    const body = (await listRes.json()) as {
      enabled: boolean;
      tenants: Array<{ id: string; personas: Array<{ userId: string; role: string }> }>;
    };
    expect(body.enabled).toBe(true);
    expect(body.tenants).toHaveLength(3);
    expect(body.tenants[0]!.personas).toHaveLength(12);

    const target = body.tenants[0]!.personas.find((p) => p.role === 'Auditor')!;
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/demo-session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tenantId: tenantA, userId: target.userId }),
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get('set-cookie')).toContain('__Host-doctest_session=');
    expect(loginRes.headers.get('x-csrf-token')).toBeTruthy();
  });

  it('refuses demo endpoints when disabled or NODE_ENV is production', async () => {
    const disabled = new DemoAuthController({
      sessionService: { create: async () => { throw new Error('unused'); } },
      enabled: false,
      csrfTokenFactory: () => csrf,
    });
    await expect(disabled.listPersonas()).rejects.toMatchObject({ status: 404 });
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const prodGuard = new DemoAuthController({
        sessionService: { create: async () => { throw new Error('unused'); } },
        enabled: true,
        csrfTokenFactory: () => csrf,
      });
      await expect(prodGuard.listPersonas()).rejects.toMatchObject({ status: 404 });
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it('exposes visible workspaces and accurate governance summary for the seeded flagship project', async () => {
    const wsRes = await fetch(`${baseUrl}/api/v1/workspaces`, { headers: headers(sessionCookieByRole.viewer!) });
    expect(wsRes.status).toBe(200);
    const ws = WorkspacePageSchema.parse(await wsRes.json());
    expect(ws.data.length).toBeGreaterThanOrEqual(2);

    const sumRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/governance-summary`, {
      headers: headers(sessionCookieByRole.viewer!),
    });
    expect(sumRes.status).toBe(200);
    const summary = ProjectGovernanceSummarySchema.parse(await sumRes.json());
    expect(summary.sourcesTotal).toBe(3);
    expect(summary.sourcesLegalHold).toBe(1);
    expect(summary.rtm.stale).toBe(1);
    expect(summary.designArtifacts.total).toBe(9);
    expect(summary.documentation.total).toBe(2);
    expect(summary.security.assessmentsTotal).toBe(1);
    expect(summary.security.posture).toBe('remediation_required');
  });

  it('supports Principal Documentation compilation, lifecycle publish, RBAC, and RLS isolation', async () => {
    // Viewer cannot compile documentation
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/documentation-publications`, {
          method: 'POST',
          headers: headers(sessionCookieByRole.viewer!, `doc-deny-${randomUUID()}`),
          body: JSON.stringify({ docType: 'release_manual', title: 'Denied', language: 'en' }),
        })
      ).status,
    ).toBe(403);

    // Principal Documentation compiles a live bilingual release manual
    const compileRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/documentation-publications`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.docs!, `doc-ok-${randomUUID()}`),
      body: JSON.stringify({
        docType: 'release_manual',
        title: 'Boardroom Release Manual v2.4',
        language: 'bilingual',
        executivePreface: 'Compiled directly from verified source chunks and RTM.',
      }),
    });
    expect(compileRes.status).toBe(201);
    const compiled = DocPublicationSchema.parse(await compileRes.json());
    expect(compiled.status).toBe('draft');
    expect(compiled.inSync).toBe(true);
    expect(compiled.compiledMarkdown).toContain('Boardroom Release Manual v2.4');

    // Publish transition
    const pubRes = await fetch(`${baseUrl}/api/v1/documentation-publications/${compiled.id}`, {
      method: 'PATCH',
      headers: headers(sessionCookieByRole.docs!),
      body: JSON.stringify({ status: 'published' }),
    });
    expect(pubRes.status).toBe(200);
    const published = DocPublicationSchema.parse(await pubRes.json());
    expect(published.status).toBe('published');

    // List & cross-tenant isolation
    const listRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/documentation-publications`, {
      headers: headers(sessionCookieByRole.viewer!),
    });
    expect(listRes.status).toBe(200);
    const list = DocPublicationPageSchema.parse(await listRes.json());
    expect(list.data.length).toBeGreaterThanOrEqual(3);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/documentation-publications`, {
          headers: headers(tenantBPersCookie),
        })
      ).status,
    ).toBe(404);
    const bareDocs = await db.appPool.query('select count(*)::int as c from documentation_publications');
    expect(bareDocs.rows[0]?.c).toBe(0);
  });

  it('supports Red Team Penetration Testing campaigns, finding lifecycle, RBAC, and RLS isolation', async () => {
    // Non-Red-Team cannot run assessments or log findings
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-assessments`, {
          method: 'POST',
          headers: headers(sessionCookieByRole.qa!, `sec-deny-${randomUUID()}`),
          body: JSON.stringify({ campaignName: 'Denied', profile: 'owasp_asvs_l2', targetScope: '/api/v1' }),
        })
      ).status,
    ).toBe(403);

    // Red Team executes 12-vector defensive control assessment
    const assessRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-assessments`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.redteam!, `sec-run-${randomUUID()}`),
      body: JSON.stringify({
        campaignName: 'Board Pre-Launch OWASP Probe',
        profile: 'owasp_asvs_l2',
        targetScope: '/api/v1/*',
      }),
    });
    expect(assessRes.status).toBe(201);
    const assessment = SecurityAssessmentSchema.parse(await assessRes.json());
    expect(assessment.vectorsExecuted).toBe(12);
    expect(assessment.probeResults).toHaveLength(12);

    // Create & verify-close a Red Team finding
    const findRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-findings`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.redteam!, `sec-find-${randomUUID()}`),
      body: JSON.stringify({
        title: 'Header hardening regression probe',
        severity: 'low',
        owaspCategory: 'A05:2021 Security Misconfiguration',
        cweId: 'CWE-693',
        attackVector: 'Attempted framing via external origin.',
        remediationPlan: 'Keep frame-ancestors none enforced.',
      }),
    });
    expect(findRes.status).toBe(201);
    const finding = SecurityFindingSchema.parse(await findRes.json());
    expect(finding.code).toMatch(/^RT-\d{3}$/);

    const patchRes = await fetch(`${baseUrl}/api/v1/security-findings/${finding.id}`, {
      method: 'PATCH',
      headers: headers(sessionCookieByRole.redteam!),
      body: JSON.stringify({ status: 'verified_closed' }),
    });
    expect(patchRes.status).toBe(200);
    expect(SecurityFindingSchema.parse(await patchRes.json()).status).toBe('verified_closed');

    // List & RLS isolation
    expect(
      SecurityAssessmentPageSchema.parse(
        await (
          await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-assessments`, {
            headers: headers(sessionCookieByRole.viewer!),
          })
        ).json(),
      ).data.length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      SecurityFindingPageSchema.parse(
        await (
          await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-findings`, {
            headers: headers(sessionCookieByRole.viewer!),
          })
        ).json(),
      ).data.length,
    ).toBeGreaterThanOrEqual(4);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/security-findings`, {
          headers: headers(tenantBPersCookie),
        })
      ).status,
    ).toBe(404);
    const bareSec = await db.appPool.query('select count(*)::int as c from security_assessments');
    expect(bareSec.rows[0]?.c).toBe(0);
    const bareFindings = await db.appPool.query('select count(*)::int as c from security_findings');
    expect(bareFindings.rows[0]?.c).toBe(0);
  });

  it('hydrates seeded source artifacts so SHA-256 provenance verification succeeds', async () => {
    const res = await fetch(`${baseUrl}/api/v1/sources/${heldSourceId}/verify`, {
      headers: headers(sessionCookieByRole.auditor!),
    });
    expect(res.status).toBe(200);
    const verified = SourceVerificationSchema.parse(await res.json());
    expect(verified.valid).toBe(true);
    expect(verified.checkedChunks).toBeGreaterThanOrEqual(2);
    expect(verified.failures).toEqual([]);
  });

  it('enforces 10-role separation of duties for test runs and UAT sign-offs with idempotency', async () => {
    // Viewer cannot execute tests
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/test-runs`, {
          method: 'POST',
          headers: headers(sessionCookieByRole.viewer!, `run-denied-${randomUUID()}`),
          body: JSON.stringify({ suiteName: 'Denied Suite', environment: 'sandbox' }),
        })
      ).status,
    ).toBe(403);

    // QA Engineer executes tests
    const runKey = `run-qa-${randomUUID()}`;
    const runRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/test-runs`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.qa!, runKey),
      body: JSON.stringify({ suiteName: 'Investor Live Gate', environment: 'pre_prod_apac' }),
    });
    expect(runRes.status).toBe(201);
    const run = TestRunSchema.parse(await runRes.json());
    expect(run.totalCases).toBe(3);
    expect(run.gateSummary.verdict).toBe('attention');

    // Replay returns identical run
    const replayRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/test-runs`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.qa!, runKey),
      body: JSON.stringify({ suiteName: 'Investor Live Gate', environment: 'pre_prod_apac' }),
    });
    expect(replayRes.status).toBe(201);
    expect(replayRes.headers.get('idempotent-replayed')).toBe('true');
    expect((await replayRes.json() as { id: string }).id).toBe(run.id);

    // QA Engineer CANNOT approve UAT
    expect(
      (
        await fetch(`${baseUrl}/api/v1/projects/${projectAId}/uat-signoffs`, {
          method: 'POST',
          headers: headers(sessionCookieByRole.qa!, `uat-denied-${randomUUID()}`),
          body: JSON.stringify({
            testRunId: run.id,
            releaseTag: 'v2.4.0-RC2',
            decision: 'approved',
            notes: 'Should fail SoD check',
          }),
        })
      ).status,
    ).toBe(403);

    // UAT Approver CAN record decision
    const uatRes = await fetch(`${baseUrl}/api/v1/projects/${projectAId}/uat-signoffs`, {
      method: 'POST',
      headers: headers(sessionCookieByRole.uat!, `uat-ok-${randomUUID()}`),
      body: JSON.stringify({
        testRunId: run.id,
        releaseTag: 'v2.4.0-RC2',
        decision: 'approved',
        notes: 'Verified controls and audit digest for release.',
      }),
    });
    expect(uatRes.status).toBe(201);
    const signoff = UatSignoffSchema.parse(await uatRes.json());
    expect(signoff.testRunId).toBe(run.id);

    const listRuns = TestRunPageSchema.parse(
      await (await fetch(`${baseUrl}/api/v1/projects/${projectAId}/test-runs`, { headers: headers(sessionCookieByRole.viewer!) })).json(),
    );
    expect(listRuns.data.length).toBeGreaterThanOrEqual(2);
    const listUat = UatSignoffPageSchema.parse(
      await (await fetch(`${baseUrl}/api/v1/projects/${projectAId}/uat-signoffs`, { headers: headers(sessionCookieByRole.viewer!) })).json(),
    );
    expect(listUat.data.length).toBeGreaterThanOrEqual(2);
  });

  it('enforces cross-tenant RLS isolation on test runs, UAT sign-offs, and governance summary', async () => {
    expect(
      (await fetch(`${baseUrl}/api/v1/projects/${projectAId}/governance-summary`, { headers: headers(tenantBPersCookie) })).status,
    ).toBe(404);
    expect(
      (await fetch(`${baseUrl}/api/v1/projects/${projectAId}/test-runs`, { headers: headers(tenantBPersCookie) })).status,
    ).toBe(404);
    expect(
      (await fetch(`${baseUrl}/api/v1/projects/${projectBId}/uat-signoffs`, { headers: headers(sessionCookieByRole.admin!) })).status,
    ).toBe(404);

    // Forced RLS without tenant context returns zero rows
    const bare = await db.appPool.query('select count(*)::int as c from test_runs');
    expect(bare.rows[0]?.c).toBe(0);
    const bareUat = await db.appPool.query('select count(*)::int as c from uat_signoffs');
    expect(bareUat.rows[0]?.c).toBe(0);
  });

  it('blocks legal-hold deletion with 409 and allows deleting non-held sources with 202', async () => {
    const heldRes = await fetch(`${baseUrl}/api/v1/sources/${heldSourceId}`, {
      method: 'DELETE',
      headers: headers(sessionCookieByRole.owner!),
    });
    expect(heldRes.status).toBe(409);
    expect(await heldRes.json()).toMatchObject({ error: { code: 'LEGAL_HOLD_ACTIVE' } });

    const delRes = await fetch(`${baseUrl}/api/v1/sources/${removableSourceId}`, {
      method: 'DELETE',
      headers: headers(sessionCookieByRole.owner!),
    });
    expect(delRes.status).toBe(202);
  });

  it('maintains a valid per-tenant SHA-256 audit hash chain and restricts verification to Auditor/Admin', async () => {
    expect(
      (await fetch(`${baseUrl}/api/v1/audit-events/verify`, { headers: headers(sessionCookieByRole.owner!) })).status,
    ).toBe(403);

    const verifyRes = await fetch(`${baseUrl}/api/v1/audit-events/verify?page=1&pageSize=100`, {
      headers: headers(sessionCookieByRole.auditor!),
    });
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as {
      data: Array<Record<string, unknown>>;
      verification: { valid: boolean; checkedEvents: number };
    };
    expect(verifyBody.verification.valid).toBe(true);
    expect(verifyBody.verification.checkedEvents).toBeGreaterThanOrEqual(25);
    expect(new AuditVerifier().verify(verifyBody.data as never)).toEqual({
      valid: true,
      checkedEvents: verifyBody.data.length,
    });
  });
});
