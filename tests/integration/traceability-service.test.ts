import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  DesignArtifactIdSchema,
  ProjectIdSchema,
  ProjectSchema,
  RequirementIdSchema,
  TenantIdSchema,
  UserIdSchema,
  type CreateDesignArtifactInput,
  type RequirementId,
} from '../../packages/contracts/src/index.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createRequirementTraceReader } from '../../packages/requirements-docs/src/requirement-trace-reader.js';
import { RequirementService } from '../../packages/requirements-docs/src/requirement-service.js';
import { createRequirementRepositories } from '../../packages/requirements-docs/src/requirement-repositories.js';
import { ProjectService } from '../../packages/tenant-project/src/project-service.js';
import { TraceService } from '../../packages/design-traceability/src/trace-service.js';
import { createTraceRepositories } from '../../packages/design-traceability/src/trace-repositories.js';
import {
  TraceAccessError,
  TraceIdempotencyConflictError,
  TraceLinkLimitError,
  TraceNotFoundError,
  TraceRequirementUnavailableError,
  TraceTransitionError,
  TraceVersionConflictError,
} from '../../packages/design-traceability/src/errors.js';

let db: DisposableDatabase;
let tenantId: string;
let otherTenantId: string;
let userId: string;
let otherUserId: string;
let projectId: string;
let secondProjectId: string;
let otherProjectId: string;
let workspaceId: string;
let otherWorkspaceId: string;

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

async function insertWorkspace(tenant: string, slug: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into workspaces (tenant_id, slug, name) values ($1, $2, $2) returning id',
    [tenant, slug],
  );
  return rows[0]!.id;
}

async function insertProject(tenant: string, workspace: string, name: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    'insert into projects (tenant_id, workspace_id, name) values ($1, $2, $3) returning id',
    [tenant, workspace, name],
  );
  return rows[0]!.id;
}

async function grant(
  tenant: string,
  actor: string,
  roleName: string,
  scope: { workspaceId?: string; projectId?: string },
): Promise<void> {
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id, project_id)
     values ($1, $2, (select id from roles where name = $3), $4, $5)`,
    [tenant, actor, roleName, scope.workspaceId ?? null, scope.projectId ?? null],
  );
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  configureDatabase(db.appPool);
  tenantId = await insertTenant('trace-svc-alpha');
  otherTenantId = await insertTenant('trace-svc-beta');
  userId = await insertUser(tenantId, 'trace-svc-a@example.test');
  otherUserId = await insertUser(otherTenantId, 'trace-svc-b@example.test');
  workspaceId = await insertWorkspace(tenantId, 'trace-svc-ws');
  otherWorkspaceId = await insertWorkspace(otherTenantId, 'trace-svc-other-ws');
  projectId = await insertProject(tenantId, workspaceId, 'Trace service project');
  secondProjectId = await insertProject(tenantId, workspaceId, 'Trace second project');
  otherProjectId = await insertProject(otherTenantId, otherWorkspaceId, 'Trace foreign project');
  await grant(tenantId, userId, 'Project Owner', { workspaceId, projectId });
});

afterAll(async () => {
  await db.cleanup();
});

const actor = (id = userId, tenant = tenantId) => ({
  tenantId: TenantIdSchema.parse(tenant),
  actorId: UserIdSchema.parse(id),
  requestId: 'trace-test-request',
});

const service = (overrides: Partial<ConstructorParameters<typeof TraceService>[0]> = {}) => new TraceService({
  projects: new ProjectService(),
  repositories: createTraceRepositories,
  requirementReader: createRequirementTraceReader(),
  audit: new AuditService({ runInTenant: withTenantTransaction }),
  ...overrides,
});

const artifactInput = (overrides: Partial<CreateDesignArtifactInput> = {}): CreateDesignArtifactInput => ({
  kind: 'architecture',
  title: 'Architecture baseline',
  body: 'Architecture body secret',
  ...overrides,
});

async function createArtifact(input: CreateDesignArtifactInput = artifactInput(), key = `key-${createHash('sha1').update(JSON.stringify(input)).digest('hex')}-${Math.random()}`) {
  return service().createArtifact(
    ProjectIdSchema.parse(projectId),
    input,
    key,
    actor(),
  );
}

async function insertRequirement(targetProject = projectId, tenant = tenantId, creator = userId, title = 'Requirement') {
  const { rows } = await db.pool.query<{ id: string }>(
    `insert into requirements (tenant_id, project_id, title, description, created_by, updated_by)
     values ($1, $2, $3, 'Requirement description secret', $4, $4) returning id`,
    [tenant, targetProject, title, creator],
  );
  return RequirementIdSchema.parse(rows[0]!.id);
}

async function countAudits(action?: string): Promise<number> {
  const { rows } = await db.pool.query<{ total: string }>(
    `select count(*)::text as total from audit_events
      where tenant_id = $1${action ? ' and action = $2' : ''}`,
    action ? [tenantId, action] : [tenantId],
  );
  return Number(rows[0]!.total);
}

describe('TraceService create, read and update', () => {
  it('creates a draft v1 artifact with idempotent replay and no requirement reader call', async () => {
    const input = artifactInput({ title: '  Created artifact  ', body: '  Created body  ' });
    let readerCalls = 0;
    const tracingService = service({
      requirementReader: {
        ...createRequirementTraceReader(),
        async resolveMany() { readerCalls += 1; return new Map(); },
      },
    });
    const key = `create-${Date.now()}`;
    const first = await tracingService.createArtifact(
      ProjectIdSchema.parse(projectId),
      input,
      key,
      actor(),
    );
    expect(first.replayed).toBe(false);
    expect(first.artifact).toEqual({
      id: expect.any(String),
      tenantId,
      projectId,
      kind: 'architecture',
      title: 'Created artifact',
      body: 'Created body',
      state: 'draft',
      version: 1,
      createdBy: userId,
      updatedBy: userId,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      traceState: 'untraced',
      requirementLinkCount: 0,
      requirements: [],
    });
    expect(readerCalls).toBe(0);
    expect(await countAudits('design_artifact.created')).toBeGreaterThan(0);

    const second = await tracingService.createArtifact(
      ProjectIdSchema.parse(projectId),
      input,
      key,
      actor(),
    );
    expect(second.replayed).toBe(true);
    expect(second.artifact).toEqual(first.artifact);
    expect(readerCalls).toBe(0);

    await expect(
      tracingService.createArtifact(
        ProjectIdSchema.parse(projectId),
        artifactInput({ title: 'Different body' }),
        key,
        actor(),
      ),
    ).rejects.toThrow(TraceIdempotencyConflictError);
  });

  it('allows identical concurrent creation to produce one artifact and one audit', async () => {
    const input = artifactInput({ title: 'Concurrent create' });
    const key = `concurrent-${Date.now()}`;
    const svc = service();
    const [left, right] = await Promise.all([
      svc.createArtifact(ProjectIdSchema.parse(projectId), input, key, actor()),
      svc.createArtifact(ProjectIdSchema.parse(projectId), input, key, actor()),
    ]);
    expect(left.artifact.id).toBe(right.artifact.id);
    expect([left.replayed, right.replayed].sort()).toEqual([false, true]);
    const { rows } = await db.pool.query<{ total: string }>(
      `select count(*)::text as total from design_artifacts
        where tenant_id = $1 and title = 'Concurrent create'`,
      [tenantId],
    );
    expect(Number(rows[0]!.total)).toBe(1);
    const audits = await db.pool.query<{ total: string }>(
      `select count(*)::text as total from audit_events
        where tenant_id = $1 and action = 'design_artifact.created'
          and metadata->>'artifactId' = $2`,
      [tenantId, left.artifact.id],
    );
    expect(Number(audits.rows[0]!.total)).toBe(1);
  });

  it('reauthorizes before replay after membership revocation', async () => {
    const key = `revoke-${Date.now()}`;
    const input = artifactInput({ title: 'Revocable create' });
    const svc = service();
    const created = await svc.createArtifact(ProjectIdSchema.parse(projectId), input, key, actor());
    await db.pool.query(
      `delete from memberships where tenant_id = $1 and user_id = $2 and project_id = $3`,
      [tenantId, userId, projectId],
    );
    try {
      await expect(
        svc.createArtifact(ProjectIdSchema.parse(projectId), input, key, actor()),
      ).rejects.toThrow(TraceNotFoundError);
    } finally {
      await grant(tenantId, userId, 'Project Owner', { workspaceId, projectId });
    }
    expect(created.replayed).toBe(false);
  });

  it('replays original response after subsequent artifact edits and across service reconstruction', async () => {
    const key = `replay-${Date.now()}`;
    const input = artifactInput({ title: 'Original replay' });
    const created = await service().createArtifact(
      ProjectIdSchema.parse(projectId),
      input,
      key,
      actor(),
    );
    await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, title: 'Edited after create' },
      actor(),
    );
    const replay = await service().createArtifact(
      ProjectIdSchema.parse(projectId),
      input,
      key,
      actor(),
    );
    expect(replay.replayed).toBe(true);
    expect(replay.artifact.title).toBe('Original replay');
    expect(replay.artifact.version).toBe(1);
  });

  it('lists filtered artifacts and gets one by ID with scope checks', async () => {
    const created = await createArtifact(artifactInput({ kind: 'flow', title: 'Flow list' }));
    const listed = await service().listArtifacts(
      ProjectIdSchema.parse(projectId),
      { page: 1, pageSize: 100, kind: 'flow', state: 'draft' },
      actor(),
    );
    expect(listed.data.some((artifact) => artifact.id === created.artifact.id)).toBe(true);
    expect(listed.data.every((artifact) => artifact.kind === 'flow' && artifact.state === 'draft')).toBe(true);
    expect(listed.data[0]).not.toHaveProperty('requirements');

    const fetched = await service().getArtifactById(created.artifact.id, actor());
    expect(fetched.id).toBe(created.artifact.id);

    await expect(
      service().getArtifactById(DesignArtifactIdSchema.parse('00000000-0000-4000-8000-000000000000'), actor()),
    ).rejects.toThrow(TraceNotFoundError);
  });

  it('validates lifecycle transitions, no-op PATCH, stale versions and archived mutations', async () => {
    const created = await createArtifact(artifactInput({ title: 'Lifecycle' }));
    const id = created.artifact.id;
    const svc = service();

    const noop = await svc.updateArtifact(id, { expectedVersion: 1, title: 'Lifecycle' }, actor());
    expect(noop.version).toBe(1);
    expect(noop.updatedAt).toBe(created.artifact.updatedAt);

    const active = await svc.updateArtifact(id, { expectedVersion: 1, state: 'active' }, actor());
    expect(active.state).toBe('active');
    expect(active.version).toBe(2);
    const archived = await svc.updateArtifact(id, { expectedVersion: 2, state: 'archived' }, actor());
    expect(archived.state).toBe('archived');
    expect(archived.version).toBe(3);
    await expect(
      svc.updateArtifact(id, { expectedVersion: 3, title: 'Cannot edit' }, actor()),
    ).rejects.toThrow(TraceTransitionError);
    await expect(
      svc.updateArtifact(id, { expectedVersion: 2, state: 'draft' }, actor()),
    ).rejects.toThrow(TraceVersionConflictError);
    const restored = await svc.updateArtifact(id, { expectedVersion: 3, state: 'draft' }, actor());
    expect(restored.state).toBe('draft');
    expect(restored.version).toBe(4);
    await expect(
      svc.updateArtifact(id, { expectedVersion: 1, title: 'Same' }, actor()),
    ).rejects.toThrow(TraceVersionConflictError);
  });

  it('rejects out-of-scope actors and wrong-tenant IDs without leaking rows', async () => {
    const own = await createArtifact(artifactInput({ title: 'Scope own' }));
    await expect(
      service().getArtifactById(own.artifact.id, actor(otherUserId, otherTenantId)),
    ).rejects.toThrow(TraceNotFoundError);
    const foreign = await db.pool.query<{ id: string }>(
      `insert into design_artifacts
         (tenant_id, project_id, kind, title, body, created_by, updated_by)
       values ($1, $2, 'flow', 'Foreign', 'Foreign body', $3, $3) returning id`,
      [otherTenantId, otherProjectId, otherUserId],
    );
    await expect(
      service().getArtifactById(DesignArtifactIdSchema.parse(foreign.rows[0]!.id), actor()),
    ).rejects.toThrow(TraceNotFoundError);
  });

  it('records audit metadata without artifact content or requirement content', async () => {
    const created = await createArtifact(artifactInput({ title: 'Audit-excluded title', body: 'Audit-excluded body' }));
    await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, title: 'Audit-excluded title 2' },
      actor(),
    );
    const { rows } = await db.pool.query<{ metadata: unknown }>(
      `select metadata from audit_events
        where tenant_id = $1 and metadata->>'artifactId' = $2`,
      [tenantId, created.artifact.id],
    );
    const serialized = JSON.stringify(rows);
    expect(serialized).not.toContain('Audit-excluded title');
    expect(serialized).not.toContain('Audit-excluded body');
  });

  it('propagates provider failures as structured errors rather than fabricated states', async () => {
    const created = await createArtifact(artifactInput({ title: 'Provider failure' }));
    const svc = service({
      requirementReader: {
        ...createRequirementTraceReader(),
        async resolveMany() { throw new Error('provider down'); },
      },
    });
    const requirementId = await insertRequirement();
    const repo = createTraceRepositories(actor());
    await repo.transaction((client) =>
      repo.insertArtifactLink(client, {
        artifactId: created.artifact.id,
        projectId: ProjectIdSchema.parse(projectId),
        requirementId,
        linkedRequirementVersion: 1,
      }),
    );
    await expect(svc.getArtifactById(created.artifact.id, actor())).rejects.toThrow(
      TraceRequirementUnavailableError,
    );
  });
});

describe('TraceService optimistic update audit and atomicity', () => {
  it('records combined field and state PATCH once with both actions at same versions', async () => {
    const created = await createArtifact(artifactInput({ title: 'Combined patch' }));
    const updated = await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, title: 'Combined patched', state: 'active' },
      actor(),
    );
    expect(updated.version).toBe(2);
    expect(updated.title).toBe('Combined patched');
    expect(updated.state).toBe('active');
    const { rows } = await db.pool.query<{ action: string; metadata: Record<string, unknown> }>(
      `select action, metadata from audit_events
        where tenant_id = $1 and metadata->>'artifactId' = $2
          and action in ('design_artifact.updated', 'design_artifact.state_changed')
        order by sequence`,
      [tenantId, created.artifact.id],
    );
    expect(rows.map((row) => row.action)).toEqual([
      'design_artifact.updated',
      'design_artifact.state_changed',
    ]);
    for (const row of rows) {
      expect(row.metadata.oldVersion).toBe(1);
      expect(row.metadata.newVersion).toBe(2);
    }
    expect(rows[0]!.metadata.changedFields).toEqual(['title']);
    expect(rows[1]!.metadata.oldState).toBe('draft');
    expect(rows[1]!.metadata.newState).toBe('active');
  });

  it('keeps no-op update audit count, version and timestamp unchanged', async () => {
    const created = await createArtifact(artifactInput({ title: 'No-op audit' }));
    const before = await countAudits();
    const noop = await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, title: 'No-op audit', body: 'Architecture body secret', state: 'draft' },
      actor(),
    );
    expect(noop.version).toBe(1);
    expect(noop.updatedAt).toBe(created.artifact.updatedAt);
    expect(await countAudits()).toBe(before);
  });

  it('rejects archived restore with fields and archived to active transitions', async () => {
    const created = await createArtifact(artifactInput({ title: 'Archived transitions' }));
    const archived = await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, state: 'archived' },
      actor(),
    );
    await expect(
      service().updateArtifact(
        created.artifact.id,
        { expectedVersion: archived.version, state: 'draft', body: 'Not allowed' },
        actor(),
      ),
    ).rejects.toThrow(TraceTransitionError);
    await expect(
      service().updateArtifact(
        created.artifact.id,
        { expectedVersion: archived.version, state: 'active' },
        actor(),
      ),
    ).rejects.toThrow(TraceTransitionError);
  });

  it('rolls back field-only, state-only and combined updates when audit fails', async () => {
    for (const patch of [
      { expectedVersion: 1, title: 'Audit fail field' },
      { expectedVersion: 1, state: 'active' as const },
      { expectedVersion: 1, title: 'Audit fail combined', state: 'active' as const },
    ]) {
      const created = await createArtifact(artifactInput({ title: 'Audit rollback target' }));
      const failing = service({
        audit: {
          async appendInTransaction() { throw new Error('audit down'); },
        },
      });
      const before = await countAudits();
      await expect(failing.updateArtifact(created.artifact.id, patch, actor())).rejects.toThrow('audit down');
      const current = await service().getArtifactById(created.artifact.id, actor());
      expect(current.title).toBe('Audit rollback target');
      expect(current.body).toBe('Architecture body secret');
      expect(current.state).toBe('draft');
      expect(current.version).toBe(1);
      expect(current.updatedAt).toBe(created.artifact.updatedAt);
      expect(await countAudits()).toBe(before);
    }
  });

  it('rolls back artifact, claim and audit on create audit failure then allows one retry', async () => {
    const key = `audit-fail-create-${Date.now()}`;
    const input = artifactInput({ title: 'Create audit failure' });
    const before = await countAudits();
    const failing = service({
      audit: {
        async appendInTransaction() { throw new Error('audit down'); },
      },
    });
    await expect(
      failing.createArtifact(ProjectIdSchema.parse(projectId), input, key, actor()),
    ).rejects.toThrow('audit down');
    const { rows: artifacts } = await db.pool.query<{ total: string }>(
      `select count(*)::text as total from design_artifacts where tenant_id = $1 and title = $2`,
      [tenantId, input.title],
    );
    expect(Number(artifacts[0]!.total)).toBe(0);
    const { rows: claims } = await db.pool.query<{ total: string }>(
      `select count(*)::text as total from design_artifact_create_idempotency
        where tenant_id = $1 and idempotency_key = $2`,
      [tenantId, key],
    );
    expect(Number(claims[0]!.total)).toBe(0);
    expect(await countAudits()).toBe(before);

    const retried = await service().createArtifact(
      ProjectIdSchema.parse(projectId),
      input,
      key,
      actor(),
    );
    expect(retried.replayed).toBe(false);
    expect(retried.artifact.title).toBe(input.title);
    expect(await countAudits('design_artifact.created')).toBeGreaterThan(0);
  });
});

describe('TraceService trace links and RTM', () => {
  it('links a requirement at its current version and refreshes stale links without retargeting', async () => {
    const created = await createArtifact(artifactInput({ title: 'Link lifecycle' }));
    const id = created.artifact.id;
    const requirementId = await insertRequirement(projectId, tenantId, userId, 'Linked requirement');
    const linked = await service().linkRequirement(
      id,
      { expectedVersion: 1, requirementId },
      actor(),
    );
    expect(linked.version).toBe(2);
    expect(linked.traceState).toBe('traced');
    expect(linked.requirementLinkCount).toBe(1);
    expect(linked.requirements[0]).toEqual({
      artifactId: id,
      requirementId,
      requirementTitle: 'Linked requirement',
      requirementState: 'draft',
      linkedRequirementVersion: 1,
      currentRequirementVersion: 1,
      freshness: 'current',
      linkedBy: userId,
      linkedAt: expect.any(String),
    });
    expect(JSON.stringify(linked)).not.toContain('Requirement description secret');

    const repeated = await service().linkRequirement(
      id,
      { expectedVersion: 2, requirementId },
      actor(),
    );
    expect(repeated.version).toBe(2);
    expect(repeated.updatedAt).toBe(linked.updatedAt);

    const requirementService = new RequirementService({
      projects: new ProjectService(),
      repositories: createRequirementRepositories,
      evidenceReader: {
        resolveMany: async () => new Map(),
        lockForCitation: async () => null,
      },
      audit: new AuditService({ runInTenant: withTenantTransaction }),
    });
    const edited = await requirementService.update(
      requirementId,
      { expectedVersion: 1, title: 'Linked requirement edited' },
      actor(),
    );
    expect(edited.version).toBe(2);

    const stale = await service().getArtifactById(id, actor());
    expect(stale.version).toBe(2);
    expect(stale.traceState).toBe('stale');
    expect(stale.requirements[0]).toEqual(expect.objectContaining({
      linkedRequirementVersion: 1,
      currentRequirementVersion: 2,
      freshness: 'stale',
      requirementTitle: 'Linked requirement edited',
    }));

    const rtm = await service().listRtm(
      ProjectIdSchema.parse(projectId),
      { page: 1, pageSize: 100 },
      actor(),
    );
    const row = rtm.data.find((item) => item.requirementId === requirementId);
    expect(row).toMatchObject({
      requirementId,
      requirementTitle: 'Linked requirement edited',
      requirementState: 'draft',
      requirementVersion: 2,
      traceState: 'stale',
    });
    expect(row!.artifacts).toEqual([expect.objectContaining({
      artifactId: id,
      artifactKind: 'architecture',
      artifactTitle: 'Link lifecycle',
      artifactState: 'draft',
      artifactVersion: 2,
      linkedRequirementVersion: 1,
      freshness: 'stale',
      linkedBy: userId,
    })]);

    const refreshed = await service().linkRequirement(
      id,
      { expectedVersion: 2, requirementId },
      actor(),
    );
    expect(refreshed.version).toBe(3);
    expect(refreshed.traceState).toBe('traced');
    expect(refreshed.requirements[0]).toEqual(expect.objectContaining({
      linkedRequirementVersion: 2,
      currentRequirementVersion: 2,
      freshness: 'current',
    }));
    const repeatedAfterRefresh = await service().linkRequirement(
      id,
      { expectedVersion: 3, requirementId },
      actor(),
    );
    expect(repeatedAfterRefresh.version).toBe(3);
    expect(repeatedAfterRefresh.updatedAt).toBe(refreshed.updatedAt);

    const unlinked = await service().unlinkRequirement(
      id,
      requirementId,
      { expectedVersion: 3 },
      actor(),
    );
    expect(unlinked.version).toBe(4);
    expect(unlinked.traceState).toBe('untraced');
    expect(unlinked.requirements).toEqual([]);
    const absent = await service().unlinkRequirement(
      id,
      requirementId,
      { expectedVersion: 4 },
      actor(),
    );
    expect(absent.version).toBe(4);
    const refreshAfterUnlink = await service().linkRequirement(
      id,
      { expectedVersion: 4, requirementId },
      actor(),
    );
    expect(refreshAfterUnlink.version).toBe(5);
    expect(refreshAfterUnlink.requirements[0]!.linkedRequirementVersion).toBe(2);
  });

  it('requires requirement:read in addition to design:write for link, unlink and RTM reads', async () => {
    const created = await createArtifact(artifactInput({ title: 'Permission pair' }));
    const requirementId = await insertRequirement(projectId, tenantId, userId, 'Permission requirement');
    const limitedService = service({
      projects: {
        async getById() {
          return ProjectSchema.parse({
            id: projectId,
            tenantId,
            workspaceId,
            name: 'Permission-limited project',
            description: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            permissions: ['project:read', 'design:read', 'design:write'],
          });
        },
      },
    });
    await expect(
      limitedService.linkRequirement(
        created.artifact.id,
        { expectedVersion: 1, requirementId },
        actor(),
      ),
    ).rejects.toThrow(TraceAccessError);
    await expect(
      limitedService.unlinkRequirement(
        created.artifact.id,
        requirementId,
        { expectedVersion: 1 },
        actor(),
      ),
    ).rejects.toThrow(TraceAccessError);
    await expect(
      limitedService.listRtm(
        ProjectIdSchema.parse(projectId),
        { page: 1, pageSize: 10 },
        actor(),
      ),
    ).rejects.toThrow(TraceAccessError);
    const unchanged = await service().getArtifactById(created.artifact.id, actor());
    expect(unchanged.version).toBe(1);
    expect(unchanged.requirementLinkCount).toBe(0);
  });

  it('rejects foreign tenant/project requirements with no link, version or audit writes', async () => {
    const created = await createArtifact(artifactInput({ title: 'Foreign link target' }));
    const siblingRequirement = await insertRequirement(secondProjectId);
    const foreignRequirement = await insertRequirement(
      otherProjectId,
      otherTenantId,
      otherUserId,
      'Foreign requirement',
    );
    const beforeAudits = await countAudits();
    for (const requirementId of [siblingRequirement, foreignRequirement]) {
      await expect(
        service().linkRequirement(
          created.artifact.id,
          { expectedVersion: 1, requirementId },
          actor(),
        ),
      ).rejects.toThrow(TraceNotFoundError);
    }
    const current = await service().getArtifactById(created.artifact.id, actor());
    expect(current.version).toBe(1);
    expect(current.requirementLinkCount).toBe(0);
    expect(await countAudits()).toBe(beforeAudits);
  });

  it('rejects archived link and unlink mutations', async () => {
    const created = await createArtifact(artifactInput({ title: 'Archived link target' }));
    const archived = await service().updateArtifact(
      created.artifact.id,
      { expectedVersion: 1, state: 'archived' },
      actor(),
    );
    const requirementId = await insertRequirement();
    await expect(
      service().linkRequirement(
        created.artifact.id,
        { expectedVersion: archived.version, requirementId },
        actor(),
      ),
    ).rejects.toThrow(TraceTransitionError);
    await expect(
      service().unlinkRequirement(
        created.artifact.id,
        requirementId,
        { expectedVersion: archived.version },
        actor(),
      ),
    ).rejects.toThrow(TraceTransitionError);
  });

  it('enforces artifact and requirement link caps with full no-op and 101st rejection', async () => {
    const artifact = await createArtifact(artifactInput({ title: 'Artifact cap' }));
    const requirementIds: RequirementId[] = [];
    for (let i = 0; i < 100; i += 1) {
      requirementIds.push(await insertRequirement(projectId, tenantId, userId, `Cap req ${i}`));
    }
    const repo = createTraceRepositories(actor());
    await repo.transaction(async (client) => {
      for (const requirementId of requirementIds.slice(0, 99)) {
        await client.query(
          `insert into design_artifact_requirements
             (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
           values ($1, $2, $3, $4, 1, $5)`,
          [tenantId, projectId, artifact.artifact.id, requirementId, userId],
        );
      }
    });
    const at99 = await service().linkRequirement(
      artifact.artifact.id,
      { expectedVersion: 1, requirementId: requirementIds[99]! },
      actor(),
    );
    expect(at99.version).toBe(2);
    expect(at99.requirementLinkCount).toBe(100);
    expect(at99.traceState).toBe('traced');

    const noopAtCap = await service().linkRequirement(
      artifact.artifact.id,
      { expectedVersion: 2, requirementId: requirementIds[0]! },
      actor(),
    );
    expect(noopAtCap.version).toBe(2);
    expect(noopAtCap.requirementLinkCount).toBe(100);

    const extraRequirement = await insertRequirement(projectId, tenantId, userId, 'Cap overflow');
    const beforeAudits = await countAudits();
    await expect(
      service().linkRequirement(
        artifact.artifact.id,
        { expectedVersion: 2, requirementId: extraRequirement },
        actor(),
      ),
    ).rejects.toThrow(TraceLinkLimitError);
    const current = await service().getArtifactById(artifact.artifact.id, actor());
    expect(current.version).toBe(2);
    expect(current.requirementLinkCount).toBe(100);
    expect(await countAudits()).toBe(beforeAudits);

    const sharedRequirement = await insertRequirement(projectId, tenantId, userId, 'Shared cap requirement');
    await repo.transaction(async (client) => {
      for (let i = 0; i < 99; i += 1) {
        const otherArtifact = await repo.createArtifact(client, ProjectIdSchema.parse(projectId), {
          kind: 'test_case',
          title: `Shared artifact ${i}`,
          body: 'Shared body',
        });
        await client.query(
          `insert into design_artifact_requirements
             (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
           values ($1, $2, $3, $4, 1, $5)`,
          [tenantId, projectId, otherArtifact.id, sharedRequirement, userId],
        );
      }
    });
    const hundredthArtifact = await createArtifact(artifactInput({ kind: 'test_case', title: 'Hundredth cap' }));
    const atRequirementCap = await service().linkRequirement(
      hundredthArtifact.artifact.id,
      { expectedVersion: 1, requirementId: sharedRequirement },
      actor(),
    );
    expect(atRequirementCap.requirementLinkCount).toBe(1);
    const noopAtRequirementCap = await service().linkRequirement(
      hundredthArtifact.artifact.id,
      { expectedVersion: 2, requirementId: sharedRequirement },
      actor(),
    );
    expect(noopAtRequirementCap.version).toBe(2);
    const overflowArtifact = await createArtifact(artifactInput({ kind: 'test_case', title: 'Requirement cap overflow' }));
    await expect(
      service().linkRequirement(
        overflowArtifact.artifact.id,
        { expectedVersion: 1, requirementId: sharedRequirement },
        actor(),
      ),
    ).rejects.toThrow(TraceLinkLimitError);
    const unchanged = await service().getArtifactById(overflowArtifact.artifact.id, actor());
    expect(unchanged.version).toBe(1);
  });

  it('serializes concurrent 99-to-100 link attempts with one same-version winner', async () => {
    const artifact = await createArtifact(artifactInput({ title: 'Concurrent cap' }));
    const requirementA = await insertRequirement();
    const requirementB = await insertRequirement();
    const repo = createTraceRepositories(actor());
    await repo.transaction(async (client) => {
      for (let i = 0; i < 98; i += 1) {
        const rid = await insertRequirement(projectId, tenantId, userId, `Race req ${i}`);
        await client.query(
          `insert into design_artifact_requirements
             (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
           values ($1, $2, $3, $4, 1, $5)`,
          [tenantId, projectId, artifact.artifact.id, rid, userId],
        );
      }
      await client.query(
        `insert into design_artifact_requirements
           (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
         values ($1, $2, $3, $4, 1, $5)`,
        [tenantId, projectId, artifact.artifact.id, await insertRequirement(), userId],
      );
    });
    const [left, right] = await Promise.allSettled([
      service().linkRequirement(artifact.artifact.id, { expectedVersion: 1, requirementId: requirementA }, actor()),
      service().linkRequirement(artifact.artifact.id, { expectedVersion: 1, requirementId: requirementB }, actor()),
    ]);
    const fulfilled = [left, right].filter((result) => result.status === 'fulfilled');
    const rejected = [left, right].filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(TraceVersionConflictError);
    const final = await service().getArtifactById(artifact.artifact.id, actor());
    expect(final.version).toBe(2);
    expect(final.requirementLinkCount).toBe(100);
  });

  it('audits link, refresh and unlink metadata without content or raw keys and rolls back on audit failure', async () => {
    const created = await createArtifact(artifactInput({ title: 'Audit link secret title', body: 'Audit link secret body' }));
    const id = created.artifact.id;
    const requirementId = await insertRequirement(projectId, tenantId, userId, 'Audit link requirement title');

    const failing = service({
      audit: {
        async appendInTransaction() { throw new Error('audit down'); },
      },
    });
    await expect(
      failing.linkRequirement(id, { expectedVersion: 1, requirementId }, actor()),
    ).rejects.toThrow('audit down');
    let current = await service().getArtifactById(id, actor());
    expect(current.version).toBe(1);
    expect(current.requirementLinkCount).toBe(0);

    await service().linkRequirement(id, { expectedVersion: 1, requirementId }, actor());
    await db.pool.query(
      `update requirements set version = 2, updated_at = now() where tenant_id = $1 and id = $2`,
      [tenantId, requirementId],
    );
    const beforeRefreshVersion = (await service().getArtifactById(id, actor())).version;

    await expect(
      failing.linkRequirement(id, { expectedVersion: beforeRefreshVersion, requirementId }, actor()),
    ).rejects.toThrow('audit down');
    current = await service().getArtifactById(id, actor());
    expect(current.version).toBe(beforeRefreshVersion);
    expect(current.requirements[0]!.linkedRequirementVersion).toBe(1);

    await service().linkRequirement(
      id,
      { expectedVersion: beforeRefreshVersion, requirementId },
      actor(),
    );
    const beforeUnlinkVersion = (await service().getArtifactById(id, actor())).version;
    await expect(
      failing.unlinkRequirement(id, requirementId, { expectedVersion: beforeUnlinkVersion }, actor()),
    ).rejects.toThrow('audit down');
    current = await service().getArtifactById(id, actor());
    expect(current.version).toBe(beforeUnlinkVersion);
    expect(current.requirementLinkCount).toBe(1);

    await service().unlinkRequirement(
      id,
      requirementId,
      { expectedVersion: beforeUnlinkVersion },
      actor(),
    );
    const { rows } = await db.pool.query<{ action: string; metadata: Record<string, unknown> }>(
      `select action, metadata from audit_events
        where tenant_id = $1 and metadata->>'artifactId' = $2
        order by sequence`,
      [tenantId, id],
    );
    const actions = rows.map((row) => row.action);
    expect(actions).toContain('design_artifact.created');
    expect(actions).toContain('design_artifact.requirement_linked');
    expect(actions).toContain('design_artifact.requirement_refreshed');
    expect(actions).toContain('design_artifact.requirement_unlinked');
    const serialized = JSON.stringify(rows);
    expect(serialized).not.toContain('Audit link secret title');
    expect(serialized).not.toContain('Audit link secret body');
    expect(serialized).not.toContain('Audit link requirement title');
    expect(serialized).not.toContain('Requirement description secret');
    expect(serialized).not.toContain('trace-test-request-key');
  });

  it('reports untraced, traced and stale RTM rows with pagination and provider failure propagation', async () => {
    const rtmProject = await insertProject(tenantId, workspaceId, 'RTM project');
    await grant(tenantId, userId, 'Project Owner', { workspaceId, projectId: rtmProject });
    const untracedReq = await insertRequirement(rtmProject, tenantId, userId, 'RTM untraced');
    const tracedReq = await insertRequirement(rtmProject, tenantId, userId, 'RTM traced');
    const staleReq = await insertRequirement(rtmProject, tenantId, userId, 'RTM stale');
    await db.pool.query(
      `update requirements set created_at = '2026-01-02T03:04:05.000Z' where id = any($1::uuid[])`,
      [[untracedReq, tracedReq, staleReq]],
    );
    const artifactA = await db.pool.query<{ id: string }>(
      `insert into design_artifacts (tenant_id, project_id, kind, title, body, created_by, updated_by)
       values ($1, $2, 'flow', 'RTM artifact', 'Body', $3, $3) returning id`,
      [tenantId, rtmProject, userId],
    );
    const artifactId = artifactA.rows[0]!.id;
    for (const [req, version] of [[tracedReq, 1], [staleReq, 1]] as const) {
      await db.pool.query(
        `insert into design_artifact_requirements
           (tenant_id, project_id, artifact_id, requirement_id, linked_requirement_version, linked_by)
         values ($1, $2, $3, $4, $5, $6)`,
        [tenantId, rtmProject, artifactId, req, version, userId],
      );
    }
    await db.pool.query(
      `update requirements set version = 2, updated_at = now() where tenant_id = $1 and id = $2`,
      [tenantId, staleReq],
    );

    const firstPage = await service().listRtm(
      ProjectIdSchema.parse(rtmProject),
      { page: 1, pageSize: 2 },
      actor(),
    );
    expect(firstPage.pagination).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
    const all = await service().listRtm(
      ProjectIdSchema.parse(rtmProject),
      { page: 1, pageSize: 10 },
      actor(),
    );
    const byReq = new Map(all.data.map((row) => [row.requirementId, row]));
    expect(byReq.get(untracedReq)).toMatchObject({ traceState: 'untraced', artifacts: [] });
    expect(byReq.get(tracedReq)).toMatchObject({
      traceState: 'traced',
      artifacts: [expect.objectContaining({ freshness: 'current' })],
    });
    expect(byReq.get(staleReq)).toMatchObject({
      traceState: 'stale',
      artifacts: [expect.objectContaining({ freshness: 'stale', linkedRequirementVersion: 1 })],
    });
    expect(JSON.stringify(all)).not.toContain('Requirement description secret');

    const failing = service({
      requirementReader: {
        ...createRequirementTraceReader(),
        async listPage() { throw new Error('provider down'); },
      },
    });
    await expect(
      failing.listRtm(ProjectIdSchema.parse(rtmProject), { page: 1, pageSize: 10 }, actor()),
    ).rejects.toThrow(TraceRequirementUnavailableError);
  });

  it('denies readers mutation and unknown roles while allowing read-only access', async () => {
    const viewerId = await insertUser(tenantId, `viewer-${Date.now()}@example.test`);
    await grant(tenantId, viewerId, 'Viewer', { workspaceId, projectId });
    const created = await createArtifact(artifactInput({ title: 'Viewer read only' }));
    const fetched = await service().getArtifactById(created.artifact.id, actor(viewerId));
    expect(fetched.id).toBe(created.artifact.id);
    await expect(
      service().createArtifact(
        ProjectIdSchema.parse(projectId),
        artifactInput({ title: 'Viewer create denied' }),
        `viewer-${Date.now()}`,
        actor(viewerId),
      ),
    ).rejects.toThrow(TraceAccessError);
    await expect(
      service().updateArtifact(
        created.artifact.id,
        { expectedVersion: 1, title: 'Viewer edit denied' },
        actor(viewerId),
      ),
    ).rejects.toThrow(TraceAccessError);

    const unknownRoleId = (
      await db.pool.query<{ id: string }>(
        `insert into roles (name, description, is_system) values ('Unknown Trace Role', '', false) returning id`,
      )
    ).rows[0]!.id;
    const unknownId = await insertUser(tenantId, `unknown-${Date.now()}@example.test`);
    await db.pool.query(
      `insert into memberships (tenant_id, user_id, role_id, workspace_id, project_id)
       values ($1, $2, $3, $4, $5)`,
      [tenantId, unknownId, unknownRoleId, workspaceId, projectId],
    );
    await expect(
      service().getArtifactById(created.artifact.id, actor(unknownId)),
    ).rejects.toBeInstanceOf(TraceNotFoundError);
  });
});
