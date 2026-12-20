import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, WorkspaceIdSchema } from './ids.js';
import { ListPageQuerySchema } from './pagination.js';

/** Permission names are resolved by identity-access; contracts only fix their shape. */
export const PermissionNameSchema = z.string().regex(/^[a-z][a-z0-9]*:[a-z][a-zA-Z0-9]*$/);
export type PermissionName = z.infer<typeof PermissionNameSchema>;

export const CreateProjectInputSchema = z.strictObject({
  name: z.string().min(1).max(120).regex(/\S/),
  description: z.string().max(2000).optional(),
  workspaceId: WorkspaceIdSchema,
});
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

export const ProjectSchema = z.strictObject({
  id: ProjectIdSchema,
  tenantId: TenantIdSchema,
  workspaceId: WorkspaceIdSchema,
  name: z.string().min(1).max(120),
  description: z.string().max(2000).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  permissions: z.array(PermissionNameSchema),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ListProjectsQuerySchema = ListPageQuerySchema.extend({
  workspaceId: WorkspaceIdSchema.optional(),
  search: z.string().min(1).max(120).regex(/\S/).optional(),
});
export type ListProjectsQuery = z.infer<typeof ListProjectsQuerySchema>;
