import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { serializeClearSessionCookie } from '@doctest-forge/identity-access';
import { CsrfError, ForbiddenError, UnauthenticatedError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, RequestLike, ResponseLike } from '../common/http-types.js';

const processCsrfSecret = randomBytes(32);

function defaultCsrfToken(sessionId: string): string {
  return createHmac('sha256', processCsrfSecret).update(sessionId).digest('base64url');
}

export interface AuthControllerOptions {
  sessionService: {
    resolve(token: string): Promise<{
      id: string;
      tenantId: string;
      userId: string;
      user: { id: string; tenantId: string; email: string; displayName: string };
      roles: string[];
      workspaceIds: string[];
      expiresAt: string;
    } | null>;
    revoke(sessionId: string): Promise<void>;
  };
  cookieName: string;
  /** Stateless per-process default; tests or deployments may inject a shared implementation. */
  csrfTokenFactory?: (sessionId: string) => string;
}

/**
 * Authentication boundary for the API. Only the server-side session cookie is
 * read; identity headers, roles, and tenant IDs supplied by clients are never
 * trusted.
 */
export class AuthController {
  private readonly sessions: AuthControllerOptions['sessionService'];
  private readonly cookieName: string;
  private readonly csrfTokenFactory: (sessionId: string) => string;

  constructor(options: AuthControllerOptions) {
    this.sessions = options.sessionService;
    this.cookieName = options.cookieName;
    this.csrfTokenFactory = options.csrfTokenFactory ?? defaultCsrfToken;
  }

  async authenticate(request: RequestLike): Promise<AuthenticatedRequestContext> {
    const cookieHeader = request.headers.cookie;
    const token = readCookie(
      Array.isArray(cookieHeader) ? cookieHeader[0] : cookieHeader,
      this.cookieName,
    );
    if (!token) throw new UnauthenticatedError();
    const session = await this.sessions.resolve(token);
    if (!session) throw new UnauthenticatedError();
    return { session, csrfToken: this.csrfTokenFactory(session.id) };
  }

  assertCsrf(request: RequestLike, context: AuthenticatedRequestContext): void {
    const provided = request.headers['x-csrf-token'];
    const token = Array.isArray(provided) ? provided[0] : provided;
    const expected = Buffer.from(context.csrfToken);
    const actual = Buffer.from(token ?? '');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new CsrfError();
    }
  }

  async currentUser(request: RequestLike): Promise<ResponseLike> {
    const context = await this.authenticate(request);
    const { session } = context;
    return {
      status: 200,
      headers: { 'x-csrf-token': context.csrfToken },
      body: {
        id: session.user.id,
        email: session.user.email,
        displayName: session.user.displayName,
        tenantId: session.tenantId,
        workspaceIds: session.workspaceIds,
        roles: session.roles,
      },
    };
  }

  async logout(request: RequestLike): Promise<ResponseLike> {
    const context = await this.authenticate(request);
    this.assertCsrf(request, context);
    await this.sessions.revoke(context.session.id);
    return {
      status: 204,
      headers: { 'set-cookie': serializeClearSessionCookie(this.cookieName) },
    };
  }
}


function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [cookieName, ...rest] = part.trim().split('=');
    if (cookieName === name) return rest.join('=') || null;
  }
  return null;
}

export { ForbiddenError, UnauthenticatedError };
