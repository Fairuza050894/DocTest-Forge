import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema } from './ids.js';
import { ListPageQuerySchema, PageSchema } from './pagination.js';
import {
  RequirementIdSchema,
  RequirementStateSchema,
  RequirementTitleSchema,
} from './requirements.js';

const uuid = z.uuid();
export const DesignArtifactIdSchema = uuid.brand<'DesignArtifactId'>();
export type DesignArtifactId = z.infer<typeof DesignArtifactIdSchema>;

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
const bodySchema = z.string().trim().refine((value) => codePointCountWithin(value, 20_000), {
  message: 'Body must contain 1–20000 Unicode code points after trimming',
});

export const DesignArtifactTitleSchema = titleSchema;
export const DesignArtifactBodySchema = bodySchema;

export const DesignArtifactKindSchema = z.enum([
  'architecture',
  'flow',
  'erd_ddl',
  'api_draft',
  'test_strategy',
  'test_scenario',
  'test_case',
]);
export type DesignArtifactKind = z.infer<typeof DesignArtifactKindSchema>;

export const DesignArtifactStateSchema = z.enum(['draft', 'active', 'archived']);
export type DesignArtifactState = z.infer<typeof DesignArtifactStateSchema>;

export const TraceStateSchema = z.enum(['untraced', 'traced', 'stale']);
export type TraceState = z.infer<typeof TraceStateSchema>;

export const TraceFreshnessSchema = z.enum(['current', 'stale']);
export type TraceFreshness = z.infer<typeof TraceFreshnessSchema>;

export const CreateDesignArtifactInputSchema = z.strictObject({
  kind: DesignArtifactKindSchema,
  title: titleSchema,
  body: bodySchema,
});
export type CreateDesignArtifactInput = z.infer<typeof CreateDesignArtifactInputSchema>;

export const UpdateDesignArtifactInputSchema = z
  .strictObject({
    expectedVersion: z.number().int().positive(),
    title: titleSchema.optional(),
    body: bodySchema.optional(),
    state: DesignArtifactStateSchema.optional(),
  })
  .refine(
    (input) => input.title !== undefined || input.body !== undefined || input.state !== undefined,
    { message: 'At least one artifact field must be supplied' },
  );
export type UpdateDesignArtifactInput = z.infer<typeof UpdateDesignArtifactInputSchema>;

export const TraceLinkInputSchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
  requirementId: RequirementIdSchema,
});
export type TraceLinkInput = z.infer<typeof TraceLinkInputSchema>;

export const PutTraceLinkBodySchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});
export type PutTraceLinkBody = z.infer<typeof PutTraceLinkBodySchema>;

export const RemoveTraceLinkInputSchema = z.strictObject({
  expectedVersion: z.number().int().positive(),
});
export type RemoveTraceLinkInput = z.infer<typeof RemoveTraceLinkInputSchema>;

export const ListDesignArtifactsQuerySchema = z.strictObject({
  ...ListPageQuerySchema.shape,
  kind: DesignArtifactKindSchema.optional(),
  state: DesignArtifactStateSchema.optional(),
});
export type ListDesignArtifactsQuery = z.infer<typeof ListDesignArtifactsQuerySchema>;

export const ListRtmQuerySchema = z.strictObject({
  ...ListPageQuerySchema.shape,
});
export type ListRtmQuery = z.infer<typeof ListRtmQuerySchema>;

export const DesignArtifactSchema = z.strictObject({
  id: DesignArtifactIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  kind: DesignArtifactKindSchema,
  title: titleSchema,
  body: bodySchema,
  state: DesignArtifactStateSchema,
  version: z.number().int().positive(),
  createdBy: UserIdSchema,
  updatedBy: UserIdSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type DesignArtifact = z.infer<typeof DesignArtifactSchema>;

export const DesignArtifactRequirementSchema = z.strictObject({
  artifactId: DesignArtifactIdSchema,
  requirementId: RequirementIdSchema,
  requirementTitle: RequirementTitleSchema,
  requirementState: RequirementStateSchema,
  linkedRequirementVersion: z.number().int().positive(),
  currentRequirementVersion: z.number().int().positive(),
  freshness: TraceFreshnessSchema,
  linkedBy: UserIdSchema,
  linkedAt: z.iso.datetime(),
});
export type DesignArtifactRequirement = z.infer<typeof DesignArtifactRequirementSchema>;

export const DesignArtifactSummarySchema = DesignArtifactSchema.extend({
  traceState: TraceStateSchema,
  requirementLinkCount: z.number().int().min(0).max(100),
});
export type DesignArtifactSummary = z.infer<typeof DesignArtifactSummarySchema>;

export const DesignArtifactDetailSchema = DesignArtifactSummarySchema.extend({
  requirements: z.array(DesignArtifactRequirementSchema).max(100),
});
export type DesignArtifactDetail = z.infer<typeof DesignArtifactDetailSchema>;

export const DesignArtifactPageSchema = PageSchema(DesignArtifactSummarySchema);
export type DesignArtifactPage = z.infer<typeof DesignArtifactPageSchema>;

export const RtmArtifactLinkSchema = z.strictObject({
  artifactId: DesignArtifactIdSchema,
  artifactKind: DesignArtifactKindSchema,
  artifactTitle: DesignArtifactTitleSchema,
  artifactState: DesignArtifactStateSchema,
  artifactVersion: z.number().int().positive(),
  linkedRequirementVersion: z.number().int().positive(),
  freshness: TraceFreshnessSchema,
  linkedBy: UserIdSchema,
  linkedAt: z.iso.datetime(),
});
export type RtmArtifactLink = z.infer<typeof RtmArtifactLinkSchema>;

export const RtmRowSchema = z.strictObject({
  requirementId: RequirementIdSchema,
  requirementTitle: RequirementTitleSchema,
  requirementState: RequirementStateSchema,
  requirementVersion: z.number().int().positive(),
  traceState: TraceStateSchema,
  artifacts: z.array(RtmArtifactLinkSchema).max(100),
});
export type RtmRow = z.infer<typeof RtmRowSchema>;

export const RtmPageSchema = PageSchema(RtmRowSchema);
export type RtmPage = z.infer<typeof RtmPageSchema>;
