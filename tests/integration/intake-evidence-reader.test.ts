import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  SourceChunkIdSchema,
  TenantIdSchema,
} from '../../packages/contracts/src/index.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createEvidenceReader } from '../../packages/intake-evidence/src/evidence-reader.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  projectId: string;
  otherProjectId: string;
  validChunkId: string;
  olderChunkId: string;
  foreignTenantChunkId: string;
  foreignProjectChunkId: string;
  processingChunkId: string;
  deletedChunkId: string;
  corruptChunkId: string;
  inconsistentChunkId: string;
}

let db: DisposableDatabase;
let fx: Fixture;

const digest = (text: string) => createHash('sha256').update(text).digest('hex');

async function insertTenant(slug: string): Promise<string> {
  const result = await db.pool.query<{ id: string }>(
    'insert into tenants (slug, name) values ($1, $1) returning id',
    [slug],
  );
  return result.rows[0]!.id;
}

async function insertProject(tenantId: string, slug: string): Promise<string> {
  const workspace = await db.pool.query<{ id: string }>(
    'insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id',
    [tenantId, slug],
  );
  const project = await db.pool.query<{ id: string }>(
    'insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id',
    [tenantId, workspace.rows[0]!.id, `${slug}-project`],
  );
  return project.rows[0]!.id;
}

async function insertUser(tenantId: string, email: string): Promise<string> {
  const result = await db.pool.query<{ id: string }>(
    'insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id',
    [tenantId, email],
  );
  return result.rows[0]!.id;
}

async function insertSource(
  tenantId: string,
  projectId: string,
  createdBy: string,
  status: 'processing' | 'ready' | 'deleted',
  name: string,
): Promise<string> {
  const result = await db.pool.query<{ id: string }>(
    `insert into sources
       (tenant_id, project_id, file_name, content_type, sha256, byte_size, status, created_by, deleted_at)
     values ($1, $2, $3, 'text/plain', $4, 1, $5, $6, case when $5 = 'deleted' then now() else null end)
     returning id`,
    [tenantId, projectId, name, digest(name), status, createdBy],
  );
  return result.rows[0]!.id;
}

async function insertVersion(
  tenantId: string,
  sourceId: string,
  projectId: string,
  version: number,
  name: string,
): Promise<string> {
  const result = await db.pool.query<{ id: string }>(
    `insert into source_versions
       (tenant_id, source_id, project_id, version, sha256, byte_size, content_type,
        storage_key, parser_id, parser_version)
     values ($1, $2, $3, $4, $5, 1, 'text/plain', $6, 'text', '1')
     returning id`,
    [tenantId, sourceId, projectId, version, digest(name), `tenant/${tenantId}/${name}`],
  );
  return result.rows[0]!.id;
}

async function insertChunk(
  tenantId: string,
  sourceId: string,
  sourceVersionId: string,
  text: string,
  recordedDigest = digest(text),
): Promise<string> {
  const result = await db.pool.query<{ id: string }>(
    `insert into source_chunks
       (tenant_id, source_id, source_version_id, ordinal, text, sha256,
        byte_start, byte_end, char_start, char_end)
     values ($1, $2, $3, 0, $4, $5, 0, 1, 0, 1)
     returning id`,
    [tenantId, sourceId, sourceVersionId, text, recordedDigest],
  );
  return result.rows[0]!.id;
}

async function seedFixture(): Promise<Fixture> {
  const tenantId = await insertTenant('evidence-reader-alpha');
  const otherTenantId = await insertTenant('evidence-reader-beta');
  const projectId = await insertProject(tenantId, 'evidence-reader-project');
  const otherProjectId = await insertProject(tenantId, 'evidence-reader-other-project');
  const foreignProjectId = await insertProject(otherTenantId, 'evidence-reader-foreign-project');
  const userId = await insertUser(tenantId, 'evidence-reader-a@example.test');
  const otherUserId = await insertUser(otherTenantId, 'evidence-reader-b@example.test');

  const validSourceId = await insertSource(tenantId, projectId, userId, 'ready', 'valid-source');
  const validVersionId = await insertVersion(tenantId, validSourceId, projectId, 1, 'valid-version');
  const validChunkId = await insertChunk(tenantId, validSourceId, validVersionId, 'valid text');

  const olderVersionId = await insertVersion(tenantId, validSourceId, projectId, 2, 'newer-version');
  const olderChunkId = await insertChunk(tenantId, validSourceId, olderVersionId, 'older text');
  await db.pool.query('update sources set latest_version = 2 where tenant_id = $1 and id = $2', [tenantId, validSourceId]);

  const foreignTenantSourceId = await insertSource(otherTenantId, foreignProjectId, otherUserId, 'ready', 'foreign-tenant-source');
  const foreignTenantVersionId = await insertVersion(otherTenantId, foreignTenantSourceId, foreignProjectId, 1, 'foreign-tenant-version');
  const foreignTenantChunkId = await insertChunk(otherTenantId, foreignTenantSourceId, foreignTenantVersionId, 'foreign tenant');

  const foreignProjectSourceId = await insertSource(tenantId, otherProjectId, userId, 'ready', 'foreign-project-source');
  const foreignProjectVersionId = await insertVersion(tenantId, foreignProjectSourceId, otherProjectId, 1, 'foreign-project-version');
  const foreignProjectChunkId = await insertChunk(tenantId, foreignProjectSourceId, foreignProjectVersionId, 'foreign project');

  const processingSourceId = await insertSource(tenantId, projectId, userId, 'processing', 'processing-source');
  const processingVersionId = await insertVersion(tenantId, processingSourceId, projectId, 1, 'processing-version');
  const processingChunkId = await insertChunk(tenantId, processingSourceId, processingVersionId, 'processing text');

  const deletedSourceId = await insertSource(tenantId, projectId, userId, 'deleted', 'deleted-source');
  const deletedVersionId = await insertVersion(tenantId, deletedSourceId, projectId, 1, 'deleted-version');
  const deletedChunkId = await insertChunk(tenantId, deletedSourceId, deletedVersionId, 'deleted text');

  const corruptSourceId = await insertSource(tenantId, projectId, userId, 'ready', 'corrupt-source');
  const corruptVersionId = await insertVersion(tenantId, corruptSourceId, projectId, 1, 'corrupt-version');
  const corruptChunkId = await insertChunk(tenantId, corruptSourceId, corruptVersionId, 'corrupt text', digest('recorded text'));

  const inconsistentSourceId = await insertSource(tenantId, projectId, userId, 'ready', 'inconsistent-source');
  const inconsistentVersionId = await insertVersion(tenantId, validSourceId, projectId, 3, 'inconsistent-version');
  const inconsistentChunkId = await insertChunk(
    tenantId,
    inconsistentSourceId,
    inconsistentVersionId,
    'inconsistent ownership',
  );

  return {
    tenantId,
    otherTenantId,
    projectId,
    otherProjectId,
    validChunkId,
    olderChunkId,
    foreignTenantChunkId,
    foreignProjectChunkId,
    processingChunkId,
    deletedChunkId,
    corruptChunkId,
    inconsistentChunkId,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  fx = await seedFixture();
});

afterAll(async () => {
  await db.cleanup();
});

describe('intake evidence reader', () => {
  const reader = createEvidenceReader();
  const scope = () => ({
    tenantId: TenantIdSchema.parse(fx.tenantId),
    projectId: ProjectIdSchema.parse(fx.projectId),
  });

  it('resolves same-project chunks and permits a valid older source version', async () => {
    const result = await withTenantTransaction(fx.tenantId, (client) =>
      reader.resolveMany(client, scope(), [
        SourceChunkIdSchema.parse(fx.validChunkId),
        SourceChunkIdSchema.parse(fx.olderChunkId),
      ]),
    );

    expect(result.get(SourceChunkIdSchema.parse(fx.validChunkId))).toEqual({
      chunkId: fx.validChunkId,
      sourceId: expect.any(String),
      sourceVersionId: expect.any(String),
      projectId: fx.projectId,
      chunkSha256: digest('valid text'),
    });
    expect(result.get(SourceChunkIdSchema.parse(fx.olderChunkId))).toEqual({
      chunkId: fx.olderChunkId,
      sourceId: expect.any(String),
      sourceVersionId: expect.any(String),
      projectId: fx.projectId,
      chunkSha256: digest('older text'),
    });
    expect(result.get(SourceChunkIdSchema.parse(fx.validChunkId))).not.toHaveProperty('text');
    expect(result.get(SourceChunkIdSchema.parse(fx.validChunkId))).not.toHaveProperty('storageKey');
  });

  it('omits foreign tenant, foreign project, invalid lifecycle, corrupt, and inconsistent rows', async () => {
    const ids = [
      fx.foreignTenantChunkId,
      fx.foreignProjectChunkId,
      fx.processingChunkId,
      fx.deletedChunkId,
      fx.corruptChunkId,
      fx.inconsistentChunkId,
    ].map((id) => SourceChunkIdSchema.parse(id));

    await withTenantTransaction(fx.tenantId, async (client) => {
      const result = await reader.resolveMany(client, scope(), ids);
      expect(result.size).toBe(0);
      expect(await reader.lockForCitation(client, scope(), ids[0]!)).toBeNull();
    });
  });

  it('returns an empty map for an empty batch without requiring a database row', async () => {
    const result = await withTenantTransaction(fx.tenantId, (client) =>
      reader.resolveMany(client, scope(), []),
    );
    expect(result).toEqual(new Map());
  });

  it('keeps valid candidates when a batch also contains missing and invalid chunks', async () => {
    const missingChunkId = SourceChunkIdSchema.parse(randomUUID());
    const validChunkId = SourceChunkIdSchema.parse(fx.validChunkId);
    const invalidChunkId = SourceChunkIdSchema.parse(fx.processingChunkId);

    await withTenantTransaction(fx.tenantId, async (client) => {
      const result = await reader.resolveMany(client, scope(), [validChunkId, missingChunkId, invalidChunkId]);

      expect(result.get(validChunkId)).toEqual({
        chunkId: fx.validChunkId,
        sourceId: expect.any(String),
        sourceVersionId: expect.any(String),
        projectId: fx.projectId,
        chunkSha256: digest('valid text'),
      });
      expect(result.has(missingChunkId)).toBe(false);
      expect(result.has(invalidChunkId)).toBe(false);
      expect(await reader.lockForCitation(client, scope(), missingChunkId)).toBeNull();
    });
  });

  it('locks and validates a candidate while returning only citation metadata', async () => {
    const result = await withTenantTransaction(fx.tenantId, (client) =>
      reader.lockForCitation(client, scope(), SourceChunkIdSchema.parse(fx.validChunkId)),
    );

    expect(result).toEqual({
      chunkId: fx.validChunkId,
      sourceId: expect.any(String),
      sourceVersionId: expect.any(String),
      projectId: fx.projectId,
      chunkSha256: digest('valid text'),
    });
    expect(result).not.toHaveProperty('text');
    expect(result).not.toHaveProperty('storageKey');
  });
});
