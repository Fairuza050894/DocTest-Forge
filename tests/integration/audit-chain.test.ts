import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  TenantIdSchema,
  UserIdSchema,
  type AuditEventInput,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import { AuditService } from '../../packages/audit/src/audit-service.js';
import { AuditVerifier } from '../../packages/audit/src/audit-verifier.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  userId: string;
  workspaceId: string;
  projectId: string;
}

let db: DisposableDatabase;
let fx: Fixture;
let service: AuditService;

async function seed(): Promise<Fixture> {
  const tenant = async (slug: string) =>
    (
      await db.pool.query<{ id: string }>(
        `insert into tenants (slug, name) values ($1, $1) returning id`,
        [slug],
      )
    ).rows[0]!.id;
  const tenantId = await tenant('audit-a');
  const otherTenantId = await tenant('audit-b');
  const userId = (
    await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, 'audit@example.test', 'Audit') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const workspaceId = (
    await db.pool.query<{ id: string }>(
      `insert into workspaces (tenant_id, slug, name) values ($1, 'main', 'Main') returning id`,
      [tenantId],
    )
  ).rows[0]!.id;
  const projectId = (
    await db.pool.query<{ id: string }>(
      `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'Audited') returning id`,
      [tenantId, workspaceId],
    )
  ).rows[0]!.id;
  return { tenantId, otherTenantId, userId, workspaceId, projectId };
}

function event(overrides: Partial<AuditEventInput> = {}): AuditEventInput {
  return {
    tenantId: TenantIdSchema.parse(fx.tenantId),
    workspaceId: fx.workspaceId as AuditEventInput['workspaceId'],
    projectId: fx.projectId as AuditEventInput['projectId'],
    actorId: UserIdSchema.parse(fx.userId),
    action: 'project.created',
    targetType: 'project',
    targetId: fx.projectId,
    occurredAt: '2026-12-21T00:00:00.000Z',
    requestId: 'request-1',
    metadata: { name: 'Audited' },
    ...overrides,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seed();
  configureDatabase(db.appPool);
  service = new AuditService({ runInTenant: withTenantTransaction });
});

afterAll(async () => {
  await db?.cleanup();
});

describe('audit append against real PostgreSQL', () => {
  it('assigns one sequence and predecessor under concurrent appends', async () => {
    await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        service.append(event({ requestId: `concurrent-${index}` })),
      ),
    );
    const { rows } = await db.pool.query<{ sequence: string; previous_hash: string | null; event_hash: string }>(
      `select sequence, previous_hash, event_hash from audit_events
       where tenant_id = $1 order by sequence`,
      [fx.tenantId],
    );
    expect(rows).toHaveLength(12);
    expect(rows.map((row) => Number(row.sequence))).toEqual(
      Array.from({ length: 12 }, (_, index) => index + 1),
    );
    expect(rows[0]!.previous_hash).toBeNull();
    for (let index = 1; index < rows.length; index += 1) {
      expect(rows[index]!.previous_hash).toBe(rows[index - 1]!.event_hash);
    }
  });

  it('verifies the persisted chain and isolates tenants', async () => {
    const otherUserId = (
      await db.pool.query<{ id: string }>(
        `insert into users (tenant_id, email, display_name) values ($1, 'other@example.test', 'Other') returning id`,
        [fx.otherTenantId],
      )
    ).rows[0]!.id;
    await service.append(
      event({
        tenantId: TenantIdSchema.parse(fx.otherTenantId),
        workspaceId: undefined,
        projectId: undefined,
        actorId: UserIdSchema.parse(otherUserId),
        requestId: 'other-tenant',
      }),
    );
    const own = await db.pool.query(
      `select id, tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
              target_id, occurred_at, request_id, metadata, previous_hash, event_hash
       from audit_events where tenant_id = $1 order by sequence`,
      [fx.tenantId],
    );
    const records = own.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      workspaceId: row.workspace_id ?? undefined,
      projectId: row.project_id ?? undefined,
      actorId: row.actor_id,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      occurredAt: new Date(row.occurred_at).toISOString(),
      requestId: row.request_id,
      metadata: row.metadata,
      sequence: Number(row.sequence),
      previousHash: row.previous_hash,
      eventHash: row.event_hash,
    }));
    expect(new AuditVerifier().verify(records)).toEqual({ valid: true, checkedEvents: 12 });
    const other = await db.pool.query<{ sequence: string; previous_hash: string | null }>(
      `select sequence, previous_hash from audit_events where tenant_id = $1`,
      [fx.otherTenantId],
    );
    expect(other.rows).toEqual([{ sequence: '1', previous_hash: null }]);
  });

  it('keeps audit rows append-only for the request role', async () => {
    await expect(
      db.appPool.query(`update audit_events set action = 'tampered' where tenant_id = $1`, [fx.tenantId]),
    ).rejects.toThrow(/permission denied/i);
    await expect(
      db.appPool.query(`delete from audit_events where tenant_id = $1`, [fx.tenantId]),
    ).rejects.toThrow(/permission denied/i);
  });
});
