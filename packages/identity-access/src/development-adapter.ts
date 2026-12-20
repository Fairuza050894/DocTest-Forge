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

export interface DevelopmentIdentity {
  subject: string;
  email: string;
  displayName?: string;
  tenantHints?: string[];
}

export interface DevelopmentAdapterOptions {
  nodeEnv: 'development' | 'test' | 'production' | string | undefined;
  identities: DevelopmentIdentity[];
  /** Direct process environment used for defense-in-depth production checks. */
  runtimeEnv?: Record<string, string | undefined>;
  loginTimeoutMs?: number;
  now?: () => Date;
}

interface DevelopmentTransaction {
  subject: string;
  returnUrl: string;
  expiresAt: string;
}

const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60 * 1000;
const MAX_LOGIN_TIMEOUT_MS = 15 * 60 * 1000;

function devError(
  code:
    | 'DEV_IDENTITY_FORBIDDEN'
    | 'DEV_IDENTITY_CONFIG_INVALID'
    | 'INVALID_RETURN_URL'
    | 'INVALID_CALLBACK'
    | 'INVALID_STATE'
    | 'EXPIRED_CALLBACK'
    | 'INVALID_SESSION_ID',
  message: string,
): IdentityAccessError {
  return new IdentityAccessError(code, message);
}

function assertDevelopmentEnvironment(
  nodeEnv: string | undefined,
  runtimeEnv: Record<string, string | undefined> | undefined,
): void {
  if (nodeEnv !== 'development' && nodeEnv !== 'test') {
    throw devError(
      'DEV_IDENTITY_FORBIDDEN',
      'development identity is only permitted when NODE_ENV is development or test',
    );
  }
  if (runtimeEnv && runtimeEnv.NODE_ENV === 'production') {
    throw devError(
      'DEV_IDENTITY_FORBIDDEN',
      'development identity cannot be enabled while the runtime environment is production',
    );
  }
}

/**
 * Local-only identity adapter. It is visibly marked as development on every
 * redirect and verified identity, and refuses construction for production or
 * any environment other than development/test.
 */
export class DevelopmentAdapter implements IdentityProvider {
  private readonly identities: Map<string, DevelopmentIdentity>;
  private readonly transactions = new Map<string, DevelopmentTransaction>();
  private readonly loginTimeoutMs: number;
  private readonly now: () => Date;

  constructor(options: DevelopmentAdapterOptions) {
    assertDevelopmentEnvironment(options.nodeEnv, options.runtimeEnv ?? process.env);
    if (!Array.isArray(options.identities) || options.identities.length === 0) {
      throw devError('DEV_IDENTITY_CONFIG_INVALID', 'at least one development identity is required');
    }
    const timeout = options.loginTimeoutMs ?? DEFAULT_LOGIN_TIMEOUT_MS;
    if (!Number.isInteger(timeout) || timeout <= 0 || timeout > MAX_LOGIN_TIMEOUT_MS) {
      throw devError(
        'DEV_IDENTITY_CONFIG_INVALID',
        'loginTimeoutMs must be between 1ms and 15 minutes',
      );
    }
    this.loginTimeoutMs = timeout;
    this.now = options.now ?? (() => new Date());
    this.identities = new Map();
    for (const identity of options.identities) {
      if (
        typeof identity.subject !== 'string' ||
        identity.subject.length === 0 ||
        identity.subject.length > 255 ||
        typeof identity.email !== 'string' ||
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(identity.email) ||
        (identity.displayName !== undefined &&
          (typeof identity.displayName !== 'string' ||
            identity.displayName.trim().length === 0 ||
            identity.displayName.length > 120)) ||
        (identity.tenantHints !== undefined &&
          (!Array.isArray(identity.tenantHints) ||
            identity.tenantHints.length > 20 ||
            identity.tenantHints.some(
              (hint) => typeof hint !== 'string' || hint.length === 0 || hint.length > 120,
            )))
      ) {
        throw devError('DEV_IDENTITY_CONFIG_INVALID', 'development identity configuration is invalid');
      }
      if (this.identities.has(identity.subject)) {
        throw devError('DEV_IDENTITY_CONFIG_INVALID', 'development identity subjects must be unique');
      }
      this.identities.set(identity.subject, {
        subject: identity.subject,
        email: identity.email,
        displayName: identity.displayName ?? `Development ${identity.subject}`,
        tenantHints: [...(identity.tenantHints ?? [])],
      });
    }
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
      throw devError('INVALID_RETURN_URL', 'returnUrl must be a same-origin path');
    }
    const subject = [...this.identities.keys()][0]!;
    this.pruneTransactions();
    const state = randomBytes(32).toString('base64url');
    const expiresAt = new Date(this.now().getTime() + this.loginTimeoutMs).toISOString();
    this.transactions.set(state, { subject, returnUrl: parsedReturnUrl.data, expiresAt });
    const parameters = new URLSearchParams({ state, subject });
    return LoginRedirectSchema.parse({
      url: `/auth/development/login?${parameters.toString()}`,
      state,
      expiresAt,
      development: true,
      notice: 'Development identity is enabled. This login method is NOT FOR PRODUCTION use.',
    });
  }

  async handleCallback(input: unknown): Promise<VerifiedIdentity> {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw devError('INVALID_CALLBACK', 'development callback input must be an object');
    }
    const record = input as Record<string, unknown>;
    if (typeof record.state !== 'string' || record.state.length === 0 || record.state.length > 512) {
      throw devError('INVALID_CALLBACK', 'development callback state is missing or invalid');
    }
    if (typeof record.subject !== 'string' || record.subject.length === 0) {
      throw devError('INVALID_CALLBACK', 'development callback subject is missing or invalid');
    }
    const transaction = this.transactions.get(record.state);
    if (!transaction) {
      throw devError('INVALID_STATE', 'development login state is unknown or already used');
    }
    this.transactions.delete(record.state);
    if (Date.parse(transaction.expiresAt) <= this.now().getTime()) {
      throw devError('EXPIRED_CALLBACK', 'development login transaction has expired');
    }
    if (transaction.subject !== record.subject) {
      throw devError('INVALID_CALLBACK', 'development callback subject does not match the transaction');
    }
    const identity = this.identities.get(record.subject);
    if (!identity) {
      throw devError('INVALID_CALLBACK', 'development identity is not configured');
    }
    // Only server-side configured identity fields are returned. Any client
    // email, displayName, tenantHints, roles, or assurance fields are ignored.
    return VerifiedIdentitySchema.parse({
      subject: identity.subject,
      email: identity.email,
      displayName: identity.displayName,
      tenantHints: identity.tenantHints,
      assurance: 'UNKNOWN',
      development: true,
    });
  }

  async logout(sessionId: string): Promise<void> {
    if (typeof sessionId !== 'string' || sessionId.length === 0 || sessionId.length > 256) {
      throw devError('INVALID_SESSION_ID', 'sessionId is required');
    }
  }
}

export function createDevelopmentAdapter(options: DevelopmentAdapterOptions): IdentityProvider {
  return new DevelopmentAdapter(options);
}
