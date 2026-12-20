import { createHash, randomBytes } from 'node:crypto';
import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey, type JWK } from 'jose';
import { z } from 'zod';
import {
  IdentityAccessError,
  LoginRedirectSchema,
  ReturnUrlSchema,
  VerifiedIdentitySchema,
  type IdentityAccessErrorCode,
  type IdentityProvider,
  type LoginRedirect,
  type VerifiedIdentity,
} from '@doctest-forge/contracts';

export const OIDC_DISCOVERY_PATH = '/.well-known/openid-configuration';

/**
 * Protocol translation seam for the authorization-code exchange. The adapter
 * delegates the HTTP token request to this function and performs all ID token
 * verification itself, so token transport can be replaced or tested without
 * moving signature, issuer, audience, expiry, or nonce checks out of the
 * adapter.
 */
export interface OidcTokenExchangeInput {
  code: string;
  redirectUri: string;
  clientId: string;
  clientSecret?: string;
  tokenEndpoint: string;
  codeVerifier: string;
}

export interface OidcTokenExchangeResult {
  idToken: string;
}

export type OidcTokenExchange = (input: OidcTokenExchangeInput) => Promise<OidcTokenExchangeResult>;

export type OidcKeyResolver = JWTVerifyGetKey;

export interface OidcDiscovery {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri?: string;
  end_session_endpoint?: string;
  response_types_supported: string[];
  subject_types_supported: string[];
  id_token_signing_alg_values_supported: string[];
  code_challenge_methods_supported?: string[];
  token_endpoint_auth_methods_supported?: string[];
  grant_types_supported?: string[];
  scopes_supported?: string[];
}

export interface OidcJsonWebKeySet {
  keys: JWK[];
}

export interface OidcAdapterConfig {
  issuer: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  /** Validated discovery metadata; omit to fetch it from `${issuer}/.well-known/openid-configuration`. */
  discovery?: OidcDiscovery;
  discoveryUrl?: string;
  fetch?: typeof fetch;
  /** Static JWKS or a custom resolver; omit to resolve discovery's `jwks_uri` remotely. */
  jwks?: OidcJsonWebKeySet | OidcKeyResolver;
  /** Token request transport; omitted means the callback fails closed. */
  tokenExchange?: OidcTokenExchange;
  scopes?: string[];
  /** Asymmetric signing algorithms accepted for ID tokens. */
  allowedAlgorithms?: string[];
  loginTimeoutMs?: number;
  clockToleranceSeconds?: number;
  now?: () => Date;
}

interface OidcLoginTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  returnUrl: string;
  expiresAt: string;
}

/** The authorization request produced by beginLogin, validated before use. */
export const OIDC_AUTHORIZATION_REQUEST_SCHEMA = z.object({
  response_type: z.literal('code'),
  client_id: z.string(),
  redirect_uri: z.string(),
  scope: z.string(),
  state: z.string(),
  nonce: z.string(),
  code_challenge: z.string(),
  code_challenge_method: z.literal('S256'),
});

const DEFAULT_SCOPES = ['openid', 'profile', 'email'];
const DEFAULT_ALLOWED_ALGORITHMS = [
  'RS256',
  'RS384',
  'RS512',
  'ES256',
  'ES384',
  'ES512',
  'PS256',
  'PS384',
  'PS512',
  'EdDSA',
];
const ASYMMETRIC_ALGORITHM = /^(?:RS(?:256|384|512)|PS(?:256|384|512)|ES(?:256|384|512)|EdDSA)$/;
const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_LOGIN_TIMEOUT_MS = 15 * 60 * 1000;
const DISCOVERY_TIMEOUT_MS = 5000;

function oidcError(code: IdentityAccessErrorCode, message: string, cause?: unknown): IdentityAccessError {
  return new IdentityAccessError(code, message, cause === undefined ? undefined : { cause });
}

function parseHttpsUrl(value: unknown, field: string): URL {
  if (typeof value !== 'string' || value.length === 0) {
    throw oidcError('OIDC_CONFIG_INVALID', `${field} must be a non-empty URL`);
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch (cause) {
    throw oidcError('OIDC_CONFIG_INVALID', `${field} must be an absolute URL`, cause);
  }
  if (url.username || url.password) {
    throw oidcError('OIDC_CONFIG_INVALID', `${field} must not include credentials`);
  }
  if (url.protocol !== 'https:') {
    throw oidcError('OIDC_CONFIG_INVALID', `${field} must use https`);
  }
  return url;
}

function assertDiscoveryValid(discovery: OidcDiscovery, issuer: string): void {
  if (typeof discovery !== 'object' || discovery === null) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery metadata must be an object');
  }
  if (discovery.issuer !== issuer) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery issuer does not match the configured issuer');
  }
  parseHttpsUrl(discovery.authorization_endpoint, 'authorization_endpoint');
  parseHttpsUrl(discovery.token_endpoint, 'token_endpoint');
  if (
    !Array.isArray(discovery.id_token_signing_alg_values_supported) ||
    discovery.id_token_signing_alg_values_supported.length === 0 ||
    !discovery.id_token_signing_alg_values_supported.every((algorithm) => ASYMMETRIC_ALGORITHM.test(algorithm))
  ) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery must advertise supported asymmetric ID token algorithms');
  }
  if (!Array.isArray(discovery.response_types_supported) || !discovery.response_types_supported.includes('code')) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery must support the authorization code response type');
  }
  if (!Array.isArray(discovery.subject_types_supported) || !discovery.subject_types_supported.includes('public')) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery must support public subjects');
  }
  if (
    !Array.isArray(discovery.code_challenge_methods_supported) ||
    !discovery.code_challenge_methods_supported.includes('S256')
  ) {
    throw oidcError('OIDC_CONFIG_INVALID', 'discovery must support PKCE S256');
  }
  if (discovery.jwks_uri !== undefined) parseHttpsUrl(discovery.jwks_uri, 'jwks_uri');
  if (discovery.end_session_endpoint !== undefined) {
    parseHttpsUrl(discovery.end_session_endpoint, 'end_session_endpoint');
  }
}

function parseDiscoveryDocument(value: unknown): OidcDiscovery {
  if (typeof value !== 'object' || value === null) {
    throw new Error('discovery response must be an object');
  }
  const record = value as Record<string, unknown>;
  const stringArray = (field: string): string[] => {
    const candidate = record[field];
    if (!Array.isArray(candidate) || !candidate.every((entry) => typeof entry === 'string')) {
      throw new Error(`discovery ${field} must be a string array`);
    }
    return candidate;
  };
  const requiredString = (field: string): string => {
    const candidate = record[field];
    if (typeof candidate !== 'string' || candidate.length === 0) {
      throw new Error(`discovery ${field} must be a non-empty string`);
    }
    return candidate;
  };
  const optionalStringArray = (field: string): string[] | undefined =>
    record[field] === undefined ? undefined : stringArray(field);
  const optionalString = (field: string): string | undefined =>
    record[field] === undefined ? undefined : requiredString(field);

  return {
    issuer: requiredString('issuer'),
    authorization_endpoint: requiredString('authorization_endpoint'),
    token_endpoint: requiredString('token_endpoint'),
    jwks_uri: optionalString('jwks_uri'),
    end_session_endpoint: optionalString('end_session_endpoint'),
    response_types_supported: stringArray('response_types_supported'),
    subject_types_supported: stringArray('subject_types_supported'),
    id_token_signing_alg_values_supported: stringArray('id_token_signing_alg_values_supported'),
    code_challenge_methods_supported: optionalStringArray('code_challenge_methods_supported'),
    token_endpoint_auth_methods_supported: optionalStringArray('token_endpoint_auth_methods_supported'),
    grant_types_supported: optionalStringArray('grant_types_supported'),
    scopes_supported: optionalStringArray('scopes_supported'),
  };
}

function pkceChallenge(verifier: string): string {
  // RFC 7636 S256: BASE64URL(SHA-256(ASCII(code_verifier))).
  return createHash('sha256').update(verifier, 'ascii').digest('base64url');
}

function parseCallbackInput(
  input: unknown,
): { kind: 'code'; code: string; state: string } | { kind: 'error'; error: string; state: string } {
  if (typeof input !== 'object' || input === null) {
    throw oidcError('INVALID_CALLBACK', 'callback input must be an object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.state !== 'string' || record.state.length === 0 || record.state.length > 512) {
    throw oidcError('INVALID_CALLBACK', 'callback state is missing or invalid');
  }
  if (record.error !== undefined) {
    if (typeof record.error !== 'string' || record.error.length === 0) {
      throw oidcError('INVALID_CALLBACK', 'callback error must be a string');
    }
    return { kind: 'error', error: record.error, state: record.state };
  }
  if (typeof record.code !== 'string' || record.code.length === 0 || record.code.length > 4096) {
    throw oidcError('INVALID_CALLBACK', 'callback code is missing or invalid');
  }
  return { kind: 'code', code: record.code, state: record.state };
}

function mapVerifiedTokenClaims(payload: Record<string, unknown>): VerifiedIdentity {
  const subject = payload.sub;
  if (typeof subject !== 'string' || subject.length === 0 || subject.length > 255) {
    throw oidcError('INVALID_TOKEN', 'ID token subject is missing or invalid');
  }
  let email: string | undefined;
  if (payload.email !== undefined) {
    if (typeof payload.email !== 'string') {
      throw oidcError('INVALID_TOKEN', 'ID token email is invalid');
    }
    // An unverified email claim is never trusted as an identity attribute.
    if (payload.email_verified === true) {
      const parsedEmail = z.email().safeParse(payload.email);
      if (!parsedEmail.success) {
        throw oidcError('INVALID_TOKEN', 'ID token email is invalid');
      }
      email = parsedEmail.data;
    }
  }
  let displayName: string | undefined;
  if (payload.name !== undefined) {
    if (typeof payload.name !== 'string' || payload.name.trim().length === 0 || payload.name.length > 120) {
      throw oidcError('INVALID_TOKEN', 'ID token name is invalid');
    }
    displayName = payload.name;
  }
  let tenantHints: string[] = [];
  if (payload.tenant_hints !== undefined) {
    if (
      !Array.isArray(payload.tenant_hints) ||
      payload.tenant_hints.length > 20 ||
      !payload.tenant_hints.every((hint) => typeof hint === 'string' && hint.length > 0 && hint.length <= 120)
    ) {
      throw oidcError('INVALID_TOKEN', 'ID token tenant_hints is invalid');
    }
    tenantHints = payload.tenant_hints as string[];
  }
  const amr = Array.isArray(payload.amr)
    ? payload.amr.filter((entry): entry is string => typeof entry === 'string')
    : [];
  const acr = typeof payload.acr === 'string' ? payload.acr : undefined;
  const assurance: VerifiedIdentity['assurance'] =
    amr.includes('mfa') || acr === 'https://refeds.org/profile/mfa' || acr === 'mfa' ? 'MFA' : 'UNKNOWN';
  return {
    subject,
    ...(email === undefined ? {} : { email }),
    ...(displayName === undefined ? {} : { displayName }),
    tenantHints,
    assurance,
  };
}

export class OidcAdapter implements IdentityProvider {
  private readonly config: OidcAdapterConfig;
  private readonly discoveryPromise: Promise<OidcDiscovery>;
  private readonly keyResolverPromise: Promise<OidcKeyResolver>;
  private readonly transactions = new Map<string, OidcLoginTransaction>();
  private readonly now: () => Date;
  private readonly loginTimeoutMs: number;
  private readonly clockToleranceSeconds: number;

  constructor(config: OidcAdapterConfig) {
    this.config = config;
    this.now = config.now ?? (() => new Date());
    const timeout = config.loginTimeoutMs ?? DEFAULT_LOGIN_TIMEOUT_MS;
    if (!Number.isInteger(timeout) || timeout <= 0 || timeout > MAX_LOGIN_TIMEOUT_MS) {
      throw oidcError('OIDC_CONFIG_INVALID', 'loginTimeoutMs must be between 1ms and 15 minutes');
    }
    this.loginTimeoutMs = timeout;
    this.clockToleranceSeconds = config.clockToleranceSeconds ?? 60;
    if (
      !Number.isInteger(this.clockToleranceSeconds) ||
      this.clockToleranceSeconds < 0 ||
      this.clockToleranceSeconds > 300
    ) {
      throw oidcError('OIDC_CONFIG_INVALID', 'clockToleranceSeconds must be between 0 and 300');
    }
    this.validateConfiguration();
    this.discoveryPromise = this.resolveDiscovery();
    this.discoveryPromise.catch(() => undefined);
    this.keyResolverPromise = this.resolveKeys();
    this.keyResolverPromise.catch(() => undefined);
  }

  private validateConfiguration(): void {
    const config = this.config;
    const issuerUrl = parseHttpsUrl(config.issuer, 'issuer');
    if (issuerUrl.search || issuerUrl.hash) {
      throw oidcError('OIDC_CONFIG_INVALID', 'issuer must not include a query or fragment');
    }
    if (typeof config.clientId !== 'string' || config.clientId.length === 0) {
      throw oidcError('OIDC_CONFIG_INVALID', 'clientId is required');
    }
    parseHttpsUrl(config.redirectUri, 'redirectUri');
    if (config.discoveryUrl !== undefined) {
      parseHttpsUrl(config.discoveryUrl, 'discoveryUrl');
    }
    if (config.scopes !== undefined) {
      if (
        !Array.isArray(config.scopes) ||
        config.scopes.length === 0 ||
        config.scopes.some((scope) => typeof scope !== 'string' || !/^[A-Za-z0-9._:-]+$/.test(scope))
      ) {
        throw oidcError('OIDC_CONFIG_INVALID', 'scopes must be a non-empty list of scope tokens');
      }
      if (!config.scopes.includes('openid')) {
        throw oidcError('OIDC_CONFIG_INVALID', 'scopes must include openid');
      }
    }
    const algorithms = config.allowedAlgorithms ?? DEFAULT_ALLOWED_ALGORITHMS;
    if (
      !Array.isArray(algorithms) ||
      algorithms.length === 0 ||
      algorithms.some((algorithm) => typeof algorithm !== 'string' || !ASYMMETRIC_ALGORITHM.test(algorithm))
    ) {
      throw oidcError('OIDC_CONFIG_INVALID', 'allowedAlgorithms must contain only asymmetric signing algorithms');
    }
    if (config.discovery === undefined) return;
    assertDiscoveryValid(config.discovery, config.issuer);
    const advertised = config.discovery.id_token_signing_alg_values_supported;
    if (!algorithms.some((algorithm) => advertised.includes(algorithm))) {
      throw oidcError('OIDC_CONFIG_INVALID', 'discovery and configured allowedAlgorithms have no overlap');
    }
    if (
      config.clientSecret === undefined &&
      config.discovery.token_endpoint_auth_methods_supported !== undefined &&
      !config.discovery.token_endpoint_auth_methods_supported.includes('none')
    ) {
      throw oidcError('OIDC_CONFIG_INVALID', 'clientSecret is required for the advertised token auth methods');
    }
  }

  private async resolveDiscovery(): Promise<OidcDiscovery> {
    if (this.config.discovery) return this.config.discovery;
    const discoveryUrl = this.config.discoveryUrl ?? `${this.config.issuer}${OIDC_DISCOVERY_PATH}`;
    const fetchImpl = this.config.fetch ?? globalThis.fetch;
    let response: Response;
    try {
      response = await fetchImpl(discoveryUrl, {
        method: 'GET',
        headers: { accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
      });
    } catch (cause) {
      throw oidcError('OIDC_DISCOVERY_FAILED', 'OIDC discovery request failed', cause);
    }
    if (!response.ok) {
      throw oidcError('OIDC_DISCOVERY_FAILED', 'OIDC discovery returned a non-success status');
    }
    let document: unknown;
    try {
      document = await response.json();
    } catch (cause) {
      throw oidcError('OIDC_DISCOVERY_FAILED', 'OIDC discovery response is not valid JSON', cause);
    }
    let discovery: OidcDiscovery;
    try {
      discovery = parseDiscoveryDocument(document);
      assertDiscoveryValid(discovery, this.config.issuer);
    } catch (cause) {
      throw oidcError('OIDC_DISCOVERY_FAILED', 'OIDC discovery metadata is invalid', cause);
    }
    return discovery;
  }

  private async resolveKeys(): Promise<OidcKeyResolver> {
    if (typeof this.config.jwks === 'function') return this.config.jwks;
    if (this.config.jwks && 'keys' in this.config.jwks) {
      return createLocalJWKSet(this.config.jwks as never) as unknown as OidcKeyResolver;
    }
    const discovery = await this.discoveryPromise;
    if (!discovery.jwks_uri) {
      throw oidcError('OIDC_CONFIG_INVALID', 'discovery does not advertise a jwks_uri');
    }
    const remote = createRemoteJWKSet(new URL(discovery.jwks_uri), {
      timeoutDuration: 5000,
      cooldownDuration: 30_000,
      cacheMaxAge: 10 * 60 * 1000,
    });
    return remote as unknown as OidcKeyResolver;
  }

  private pruneTransactions(): void {
    const now = this.now().getTime();
    for (const [state, transaction] of this.transactions) {
      if (Date.parse(transaction.expiresAt) <= now) this.transactions.delete(state);
    }
  }

  async beginLogin(returnUrl: string): Promise<LoginRedirect> {
    const parsedReturnUrl = ReturnUrlSchema.safeParse(returnUrl);
    if (!parsedReturnUrl.success) {
      throw oidcError('INVALID_RETURN_URL', 'returnUrl must be a same-origin path');
    }
    const discovery = await this.discoveryPromise;
    this.pruneTransactions();
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.now().getTime() + this.loginTimeoutMs).toISOString();
    this.transactions.set(state, {
      state,
      nonce,
      codeVerifier,
      returnUrl: parsedReturnUrl.data,
      expiresAt,
    });
    const scope = (this.config.scopes ?? DEFAULT_SCOPES).join(' ');
    const url = new URL(discovery.authorization_endpoint);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.config.clientId);
    url.searchParams.set('redirect_uri', this.config.redirectUri);
    url.searchParams.set('scope', scope);
    url.searchParams.set('state', state);
    url.searchParams.set('nonce', nonce);
    const codeChallenge = pkceChallenge(codeVerifier);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    OIDC_AUTHORIZATION_REQUEST_SCHEMA.parse({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope,
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return LoginRedirectSchema.parse({
      url: url.toString(),
      state,
      nonce,
      expiresAt,
    });
  }

  async handleCallback(input: unknown): Promise<VerifiedIdentity> {
    const callback = parseCallbackInput(input);
    const transaction = this.transactions.get(callback.state);
    if (!transaction) {
      throw oidcError('INVALID_STATE', 'login state is unknown or has already been used');
    }
    // Consume state on first presentation, even on error or expiry.
    this.transactions.delete(callback.state);
    if (Date.parse(transaction.expiresAt) <= this.now().getTime()) {
      throw oidcError('EXPIRED_CALLBACK', 'login transaction has expired');
    }
    if (callback.kind === 'error') {
      throw oidcError('CALLBACK_REJECTED', 'identity provider rejected the login callback');
    }
    const discovery = await this.discoveryPromise;
    if (!this.config.tokenExchange) {
      throw oidcError(
        'TOKEN_EXCHANGE_FAILED',
        'no token exchange transport is configured; failing closed',
      );
    }
    let tokenResult: OidcTokenExchangeResult;
    try {
      tokenResult = await this.config.tokenExchange({
        code: callback.code,
        redirectUri: this.config.redirectUri,
        clientId: this.config.clientId,
        clientSecret: this.config.clientSecret,
        tokenEndpoint: discovery.token_endpoint,
        codeVerifier: transaction.codeVerifier,
      });
    } catch (cause) {
      throw oidcError('TOKEN_EXCHANGE_FAILED', 'authorization code exchange failed', cause);
    }
    if (typeof tokenResult?.idToken !== 'string' || tokenResult.idToken.length === 0) {
      throw oidcError('TOKEN_EXCHANGE_FAILED', 'token exchange returned no ID token');
    }
    let keyResolver: OidcKeyResolver;
    try {
      keyResolver = await this.keyResolverPromise;
    } catch (cause) {
      throw oidcError('INVALID_TOKEN', 'OIDC signing keys could not be resolved', cause);
    }
    const algorithms = this.config.allowedAlgorithms ?? DEFAULT_ALLOWED_ALGORITHMS;
    let payload: Record<string, unknown>;
    try {
      const verified = await jwtVerify(
        tokenResult.idToken,
        keyResolver,
        {
          issuer: this.config.issuer,
          audience: this.config.clientId,
          algorithms: algorithms as never,
          currentDate: this.now(),
          clockTolerance: this.clockToleranceSeconds,
          requiredClaims: ['sub', 'exp', 'iat'],
        },
      );
      payload = verified.payload as Record<string, unknown>;
    } catch (cause) {
      const joseCode = (cause as { code?: string } | undefined)?.code;
      if (joseCode === 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED' || joseCode === 'ERR_JWKS_NO_MATCHING_KEY') {
        throw oidcError('INVALID_SIGNATURE', 'ID token signature verification failed', cause);
      }
      if (joseCode === 'ERR_JWT_EXPIRED') {
        throw oidcError('EXPIRED_CALLBACK', 'ID token has expired', cause);
      }
      throw oidcError('INVALID_TOKEN', 'ID token validation failed', cause);
    }
    if (payload.nonce !== transaction.nonce) {
      throw oidcError('INVALID_NONCE', 'ID token nonce does not match the login transaction');
    }
    return VerifiedIdentitySchema.parse(mapVerifiedTokenClaims(payload));
  }

  async logout(sessionId: string): Promise<void> {
    if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 256) {
      throw oidcError('INVALID_SESSION_ID', 'sessionId is required');
    }
    // Session revocation is server-side in SessionService. RP-initiated
    // logout is optional and configured through discovery's end_session_endpoint
    // by the HTTP layer that owns redirects.
  }
}

export function createOidcAdapter(config: OidcAdapterConfig): IdentityProvider {
  return new OidcAdapter(config);
}

export function generatePkceChallenge(verifier: string): string {
  return pkceChallenge(verifier);
}
