import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '@doctest-forge/contracts';
import { ClaimMapper, MappedIdentitySchema, mapClaims } from './claim-mapper.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const otherTenantId = TenantIdSchema.parse('22222222-2222-4222-8222-222222222222');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const projectId = ProjectIdSchema.parse('55555555-5555-4555-8555-555555555555');

const verified: VerifiedIdentity = {
  subject: 'alice-sub',
  email: 'alice@example.test',
  displayName: 'Alice',
  tenantHints: [tenantId],
  assurance: 'MFA',
};

function fakeRunInTenant(rows: {
  user?: Record<string, unknown>;
  memberships?: Record<string, unknown>[];
}) {
  const calls: { tenantId: string; sql: string; params: unknown[] | undefined }[] = [];
  const clientFor = (scopedTenantId: string) =>
    ({
      query: vi.fn(async (sql: string, params?: unknown[]) => {
        calls.push({ tenantId: scopedTenantId, sql, params });
        if (/from users/i.test(sql)) {
          const matches = scopedTenantId === tenantId && rows.user;
          return { rows: matches ? [rows.user] : [], rowCount: matches ? 1 : 0 };
        }
        if (/from memberships/i.test(sql)) {
          const matches = scopedTenantId === tenantId;
          return {
            rows: matches ? (rows.memberships ?? []) : [],
            rowCount: matches ? (rows.memberships?.length ?? 0) : 0,
          };
        }
        return { rows: [], rowCount: 0 };
      }),
    }) as unknown as PoolClient;
  return {
    calls,
    runInTenant: async <T>(scopedTenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> => {
      calls.push({ tenantId: scopedTenantId, sql: '<transaction>', params: undefined });
      return work(clientFor(scopedTenantId));
    },
  };
}

const userRow = {
  id: userId,
  tenant_id: tenantId,
  email: 'alice@example.test',
  display_name: 'Alice',
  tenant_slug: 'alpha',
  tenant_name: 'Alpha Corp',
};

const membershipRows = [
  {
    id: 'membership-1',
    role_id: 'role-viewer',
    role_name: 'Viewer',
    workspace_id: workspaceId,
    project_id: null,
  },
  {
    id: 'membership-2',
    role_id: 'role-admin',
    role_name: 'Platform Admin',
    workspace_id: null,
    project_id: null,
  },
];

describe('claim mapping', () => {
  it('resolves tenant, user, and memberships from the database and ignores client tenant/project/role claims', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({ runInTenant: fake.runInTenant });
    const input = {
      ...verified,
      tenantId: otherTenantId,
      projectId,
      roles: ['Platform Admin'],
      workspaceIds: [workspaceId],
    } as unknown as VerifiedIdentity;
    const mapped = await mapper.resolve(input);
    expect(mapped.tenant).toEqual({ id: tenantId, slug: 'alpha', name: 'Alpha Corp' });
    expect(mapped.user).toEqual({
      id: userId,
      tenantId,
      email: 'alice@example.test',
      displayName: 'Alice',
    });
    expect(mapped.memberships).toEqual([
      {
        id: 'membership-1',
        roleId: 'role-viewer',
        roleName: 'Viewer',
        workspaceId,
        projectId: null,
      },
      {
        id: 'membership-2',
        roleId: 'role-admin',
        roleName: 'Platform Admin',
        workspaceId: null,
        projectId: null,
      },
    ]);
    expect(mapped.subject).toBe('alice-sub');
    expect(mapped.assurance).toBe('MFA');
    expect(fake.calls.filter((call) => call.sql === '<transaction>').map((call) => call.tenantId)).toEqual([
      tenantId,
    ]);
    expect(fake.calls.every((call) => call.tenantId !== otherTenantId)).toBe(true);
  });

  it('falls back to the next tenant hint only when a database membership resolves', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({ runInTenant: fake.runInTenant });
    const mapped = await mapper.resolve({ ...verified, tenantHints: [otherTenantId, tenantId] });
    expect(mapped.tenant.id).toBe(tenantId);
    await expect(mapper.resolve({ ...verified, tenantHints: [otherTenantId] })).rejects.toMatchObject({
      code: 'IDENTITY_NOT_PROVISIONED',
    });
  });

  it('supports an injected tenant directory that maps external hints to database tenant IDs', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({
      runInTenant: fake.runInTenant,
      tenantDirectory: {
        resolveTenantId: async (hint) => (hint === 'alpha-slug' ? tenantId : null),
      },
    });
    const mapped = await mapper.resolve({ ...verified, tenantHints: ['unknown', 'alpha-slug'] });
    expect(mapped.tenant.id).toBe(tenantId);
    const parsed = MappedIdentitySchema.safeParse(mapped);
    expect(parsed.success).toBe(true);
  });

  it('does not trust client tenant hints as authorization or as a substitute for tenant context', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({ runInTenant: fake.runInTenant });
    await expect(
      mapper.resolve({ ...verified, tenantHints: [], tenantId: tenantId } as unknown as VerifiedIdentity),
    ).rejects.toMatchObject({ code: 'TENANT_HINT_REQUIRED' });
    await expect(
      mapper.resolve({ ...verified, tenantHints: ['not-a-tenant-id'], tenantId: tenantId } as unknown as VerifiedIdentity),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });
    expect(fake.calls).toHaveLength(0);
  });

  it('denies identities with no matching user, no membership, or missing email', async () => {
    const noUser = fakeRunInTenant({ user: undefined });
    await expect(
      new ClaimMapper({ runInTenant: noUser.runInTenant }).resolve(verified),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });

    const noMembership = fakeRunInTenant({ user: userRow, memberships: [] });
    await expect(
      new ClaimMapper({ runInTenant: noMembership.runInTenant }).resolve(verified),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });

    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    await expect(
      new ClaimMapper({ runInTenant: fake.runInTenant }).resolve({ ...verified, email: undefined }),
    ).rejects.toMatchObject({ code: 'IDENTITY_EMAIL_REQUIRED' });
  });

  it('normalizes verified email case before querying the lowercase database column', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({ runInTenant: fake.runInTenant });
    await mapper.resolve({ ...verified, email: 'Alice@Example.test' });
    const userQuery = fake.calls.find((call) => /from users/i.test(call.sql));
    expect(userQuery?.params).toEqual([tenantId, 'alice@example.test']);
  });

  it('validates the verified identity shape and rejects malformed input', async () => {
    const fake = fakeRunInTenant({ user: userRow, memberships: membershipRows });
    const mapper = new ClaimMapper({ runInTenant: fake.runInTenant });
    await expect(mapper.resolve({ ...verified, subject: '' })).rejects.toMatchObject({
      code: 'INVALID_IDENTITY',
    });
    await expect(mapper.resolve({ ...verified, assurance: 'PASSWORD' as never })).rejects.toMatchObject({
      code: 'INVALID_IDENTITY',
    });
    await expect(
      mapClaims(verified, { runInTenant: fake.runInTenant }),
    ).resolves.toMatchObject({ user: { id: userId }, tenant: { id: tenantId } });
  });
});
