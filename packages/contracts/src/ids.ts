import { z } from 'zod';

const uuid = z.uuid();
export const TenantIdSchema = uuid.brand<'TenantId'>();
export const WorkspaceIdSchema = uuid.brand<'WorkspaceId'>();
export const ProjectIdSchema = uuid.brand<'ProjectId'>();
export const UserIdSchema = uuid.brand<'UserId'>();
export const AuditEventIdSchema = uuid.brand<'AuditEventId'>();

export type TenantId = z.infer<typeof TenantIdSchema>;
export type WorkspaceId = z.infer<typeof WorkspaceIdSchema>;
export type ProjectId = z.infer<typeof ProjectIdSchema>;
export type UserId = z.infer<typeof UserIdSchema>;
export type AuditEventId = z.infer<typeof AuditEventIdSchema>;
