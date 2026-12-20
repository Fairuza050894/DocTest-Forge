import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import {
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '@doctest-forge/contracts';
import type { ClaimMapper, MappedIdentity } from './claim-mapper.js';
import {
  buildSessionCookie,
  createSessionService,
  DEFAULT_SESSION_COOKIE_NAME,
  serializeClearSessionCookie,
  serializeSessionCookie,
  SessionService,
} from './session-service.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const dbSessionId = '66666666-6666-4666-8666-666666666666';

const identity: VerifiedIdentity = {
  subject: 'alice-sub',
  email: 'alice@example.test',
  displayName: 'Alice',
  tenantHints: [tenantId],
  assurance: 'MFA',
};

const mapped: MappedIdentity = {
  tenant: { id: tenantId, slug: 'alpha', name: 'Alpha Corp' },
  user: { id: userId, tenantId, email: 'alice@example.test', displayName: 'Alice' },
  memberships: [
    {
      id: 'membership-1',
      roleId: 'role-viewer',
      roleName: 'Viewer',
      workspaceId,
      projectId: null,
    },
  ],
  subject: 'alice-sub',
  assurance: 'MFA',
  tenantHints: [tenantId],
};

function fakeClaimMapper(): ClaimMapper {
  return { resolve: vi.fn(async () => mapped) } as unknown as ClaimMapper;
}

function setupService(config: ConstructorParameters<typeof SessionService>[0] = {}) {
  const queries: { tenantId: string; sql: string; params: unknown[] | undefined }[] = [];
  let activeTenant = '';
  const client = {
    query: vi.fn(async (sql: string, params?: unknown[]) => {
      queries.push({ tenantId: activeTenant, sql, params });
      if (/insert into sessions/i.test(sql)) {
        return {
          rows: [
            {
              id: dbSessionId,
              tenant_id: tenantId,
              user_id: userId,
              expires_at: new Date('2026-12-20T13:00:00.000Z'),
              revoked_at: null,
              created_at: new Date('2026-12-20T12:00:00.000Z'),
              last_seen_at: new Date('2026-12-20T12:00:00.000Z'),
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    }),
  } as unknown as PoolClient;
  const runInTenant = async <T,>(scopedTenantId: string, work: (client: PoolClient) => Promise<T>) => {
    activeTenant = scopedTenantId;
    return work(client);
  };
  const service = createSessionService({
    claimMapper: fakeClaimMapper(),
    runInTenant,
    now: () => new Date('2026-12-20T12:00:00.000Z'),
    ...config,
  });
  return { service, queries };
}

describe('session cookie boundary', () => {
  it('builds a secure HttpOnly SameSite cookie with bounded lifetime', () => {
    const cookie = buildSessionCookie({
      token: 'v1.abc.def',
      expiresAt: '2026-12-20T20:00:00.000Z',
      maxAge: 28_800,
    });
    expect(cookie).toEqual({
      name: DEFAULT_SESSION_COOKIE_NAME,
      value: 'v1.abc.def',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 28_800,
      expires: '2026-12-20T20:00:00.000Z',
    });
    expect(cookie.name.startsWith('__Host-')).toBe(true);
  });

  it('serializes Set-Cookie headers with HttpOnly, Secure, SameSite, Path, Max-Age, and Expires', () => {
    const cookie = buildSessionCookie({
      token: 'v1.abc.def',
      expiresAt: '2026-12-20T20:00:00.000Z',
      maxAge: 28_800,
    });
    const header = serializeSessionCookie(cookie);
    expect(header).toContain(`${DEFAULT_SESSION_COOKIE_NAME}=v1.abc.def`);
    expect(header).toContain('Path=/');
    expect(header).toContain('HttpOnly');
    expect(header).toContain('Secure');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Max-Age=28800');
    expect(header).toContain('Expires=Sun, 20 Dec 2026 20:00:00 GMT');
    expect(header).not.toContain('Domain=');

    const clear = serializeClearSessionCookie();
    expect(clear).toContain(`${DEFAULT_SESSION_COOKIE_NAME}=`);
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('Secure');
    expect(clear).toContain('SameSite=Lax');
  });

  it('rejects cookie header injection and invalid cookie values', () => {
    expect(() =>
      buildSessionCookie({
        token: 'v1.abc.def\r\nInjected: yes',
        expiresAt: '2026-12-20T20:00:00.000Z',
        maxAge: 60,
      }),
    ).toThrow();
    expect(() =>
      buildSessionCookie({
        token: 'v1.abc.def',
        expiresAt: 'not-a-date',
        maxAge: 60,
      }),
    ).toThrow();
    expect(() =>
      buildSessionCookie({
        token: 'v1.abc.def',
        expiresAt: '2026-12-20T20:00:00.000Z',
        maxAge: 0,
      }),
    ).toThrow();
    expect(() => serializeClearSessionCookie('bad name;')).toThrow();
  });
});

describe('SessionService configuration and lifecycle', () => {
  it('rejects unbounded, non-positive, or malformed lifetime configuration', () => {
    expect(() => new SessionService({ maxLifetimeMs: 0 })).toThrow(
      expect.objectContaining({ code: 'SESSION_CONFIG_INVALID' }),
    );
    expect(() => new SessionService({ maxLifetimeMs: 24 * 60 * 60 * 1000 + 1 })).toThrow(
      expect.objectContaining({ code: 'SESSION_CONFIG_INVALID' }),
    );
    expect(() => new SessionService({ maxLifetimeMs: 1.5 })).toThrow(
      expect.objectContaining({ code: 'SESSION_CONFIG_INVALID' }),
    );
    expect(() => new SessionService({ cookieName: 'bad cookie name' })).toThrow(
      expect.objectContaining({ code: 'SESSION_CONFIG_INVALID' }),
    );
  });

  it('creates a server-side session with an opaque token stored only as a hash', async () => {
    const { service, queries } = setupService({ maxLifetimeMs: 60 * 60 * 1000 });
    const session = await service.create(identity);
    expect(session.tenantId).toBe(tenantId);
    expect(session.userId).toBe(userId);
    expect(session.token).not.toContain('alice');
    expect(session.token).not.toContain('@');
    expect(session.token.split('.')).toHaveLength(4);
    expect(session.id).not.toBe(session.token);
    expect(session.id).not.toContain(dbSessionId);
    expect(session.cookie.value).toBe(session.token);
    expect(session.cookie.httpOnly).toBe(true);
    expect(session.cookie.secure).toBe(true);
    expect(session.cookie.sameSite).toBe('lax');
    expect(session.cookie.maxAge).toBe(3600);
    expect(session.expiresAt).toBe('2026-12-20T13:00:00.000Z');

    const insert = queries.find((query) => /insert into sessions/i.test(query.sql));
    expect(insert).toBeDefined();
    expect(insert?.tenantId).toBe(tenantId);
    const storedHash = String(insert?.params?.[3]);
    expect(storedHash).toHaveLength(64);
    expect(storedHash).toBe(createHash('sha256').update(session.token).digest('hex'));
    expect(insert?.params?.[2]).toBe(userId);
    expect(insert?.params?.some((param) => param === session.token)).toBe(false);
  });

  it('revokes a session through the tenant-scoped transaction without needing the raw token', async () => {
    const { service, queries } = setupService();
    const session = await service.create(identity);
    const insert = queries.find((query) => /insert into sessions/i.test(query.sql));
    const insertedRowId = String(insert?.params?.[0]);
    expect(insertedRowId).toMatch(/^[0-9a-f-]{36}$/);
    expect(session.id).toContain(insertedRowId);
    await service.revoke(session.id);
    const update = queries.find((query) => /update sessions/i.test(query.sql));
    expect(update).toBeDefined();
    expect(update?.tenantId).toBe(tenantId);
    expect(update?.sql).toMatch(/revoked_at = now\(\)/i);
    expect(update?.params).toContain(insertedRowId);
    expect(update?.params).not.toContain(session.token);
    await expect(service.revoke('not-a-session-id')).rejects.toMatchObject({
      code: 'INVALID_SESSION_ID',
    });
  });

  it('returns null for malformed session tokens', async () => {
    const { service } = setupService();
    for (const token of ['', 'not-a-token', 'v1.invalid.token', 'v1.abc.short']) {
      await expect(service.resolve(token)).resolves.toBeNull();
    }
  });

  it('fails closed for non-UUID session row identifiers without querying PostgreSQL', async () => {
    const { service, queries } = setupService();
    const fakeRow = '------------------------------------';
    const token = `v1.${tenantId}.${fakeRow}.${'s'.repeat(43)}`;
    await expect(service.resolve(token)).resolves.toBeNull();
    expect(queries).toHaveLength(0);
    await expect(service.revoke(`sess_${tenantId}_${fakeRow}`)).rejects.toMatchObject({
      code: 'INVALID_SESSION_ID',
    });
    expect(queries).toHaveLength(0);
  });
});
