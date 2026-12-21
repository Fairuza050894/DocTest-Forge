import { z } from 'zod';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type ProjectId,
  type TenantId,
  type UserId,
  type WorkspaceId,
} from '@doctest-forge/contracts';

export const TenantContextSchema = z
  .strictObject({
    tenantId: TenantIdSchema,
    workspaceId: WorkspaceIdSchema.optional(),
    projectId: ProjectIdSchema.optional(),
    actorId: UserIdSchema,
  })
  .refine((context) => !context.projectId || Boolean(context.workspaceId), {
    message: 'workspaceId is required when projectId is set',
    path: ['workspaceId'],
  });

export interface TenantContext {
  tenantId: TenantId;
  workspaceId?: WorkspaceId;
  projectId?: ProjectId;
  actorId: UserId;
}

export function parseTenantContext(context: TenantContext): TenantContext {
  return TenantContextSchema.parse(context);
}
