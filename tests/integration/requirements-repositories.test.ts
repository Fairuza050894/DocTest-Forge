import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  RequirementIdSchema,
  TenantIdSchema,
  UserIdSchema,
  type Requirement,
  type RequirementDetail,
  type RequirementEvidence,
} from '../../packages/contracts/src/index.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createRequirementRepositories } from '../../packages/requirements-docs/src/requirement-repositories.js';

let db: DisposableDatabase;
let tenantId: string;
let otherTenantId: string;
let userId: string;
let otherUserId: string;
let projectId: string;
let otherProjectId: string;

async function insertTenant(slug: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into tenants (slug, name) values ($1, $1) returning id', [slug],
  );
  return rows[0]!.id;
}

async function insertUser(tenant: string, email: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id', [tenant, email],
  );
  return rows[0]!.id;
}

async function insertProject(tenant: string, slug: string): Promise<string> {
  const { rows: workspace } = await db.pool.query<{ id: string }>(
    'insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id', [tenant, slug],
  );
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id',
    [tenant, workspace[0]!.id, `${slug}-project`],
  );
  return rows[0]!.id;
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  tenantId = await insertTenant('requirements-repo-alpha');
  otherTenantId = await insertTenant('requirements-repo-beta');
  userId = await insertUser(tenantId, 'requirements-a@example.test');
  otherUserId = await insertUser(otherTenantId, 'requirements-b@example.test');
  projectId = await insertProject(tenantId, 'requirements-ws-a');
  otherProjectId = await insertProject(otherTenantId, 'requirements-ws-b');
});

afterAll(async () => {
  await db.cleanup();
});

const repositories = (tenant = tenantId, actor = userId) => createRequirementRepositories({
  tenantId: TenantIdSchema.parse(tenant),
  actorId: UserIdSchema.parse(actor),
});

async function create(title: string, project = projectId, tenant = tenantId, actor = userId): Promise<Requirement> {
  const repo = repositories(tenant, actor);
  return repo.transaction((client) => repo.create(client, project, {
    title,
    description: 'Repository integration fixture',
  }));
}

const evidence = (requirementId: string, seed: string, actor = userId): RequirementEvidence => ({
  requirementId: RequirementIdSchema.parse(requirementId),
  sourceId: `00000000-0000-4000-8000-${seed.padStart(12, '0')}` as RequirementEvidence['sourceId'],
  sourceVersionId: `10000000-0000-4000-8000-${seed.padStart(12, '0')}` as RequirementEvidence['sourceVersionId'],
  chunkId: `20000000-0000-4000-8000-${seed.padStart(12, '0')}` as RequirementEvidence['chunkId'],
  chunkSha256: seed.repeat(64).slice(0, 64),
  linkedBy: UserIdSchema.parse(actor),
  linkedAt: '2026-01-02T03:04:05.000Z',
});

const detail = (requirement: Requirement): RequirementDetail => ({
  ...requirement,
  evidenceState: 'unlinked',
  evidence: [],
});

describe('requirement repositories', () => {
  it('returns an exact persisted requirement and round-trips astral code-point boundaries', async () => {
    const repo = repositories();
    const title = '😀'.repeat(200);
    const description = '🧭'.repeat(10_000);
    const row = await repo.transaction((client) => repo.create(client, projectId, { title, description }));
    const { rows } = await db.pool.query(
      'select id, tenant_id, project_id, title, description, state, version, created_by, updated_by, created_at, updated_at from requirements where tenant_id = $1 and id = $2',
      [tenantId, row.id],
    );
    expect(row).toEqual({
      id: expect.any(String), tenantId, projectId, title, description, state: 'draft', version: 1,
      createdBy: userId, updatedBy: userId,
      createdAt: expect.any(String), updatedAt: expect.any(String),
    });
    expect(rows[0]).toEqual({
      id: row.id, tenant_id: tenantId, project_id: projectId, title, description,
      state: 'draft', version: 1, created_by: userId, updated_by: userId,
      created_at: new Date(row.createdAt), updated_at: new Date(row.updatedAt),
    });
    expect(row.title).toHaveLength(400);
    expect([...row.title]).toHaveLength(200);
    expect([...row.description]).toHaveLength(10_000);
  });

  it('orders equal timestamps deterministically and counts state-filtered pages', async () => {
    const repo = repositories();
    const first = await create('first-order');
    const second = await create('second-order');
    const third = await create('third-order');
    await db.pool.query('update requirements set created_at = $1 where tenant_id = $2 and id = any($3::uuid[])',
      ['2026-02-01T00:00:00.000Z', tenantId, [first.id, second.id, third.id]]);
    await repo.transaction(async (client) => {
      await repo.update(client, second.id, 1, { state: 'active' });
      await repo.update(client, third.id, 1, { state: 'active' });
    });
    const page = await repo.transaction((client) => repo.listByProject(client, projectId, {
      page: 1, pageSize: 1, state: 'active',
    }));
    expect(page.pagination).toEqual({ page: 1, pageSize: 1, totalItems: 2, totalPages: 2 });
    expect(page.data).toHaveLength(1);
    expect(page.data[0]).toMatchObject({ id: [third.id, second.id].sort().at(-1), state: 'active' });
  });

  it('isolates tenants and filters lists to the exact project', async () => {
    const foreign = await create('foreign requirement', otherProjectId, otherTenantId, otherUserId);
    const repo = repositories();
    expect(await repo.transaction((client) => repo.findById(client, foreign.id))).toBeNull();
    expect(await repo.transaction((client) => repo.lockById(client, foreign.id))).toBeNull();
    const tenantPage = await repo.transaction((client) => repo.listByProject(client, projectId, { page: 1, pageSize: 100 }));
    expect(tenantPage.data.map((item) => item.id)).not.toContain(foreign.id);
    const siblingProject = await insertProject(tenantId, 'requirements-ws-sibling');
    const sibling = await create('sibling requirement', siblingProject);
    const page = await repo.transaction((client) => repo.listByProject(client, projectId, { page: 1, pageSize: 100 }));
    expect(page.data.map((item) => item.id)).not.toContain(sibling.id);
  });

  it('allows only one compare-and-swap update for the same version', async () => {
    const row = await create('cas requirement');
    const repo = repositories();
    const results = await Promise.all([
      repo.transaction((client) => repo.update(client, row.id, 1, { title: 'winner one' })),
      repo.transaction((client) => repo.update(client, row.id, 1, { title: 'winner two' })),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const persisted = await repo.transaction((client) => repo.findById(client, row.id));
    expect(persisted).toMatchObject({ version: 2, title: expect.stringMatching(/^winner/) });
    expect(results.filter(Boolean)[0]).toEqual(persisted);
  });

  it('returns false for duplicate citations and batches only requested citation IDs', async () => {
    const repo = repositories();
    const first = await create('evidence first');
    const second = await create('evidence second');
    const citation = evidence(first.id, '3');
    expect(await repo.transaction((client) => repo.insertEvidence(client, citation))).toBe(true);
    expect(await repo.transaction((client) => repo.insertEvidence(client, citation))).toBe(false);
    const secondCitation = evidence(second.id, '4');
    await repo.transaction((client) => repo.insertEvidence(client, secondCitation));
    expect(await repo.transaction((client) => repo.listEvidence(client, [first.id]))).toEqual([
      { ...citation, linkedAt: expect.any(String) },
    ]);
    expect(await repo.transaction((client) => repo.countEvidence(client, first.id))).toBe(1);
    expect(await repo.transaction((client) => repo.deleteEvidence(client, first.id, citation.chunkId))).toBe(true);
    expect(await repo.transaction((client) => repo.deleteEvidence(client, first.id, citation.chunkId))).toBe(false);
  });

  it('scopes, uniquely claims, and completes a create idempotency record', async () => {
    const repo = repositories();
    const key = `key-${crypto.randomUUID()}`;
    const hash = 'a'.repeat(64);
    expect(await repo.transaction((client) => repo.claimCreate(client, projectId, key, hash))).toBe(true);
    expect(await repo.transaction((client) => repo.claimCreate(client, projectId, key, hash))).toBe(false);
    expect(await repo.transaction((client) => repo.findCreate(client, projectId, key))).toEqual({
      requestHash: hash, responseBody: null,
    });
    const requirement = await create('idempotent result');
    const response = detail(requirement);
    await repo.transaction((client) => repo.completeCreate(client, projectId, key, response));
    expect(await repo.transaction((client) => repo.findCreate(client, projectId, key))).toEqual({
      requestHash: hash, responseBody: response,
    });
    const otherActor = repositories(tenantId, await insertUser(tenantId, 'requirements-other-actor@example.test'));
    expect(await otherActor.transaction((client) => otherActor.claimCreate(client, projectId, key, hash))).toBe(true);
  });
});
