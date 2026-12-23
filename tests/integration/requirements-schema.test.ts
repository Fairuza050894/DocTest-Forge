import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { migrate } from '../../packages/database/src/migrate.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  actorId: string;
  otherActorId: string;
  projectId: string;
  otherProjectId: string;
  secondProjectId: string;
}

let db: DisposableDatabase;
let fx: Fixture;
const digest = 'a'.repeat(64);

async function seedFixture(): Promise<Fixture> {
  const tenant = async (slug: string) => (
    await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ($1, $2) returning id`,
      [slug, slug],
    )
  ).rows[0]!.id;
  const tenantId = await tenant(`req-${randomUUID().slice(0, 8)}`);
  const otherTenantId = await tenant(`req-${randomUUID().slice(0, 8)}`);

  const user = async (owner: string, email: string) => (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, $2, 'Actor') returning id`,
      [owner, email],
    )
  ).rows[0]!.id;
  const actorId = await user(tenantId, `${randomUUID()}@example.test`);
  const otherActorId = await user(otherTenantId, `${randomUUID()}@example.test`);

  const workspace = async (owner: string) => (
    await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, $2, 'Workspace') returning id`,
      [owner, `ws-${randomUUID().slice(0, 8)}`],
    )
  ).rows[0]!.id;
  const firstWorkspaceId = await workspace(tenantId);
  const secondWorkspaceId = await workspace(tenantId);
  const otherWorkspaceId = await workspace(otherTenantId);

  const project = async (owner: string, workspaceId: string, name: string) => (
    await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id`,
      [owner, workspaceId, name],
    )
  ).rows[0]!.id;
  return {
    tenantId,
    otherTenantId,
    actorId,
    otherActorId,
    projectId: await project(tenantId, firstWorkspaceId, 'Requirements'),
    secondProjectId: await project(tenantId, secondWorkspaceId, 'Other project'),
    otherProjectId: await project(otherTenantId, otherWorkspaceId, 'Foreign project'),
  };
}

async function insertRequirement(
  client: { query: typeof db.appPool.query },
  tenantId = fx.tenantId,
  projectId = fx.projectId,
  actorId = fx.actorId,
  title = 'Requirement',
  description = 'Description',
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
     values ($1, $2, $3, $4, $5, $5) returning id`,
    [tenantId, projectId, title, description, actorId],
  );
  return rows[0]!.id;
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
});

afterAll(async () => {
  await db?.cleanup();
});

describe('requirements schema and RLS', () => {
  it('isolates all three domain tables without tenant context', async () => {
    const reqId = await insertRequirement(db.pool);
    await db.pool.query(
      `insert into requirement_evidence
       (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [fx.tenantId, fx.projectId, reqId, randomUUID(), randomUUID(), randomUUID(), digest, fx.actorId],
    );
    await db.pool.query(
      `insert into requirement_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, requirement_id, response_status, response_body, completed_at)
       values ($1, $2, $3, 'requirement.create', 'key', $4, $5, 201, '{}'::jsonb, now())`,
      [fx.tenantId, fx.projectId, fx.actorId, digest, reqId],
    );

    for (const table of ['requirements', 'requirement_evidence', 'requirement_create_idempotency']) {
      const { rows } = await db.appPool.query<{ count: string }>(`select count(*)::text as count from ${table}`);
      expect(rows[0]?.count, table).toBe('0');
    }
    await migrate(db.pool);
  });

  it('rejects cross-tenant inserts and updates for all domain tables', async () => {
    const foreignReqId = await insertRequirement(db.pool, fx.otherTenantId, fx.otherProjectId, fx.otherActorId);
    const foreignEvidenceId = randomUUID();
    await db.pool.query(
      `insert into requirement_evidence
       (id, tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [foreignEvidenceId, fx.otherTenantId, fx.otherProjectId, foreignReqId, randomUUID(), randomUUID(), randomUUID(), digest, fx.otherActorId],
    );
    await db.pool.query(
      `insert into requirement_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
       values ($1, $2, $3, 'requirement.create', 'foreign-claim', $4)`,
      [fx.otherTenantId, fx.otherProjectId, fx.otherActorId, digest],
    );
    const client = await db.appPool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.tenantId]);
      await client.query('savepoint foreign_requirement');
      await expect(insertRequirement(client, fx.otherTenantId, fx.otherProjectId, fx.otherActorId)).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint foreign_requirement');
      await client.query('savepoint foreign_evidence');
      await expect(client.query(
        `insert into requirement_evidence
         (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [fx.otherTenantId, fx.otherProjectId, foreignReqId, randomUUID(), randomUUID(), randomUUID(), digest, fx.otherActorId],
      )).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint foreign_evidence');
      await client.query('savepoint foreign_claim');
      await expect(client.query(
        `insert into requirement_create_idempotency
         (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
         values ($1, $2, $3, 'requirement.create', 'injected-claim', $4)`,
        [fx.otherTenantId, fx.otherProjectId, fx.otherActorId, digest],
      )).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint foreign_claim');

      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.otherTenantId]);
      await client.query('savepoint update_requirement');
      await expect(client.query(
        `update requirements set tenant_id = $1 where id = $2`, [fx.tenantId, foreignReqId],
      )).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_requirement');
      await client.query('savepoint update_evidence');
      await expect(client.query(
        `update requirement_evidence set tenant_id = $1 where id = $2`, [fx.tenantId, foreignEvidenceId],
      )).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_evidence');
      await client.query('savepoint update_claim');
      await expect(client.query(
        `update requirement_create_idempotency set tenant_id = $1 where idempotency_key = 'foreign-claim'`,
        [fx.tenantId],
      )).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_claim');
      await client.query('rollback');
    } finally {
      client.release();
    }
  });

  it('rejects cross-project evidence and idempotency owner references', async () => {
    const reqId = await insertRequirement(db.pool);
    await expect(db.pool.query(
      `insert into requirement_evidence
       (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [fx.tenantId, fx.secondProjectId, reqId, randomUUID(), randomUUID(), randomUUID(), digest, fx.actorId],
    )).rejects.toThrow(/foreign key/i);
    await expect(db.pool.query(
      `insert into requirement_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, requirement_id, response_status, response_body, completed_at)
       values ($1, $2, $3, 'requirement.create', 'cross-project', $4, $5, 201, '{}'::jsonb, now())`,
      [fx.tenantId, fx.secondProjectId, fx.actorId, digest, reqId],
    )).rejects.toThrow(/foreign key/i);
  });

  it('counts astral code points for content limits', async () => {
    const title = '😀'.repeat(200);
    const description = '🧭'.repeat(10_000);
    await expect(insertRequirement(db.pool, fx.tenantId, fx.projectId, fx.actorId, title, description)).resolves.toBeTruthy();
    await expect(insertRequirement(db.pool, fx.tenantId, fx.projectId, fx.actorId, `${title}😀`, 'Description')).rejects.toThrow(/check constraint/i);
    await expect(insertRequirement(db.pool, fx.tenantId, fx.projectId, fx.actorId, 'Requirement', `${description}🧭`)).rejects.toThrow(/check constraint/i);
  });

  it('rejects invalid requirement and idempotency checks', async () => {
    const invalidRows: Array<{ query: string; params: unknown[] }> = [
      { query: "insert into requirements (tenant_id, project_id, title, description, state, created_by, updated_by) values ($1, $2, 'Title', 'Description', 'pending', $3, $3)", params: [fx.tenantId, fx.projectId, fx.actorId] },
      { query: "insert into requirements (tenant_id, project_id, title, description, version, created_by, updated_by) values ($1, $2, 'Title', 'Description', 0, $3, $3)", params: [fx.tenantId, fx.projectId, fx.actorId] },
      { query: "insert into requirement_evidence (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by) values ($1, $2, $3, $4, $5, $6, $7, $8)", params: [fx.tenantId, fx.projectId, await insertRequirement(db.pool), randomUUID(), randomUUID(), randomUUID(), 'A'.repeat(64), fx.actorId] },
      { query: "insert into requirement_create_idempotency (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, response_status) values ($1, $2, $3, 'requirement.create', 'partial', $4, 201)", params: [fx.tenantId, fx.projectId, fx.actorId, digest] },
    ];
    for (const { query, params } of invalidRows) {
      await expect(db.pool.query(query, params)).rejects.toThrow(/check constraint/i);
    }
  });

  it('rejects duplicate citation and idempotency claim', async () => {
    const reqId = await insertRequirement(db.pool);
    const citation = [fx.tenantId, fx.projectId, reqId, randomUUID(), randomUUID(), randomUUID(), digest, fx.actorId];
    const addCitation = () => db.pool.query(
      `insert into requirement_evidence
       (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`, citation,
    );
    await addCitation();
    await expect(addCitation()).rejects.toThrow(/unique/i);

    const claim = () => db.pool.query(
      `insert into requirement_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
       values ($1, $2, $3, 'requirement.create', 'duplicate-key', $4)`,
      [fx.tenantId, fx.projectId, fx.actorId, digest],
    );
    await claim();
    await expect(claim()).rejects.toThrow(/unique/i);
  });

  it('cascades requirement-owned rows on project deletion', async () => {
    const reqId = await insertRequirement(db.pool);
    const chunkId = randomUUID();
    await db.pool.query(
      `insert into requirement_evidence
       (tenant_id, project_id, requirement_id, source_id, source_version_id, chunk_id, chunk_sha256, linked_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [fx.tenantId, fx.projectId, reqId, randomUUID(), randomUUID(), chunkId, digest, fx.actorId],
    );
    await db.pool.query(
      `insert into requirement_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, requirement_id, response_status, response_body, completed_at)
       values ($1, $2, $3, 'requirement.create', 'cascade', $4, $5, 201, '{}'::jsonb, now())`,
      [fx.tenantId, fx.projectId, fx.actorId, digest, reqId],
    );
    await db.pool.query(`delete from projects where id = $1`, [fx.projectId]);
    expect((await db.pool.query(`select 1 from requirements where id = $1`, [reqId])).rowCount).toBe(0);
    expect((await db.pool.query(`select 1 from requirement_evidence where requirement_id = $1`, [reqId])).rowCount).toBe(0);
    expect((await db.pool.query(`select 1 from requirement_create_idempotency where requirement_id = $1`, [reqId])).rowCount).toBe(0);
  });
});
