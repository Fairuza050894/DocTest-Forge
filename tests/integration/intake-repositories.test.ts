import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TenantIdSchema, UserIdSchema } from '../../packages/contracts/src/index.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createIntakeRepositories } from '../../packages/intake-evidence/src/intake-repositories.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  userId: string;
  otherUserId: string;
  projectId: string;
  otherProjectId: string;
}

let db: DisposableDatabase;
let fx: Fixture;

const sha = (seed: string) => seed.repeat(64).slice(0, 64);

async function seedFixture(): Promise<Fixture> {
  const insertTenant = async (slug: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ($1, $1) returning id`,
      [slug],
    );
    return rows[0]!.id;
  };
  const tenantId = await insertTenant('intake-alpha');
  const otherTenantId = await insertTenant('intake-beta');
  const insertUser = async (tenant: string, email: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id`,
      [tenant, email],
    );
    return rows[0]!.id;
  };
  const userId = await insertUser(tenantId, 'intake-a@example.test');
  const otherUserId = await insertUser(otherTenantId, 'intake-b@example.test');
  const insertProject = async (tenant: string, slug: string) => {
    const { rows: workspaceRows } = await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id`,
      [tenant, slug],
    );
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id`,
      [tenant, workspaceRows[0]!.id, `${slug}-project`],
    );
    return rows[0]!.id;
  };
  const projectId = await insertProject(tenantId, 'intake-ws-a');
  const otherProjectId = await insertProject(otherTenantId, 'intake-ws-b');
  return { tenantId, otherTenantId, userId, otherUserId, projectId, otherProjectId };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  fx = await seedFixture();
});

afterAll(async () => {
  await db.cleanup();
});

describe('intake repositories tenant isolation', () => {
  it('never returns another tenant rows through repositories', async () => {
    const other = createIntakeRepositories({
      tenantId: TenantIdSchema.parse(fx.otherTenantId),
      actorId: UserIdSchema.parse(fx.otherUserId),
    });
    const created = await other.sources.create({
      projectId: fx.otherProjectId,
      fileName: 'secret.md',
      contentType: 'text/markdown',
      sha256: sha('b'),
      byteSize: 10,
      createdBy: fx.otherUserId,
    });

    const mine = createIntakeRepositories({
      tenantId: TenantIdSchema.parse(fx.tenantId),
      actorId: UserIdSchema.parse(fx.userId),
    });
    expect(await mine.sources.findById(created.id as never)).toBeNull();
    expect(await mine.sources.listByProject(fx.projectId, { page: 1, pageSize: 20 })).toEqual({
      items: [],
      totalItems: 0,
    });
  });

  it('returns zero rows from raw sql when tenant context is not set', async () => {
    const { rows } = await db.appPool.query<{ count: string }>('select count(*)::text as count from sources');
    expect(rows[0]!.count).toBe('0');
  });

  it('rejects a chunk referencing another tenant version through the composite foreign key', async () => {
    const other = createIntakeRepositories({
      tenantId: TenantIdSchema.parse(fx.otherTenantId),
      actorId: UserIdSchema.parse(fx.otherUserId),
    });
    const otherSource = await other.sources.create({
      projectId: fx.otherProjectId,
      fileName: 'foreign.md',
      contentType: 'text/plain',
      sha256: sha('c'),
      byteSize: 5,
      createdBy: fx.otherUserId,
    });
    const otherVersion = await other.versions.create({
      sourceId: otherSource.id,
      projectId: fx.otherProjectId,
      version: 1,
      sha256: sha('c'),
      byteSize: 5,
      contentType: 'text/plain',
      storageKey: `tenants/${fx.otherTenantId}/x.md`,
      parserId: 'text',
      parserVersion: '1',
    });

    await expect(
      db.pool.query(
        `insert into source_chunks
           (tenant_id, source_version_id, source_id, ordinal, text, sha256,
            byte_start, byte_end, char_start, char_end)
         values ($1, $2, $3, 0, 'hi', $4, 0, 2, 0, 2)`,
        [fx.tenantId, otherVersion.id, otherSource.id, sha('d')],
      ),
    ).rejects.toThrow(/foreign key/i);
  });

  it('rejects duplicate chunk ordinals and duplicate active jobs', async () => {
    const mine = createIntakeRepositories({
      tenantId: TenantIdSchema.parse(fx.tenantId),
      actorId: UserIdSchema.parse(fx.userId),
    });
    const source = await mine.sources.create({
      projectId: fx.projectId,
      fileName: 'dup.md',
      contentType: 'text/markdown',
      sha256: sha('e'),
      byteSize: 8,
      createdBy: fx.userId,
    });
    const version = await mine.versions.create({
      sourceId: source.id,
      projectId: fx.projectId,
      version: 1,
      sha256: sha('e'),
      byteSize: 8,
      contentType: 'text/markdown',
      storageKey: `tenants/${fx.tenantId}/dup.md`,
      parserId: 'markdown',
      parserVersion: '1',
    });
    await mine.chunks.createMany(version.id, source.id, [
      { ordinal: 0, text: 'a', sha256: sha('f'), byteStart: 0, byteEnd: 1, charStart: 0, charEnd: 1 },
    ]);
    await expect(
      mine.chunks.createMany(version.id, source.id, [
        { ordinal: 0, text: 'b', sha256: sha('a'), byteStart: 1, byteEnd: 2, charStart: 1, charEnd: 2 },
      ]),
    ).rejects.toThrow(/duplicate key/i);

    await mine.jobs.enqueue({ projectId: fx.projectId, sourceVersionId: version.id });
    await expect(
      mine.jobs.enqueue({ projectId: fx.projectId, sourceVersionId: version.id }),
    ).rejects.toThrow(/duplicate key/i);
  });

  it('scopes job queries to the tenant', async () => {
    const mine = createIntakeRepositories({
      tenantId: TenantIdSchema.parse(fx.tenantId),
      actorId: UserIdSchema.parse(fx.userId),
    });
    const jobs = await mine.jobs.listByProject(fx.projectId, { page: 1, pageSize: 20 });
    expect(jobs.totalItems).toBeGreaterThan(0);
    for (const job of jobs.items) expect(job.tenantId).toBe(fx.tenantId);
  });
});
