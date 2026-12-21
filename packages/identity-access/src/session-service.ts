import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Pool, PoolClient } from 'pg';
import {
  IdentityAccessError,
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  VerifiedIdentitySchema,
  WorkspaceIdSchema,
  type TenantId,
  type UserId,
  type VerifiedIdentity,
  type WorkspaceId,
} from '@doctest-forge/contracts';
import { configureDatabase, withTenantTransaction } from '@doctest-forge/database';
import { ClaimMapper, type TenantRunner } from './claim-mapper.js';

export const DEFAULT_SESSION_COOKIE_NAME = '__Host-doctest_session';
export const DEFAULT_SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const MAX_SESSION_LIFETIME_MS = 24 * 60 * 60 * 1000;
const COOKIE_NAME_PATTERN = /^__Host-[A-Za-z0-9_-]+$/;
const TOKEN_PATTERN = /^v1\.([0-9a-f-]{36})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/;

export interface SessionCookie {
  name: string;
  value: string;
  httpOnly: true;
  secure: true;
  sameSite: 'lax';
  path: '/';
  maxAge: number;
  expires: string;
}

export interface SessionCookieInput {
  token: string;
  expiresAt: string;
  maxAge: number;
  name?: string;
}

export interface SessionMembership {
  role: string;
  workspaceId: WorkspaceId | null;
  projectId: import('@doctest-forge/contracts').ProjectId | null;
}

export interface Session {
  /** Opaque server-side session handle (`sess_<tenantId>_<sessionRowId>`). */
  id: string;
  tenantId: TenantId;
  userId: UserId;
  token: string;
  expiresAt: string;
  cookie: SessionCookie;
}

export interface ResolvedSession {
  id: string;
  tenantId: TenantId;
  userId: UserId;
  user: {
    id: UserId;
    tenantId: TenantId;
    email: string;
    displayName: string;
  };
  roles: string[];
  workspaceIds: WorkspaceId[];
  memberships: SessionMembership[];
  expiresAt: string;
}

export interface SessionServiceOptions {
  claimMapper?: Pick<ClaimMapper, 'resolve'>;
  runInTenant?: TenantRunner;
  pool?: Pool;
  maxLifetimeMs?: number;
  cookieName?: string;
  now?: () => Date;
}

interface SessionLookupRow {
  id: string;
  tenant_id: string;
  user_id: string;
  expires_at: Date | string;
  revoked_at: Date | string | null;
  email: string;
  display_name: string;
}

interface MembershipLookupRow {
  role_name: string;
  workspace_id: string | null;
  project_id: string | null;
}

function sessionError(
  code:
    | 'SESSION_CONFIG_INVALID'
    | 'INVALID_SESSION_ID'
    | 'INVALID_SESSION_TOKEN'
    | 'SESSION_DEPENDENCIES_MISSING',
  message: string,
): IdentityAccessError {
  return new IdentityAccessError(code, message);
}

export function buildSessionCookie(input: SessionCookieInput): SessionCookie {
  const name = input.name ?? DEFAULT_SESSION_COOKIE_NAME;
  if (!COOKIE_NAME_PATTERN.test(name)) {
    throw sessionError('SESSION_CONFIG_INVALID', 'session cookie must be a __Host- cookie name');
  }
  if (!/^[A-Za-z0-9._~-]+$/.test(input.token)) {
    throw sessionError('INVALID_SESSION_TOKEN', 'session cookie token contains unsafe characters');
  }
  const expiresAt = Date.parse(input.expiresAt);
  if (!Number.isFinite(expiresAt)) {
    throw sessionError('SESSION_CONFIG_INVALID', 'session cookie expiry must be an ISO timestamp');
  }
  if (!Number.isInteger(input.maxAge) || input.maxAge <= 0) {
    throw sessionError('SESSION_CONFIG_INVALID', 'session cookie maxAge must be a positive integer');
  }
  return {
    name,
    value: input.token,
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: input.maxAge,
    expires: new Date(expiresAt).toISOString(),
  };
}

export function serializeSessionCookie(cookie: SessionCookie): string {
  const parts = [
    `${cookie.name}=${cookie.value}`,
    `Path=${cookie.path}`,
    `Max-Age=${cookie.maxAge}`,
    `Expires=${new Date(cookie.expires).toUTCString()}`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
  ];
  return parts.join('; ');
}

export function serializeClearSessionCookie(name = DEFAULT_SESSION_COOKIE_NAME): string {
  if (!COOKIE_NAME_PATTERN.test(name)) {
    throw sessionError('SESSION_CONFIG_INVALID', 'session cookie must be a __Host- cookie name');
  }
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`;
}

/**
 * Short-lived opaque session tokens: `v1.<tenantId>.<sessionRowId>.<secret>`.
 * Only SHA-256(token) is stored. The secret is never persisted and browser
 * storage is never involved: callers receive an HttpOnly, Secure, SameSite
 * cookie.
 */
export class SessionService {
  private readonly claimMapper?: Pick<ClaimMapper, 'resolve'>;
  private readonly runInTenant: TenantRunner;
  private readonly maxLifetimeMs: number;
  private readonly cookieName: string;
  private readonly now: () => Date;

  constructor(options: SessionServiceOptions = {}) {
    this.claimMapper = options.claimMapper;
    this.now = options.now ?? (() => new Date());
    const maxLifetimeMs = options.maxLifetimeMs ?? DEFAULT_SESSION_LIFETIME_MS;
    if (
      !Number.isInteger(maxLifetimeMs) ||
      maxLifetimeMs <= 0 ||
      maxLifetimeMs > MAX_SESSION_LIFETIME_MS
    ) {
      throw sessionError(
        'SESSION_CONFIG_INVALID',
        'maxLifetimeMs must be a positive integer no greater than 24 hours',
      );
    }
    this.maxLifetimeMs = maxLifetimeMs;
    this.cookieName = options.cookieName ?? DEFAULT_SESSION_COOKIE_NAME;
    if (!COOKIE_NAME_PATTERN.test(this.cookieName)) {
      throw sessionError('SESSION_CONFIG_INVALID', 'session cookie must be a __Host- cookie name');
    }
    const configuredRunner = options.runInTenant;
    const pool = options.pool;
    this.runInTenant =
      configuredRunner ??
      (async <T,>(tenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> => {
        if (pool) configureDatabase(pool);
        return withTenantTransaction(tenantId, work);
      });
  }

  async create(input: VerifiedIdentity): Promise<Session> {
    if (!this.claimMapper) {
      throw sessionError(
        'SESSION_DEPENDENCIES_MISSING',
        'claimMapper is required to create a session',
      );
    }
    const parsed = VerifiedIdentitySchema.safeParse(input);
    if (!parsed.success) {
      throw new IdentityAccessError('INVALID_IDENTITY', 'verified identity is malformed');
    }
    const mapped = await this.claimMapper.resolve(parsed.data);
    const tenantId = mapped.tenant.id;
    const userId = mapped.user.id;
    const sessionRowId = randomUUID();
    const secret = randomBytes(32).toString('base64url');
    const token = `v1.${tenantId}.${sessionRowId}.${secret}`;
    const tokenHash = sha256Hex(token);
    const createdAt = this.now();
    const expiresAtDate = new Date(createdAt.getTime() + this.maxLifetimeMs);
    const expiresAt = expiresAtDate.toISOString();

    await this.runInTenant(tenantId, async (client) => {
      await client.query(
        `insert into sessions (id, tenant_id, user_id, token_hash, expires_at, created_at, last_seen_at)
         values ($1, $2, $3, $4, $5, $6, $6)`,
        [sessionRowId, tenantId, userId, tokenHash, expiresAt, createdAt],
      );
    });

    const cookie = buildSessionCookie({
      token,
      expiresAt,
      maxAge: Math.max(1, Math.floor(this.maxLifetimeMs / 1000)),
      name: this.cookieName,
    });
    return {
      id: `sess_${tenantId}_${sessionRowId}`,
      tenantId,
      userId,
      token,
      expiresAt,
      cookie,
    };
  }

  async resolve(token: string): Promise<ResolvedSession | null> {
    if (typeof token !== 'string') return null;
    const match = TOKEN_PATTERN.exec(token);
    if (!match) return null;
    const tenantParsed = TenantIdSchema.safeParse(match[1]);
    if (!tenantParsed.success) return null;
    const tenantId = tenantParsed.data;
    const sessionRowParsed = z.uuid().safeParse(match[2]);
    if (!sessionRowParsed.success) return null;
    const sessionRowId = sessionRowParsed.data;
    const tokenHash = sha256Hex(token);

    return this.runInTenant(tenantId, async (client) => {
      const result = await client.query<SessionLookupRow>(
        `select s.id, s.tenant_id, s.user_id, s.expires_at, s.revoked_at,
                u.email, u.display_name
         from sessions s
         join users u on u.tenant_id = s.tenant_id and u.id = s.user_id
         where s.tenant_id = $1 and s.id = $2 and s.token_hash = $3`,
        [tenantId, sessionRowId, tokenHash],
      );
      const row = result.rows[0];
      if (!row || row.revoked_at !== null) return null;
      const expiresAt = new Date(row.expires_at);
      if (expiresAt.getTime() <= this.now().getTime()) return null;

      const memberships = await client.query<MembershipLookupRow>(
        `select r.name as role_name, m.workspace_id, m.project_id
         from memberships m
         join roles r on r.id = m.role_id
         where m.tenant_id = $1 and m.user_id = $2
         order by m.created_at, m.id`,
        [tenantId, row.user_id],
      );
      if (memberships.rows.length === 0) return null;
      const roles = [...new Set(memberships.rows.map((membership) => membership.role_name))];
      const workspaceIds = [
        ...new Set(
          memberships.rows
            .map((membership) => membership.workspace_id)
            .filter((workspaceId): workspaceId is string => workspaceId !== null)
            .map((workspaceId) => WorkspaceIdSchema.parse(workspaceId)),
        ),
      ];
      const sessionMemberships: SessionMembership[] = memberships.rows.map((membership) => ({
        role: membership.role_name,
        workspaceId:
          membership.workspace_id === null
            ? null
            : WorkspaceIdSchema.parse(membership.workspace_id),
        projectId:
          membership.project_id === null
            ? null
            : (ProjectIdSchema.parse(membership.project_id) as import('@doctest-forge/contracts').ProjectId),
      }));
      const userId = UserIdSchema.parse(row.user_id);
      return {
        id: `sess_${tenantId}_${sessionRowId}`,
        tenantId,
        userId,
        user: {
          id: userId,
          tenantId,
          email: row.email,
          displayName: row.display_name,
        },
        roles,
        workspaceIds,
        memberships: sessionMemberships,
        expiresAt: expiresAt.toISOString(),
      };
    });
  }

  async revoke(sessionId: string): Promise<void> {
    const parsed = parseSessionHandle(sessionId);
    if (!parsed) {
      throw sessionError('INVALID_SESSION_ID', 'sessionId is not a valid session handle');
    }
    await this.runInTenant(parsed.tenantId, async (client) => {
      await client.query(
        `update sessions set revoked_at = now()
         where tenant_id = $1 and id = $2 and revoked_at is null`,
        [parsed.tenantId, parsed.sessionRowId],
      );
    });
  }
}

function parseSessionHandle(
  sessionId: string,
): { tenantId: TenantId; sessionRowId: string } | null {
  if (typeof sessionId !== 'string') return null;
  const match = /^sess_([0-9a-f-]{36})_([0-9a-f-]{36})$/.exec(sessionId);
  if (!match) return null;
  const tenantId = TenantIdSchema.safeParse(match[1]);
  if (!tenantId.success) return null;
  const sessionRowParsed = z.uuid().safeParse(match[2]);
  if (!sessionRowParsed.success) return null;
  return { tenantId: tenantId.data, sessionRowId: sessionRowParsed.data };
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function createSessionService(options: SessionServiceOptions = {}): SessionService {
  return new SessionService(options);
}

export const SessionTokenPattern = z.string().regex(TOKEN_PATTERN);
