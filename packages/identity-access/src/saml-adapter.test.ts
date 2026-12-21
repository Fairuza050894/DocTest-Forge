import { describe, expect, it, vi } from 'vitest';
import {
  createSamlAdapter,
  SamlAdapter,
  type SamlAdapterConfig,
  type SamlAssertion,
  type SamlDriver,
} from './saml-adapter.js';

function configuredDriver(assertion: SamlAssertion): SamlDriver & {
  buildAuthorizationRequest: ReturnType<typeof vi.fn>;
  verifyAssertion: ReturnType<typeof vi.fn>;
  logout: ReturnType<typeof vi.fn>;
} {
  return {
    buildAuthorizationRequest: vi.fn(async () => ({
      url: 'https://idp.example.test/sso/start?RelayState=relay-state',
    })),
    verifyAssertion: vi.fn(async () => assertion),
    logout: vi.fn(async () => undefined),
  };
}

function baseConfig(driver: SamlDriver): SamlAdapterConfig {
  return {
    entryPoint: 'https://idp.example.test/sso',
    issuer: 'https://app.example.test',
    callbackUrl: 'https://app.example.test/api/v1/auth/saml/callback',
    driver,
  };
}

describe('SAML adapter boundary', () => {
  it('fails closed when unconfigured or partially configured instead of silently succeeding', async () => {
    for (const adapter of [
      new SamlAdapter(),
      createSamlAdapter({}),
      createSamlAdapter({ entryPoint: 'https://idp.example.test/sso' }),
    ]) {
      await expect(adapter.beginLogin('/projects')).rejects.toMatchObject({
        code: 'SAML_PROVIDER_NOT_CONFIGURED',
      });
      await expect(adapter.handleCallback({ SAMLResponse: 'stub' })).rejects.toMatchObject({
        code: 'SAML_PROVIDER_NOT_CONFIGURED',
      });
      await expect(adapter.logout('session-1')).rejects.toMatchObject({
        code: 'SAML_PROVIDER_NOT_CONFIGURED',
      });
    }
  });

  it('starts login through the injected SAML driver and rejects unsafe return URLs', async () => {
    const driver = configuredDriver({ nameId: 'alice-saml' });
    const adapter = createSamlAdapter(baseConfig(driver));
    await expect(adapter.beginLogin('//evil.example')).rejects.toMatchObject({ code: 'INVALID_RETURN_URL' });
    const redirect = await adapter.beginLogin('/projects');
    expect(redirect.state).toBeTruthy();
    expect(redirect.expiresAt).toBeTruthy();
    expect(driver.buildAuthorizationRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        relayState: redirect.state,
        returnUrl: '/projects',
      }),
    );
  });

  it('maps verified SAML assertions into the shared identity contract', async () => {
    const driver = configuredDriver({
      nameId: 'alice-saml',
      email: 'alice@example.test',
      displayName: 'Alice SAML',
      tenantHints: ['tenant-a'],
      mfa: true,
    });
    const adapter = createSamlAdapter(baseConfig(driver));
    const redirect = await adapter.beginLogin('/projects');
    const verified = await adapter.handleCallback({
      SAMLResponse: '<saml:Response>signed-by-driver-check</saml:Response>',
      RelayState: redirect.state,
      tenantHints: ['attacker-tenant'],
    });
    expect(verified).toEqual({
      subject: 'alice-saml',
      email: 'alice@example.test',
      displayName: 'Alice SAML',
      tenantHints: ['tenant-a'],
      assurance: 'MFA',
    });
    expect(driver.verifyAssertion).toHaveBeenCalledWith({
      samlResponse: '<saml:Response>signed-by-driver-check</saml:Response>',
      expectedRelayState: redirect.state,
    });
  });

  it('defaults assurance to UNKNOWN without an MFA indication', async () => {
    const driver = configuredDriver({ nameId: 'bob-saml' });
    const adapter = createSamlAdapter(baseConfig(driver));
    const redirect = await adapter.beginLogin('/projects');
    const verified = await adapter.handleCallback({ SAMLResponse: 'response', RelayState: redirect.state });
    expect(verified.assurance).toBe('UNKNOWN');
    expect(verified.email).toBeUndefined();
    expect(verified.displayName).toBeUndefined();
    expect(verified.tenantHints).toEqual([]);
  });

  it('rejects invalid relay state, expiry, replay, driver failures, and malformed assertions', async () => {
    let now = new Date('2026-12-20T12:00:00.000Z');
    const driver = configuredDriver({ nameId: 'alice-saml' });
    const adapter = createSamlAdapter({
      ...baseConfig(driver),
      loginTimeoutMs: 60_000,
      now: () => now,
    });

    await expect(
      adapter.handleCallback({ SAMLResponse: 'response', RelayState: 'unknown' }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect(driver.verifyAssertion).not.toHaveBeenCalled();

    const first = await adapter.beginLogin('/projects');
    await expect(
      adapter.handleCallback({ SAMLResponse: 'response', RelayState: first.state }),
    ).resolves.toMatchObject({ subject: 'alice-saml' });
    await expect(
      adapter.handleCallback({ SAMLResponse: 'response', RelayState: first.state }),
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const expired = await adapter.beginLogin('/projects');
    now = new Date(now.getTime() + 60_001);
    await expect(
      adapter.handleCallback({ SAMLResponse: 'response', RelayState: expired.state }),
    ).rejects.toMatchObject({ code: 'EXPIRED_CALLBACK' });

    await expect(
      adapter.handleCallback({ SAMLResponse: '', RelayState: 'unknown' }),
    ).rejects.toMatchObject({ code: 'INVALID_CALLBACK' });

    const missing = await adapter.beginLogin('/projects');
    await expect(
      adapter.handleCallback({ RelayState: missing.state }),
    ).rejects.toMatchObject({ code: 'INVALID_CALLBACK' });

    const failingDriver: SamlDriver = {
      buildAuthorizationRequest: async () => ({ url: 'https://idp.example.test/sso' }),
      verifyAssertion: async () => {
        throw new Error('signature verification failed');
      },
    };
    const failingAdapter = createSamlAdapter(baseConfig(failingDriver));
    const failing = await failingAdapter.beginLogin('/projects');
    await expect(
      failingAdapter.handleCallback({ SAMLResponse: 'response', RelayState: failing.state }),
    ).rejects.toMatchObject({ code: 'SAML_ASSERTION_INVALID' });

    const malformedDriver = configuredDriver({ nameId: '' });
    const malformedAdapter = createSamlAdapter(baseConfig(malformedDriver));
    const malformed = await malformedAdapter.beginLogin('/projects');
    await expect(
      malformedAdapter.handleCallback({ SAMLResponse: 'response', RelayState: malformed.state }),
    ).rejects.toMatchObject({ code: 'SAML_ASSERTION_INVALID' });
  });

  it('fails closed on logout when the SAML driver has no logout capability', async () => {
    const driver: SamlDriver = {
      buildAuthorizationRequest: async () => ({ url: 'https://idp.example.test/sso' }),
      verifyAssertion: async () => ({ nameId: 'alice-saml' }),
    };
    const adapter = createSamlAdapter(baseConfig(driver));
    await expect(adapter.logout('')).rejects.toMatchObject({ code: 'INVALID_SESSION_ID' });
    await expect(adapter.logout('session-1')).rejects.toMatchObject({
      code: 'SAML_LOGOUT_UNCONFIGURED',
    });

    const withLogout = configuredDriver({ nameId: 'alice-saml' });
    const logoutAdapter = createSamlAdapter(baseConfig(withLogout));
    await expect(logoutAdapter.logout('session-1')).resolves.toBeUndefined();
    expect(withLogout.logout).toHaveBeenCalledWith({ sessionId: 'session-1' });
  });
});
