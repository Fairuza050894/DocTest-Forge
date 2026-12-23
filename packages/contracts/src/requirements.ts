import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema } from './ids.js';
import { SourceChunkIdSchema, SourceIdSchema, SourceVersionIdSchema } from './intake.js';
import { ListPageQuerySchema, PageSchema } from './pagination.js';

const uuid = z.uuid();
export const RequirementIdSchema = uuid.brand<'RequirementId'>();
export type RequirementId = z.infer<typeof RequirementIdSchema>;

function codePointCountWithin(value: string, maximum: number): boolean {
  let count = 0;
  for (const codePoint of value) {
    count += codePoint.length > 0 ? 1 : 0;
    if (count > maximum) return false;
  }
  return count > 0;
}

const titleSchema = z.string().trim().refine((value) => codePointCountWithin(value, 200), {
  message: 'Title must contain 1–200 Unicode code points after trimming',
});
const descriptionSchema = z.string().trim().refine((value) => codePointCountWithin(value, 10_000), {
  message: 'Description must contain 1–10000 Unicode code points after trimming',
});

export const RequirementTitleSchema = titleSchema;
export const RequirementDescriptionSchema = descriptionSchema;
export const RequirementStateSchema = z.enum(['draft', 'active', 'archived']);
export type RequirementState = z.infer<typeof RequirementStateSchema>;
export const RequirementEvidenceStateSchema = z.enum(['unlinked', 'linked', 'unavailable']);
export type RequirementEvidenceState = z.infer<typeof RequirementEvidenceStateSchema>;

export const CreateRequirementInputSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema,
});
export type CreateRequirementInput = z.infer<typeof CreateRequirementInputSchema>;

export const UpdateRequirementInputSchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  state: RequirementStateSchema.optional(),
}).refine((input) => input.title !== undefined || input.description !== undefined || input.state !== undefined, {
  message: 'At least one requirement field must be supplied',
});
export type UpdateRequirementInput = z.infer<typeof UpdateRequirementInputSchema>;

export const LinkRequirementEvidenceInputSchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
  chunkId: SourceChunkIdSchema,
});
export type LinkRequirementEvidenceInput = z.infer<typeof LinkRequirementEvidenceInputSchema>;

export const PutRequirementEvidenceBodySchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});
export type PutRequirementEvidenceBody = z.infer<typeof PutRequirementEvidenceBodySchema>;

export const RemoveRequirementEvidenceInputSchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});
export type RemoveRequirementEvidenceInput = z.infer<typeof RemoveRequirementEvidenceInputSchema>;

export const ListRequirementsQuerySchema = z.strictObject({
  ...ListPageQuerySchema.shape,
  state: RequirementStateSchema.optional(),
});
export type ListRequirementsQuery = z.infer<typeof ListRequirementsQuerySchema>;

export const RequirementSchema = z.strictObject({
  id: RequirementIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  title: titleSchema,
  description: descriptionSchema,
  state: RequirementStateSchema,
  version: z.number().int().positive(),
  createdBy: UserIdSchema,
  updatedBy: UserIdSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const RequirementEvidenceSchema = z.strictObject({
  requirementId: RequirementIdSchema,
  sourceId: SourceIdSchema,
  sourceVersionId: SourceVersionIdSchema,
  chunkId: SourceChunkIdSchema,
  chunkSha256: z.string().regex(/^[a-f0-9]{64}$/),
  linkedBy: UserIdSchema,
  linkedAt: z.iso.datetime(),
});
export type RequirementEvidence = z.infer<typeof RequirementEvidenceSchema>;

export const RequirementSummarySchema = RequirementSchema.extend({
  evidenceState: RequirementEvidenceStateSchema,
});
export type RequirementSummary = z.infer<typeof RequirementSummarySchema>;

export const RequirementDetailSchema = RequirementSummarySchema.extend({
  evidence: z.array(RequirementEvidenceSchema).max(100),
});
export type RequirementDetail = z.infer<typeof RequirementDetailSchema>;

export const RequirementPageSchema = PageSchema(RequirementSummarySchema);
export type RequirementPage = z.infer<typeof RequirementPageSchema>;
