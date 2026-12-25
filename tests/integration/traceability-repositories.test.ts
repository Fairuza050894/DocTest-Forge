import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  RequirementIdSchema,
  TenantIdSchema,
  UserIdSchema,
  type DesignArtifact,
  type DesignArtifactDetail,
} from '../../packages/contracts/src/index.js';
import { configureDatabase } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import {
  createTraceRepositories,
  type TraceRepositories,
} from '../../packages/design-traceability/src/trace-repositories.js';

let db: DisposableDatabase;
let tenantId: string;
let otherTenantId: string;
let userId: string;
let otherUserId: string;
let projectId: string;
let secondProjectId: string;
let otherProjectId: string;

async function insertTenant(slug: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into tenants (slug, name) values ($1, $1) returning id',
    [slug],
  );
  return rows[0]!.id;
}

async function insertUser(tenant: string, email: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into users (tenant_id, email, display_name) values ($1, $2, $2) returning id',
    [tenant, email],
  );
  return rows[0]!.id;
}

async function insertProject(tenant: string, slug: string): Promise<string> {
  const { rows: workspace } = await db.pool.query<{ id: string }>(
    'insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id',
    [tenant, slug],
  );
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id',
    [tenant, workspace[0]!.id, `${slug}-project`],
  );
  return rows[0]!.id;
}

async function insertRequirement(targetProject: string, tenant = tenantId, actor = userId): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
     values ($1, $2, 'Requirement', 'Description', $3, $3) returning id`,
    [tenant, targetProject, actor],
  );
  return rows[0]!.id;
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  tenantId = await insertTenant('trace-repo-alpha');
  otherTenantId = await insertTenant('trace-repo-beta');
  userId = await insertUser(tenantId, 'trace-a@example.test');
  otherUserId = await insertUser(otherTenantId, 'trace-b@example.test');
  projectId = await insertProject(tenantId, 'trace-ws-a');
  secondProjectId = await insertProject(tenantId, 'trace-ws-c');
  otherProjectId = await insertProject(otherTenantId, 'trace-ws-b');
});

afterAll(async () => {
  await db.cleanup();
});

const repositories = (tenant = tenantId, actor = userId): TraceRepositories =>
  createTraceRepositories({
    tenantId: TenantIdSchema.parse(tenant),
    actorId: UserIdSchema.parse(actor),
  });

async function createArtifact(
  kind: DesignArtifact['kind'] = 'architecture',
  title = 'Architecture',
  body = 'Body',
  project = projectId,
  tenant = tenantId,
  actor = userId,
): Promise<DesignArtifact> {
  const repo = repositories(tenant, actor);
  return repo.transaction((client) => repo.createArtifact(client, ProjectIdSchema.parse(project), {
    kind,
    title,
    body,
  }));
}

const linkInput = (artifact: DesignArtifact, requirementId: string, version = 1) => ({
  artifactId: artifact.id,
  projectId: artifact.projectId,
  requirementId: RequirementIdSchema.parse(requirementId),
  linkedRequirementVersion: version,
});

const detail = (artifact: DesignArtifact): DesignArtifactDetail => ({
  ...artifact,
  traceState: 'untraced',
  requirementLinkCount: 0,
  requirements: [],
});

describe('trace repositories', () => {
  it('returns exact persisted artifacts and round-trips astral boundaries', async () => {
    const repo = repositories();
    const title = '😀'.repeat(200);
    const body = '🧭'.repeat(20_000);
    const row = await repo.transaction((client) =>
      repo.createArtifact(client, ProjectIdSchema.parse(projectId), {
        kind: 'test_case',
        title,
        body,
      }),
    );
    const { rows } = await db.pool.query(
      `select id, tenant_id, project_id, kind, title, body, state, version,
              created_by, updated_by, created_at, updated_at
         from design_artifacts where tenant_id = $1 and id = $2`,
      [tenantId, row.id],
    );
    expect(row).toEqual({
      id: expect.any(String),
      tenantId,
      projectId,
      kind: 'test_case',
      title,
      body,
      state: 'draft',
      version: 1,
      createdBy: userId,
      updatedBy: userId,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(rows[0]).toEqual({
      id: row.id,
      tenant_id: tenantId,
      project_id: projectId,
      kind: 'test_case',
      title,
      body,
      state: 'draft',
      version: 1,
      created_by: userId,
      updated_by: userId,
      created_at: new Date(row.createdAt),
      updated_at: new Date(row.updatedAt),
    });
    expect([...row.title]).toHaveLength(200);
    expect([...row.body]).toHaveLength(20_000);
  });

  it('orders equal timestamps deterministically and counts filtered pages before limiting', async () => {
    const repo = repositories();
    const first = await repo.transaction((client) =>
      repo.createArtifact(client, ProjectIdSchema.parse(secondProjectId), {
        kind: 'flow',
        title: 'first',
        body: 'b',
      }),
    );
    const second = await repo.transaction((client) =>
      repo.createArtifact(client, ProjectIdSchema.parse(secondProjectId), {
        kind: 'flow',
        title: 'second',
        body: 'b',
      }),
    );
    const third = await repo.transaction((client) =>
      repo.createArtifact(client, ProjectIdSchema.parse(secondProjectId), {
        kind: 'test_case',
        title: 'third',
        body: 'b',
      }),
    );
    await repo.transaction((client) =>
      repo.updateArtifact(client, third.id, 1, { state: 'active' }),
    );
    await db.pool.query(
      `update design_artifacts set created_at = '2026-01-02T03:04:05.000Z' where id = any($1::uuid[])`,
      [[first.id, second.id, third.id]],
    );

    const page = await repo.transaction((client) =>
      repo.listArtifactsByProject(client, ProjectIdSchema.parse(secondProjectId), {
        page: 1,
        pageSize: 2,
      }),
    );
    expect(page.pagination).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
    expect(page.data.map((artifact) => artifact.id)).toEqual(
      [first.id, second.id, third.id].sort().reverse().slice(0, 2),
    );

    const filtered = await repo.transaction((client) =>
      repo.listArtifactsByProject(client, ProjectIdSchema.parse(secondProjectId), {
        page: 1,
        pageSize: 10,
        kind: 'flow',
        state: 'draft',
      }),
    );
    expect(filtered.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 2, totalPages: 1 });
    expect(filtered.data.map((artifact) => artifact.title).sort()).toEqual(['first', 'second']);
  });

  it('isolates tenant rows and filters list by its exact project argument', async () => {
    const foreign = await createArtifact('flow', 'Foreign', 'Body', otherProjectId, otherTenantId, otherUserId);
    const own = await createArtifact('architecture', 'Own', 'Body');
    const repo = repositories(otherTenantId, otherUserId);
    const found = await repo.transaction((client) => repo.findArtifactById(client, foreign.id));
    expect(found?.tenantId).toBe(otherTenantId);
    expect(await repo.transaction((client) => repo.findArtifactById(client, own.id))).toBeNull();

    const local = await repositories().transaction((client) =>
      repositories().listArtifactsByProject(client, ProjectIdSchema.parse(projectId), {
        page: 1,
        pageSize: 100,
      }),
    );
    expect(local.data.some((artifact) => artifact.id === foreign.id)).toBe(false);
    expect(local.data.some((artifact) => artifact.id === own.id)).toBe(true);
    expect(
      await repositories().transaction((client) =>
        repositories().findArtifactById(client, foreign.id),
      ),
    ).toBeNull();
  });

  it('allows only one version CAS winner and rolls back with the caller transaction', async () => {
    const repo = repositories();
    const artifact = await repo.transaction((client) =>
      repo.createArtifact(client, ProjectIdSchema.parse(projectId), {
        kind: 'api_draft',
        title: 'CAS',
        body: 'v1',
      }),
    );
    const [left, right] = await Promise.all([
      repo.transaction((client) => repo.updateArtifact(client, artifact.id, 1, { body: 'left' })),
      repo.transaction((client) => repo.updateArtifact(client, artifact.id, 1, { body: 'right' })),
    ]);
    const winners = [left, right].filter((row) => row !== null);
    expect(winners).toHaveLength(1);
    expect(winners[0]!.version).toBe(2);
    expect(winners[0]!.body).toMatch(/left|right/);

    await expect(
      repo.transaction(async (client) => {
        const updated = await repo.updateArtifact(client, artifact.id, 2, { body: 'rolled-back' });
        expect(updated?.version).toBe(3);
        throw new Error('force rollback');
      }),
    ).rejects.toThrow('force rollback');
    const current = await repo.transaction((client) => repo.findArtifactById(client, artifact.id));
    expect(current?.version).toBe(2);
    expect(current?.body).toBe(winners[0]!.body);
  });

  it('manages links: duplicate false, batched reads, refresh and delete', async () => {
    const repo = repositories();
    const artifact = await createArtifact('flow', 'Links', 'Body');
    const otherArtifact = await createArtifact('flow', 'Links 2', 'Body');
    const requirementA = await insertRequirement(projectId);
    const requirementB = await insertRequirement(projectId);
    const unrelatedRequirement = await insertRequirement(projectId);

    expect(
      await repo.transaction((client) => repo.insertArtifactLink(client, linkInput(artifact, requirementA))),
    ).toBe(true);
    expect(
      await repo.transaction((client) => repo.insertArtifactLink(client, linkInput(artifact, requirementA))),
    ).toBe(false);
    expect(
      await repo.transaction((client) => repo.insertArtifactLink(client, linkInput(otherArtifact, requirementB))),
    ).toBe(true);

    const links = await repo.transaction((client) =>
      repo.listArtifactLinksForArtifacts(client, [artifact.id, otherArtifact.id]),
    );
    expect(links.map((link) => link.requirementId).sort()).toEqual(
      [requirementA, requirementB].map((id) => RequirementIdSchema.parse(id)).sort(),
    );
    expect(
      await repo.transaction((client) => repo.listArtifactLinks(client, artifact.id)),
    ).toHaveLength(1);
    expect(
      await repo.transaction((client) =>
        repo.listLinksForRequirements(client, [RequirementIdSchema.parse(requirementA)]),
      ),
    ).toHaveLength(1);
    expect(
      await repo.transaction((client) =>
        repo.listLinksForRequirements(client, [RequirementIdSchema.parse(unrelatedRequirement)]),
      ),
    ).toEqual([]);
    expect(await repo.transaction((client) => repo.countArtifactLinks(client, artifact.id))).toBe(1);
    expect(
      await repo.transaction((client) =>
        repo.countRequirementLinks(client, RequirementIdSchema.parse(requirementA)),
      ),
    ).toBe(1);

    expect(
      await repo.transaction((client) =>
        repo.refreshArtifactLink(client, artifact.id, RequirementIdSchema.parse(requirementA), 5),
      ),
    ).toBe(true);
    const refreshed = await repo.transaction((client) =>
      repo.listArtifactLinks(client, artifact.id),
    );
    expect(refreshed[0]?.linkedRequirementVersion).toBe(5);
    expect(
      await repo.transaction((client) =>
        repo.deleteArtifactLink(client, artifact.id, RequirementIdSchema.parse(requirementA)),
      ),
    ).toBe(true);
    expect(
      await repo.transaction((client) =>
        repo.deleteArtifactLink(client, artifact.id, RequirementIdSchema.parse(requirementA)),
      ),
    ).toBe(false);
  });

  it('claims creation idempotency uniquely, reads pending state and completes once', async () => {
    const repo = repositories();
    const artifact = await createArtifact('test_scenario', 'Idem', 'Body');
    const hash = 'b'.repeat(64);
    const key = 'repo-key-1';

    expect(
      await repo.transaction((client) =>
        repo.claimCreate(client, ProjectIdSchema.parse(projectId), key, hash),
      ),
    ).toBe('claimed');
    const pending = await repo.transaction((client) =>
      repo.findCreate(client, ProjectIdSchema.parse(projectId), key),
    );
    expect(pending).toEqual({ requestHash: hash, responseBody: null });
    expect(
      await repo.transaction((client) =>
        repo.claimCreate(client, ProjectIdSchema.parse(projectId), key, 'c'.repeat(64)),
      ),
    ).toBe('existing');

    await repo.transaction((client) =>
      repo.completeCreate(client, ProjectIdSchema.parse(projectId), key, detail(artifact)),
    );
    const completed = await repo.transaction((client) =>
      repo.findCreate(client, ProjectIdSchema.parse(projectId), key),
    );
    expect(completed).toEqual({ requestHash: hash, responseBody: detail(artifact) });
    await expect(
      repo.transaction((client) =>
        repo.completeCreate(client, ProjectIdSchema.parse(projectId), key, detail(artifact)),
      ),
    ).rejects.toThrow(/missing or already completed/);
  });

  it('does not hide same-tenant sibling-project links in artifact listing', async () => {
    const repo = repositories();
    const artifact = await createArtifact('architecture', 'Scoped', 'Body', projectId);
    const otherArtifact = await createArtifact('architecture', 'Other', 'Body', secondProjectId);
    const otherRequirement = await insertRequirement(secondProjectId);
    await repo.transaction((client) =>
      repo.insertArtifactLink(client, linkInput(otherArtifact, otherRequirement)),
    );
    expect(await repo.transaction((client) => repo.listArtifactLinks(client, artifact.id))).toEqual([]);
    expect(
      await repo.transaction((client) => repo.listArtifactLinksForArtifacts(client, [artifact.id])),
    ).toEqual([]);
  });
});
