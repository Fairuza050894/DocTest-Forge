import { describe, expect, it, vi } from 'vitest';
import {
  AuditEventIdSchema,
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type AuditEventRecord,
} from '../../packages/contracts/src/index.js';
import type { ScopedRepositories } from '../../packages/database/src/scoped-repositories.js';
import type { MembershipGrant } from '../../packages/tenant-project/src/membership-service.js';
import { AuditController } from '../../apps/api/src/audit/audit.controller.js';
import { ForbiddenError } from '../../apps/api/src/common/error-filter.js';
import { linkChain } from '../../packages/audit/src/hash-chain.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');

const event: AuditEventRecord = {
  id: AuditEventIdSchema.parse('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  tenantId,
  workspaceId,
  projectId,
  actorId: userId,
  action: 'project.created',
  targetType: 'project',
  targetId: projectId,
  occurredAt: '2026-12-21T00:00:00.000Z',
  requestId: 'request-1',
  metadata: {},
  sequence: 1,
  previousHash: null,
  eventHash: 'f'.repeat(64),
};

const context = {
  session: {
    id: `sess_${tenantId}_66666666-6666-4666-8666-666666666666`,
    tenantId,
    userId,
    user: { id: userId, tenantId, email: 'a@example.test', displayName: 'A' },
    roles: ['Auditor'],
    workspaceIds: [],
    expiresAt: '2026-12-21T01:00:00.000Z',
  },
  csrfToken: 't'.repeat(40),
};

function controller(grants: MembershipGrant[], chain: AuditEventRecord[] = [event]) {
  const list = vi.fn(async (input: { page: number; pageSize: number }) => {
    const start = (input.page - 1) * input.pageSize;
    return {
      data: chain.slice(start, start + input.pageSize),
      pagination: {
        page: input.page,
        pageSize: input.pageSize,
        totalItems: chain.length,
        totalPages: Math.ceil(chain.length / input.pageSize),
      },
    };
  });
  const repositories = vi.fn(
    () => ({ auditRecords: { list } }) as unknown as Pick<ScopedRepositories, 'auditRecords'>,
  );
  return {
    controller: new AuditController({
      memberships: { listForUser: async () => grants },
      repositories,
      now: () => new Date('2026-12-21T00:00:00.000Z'),
    }),
    list,
    repositories,
  };
}

describe('auditor read boundary', () => {
  it('allows an Auditor tenant-wide membership and returns verification', async () => {
    const { controller: auditController, repositories } = controller([
      { role: 'Auditor', workspaceId: null, projectId: null },
    ]);
    const response = await auditController.list({ page: '1', pageSize: '20' }, context, true);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: [event],
      verification: { valid: false, reason: 'HASH_MISMATCH' },
    });
    expect(repositories).toHaveBeenCalledWith({ tenantId, actorId: userId });
  });

  it('denies a Viewer and validates pagination before authorization', async () => {
    const { controller: auditController } = controller([
      { role: 'Viewer', workspaceId: null, projectId: null },
    ]);
    await expect(auditController.list({}, context, false)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(auditController.list({ page: 'zero' }, context, false)).rejects.toMatchObject({
      status: 422,
    });
  });

  it('requires audit:verify for verification, not just read', async () => {
    const { controller: auditController } = controller([
      { role: 'Project Owner', workspaceId: null, projectId: null },
    ]);
    await expect(auditController.list({}, context, false)).resolves.toMatchObject({ status: 200 });
    await expect(auditController.list({}, context, true)).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe('whole-chain verification', () => {
  const input = (overrides: Partial<Omit<AuditEventRecord, 'sequence' | 'previousHash' | 'eventHash'>> = {}) => ({
    id: AuditEventIdSchema.parse('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
    tenantId,
    workspaceId,
    projectId,
    actorId: userId,
    action: 'project.created',
    targetType: 'project',
    targetId: projectId,
    occurredAt: '2026-12-21T00:00:00.000Z',
    requestId: 'request-1',
    metadata: {},
    ...overrides,
  });

  const auditor = [{ role: 'Auditor', workspaceId: null, projectId: null }];

  it('verifies a multi-page chain and reports the last checked event', async () => {
    const chain = linkChain([input(), input({ requestId: 'request-2' }), input({ requestId: 'request-3' })]);
    const { controller: auditController } = controller(auditor, chain);
    const response = await auditController.list({}, context, true);
    expect(response.body).toMatchObject({ verification: { valid: true, checkedEvents: 3 } });
  });

  it('detects tampering on a page the caller did not request', async () => {
    const chain = linkChain([input(), input({ requestId: 'request-2' }), input({ requestId: 'request-3' })]);
    const tampered = chain.map((record, index) =>
      index === 2 ? { ...record, action: 'project.deleted' } : record,
    );
    const { controller: auditController } = controller(auditor, tampered);
    const response = await auditController.list({ page: '1', pageSize: '2' }, context, true);
    expect(response.body).toMatchObject({
      verification: { valid: false, reason: 'HASH_MISMATCH', checkedEvents: 2 },
    });
  });

  it('detects a removed event across page boundaries', async () => {
    const chain = linkChain([input(), input({ requestId: 'request-2' }), input({ requestId: 'request-3' })]);
    const { controller: auditController } = controller(
      auditor,
      chain.filter((_, index) => index !== 1),
    );
    const response = await auditController.list({}, context, true);
    expect(response.body).toMatchObject({
      verification: { valid: false, reason: 'OUT_OF_ORDER' },
    });
  });
});
