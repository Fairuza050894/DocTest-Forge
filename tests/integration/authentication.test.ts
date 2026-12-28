import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SignJWT, exportJWK, generateKeyPair, type JWK, type GenerateKeyPairResult } from '../../packages/identity-access/src/jose-testing.js';
import {
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '../../packages/contracts/src/index.js';
import { createDisposableDatabase, type DisposableDatabase } from '../../packages/database/src/testing.js';
import { configureDatabase, withTenantTransaction } from '../../packages/database/src/client.js';
import {
  ClaimMapper,
  SessionService,
  createClaimMapper,
  createSessionService,
  serializeClearSessionCookie,
  serializeSessionCookie,
} from '../../packages/identity-access/src/index.js';
import { createOidcAdapter, type OidcDiscovery } from '../../packages/identity-access/src/oidc-adapter.js';
import { createDevelopmentAdapter } from '../../packages/identity-access/src/development-adapter.js';
import { createSamlAdapter } from '../../packages/identity-access/src/saml-adapter.js';

interface Fixture {
  tenantId: string;
  otherTenantId: string;
  userId: string;
  otherUserId: string;
  workspaceId: string;
  projectId: string;
  roleId: string;
  otherRoleId: string;
}

let db: DisposableDatabase;
let fx: Fixture;
let service: SessionService;
let mapper: ClaimMapper;

const ISSUER = 'https://idp.example.test';
const CLIENT_ID = 'doctest-client';
const REDIRECT_URI = 'https://app.example.test/api/v1/auth/callback';
const discovery: OidcDiscovery = {
  issuer: ISSUER,
  authorization_endpoint: `${ISSUER}/authorize`,
  token_endpoint: `${ISSUER}/token`,
  jwks_uri: `${ISSUER}/jwks`,
  end_session_endpoint: `${ISSUER}/logout`,
  response_types_supported: ['code'],
  subject_types_supported: ['public'],
  id_token_signing_alg_values_supported: ['RS256'],
  code_challenge_methods_supported: ['S256'],
  token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post'],
  grant_types_supported: ['authorization_code'],
  scopes_supported: ['openid', 'profile', 'email'],
};

async function seedFixture(): Promise<Fixture> {
  const insertTenant = async (slug: string, name: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into tenants (slug, name) values ($1, $2) returning id`,
      [slug, name],
    );
    return rows[0]!.id;
  };
  const tenantId = await insertTenant('alpha', 'Alpha Corp');
  const otherTenantId = await insertTenant('beta', 'Beta Corp');

  const insertUser = async (scopedTenantId: string, email: string, displayName: string) => {
    const { rows } = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, $2, $3) returning id`,
      [scopedTenantId, email, displayName],
    );
    return rows[0]!.id;
  };
  const userId = await insertUser(tenantId, 'alice@example.test', 'Alice');
  const otherUserId = await insertUser(otherTenantId, 'bob@example.test', 'Bob');

  const { rows: workspaceRows } = await db.pool.query<{ id: string }>(
    `insert into workspaces (tenant_id, slug, name) values ($1, 'core', 'Core') returning id`,
    [tenantId],
  );
  const workspaceId = workspaceRows[0]!.id;
  const { rows: projectRows } = await db.pool.query<{ id: string }>(
    `insert into projects (tenant_id, workspace_id, name) values ($1, $2, 'Alpha Project') returning id`,
    [tenantId, workspaceId],
  );
  const projectId = projectRows[0]!.id;

  const viewerRoleId = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Viewer'`)
  ).rows[0]!.id;
  const adminRoleId = (
    await db.pool.query<{ id: string }>(`select id from roles where name = 'Platform Admin'`)
  ).rows[0]!.id;

  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id, workspace_id) values ($1, $2, $3, $4)`,
    [tenantId, userId, viewerRoleId, workspaceId],
  );
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
    [tenantId, userId, adminRoleId],
  );
  await db.pool.query(
    `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
    [otherTenantId, otherUserId, viewerRoleId],
  );

  return {
    tenantId,
    otherTenantId,
    userId,
    otherUserId,
    workspaceId,
    projectId,
    roleId: viewerRoleId,
    otherRoleId: adminRoleId,
  };
}

beforeAll(async () => {
  db = await createDisposableDatabase();
  fx = await seedFixture();
  configureDatabase(db.appPool);
  mapper = createClaimMapper({ pool: db.appPool });
  service = createSessionService({ claimMapper: mapper, pool: db.appPool });
});

afterAll(async () => {
  await db?.cleanup();
});

function dbIdentity(overrides: Partial<VerifiedIdentity> = {}): VerifiedIdentity {
  return {
    subject: 'alice-sub',
    email: 'alice@example.test',
    displayName: 'Alice',
    tenantHints: [fx.tenantId],
    assurance: 'MFA',
    ...overrides,
  };
}

describe('database-backed claim mapping', () => {
  it('resolves memberships from the database and ignores forged client tenant/project/role fields', async () => {
    const poisoned = {
      ...dbIdentity(),
      tenantId: fx.otherTenantId,
      workspaceId: fx.workspaceId,
      projectId: fx.projectId,
      roles: ['Platform Admin'],
      memberships: [{ roleName: 'Platform Admin' }],
    } as unknown as VerifiedIdentity;
    const mapped = await mapper.resolve(poisoned);
    expect(mapped.tenant).toMatchObject({ id: fx.tenantId, slug: 'alpha', name: 'Alpha Corp' });
    expect(mapped.user).toMatchObject({ id: fx.userId, email: 'alice@example.test' });
    expect(mapped.memberships).toHaveLength(2);
    expect(mapped.memberships.map((membership) => membership.roleName).sort()).toEqual([
      'Platform Admin',
      'Viewer',
    ]);
    expect(mapped.memberships.every((membership) => membership.workspaceId !== 'forged')).toBe(true);
    expect(mapped.memberships.find((membership) => membership.roleName === 'Viewer')).toMatchObject({
      workspaceId: fx.workspaceId,
    });
  });

  it('fails closed for identities with no local provisioning or only a foreign tenant hint', async () => {
    await expect(
      mapper.resolve(dbIdentity({ email: 'missing@example.test', subject: 'missing-sub' })),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });

    await expect(
      mapper.resolve(dbIdentity({ tenantHints: [fx.otherTenantId] })),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });

    const noMemberships = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name) values ($1, 'unprovisioned@example.test', 'U')
       returning id`,
      [fx.tenantId],
    );
    expect(noMemberships.rows[0]?.id).toBeTruthy();
    await expect(
      mapper.resolve(dbIdentity({ email: 'unprovisioned@example.test' })),
    ).rejects.toMatchObject({ code: 'IDENTITY_NOT_PROVISIONED' });
  });

  it('resolves a tenant when the identity hint uses the external tenant slug', async () => {
    const slugMapper = createClaimMapper({
      pool: db.appPool,
      tenantDirectory: {
        resolveTenantId: async (hint) => {
          const { rows } = await db.pool.query<{ id: string }>(
            `select id from tenants where slug = $1`,
            [hint],
          );
          return rows[0]?.id ?? null;
        },
      },
    });
    const mapped = await slugMapper.resolve(dbIdentity({ tenantHints: ['alpha'] }));
    expect(mapped.tenant.id).toBe(fx.tenantId);
  });
});

describe('server-side sessions with real PostgreSQL', () => {
  it('stores only a hashed opaque token, sets secure cookie attributes, and resolves back to the owner', async () => {
    const session = await service.create(dbIdentity());
    expect(session.token).toMatch(
      /^v1\.[0-9a-f-]{36}\.[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/,
    );
    expect(session.cookie).toEqual({
      name: session.cookie.name,
      value: session.token,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60,
      expires: session.expiresAt,
    });
    const header = serializeSessionCookie(session.cookie);
    expect(session.cookie.name.startsWith('__Host-')).toBe(true);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('Secure');
    expect(header).toContain('SameSite=Lax');
    expect(header).not.toContain('Domain=');

    const rawRows = await withTenantTransaction(fx.tenantId, async (client) =>
      (
        await client.query<{ id: string; token_hash: string; expires_at: Date; revoked_at: Date | null }>(
          `select id, token_hash, expires_at, revoked_at from sessions where tenant_id = $1`,
          [fx.tenantId],
        )
      ).rows,
    );
    const row = rawRows.find((candidate) => candidate.token_hash === createHash('sha256').update(session.token).digest('hex'));
    expect(row).toBeDefined();
    expect(row?.id).toBeTruthy();
    expect(row?.token_hash).not.toBe(session.token);
    expect(rawRows.some((candidate) => candidate.token_hash.includes(session.token))).toBe(false);
    expect(row?.revoked_at).toBeNull();

    const runtimeSession = await service.resolve(session.token);
    expect(runtimeSession).toMatchObject({
      id: session.id,
      tenantId: TenantIdSchema.parse(fx.tenantId),
      userId: UserIdSchema.parse(fx.userId),
    });
    expect(runtimeSession?.roles.sort()).toEqual(['Platform Admin', 'Viewer']);
    expect(runtimeSession?.workspaceIds).toEqual([WorkspaceIdSchema.parse(fx.workspaceId)]);
    expect(runtimeSession?.user.email).toBe('alice@example.test');

    const appContext = await withTenantTransaction(fx.tenantId, async (client) => {
      const { rows } = await client.query<{ id: string }>(
        `select id from sessions where token_hash = $1`,
        [createHash('sha256').update(session.token).digest('hex')],
      );
      return rows;
    });
    expect(appContext).toHaveLength(1);
  });

  it('revokes sessions server-side so the cookie can no longer resolve', async () => {
    const session = await service.create(dbIdentity());
    await expect(service.resolve(session.token)).resolves.toMatchObject({ id: session.id });

    await service.revoke(session.id);
    await expect(service.resolve(session.token)).resolves.toBeNull();

    const revoked = await withTenantTransaction(fx.tenantId, async (client) => {
      const { rows } = await client.query<{ revoked_at: Date | null }>(
        `select revoked_at from sessions where token_hash = $1`,
        [createHash('sha256').update(session.token).digest('hex')],
      );
      return rows[0]?.revoked_at ?? null;
    });
    expect(revoked).not.toBeNull();

    const clear = serializeClearSessionCookie(session.cookie.name);
    expect(clear).toContain('Max-Age=0');
    expect(clear).toContain('HttpOnly');
    expect(clear).toContain('Secure');
    expect(clear).toContain('SameSite=Lax');
  });

  it('rejects tampered, unknown, foreign-tenant, and expired session tokens fail closed', async () => {
    const session = await service.create(dbIdentity());

    const tampered = `${session.token.slice(0, -1)}${session.token.endsWith('A') ? 'B' : 'A'}`;
    await expect(service.resolve(tampered)).resolves.toBeNull();
    await expect(service.resolve('v1.unknown.signature')).resolves.toBeNull();
    await expect(service.resolve('')).resolves.toBeNull();

    const [version, tenantId, sessionRowId, secret] = session.token.split('.') as [
      string,
      string,
      string,
      string,
    ];
    const forged = [version, tenantId, sessionRowId, `${secret.slice(0, -2)}AA`].join('.');
    await expect(service.resolve(forged)).resolves.toBeNull();

    const shortLived = createSessionService({
      claimMapper: mapper,
      pool: db.appPool,
      maxLifetimeMs: 1000,
      now: () => new Date(Date.now() - 10_000),
    });
    const expired = await shortLived.create(dbIdentity());
    await expect(service.resolve(expired.token)).resolves.toBeNull();
  });

  it('stops resolving a session once the user has no memberships left', async () => {
    const userResult = await db.pool.query<{ id: string }>(
      `insert into users (tenant_id, email, display_name)
       values ($1, 'removed@example.test', 'Removed') returning id`,
      [fx.tenantId],
    );
    const removedUserId = userResult.rows[0]!.id;
    await db.pool.query(
      `insert into memberships (tenant_id, user_id, role_id) values ($1, $2, $3)`,
      [fx.tenantId, removedUserId, fx.roleId],
    );
    const session = await service.create(
      dbIdentity({ email: 'removed@example.test', subject: 'removed-sub' }),
    );
    await expect(service.resolve(session.token)).resolves.toMatchObject({ userId: removedUserId });

    await db.pool.query(`delete from memberships where tenant_id = $1 and user_id = $2`, [
      fx.tenantId,
      removedUserId,
    ]);
    await expect(service.resolve(session.token)).resolves.toBeNull();
  });

  it('denies a token whose tenant prefix is rewritten to another tenant', async () => {
    const foreign = await service.create(
      dbIdentity({ email: 'bob@example.test', tenantHints: [fx.otherTenantId] }),
    );
    await expect(service.resolve(foreign.token)).resolves.toMatchObject({ userId: fx.otherUserId });

    const aliceSession = await service.create(dbIdentity());
    const [version, , sessionRowId, secret] = aliceSession.token.split('.') as [
      string,
      string,
      string,
      string,
    ];
    const foreignPrefix = foreign.token.split('.')[1];
    const crossTenantToken = [version, foreignPrefix, sessionRowId, secret].join('.');
    await expect(service.resolve(crossTenantToken)).resolves.toBeNull();
  });
});

describe('OIDC boundary against the authenticated database boundary', () => {
  async function harness() {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = await exportJWK(publicKey);
    jwk.kid = 'idp-key-1';
    jwk.alg = 'RS256';
    jwk.use = 'sig';
    let idToken = '';
    const adapter = createOidcAdapter({
      issuer: ISSUER,
      clientId: CLIENT_ID,
      clientSecret: 'client-secret-value',
      redirectUri: REDIRECT_URI,
      discovery,
      jwks: { keys: [jwk as JWK] },
      tokenExchange: async () => ({ idToken }),
    });
    return {
      adapter,
      privateKey,
      setIdToken(value: string) {
        idToken = value;
      },
    };
  }

  async function idToken(
    privateKey: GenerateKeyPairResult['privateKey'],
    nonce: string,
    claims: Record<string, unknown> = {},
    times: { iat?: number; exp?: number } = {},
  ): Promise<string> {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const jwt = new SignJWT({
      nonce,
      email: 'alice@example.test',
      email_verified: true,
      name: 'Alice',
      amr: ['pwd', 'mfa'],
      acr: 'https://refeds.org/profile/mfa',
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'idp-key-1', typ: 'JWT' })
      .setIssuer(ISSUER)
      .setAudience(CLIENT_ID)
      .setSubject('alice-sub')
      .setIssuedAt(times.iat ?? nowSeconds)
      .setExpirationTime(times.exp ?? nowSeconds + 300);
    return jwt.sign(privateKey);
  }

  it('runs a valid login callback into claim mapping and a revocable session', async () => {
    const h = await harness();
    const redirect = await h.adapter.beginLogin('/projects');
    const authUrl = new URL(redirect.url);
    const state = authUrl.searchParams.get('state')!;
    const nonce = authUrl.searchParams.get('nonce')!;
    h.setIdToken(await idToken(h.privateKey, nonce, { tenant_hints: [fx.tenantId] }));
    const identity = await h.adapter.handleCallback({ code: 'code-1', state });
    expect(identity).toMatchObject({ subject: 'alice-sub', assurance: 'MFA', email: 'alice@example.test' });

    const mapped = await mapper.resolve(identity);
    expect(mapped.user.id).toBe(fx.userId);
    const session = await service.create(identity);
    const resolved = await service.resolve(session.token);
    expect(resolved).toMatchObject({ id: session.id, userId: fx.userId, tenantId: fx.tenantId });
    await service.revoke(session.id);
    expect(await service.resolve(session.token)).toBeNull();
    await expect(h.adapter.logout(session.id)).resolves.toBeUndefined();
  });

  it('fails closed on invalid signature, state, nonce, and expired callback without creating a session', async () => {
    const h = await harness();
    const otherPrivate = (await generateKeyPair('RS256')).privateKey;
    const sessionsBefore = await withTenantTransaction(fx.tenantId, async (client) => {
      const { rows } = await client.query<{ count: string }>(
        `select count(*) from sessions where tenant_id = $1`,
        [fx.tenantId],
      );
      return Number(rows[0]?.count ?? 0);
    });

    const first = await h.adapter.beginLogin('/projects');
    const firstParams = new URL(first.url).searchParams;
    h.setIdToken(
      await idToken(otherPrivate, firstParams.get('nonce')!),
    );
    await expect(
      h.adapter.handleCallback({ code: 'code', state: firstParams.get('state') }),
    ).rejects.toMatchObject({ code: 'INVALID_SIGNATURE' });

    const second = await h.adapter.beginLogin('/projects');
    const secondParams = new URL(second.url).searchParams;
    h.setIdToken(await idToken(h.privateKey, secondParams.get('nonce')!));
    await expect(
      h.adapter.handleCallback({ code: 'code', state: 'wrong-state' }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const third = await h.adapter.beginLogin('/projects');
    const thirdParams = new URL(third.url).searchParams;
    h.setIdToken(await idToken(h.privateKey, 'wrong-nonce'));
    await expect(
      h.adapter.handleCallback({ code: 'code', state: thirdParams.get('state') }),
    ).rejects.toMatchObject({ code: 'INVALID_NONCE' });

    const fourth = await h.adapter.beginLogin('/projects');
    const fourthParams = new URL(fourth.url).searchParams;
    const nowSeconds = Math.floor(Date.now() / 1000);
    h.setIdToken(
      await idToken(h.privateKey, fourthParams.get('nonce')!, {}, { iat: nowSeconds - 900, exp: nowSeconds - 300 }),
    );
    await expect(
      h.adapter.handleCallback({ code: 'code', state: fourthParams.get('state') }),
    ).rejects.toMatchObject({ code: 'EXPIRED_CALLBACK' });

    const sessionsAfter = await withTenantTransaction(fx.tenantId, async (client) => {
      const { rows } = await client.query<{ count: string }>(
        `select count(*) from sessions where tenant_id = $1`,
        [fx.tenantId],
      );
      return Number(rows[0]?.count ?? 0);
    });
    expect(sessionsAfter).toBe(sessionsBefore);
  });
});

describe('production configuration rejection', () => {
  it('rejects the development identity adapter and unconfigured SAML adapter in production', async () => {
    const productionEnv = { NODE_ENV: 'production' };
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: productionEnv.NODE_ENV,
        identities: [{ subject: 'dev-alice', email: 'alice@example.test' }],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_FORBIDDEN' }));

    const unconfigured = createSamlAdapter();
    await expect(unconfigured.beginLogin('/projects')).rejects.toMatchObject({
      code: 'SAML_PROVIDER_NOT_CONFIGURED',
    });
    await expect(unconfigured.handleCallback({ SAMLResponse: 'untrusted' })).rejects.toMatchObject({
      code: 'SAML_PROVIDER_NOT_CONFIGURED',
    });

    const development = createDevelopmentAdapter({
      nodeEnv: 'test',
      identities: [{ subject: 'dev-alice', email: 'alice@example.test', displayName: 'Dev Alice' }],
    });
    const redirect = await development.beginLogin('/projects');
    expect(redirect.development).toBe(true);
    expect(redirect.notice).toMatch(/not for production/i);
    const identity = await development.handleCallback({ state: redirect.state, subject: 'dev-alice' });
    expect(identity.development).toBe(true);
    expect(identity.assurance).toBe('UNKNOWN');
  });
});
