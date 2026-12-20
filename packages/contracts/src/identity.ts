import { z } from 'zod';
import { TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';

/**
 * Role names are a fixed system vocabulary owned by identity-access; the
 * contract keeps them as non-empty strings until that module seeds them.
 */
export const RoleNameSchema = z.string().min(1).max(60);
export type RoleName = z.infer<typeof RoleNameSchema>;

export const CurrentUserSchema = z.strictObject({
  id: UserIdSchema,
  email: z.email(),
  displayName: z.string().min(1),
  tenantId: TenantIdSchema,
  workspaceIds: z.array(WorkspaceIdSchema).optional(),
  roles: z.array(RoleNameSchema).min(1),
});
export type CurrentUser = z.infer<typeof CurrentUserSchema>;
