import { once } from 'node:events';
import type { Server } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DesignTraceabilityController } from '../../apps/api/src/design-traceability/design-traceability.controller.js';
import { ApiError } from '../../apps/api/src/common/error-filter.js';
import { CreateDesignArtifactInputSchema, TenantIdSchema, UserIdSchema } from '../../packages/contracts/src/index.js';
import type { AuthenticatedRequestContext } from '../../apps/api/src/common/http-types.js';
import {
  TraceAccessError,
  TraceIdempotencyConflictError,
  TraceLinkLimitError,
  TraceNotFoundError,
  TraceRequirementUnavailableError,
  TraceTransitionError,
  TraceVersionConflictError,
  type TraceService,
} from '../../packages/design-traceability/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { MembershipDirectory, ProjectService } from '../../packages/tenant-project/src/index.js';
import { IdempotencyStore } from '../../packages/platform/src/idempotency.js';
import { SessionService } from '../../packages/identity-access/src/session-service.js';
import { TraceService as RealTraceService } from '../../packages/design-traceability/src/trace-service.js';
import { createTraceRepositories } from '../../packages/design-traceability/src/trace-repositories.js';
import {
  createRequirementRepositories,
  createRequirementTraceReader,
} from '../../packages/requirements-docs/src/index.js';

const context: AuthenticatedRequestContext = {
  session: {
    id: 'session-1',
    tenantId: '11111111-1111-4111-8111-111111111111',
    userId: '22222222-2222-4222-8222-222222222222',
    user: {
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
      email: 'trace-api@example.test',
      displayName: 'Trace API',
    },
    roles: ['Project Owner'],
    workspaceIds: ['33333333-3333-4333-8333-333333333333'],
    expiresAt: '2030-01-01T00:00:00.000Z',
  },
  csrfToken: 'csrf-token',
};

const projectId = '33333333-3333-4333-8333-333333333333';
const artifactId = '44444444-4444-4444-8444-444444444444';
const requirementId = '55555555-5555-4555-8555-555555555555';
const key = 'trace-key-12345678';

function stubService(overrides: Partial<Record<keyof TraceService, unknown>> = {}): TraceService {
  const base = {
    createArtifact: vi.fn(async () => ({
      artifact: { id: artifactId },
      replayed: false,
    })),
    listArtifacts: vi.fn(async () => ({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } })),
    getArtifactById: vi.fn(async () => ({ id: artifactId })),
    updateArtifact: vi.fn(async () => ({ id: artifactId, version: 2 })),
    linkRequirement: vi.fn(async () => ({ id: artifactId, version: 2 })),
    unlinkRequirement: vi.fn(async () => ({ id: artifactId, version: 2 })),
    listRtm: vi.fn(async () => ({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 1 } })),
    ...overrides,
  };
  return base as unknown as TraceService;
}

function expectValidationError(error: unknown): void {
  expect(error).toBeInstanceOf(ApiError);
  expect((error as ApiError).status).toBe(400);
  expect((error as ApiError).code).toBe('VALIDATION_ERROR');
}

describe('DesignTraceabilityController validation and status mapping', () => {
  it('rejects invalid UUIDs, bodies, queries and keys with safe 400 details', async () => {
    const service = stubService();
    const controller = new DesignTraceabilityController({ traceService: service });
    const invalidBody = { kind: 'architecture', title: 'Secret title', body: 'Secret body', extra: true };

    for (const call of [
      () => controller.create('not-a-uuid', { kind: 'architecture', title: 'x', body: 'y' }, key, context),
      () => controller.create(projectId, invalidBody, key, context),
      () => controller.create(projectId, { kind: 'unsupported-kind', title: 'x', body: 'y' }, key, context),
      () => controller.create(projectId, { kind: 'architecture', title: '   ', body: 'y' }, key, context),
      () => controller.create(projectId, { kind: 'architecture', title: 'x'.repeat(201), body: 'y' }, key, context),
      () => controller.create(projectId, { kind: 'architecture', title: 'x', body: 'y'.repeat(20_001) }, key, context),
      () => controller.create(projectId, { kind: 'architecture', title: 'x', body: 'y' }, undefined, context),
      () => controller.create(projectId, { kind: 'architecture', title: 'x', body: 'y' }, 'short', context),
      () => controller.create(projectId, { kind: 'architecture', title: 'x', body: 'y' }, 'bad key with spaces', context),
    ]) {
      let caught: unknown;
      try { await call(); } catch (error) { caught = error; }
      expectValidationError(caught);
      expect(JSON.stringify((caught as ApiError).toBody())).not.toContain('Secret');
    }

    for (const call of [
      () => controller.list('not-a-uuid', {}, context),
      () => controller.list(projectId, { page: '0' }, context),
      () => controller.list(projectId, { pageSize: '101' }, context),
      () => controller.list(projectId, { kind: 'bogus' }, context),
      () => controller.list(projectId, { unknown: '1' }, context),
      () => controller.get('not-a-uuid', context),
      () => controller.update(artifactId, { expectedVersion: 1 }, context),
      () => controller.update(artifactId, { title: 'x' }, context),
      () => controller.update(artifactId, { expectedVersion: 0, title: 'x' }, context),
      () => controller.update(artifactId, { expectedVersion: 1, state: 'bogus' }, context),
      () => controller.update(artifactId, { expectedVersion: 1, title: 'x', unknown: true }, context),
      () => controller.linkRequirement(artifactId, 'not-a-uuid', { expectedVersion: 1 }, context),
      () => controller.linkRequirement('not-a-uuid', requirementId, { expectedVersion: 1 }, context),
      () => controller.linkRequirement(artifactId, requirementId, { expectedVersion: 1, requirementId }, context),
      () => controller.linkRequirement(artifactId, requirementId, { expectedVersion: 1, title: 'x' }, context),
      () => controller.unlinkRequirement(artifactId, requirementId, {}, context),
      () => controller.unlinkRequirement(artifactId, requirementId, { expectedVersion: 'abc' }, context),
      () => controller.unlinkRequirement(artifactId, requirementId, { expectedVersion: '1', extra: 'x' }, context),
      () => controller.rtm(projectId, { page: '1', extra: 'x' }, context),
    ]) {
      let caught: unknown;
      try { await call(); } catch (error) { caught = error; }
      expectValidationError(caught);
      expect(JSON.stringify((caught as ApiError).toBody())).not.toContain('Secret');
    }
    expect(service.createArtifact).not.toHaveBeenCalled();
    expect(service.listArtifacts).not.toHaveBeenCalled();
    expect(service.updateArtifact).not.toHaveBeenCalled();
  });

  it('adapts PUT and DELETE path/query inputs and passes server-owned context', async () => {
    const service = stubService({
      createArtifact: vi.fn(async () => ({ artifact: { id: artifactId }, replayed: true })),
    });
    const controller = new DesignTraceabilityController({ traceService: service });
    const created = await controller.create(
      projectId,
      { kind: 'test_case', title: '  Trimmed  ', body: '  Body  ' },
      key,
      context,
    );
    expect(created.status).toBe(201);
    expect(created.headers).toEqual({ 'idempotent-replayed': 'true' });
    expect(service.createArtifact).toHaveBeenCalledWith(
      projectId,
      { kind: 'test_case', title: 'Trimmed', body: 'Body' },
      key,
      {
        tenantId: context.session.tenantId,
        actorId: context.session.userId,
        requestId: context.session.id,
      },
    );

    const linked = await controller.linkRequirement(
      artifactId,
      requirementId,
      { expectedVersion: 3 },
      context,
    );
    expect(linked).toEqual({ status: 200, body: { id: artifactId, version: 2 } });
    expect(service.linkRequirement).toHaveBeenCalledWith(
      artifactId,
      { expectedVersion: 3, requirementId },
      expect.objectContaining({ tenantId: context.session.tenantId }),
    );

    await controller.unlinkRequirement(
      artifactId,
      requirementId,
      { expectedVersion: '4' },
      context,
    );
    expect(service.unlinkRequirement).toHaveBeenCalledWith(
      artifactId,
      requirementId,
      { expectedVersion: 4 },
      expect.objectContaining({ tenantId: context.session.tenantId }),
    );

    await controller.list(projectId, { page: '2', pageSize: '10', kind: 'flow', state: 'active' }, context);
    expect(service.listArtifacts).toHaveBeenCalledWith(
      projectId,
      { page: 2, pageSize: 10, kind: 'flow', state: 'active' },
      expect.objectContaining({ tenantId: context.session.tenantId }),
    );

    await controller.rtm(projectId, { page: '1', pageSize: '100' }, context);
    expect(service.listRtm).toHaveBeenCalledWith(
      projectId,
      { page: 1, pageSize: 100 },
      expect.objectContaining({ tenantId: context.session.tenantId }),
    );
  });

  it('maps domain errors to 403, 404, 409 and safe 500 without leaking messages', async () => {
    const cases: Array<[Error, number, string]> = [
      [new TraceAccessError('secret access detail'), 403, 'FORBIDDEN'],
      [new TraceNotFoundError('secret missing detail'), 404, 'NOT_FOUND'],
      [new TraceRequirementUnavailableError('provider secret'), 404, 'NOT_FOUND'],
      [new TraceVersionConflictError(), 409, 'VERSION_CONFLICT'],
      [new TraceTransitionError(), 409, 'INVALID_TRANSITION'],
      [new TraceLinkLimitError(), 409, 'TRACE_LINK_LIMIT_REACHED'],
      [new TraceIdempotencyConflictError(), 409, 'IDEMPOTENCY_KEY_REUSED'],
      [new Error('secret internal detail'), 500, 'INTERNAL_ERROR'],
    ];
    for (const [error, status, code] of cases) {
      const service = stubService({
        getArtifactById: vi.fn(async () => { throw error; }),
      });
      const controller = new DesignTraceabilityController({ traceService: service });
      let caught: unknown;
      try { await controller.get(artifactId, context); } catch (mapped) { caught = mapped; }
      expect(caught).toBeInstanceOf(ApiError);
      const apiError = caught as ApiError;
      expect(apiError.status).toBe(status);
      expect(apiError.code).toBe(code);
      expect(JSON.stringify(apiError.toBody())).not.toContain('secret');
    }

    const service = stubService({
      getArtifactById: vi.fn(async () => { CreateDesignArtifactInputSchema.parse({}); return { id: artifactId }; }),
    });
    const controller = new DesignTraceabilityController({ traceService: service });
    let caught: unknown;
    try { await controller.get(artifactId, context); } catch (mapped) { caught = mapped; }
    expectValidationError(caught);
  });
});


let db: DisposableDatabase;
let server: Server;
let base: string;
let tenantId: string;
let otherTenantId: string;
let projectHttpId: string;
let secondProjectHttpId: string;
let foreignProjectHttpId: string;
let fixtureRequirementId: string;
let secondRequirementId: string;
let foreignRequirementId: string;
const csrf = 'trace-http-csrf-token';
const sessionTokens: Record<string, string> = {};
const userIds: Record<string, string> = {};
const roleNames = [
  'owner',
  'analyst',
  'manager',
  'architect',
  'qa',
  'viewer',
  'developer',
  'admin',
  'outsider',
] as const;
const roleMap: Record<(typeof roleNames)[number], string> = {
  owner: 'Project Owner',
  analyst: 'Business Analyst',
  manager: 'Product Manager',
  architect: 'Solution Architect',
  qa: 'QA Engineer',
  viewer: 'Viewer',
  developer: 'Developer',
  admin: 'Platform Admin',
  outsider: 'Viewer',
};

function httpHeaders(token = 'owner', key?: string, csrfEnabled = true): Record<string, string> {
  return {
    cookie: `session=${sessionTokens[token] ?? token}`,
    'content-type': 'application/json',
    ...(key ? { 'idempotency-key': key } : {}),
    ...(csrfEnabled ? { 'x-csrf-token': csrf } : {}),
  };
}

async function request(path: string, method: string, body?: unknown, headers = httpHeaders()) {
  return fetch(`${base}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  const tenant = (await db.pool.query<{ id: string }>(
    'insert into tenants (slug,name) values ($1,$1) returning id', [`trace-http-${randomUUID()}`],
  )).rows[0]!.id;
  tenantId = tenant;
  otherTenantId = (await db.pool.query<{ id: string }>(
    'insert into tenants (slug,name) values ($1,$1) returning id', [`trace-http-foreign-${randomUUID()}`],
  )).rows[0]!.id;
  const addUser = async (email: string, targetTenant: string) => (await db.pool.query<{ id: string }>(
    'insert into users (tenant_id,email,display_name) values ($1,$2,$2) returning id', [targetTenant, email],
  )).rows[0]!.id;
  for (const name of roleNames) {
    userIds[name] = await addUser(`${name}-${randomUUID()}@example.test`, tenant);
  }
  const foreignUserId = await addUser(`foreign-${randomUUID()}@example.test`, otherTenantId);

  const addProject = async (targetTenant: string, name: string) => {
    const workspaceId = (await db.pool.query<{ id: string }>(
      'insert into workspaces (tenant_id,slug,name) values ($1,$2,$2) returning id',
      [targetTenant, `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID()}`],
    )).rows[0]!.id;
    const id = (await db.pool.query<{ id: string }>(
      'insert into projects (tenant_id,workspace_id,name) values ($1,$2,$3) returning id',
      [targetTenant, workspaceId, name],
    )).rows[0]!.id;
    return { id, workspaceId };
  };
  const project = await addProject(tenant, 'Trace HTTP project');
  const secondProject = await addProject(tenant, 'Trace HTTP second project');
  const foreignProject = await addProject(otherTenantId, 'Trace HTTP foreign project');
  projectHttpId = project.id;
  secondProjectHttpId = secondProject.id;
  foreignProjectHttpId = foreignProject.id;

  const roleId = async (name: string) => (await db.pool.query<{ id: string }>('select id from roles where name=$1', [name])).rows[0]!.id;
  for (const name of roleNames) {
    if (name === 'outsider') continue;
    await db.pool.query(
      'insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)',
      [tenant, userIds[name], await roleId(roleMap[name]), project.workspaceId, project.id],
    );
  }
  await db.pool.query(
    'insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)',
    [tenant, userIds.outsider!, await roleId('Viewer'), secondProject.workspaceId, secondProject.id],
  );
  await db.pool.query(
    'insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)',
    [otherTenantId, foreignUserId, await roleId('Project Owner'), foreignProject.workspaceId, foreignProject.id],
  );

  const addRequirement = async (targetTenant: string, targetProject: string, creator: string, title: string) =>
    (await db.pool.query<{ id: string }>(
      `insert into requirements (tenant_id,project_id,title,description,created_by,updated_by)
       values ($1,$2,$3,$4,$5,$5) returning id`,
      [targetTenant, targetProject, title, `Description for ${title}`, creator],
    )).rows[0]!.id;
  fixtureRequirementId = await addRequirement(tenant, projectHttpId, userIds.owner!, 'HTTP requirement');
  secondRequirementId = await addRequirement(tenant, secondProjectHttpId, userIds.owner!, 'Other project requirement');
  foreignRequirementId = await addRequirement(otherTenantId, foreignProjectHttpId, foreignUserId, 'Foreign requirement');

  const projects = new ProjectService({ memberships: new MembershipDirectory() });
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const traceService = new RealTraceService({
    projects,
    repositories: createTraceRepositories,
    requirementReader: createRequirementTraceReader(),
    audit,
  });

  for (const name of roleNames) {
    const id = randomUUID();
    const token = `v1.${tenant}.${id}.${randomBytes(32).toString('base64url')}`;
    sessionTokens[name] = token;
    await db.pool.query(
      'insert into sessions (id,tenant_id,user_id,token_hash,expires_at) values ($1,$2,$3,$4,$5)',
      [id, tenant, userIds[name], createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 3600000)],
    );
  }
  const auth = new AuthController({
    cookieName: 'session',
    csrfTokenFactory: () => csrf,
    sessionService: new SessionService({ pool: db.appPool }),
  });
  server = createApiServer({
    authController: auth,
    projectsController: new ProjectsController({ projectService: projects }),
    requirementsController: undefined,
    designTraceabilityController: new DesignTraceabilityController({ traceService }),
    idempotency: new IdempotencyStore(),
    bodyLimitBytes: 300_000,
    allowedOrigins: ['https://allowed.example.test'],
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP server address');
  base = `http://127.0.0.1:${address.port}`;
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

describe('design traceability HTTP routes', () => {
  it('serves the full create, link, read, edit, stale RTM, refresh, unlink and archive flow', async () => {
    const key = `trace-http-${randomUUID()}`;
    const createdResponse = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'architecture', title: ' HTTP architecture ', body: ' HTTP body ' },
      httpHeaders('architect', key),
    );
    expect(createdResponse.status).toBe(201);
    expect(createdResponse.headers.get('idempotent-replayed')).toBeNull();
    const created = await createdResponse.json() as {
      id: string; title: string; body: string; version: number; traceState: string; state: string;
    };
    expect(created).toMatchObject({
      title: 'HTTP architecture',
      body: 'HTTP body',
      version: 1,
      state: 'draft',
      traceState: 'untraced',
      requirementLinkCount: 0,
      requirements: [],
    });

    const replayResponse = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'architecture', title: ' HTTP architecture ', body: ' HTTP body ' },
      httpHeaders('architect', key),
    );
    expect(replayResponse.status).toBe(201);
    expect(replayResponse.headers.get('idempotent-replayed')).toBe('true');
    expect(await replayResponse.json()).toEqual(created);

    const linkedResponse = await request(
      `/api/v1/design-artifacts/${created.id}/requirements/${fixtureRequirementId}`,
      'PUT',
      { expectedVersion: 1 },
      httpHeaders('qa'),
    );
    expect(linkedResponse.status).toBe(200);
    const linked = await linkedResponse.json() as {
      version: number; traceState: string; requirements: Array<Record<string, unknown>>;
    };
    expect(linked).toMatchObject({
      version: 2,
      traceState: 'traced',
      requirementLinkCount: 1,
      requirements: [expect.objectContaining({
        requirementId: fixtureRequirementId,
        requirementTitle: 'HTTP requirement',
        linkedRequirementVersion: 1,
        currentRequirementVersion: 1,
        freshness: 'current',
      })],
    });
    expect(JSON.stringify(linked)).not.toContain('Description for HTTP requirement');

    const listed = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts?kind=architecture&state=draft&page=1&pageSize=10`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(listed.status).toBe(200);
    expect(await listed.json()).toMatchObject({
      data: [expect.objectContaining({ id: created.id, traceState: 'traced' })],
      pagination: { page: 1, pageSize: 10, totalItems: 1, totalPages: 1 },
    });

    const fetched = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(fetched.status).toBe(200);
    expect(await fetched.json()).toEqual(linked);

    const editedResponse = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'PATCH',
      { expectedVersion: 2, title: 'Edited architecture', state: 'active' },
      httpHeaders('manager'),
    );
    expect(editedResponse.status).toBe(200);
    expect(await editedResponse.json()).toMatchObject({
      title: 'Edited architecture',
      state: 'active',
      version: 3,
      traceState: 'traced',
    });

    const requirementRepository = createRequirementRepositories({
      tenantId: TenantIdSchema.parse(tenantId),
      actorId: UserIdSchema.parse(userIds.owner!),
      requestId: 'trace-http-test',
    });
    await requirementRepository.transaction((client) =>
      client.query(
        'update requirements set version = version + 1, updated_at = now() where tenant_id = $1 and id = $2',
        [tenantId, fixtureRequirementId],
      ),
    );

    const staleResponse = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(staleResponse.status).toBe(200);
    const stale = await staleResponse.json() as { version: number; traceState: string; requirements: Array<Record<string, unknown>> };
    expect(stale).toMatchObject({
      version: 3,
      traceState: 'stale',
      requirements: [expect.objectContaining({
        linkedRequirementVersion: 1,
        currentRequirementVersion: 2,
        freshness: 'stale',
      })],
    });

    const rtmResponse = await request(
      `/api/v1/projects/${projectHttpId}/rtm`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(rtmResponse.status).toBe(200);
    const rtm = await rtmResponse.json() as { data: Array<Record<string, unknown>> };
    expect(rtm.data).toEqual([expect.objectContaining({
      requirementId: fixtureRequirementId,
      requirementTitle: 'HTTP requirement',
      requirementVersion: 2,
      traceState: 'stale',
      artifacts: [expect.objectContaining({
        artifactId: created.id,
        linkedRequirementVersion: 1,
        freshness: 'stale',
      })],
    })]);
    expect(JSON.stringify(rtm)).not.toContain('Description for HTTP requirement');

    const refreshedResponse = await request(
      `/api/v1/design-artifacts/${created.id}/requirements/${fixtureRequirementId}`,
      'PUT',
      { expectedVersion: 3 },
      httpHeaders('analyst'),
    );
    expect(refreshedResponse.status).toBe(200);
    expect(await refreshedResponse.json()).toMatchObject({
      version: 4,
      traceState: 'traced',
      requirements: [expect.objectContaining({
        linkedRequirementVersion: 2,
        currentRequirementVersion: 2,
        freshness: 'current',
      })],
    });

    const unlinkedResponse = await request(
      `/api/v1/design-artifacts/${created.id}/requirements/${fixtureRequirementId}?expectedVersion=4`,
      'DELETE',
      undefined,
      httpHeaders('owner'),
    );
    expect(unlinkedResponse.status).toBe(200);
    expect(await unlinkedResponse.json()).toMatchObject({
      version: 5,
      traceState: 'untraced',
      requirementLinkCount: 0,
      requirements: [],
    });

    const archivedResponse = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'PATCH',
      { expectedVersion: 5, state: 'archived' },
      httpHeaders('owner'),
    );
    expect(archivedResponse.status).toBe(200);
    expect(await archivedResponse.json()).toMatchObject({ state: 'archived', version: 6 });
  });

  it('enforces CSRF on all mutation methods, authentication, and read-only viewer denial', async () => {
    const body = { kind: 'flow', title: 'CSRF artifact', body: 'Body' };
    for (const [path, method, requestBody] of [
      [`/api/v1/projects/${projectHttpId}/design-artifacts`, 'POST', body],
      [`/api/v1/design-artifacts/${randomUUID()}`, 'PATCH', { expectedVersion: 1, title: 'x' }],
      [`/api/v1/design-artifacts/${randomUUID()}/requirements/${fixtureRequirementId}`, 'PUT', { expectedVersion: 1 }],
      [`/api/v1/design-artifacts/${randomUUID()}/requirements/${fixtureRequirementId}?expectedVersion=1`, 'DELETE', undefined],
    ] as const) {
      const response = await request(
        path,
        method,
        requestBody,
        httpHeaders('owner', `csrf-key-${randomUUID()}`, false),
      );
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        error: { code: 'CSRF_FAILED', message: 'A valid CSRF token is required for this request' },
      });
    }

    for (const [path, method, requestBody] of [
      [`/api/v1/projects/${projectHttpId}/design-artifacts`, 'GET', undefined],
      [`/api/v1/projects/${projectHttpId}/design-artifacts`, 'POST', body],
      [`/api/v1/design-artifacts/${randomUUID()}`, 'GET', undefined],
      [`/api/v1/projects/${projectHttpId}/rtm`, 'GET', undefined],
    ] as const) {
      const response = await request(path, method, requestBody, {});
      expect(response.status).toBe(401);
    }

    const viewerKey = `viewer-${randomUUID()}`;
    const viewerCreate = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      body,
      httpHeaders('viewer', viewerKey),
    );
    expect(viewerCreate.status).toBe(403);
    expect(await viewerCreate.json()).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not have permission to access this resource' },
    });
    const viewerList = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(viewerList.status).toBe(200);

    const viewerFetched = await request(
      `/api/v1/design-artifacts/${randomUUID()}`,
      'GET',
      undefined,
      httpHeaders('viewer'),
    );
    expect(viewerFetched.status).toBe(404);

    const viewerArtifactResponse = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'flow', title: 'Viewer cannot edit', body: 'Body' },
      httpHeaders('owner', `viewer-target-${randomUUID()}`),
    );
    const viewerArtifact = await viewerArtifactResponse.json() as { id: string };
    const viewerView = await request(
      `/api/v1/design-artifacts/${viewerArtifact.id}`,
      'PATCH',
      { expectedVersion: 1, title: 'x' },
      httpHeaders('viewer'),
    );
    expect(viewerView.status).toBe(403);

    const developerCreate = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      body,
      httpHeaders('developer', `developer-${randomUUID()}`),
    );
    expect(developerCreate.status).toBe(403);
  });

  it('rejects invalid keys and payloads as 400 and maps stale versions, foreign IDs and caps to spec errors', async () => {
    const missingKey = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'flow', title: 'Missing key', body: 'Body' },
      httpHeaders('owner'),
    );
    expect(missingKey.status).toBe(400);
    expect(await missingKey.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });

    const malformedKey = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'flow', title: 'Malformed key', body: 'Body' },
      httpHeaders('owner', 'bad key'),
    );
    expect(malformedKey.status).toBe(400);

    const createdResponse = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'POST',
      { kind: 'test_case', title: 'Foreign test target', body: 'Body' },
      httpHeaders('owner', `foreign-${randomUUID()}`),
    );
    expect(createdResponse.status).toBe(201);
    const created = await createdResponse.json() as { id: string; version: number };

    const stalePatch = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'PATCH',
      { expectedVersion: 9, title: 'Stale edit' },
      httpHeaders('owner'),
    );
    expect(stalePatch.status).toBe(409);
    expect(await stalePatch.json()).toMatchObject({ error: { code: 'VERSION_CONFLICT' } });

    for (const [path, method, body] of [
      [`/api/v1/design-artifacts/${randomUUID()}`, 'GET', undefined],
      [`/api/v1/projects/${foreignProjectHttpId}/design-artifacts`, 'GET', undefined],
      [`/api/v1/projects/${foreignProjectHttpId}/rtm`, 'GET', undefined],
      [`/api/v1/design-artifacts/${created.id}/requirements/${secondRequirementId}`, 'PUT', { expectedVersion: 1 }],
      [`/api/v1/design-artifacts/${created.id}/requirements/${foreignRequirementId}`, 'PUT', { expectedVersion: 1 }],
    ] as const) {
      const response = await request(path, method, body, httpHeaders('owner'));
      expect(response.status).toBe(404);
    }

    const archived = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'PATCH',
      { expectedVersion: 1, state: 'archived' },
      httpHeaders('owner'),
    );
    expect(archived.status).toBe(200);
    const archivedEdit = await request(
      `/api/v1/design-artifacts/${created.id}`,
      'PATCH',
      { expectedVersion: 2, title: 'Archived edit' },
      httpHeaders('owner'),
    );
    expect(archivedEdit.status).toBe(409);
    expect(await archivedEdit.json()).toMatchObject({ error: { code: 'INVALID_TRANSITION' } });

    const badQuery = await request(
      `/api/v1/design-artifacts/${created.id}/requirements/${fixtureRequirementId}?expectedVersion=2&extra=1`,
      'DELETE',
      undefined,
      httpHeaders('owner'),
    );
    expect(badQuery.status).toBe(400);
  });

  it('handles concurrent/replayed durable creation and reauthorization after revocation', async () => {
    const key = `concurrent-http-${randomUUID()}`;
    const body = { kind: 'erd_ddl', title: 'Concurrent artifact', body: 'Body' };
    const responses = await Promise.all([
      request(`/api/v1/projects/${projectHttpId}/design-artifacts`, 'POST', body, httpHeaders('qa', key)),
      request(`/api/v1/projects/${projectHttpId}/design-artifacts`, 'POST', body, httpHeaders('qa', key)),
    ]);
    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    const payloads = await Promise.all(responses.map((response) => response.json() as Promise<{ id: string }>));
    expect(payloads[0]!.id).toBe(payloads[1]!.id);
    const replayHeaders = responses.map((response) => response.headers.get('idempotent-replayed'));
    expect(replayHeaders.filter((value) => value === 'true')).toHaveLength(1);

    const projectWorkspace = (await db.pool.query<{ workspace_id: string }>(
      'select workspace_id from projects where id = $1', [projectHttpId],
    )).rows[0]!.workspace_id;
    await db.pool.query(
      'delete from memberships where tenant_id = $1 and user_id = $2',
      [tenantId, userIds.qa!],
    );
    await db.pool.query(
      "insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,(select id from roles where name='Viewer'),$3,$4)",
      [tenantId, userIds.qa!, projectWorkspace, projectHttpId],
    );
    try {
      const replayedAfterRevocation = await request(
        `/api/v1/projects/${projectHttpId}/design-artifacts`,
        'POST',
        body,
        httpHeaders('qa', key),
      );
      expect(replayedAfterRevocation.status).toBe(403);
      const replayedAsReader = await request(
        `/api/v1/projects/${projectHttpId}/design-artifacts`,
        'GET',
        undefined,
        httpHeaders('qa'),
      );
      expect(replayedAsReader.status).toBe(200);
    } finally {
      await db.pool.query(
        'delete from memberships where tenant_id = $1 and user_id = $2',
        [tenantId, userIds.qa!],
      );
      await db.pool.query(
        "insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,(select id from roles where name='QA Engineer'),$3,$4)",
        [tenantId, userIds.qa!, projectWorkspace, projectHttpId],
      );
    }
  });

  it('preserves CORS allow-list/preflight behavior and security headers on traceability routes', async () => {
    const allowed = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'OPTIONS',
      undefined,
      { origin: 'https://allowed.example.test', 'access-control-request-method': 'POST' },
    );
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://allowed.example.test');
    expect(allowed.headers.get('access-control-allow-methods')).toContain('PATCH');
    expect(allowed.headers.get('access-control-allow-headers')).toContain('idempotency-key');

    const denied = await request(
      `/api/v1/projects/${projectHttpId}/design-artifacts`,
      'GET',
      undefined,
      { ...httpHeaders('viewer'), origin: 'https://evil.example.test' },
    );
    expect(denied.status).toBe(403);
    expect(await denied.json()).toMatchObject({ error: { code: 'CORS_ORIGIN_DENIED' } });

    const ok = await request(
      `/api/v1/projects/${projectHttpId}/rtm`,
      'GET',
      undefined,
      { ...httpHeaders('viewer'), origin: 'https://allowed.example.test' },
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://allowed.example.test');
    expect(ok.headers.get('x-content-type-options')).toBe('nosniff');
    expect(ok.headers.get('referrer-policy')).toBe('no-referrer');
  });
});
