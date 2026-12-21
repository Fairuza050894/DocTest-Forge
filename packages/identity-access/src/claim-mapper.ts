import { z } from 'zod';
import type { Pool, PoolClient } from 'pg';
import {
  IdentityAccessError,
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

export type TenantRunner = <T>(
  tenantId: string,
  work: (client: PoolClient) => Promise<T>,
) => Promise<T>;

/** Optional directory used to map external tenant hints (for example slugs) to local tenant IDs. */
export interface TenantDirectory {
  resolveTenantId(hint: string): Promise<string | null>;
}

export interface ClaimMapperOptions {
  /** Transaction runner scoped to the tenant; defaults to the database package's `withTenantTransaction`. */
  runInTenant?: TenantRunner;
  /** Convenience for tests/tools: configures the database package's pool and uses `withTenantTransaction`. */
  pool?: Pool;
  tenantDirectory?: TenantDirectory;
}

export interface MappedMembership {
  id: string;
  roleId: string;
  roleName: string;
  workspaceId: WorkspaceId | null;
  projectId: string | null;
}

export interface MappedIdentity {
  tenant: {
    id: TenantId;
    slug: string;
    name: string;
  };
  user: {
    id: UserId;
    tenantId: TenantId;
    email: string;
    displayName: string;
  };
  memberships: MappedMembership[];
  subject: string;
  assurance: VerifiedIdentity['assurance'];
  tenantHints: string[];
}

interface UserRow {
  id: string;
  tenant_id: string;
  email: string;
  display_name: string;
  tenant_slug: string;
  tenant_name: string;
}

interface MembershipRow {
  id: string;
  role_id: string;
  role_name: string;
  workspace_id: string | null;
  project_id: string | null;
}

/**
 * Resolves a verified identity into local tenant/user/memberships. Client
 * tenant, workspace, project, role, and membership claims are never read: the
 * only inputs used are the provider-verified identity and database rows read
 * inside a transaction scoped to the candidate tenant.
 */
export class ClaimMapper {
  private readonly runInTenant: TenantRunner;
  private readonly tenantDirectory?: TenantDirectory;

  constructor(options: ClaimMapperOptions = {}) {
    this.tenantDirectory = options.tenantDirectory;
    this.runInTenant =
      options.runInTenant ??
      (async <T,>(tenantId: string, work: (client: PoolClient) => Promise<T>): Promise<T> => {
        if (options.pool) configureDatabase(options.pool);
        return withTenantTransaction(tenantId, work);
      });
  }

  async resolve(input: VerifiedIdentity): Promise<MappedIdentity> {
    const parsed = VerifiedIdentitySchema.safeParse(input);
    if (!parsed.success) {
      throw new IdentityAccessError('INVALID_IDENTITY', 'verified identity is malformed');
    }
    const identity = parsed.data;
    if (!identity.email) {
      throw new IdentityAccessError(
        'IDENTITY_EMAIL_REQUIRED',
        'a verified email is required to resolve a local membership',
      );
    }
    if (identity.tenantHints.length === 0) {
      throw new IdentityAccessError(
        'TENANT_HINT_REQUIRED',
        'at least one provider-verified tenant hint is required',
      );
    }
    for (const hint of identity.tenantHints) {
      const tenantId = await this.resolveTenantId(hint);
      if (!tenantId) continue;
      const mapped = await this.resolveInTenant(tenantId, identity);
      if (mapped) return mapped;
    }
    throw new IdentityAccessError('IDENTITY_NOT_PROVISIONED', 'identity has no local membership');
  }

  private async resolveTenantId(hint: string): Promise<TenantId | null> {
    if (this.tenantDirectory) {
      const resolved = await this.tenantDirectory.resolveTenantId(hint);
      if (!resolved) return null;
      const parsed = TenantIdSchema.safeParse(resolved);
      return parsed.success ? parsed.data : null;
    }
    const parsed = TenantIdSchema.safeParse(hint);
    return parsed.success ? parsed.data : null;
  }

  private async resolveInTenant(
    tenantId: TenantId,
    identity: VerifiedIdentity,
  ): Promise<MappedIdentity | null> {
    if (!identity.email) return null;
    const normalizedEmail = identity.email.toLowerCase();
    return this.runInTenant(tenantId, async (client) => {
      const userResult = await client.query<UserRow>(
        `select u.id, u.tenant_id, u.email, u.display_name,
                t.slug as tenant_slug, t.name as tenant_name
         from users u
         join tenants t on t.id = u.tenant_id
         where u.tenant_id = $1 and u.email = $2`,
        [tenantId, normalizedEmail],
      );
      const user = userResult.rows[0];
      if (!user) return null;

      const membershipResult = await client.query<MembershipRow>(
        `select m.id, m.role_id, r.name as role_name, m.workspace_id, m.project_id
         from memberships m
         join roles r on r.id = m.role_id
         where m.tenant_id = $1 and m.user_id = $2
         order by m.created_at, m.id`,
        [tenantId, user.id],
      );
      if (membershipResult.rows.length === 0) return null;

      const userId = UserIdSchema.parse(user.id);
      const membershipTenantId = TenantIdSchema.parse(user.tenant_id);
      return {
        tenant: {
          id: membershipTenantId,
          slug: user.tenant_slug,
          name: user.tenant_name,
        },
        user: {
          id: userId,
          tenantId: membershipTenantId,
          email: user.email,
          displayName: user.display_name,
        },
        memberships: membershipResult.rows.map((row: MembershipRow) => ({
          id: row.id,
          roleId: row.role_id,
          roleName: row.role_name,
          workspaceId: row.workspace_id === null ? null : WorkspaceIdSchema.parse(row.workspace_id),
          projectId: row.project_id,
        })),
        subject: identity.subject,
        assurance: identity.assurance,
        tenantHints: identity.tenantHints,
      };
    });
  }
}

export function createClaimMapper(options: ClaimMapperOptions = {}): ClaimMapper {
  return new ClaimMapper(options);
}

export async function mapClaims(
  identity: VerifiedIdentity,
  options: ClaimMapperOptions = {},
): Promise<MappedIdentity> {
  return new ClaimMapper(options).resolve(identity);
}

export const MappedIdentitySchema = z.object({
  tenant: z.object({
    id: TenantIdSchema,
    slug: z.string(),
    name: z.string(),
  }),
  user: z.object({
    id: UserIdSchema,
    tenantId: TenantIdSchema,
    email: z.email(),
    displayName: z.string().min(1),
  }),
  memberships: z.array(
    z.object({
      id: z.string(),
      roleId: z.string(),
      roleName: z.string(),
      workspaceId: WorkspaceIdSchema.nullable(),
      projectId: z.string().nullable(),
    }),
  ),
  subject: z.string().min(1),
  assurance: z.enum(['MFA', 'UNKNOWN']),
  tenantHints: z.array(z.string()),
});
