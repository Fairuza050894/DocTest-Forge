import { once } from 'node:events';
import type { Server } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ProjectIdSchema, RequirementDetailSchema, RequirementIdSchema, SourceChunkIdSchema, TenantIdSchema, UserIdSchema } from '../../packages/contracts/src/index.js';
import { RequirementService } from '../../packages/requirements-docs/src/requirement-service.js';
import {
  RequirementAccessError,
  RequirementEvidenceLimitError,
  RequirementEvidenceUnavailableError,
  RequirementIdempotencyConflictError,
  RequirementNotFoundError,
  RequirementTransitionError,
  RequirementVersionConflictError,
} from '../../packages/requirements-docs/src/errors.js';
import { ApiError } from '../../apps/api/src/common/error-filter.js';
import { RequirementsController } from '../../apps/api/src/requirements/requirements.controller.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { ProjectService } from '../../packages/tenant-project/src/project-service.js';
import { createRequirementRepositories } from '../../packages/requirements-docs/src/requirement-repositories.js';
import { createEvidenceReader } from '../../packages/intake-evidence/src/evidence-reader.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';
import { SessionService } from '../../packages/identity-access/src/session-service.js';
import { InMemoryArtifactStorage } from '../../packages/platform/src/artifact-storage.js';
import { IdempotencyStore } from '../../packages/platform/src/idempotency.js';
import { SourceService } from '../../packages/intake-evidence/src/source-service.js';
import { SourceDeletionService } from '../../packages/intake-evidence/src/source-deletion.js';
import { SourceController } from '../../apps/api/src/sources/source.controller.js';
import { createIntakeRepositories } from '../../packages/intake-evidence/src/intake-repositories.js';
import { IngestionPipeline } from '../../packages/intake-evidence/src/ingestion-pipeline.js';
import { createDefaultParserRegistry } from '../../packages/intake-evidence/src/parsers/registry.js';

const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');
const requirementId = RequirementIdSchema.parse('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
const chunkId = SourceChunkIdSchema.parse('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const actorId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const csrf = 'http-requirements-csrf-token';
let db: DisposableDatabase;
let server: Server;
let base: string;
let ownerId: string;
let analystId: string;
let viewerId: string;
let projectHttpId: string;
let foreignProjectHttpId: string;
let fixtureChunkId: string;
let foreignChunkId: string;
let foreignRequirementId: string;
let httpTenantId: string;
const sessionTokens: Record<string, string> = {};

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
    'insert into tenants (slug,name) values ($1,$1) returning id', [`requirements-http-${randomUUID()}`],
  )).rows[0]!.id;
  httpTenantId = tenant;
  const addUser = async (name: string) => (await db.pool.query<{ id: string }>(
    'insert into users (tenant_id,email,display_name) values ($1,$2,$2) returning id', [tenant, `${name}-${randomUUID()}@example.test`],
  )).rows[0]!.id;
  ownerId = await addUser('owner');
  analystId = await addUser('analyst');
  viewerId = await addUser('viewer');
  const addProject = async (name: string) => {
    const workspaceId = (await db.pool.query<{ id: string }>(
      'insert into workspaces (tenant_id,slug,name) values ($1,$2,$2) returning id', [tenant, `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomUUID()}`],
    )).rows[0]!.id;
    const id = (await db.pool.query<{ id: string }>(
      'insert into projects (tenant_id,workspace_id,name) values ($1,$2,$3) returning id', [tenant, workspaceId, name],
    )).rows[0]!.id;
    return { id, workspaceId };
  };
  const project = await addProject('Requirements HTTP project');
  const foreign = await addProject('Foreign HTTP project');
  projectHttpId = project.id;
  foreignProjectHttpId = foreign.id;
  const adminId = await addUser('admin');
  const managerId = await addUser('manager');
  const roleId = async (name: string) => (await db.pool.query<{ id: string }>('select id from roles where name=$1', [name])).rows[0]!.id;
  for (const [actor, role, scope] of [
    [ownerId, 'Project Owner', project], [analystId, 'Business Analyst', project], [viewerId, 'Viewer', project],
    [adminId, 'Platform Admin', project], [managerId, 'Product Manager', project],
  ] as const) {
    await db.pool.query(
      'insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)',
      [tenant, actor, await roleId(role), scope.workspaceId, scope.id],
    );
  }
  const storage = new InMemoryArtifactStorage({ maxBytes: 1024 * 1024 });
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const ingest = async (targetProjectId: string) => {
    const repositories = createIntakeRepositories({ tenantId: tenant, actorId: ownerId, projectId: targetProjectId });
    const registry = createDefaultParserRegistry();
    const parser = registry.resolve('text/plain');
    const artifact = await storage.put({ tenantId: tenant, key: randomUUID(), contentType: 'text/plain', body: Buffer.from('fixture evidence') });
    const source = await repositories.sources.create({ projectId: targetProjectId, fileName: `${randomUUID()}.txt`, contentType: 'text/plain', sha256: artifact.sha256, byteSize: artifact.size, createdBy: ownerId });
    const version = await repositories.versions.create({ sourceId: source.id, projectId: targetProjectId, version: 1, sha256: artifact.sha256, byteSize: artifact.size, contentType: 'text/plain', storageKey: artifact.key, parserId: parser.id, parserVersion: parser.version });
    const job = await repositories.jobs.enqueue({ projectId: targetProjectId, sourceVersionId: version.id });
    await db.pool.query("update ingestion_jobs set state='running', lease_owner='http-fixture', lease_expires_at=now()+interval '1 minute' where id=$1", [job.id]);
    const pipeline = new IngestionPipeline({ repositories, storage, registry, audit, actorId: ownerId });
    expect(await pipeline.run({ id: job.id, tenantId: tenant, projectId: targetProjectId, sourceVersionId: version.id })).toEqual({ state: 'succeeded', chunkCount: 1 });
    return (await repositories.chunks.listByVersion(version.id, { page: 1, pageSize: 1 })).items[0]!.id;
  };
  fixtureChunkId = await ingest(projectHttpId);
  foreignChunkId = await ingest(foreignProjectHttpId);
  foreignRequirementId = (await db.pool.query<{ id: string }>(
    "insert into requirements (tenant_id,project_id,title,description,created_by,updated_by) values ($1,$2,'Foreign','Foreign',$3,$3) returning id", [tenant, foreignProjectHttpId, ownerId],
  )).rows[0]!.id;
  const projects = new ProjectService();
  const requirementService = new RequirementService({
    projects,
    repositories: createRequirementRepositories,
    evidenceReader: createEvidenceReader(),
    audit: new AuditService({ runInTenant: withTenantTransaction }),
  });
  const userByToken: Record<string, string> = { owner: ownerId, analyst: analystId, viewer: viewerId, admin: adminId, manager: managerId };
  for (const [name, userId] of Object.entries(userByToken)) {
    const id = randomUUID();
    const token = `v1.${tenant}.${id}.${randomBytes(32).toString('base64url')}`;
    sessionTokens[name] = token;
    await db.pool.query('insert into sessions (id,tenant_id,user_id,token_hash,expires_at) values ($1,$2,$3,$4,$5)', [id, tenant, userId, createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 3600000)]);
  }
  const auth = new AuthController({ cookieName: 'session', csrfTokenFactory: () => csrf, sessionService: new SessionService({ pool: db.appPool }) });
  server = createApiServer({
    authController: auth,
    projectsController: new ProjectsController({ projectService: projects }),
    requirementsController: new RequirementsController({ requirementService }),
    sourceController: new SourceController({ sourceService: new SourceService({ projects, storage, audit }), deletionService: new SourceDeletionService({ storage, audit }) }),
    idempotency: new IdempotencyStore(),
    bodyLimitBytes: 1024,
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

const context = {
  session: {
    id: 'session', tenantId, userId: actorId,
    user: { id: actorId, tenantId, email: 'owner@example.test', displayName: 'Owner' },
    roles: ['Project Owner'], workspaceIds: [], expiresAt: '2026-12-21T00:00:00.000Z',
  },
  csrfToken: 'csrf',
};
const detail = { id: requirementId, title: 'Requirement' };

function createController(overrides: Partial<RequirementService> = {}) {
  const service = {
    create: vi.fn().mockResolvedValue({ requirement: detail, replayed: false }),
    list: vi.fn().mockResolvedValue({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } }),
    getById: vi.fn().mockResolvedValue(detail),
    update: vi.fn().mockResolvedValue(detail),
    linkEvidence: vi.fn().mockResolvedValue(detail),
    unlinkEvidence: vi.fn().mockResolvedValue(detail),
    ...overrides,
  } as unknown as RequirementService;
  return { controller: new RequirementsController({ requirementService: service }), service };
}

describe('requirements HTTP routes', () => {
  const projectPath = () => `/api/v1/projects/${projectHttpId}/requirements`;

  it('serves create, evidence link, list, get, update, unlink and archive over Node HTTP', async () => {
    const key = `create-${randomUUID()}`;
    const createdResponse = await request(projectPath(), 'POST', { title: ' HTTP requirement ', description: ' HTTP description ' }, httpHeaders('owner', key));
    expect(createdResponse.status).toBe(201);
    const created = await createdResponse.json() as { id: string; title: string; version: number; evidenceState: string };
    expect(created).toMatchObject({ title: 'HTTP requirement', version: 1, evidenceState: 'unlinked' });
    expect(JSON.stringify(created)).not.toContain('fixture evidence');
    const linkedResponse = await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}`, 'PUT', { expectedVersion: 1 });
    expect(linkedResponse.status).toBe(200);
    const linked = await linkedResponse.json();
    expect(linked).toMatchObject({ version: 2, evidenceState: 'linked', evidence: [expect.objectContaining({ chunkId: fixtureChunkId })] });
    expect(JSON.stringify(linked)).not.toContain('fixture evidence');
    const listed = await request(projectPath(), 'GET');
    expect(listed.status).toBe(200);
    expect(await listed.json()).toMatchObject({ data: [expect.objectContaining({ id: created.id })] });
    const get = await request(`/api/v1/requirements/${created.id}`, 'GET');
    expect(get.status).toBe(200);
    expect(await get.json()).toEqual(linked);
    const edited = await request(`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 2, title: 'Edited requirement' });
    expect(edited.status).toBe(200);
    expect(await edited.json()).toMatchObject({ title: 'Edited requirement', version: 3, evidenceState: 'linked' });
    const unlinked = await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}?expectedVersion=3`, 'DELETE');
    expect(unlinked.status).toBe(200);
    expect(await unlinked.json()).toMatchObject({ version: 4, evidenceState: 'unlinked' });
    const archived = await request(`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 4, state: 'archived' });
    expect(archived.status).toBe(200);
    expect(await archived.json()).toMatchObject({ state: 'archived', version: 5, evidenceState: 'unlinked' });
  });

  it('authenticates every route, denies read-only mutation and accepts author-role mutation', async () => {
    expect((await request(projectPath(), 'GET', undefined, {})).status).toBe(401);
    expect((await request(projectPath(), 'GET', undefined, httpHeaders('viewer'))).status).toBe(200);
    const viewerCreate = await request(projectPath(), 'POST', { title: 'Denied', description: 'Denied' }, httpHeaders('viewer', `viewer-${randomUUID()}`));
    expect(viewerCreate.status).toBe(403);
    const analystCreate = await request(projectPath(), 'POST', { title: 'Analyst', description: 'Created by analyst' }, httpHeaders('analyst', `analyst-${randomUUID()}`));
    expect(analystCreate.status).toBe(201);
    const created = await analystCreate.json() as { id: string };
    expect((await request(`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 1, description: 'Updated by analyst' }, httpHeaders('analyst'))).status).toBe(200);
    for (const token of ['admin', 'manager']) {
      expect((await request(projectPath(), 'POST', { title: token, description: 'Author role' }, httpHeaders(token, `author-${randomUUID()}`))).status).toBe(201);
    }
    const paths = [
      [projectPath(), 'POST', { title: 'No session', description: 'Denied' }],
      [`/api/v1/requirements/${created.id}`, 'GET', undefined],
      [`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 2, title: 'Denied' }],
      [`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}`, 'PUT', { expectedVersion: 2 }],
      [`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}?expectedVersion=2`, 'DELETE', undefined],
    ] as const;
    for (const [path, method, body] of paths) {
      expect((await request(path, method, body, {})).status).toBe(401);
      if (method !== 'GET') expect((await request(path, method, body, httpHeaders('viewer', `deny-${randomUUID()}`))).status).toBe(403);
    }
  });

  it('enforces CSRF on all four mutation methods and validates keys and versions', async () => {
    const missingCsrf = httpHeaders('owner', `csrf-${randomUUID()}`, false);
    expect((await request(projectPath(), 'POST', { title: 'CSRF', description: 'Check' }, missingCsrf)).status).toBe(403);
    const created = await (await request(projectPath(), 'POST', { title: 'CSRF target', description: 'Check' }, httpHeaders('owner', `csrf-ok-${randomUUID()}`))).json() as { id: string };
    expect((await request(`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 1, title: 'x' }, missingCsrf)).status).toBe(403);
    expect((await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}`, 'PUT', { expectedVersion: 1 }, missingCsrf)).status).toBe(403);
    expect((await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}?expectedVersion=1`, 'DELETE', undefined, missingCsrf)).status).toBe(403);
    const noKey = httpHeaders(); delete noKey['idempotency-key'];
    expect((await request(projectPath(), 'POST', { title: 'No key', description: 'Check' }, noKey)).status).toBe(400);
    expect((await request(projectPath(), 'POST', { title: 'Bad key', description: 'Check' }, httpHeaders('owner', 'bad key'))).status).toBe(400);
    expect((await request(`/api/v1/requirements/${created.id}`, 'PATCH', { expectedVersion: 8, title: 'Stale' })).status).toBe(409);
    expect((await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}`, 'PUT', { expectedVersion: 8 })).status).toBe(409);
    expect((await request(`/api/v1/requirements/${created.id}/evidence/${fixtureChunkId}?expectedVersion=8`, 'DELETE')).status).toBe(409);
  });

  it('uses durable create idempotency under concurrent retry and reauthenticates replay', async () => {
    const key = `retry-${randomUUID()}`;
    const body = { title: 'Durable retry', description: 'Stable intent' };
    const results = await Promise.all([
      request(projectPath(), 'POST', body, httpHeaders('owner', key)),
      request(projectPath(), 'POST', body, httpHeaders('owner', key)),
    ]);
    expect(results.map((item) => item.status)).toEqual([201, 201]);
    const first = RequirementDetailSchema.parse(await results[0]!.json());
    expect(await results[1]!.json()).toEqual(first);
    expect(results.some((item) => item.headers.get('idempotent-replayed') === 'true')).toBe(true);
    await db.pool.query('update memberships set project_id=$1, workspace_id=(select workspace_id from projects where id=$1) where tenant_id=$2 and user_id=$3', [foreignProjectHttpId, httpTenantId, ownerId]);
    try {
      expect((await request(projectPath(), 'POST', body, httpHeaders('owner', key))).status).toBe(404);
    } finally {
      await db.pool.query('update memberships set project_id=$1, workspace_id=(select workspace_id from projects where id=$1) where tenant_id=$2 and user_id=$3', [projectHttpId, httpTenantId, ownerId]);
    }
    const replay = await request(projectPath(), 'POST', { title: ' Durable retry ', description: ' Stable intent ' }, httpHeaders('owner', key));
    expect(replay.status).toBe(201);
    expect(replay.headers.get('idempotent-replayed')).toBe('true');
    expect(await replay.json()).toEqual(first);
    expect((await request(projectPath(), 'POST', { ...body, title: 'Different intent' }, httpHeaders('owner', key))).status).toBe(409);
    const persisted = await db.pool.query('select id from requirements where tenant_id=$1 and title=$2', [httpTenantId, body.title]);
    expect(persisted.rows).toEqual([{ id: first.id }]);
    const projects = new ProjectService();
    const reconstructed = createApiServer({
      authController: new AuthController({ cookieName: 'session', csrfTokenFactory: () => csrf, sessionService: new SessionService({ pool: db.appPool }) }),
      projectsController: new ProjectsController({ projectService: projects }),
      requirementsController: new RequirementsController({ requirementService: new RequirementService({ projects, repositories: createRequirementRepositories, evidenceReader: createEvidenceReader(), audit: new AuditService({ runInTenant: withTenantTransaction }) }) }),
      allowedOrigins: [],
    });
    reconstructed.listen(0, '127.0.0.1');
    try {
      await once(reconstructed, 'listening');
      const address = reconstructed.address();
      if (!address || typeof address === 'string') throw new Error('Expected TCP server address');
      const retry = await fetch(`http://127.0.0.1:${address.port}${projectPath()}`, { method: 'POST', headers: httpHeaders('owner', key), body: JSON.stringify(body) });
      expect(retry.status).toBe(201);
      expect(retry.headers.get('idempotent-replayed')).toBe('true');
      expect(await retry.json()).toEqual(first);
    } finally {
      const closed = once(reconstructed, 'close');
      reconstructed.close();
      reconstructed.closeAllConnections();
      await closed;
    }
    await db.pool.query('update sessions set revoked_at=now() where tenant_id=$1 and user_id=$2', [httpTenantId, ownerId]);
    try {
      expect((await request(projectPath(), 'POST', body, httpHeaders('owner', key))).status).toBe(401);
    } finally {
      await db.pool.query('update sessions set revoked_at=null where tenant_id=$1 and user_id=$2', [httpTenantId, ownerId]);
    }
  });

  it('hides foreign project resources and enforces CORS origin allowlisting', async () => {
    const foreign = await request(`/api/v1/projects/${foreignProjectHttpId}/requirements`, 'POST', { title: 'Foreign', description: 'Not reachable' }, httpHeaders('owner', `foreign-${randomUUID()}`));
    expect(foreign.status).toBe(404);
    expect((await request(`/api/v1/requirements/${foreignRequirementId}`, 'GET')).status).toBe(404);
    expect((await request(`/api/v1/requirements/${foreignRequirementId}`, 'PATCH', { expectedVersion: 1, title: 'Denied' })).status).toBe(404);
    const created = await (await request(projectPath(), 'POST', { title: 'Foreign evidence', description: 'No cross-project references' }, httpHeaders('owner', `foreign-evidence-${randomUUID()}`))).json() as { id: string };
    expect((await request(`/api/v1/requirements/${created.id}/evidence/${foreignChunkId}`, 'PUT', { expectedVersion: 1 })).status).toBe(404);
    const unchanged = await request(`/api/v1/requirements/${created.id}`, 'GET');
    expect(await unchanged.json()).toMatchObject({ version: 1, evidenceState: 'unlinked', evidence: [] });
    const preflight = await request(projectPath(), 'OPTIONS', undefined, { origin: 'https://allowed.example.test', 'access-control-request-method': 'PATCH', 'access-control-request-headers': 'content-type, x-csrf-token, idempotency-key' });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toContain('PATCH');
    expect(preflight.headers.get('access-control-allow-methods')).toContain('DELETE');
    expect(preflight.headers.get('access-control-allow-methods')).toContain('PUT');
    expect(preflight.headers.get('access-control-allow-origin')).toBe('https://allowed.example.test');
    expect(preflight.headers.get('access-control-allow-credentials')).toBe('true');
    expect(preflight.headers.get('access-control-allow-headers')).toContain('idempotency-key');
    const denied = await request(projectPath(), 'OPTIONS', undefined, { origin: 'https://evil.example.test' });
    expect(denied.status).toBe(403);
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
    expect((await request(projectPath(), 'GET', undefined, { ...httpHeaders(), origin: 'https://evil.example.test' })).status).toBe(403);
  });
  it('preserves body limits, security headers and existing project/source errors', async () => {
    const tooLarge = await request(projectPath(), 'POST', { title: 'Large', description: 'x'.repeat(1024) }, httpHeaders('owner', `large-${randomUUID()}`));
    expect(tooLarge.status).toBe(413);
    expect(tooLarge.headers.get('x-content-type-options')).toBe('nosniff');
    expect(tooLarge.headers.get('cache-control')).toBe('no-store');
    expect(tooLarge.headers.get('x-request-id')).toBeTruthy();
    const invalidJson = await fetch(`${base}${projectPath()}`, { method: 'POST', headers: httpHeaders('owner', `json-${randomUUID()}`), body: '{' });
    expect(invalidJson.status).toBe(400);
    expect(await invalidJson.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });
    expect((await request(`/api/v1/projects/${projectHttpId}`, 'GET')).status).toBe(200);
    expect((await request(`/api/v1/projects/${foreignProjectHttpId}`, 'GET')).status).toBe(404);
    const noProjectKey = await request('/api/v1/projects', 'POST', {});
    expect(noProjectKey.status).toBe(422);
    expect(await noProjectKey.json()).toMatchObject({ error: { code: 'IDEMPOTENCY_KEY_REQUIRED' } });
    const noSourceKey = await request(`/api/v1/projects/${projectHttpId}/sources`, 'POST', {});
    expect(noSourceKey.status).toBe(422);
    expect(await noSourceKey.json()).toMatchObject({ error: { code: 'IDEMPOTENCY_KEY_REQUIRED' } });
    expect((await request(`/api/v1/sources/${randomUUID()}`, 'GET')).status).toBe(404);
  });
});

describe('requirements controller boundary', () => {
  it('validates strict inputs and never reflects submitted content or keys', async () => {
    const { controller, service } = createController();
    const invalids = await Promise.all([
      controller.create(projectId, { title: 'SECRET', description: 'desc', extra: 'SECRET' }, 'bad key SECRET', context),
      controller.update(requirementId, { expectedVersion: 1, title: 'SECRET', extra: 'SECRET' }, context),
    ].map((promise) => promise.catch((error: unknown) => error)));
    for (const error of invalids) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(400);
      expect(JSON.stringify((error as ApiError).toBody())).not.toContain('SECRET');
    }
    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
  });

  it('rejects invalid path ids, content, unknown fields and missing or malformed idempotency keys as 400', async () => {
    const { controller, service } = createController();
    const invalids = await Promise.all([
      controller.create('not-a-uuid', { title: 'SECRET', description: 'desc' }, 'valid-key-123', context),
      controller.create(projectId, { title: '   ', description: 'desc' }, 'valid-key-123', context),
      controller.create(projectId, { title: 'ok', description: 'desc', secret: 'SECRET' }, 'valid-key-123', context),
      controller.create(projectId, { title: 'SECRET', description: 'desc' }, undefined, context),
      controller.create(projectId, { title: 'SECRET', description: 'desc' }, 'bad key SECRET', context),
    ].map((promise) => promise.catch((error: unknown) => error)));
    for (const error of invalids) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).status).toBe(400);
      expect(JSON.stringify((error as ApiError).toBody())).not.toContain('SECRET');
    }
    expect(service.create).not.toHaveBeenCalled();
  });

  it('strictly validates list and unlink queries and turns evidence paths into typed service inputs', async () => {
    const { controller, service } = createController();
    await expect(controller.list(projectId, { page: '1', unknown: 'x' }, context)).rejects.toMatchObject({ status: 400 });
    await expect(controller.unlinkEvidence(requirementId, chunkId, { expectedVersion: '2', extra: 'x' }, context)).rejects.toMatchObject({ status: 400 });
    await expect(controller.update(requirementId, { expectedVersion: 1 }, context)).rejects.toMatchObject({ status: 400 });
    await expect(controller.get('bad-id', context)).rejects.toMatchObject({ status: 400 });
    expect(service.unlinkEvidence).not.toHaveBeenCalled();

    expect(await controller.linkEvidence(requirementId, chunkId, { expectedVersion: 2 }, context)).toEqual({ status: 200, body: detail });
    expect(service.linkEvidence).toHaveBeenCalledWith(requirementId, { expectedVersion: 2, chunkId }, { tenantId, actorId });
  });

  it('returns 201 and replay header only for durable idempotent replay', async () => {
    const { controller, service } = createController();
    expect(await controller.create(projectId, { title: 'A', description: 'B' }, 'key-123456', context)).toEqual({ status: 201, body: detail });
    (service.create as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ requirement: detail, replayed: true });
    expect(await controller.create(projectId, { title: 'A', description: 'B' }, 'key-123456', context)).toEqual({ status: 201, body: detail, headers: { 'idempotent-replayed': 'true' } });
    expect(service.create).toHaveBeenCalledWith(projectId, { title: 'A', description: 'B' }, 'key-123456', { tenantId, actorId });
  });

  it.each([
    [new RequirementAccessError(), 403],
    [new RequirementNotFoundError(), 404],
    [new RequirementEvidenceUnavailableError(), 404],
    [new RequirementVersionConflictError(), 409],
    [new RequirementTransitionError(), 409],
    [new RequirementEvidenceLimitError(), 409],
    [new RequirementIdempotencyConflictError(), 409],
    [new Error('SECRET SQL / title'), 500],
  ])('maps service failures safely (%s) to %i', async (failure, status) => {
    const { controller } = createController({ getById: vi.fn().mockRejectedValue(failure) } as Partial<RequirementService>);
    await expect(controller.get(requirementId, context)).rejects.toMatchObject({ status });
    if (status === 500) {
      await expect(controller.get(requirementId, context)).rejects.toMatchObject({ message: 'An unexpected error occurred' });
    }
  });
});
