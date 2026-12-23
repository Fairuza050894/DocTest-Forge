import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  RequirementIdSchema,
  TenantIdSchema,
  UserIdSchema,
  type CreateRequirementInput,
  type SourceChunkId,
  type UpdateRequirementInput,
} from '../../packages/contracts/src/index.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { createEvidenceReader } from '../../packages/intake-evidence/src/evidence-reader.js';
import { SourceDeletionService } from '../../packages/intake-evidence/src/source-deletion.js';
import { InMemoryArtifactStorage } from '../../packages/platform/src/artifact-storage.js';
import { ProjectService } from '../../packages/tenant-project/src/project-service.js';
import { RequirementAccessError, RequirementEvidenceLimitError, RequirementIdempotencyConflictError, RequirementNotFoundError, RequirementTransitionError, RequirementVersionConflictError } from '../../packages/requirements-docs/src/errors.js';
import { RequirementService } from '../../packages/requirements-docs/src/requirement-service.js';
import { createRequirementRepositories } from '../../packages/requirements-docs/src/requirement-repositories.js';
import type { PoolClient } from 'pg';
import type { RequirementContext } from '../../packages/requirements-docs/src/requirement-repositories.js';

let db: DisposableDatabase;
let tenantId: string;
let projectId: string;
let otherProjectId: string;
let otherTenantId: string;
let foreignTenantProjectId: string;
let ownerId: string;
let analystId: string;
let readerId: string;
let outsiderId: string;

async function tenant(slug: string): Promise<string> {
  return (await db.pool.query<{ id: string }>('insert into tenants (slug,name) values ($1,$1) returning id', [slug])).rows[0]!.id;
}
async function user(tenantId: string, email: string): Promise<string> {
  return (await db.pool.query<{ id: string }>('insert into users (tenant_id,email,display_name) values ($1,$2,$2) returning id', [tenantId, email])).rows[0]!.id;
}
async function project(tenantId: string, slug: string): Promise<string> {
  const workspaceId = (await db.pool.query<{ id: string }>('insert into workspaces (tenant_id,slug,name) values ($1,$2,$2) returning id', [tenantId, slug])).rows[0]!.id;
  return (await db.pool.query<{ id: string }>('insert into projects (tenant_id,workspace_id,name) values ($1,$2,$3) returning id', [tenantId, workspaceId, slug])).rows[0]!.id;
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  tenantId = await tenant(`requirements-service-${randomUUID()}`);
  otherTenantId = await tenant(`foreign-evidence-${randomUUID()}`);
  foreignTenantProjectId = await project(otherTenantId, 'foreign-project');
  ownerId = await user(tenantId, 'owner@example.test');
  analystId = await user(tenantId, 'analyst@example.test');
  readerId = await user(tenantId, 'reader@example.test');
  outsiderId = await user(tenantId, 'outsider@example.test');
  projectId = await project(tenantId, 'requirements-project');
  otherProjectId = await project(tenantId, 'other-project');
  const workspaceId = (await db.pool.query<{ workspace_id: string }>('select workspace_id from projects where id=$1', [projectId])).rows[0]!.workspace_id;
  const role = async (name: string) => (await db.pool.query<{ id: string }>('select id from roles where name = $1', [name])).rows[0]!.id;
  const unknownRoleId = (await db.pool.query<{ id: string }>("insert into roles (name,description,is_system) values ('Unknown Role', '', false) returning id")).rows[0]!.id;
  await db.pool.query('insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)', [tenantId, outsiderId, unknownRoleId, workspaceId, projectId]);
  for (const [actorId, roleName] of [[ownerId, 'Project Owner'], [analystId, 'Business Analyst'], [readerId, 'Viewer']] as const) {
    await db.pool.query('insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,$3,$4,$5)', [tenantId, actorId, await role(roleName), workspaceId, projectId]);
  }
  configureDatabase(db.appPool);
});

afterAll(async () => { await db?.cleanup(); });

const context = (actorId = ownerId) => ({ tenantId: TenantIdSchema.parse(tenantId), actorId: UserIdSchema.parse(actorId) });
const service = (audit?: { appendInTransaction: AuditService['appendInTransaction'] }) => new RequirementService({
  projects: new ProjectService(),
  repositories: createRequirementRepositories,
  evidenceReader: createEvidenceReader(),
  audit: audit ?? new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }),
});
const input = (title = '  Create requirement  '): CreateRequirementInput => ({ title, description: ' Description ' });
const key = () => `req-${randomUUID()}`;

async function evidenceChunk(projectId: string, text: string, options: { tenantId?: string; status?: string; sha256?: string; sourceProjectId?: string; versionProjectId?: string } = {}) {
  const sourceTenant = options.tenantId ?? tenantId;
  const sourceProject = options.sourceProjectId ?? projectId;
  const digest = createHash('sha256').update(text).digest('hex');
  const sourceId = (await db.pool.query<{ id: string }>(
    'insert into sources (tenant_id,project_id,file_name,content_type,sha256,byte_size,status,created_by) values ($1,$2,$3,\'text/plain\',$4,$5,$6,$7) returning id',
    [sourceTenant, sourceProject, `${randomUUID()}.txt`, digest, Buffer.byteLength(text), options.status ?? 'ready', sourceTenant === tenantId ? ownerId : await user(sourceTenant, `foreign-${randomUUID()}@example.test`)],
  )).rows[0]!.id;
  const sourceVersionId = (await db.pool.query<{ id: string }>(
    'insert into source_versions (tenant_id,source_id,project_id,version,sha256,byte_size,content_type,storage_key,parser_id,parser_version) values ($1,$2,$3,1,$4,$5,\'text/plain\',$6,\'text\',\'1\') returning id',
    [sourceTenant, sourceId, options.versionProjectId ?? sourceProject, digest, Buffer.byteLength(text), `artifact-${randomUUID()}`],
  )).rows[0]!.id;
  const chunkId = (await db.pool.query<{ id: string }>(
    'insert into source_chunks (tenant_id,source_id,source_version_id,ordinal,text,sha256,byte_start,byte_end,char_start,char_end) values ($1,$2,$3,0,$4,$5,0,$6,0,$7) returning id',
    [sourceTenant, sourceId, sourceVersionId, text, options.sha256 ?? digest, Buffer.byteLength(text), text.length],
  )).rows[0]!.id;
  return { sourceId, sourceVersionId, chunkId: chunkId as SourceChunkId, digest };
}

function deferred<T>() {
  type Resolve = [T] extends [void] ? (value?: T | PromiseLike<T>) => void : (value: T | PromiseLike<T>) => void;
  let resolve!: Resolve;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise as Resolve;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function waitForLockWait(blockerPid: number, queryPattern: string): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const waiting = await db.pool.query<{ pid: number }>(
      `select pid from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query ilike $1 and $2=any(pg_blocking_pids(pid)) limit 1`,
      [`%${queryPattern}%`, blockerPid],
    );
    if (waiting.rows[0]) return;
    const nextTick = deferred<void>();
    setImmediate(nextTick.resolve);
    await nextTick.promise;
  }
  throw new Error(`timed out observing lock wait for ${queryPattern}`);
}


async function counts() {
  const r = await service().list(ProjectIdSchema.parse(projectId), { page: 1, pageSize: 100 }, context(ownerId));
  const audit = await db.pool.query<{ count: string }>("select count(*)::text as count from audit_events where tenant_id=$1 and action='requirement.created'", [tenantId]);
  const claims = await db.pool.query<{ count: string; pending: string }>("select count(*)::text as count, count(*) filter (where completed_at is null)::text as pending from requirement_create_idempotency where tenant_id=$1", [tenantId]);
  return { total: r.pagination.totalItems, audits: Number(audit.rows[0]!.count), claims: Number(claims.rows[0]!.count), pending: Number(claims.rows[0]!.pending) };
}

describe('requirement service', () => {
  it('reads empty evidence as unlinked without invoking the provider', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('unlinked'), key(), context(ownerId));
    const base = createEvidenceReader();
    const reader = { ...base, resolveMany: async () => { throw new Error('should not resolve empty evidence'); } };
    const svc = new RequirementService({ projects: new ProjectService(), repositories: createRequirementRepositories, evidenceReader: reader, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    await expect(svc.getById(RequirementIdSchema.parse(created.requirement.id), context(ownerId))).resolves.toMatchObject({ evidenceState: 'unlinked' });
  });

  it('allows editors to create and readers to list and read', async () => {
    const svc = service();
    const createdOwner = await svc.create(ProjectIdSchema.parse(projectId), input(), key(), context(ownerId));
    const createdAnalyst = await svc.create(ProjectIdSchema.parse(projectId), input('Analyst authored'), key(), context(analystId));
    expect(createdOwner.requirement).toMatchObject({ title: 'Create requirement', description: 'Description', state: 'draft', version: 1, evidenceState: 'unlinked', evidence: [] });
    expect(createdAnalyst.requirement.createdBy).toBe(analystId);
    await expect(svc.list(ProjectIdSchema.parse(projectId), { page: 1, pageSize: 100 }, context(readerId))).resolves.toMatchObject({ data: expect.arrayContaining([expect.objectContaining({ id: createdOwner.requirement.id })]) });
    await expect(svc.getById(RequirementIdSchema.parse(createdOwner.requirement.id), context(readerId))).resolves.toMatchObject({ id: createdOwner.requirement.id });
  });

  it.each(['Product Manager', 'Platform Admin'])('allows %s to create with real project membership', async (role) => {
    const actorId = await user(tenantId, `${randomUUID()}@example.test`);
    await db.pool.query(
      'insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) select $1,$2,r.id,p.workspace_id,p.id from roles r cross join projects p where r.name=$3 and p.tenant_id=$1 and p.id=$4',
      [tenantId, actorId, role, projectId],
    );
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`${role} authored`), key(), context(actorId));
    expect(created.replayed).toBe(false);
    expect(created.requirement).toMatchObject({ projectId, createdBy: actorId, title: `${role} authored`, state: 'draft', version: 1 });
    await expect(service().getById(created.requirement.id, context(actorId))).resolves.toEqual(created.requirement);
  });

  it('scopes the same actor and idempotency key independently to two authorized projects', async () => {
    const actorId = await user(tenantId, `${randomUUID()}@example.test`);
    for (const pid of [projectId, otherProjectId]) {
      await db.pool.query(
        "insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) select $1,$2,r.id,p.workspace_id,p.id from roles r cross join projects p where r.name='Project Owner' and p.tenant_id=$1 and p.id=$3",
        [tenantId, actorId, pid],
      );
    }
    const clientKey = key();
    const first = await service().create(ProjectIdSchema.parse(projectId), input(), clientKey, context(actorId));
    const second = await service().create(ProjectIdSchema.parse(otherProjectId), input(), clientKey, context(actorId));
    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(false);
    expect(first.requirement.projectId).toBe(projectId);
    expect(second.requirement.projectId).toBe(otherProjectId);
    expect(second.requirement.id).not.toBe(first.requirement.id);
    for (const original of [first, second]) {
      await expect(service().create(original.requirement.projectId, input(), clientKey, context(actorId))).resolves.toEqual({ requirement: original.requirement, replayed: true });
    }
    const persisted = await withTenantTransaction(tenantId, async (client) => {
      const requirements = await client.query<{ count: string }>('select count(*)::text as count from requirements where tenant_id=$1 and created_by=$2', [tenantId, actorId]);
      const audits = await client.query<{ count: string }>("select count(*)::text as count from audit_events where tenant_id=$1 and actor_id=$2 and action='requirement.created'", [tenantId, actorId]);
      const claims = await client.query<{ count: string; pending: string }>("select count(*)::text as count, count(*) filter (where completed_at is null)::text as pending from requirement_create_idempotency where tenant_id=$1 and actor_id=$2 and operation='requirement.create' and idempotency_key=$3", [tenantId, actorId, clientKey]);
      return { requirements: Number(requirements.rows[0]!.count), audits: Number(audits.rows[0]!.count), claims: Number(claims.rows[0]!.count), pending: Number(claims.rows[0]!.pending) };
    });
    expect(persisted).toEqual({ requirements: 2, audits: 2, claims: 2, pending: 0 });
  });

  it('fails closed for unknown, reader-write, and revoked memberships', async () => {
    const svc = service();
    await expect(svc.create(ProjectIdSchema.parse(projectId), input(), key(), context(readerId))).rejects.toBeInstanceOf(RequirementAccessError);
    await expect(svc.create(ProjectIdSchema.parse(projectId), input(), key(), context(outsiderId))).rejects.toBeInstanceOf(RequirementNotFoundError);
    const target = (await svc.create(ProjectIdSchema.parse(projectId), input('revoke-me'), key(), context(ownerId))).requirement;
    await db.pool.query('delete from memberships where tenant_id=$1 and user_id=$2', [tenantId, ownerId]);
    await expect(svc.getById(RequirementIdSchema.parse(target.id), context(ownerId))).rejects.toBeInstanceOf(RequirementNotFoundError);
    await db.pool.query("insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,(select id from roles where name='Project Owner'),$3,$4)", [tenantId, ownerId, (await db.pool.query<{ workspace_id: string }>('select workspace_id from projects where id=$1', [projectId])).rows[0]!.workspace_id, projectId]);
  });

  it('does not disclose valid foreign project or requirement IDs', async () => {
    const svc = service();
    await expect(svc.list(ProjectIdSchema.parse(otherProjectId), { page: 1, pageSize: 20 }, context(ownerId))).rejects.toBeInstanceOf(RequirementNotFoundError);
    const foreign = await svc.create(ProjectIdSchema.parse(otherProjectId), input('foreign'), key(), context(outsiderId)).catch(async () => null);
    expect(foreign).toBeNull();
  });

  it('replays normalized create results durably and conflicts on different payloads', async () => {
    const svc = service();
    const idempotencyKey = key();
    const first = await svc.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId));
    const replay = await service().create(ProjectIdSchema.parse(projectId), input('Create requirement'), idempotencyKey, context(ownerId));
    expect(replay).toEqual({ requirement: first.requirement, replayed: true });
    await expect(service().create(ProjectIdSchema.parse(projectId), input('different'), idempotencyKey, context(ownerId))).rejects.toBeInstanceOf(RequirementIdempotencyConflictError);
    const edited = await db.pool.query("update requirements set title='Later title' where tenant_id=$1 and id=$2", [tenantId, first.requirement.id]);
    expect(edited.rowCount).toBe(1);
    await expect(service().create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId))).resolves.toEqual({ requirement: first.requirement, replayed: true });
  });

  it('isolates identical keys by actor and project and reauthorizes replay', async () => {
    const svc = service();
    const idempotencyKey = key();
    const created = await svc.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId));
    const otherActor = await svc.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(analystId));
    expect(otherActor.requirement.id).not.toBe(created.requirement.id);
    await expect(svc.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId))).resolves.toMatchObject({ replayed: true });
    await db.pool.query('delete from memberships where tenant_id=$1 and user_id=$2', [tenantId, ownerId]);
    await expect(svc.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId))).rejects.toBeInstanceOf(RequirementNotFoundError);
    await db.pool.query("insert into memberships (tenant_id,user_id,role_id,workspace_id,project_id) values ($1,$2,(select id from roles where name='Project Owner'),$3,$4)", [tenantId, ownerId, (await db.pool.query<{ workspace_id: string }>('select workspace_id from projects where id=$1', [projectId])).rows[0]!.workspace_id, projectId]);
  });

  it('rolls back requirement, claim and mutation audit when audit append fails', async () => {
    const before = await counts();
    const failing = service({ appendInTransaction: async () => { throw new Error('audit unavailable'); } });
    const idempotencyKey = key();
    await expect(failing.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId))).rejects.toThrow('audit unavailable');
    expect(await counts()).toEqual(before);
    const result = await service().create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context(ownerId));
    expect(result.replayed).toBe(false);
    expect(await counts()).toMatchObject({ audits: before.audits + 1, claims: before.claims + 1, pending: 0 });
  });

  it.each(['identical', 'conflicting', 'rollback'] as const)('serializes concurrent %s requests on the database claim', async (scenario) => {
    const before = await counts();
    const idempotencyKey = key();
    const winner = await db.appPool.connect();
    const waiter = await db.appPool.connect();
    let releaseWinner!: () => void;
    let winnerReached!: () => void;
    const release = new Promise<void>((resolve) => { releaseWinner = resolve; });
    const reached = new Promise<void>((resolve) => { winnerReached = resolve; });
    const audit = new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) });
    const pinnedRepositories = (connection: PoolClient) => (ctx: RequirementContext) => ({
      ...createRequirementRepositories(ctx),
      async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
        await connection.query('begin');
        try {
          await connection.query("select set_config('app.tenant_id',$1,true), set_config('statement_timeout','5000',true)", [ctx.tenantId]);
          const result = await work(connection);
          await connection.query('commit');
          return result;
        } catch (error) {
          await connection.query('rollback');
          throw error;
        }
      },
    });
    const make = (connection: PoolClient, sink: Pick<AuditService, 'appendInTransaction'>) => new RequirementService({ projects: new ProjectService(), repositories: pinnedRepositories(connection), evidenceReader: createEvidenceReader(), audit: sink });
    const firstService = make(winner, {
      async appendInTransaction(client, event) {
        const appended = await audit.appendInTransaction(client, event);
        winnerReached();
        await release;
        if (scenario === 'rollback') throw new Error('winner audit failure');
        return appended;
      },
    });
    const secondService = make(waiter, audit);
    let first: ReturnType<RequirementService['create']> | undefined;
    let second: ReturnType<RequirementService['create']> | undefined;
    try {
      const winnerPid = (await winner.query<{ pid: number }>('select pg_backend_pid() as pid')).rows[0]!.pid;
      const waiterPid = (await waiter.query<{ pid: number }>('select pg_backend_pid() as pid')).rows[0]!.pid;
      first = firstService.create(ProjectIdSchema.parse(projectId), input(), idempotencyKey, context());
      await reached;
      second = secondService.create(ProjectIdSchema.parse(projectId), input(scenario === 'conflicting' ? 'conflicting payload' : 'Create requirement'), idempotencyKey, context());
      const deadline = Date.now() + 3000;
      let blocked = false;
      while (Date.now() < deadline && !blocked) {
        const locks = await db.pool.query<{ blocked: boolean }>('select $1::integer = any(pg_blocking_pids($2::integer)) as blocked', [winnerPid, waiterPid]);
        blocked = locks.rows[0]!.blocked;
      }
      expect(blocked).toBe(true);
      releaseWinner();
      const results = await Promise.allSettled([first, second]);
      const firstResult = results[0]!;
      const secondResult = results[1]!;
      if (scenario === 'rollback') {
        expect(firstResult).toMatchObject({ status: 'rejected', reason: expect.objectContaining({ message: 'winner audit failure' }) });
        expect(secondResult).toMatchObject({ status: 'fulfilled', value: { replayed: false } });
      } else {
        expect(firstResult.status).toBe('fulfilled');
        if (scenario === 'conflicting') {
          expect(secondResult).toMatchObject({ status: 'rejected', reason: expect.any(RequirementIdempotencyConflictError) });
        } else {
          expect(secondResult).toMatchObject({ status: 'fulfilled', value: { replayed: true } });
          if (firstResult.status === 'fulfilled' && secondResult.status === 'fulfilled') expect(secondResult.value.requirement).toEqual(firstResult.value.requirement);
        }
      }
      expect(await counts()).toEqual({ total: before.total + 1, audits: before.audits + 1, claims: before.claims + 1, pending: 0 });
    } finally {
      releaseWinner();
      await Promise.allSettled([first, second].filter((promise) => promise !== undefined));
      winner.release();
      waiter.release();
    }
  });

  it('links same-project chunks atomically and permits an older source version', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('link-evidence'), key(), context());
    const first = await evidenceChunk(projectId, 'first source text');
    const olderVersion = await evidenceChunk(projectId, 'old source version');
    const result = await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: first.chunkId }, context());
    expect(result).toMatchObject({ version: 2, evidenceState: 'linked', evidence: [expect.objectContaining({ chunkId: first.chunkId, sourceId: first.sourceId, sourceVersionId: first.sourceVersionId, chunkSha256: first.digest })] });
    const second = await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: olderVersion.chunkId }, context());
    expect(second).toMatchObject({ version: 3, evidenceState: 'linked', evidence: expect.arrayContaining([expect.objectContaining({ chunkId: olderVersion.chunkId, sourceVersionId: olderVersion.sourceVersionId })]) });
    expect(JSON.stringify(second)).not.toContain('old source version');
  });

  it.each(['foreign-project', 'foreign-tenant', 'foreign-source-project', 'foreign-version-project', 'not-ready', 'deleted', 'corrupt-digest', 'changed-identity'] as const)('rejects %s evidence without writes', async (kind) => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`bad-citation-${kind}`), key(), context());
    let candidate = await evidenceChunk(kind === 'foreign-project' ? otherProjectId : projectId, `invalid ${kind}`, kind === 'foreign-tenant' ? { tenantId: otherTenantId, sourceProjectId: foreignTenantProjectId } : {});
    if (kind === 'not-ready') candidate = await evidenceChunk(projectId, 'pending', { status: 'processing' });
    if (kind === 'corrupt-digest') candidate = await evidenceChunk(projectId, 'corrupt', { sha256: '0'.repeat(64) });
    if (kind === 'foreign-source-project') candidate = await evidenceChunk(projectId, 'foreign source project', { sourceProjectId: otherProjectId });
    if (kind === 'foreign-version-project' || kind === 'changed-identity') candidate = await evidenceChunk(projectId, 'foreign version project', { versionProjectId: otherProjectId });
    if (kind === 'deleted') await db.pool.query('delete from sources where tenant_id=$1 and id=$2', [tenantId, candidate.sourceId]);
    const before = await db.pool.query('select version,updated_at from requirements where tenant_id=$1 and id=$2', [tenantId, created.requirement.id]);
    const auditBefore = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: candidate.chunkId }, context())).rejects.toBeInstanceOf(RequirementNotFoundError);
    const after = await db.pool.query('select version,updated_at from requirements where tenant_id=$1 and id=$2', [tenantId, created.requirement.id]);
    const auditAfter = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    expect(after.rows[0]).toEqual(before.rows[0]);
    expect(auditAfter.rows[0]!.count).toBe(auditBefore.rows[0]!.count);
    const saved = await db.pool.query<{ count: string }>('select count(*)::text count from requirement_evidence where tenant_id=$1 and requirement_id=$2', [tenantId, created.requirement.id]);
    expect(saved.rows[0]!.count).toBe('0');
  });

  it('checks duplicate and absent unlink as authorized versioned no-ops, including at cap', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('citation-noop'), key(), context());
    const first = await evidenceChunk(projectId, 'duplicate citation');
    await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: first.chunkId }, context());
    const remainder = await Promise.all(Array.from({ length: 99 }, (_, index) => evidenceChunk(projectId, `cap ${index}`)));
    await db.pool.query('update requirements set version=2 where tenant_id=$1 and id=$2', [tenantId, created.requirement.id]);
    for (const chunk of remainder) await db.pool.query('insert into requirement_evidence (tenant_id,project_id,requirement_id,source_id,source_version_id,chunk_id,chunk_sha256,linked_by) values ($1,$2,$3,$4,$5,$6,$7,$8)', [tenantId, projectId, created.requirement.id, chunk.sourceId, chunk.sourceVersionId, chunk.chunkId, chunk.digest, ownerId]);
    const beforeDuplicate = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const auditsBeforeDuplicate = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where target_id=$1', [created.requirement.id]);
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: first.chunkId }, context())).resolves.toMatchObject({ version: 2 });
    const afterDuplicate = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const auditsAfterDuplicate = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where target_id=$1', [created.requirement.id]);
    expect(afterDuplicate.rows[0]).toEqual(beforeDuplicate.rows[0]);
    expect(auditsAfterDuplicate.rows[0]!.count).toBe(auditsBeforeDuplicate.rows[0]!.count);

    await expect(service().unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), remainder[0]!.chunkId, { expectedVersion: 2 }, context())).resolves.toMatchObject({ version: 3 });
    const beforeAbsent = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const auditsBeforeAbsent = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where target_id=$1', [created.requirement.id]);
    await expect(service().unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), remainder[0]!.chunkId, { expectedVersion: 3 }, context())).resolves.toMatchObject({ version: 3 });
    const afterAbsent = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const auditsAfterAbsent = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where target_id=$1', [created.requirement.id]);
    expect(afterAbsent.rows[0]).toEqual(beforeAbsent.rows[0]);
    expect(auditsAfterAbsent.rows[0]!.count).toBe(auditsBeforeAbsent.rows[0]!.count);

    await expect(service().unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), remainder[0]!.chunkId, { expectedVersion: 2 }, context())).rejects.toBeInstanceOf(RequirementVersionConflictError);
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: first.chunkId }, context())).rejects.toBeInstanceOf(RequirementVersionConflictError);
  });

  it('serializes duplicate concurrent links into one citation and one version change', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('duplicate-race'), key(), context());
    const chunk = await evidenceChunk(projectId, 'duplicate race text');
    const results = await Promise.allSettled([
      service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context()),
      service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context()),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected' && result.reason instanceof RequirementVersionConflictError)).toHaveLength(1);
    const saved = await db.pool.query<{ citations: string; events: string }>(
      'select (select count(*)::text from requirement_evidence where requirement_id=$1) citations,(select count(*)::text from audit_events where target_id=$1::text and action=\'requirement.evidence_linked\') events',
      [created.requirement.id],
    );
    expect(saved.rows[0]).toEqual({ citations: '1', events: '1' });
  });

  it('serializes distinct links at the citation limit and rejects the 101st', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('citation-cap-race'), key(), context());
    const seeded = await Promise.all(Array.from({ length: 99 }, (_, index) => evidenceChunk(projectId, `seeded cap ${index}`)));
    for (const item of seeded) await db.pool.query(
      'insert into requirement_evidence (tenant_id,project_id,requirement_id,source_id,source_version_id,chunk_id,chunk_sha256,linked_by) values ($1,$2,$3,$4,$5,$6,$7,$8)',
      [tenantId, projectId, created.requirement.id, item.sourceId, item.sourceVersionId, item.chunkId, item.digest, ownerId],
    );
    const contenders = await Promise.all([evidenceChunk(projectId, 'competing cap one'), evidenceChunk(projectId, 'competing cap two')]);
    const results = await Promise.allSettled(contenders.map((item) => service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: item.chunkId }, context())));
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected' && result.reason instanceof RequirementVersionConflictError)).toHaveLength(1);
    const detail = await service().getById(RequirementIdSchema.parse(created.requirement.id), context());
    expect(detail.version).toBe(2);
    expect(detail.evidence).toHaveLength(100);
    const loser = contenders.find((item) => !detail.evidence.some((saved) => saved.chunkId === item.chunkId))!;
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: loser.chunkId }, context())).rejects.toBeInstanceOf(RequirementEvidenceLimitError);
  });

  it('rejects archived evidence mutations and unauthorized writers', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('citation-auth'), key(), context());
    const chunk = await evidenceChunk(projectId, 'auth citation');
    await db.pool.query("update requirements set state='archived',version=2 where tenant_id=$1 and id=$2", [tenantId, created.requirement.id]);
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: chunk.chunkId }, context())).rejects.toBeInstanceOf(RequirementTransitionError);
    await expect(service().unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), chunk.chunkId, { expectedVersion: 2 }, context(readerId))).rejects.toBeInstanceOf(RequirementAccessError);
  });

  it('deterministically serializes link-first ahead of source deletion', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('ordered-link-first'), key(), context());
    const chunk = await evidenceChunk(projectId, 'ordered link first content');
    const storage = new InMemoryArtifactStorage();
    const storageKey = (await db.pool.query<{ storage_key: string }>('select storage_key from source_versions where tenant_id=$1 and id=$2', [tenantId, chunk.sourceVersionId])).rows[0]!.storage_key;
    await storage.put({ tenantId, key: storageKey, contentType: 'text/plain', body: Buffer.from('ordered link first content') });
    const lockHeld = deferred<{ pid: number }>();
    const continueLink = deferred<void>();
    const reader = createEvidenceReader();
    const controlledReader = {
      ...reader,
      lockForCitation: async (client: PoolClient, scope: Parameters<typeof reader.lockForCitation>[1], chunkId: SourceChunkId) => {
        const candidate = await reader.lockForCitation(client, scope, chunkId);
        const result = await client.query<{ pid: number }>('select pg_backend_pid()::int pid');
        lockHeld.resolve(result.rows[0]!);
        await continueLink.promise;
        return candidate;
      },
    };
    const svc = new RequirementService({ projects: new ProjectService(), repositories: createRequirementRepositories, evidenceReader: controlledReader, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    let link: ReturnType<typeof svc.linkEvidence> | undefined;
    let deletion: Promise<void> | undefined;
    try {
      link = svc.linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context());
      const holder = await lockHeld.promise;
      deletion = new SourceDeletionService({ storage, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) }).delete(chunk.sourceId, context());
      await waitForLockWait(holder.pid, 'for update of s');
      continueLink.resolve();
      await link;
      await deletion;
      const detail = await service().getById(RequirementIdSchema.parse(created.requirement.id), context());
      expect(detail).toMatchObject({ version: 2, evidenceState: 'unavailable', evidence: [expect.objectContaining({ chunkId: chunk.chunkId, sourceId: chunk.sourceId, sourceVersionId: chunk.sourceVersionId, chunkSha256: chunk.digest })] });
    } finally {
      continueLink.resolve();
      await Promise.allSettled([link, deletion].filter((work) => work !== undefined));
    }
  });

  it('deterministically serializes source deletion ahead of link', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('ordered-delete-first'), key(), context());
    const chunk = await evidenceChunk(projectId, 'ordered delete first content');
    const deletionLockHeld = deferred<{ pid: number }>();
    const continueDeletion = deferred<void>();
    const storage = new InMemoryArtifactStorage();
    const storageKey = (await db.pool.query<{ storage_key: string }>('select storage_key from source_versions where tenant_id=$1 and id=$2', [tenantId, chunk.sourceVersionId])).rows[0]!.storage_key;
    await storage.put({ tenantId, key: storageKey, contentType: 'text/plain', body: Buffer.from('ordered delete first content') });
    const deletion = new SourceDeletionService({
      storage,
      audit: {
        appendInTransaction: async (client, event) => {
          const result = await client.query<{ pid: number }>('select pg_backend_pid()::int pid');
          deletionLockHeld.resolve(result.rows[0]!);
          await continueDeletion.promise;
          return new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }).appendInTransaction(client, event);
        },
      },
    });
    let removing: Promise<void> | undefined;
    let linking: Promise<Awaited<ReturnType<RequirementService['linkEvidence']>>> | undefined;
    try {
      removing = deletion.delete(chunk.sourceId, context());
      const holder = await deletionLockHeld.promise;
      linking = service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context());
      await waitForLockWait(holder.pid, 'for share of s');
      continueDeletion.resolve();
      await removing;
      await expect(linking).rejects.toBeInstanceOf(RequirementNotFoundError);
      const state = await db.pool.query<{ version: number; citations: string; events: string }>(
        'select r.version,(select count(*)::text from requirement_evidence e where e.requirement_id=r.id) citations,(select count(*)::text from audit_events a where a.target_id=r.id::text) events from requirements r where r.id=$1',
        [created.requirement.id],
      );
      expect(state.rows[0]).toEqual({ version: 1, citations: '0', events: '1' });
    } finally {
      continueDeletion.resolve();
      await Promise.allSettled([removing, linking].filter((work) => work !== undefined));
    }
  });

  it('reports mixed references as unavailable when one source is deleted', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('mixed-evidence'), key(), context());
    const retained = await evidenceChunk(projectId, 'retained evidence');
    const removed = await evidenceChunk(projectId, 'deleted evidence');
    await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: retained.chunkId }, context());
    await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 2, chunkId: removed.chunkId }, context());
    await new SourceDeletionService({ storage: new InMemoryArtifactStorage(), audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) }).delete(removed.sourceId, context());
    const detail = await service().getById(RequirementIdSchema.parse(created.requirement.id), context());
    expect(detail).toMatchObject({ version: 3, evidenceState: 'unavailable' });
    expect(detail.evidence.map((item) => item.chunkId)).toEqual([retained.chunkId, removed.chunkId]);
  });

  it('rejects a link when source deletion has already committed', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('deleted-before-link'), key(), context());
    const chunk = await evidenceChunk(projectId, 'deleted before link');
    const deletion = new SourceDeletionService({ storage: new InMemoryArtifactStorage(), audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    await deletion.delete(chunk.sourceId, context());
    await expect(service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context())).rejects.toBeInstanceOf(RequirementNotFoundError);
    const after = await db.pool.query<{ version: number; citations: string; events: string }>(
      'select r.version,(select count(*)::text from requirement_evidence e where e.requirement_id=r.id) citations,(select count(*)::text from audit_events a where a.target_id=r.id::text) events from requirements r where r.id=$1',
      [created.requirement.id],
    );
    expect(after.rows[0]).toEqual({ version: 1, citations: '0', events: '1' });
  });

  it('preserves citation identity through deletion and never retargets a re-upload', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('deletion-provenance'), key(), context());
    const chunk = await evidenceChunk(projectId, 'deletion provenance source');
    await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context());
    const storage = new InMemoryArtifactStorage();
    await storage.put({ tenantId, key: 'deletion-provenance', contentType: 'text/plain', body: Buffer.from('deletion provenance source') });
    await db.pool.query('update source_versions set storage_key=$3 where tenant_id=$1 and id=$2', [tenantId, chunk.sourceVersionId, 'deletion-provenance']);
    const deletion = new SourceDeletionService({ storage, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    await deletion.delete(chunk.sourceId, context());
    const unavailable = await service().getById(RequirementIdSchema.parse(created.requirement.id), context());
    expect(unavailable).toMatchObject({ version: 2, evidenceState: 'unavailable', evidence: [expect.objectContaining({ chunkId: chunk.chunkId, sourceId: chunk.sourceId, sourceVersionId: chunk.sourceVersionId, chunkSha256: chunk.digest })] });
    const replacement = await evidenceChunk(projectId, 're-uploaded identical content');
    expect(replacement.chunkId).not.toBe(chunk.chunkId);
    expect((await service().getById(RequirementIdSchema.parse(created.requirement.id), context())).evidenceState).toBe('unavailable');
    const removed = await service().unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), chunk.chunkId, { expectedVersion: 2 }, context());
    expect(removed).toMatchObject({ version: 3, evidenceState: 'unlinked', evidence: [] });
  });

  it('rolls citation rows and version back when citation auditing fails', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('citation-audit-rollback'), key(), context());
    const chunk = await evidenceChunk(projectId, 'audit rollback text');
    const fail = service({ appendInTransaction: async () => { throw new Error('evidence audit unavailable'); } });
    await expect(fail.linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context())).rejects.toThrow('evidence audit unavailable');
    const state = await db.pool.query<{ version: number; total: string }>('select r.version,(select count(*)::text from requirement_evidence e where e.requirement_id=r.id) total from requirements r where r.id=$1', [created.requirement.id]);
    expect(state.rows[0]).toEqual({ version: 1, total: '0' });
  });

  it('rolls citation removal and version back when unlink auditing fails', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('unlink-audit-rollback'), key(), context());
    const chunk = await evidenceChunk(projectId, 'unlink audit text');
    await service().linkEvidence(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, chunkId: chunk.chunkId }, context());
    const fail = service({ appendInTransaction: async () => { throw new Error('unlink audit unavailable'); } });
    await expect(fail.unlinkEvidence(RequirementIdSchema.parse(created.requirement.id), chunk.chunkId, { expectedVersion: 2 }, context())).rejects.toThrow('unlink audit unavailable');
    const state = await db.pool.query<{ version: number; total: string }>('select r.version,(select count(*)::text from requirement_evidence e where e.requirement_id=r.id) total from requirements r where r.id=$1', [created.requirement.id]);
    expect(state.rows[0]).toEqual({ version: 2, total: '1' });
  });

  it('resolves all saved evidence identities and digests without exposing source content', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('evidence-state'), key(), context(ownerId));
    const sourceId = (await db.pool.query<{ id: string }>(
      "insert into sources (tenant_id,project_id,file_name,content_type,sha256,byte_size,status,created_by) values ($1,$2,'evidence.txt','text/plain',$3,20,'ready',$4) returning id",
      [tenantId, projectId, createHash('sha256').update('artifact-key').digest('hex'), ownerId],
    )).rows[0]!.id;
    const versionId = (await db.pool.query<{ id: string }>(
      "insert into source_versions (tenant_id,source_id,project_id,version,sha256,byte_size,content_type,storage_key,parser_id,parser_version) values ($1,$2,$3,1,$4,20,'text/plain','secret-storage-key','text','1') returning id",
      [tenantId, sourceId, projectId, createHash('sha256').update('artifact-key').digest('hex')],
    )).rows[0]!.id;
    let ordinal = 0;
    const insertChunk = async (text: string) => {
      const sha256 = createHash('sha256').update(text).digest('hex');
      const chunkId = (await db.pool.query<{ id: string }>(
        'insert into source_chunks (tenant_id,source_id,source_version_id,ordinal,text,sha256,byte_start,byte_end,char_start,char_end) values ($1,$2,$3,$4,$5,$6,0,10,0,10) returning id',
        [tenantId, sourceId, versionId, ordinal++, text, sha256],
      )).rows[0]!.id;
      await db.pool.query(
        'insert into requirement_evidence (tenant_id,project_id,requirement_id,source_id,source_version_id,chunk_id,chunk_sha256,linked_by) values ($1,$2,$3,$4,$5,$6,$7,$8)',
        [tenantId, projectId, created.requirement.id, sourceId, versionId, chunkId, sha256, ownerId],
      );
      return chunkId;
    };
    const validChunkId = await insertChunk('source content secret one');
    const unavailableChunkId = await insertChunk('source content secret two');
    const base = createEvidenceReader();
    const resolvingOne = {
      ...base,
      resolveMany: async (...args: Parameters<typeof base.resolveMany>) => {
        const resolved = await base.resolveMany(...args);
        return new Map([...resolved].filter(([chunkId]) => chunkId !== unavailableChunkId));
      },
    };
    const partiallyUnavailable = new RequirementService({ projects: new ProjectService(), repositories: createRequirementRepositories, evidenceReader: resolvingOne, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    const result = await partiallyUnavailable.getById(RequirementIdSchema.parse(created.requirement.id), context(ownerId));
    expect(result.evidenceState).toBe('unavailable');
    expect(result.evidence.map((entry) => entry.chunkId)).toEqual(expect.arrayContaining([validChunkId, unavailableChunkId]));
    expect(JSON.stringify(result)).not.toContain('source content secret');
    expect(JSON.stringify(result)).not.toContain('secret-storage-key');
    const failingReader = { ...base, resolveMany: async () => { throw new Error('provider unavailable'); } };
    const failing = new RequirementService({ projects: new ProjectService(), repositories: createRequirementRepositories, evidenceReader: failingReader, audit: new AuditService({ runInTenant: (tid, work) => withTenantTransaction(tid, work) }) });
    await expect(failing.getById(RequirementIdSchema.parse(created.requirement.id), context(ownerId))).rejects.toThrow('provider unavailable');
  });

  const update = (id: string, patch: Partial<Omit<UpdateRequirementInput, 'expectedVersion'>>, expectedVersion = 1) =>
    service().update(RequirementIdSchema.parse(id), { expectedVersion, ...patch }, context(ownerId));

  it.each([
    ['draft', 'active'], ['draft', 'archived'], ['active', 'draft'], ['active', 'archived'], ['archived', 'draft'],
  ] as const)('allows lifecycle transition %s to %s', async (from, to) => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`transition-${from}-${to}`), key(), context(ownerId));
    if (from !== 'draft') await db.pool.query('update requirements set state=$3,version=2 where tenant_id=$1 and id=$2', [tenantId, created.requirement.id, from]);
    const version = from === 'draft' ? 1 : 2;
    expect(await update(created.requirement.id, { state: to }, version)).toMatchObject({ state: to, version: version + 1 });
  });

  it.each(['draft', 'active', 'archived'] as const)('keeps equal %s state PATCH a true no-op', async (state) => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`noop-${state}`), key(), context(ownerId));
    if (state !== 'draft') await db.pool.query('update requirements set state=$3,version=2 where tenant_id=$1 and id=$2', [tenantId, created.requirement.id, state]);
    const before = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const audits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    const version = state === 'draft' ? 1 : 2;
    expect(await update(created.requirement.id, { state }, version)).toMatchObject({ state, version });
    const after = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const afterAudits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    expect(after.rows[0]).toEqual(before.rows[0]);
    expect(afterAudits.rows[0]!.count).toBe(audits.rows[0]!.count);
  });

  it('keeps equal-field PATCH a no-op and checks stale versions first', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('equal-field'), key(), context(ownerId));
    const before = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const audits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    await expect(update(created.requirement.id, { title: 'equal-field', description: 'Description' })).resolves.toMatchObject({ version: 1, title: 'equal-field' });
    const after = await db.pool.query('select version,updated_at from requirements where id=$1', [created.requirement.id]);
    const afterAudits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    expect(after.rows[0]).toEqual(before.rows[0]);
    expect(afterAudits.rows[0]!.count).toBe(audits.rows[0]!.count);
    await expect(update(created.requirement.id, { title: 'Create requirement' }, 2)).rejects.toBeInstanceOf(RequirementVersionConflictError);
  });

  it('rejects stale no-op patches and archived field/combined changes', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('stale-noop'), key(), context(ownerId));
    await db.pool.query("update requirements set state='archived',version=2 where tenant_id=$1 and id=$2", [tenantId, created.requirement.id]);
    await expect(update(created.requirement.id, { title: 'Create requirement' }, 1)).rejects.toBeInstanceOf(RequirementVersionConflictError);
    await expect(update(created.requirement.id, { title: 'new title' }, 2)).rejects.toBeInstanceOf(RequirementTransitionError);
    await expect(update(created.requirement.id, { state: 'active' }, 2)).rejects.toBeInstanceOf(RequirementTransitionError);
    await expect(update(created.requirement.id, { title: 'new title', state: 'draft' }, 2)).rejects.toBeInstanceOf(RequirementTransitionError);
    await expect(update(created.requirement.id, { title: 'new title', state: 'draft' }, 1)).rejects.toBeInstanceOf(RequirementVersionConflictError);
  });

  it('allows restore-only draft and rejects restore with fields', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('restore-only'), key(), context(ownerId));
    await db.pool.query("update requirements set state='archived',version=2 where tenant_id=$1 and id=$2", [tenantId, created.requirement.id]);
    await expect(update(created.requirement.id, { title: 'changed', state: 'draft' }, 2)).rejects.toBeInstanceOf(RequirementTransitionError);
    await expect(update(created.requirement.id, { state: 'draft' }, 2)).resolves.toMatchObject({ state: 'draft', version: 3 });
  });

  it('increments combined field/state edits once and keeps metadata private', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('before-title'), key(), context(ownerId));
    const result = await update(created.requirement.id, { title: 'secret title', description: 'secret description', state: 'active' });
    expect(result).toMatchObject({ title: 'secret title', description: 'secret description', state: 'active', version: 2 });
    const audits = await db.pool.query<{ action: string; metadata: unknown }>("select action,metadata from audit_events where tenant_id=$1 and target_id=$2 and action in ('requirement.updated','requirement.state_changed') order by action", [tenantId, created.requirement.id]);
    expect(audits.rows).toHaveLength(2);
    expect(audits.rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ action: 'requirement.updated', metadata: expect.objectContaining({ requirementId: created.requirement.id, projectId, oldVersion: 1, newVersion: 2, changedFields: ['title', 'description'] }) }),
      expect.objectContaining({ action: 'requirement.state_changed', metadata: expect.objectContaining({ requirementId: created.requirement.id, projectId, oldState: 'draft', newState: 'active', oldVersion: 1, newVersion: 2 }) }),
    ]));
    expect(JSON.stringify(audits.rows)).not.toContain('secret title');
    expect(JSON.stringify(audits.rows)).not.toContain('secret description');
  });

  it.each([
    ['field', { title: 'field only' }, ['requirement.updated']],
    ['state', { state: 'active' }, ['requirement.state_changed']],
  ] as const)('records only the relevant audit action for %s-only changes', async (kind, patch, expectedActions) => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`audit-${kind}-only`), key(), context(ownerId));
    await update(created.requirement.id, patch);
    const { rows } = await db.pool.query<{ action: string }>("select action from audit_events where tenant_id=$1 and target_id=$2 and action in ('requirement.updated','requirement.state_changed')", [tenantId, created.requirement.id]);
    expect(rows.map((row) => row.action)).toEqual(expectedActions);
  });

  it.each([
    ['field', { title: 'changed title' }], ['state', { state: 'active' }], ['combined', { title: 'changed title', state: 'active' }],
  ] as const)('rolls back %s edit when audit fails', async (kind, patch) => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input(`rollback-${kind}`), key(), context(ownerId));
    const before = await db.pool.query('select version,title,state,updated_at from requirements where tenant_id=$1 and id=$2', [tenantId, created.requirement.id]);
    const beforeAudits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    const failing = service({ appendInTransaction: async () => { throw new Error('edit audit failure'); } });
    await expect(failing.update(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, ...patch }, context(ownerId))).rejects.toThrow('edit audit failure');
    const after = await db.pool.query('select version,title,state,updated_at from requirements where tenant_id=$1 and id=$2', [tenantId, created.requirement.id]);
    const afterAudits = await db.pool.query<{ count: string }>('select count(*)::text count from audit_events where tenant_id=$1 and target_id=$2', [tenantId, created.requirement.id]);
    expect(after.rows[0]).toEqual(before.rows[0]);
    expect(afterAudits.rows[0]!.count).toBe(beforeAudits.rows[0]!.count);
  });

  it('serializes concurrent version-one edits to a single winner', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('concurrent-edit'), key(), context(ownerId));
    const results = await Promise.allSettled([update(created.requirement.id, { title: 'winner one' }), update(created.requirement.id, { title: 'winner two' })]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected' && result.reason instanceof RequirementVersionConflictError)).toHaveLength(1);
    const final = await service().getById(RequirementIdSchema.parse(created.requirement.id), context(ownerId));
    expect(['winner one', 'winner two']).toContain(final.title);
    expect(final.version).toBe(2);
  });

  it('rejects write authorization before attempting an update', async () => {
    const created = await service().create(ProjectIdSchema.parse(projectId), input('reader-cannot-edit'), key(), context(ownerId));
    await expect(service().update(RequirementIdSchema.parse(created.requirement.id), { expectedVersion: 1, title: 'blocked' }, context(readerId))).rejects.toBeInstanceOf(RequirementAccessError);
  });
  it('returns deterministic list pagination and state filtering', async () => {
    const svc = service();
    const a = await svc.create(ProjectIdSchema.parse(projectId), input('list-a'), key(), context(ownerId));
    const b = await svc.create(ProjectIdSchema.parse(projectId), input('list-b'), key(), context(ownerId));
    await db.pool.query("update requirements set state='active' where tenant_id=$1 and id=$2", [tenantId, b.requirement.id]);
    const firstPage = await svc.list(ProjectIdSchema.parse(projectId), { page: 1, pageSize: 1 }, context(readerId));
    expect(firstPage.pagination).toMatchObject({ page: 1, pageSize: 1, totalItems: expect.any(Number), totalPages: firstPage.pagination.totalItems });
    expect(firstPage.data).toHaveLength(1);
    const active = await svc.list(ProjectIdSchema.parse(projectId), { page: 1, pageSize: 20, state: 'active' }, context(readerId));
    expect(active.data.map((row) => row.id)).toContain(b.requirement.id);
    expect(active.data.map((row) => row.id)).not.toContain(a.requirement.id);
  });
});
