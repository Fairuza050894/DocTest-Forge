import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema } from './ids.js';

const uuid = z.uuid();
export const SourceIdSchema = uuid.brand<'SourceId'>();
export const SourceVersionIdSchema = uuid.brand<'SourceVersionId'>();
export const SourceChunkIdSchema = uuid.brand<'SourceChunkId'>();
export const IngestionJobIdSchema = uuid.brand<'IngestionJobId'>();

export type SourceId = z.infer<typeof SourceIdSchema>;
export type SourceVersionId = z.infer<typeof SourceVersionIdSchema>;
export type SourceChunkId = z.infer<typeof SourceChunkIdSchema>;
export type IngestionJobId = z.infer<typeof IngestionJobIdSchema>;

const sha256 = z.string().regex(/^[a-f0-9]{64}$/);

/** Maximum accepted upload size; enforced again at the HTTP boundary. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** Content types the Phase 1 parser registry can handle. */
export const SOURCE_CONTENT_TYPES = [
  'text/markdown',
  'text/plain',
  'application/json',
  'text/csv',
  'text/html',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
export const SourceContentTypeSchema = z.enum(SOURCE_CONTENT_TYPES);
export type SourceContentType = z.infer<typeof SourceContentTypeSchema>;

/** A stored file name is a label, never a path: no control characters, slashes, or backslashes. */
function isSafeFileName(name: string): boolean {
  for (const char of name) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || char === '/' || char === '\\') return false;
  }
  return true;
}

export const UploadSourceRequestSchema = z.strictObject({
  fileName: z
    .string()
    .min(1)
    .max(255)
    .refine(isSafeFileName, 'fileName must not contain control characters or path separators'),
  contentType: SourceContentTypeSchema,
  contentBase64: z
    .string()
    .min(1)
    .regex(/^[A-Za-z0-9+/\r\n]+={0,2}$/, 'contentBase64 must be base64'),
  declaredSize: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional(),
});
export type UploadSourceRequest = z.infer<typeof UploadSourceRequestSchema>;

export const SourceStatusSchema = z.enum(['processing', 'ready', 'failed', 'deleted']);
export type SourceStatus = z.infer<typeof SourceStatusSchema>;

export const SourceSchema = z.strictObject({
  id: SourceIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  fileName: z.string().min(1).max(255),
  contentType: SourceContentTypeSchema,
  latestVersion: z.number().int().positive(),
  sha256,
  byteSize: z.number().int().nonnegative(),
  status: SourceStatusSchema,
  legalHold: z.boolean(),
  createdBy: UserIdSchema,
  createdAt: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable(),
});
export type Source = z.infer<typeof SourceSchema>;

export const SourceChunkSchema = z
  .strictObject({
    id: SourceChunkIdSchema,
    tenantId: TenantIdSchema,
    sourceId: SourceIdSchema,
    sourceVersionId: SourceVersionIdSchema,
    ordinal: z.number().int().nonnegative(),
    text: z.string().min(1),
    sha256,
    byteStart: z.number().int().nonnegative(),
    byteEnd: z.number().int().positive(),
    charStart: z.number().int().nonnegative(),
    charEnd: z.number().int().positive(),
  })
  .refine((chunk) => chunk.byteStart < chunk.byteEnd, {
    message: 'byteStart must be less than byteEnd',
    path: ['byteEnd'],
  })
  .refine((chunk) => chunk.charStart < chunk.charEnd, {
    message: 'charStart must be less than charEnd',
    path: ['charEnd'],
  });
export type SourceChunk = z.infer<typeof SourceChunkSchema>;

export const IngestionJobStateSchema = z.enum([
  'queued',
  'running',
  'succeeded',
  'failed',
  'cancelled',
]);
export type IngestionJobState = z.infer<typeof IngestionJobStateSchema>;

export const IngestionJobSchema = z.strictObject({
  id: IngestionJobIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  sourceVersionId: SourceVersionIdSchema,
  state: IngestionJobStateSchema,
  attempts: z.number().int().nonnegative(),
  lastError: z.string().max(500).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type IngestionJob = z.infer<typeof IngestionJobSchema>;

export const SourceVerificationFailureSchema = z.strictObject({
  chunkId: SourceChunkIdSchema,
  ordinal: z.number().int().nonnegative(),
  reason: z.enum(['HASH_MISMATCH', 'ARTIFACT_MISMATCH', 'MISSING_CHUNK']),
});
export type SourceVerificationFailure = z.infer<typeof SourceVerificationFailureSchema>;

export const SourceVerificationSchema = z.strictObject({
  sourceId: SourceIdSchema,
  valid: z.boolean(),
  checkedChunks: z.number().int().nonnegative(),
  failures: z.array(SourceVerificationFailureSchema),
});
export type SourceVerification = z.infer<typeof SourceVerificationSchema>;

export const VerifySourceQuerySchema = z.strictObject({
  verify: z.enum(['true', 'false']).optional(),
});
export type VerifySourceQuery = z.infer<typeof VerifySourceQuerySchema>;
