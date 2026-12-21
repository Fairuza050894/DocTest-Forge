import { z } from 'zod';
import type { PoolClient } from 'pg';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type TenantId,
  type UserId,
} from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';

const MemberRowSchema = z.object({
  role_name: z.string().min(1).max(60),
  workspace_id: WorkspaceIdSchema.nullable(),
  project_id: ProjectIdSchema.nullable(),
});

export interface MembershipGrant {
  role: string;
  workspaceId: z.infer<typeof WorkspaceIdSchema> | null;
  projectId: z.infer<typeof ProjectIdSchema> | null;
}

export type TenantRunner = <T>(
  tenantId: string,
  work: (client: PoolClient) => Promise<T>,
) => Promise<T>;

export interface MembershipDirectoryOptions {
  /** Tenant-scoped transaction runner; defaults to the database package's `withTenantTransaction`. */
  runInTenant?: TenantRunner;
}

/**
 * Reads a user's memberships for one tenant. The user and tenant come from a
 * verified session; no client-supplied role, workspace, or project claim is
 * read here.
 */
export class MembershipDirectory {
  private readonly runInTenant: TenantRunner;

  constructor(options: MembershipDirectoryOptions = {}) {
    this.runInTenant = options.runInTenant ?? withTenantTransaction;
  }

  async listForUser(tenantId: TenantId, userId: UserId): Promise<MembershipGrant[]> {
    const parsedTenant = TenantIdSchema.parse(tenantId);
    const parsedUser = UserIdSchema.parse(userId);
    return this.runInTenant(parsedTenant, async (client) => {
      const { rows } = await client.query<z.infer<typeof MemberRowSchema>>(
        `select r.name as role_name, m.workspace_id, m.project_id
         from memberships m
         join roles r on r.id = m.role_id
         where m.tenant_id = $1 and m.user_id = $2
         order by m.created_at, m.id`,
        [parsedTenant, parsedUser],
      );
      return rows.map((row) => {
        const parsed = MemberRowSchema.parse(row);
        return {
          role: parsed.role_name,
          workspaceId: parsed.workspace_id,
          projectId: parsed.project_id,
        };
      });
    });
  }
}
