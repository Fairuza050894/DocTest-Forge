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
  workspaceId: string;
  otherWorkspaceId: string;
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
  const tenantId = await tenant(`trace-${randomUUID().slice(0, 8)}`);
  const otherTenantId = await tenant(`trace-${randomUUID().slice(0, 8)}`);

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
  const workspaceId = await workspace(tenantId);
  const secondWorkspaceId = await workspace(tenantId);
  const otherWorkspaceId = await workspace(otherTenantId);

  const project = async (owner: string, wsId: string, name: string) => (
    await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id`,
      [owner, wsId, name],
    )
  ).rows[0]!.id;
  return {
    tenantId,
    otherTenantId,
    actorId,
    otherActorId,
    workspaceId,
    otherWorkspaceId,
    projectId: await project(tenantId, workspaceId, 'Design'),
    secondProjectId: await project(tenantId, secondWorkspaceId, 'Other project'),
    otherProjectId: await project(otherTenantId, otherWorkspaceId, 'Foreign project'),
  };
}

async function insertArtifact(
  client: { query: typeof db.pool.query },
  tenantId = fx.tenantId,
  projectId = fx.projectId,
  actorId = fx.actorId,
  title = 'Architecture',
  body = 'Body',
  kind = 'architecture',
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `insert into design_artifacts
     (tenant_id, project_id, kind, title, body, created_by, updated_by)
     values ($1, $2, $3, $4, $5, $6, $6) returning id`,
    [tenantId, projectId, kind, title, body, actorId],
  );
  return rows[0]!.id;
}

async function insertRequirement(
  client: { query: typeof db.pool.query },
  tenantId = fx.tenantId,
  projectId = fx.projectId,
  actorId = fx.actorId,
): Promise<string> {
  const { rows } = await client.query<{ id: string }>(
    `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
     values ($1, $2, 'Requirement', 'Description', $3, $3) returning id`,
    [tenantId, projectId, actorId],
  );
  return rows[0]!.id;
}

async function insertLink(
  client: { query: typeof db.pool.query },
  artifactId: string,
  requirementId: string,
  tenantId = fx.tenantId,
  projectId = fx.projectId,
  actorId = fx.actorId,
) {
  return client.query(
    `insert into design_artifact_requirements
     (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
     values ($1, $2, $3, $4, 1, $5)`,
    [tenantId, projectId, artifactId, requirementId, actorId],
  );
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
});

afterAll(async () => {
  await db?.cleanup();
});

describe('design traceability schema and RLS', () => {
  it('isolates all three domain tables without tenant context', async () => {
    const artifactId = await insertArtifact(db.pool);
    const requirementId = await insertRequirement(db.pool);
    await insertLink(db.pool, artifactId, requirementId);
    await db.pool.query(
      `insert into design_artifact_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, artifact_id, response_status, response_body, completed_at)
       values ($1, $2, $3, 'design_artifact.create', 'key', $4, $5, 201, '{}'::jsonb, now())`,
      [fx.tenantId, fx.projectId, fx.actorId, digest, artifactId],
    );

    for (const table of [
      'design_artifacts',
      'design_artifact_requirements',
      'design_artifact_create_idempotency',
    ]) {
      const { rows } = await db.appPool.query<{ count: string }>(
        `select count(*)::text as count from ${table}`,
      );
      expect(rows[0]?.count, table).toBe('0');
    }
    await expect(migrate(db.pool)).resolves.toBeUndefined();
  });

  it('rejects cross-tenant insert and update', async () => {
    const foreignArtifactId = await insertArtifact(
      db.pool,
      fx.otherTenantId,
      fx.otherProjectId,
      fx.otherActorId,
    );
    const foreignRequirementId = await insertRequirement(
      db.pool,
      fx.otherTenantId,
      fx.otherProjectId,
      fx.otherActorId,
    );
    const foreignLinkId = randomUUID();
    await db.pool.query(
      `insert into design_artifact_requirements
       (id, tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
       values ($1, $2, $3, $4, $5, 1, $6)`,
      [
        foreignLinkId,
        fx.otherTenantId,
        fx.otherProjectId,
        foreignArtifactId,
        foreignRequirementId,
        fx.otherActorId,
      ],
    );
    await db.pool.query(
      `insert into design_artifact_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
       values ($1, $2, $3, 'design_artifact.create', 'foreign-claim', $4)`,
      [fx.otherTenantId, fx.otherProjectId, fx.otherActorId, digest],
    );

    const client = await db.appPool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.tenantId]);
      await client.query('savepoint foreign_artifact');
      await expect(
        insertArtifact(client, fx.otherTenantId, fx.otherProjectId, fx.otherActorId),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint foreign_artifact');

      await client.query('savepoint foreign_link');
      await expect(insertLink(client, foreignArtifactId, foreignRequirementId)).rejects.toThrow(
        /row-level security|foreign key/i,
      );
      await client.query('rollback to savepoint foreign_link');

      await client.query('savepoint foreign_claim');
      await expect(
        client.query(
          `insert into design_artifact_create_idempotency
           (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
           values ($1, $2, $3, 'design_artifact.create', 'injected-claim', $4)`,
          [fx.otherTenantId, fx.otherProjectId, fx.otherActorId, digest],
        ),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint foreign_claim');

      await client.query(`select set_config('app.tenant_id', $1, true)`, [fx.otherTenantId]);
      await client.query('savepoint update_artifact');
      await expect(
        client.query(`update design_artifacts set tenant_id = $1 where id = $2`, [
          fx.tenantId,
          foreignArtifactId,
        ]),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_artifact');

      await client.query('savepoint update_link');
      await expect(
        client.query(`update design_artifact_requirements set tenant_id = $1 where id = $2`, [
          fx.tenantId,
          foreignLinkId,
        ]),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_link');

      await client.query('savepoint update_claim');
      await expect(
        client.query(
          `update design_artifact_create_idempotency set tenant_id = $1 where idempotency_key = 'foreign-claim'`,
          [fx.tenantId],
        ),
      ).rejects.toThrow(/row-level security/i);
      await client.query('rollback to savepoint update_claim');
      await client.query('rollback');
    } finally {
      client.release();
    }
  });

  it('rejects cross-project artifact and requirement references', async () => {
    const artifactId = await insertArtifact(db.pool);
    const otherRequirementId = await insertRequirement(
      db.pool,
      fx.tenantId,
      fx.secondProjectId,
      fx.actorId,
    );
    const ownRequirementId = await insertRequirement(db.pool);

    await expect(
      insertLink(db.pool, artifactId, ownRequirementId, fx.tenantId, fx.secondProjectId, fx.actorId),
    ).rejects.toThrow(/foreign key/i);
    await expect(insertLink(db.pool, artifactId, otherRequirementId)).rejects.toThrow(/foreign key/i);
  });

  it('counts astral code points', async () => {
    const title = '😀'.repeat(200);
    const body = '🧭'.repeat(20_000);
    await expect(
      insertArtifact(db.pool, fx.tenantId, fx.projectId, fx.actorId, title, body),
    ).resolves.toBeTruthy();
    await expect(
      insertArtifact(db.pool, fx.tenantId, fx.projectId, fx.actorId, `${title}😀`, 'Body'),
    ).rejects.toThrow(/check constraint/i);
    await expect(
      insertArtifact(db.pool, fx.tenantId, fx.projectId, fx.actorId, 'Title', `${body}🧭`),
    ).rejects.toThrow(/check constraint/i);
  });

  it('rejects duplicate trace links and claims', async () => {
    const artifactId = await insertArtifact(db.pool);
    const requirementId = await insertRequirement(db.pool);
    await insertLink(db.pool, artifactId, requirementId);
    await expect(insertLink(db.pool, artifactId, requirementId)).rejects.toThrow(/unique/i);

    const claim = () =>
      db.pool.query(
        `insert into design_artifact_create_idempotency
         (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
         values ($1, $2, $3, 'design_artifact.create', 'duplicate-key', $4)`,
        [fx.tenantId, fx.projectId, fx.actorId, digest],
      );
    await claim();
    await expect(claim()).rejects.toThrow(/unique/i);
  });

  it('rejects invalid artifact and idempotency checks', async () => {
    const insertArtifactRow = (kind: string, title: string, body: string, state: string, version: number) =>
      db.pool.query(
        `insert into design_artifacts
         (tenant_id, project_id, kind, title, body, state, version, created_by, updated_by)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $8)`,
        [fx.tenantId, fx.projectId, kind, title, body, state, version, fx.actorId],
      );

    for (const [kind, title, body, state, version] of [
      ['architecture', '', 'Body', 'draft', 1],
      ['architecture', 'a'.repeat(201), 'Body', 'draft', 1],
      ['architecture', 'Title', '', 'draft', 1],
      ['architecture', 'Title', 'b'.repeat(20_001), 'draft', 1],
      ['unknown', 'Title', 'Body', 'draft', 1],
      ['architecture', 'Title', 'Body', 'approved', 1],
      ['architecture', 'Title', 'Body', 'draft', 0],
    ] as const) {
      await expect(insertArtifactRow(kind, title, body, state, version)).rejects.toThrow(
        /check constraint/i,
      );
    }

    await expect(
      db.pool.query(
        `insert into design_artifact_create_idempotency
         (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, response_status)
         values ($1, $2, $3, 'design_artifact.create', 'partial', $4, 201)`,
        [fx.tenantId, fx.projectId, fx.actorId, digest],
      ),
    ).rejects.toThrow(/check constraint/i);
    await expect(
      db.pool.query(
        `insert into design_artifact_create_idempotency
         (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash)
         values ($1, $2, $3, 'design_artifact.update', 'bad-op', $4)`,
        [fx.tenantId, fx.projectId, fx.actorId, digest],
      ),
    ).rejects.toThrow(/check constraint/i);
  });

  it('cascades artifact project ownership', async () => {
    const workspace = (
      await db.pool.query<{ id: string }>(
        `insert into workspaces (tenant_id, slug, name) values ($1, $2, 'Cascade workspace') returning id`,
        [fx.tenantId, `cascade-${randomUUID().slice(0, 8)}`],
      )
    ).rows[0]!.id;
    const projectId = (
      await db.pool.query<{ id: string }>(
        `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'Cascade project') returning id`,
        [fx.tenantId, workspace],
      )
    ).rows[0]!.id;
    const artifactId = await insertArtifact(
      db.pool,
      fx.tenantId,
      projectId,
      fx.actorId,
    );
    const requirementId = await insertRequirement(db.pool, fx.tenantId, projectId, fx.actorId);
    await insertLink(db.pool, artifactId, requirementId, fx.tenantId, projectId, fx.actorId);
    await db.pool.query(
      `insert into design_artifact_create_idempotency
       (tenant_id, project_id, actor_id, operation, idempotency_key, request_hash, artifact_id, response_status, response_body, completed_at)
       values ($1, $2, $3, 'design_artifact.create', 'cascade', $4, $5, 201, '{}'::jsonb, now())`,
      [fx.tenantId, projectId, fx.actorId, digest, artifactId],
    );

    await db.pool.query(`delete from projects where id = $1`, [projectId]);
    expect(
      (await db.pool.query(`select 1 from design_artifacts where id = $1`, [artifactId])).rowCount,
    ).toBe(0);
    expect(
      (
        await db.pool.query(`select 1 from design_artifact_requirements where artifact_id = $1`, [
          artifactId,
        ])
      ).rowCount,
    ).toBe(0);
    expect(
      (
        await db.pool.query(
          `select 1 from design_artifact_create_idempotency where idempotency_key = 'cascade'`,
        )
      ).rowCount,
    ).toBe(0);
  });
});
