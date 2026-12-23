import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuditService } from '../../packages/audit/src/index.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { withTenantTransaction } from '../../packages/database/src/client.js';
import { InMemoryArtifactStorage } from '../../packages/platform/src/artifact-storage.js';
import { createIntakeRepositories } from '../../packages/intake-evidence/src/intake-repositories.js';
import { IngestionPipeline } from '../../packages/intake-evidence/src/ingestion-pipeline.js';
import { createDefaultParserRegistry } from '../../packages/intake-evidence/src/parsers/registry.js';

let db: DisposableDatabase;
let tenantId: string;
let userId: string;
let projectId: string;
let workspaceId: string;

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  const tenant = await db.pool.query<{ id: string }>(
    `insert into tenants (slug, name) values ('pipeline-test', 'Pipeline Test') returning id`,
  );
  tenantId = tenant.rows[0]!.id;
  const user = await db.pool.query<{ id: string }>(
    `insert into users (tenant_id, email, display_name) values ($1, 'pipeline@example.test', 'Pipeline') returning id`,
    [tenantId],
  );
  userId = user.rows[0]!.id;
  const workspace = await db.pool.query<{ id: string }>(
    `insert into workspaces (tenant_id, slug, name) values ($1, 'pipeline-ws', 'Pipeline') returning id`,
    [tenantId],
  );
  workspaceId = workspace.rows[0]!.id;
  const project = await db.pool.query<{ id: string }>(
    `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'Pipeline') returning id`,
    [tenantId, workspaceId],
  );
  projectId = project.rows[0]!.id;
});

afterAll(async () => {
  await db?.cleanup();
});

async function createRunningJob(contentType: 'text/markdown' | 'application/json', body: Uint8Array) {
  const repositories = createIntakeRepositories({ tenantId, actorId: userId, projectId });
  const registry = createDefaultParserRegistry();
  const parser = registry.resolve(contentType);
  const storage = new InMemoryArtifactStorage({ maxBytes: 1024 * 1024 });
  const artifact = await storage.put({ tenantId, key: `sources/${crypto.randomUUID()}`, contentType, body });
  const source = await repositories.sources.create({
    projectId,
    fileName: contentType === 'application/json' ? 'input.json' : 'input.md',
    contentType,
    sha256: artifact.sha256,
    byteSize: artifact.size,
    createdBy: userId,
  });
  const version = await repositories.versions.create({
    sourceId: source.id,
    projectId,
    version: 1,
    sha256: artifact.sha256,
    byteSize: artifact.size,
    contentType,
    storageKey: artifact.key,
    parserId: parser.id,
    parserVersion: parser.version,
  });
  const job = await repositories.jobs.enqueue({ projectId, sourceVersionId: version.id });
  await db.pool.query(`update ingestion_jobs set state = 'running', lease_owner = 'test', lease_expires_at = now() + interval '1 minute' where id = $1`, [job.id]);
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const pipeline = new IngestionPipeline({ repositories, storage, registry, audit, actorId: userId });
  return { pipeline, repositories, source, version, job };
}

describe('real ingestion pipeline', () => {
  it('persists chunks, evidence, succeeded state, source readiness, and audit', async () => {
    const body = new TextEncoder().encode('# Evidence\n\nRequirement detail.');
    const { pipeline, repositories, source, version, job } = await createRunningJob('text/markdown', body);
    const result = await pipeline.run({ id: job.id, tenantId, projectId, sourceVersionId: version.id });

    expect(result).toEqual({ state: 'succeeded', chunkCount: 1 });
    expect((await repositories.chunks.listByVersion(version.id, { page: 1, pageSize: 10 })).items).toHaveLength(1);
    const evidence = await repositories.evidence.listByVersion(version.id);
    expect(evidence.map((link) => link.kind).sort()).toEqual(['chunk-hash', 'offset-map', 'source-hash']);
    expect((await repositories.sources.findById(source.id))?.status).toBe('ready');
    expect((await repositories.jobs.findById(job.id))?.state).toBe('succeeded');
    const auditRows = await db.pool.query<{ action: string }>(
      `select action from audit_events where tenant_id = $1 and target_id = $2`,
      [tenantId, source.id],
    );
    expect(auditRows.rows.map((row) => row.action)).toContain('source.ingested');
    await expect(repositories.ingestion.complete(job.id, source.id, version.id, [], {
      appendInTransaction: async () => undefined,
      event: {
        tenantId: tenantId as never,
        workspaceId: workspaceId as never,
        projectId: projectId as never,
        actorId: userId as never,
        action: 'source.ingested',
        targetType: 'source',
        targetId: source.id,
        occurredAt: new Date().toISOString(),
        requestId: job.id,
      },
    })).rejects.toThrow('ingestion job is not running');
  });

  it('rolls back chunk and evidence persistence when transactional audit append fails', async () => {
    const body = new TextEncoder().encode('# Audit rollback');
    const { repositories, source, version, job } = await createRunningJob('text/markdown', body);
    const draft = {
      ordinal: 0,
      text: '# Audit rollback',
      sha256: createHash('sha256').update('# Audit rollback').digest('hex'),
      byteStart: 0,
      byteEnd: body.byteLength,
      charStart: 0,
      charEnd: body.length,
    };
    await expect(repositories.ingestion.complete(job.id, source.id, version.id, [draft], {
      appendInTransaction: async () => { throw new Error('audit unavailable'); },
      event: {
        tenantId: tenantId as never,
        workspaceId: workspaceId as never,
        projectId: projectId as never,
        actorId: userId as never,
        action: 'source.ingested',
        targetType: 'source',
        targetId: source.id,
        occurredAt: new Date().toISOString(),
        requestId: job.id,
      },
    })).rejects.toThrow('audit unavailable');
    expect(await repositories.chunks.countByVersion(version.id)).toBe(0);
    expect(await repositories.evidence.listByVersion(version.id)).toEqual([]);
    expect((await repositories.sources.findById(source.id))?.status).not.toBe('ready');
    expect((await repositories.jobs.findById(job.id))?.state).toBe('running');
  });

  it('marks malformed input failed and leaves no partial chunks or evidence', async () => {
    const body = new TextEncoder().encode('{');
    const { pipeline, repositories, source, version, job } = await createRunningJob('application/json', body);
    const result = await pipeline.run({ id: job.id, tenantId, projectId, sourceVersionId: version.id });

    expect(result).toEqual({ state: 'failed', errorCode: 'MALFORMED_DOCUMENT' });
    expect(await repositories.chunks.countByVersion(version.id)).toBe(0);
    expect(await repositories.evidence.listByVersion(version.id)).toEqual([]);
    expect((await repositories.sources.findById(source.id))?.status).toBe('failed');
    expect((await repositories.jobs.findById(job.id))?.state).toBe('failed');
    const failedAudit = await db.pool.query<{ action: string }>(
      `select action from audit_events where tenant_id = $1 and target_id = $2`,
      [tenantId, source.id],
    );
    expect(failedAudit.rows.map((row) => row.action)).toContain('source.ingestion_failed');
  });

  it('does not parse artifact bytes that differ from the recorded source digest', async () => {
    const body = new TextEncoder().encode('# original');
    const fixture = await createRunningJob('text/markdown', body);
    const otherStorage = new InMemoryArtifactStorage();
    const changed = new TextEncoder().encode('# changed');
    const changedRef = await otherStorage.put({ tenantId, key: fixture.version.storageKey, contentType: 'text/markdown', body: changed });
    const pipeline = new IngestionPipeline({
      repositories: fixture.repositories,
      storage: {
        put: (input) => otherStorage.put(input),
        get: () => otherStorage.get(changedRef),
        delete: (ref) => otherStorage.delete(ref),
      },
      registry: createDefaultParserRegistry(),
      audit: new AuditService({ runInTenant: withTenantTransaction }),
      actorId: userId,
    });
    const result = await pipeline.run({ id: fixture.job.id, tenantId, projectId, sourceVersionId: fixture.version.id });

    expect(result).toEqual({ state: 'failed', errorCode: 'SOURCE_HASH_MISMATCH' });
    expect(await fixture.repositories.chunks.countByVersion(fixture.version.id)).toBe(0);
  });
});
