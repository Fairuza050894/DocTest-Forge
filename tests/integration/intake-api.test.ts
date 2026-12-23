import { once } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { TenantIdSchema, UserIdSchema, type Source } from '../../packages/contracts/src/index.js';
import { ProjectService } from '../../packages/tenant-project/src/project-service.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { InMemoryArtifactStorage } from '../../packages/platform/src/artifact-storage.js';
import { IdempotencyStore } from '../../packages/platform/src/idempotency.js';
import { SourceService } from '../../packages/intake-evidence/src/source-service.js';
import { SourceDeletionService } from '../../packages/intake-evidence/src/source-deletion.js';
import { createIntakeRepositories } from '../../packages/intake-evidence/src/intake-repositories.js';
import { SourceController } from '../../apps/api/src/sources/source.controller.js';
import { ProjectsController } from '../../apps/api/src/projects/projects.controller.js';
import { AuthController } from '../../apps/api/src/auth/auth.controller.js';
import { createApiServer } from '../../apps/api/src/common/http-app.js';

let db: DisposableDatabase;
let base: string;
let server: ReturnType<typeof createApiServer>;
let tenantId: string;
let userId: string;
let viewerId: string;
let projectId: string;
let foreignProjectId: string;
let foreignSourceId: string;
let foreignJobId: string;
const csrf = 'test-csrf-token-'.padEnd(40, 'x');
const storage = new InMemoryArtifactStorage({ maxBytes: 25 * 1024 * 1024 });
const upload = (text = '# API source', fileName = `${randomUUID()}.md`) => ({
  fileName, contentType: 'text/markdown', contentBase64: Buffer.from(text).toString('base64'),
});
function headers(token = 'owner', key = randomUUID()): Record<string, string> {
  return { cookie: `session=${token}`, 'x-csrf-token': csrf, 'content-type': 'application/json', 'idempotency-key': key };
}
function post(body: unknown, requestHeaders = headers(), targetProject = projectId) {
  return fetch(`${base}/api/v1/projects/${targetProject}/sources`, {
    method: 'POST', headers: requestHeaders, body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  const seed = async (slug: string) => {
    const tenant = (await db.pool.query<{ id: string }>('insert into tenants (slug, name) values ($1, $1) returning id', [slug])).rows[0]!.id;
    const user = (await db.pool.query<{ id: string }>('insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id', [tenant, `${slug}@example.test`])).rows[0]!.id;
    const workspace = (await db.pool.query<{ id: string }>('insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id', [tenant, slug])).rows[0]!.id;
    const project = (await db.pool.query<{ id: string }>('insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id', [tenant, workspace, slug])).rows[0]!.id;
    await db.pool.query(`insert into memberships (tenant_id, user_id, workspace_id, project_id, role_id) select $1, $2, $3, $4, id from roles where name = 'Project Owner'`, [tenant, user, workspace, project]);
    return { tenant, user, workspace, project };
  };
  const own = await seed('source-api');
  const foreign = await seed('source-foreign');
  tenantId = own.tenant; userId = own.user; projectId = own.project; foreignProjectId = foreign.project;
  viewerId = (await db.pool.query<{ id: string }>('insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id', [tenantId, 'viewer@example.test'])).rows[0]!.id;
  await db.pool.query(`insert into memberships (tenant_id, user_id, workspace_id, project_id, role_id) select $1, $2, $3, $4, id from roles where name = 'Viewer'`, [tenantId, viewerId, own.workspace, projectId]);
  foreignSourceId = (await db.pool.query<{ id: string }>(`insert into sources (tenant_id, project_id, created_by, file_name, content_type, sha256, byte_size) values ($1, $2, $3, 'foreign.md', 'text/markdown', $4, 1) returning id`, [foreign.tenant, foreign.project, foreign.user, 'a'.repeat(64)])).rows[0]!.id;
  const foreignVersionId = (await db.pool.query<{ id: string }>(`insert into source_versions (tenant_id, source_id, project_id, version, sha256, byte_size, content_type, storage_key, parser_id, parser_version) values ($1, $2, $3, 1, $4, 1, 'text/markdown', 'foreign-key', 'markdown', '1') returning id`, [foreign.tenant, foreignSourceId, foreign.project, 'a'.repeat(64)])).rows[0]!.id;
  foreignJobId = (await db.pool.query<{ id: string }>(`insert into ingestion_jobs (tenant_id, project_id, source_version_id) values ($1, $2, $3) returning id`, [foreign.tenant, foreign.project, foreignVersionId])).rows[0]!.id;
  const projects = new ProjectService();
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const service = new SourceService({ projects, storage, audit });
  server = createApiServer({
    authController: new AuthController({ cookieName: 'session', csrfTokenFactory: () => csrf, sessionService: {
      resolve: async (token) => ['owner', 'viewer'].includes(token) ? {
        id: `session-${token}`, tenantId, userId: token === 'owner' ? userId : viewerId,
        user: { id: token === 'owner' ? userId : viewerId, tenantId, email: 'test@example.test', displayName: 'Test' },
        roles: ['Platform Admin'], workspaceIds: [], expiresAt: '2099-01-01T00:00:00.000Z',
      } : null,
      revoke: async () => undefined,
    } }),
    projectsController: new ProjectsController({ projectService: projects }),
    sourceController: new SourceController({
      sourceService: service,
      deletionService: new SourceDeletionService({ storage, audit }),
    }),
    idempotency: new IdempotencyStore(), allowedOrigins: [],
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP server');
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


describe('source upload API', () => {
  it('deletes unheld sources and blocks legal-held sources', async () => {
    const held = await (await post(upload('Held source'))).json() as Source;
    await createIntakeRepositories({ tenantId, actorId: userId }).sources.setLegalHold(held.id, true);
    const heldResponse = await fetch(`${base}/api/v1/sources/${held.id}`, { method: 'DELETE', headers: headers() });
    expect(heldResponse.status).toBe(409);
    expect(await heldResponse.json()).toMatchObject({ error: { code: 'LEGAL_HOLD_ACTIVE' } });
    expect((await fetch(`${base}/api/v1/sources/${held.id}`, { headers: headers() })).status).toBe(200);

    const removable = await (await post(upload('Removable source'))).json() as Source;
    expect((await fetch(`${base}/api/v1/sources/${removable.id}`, { method: 'DELETE', headers: headers('viewer') })).status).toBe(403);
    const response = await fetch(`${base}/api/v1/sources/${removable.id}`, { method: 'DELETE', headers: headers() });
    expect(response.status).toBe(202);
    expect((await fetch(`${base}/api/v1/sources/${removable.id}`, { headers: headers() })).status).toBe(404);
    expect((await fetch(`${base}/api/v1/sources/${foreignSourceId}`, { method: 'DELETE', headers: headers() })).status).toBe(404);
    expect((await fetch(`${base}/api/v1/sources/${removable.id}`, { method: 'DELETE' })).status).toBe(401);
  });

  it('requires CSRF for source deletion', async () => {
    const source = await (await post(upload('CSRF deletion'))).json() as Source;
    const requestHeaders = headers();
    delete requestHeaders['x-csrf-token'];
    expect((await fetch(`${base}/api/v1/sources/${source.id}`, { method: 'DELETE', headers: requestHeaders })).status).toBe(403);
  });

  it('requires authentication, CSRF, and an idempotency key', async () => {
    expect((await post(upload(), { 'content-type': 'application/json' })).status).toBe(401);
    const noCsrf = headers(); delete noCsrf['x-csrf-token'];
    expect((await post(upload(), noCsrf)).status).toBe(403);
    const noKey = headers(); delete noKey['idempotency-key'];
    expect((await post(upload(), noKey)).status).toBe(422);
  });
  it('uses persisted membership rather than session roles', async () => {
    expect((await post(upload(), headers('viewer'))).status).toBe(403);
    expect((await post(upload(), headers(), foreignProjectId)).status).toBe(404);
    const foreignSource = await fetch(`${base}/api/v1/sources/${foreignSourceId}`, { headers: headers() });
    expect(foreignSource.status).toBe(404);
  });
  it('creates source, immutable version, queued job and audit and replays one intent', async () => {
    const body = upload(); const h = headers();
    const created = await post(body, h);
    expect(created.status).toBe(201);
    const result = await created.json() as Source & { jobId: string; sourceVersionId: string };
    expect(result).toMatchObject({ tenantId, projectId, status: 'processing', latestVersion: 1 });
    expect(result.jobId).toBeTruthy(); expect(result.sourceVersionId).toBeTruthy();
    const job = await db.pool.query('select state from ingestion_jobs where id = $1 and source_version_id = $2', [result.jobId, result.sourceVersionId]);
    expect(job.rows).toEqual([{ state: 'queued' }]);
    const events = await db.pool.query('select action from audit_events where target_id = $1', [result.id]);
    expect(events.rows).toEqual([{ action: 'source.uploaded' }]);
    const replay = await post(body, h);
    expect(replay.status).toBe(201); expect(await replay.json()).toEqual(result);
    const duplicate = await post(body);
    expect(duplicate.status).toBe(409); expect(await duplicate.json()).toMatchObject({ error: { code: 'DUPLICATE_SOURCE' } });
  expect((await post({ ...body, contentBase64: Buffer.from('Changed').toString('base64') }, h)).status).toBe(409);
  const jobStatus = await fetch(`${base}/api/v1/ingestion-jobs/${result.jobId}`, { headers: headers() });
  expect(jobStatus.status).toBe(200);
  expect(await jobStatus.json()).toMatchObject({ id: result.jobId, tenantId, projectId, state: 'queued', attempts: 0 });
  const viewerJob = await fetch(`${base}/api/v1/ingestion-jobs/${result.jobId}`, { headers: headers('viewer') });
  expect(viewerJob.status).toBe(200);
  const missingJob = await fetch(`${base}/api/v1/ingestion-jobs/${randomUUID()}`, { headers: headers() });
  expect(missingJob.status).toBe(404);
  expect((await fetch(`${base}/api/v1/ingestion-jobs/${foreignJobId}`, { headers: headers() })).status).toBe(404);
  const get = await fetch(`${base}/api/v1/sources/${result.id}`, { headers: headers() });
    expect(get.status).toBe(200); expect(await get.json()).toMatchObject({ id: result.id });
    const list = await fetch(`${base}/api/v1/projects/${projectId}/sources?page=1&pageSize=1`, { headers: { cookie: 'session=owner' } });
    expect(list.status).toBe(200); expect(await list.json()).toMatchObject({ pagination: { page: 1, pageSize: 1, totalPages: expect.any(Number) } });
  });
  it('creates a new immutable version when a named document changes', async () => {
    const name = `${randomUUID()}.md`;
    const first = await (await post(upload('Version one', name))).json() as Source;
    const next = await post(upload('Version two', name));
    expect(next.status).toBe(201);
    expect(await next.json()).toMatchObject({ id: first.id, latestVersion: 2 });
    const versions = await db.pool.query('select version from source_versions where source_id = $1 order by version', [first.id]);
    expect(versions.rows).toEqual([{ version: 1 }, { version: 2 }]);
  });
  it('serializes concurrent identical uploads under different keys', async () => {
    const body = upload('Concurrent bytes');
    const responses = await Promise.all([post(body), post(body)]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('rejects unsupported types, malformed base64 and declared-size mismatches without writes', async () => {
    const unsupported = await post({ ...upload(), contentType: 'application/octet-stream' });
    expect(unsupported.status).toBe(422);
    expect(await unsupported.json()).toMatchObject({ error: { code: 'UNSUPPORTED_CONTENT' } });
    expect((await post({ ...upload(), contentBase64: 'A' })).status).toBe(422);
    expect((await post({ ...upload(), declaredSize: 1 })).status).toBe(422);
    expect((await post({ ...upload(), fileName: '../escape.md' })).status).toBe(422);
  });
  it('accepts uploads above the default request limit and rejects those above the supported size', async () => {
    const large = await post(upload('x'.repeat(1024 * 1024 + 1)));
    expect(large.status).toBe(201);
    const oversized = await post(upload('x'.repeat(25 * 1024 * 1024 + 1)));
    expect(oversized.status).toBe(413);
  });
  it('hides foreign source ids and validates pagination', async () => {
    expect((await fetch(`${base}/api/v1/sources/${foreignSourceId}`, { headers: headers() })).status).toBe(404);
    expect((await fetch(`${base}/api/v1/projects/${projectId}/sources?page=nope`, { headers: headers() })).status).toBe(422);
  });
  it('lists latest-version chunks and reports chunk and artifact corruption', async () => {
    const text = 'Provenance original';
    const source = await (await post(upload(text))).json() as Source & { sourceVersionId: string };
    const repositories = createIntakeRepositories({ tenantId, actorId: userId });
    const chunks = await repositories.chunks.createMany(source.sourceVersionId, source.id, ['Provenance', 'original'].map((value, ordinal) => ({
      ordinal, text: value, sha256: createHash('sha256').update(value).digest('hex'),
      byteStart: ordinal * 11, byteEnd: ordinal * 11 + value.length,
      charStart: ordinal * 11, charEnd: ordinal * 11 + value.length,
    })));
    await repositories.sources.setStatus(source.id, 'ready');
    const get = (suffix: string, token = 'viewer') => fetch(`${base}/api/v1/sources/${source.id}/${suffix}`, { headers: headers(token) });
    const listed = await get('chunks?page=2&pageSize=1');
    expect(listed.status).toBe(200);
    expect(await listed.json()).toMatchObject({ data: [{ id: chunks[1]!.id }], pagination: { page: 2, pageSize: 1, totalItems: 2, totalPages: 2 } });
    expect(await (await get('verify')).json()).toMatchObject({ valid: true, checkedChunks: 2, failures: [] });
    await db.pool.query('update source_chunks set text = $2 where id = $1', [chunks[0]!.id, 'Changed']);
    expect(await (await get('verify')).json()).toMatchObject({ valid: false, failures: [{ chunkId: chunks[0]!.id, reason: 'HASH_MISMATCH' }] });
    await db.pool.query('update source_chunks set text = $2 where id = $1', [chunks[0]!.id, chunks[0]!.text]);
    const version = await repositories.versions.findById(source.sourceVersionId);
    await storage.put({ tenantId, key: version!.storage_key, contentType: 'text/markdown', body: Buffer.from('Tampered') });
    expect(await (await get('verify')).json()).toMatchObject({ valid: false, failures: chunks.map((chunk) => ({ chunkId: chunk.id, reason: 'ARTIFACT_MISMATCH' })) });
    expect((await get('chunks?page=nope')).status).toBe(422);
    expect((await fetch(`${base}/api/v1/sources/${foreignSourceId}/verify`, { headers: headers() })).status).toBe(404);
    expect((await fetch(`${base}/api/v1/sources/${foreignSourceId}/chunks`, { headers: headers() })).status).toBe(404);
    expect((await fetch(`${base}/api/v1/sources/${source.id}/verify`)).status).toBe(401);
  });
  it('rolls back metadata when the upload audit cannot be appended', async () => {
    const service = new SourceService({ projects: new ProjectService(), storage, audit: { appendInTransaction: async () => { throw new Error('audit unavailable'); } } });
    const file = upload('Audit rollback');
    await expect(service.fromUpload(projectId, file, { tenantId: TenantIdSchema.parse(tenantId), actorId: UserIdSchema.parse(userId) })).rejects.toThrow('audit unavailable');
    const records = await db.pool.query('select id from sources where file_name = $1', [file.fileName]);
    expect(records.rows).toEqual([]);
  });
});
