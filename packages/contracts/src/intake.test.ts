import { describe, expect, it } from 'vitest';
import {
  IngestionJobSchema,
  IngestionJobStateSchema,
  SourceChunkSchema,
  SourceSchema,
  SourceStatusSchema,
  SourceVerificationSchema,
  UploadSourceRequestSchema,
  VerifySourceQuerySchema,
} from './intake.js';

const tenantId = '3f1b1f0a-9f2e-4c1a-8a6f-1c2d3e4f5a6b';
const projectId = '5a2b3c4d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';
const sourceId = '7b3c4d5e-8f90-4a1b-8c2d-3e4f5a6b7c8d';
const versionId = '9c4d5e6f-0a1b-4c2d-8e3f-4a5b6c7d8e9f';
const chunkId = '1d5e6f70-2b3c-4d4e-9f5a-6b7c8d9e0f1a';
const jobId = '2e6f7081-3c4d-4e5f-8a6b-7c8d9e0f1a2b';
const userId = '4f708192-4d5e-4f60-9b7c-8d9e0f1a2b3c';
const sha = 'a'.repeat(64);

describe('intake evidence contracts', () => {
  it('parses a valid upload request', () => {
    const parsed = UploadSourceRequestSchema.parse({
      fileName: 'requirements.md',
      contentType: 'text/markdown',
      contentBase64: Buffer.from('# Requirements\n\nHello').toString('base64'),
    });
    expect(parsed.fileName).toBe('requirements.md');
  });

  it('rejects unknown content types and empty file names', () => {
    const base = {
      fileName: 'a.md',
      contentType: 'text/markdown',
      contentBase64: 'aGVsbG8=',
    };
    expect(UploadSourceRequestSchema.safeParse({ ...base, contentType: 'application/x-msdownload' }).success).toBe(false);
    expect(UploadSourceRequestSchema.safeParse({ ...base, fileName: '' }).success).toBe(false);
    expect(UploadSourceRequestSchema.safeParse({ ...base, contentBase64: '' }).success).toBe(false);
  });

  it('rejects a declared size above the limit', () => {
    const oversized = 'A'.repeat(4);
    const parsed = UploadSourceRequestSchema.safeParse({
      fileName: 'big.txt',
      contentType: 'text/plain',
      contentBase64: oversized.repeat(1),
      declaredSize: 50 * 1024 * 1024,
    });
    expect(parsed.success).toBe(false);
  });

  it('parses a source with status enum', () => {
    const source = SourceSchema.parse({
      id: sourceId,
      tenantId,
      projectId,
      fileName: 'requirements.md',
      contentType: 'text/markdown',
      latestVersion: 1,
      sha256: sha,
      byteSize: 128,
      status: 'ready',
      legalHold: false,
      createdBy: userId,
      createdAt: '2026-12-22T00:00:00.000Z',
      deletedAt: null,
    });
    expect(SourceStatusSchema.options).toContain(source.status);
  });

  it('requires ordered chunk offsets', () => {
    const chunk = {
      id: chunkId,
      tenantId,
      sourceId,
      sourceVersionId: versionId,
      ordinal: 0,
      text: 'Hello',
      sha256: sha,
      byteStart: 0,
      byteEnd: 5,
      charStart: 0,
      charEnd: 5,
    };
    expect(SourceChunkSchema.safeParse(chunk).success).toBe(true);
    expect(SourceChunkSchema.safeParse({ ...chunk, byteStart: 6 }).success).toBe(false);
    expect(SourceChunkSchema.safeParse({ ...chunk, charStart: 9 }).success).toBe(false);
  });

  it('parses job state and verification enums', () => {
    expect(IngestionJobStateSchema.options).toContain('running');
    const job = IngestionJobSchema.parse({
      id: jobId,
      tenantId,
      projectId,
      sourceVersionId: versionId,
      state: 'queued',
      attempts: 0,
      lastError: null,
      createdAt: '2026-12-22T00:00:00.000Z',
      updatedAt: '2026-12-22T00:00:00.000Z',
    });
    expect(job.state).toBe('queued');
    const verification = SourceVerificationSchema.parse({
      sourceId,
      valid: true,
      checkedChunks: 2,
      failures: [],
    });
    expect(verification.valid).toBe(true);
  });

  it('accepts only an explicit verify flag in the query', () => {
    expect(VerifySourceQuerySchema.parse({})).toEqual({});
    expect(VerifySourceQuerySchema.parse({ verify: 'true' }).verify).toBe('true');
    expect(VerifySourceQuerySchema.safeParse({ verify: 'yes' }).success).toBe(false);
    expect(VerifySourceQuerySchema.safeParse({ page: 1 }).success).toBe(false);
  });
});
