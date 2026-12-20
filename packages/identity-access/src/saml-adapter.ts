import { randomBytes } from 'node:crypto';
import {
  IdentityAccessError,
  LoginRedirectSchema,
  ReturnUrlSchema,
  VerifiedIdentitySchema,
  type IdentityProvider,
  type LoginRedirect,
  type VerifiedIdentity,
} from '@doctest-forge/contracts';

export interface SamlAuthorizationRequestInput {
  relayState: string;
  returnUrl: string;
}

export interface SamlAuthorizationRequest {
  url: string;
}

export interface SamlAssertion {
  nameId: string;
  email?: string;
  displayName?: string;
  tenantHints?: string[];
  mfa?: boolean;
}

export interface SamlVerifyInput {
  samlResponse: string;
  expectedRelayState: string;
}

export interface SamlLogoutInput {
  sessionId: string;
}

/**
 * Maintained-library seam for XML signature validation, assertion validation,
 * and message construction. The SAML adapter never parses or validates XML
 * signatures itself; a deployment without an injected driver fails closed.
 */
export interface SamlDriver {
  buildAuthorizationRequest(input: SamlAuthorizationRequestInput): Promise<SamlAuthorizationRequest>;
  verifyAssertion(input: SamlVerifyInput): Promise<SamlAssertion>;
  logout?(input: SamlLogoutInput): Promise<void>;
}

export interface SamlAdapterConfig {
  entryPoint?: string;
  issuer?: string;
  callbackUrl?: string;
  driver?: SamlDriver;
  loginTimeoutMs?: number;
  now?: () => Date;
}

interface SamlTransaction {
  relayState: string;
  returnUrl: string;
  expiresAt: string;
}

const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_LOGIN_TIMEOUT_MS = 15 * 60 * 1000;

function samlError(
  code:
    | 'SAML_PROVIDER_NOT_CONFIGURED'
    | 'SAML_CONFIG_INVALID'
    | 'SAML_ASSERTION_INVALID'
    | 'SAML_LOGOUT_UNCONFIGURED'
    | 'INVALID_RETURN_URL'
    | 'INVALID_CALLBACK'
    | 'INVALID_STATE'
    | 'EXPIRED_CALLBACK'
    | 'INVALID_SESSION_ID',
  message: string,
): IdentityAccessError {
  return new IdentityAccessError(code, message);
}

function isConfigured(config: SamlAdapterConfig | undefined): config is SamlAdapterConfig & { driver: SamlDriver } {
  return Boolean(
    config?.driver &&
      typeof config.driver.buildAuthorizationRequest === 'function' &&
      typeof config.driver.verifyAssertion === 'function' &&
      typeof config.entryPoint === 'string' &&
      config.entryPoint.length > 0 &&
      typeof config.issuer === 'string' &&
      config.issuer.length > 0 &&
      typeof config.callbackUrl === 'string' &&
      config.callbackUrl.length > 0,
  );
}

/**
 * SAML is kept behind the same IdentityProvider boundary as OIDC. XML
 * signature verification belongs to a maintained SAML library behind
 * SamlDriver; this adapter only enforces transaction state, expiry, replay,
 * and claim shape. An unconfigured adapter fails closed on every operation.
 */
export class SamlAdapter implements IdentityProvider {
  private readonly config: SamlAdapterConfig | undefined;
  private readonly transactions = new Map<string, SamlTransaction>();
  private readonly now: () => Date;
  private readonly loginTimeoutMs: number;

  constructor(config?: SamlAdapterConfig) {
    this.config = config;
    this.now = config?.now ?? (() => new Date());
    const timeout = config?.loginTimeoutMs ?? DEFAULT_LOGIN_TIMEOUT_MS;
    if (!Number.isInteger(timeout) || timeout <= 0 || timeout > MAX_LOGIN_TIMEOUT_MS) {
      throw samlError('SAML_CONFIG_INVALID', 'loginTimeoutMs must be between 1ms and 15 minutes');
    }
    this.loginTimeoutMs = timeout;
  }

  private requireConfigured(): SamlAdapterConfig & { driver: SamlDriver } {
    if (!isConfigured(this.config)) {
      throw samlError(
        'SAML_PROVIDER_NOT_CONFIGURED',
        'SAML identity provider is not configured; failing closed',
      );
    }
    return this.config;
  }

  private pruneTransactions(): void {
    const now = this.now().getTime();
    for (const [state, transaction] of this.transactions) {
      if (Date.parse(transaction.expiresAt) <= now) this.transactions.delete(state);
    }
  }

  async beginLogin(returnUrl: string): Promise<LoginRedirect> {
    const config = this.requireConfigured();
    const parsedReturnUrl = ReturnUrlSchema.safeParse(returnUrl);
    if (!parsedReturnUrl.success) {
      throw samlError('INVALID_RETURN_URL', 'returnUrl must be a same-origin path');
    }
    this.pruneTransactions();
    const relayState = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.now().getTime() + this.loginTimeoutMs).toISOString();
    const request = await config.driver.buildAuthorizationRequest({
      relayState,
      returnUrl: parsedReturnUrl.data,
    });
    if (typeof request?.url !== 'string' || request.url.length === 0) {
      throw samlError('SAML_ASSERTION_INVALID', 'SAML driver returned no authorization URL');
    }
    this.transactions.set(relayState, {
      relayState,
      returnUrl: parsedReturnUrl.data,
      expiresAt,
    });
    return LoginRedirectSchema.parse({ url: request.url, state: relayState, expiresAt });
  }

  async handleCallback(input: unknown): Promise<VerifiedIdentity> {
    const config = this.requireConfigured();
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw samlError('INVALID_CALLBACK', 'SAML callback input must be an object');
    }
    const record = input as Record<string, unknown>;
    const samlResponse = record.SAMLResponse ?? record.samlResponse;
    const relayState = record.RelayState ?? record.relayState ?? record.state;
    if (typeof samlResponse !== 'string' || samlResponse.length === 0 || samlResponse.length > 1_000_000) {
      throw samlError('INVALID_CALLBACK', 'SAMLResponse is missing or invalid');
    }
    if (typeof relayState !== 'string' || relayState.length === 0 || relayState.length > 512) {
      throw samlError('INVALID_CALLBACK', 'SAML RelayState is missing or invalid');
    }
    const transaction = this.transactions.get(relayState);
    if (!transaction) {
      throw samlError('INVALID_STATE', 'SAML relay state is unknown or already used');
    }
    this.transactions.delete(relayState);
    if (Date.parse(transaction.expiresAt) <= this.now().getTime()) {
      throw samlError('EXPIRED_CALLBACK', 'SAML login transaction has expired');
    }
    let assertion: SamlAssertion;
    try {
      assertion = await config.driver.verifyAssertion({
        samlResponse,
        expectedRelayState: relayState,
      });
    } catch (cause) {
      throw new IdentityAccessError('SAML_ASSERTION_INVALID', 'SAML assertion verification failed', {
        cause,
      });
    }
    if (typeof assertion?.nameId !== 'string' || assertion.nameId.length === 0 || assertion.nameId.length > 255) {
      throw samlError('SAML_ASSERTION_INVALID', 'SAML assertion NameID is missing or invalid');
    }
    const parsed = VerifiedIdentitySchema.safeParse({
      subject: assertion.nameId,
      ...(assertion.email === undefined ? {} : { email: assertion.email }),
      ...(assertion.displayName === undefined ? {} : { displayName: assertion.displayName }),
      tenantHints: assertion.tenantHints ?? [],
      assurance: assertion.mfa === true ? 'MFA' : 'UNKNOWN',
    });
    if (!parsed.success) {
      throw samlError('SAML_ASSERTION_INVALID', 'SAML assertion claims are invalid');
    }
    return parsed.data;
  }

  async logout(sessionId: string): Promise<void> {
    const config = this.requireConfigured();
    if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 256) {
      throw samlError('INVALID_SESSION_ID', 'sessionId is required');
    }
    if (!config.driver.logout) {
      throw samlError(
        'SAML_LOGOUT_UNCONFIGURED',
        'SAML driver does not provide logout; failing closed',
      );
    }
    await config.driver.logout({ sessionId });
  }
}

export function createSamlAdapter(config?: SamlAdapterConfig): IdentityProvider {
  return new SamlAdapter(config);
}
