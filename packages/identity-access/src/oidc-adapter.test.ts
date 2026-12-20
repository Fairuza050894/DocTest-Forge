import { describe, expect, it, vi } from 'vitest';
import { SignJWT, exportJWK, generateKeyPair, type JWK, type GenerateKeyPairResult } from 'jose';
import { createOidcAdapter, type OidcAdapterConfig, type OidcDiscovery, type OidcTokenExchange } from './oidc-adapter.js';

const ISSUER = 'https://idp.example.test';
const CLIENT_ID = 'doctest-client';
const REDIRECT_URI = 'https://app.example.test/api/v1/auth/callback';
const FIXED_NOW = new Date('2026-12-20T12:00:00.000Z');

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

async function makeKeyPair() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey);
  jwk.kid = 'idp-key-1';
  jwk.alg = 'RS256';
  jwk.use = 'sig';
  return { privateKey, jwks: { keys: [jwk as JWK] } };
}

interface TokenOptions {
  key: GenerateKeyPairResult['privateKey'] | Uint8Array;
  kid?: string;
  alg?: string;
  sub?: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
  nonce: string;
  tenantHints?: string[];
  amr?: string[];
  acr?: string;
  issuer?: string;
  audience?: string;
  issuedAt?: number;
  expiresAt?: number;
}

async function signIdToken(options: TokenOptions): Promise<string> {
  const issuedAt = options.issuedAt ?? Math.floor(FIXED_NOW.getTime() / 1000);
  const expiresAt = options.expiresAt ?? issuedAt + 300;
  const payload: Record<string, unknown> = {
    nonce: options.nonce,
    name: options.name ?? 'Alice Example',
    amr: options.amr ?? ['pwd'],
  };
  if (options.email !== undefined) payload.email = options.email;
  if (options.emailVerified !== undefined) payload.email_verified = options.emailVerified;
  if (options.tenantHints !== undefined) payload.tenant_hints = options.tenantHints;
  if (options.acr !== undefined) payload.acr = options.acr;
  return new SignJWT(payload)
    .setProtectedHeader({ alg: options.alg ?? 'RS256', kid: options.kid ?? 'idp-key-1', typ: 'JWT' })
    .setIssuer(options.issuer ?? ISSUER)
    .setAudience(options.audience ?? CLIENT_ID)
    .setSubject(options.sub ?? 'alice-sub')
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .sign(options.key);
}

async function createHarness(overrides: Partial<OidcAdapterConfig> = {}) {
  const { privateKey, jwks } = await makeKeyPair();
  let currentTime = new Date(FIXED_NOW);
  let nextToken: string | undefined;
  const tokenExchange = vi.fn<OidcTokenExchange>(async () => {
    if (!nextToken) throw new Error('test token not configured');
    return { idToken: nextToken };
  });
  const adapter = createOidcAdapter({
    issuer: ISSUER,
    clientId: CLIENT_ID,
    clientSecret: 'client-secret-value',
    redirectUri: REDIRECT_URI,
    discovery,
    jwks,
    tokenExchange,
    now: () => currentTime,
    ...overrides,
  });
  return {
    adapter,
    privateKey,
    tokenExchange,
    setNextToken(token: string | undefined) {
      nextToken = token;
    },
    advance(ms: number) {
      currentTime = new Date(currentTime.getTime() + ms);
    },
    currentNowSeconds() {
      return Math.floor(currentTime.getTime() / 1000);
    },
  };
}

function begin(redirect: Awaited<ReturnType<ReturnType<typeof createOidcAdapter>['beginLogin']>>) {
  const url = new URL(redirect.url);
  return {
    url,
    state: redirect.state ?? url.searchParams.get('state') ?? '',
    nonce: url.searchParams.get('nonce') ?? '',
  };
}

describe('OIDC adapter configuration and discovery validation', () => {
  it('rejects insecure or incomplete configuration', () => {
    const base: OidcAdapterConfig = {
      issuer: ISSUER,
      clientId: CLIENT_ID,
      redirectUri: REDIRECT_URI,
      discovery,
    };
    expect(() => createOidcAdapter({ ...base, issuer: 'http://idp.example.test' })).toThrow(
      expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }),
    );
    expect(() => createOidcAdapter({ ...base, clientId: '' })).toThrow(
      expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }),
    );
    expect(() => createOidcAdapter({ ...base, redirectUri: 'not-a-url' })).toThrow(
      expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }),
    );
    expect(() => createOidcAdapter({ ...base, allowedAlgorithms: ['none'] })).toThrow(
      expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }),
    );
    expect(() => createOidcAdapter({ ...base, allowedAlgorithms: ['HS256'] })).toThrow(
      expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }),
    );
  });

  it('rejects discovery metadata that does not match configuration or lacks required capabilities', () => {
    const base: OidcAdapterConfig = {
      issuer: ISSUER,
      clientId: CLIENT_ID,
      redirectUri: REDIRECT_URI,
      discovery,
    };
    expect(() =>
      createOidcAdapter({ ...base, discovery: { ...discovery, issuer: 'https://other.example.test' } }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
    expect(() =>
      createOidcAdapter({
        ...base,
        discovery: { ...discovery, id_token_signing_alg_values_supported: ['HS256'] },
      }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
    expect(() =>
      createOidcAdapter({
        ...base,
        discovery: { ...discovery, code_challenge_methods_supported: ['plain'] },
      }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
    expect(() =>
      createOidcAdapter({
        ...base,
        discovery: { ...discovery, response_types_supported: ['id_token'] },
      }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
    expect(() =>
      createOidcAdapter({
        ...base,
        clientSecret: undefined,
        discovery: { ...discovery, token_endpoint_auth_methods_supported: ['client_secret_basic'] },
      }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
    expect(() =>
      createOidcAdapter({
        ...base,
        discovery: { ...discovery, token_endpoint: 'http://idp.example.test/token' },
      }),
    ).toThrow(expect.objectContaining({ code: 'OIDC_CONFIG_INVALID' }));
  });

  it('fails closed when discovery cannot be fetched or is invalid', async () => {
    const fetchMock = vi.fn(async () => new Response('not json', { status: 200 }));
    const adapter = createOidcAdapter({
      issuer: ISSUER,
      clientId: CLIENT_ID,
      redirectUri: REDIRECT_URI,
      fetch: fetchMock as unknown as typeof fetch,
    });
    await expect(adapter.beginLogin('/projects')).rejects.toMatchObject({
      code: 'OIDC_DISCOVERY_FAILED',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `${ISSUER}/.well-known/openid-configuration`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('validates return URLs and denies open redirects', async () => {
    const h = await createHarness();
    for (const unsafe of ['https://evil.example/steal', '//evil.example/steal', 'javascript:alert(1)', '/\\evil', '']) {
      await expect(h.adapter.beginLogin(unsafe)).rejects.toMatchObject({ code: 'INVALID_RETURN_URL' });
    }
  });
});

describe('OIDC login and callback verification', () => {
  it('starts login with discovery-validated authorization parameters and PKCE', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects?page=2');
    const { url, state, nonce } = begin(redirect);
    expect(url.origin).toBe(ISSUER);
    expect(url.pathname).toBe('/authorize');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe(CLIENT_ID);
    expect(url.searchParams.get('redirect_uri')).toBe(REDIRECT_URI);
    expect(url.searchParams.get('scope')).toBe('openid profile email');
    expect(state).toHaveLength(43);
    expect(nonce).toHaveLength(43);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(redirect.url).not.toContain('client-secret-value');
  });

  it('verifies a valid callback and maps only allowlisted identity claims', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    h.setNextToken(
      await signIdToken({
        key: h.privateKey,
        nonce,
        email: 'alice@example.test',
        emailVerified: true,
        name: 'Alice Example',
        tenantHints: ['tenant-a'],
        amr: ['pwd', 'mfa'],
        acr: 'https://refeds.org/profile/mfa',
      }),
    );
    const identity = await h.adapter.handleCallback({ code: 'authorization-code', state });
    expect(identity).toEqual({
      subject: 'alice-sub',
      email: 'alice@example.test',
      displayName: 'Alice Example',
      tenantHints: ['tenant-a'],
      assurance: 'MFA',
    });
    expect(h.tokenExchange).toHaveBeenCalledTimes(1);
    expect(h.tokenExchange.mock.calls[0]?.[0]).toMatchObject({
      code: 'authorization-code',
      redirectUri: REDIRECT_URI,
      clientId: CLIENT_ID,
    });
  });

  it('does not expose an unverified email claim and defaults assurance to UNKNOWN', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    h.setNextToken(
      await signIdToken({
        key: h.privateKey,
        nonce,
        email: 'alice@example.test',
        emailVerified: false,
        name: 'Alice Example',
        amr: ['pwd'],
      }),
    );
    const identity = await h.adapter.handleCallback({ code: 'authorization-code', state });
    expect(identity.email).toBeUndefined();
    expect(identity.assurance).toBe('UNKNOWN');
    expect(identity.tenantHints).toEqual([]);
  });

  it('rejects a callback with an invalid signature', async () => {
    const h = await createHarness();
    const other = await makeKeyPair();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    h.setNextToken(await signIdToken({ key: other.privateKey, nonce }));
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_SIGNATURE',
    });
  });

  it('rejects an ID token signed with a disallowed algorithm', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    const hsKey = new TextEncoder().encode('0123456789abcdef0123456789abcdef');
    h.setNextToken(
      await signIdToken({
        key: hsKey,
        alg: 'HS256',
        kid: 'idp-key-1',
        nonce,
      }),
    );
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });

  it('rejects an unknown state and consumes valid state exactly once', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state: 'unknown-state' })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
    expect(h.tokenExchange).not.toHaveBeenCalled();

    h.setNextToken(await signIdToken({ key: h.privateKey, nonce }));
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).resolves.toMatchObject({
      subject: 'alice-sub',
    });
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
    expect(h.tokenExchange).toHaveBeenCalledTimes(1);
  });

  it('rejects a callback with a mismatched nonce', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state } = begin(redirect);
    h.setNextToken(await signIdToken({ key: h.privateKey, nonce: 'different-nonce' }));
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_NONCE',
    });
  });

  it('rejects an expired ID token callback', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    const nowSeconds = h.currentNowSeconds();
    h.setNextToken(
      await signIdToken({
        key: h.privateKey,
        nonce,
        issuedAt: nowSeconds - 600,
        expiresAt: nowSeconds - 120,
      }),
    );
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'EXPIRED_CALLBACK',
    });
  });

  it('rejects an expired login state callback before exchanging the code', async () => {
    const h = await createHarness({ loginTimeoutMs: 60_000 });
    const redirect = await h.adapter.beginLogin('/projects');
    const { state } = begin(redirect);
    h.advance(60_001);
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'EXPIRED_CALLBACK',
    });
    expect(h.tokenExchange).not.toHaveBeenCalled();
  });

  it('rejects wrong issuer and audience', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    h.setNextToken(await signIdToken({ key: h.privateKey, nonce, issuer: 'https://evil.example.test' }));
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });

    const second = await h.adapter.beginLogin('/projects');
    const secondParams = begin(second);
    h.setNextToken(await signIdToken({ key: h.privateKey, nonce: secondParams.nonce, audience: 'other-client' }));
    await expect(
      h.adapter.handleCallback({ code: 'authorization-code', state: secondParams.state }),
    ).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });

  it('rejects IdP error callbacks and consumes the state', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state } = begin(redirect);
    await expect(h.adapter.handleCallback({ state, error: 'access_denied' })).rejects.toMatchObject({
      code: 'CALLBACK_REJECTED',
    });
    expect(h.tokenExchange).not.toHaveBeenCalled();
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
  });

  it('rejects malformed callback input and token exchange failures', async () => {
    const h = await createHarness();
    for (const input of [null, undefined, {}, { code: 'x' }, { state: 's' }, { state: 123, code: 'x' }]) {
      await expect(h.adapter.handleCallback(input)).rejects.toMatchObject({ code: 'INVALID_CALLBACK' });
    }

    const redirect = await h.adapter.beginLogin('/projects');
    const { state } = begin(redirect);
    h.setNextToken(undefined);
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'TOKEN_EXCHANGE_FAILED',
    });
  });

  it('rejects malformed identity claims inside an otherwise valid token', async () => {
    const h = await createHarness();
    const redirect = await h.adapter.beginLogin('/projects');
    const { state, nonce } = begin(redirect);
    h.setNextToken(
      await signIdToken({
        key: h.privateKey,
        nonce,
        email: 'not-an-email',
        emailVerified: true,
      }),
    );
    await expect(h.adapter.handleCallback({ code: 'authorization-code', state })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });

  it('validates logout input', async () => {
    const h = await createHarness();
    await expect(h.adapter.logout('')).rejects.toMatchObject({ code: 'INVALID_SESSION_ID' });
    await expect(h.adapter.logout('session-1')).resolves.toBeUndefined();
  });
});
