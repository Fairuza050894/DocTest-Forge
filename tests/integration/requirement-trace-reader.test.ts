import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  RequirementIdSchema,
  TenantIdSchema,
  type ProjectId,
  type RequirementId,
  type TenantId,
} from '../../packages/contracts/src/index.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createRequirementTraceReader } from '../../packages/requirements-docs/src/requirement-trace-reader.js';

let db: DisposableDatabase;
let tenantId: TenantId;
let otherTenantId: TenantId;
let actorId: string;
let otherActorId: string;
let projectId: ProjectId;
let secondProjectId: ProjectId;
let otherProjectId: ProjectId;

async function insertTenant(slug: string): Promise<TenantId> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into tenants (slug, name) values ($1, $1) returning id',
    [slug],
  );
  return TenantIdSchema.parse(rows[0]!.id);
}

async function insertProject(tenant: string, slug: string): Promise<ProjectId> {
  const { rows: workspace } = await db.pool.query<{ id: string }>(
    'insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id',
    [tenant, slug],
  );
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id',
    [tenant, workspace[0]!.id, `${slug}-project`],
  );
  return ProjectIdSchema.parse(rows[0]!.id);
}

async function insertRequirement(
  tenant: string,
  project: string,
  title: string,
  description = 'Secret requirement description',
): Promise<RequirementId> {
  const actor = tenant === tenantId ? actorId : otherActorId;
  const { rows } = await db.pool.query<{ id: string }>(
    `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
     values ($1, $2, $3, $4, $5, $5) returning id`,
    [tenant, project, title, description, actor],
  );
  return RequirementIdSchema.parse(rows[0]!.id);
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  tenantId = await insertTenant('trace-reader-alpha');
  otherTenantId = await insertTenant('trace-reader-beta');
  actorId = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name)
       values ($1, 'reader@example.test', 'Reader') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  otherActorId = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name)
       values ($1, 'reader-other@example.test', 'Other Reader') returning id`,
      [otherTenantId],
    )
  ).rows[0]!.id;
  projectId = await insertProject(tenantId, 'reader-ws-a');
  secondProjectId = await insertProject(tenantId, 'reader-ws-c');
  otherProjectId = await insertProject(otherTenantId, 'reader-ws-b');
});

afterAll(async () => {
  await db.cleanup();
});

const reader = createRequirementTraceReader();

describe('requirement trace reader', () => {
  it('resolves only same-scope requirement metadata in requested batches', async () => {
    const own = await insertRequirement(tenantId, projectId, 'Own');
    const sibling = await insertRequirement(tenantId, secondProjectId, 'Sibling');
    const foreign = await insertRequirement(otherTenantId, otherProjectId, 'Foreign');
    const resolved = await db.appPool.connect().then(async (client) => {
      try {
        await client.query('begin');
        await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
        const map = await reader.resolveMany(
          client,
          { tenantId, projectId },
          [own, sibling, foreign, RequirementIdSchema.parse('00000000-0000-4000-8000-000000000000')],
        );
        await client.query('commit');
        return map;
      } finally {
        client.release();
      }
    });
    expect([...resolved.keys()]).toEqual([own]);
    const row = resolved.get(own)!;
    expect(row).toEqual({
      requirementId: own,
      projectId,
      title: 'Own',
      state: 'draft',
      version: 1,
    });
    expect(Object.keys(row)).toEqual(['requirementId', 'projectId', 'title', 'state', 'version']);
    expect(JSON.stringify(row)).not.toContain('Secret requirement description');
  });

  it('returns empty for an empty request without querying and propagates lock errors', async () => {
    const client = await db.appPool.connect();
    try {
      await client.query('begin');
      await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
      const map = await reader.resolveMany(client, { tenantId, projectId }, []);
      expect(map.size).toBe(0);
      expect(await reader.lockForTrace(
        client,
        { tenantId, projectId },
        RequirementIdSchema.parse('00000000-0000-4000-8000-000000000001'),
      )).toBeNull();
      await client.query('rollback');
    } finally {
      client.release();
    }

    const failingClient = {
      query: async () => { throw new Error('reader unavailable'); },
    };
    await expect(
      reader.listPage(failingClient as never, { tenantId, projectId }, { page: 1, pageSize: 10 }),
    ).rejects.toThrow('reader unavailable');
  });

  it('holds FOR UPDATE until commit and lets a waiting requirement edit observe the link', async () => {
    const requirementId = await insertRequirement(tenantId, projectId, 'Locked');
    const artifact = await db.pool.query<{ id: string }>(
      `insert into design_artifacts (tenant_id, project_id, kind, title, body, created_by, updated_by)
       values ($1, $2, 'architecture', 'Locked artifact', 'Body', $3, $3) returning id`,
      [tenantId, projectId, actorId],
    );
    const artifactId = artifact.rows[0]!.id;
    const lockClient = await db.appPool.connect();
    const updateClient = await db.appPool.connect();
    let lockHeld = false;
    let updateFinished: Promise<unknown> | undefined;
    try {
      await lockClient.query('begin');
      await lockClient.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
      const locked = await reader.lockForTrace(lockClient, { tenantId, projectId }, requirementId);
      expect(locked?.version).toBe(1);
      lockHeld = true;

      await updateClient.query('begin');
      await updateClient.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
      await updateClient.query(`set local statement_timeout = '2s'`);
      let updateResolved = false;
      updateFinished = updateClient
        .query(`update requirements set title = 'Edited', version = version + 1 where id = $1`, [
          requirementId,
        ])
        .then(() => { updateResolved = true; });

      let blocked = false;
      const deadline = Date.now() + 2000;
      while (Date.now() < deadline) {
        const { rows } = await db.pool.query<{ blocked: boolean }>(
          `select exists (
             select 1 from pg_stat_activity
              where wait_event_type = 'Lock'
                and query ilike 'update requirements%'
           ) as blocked`,
        );
        if (rows[0]?.blocked) {
          blocked = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      expect(blocked).toBe(true);
      expect(updateResolved).toBe(false);

      await lockClient.query(
        `insert into design_artifact_requirements
           (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
         values ($1, $2, $3, $4, 1, $5)`,
        [tenantId, projectId, artifactId, requirementId, actorId],
      );
      await lockClient.query('commit');
      await updateFinished;
      await updateClient.query('commit');
      expect(lockHeld).toBe(true);
      expect(updateResolved).toBe(true);

      const link = await db.pool.query<{ linked_requirement_version: number }>(
        `select linked_requirement_version from design_artifact_requirements
          where tenant_id = $1 and artifact_id = $2 and requirement_id = $3`,
        [tenantId, artifactId, requirementId],
      );
      expect(link.rows[0]?.linked_requirement_version).toBe(1);
      const updated = await db.pool.query<{ version: number }>(
        `select version from requirements where tenant_id = $1 and id = $2`,
        [tenantId, requirementId],
      );
      expect(updated.rows[0]?.version).toBe(2);
    } finally {
      await updateClient.query('rollback').catch(() => undefined);
      await lockClient.query('rollback').catch(() => undefined);
      lockClient.release();
      updateClient.release();
    }
  });

  it('lists deterministic pages with equal timestamps and excludes descriptions', async () => {
    const pageProject = await insertProject(tenantId, `reader-page-${Date.now()}`);
    const first = await insertRequirement(tenantId, pageProject, 'Page first');
    const second = await insertRequirement(tenantId, pageProject, 'Page second');
    const third = await insertRequirement(tenantId, pageProject, 'Page third');
    await db.pool.query(
      `update requirements set created_at = '2026-01-02T03:04:05.000Z' where id = any($1::uuid[])`,
      [[first, second, third]],
    );
    const expectedOrder = [first, second, third].sort().reverse();
    const firstPage = await db.appPool.connect().then(async (client) => {
      try {
        await client.query('begin');
        await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
        const page = await reader.listPage(client, { tenantId, projectId: pageProject }, {
          page: 1,
          pageSize: 2,
        });
        await client.query('commit');
        return page;
      } finally {
        client.release();
      }
    });
    expect(firstPage.pagination).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
    expect(firstPage.data.map((row) => row.requirementId)).toEqual(expectedOrder.slice(0, 2));
    expect(JSON.stringify(firstPage)).not.toContain('Secret requirement description');

    const secondPage = await db.appPool.connect().then(async (client) => {
      try {
        await client.query('begin');
        await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
        const page = await reader.listPage(client, { tenantId, projectId: pageProject }, {
          page: 2,
          pageSize: 2,
        });
        await client.query('commit');
        return page;
      } finally {
        client.release();
      }
    });
    expect(secondPage.data.map((row) => row.requirementId)).toEqual(expectedOrder.slice(2));
  });
});
