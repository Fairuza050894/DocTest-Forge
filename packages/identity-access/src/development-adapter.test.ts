import { describe, expect, it } from 'vitest';
import { createDevelopmentAdapter, DevelopmentAdapter } from './development-adapter.js';

const identity = {
  subject: 'dev-alice',
  email: 'alice@example.test',
  displayName: 'Alice (Development)',
  tenantHints: ['tenant-a'],
};

describe('development identity adapter', () => {
  it('is rejected in production configuration', () => {
    expect(() =>
      createDevelopmentAdapter({ nodeEnv: 'production', identities: [identity] }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_FORBIDDEN' }));
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: 'development',
        runtimeEnv: { NODE_ENV: 'production' },
        identities: [identity],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_FORBIDDEN' }));
    expect(() =>
      new DevelopmentAdapter({ nodeEnv: 'staging' as never, identities: [identity] }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_FORBIDDEN' }));
  });

  it('rejects invalid development identity configuration', () => {
    expect(() => createDevelopmentAdapter({ nodeEnv: 'test', identities: [] })).toThrow(
      expect.objectContaining({ code: 'DEV_IDENTITY_CONFIG_INVALID' }),
    );
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: 'test',
        identities: [identity, { ...identity }],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_CONFIG_INVALID' }));
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: 'test',
        identities: [{ ...identity, email: 'invalid' }],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_CONFIG_INVALID' }));
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: 'test',
        identities: [{ ...identity, tenantHints: Array.from({ length: 21 }, (_, i) => `t-${i}`) }],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_CONFIG_INVALID' }));
    expect(() =>
      createDevelopmentAdapter({
        nodeEnv: 'test',
        identities: [{ ...identity, tenantHints: ['h'.repeat(121)] }],
      }),
    ).toThrow(expect.objectContaining({ code: 'DEV_IDENTITY_CONFIG_INVALID' }));
  });

  it('returns a visibly non-production login redirect', async () => {
    const adapter = createDevelopmentAdapter({ nodeEnv: 'test', identities: [identity] });
    const redirect = await adapter.beginLogin('/projects');
    expect(redirect.development).toBe(true);
    expect(redirect.notice).toMatch(/not for production/i);
    expect(redirect.url).toContain('development');
    expect(redirect.state).toBeTruthy();
    expect(redirect.expiresAt).toBeTruthy();
    expect(new URL(redirect.url, 'https://app.example.test').searchParams.get('state')).toBe(redirect.state);
  });

  it('returns verified development identity with UNKNOWN assurance and ignores client claims', async () => {
    const adapter = createDevelopmentAdapter({ nodeEnv: 'development', identities: [identity] });
    const redirect = await adapter.beginLogin('/projects');
    const verified = await adapter.handleCallback({
      state: redirect.state,
      subject: 'dev-alice',
      email: 'attacker@example.test',
      displayName: 'Attacker',
      tenantHints: ['other-tenant'],
      assurance: 'MFA',
    });
    expect(verified).toEqual({
      subject: 'dev-alice',
      email: 'alice@example.test',
      displayName: 'Alice (Development)',
      tenantHints: ['tenant-a'],
      assurance: 'UNKNOWN',
      development: true,
    });
  });

  it('rejects unsafe return URLs, invalid state, replay, expiry, and unknown identities', async () => {
    let now = new Date('2026-12-20T12:00:00.000Z');
    const adapter = createDevelopmentAdapter({
      nodeEnv: 'test',
      identities: [identity],
      loginTimeoutMs: 60_000,
      now: () => now,
    });
    await expect(adapter.beginLogin('https://evil.example')).rejects.toMatchObject({ code: 'INVALID_RETURN_URL' });

    const first = await adapter.beginLogin('/projects');
    await expect(adapter.handleCallback({ state: 'unknown', subject: 'dev-alice' })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
    await expect(adapter.handleCallback({ state: first.state, subject: 'unknown' })).rejects.toMatchObject({
      code: 'INVALID_CALLBACK',
    });
    await expect(adapter.handleCallback({ state: first.state, subject: 'dev-alice' })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });

    const second = await adapter.beginLogin('/projects');
    now = new Date(now.getTime() + 60_001);
    await expect(adapter.handleCallback({ state: second.state, subject: 'dev-alice' })).rejects.toMatchObject({
      code: 'EXPIRED_CALLBACK',
    });

    const third = await adapter.beginLogin('/projects');
    const verified = await adapter.handleCallback({ state: third.state, subject: 'dev-alice' });
    await expect(adapter.handleCallback({ state: third.state, subject: 'dev-alice' })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
    expect(verified.development).toBe(true);
  });

  it('rejects malformed callbacks and validates logout input', async () => {
    const adapter = createDevelopmentAdapter({ nodeEnv: 'test', identities: [identity] });
    for (const input of [null, undefined, {}, { state: 'x' }, { subject: 'dev-alice' }]) {
      await expect(adapter.handleCallback(input)).rejects.toMatchObject({ code: 'INVALID_CALLBACK' });
    }
    await expect(adapter.logout('')).rejects.toMatchObject({ code: 'INVALID_SESSION_ID' });
    await expect(adapter.logout('session-1')).resolves.toBeUndefined();
  });
});
