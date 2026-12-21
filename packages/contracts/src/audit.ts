import { z } from 'zod';
import { AuditEventIdSchema, ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';
import { PaginationMetaSchema } from './pagination.js';

const sha256 = z.string().regex(/^[a-f0-9]{64}$/);

export const AuditEventInputSchema = z.strictObject({
  tenantId: TenantIdSchema,
  workspaceId: WorkspaceIdSchema.optional(),
  projectId: ProjectIdSchema.optional(),
  actorId: UserIdSchema,
  action: z.string().min(1).max(120),
  targetType: z.string().min(1).max(60),
  targetId: z.string().min(1).max(120),
  occurredAt: z.iso.datetime(),
  requestId: z.string().min(1).max(120),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type AuditEventInput = z.infer<typeof AuditEventInputSchema>;

export const AuditEventRecordSchema = AuditEventInputSchema.extend({
  id: AuditEventIdSchema,
  sequence: z.number().int().positive(),
  previousHash: sha256.nullable(),
  eventHash: sha256,
});
export type AuditEventRecord = z.infer<typeof AuditEventRecordSchema>;

export const AuditVerificationResultSchema = z.discriminatedUnion('valid', [
  z.strictObject({ valid: z.literal(true), checkedEvents: z.number().int().min(0) }),
  z.strictObject({ valid: z.literal(false), checkedEvents: z.number().int().min(0), failureIndex: z.number().int().min(0), reason: z.enum(['HASH_MISMATCH', 'BROKEN_LINK', 'OUT_OF_ORDER']) }),
]);
export type AuditVerificationResult = z.infer<typeof AuditVerificationResultSchema>;

export const AuditVerificationPageSchema = z.strictObject({
  data: z.array(AuditEventRecordSchema),
  pagination: PaginationMetaSchema,
  verification: AuditVerificationResultSchema,
});
export type AuditVerificationPage = z.infer<typeof AuditVerificationPageSchema>;
