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

export const TenantContextSchema = z.strictObject({
  tenantId: TenantIdSchema,
  workspaceId: WorkspaceIdSchema.optional(),
  projectId: ProjectIdSchema.optional(),
  actorId: UserIdSchema,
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
