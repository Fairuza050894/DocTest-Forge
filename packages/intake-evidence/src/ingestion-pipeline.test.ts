import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { ArtifactRef } from '@doctest-forge/platform';
import { IngestionPipeline } from './ingestion-pipeline.js';
import type { SourceVersionRecord } from './intake-repositories.js';
import { createDefaultParserRegistry } from './parsers/registry.js';

const bytes = new TextEncoder().encode('# Intake\n\nEvidence text.');
const sha256 = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
const version: SourceVersionRecord = {
  id: '00000000-0000-4000-8000-000000000021', tenant_id: '00000000-0000-4000-8000-000000000001',
  source_id: '00000000-0000-4000-8000-000000000011', project_id: '00000000-0000-4000-8000-000000000031',
  workspace_id: '00000000-0000-4000-8000-000000000041', version: 1, sha256: sha256(bytes),
  byte_size: bytes.byteLength, content_type: 'text/markdown', storage_key: 'tenants/acme/source.md',
  parser_id: 'markdown', parser_version: '1.0', created_at: new Date().toISOString(),
};
const job = { id: '00000000-0000-4000-8000-000000000041', tenantId: version.tenant_id, projectId: version.project_id, sourceVersionId: version.id };
function stream(body: Uint8Array): ReadableStream<Uint8Array> { return new ReadableStream({ start(controller) { controller.enqueue(body); controller.close(); } }); }
function fixture(body = bytes) {
  const findById = vi.fn(async () => version);
  const get = vi.fn(async (ref: ArtifactRef) => { expect(ref.tenantId).toBe(version.tenant_id); return stream(body); });
  const appendInTransaction = vi.fn(async () => undefined);
  const complete = vi.fn(async (_jobId: string, _sourceId: string, _versionId: string, drafts: readonly unknown[], audit: { appendInTransaction(client: unknown, event: unknown): Promise<unknown>; event: unknown }) => { await audit.appendInTransaction({}, audit.event); return drafts.length; });
  const fail = vi.fn(async (_jobId: string, _errorCode: string, audit: { appendInTransaction(client: unknown, event: unknown): Promise<unknown>; event: unknown }) => { await audit.appendInTransaction({}, audit.event); });
  const pipeline = new IngestionPipeline({ repositories: { versions: { findById }, ingestion: { complete, fail } }, storage: { get, put: vi.fn(), delete: vi.fn() }, registry: createDefaultParserRegistry(), audit: { appendInTransaction }, actorId: '00000000-0000-4000-8000-000000000002' });
  return { pipeline, findById, get, complete, fail, appendInTransaction };
}

describe('ingestion pipeline', () => {
  it('verifies source bytes, writes chunks and audit, then succeeds', async () => {
    const fx = fixture();
    expect(await fx.pipeline.run(job)).toEqual({ state: 'succeeded', chunkCount: 1 });
    expect(fx.complete).toHaveBeenCalledOnce();
    expect(fx.fail).not.toHaveBeenCalled();
  });
  it('fails closed when artifact bytes do not match the recorded source hash', async () => {
    const fx = fixture(new TextEncoder().encode('# changed'));
    expect(await fx.pipeline.run(job)).toEqual({ state: 'failed', errorCode: 'SOURCE_HASH_MISMATCH' });
    expect(fx.fail).toHaveBeenCalledWith(job.id, 'SOURCE_HASH_MISMATCH', expect.objectContaining({ event: expect.objectContaining({ action: 'source.ingestion_failed' }) }), true);
  });
  it('records parser failures without persisting partial chunks', async () => {
    const jsonBytes = new TextEncoder().encode('{');
    const jsonVersion = { ...version, content_type: 'application/json' as const, parser_id: 'json', sha256: sha256(jsonBytes), byte_size: jsonBytes.byteLength };
    const fx = fixture(jsonBytes);
    fx.findById.mockResolvedValue(jsonVersion);
    expect(await fx.pipeline.run({ ...job, sourceVersionId: jsonVersion.id })).toEqual({ state: 'failed', errorCode: 'MALFORMED_DOCUMENT' });
    expect(fx.complete).not.toHaveBeenCalled();
  });
  it('does not fail a persisted job when job scope claims do not match the version', async () => {
    const fx = fixture();
    expect(await fx.pipeline.run({ ...job, tenantId: '00000000-0000-4000-8000-000000000099' })).toEqual({ state: 'failed', errorCode: 'UNSUPPORTED_CONTENT' });
    expect(fx.fail).not.toHaveBeenCalled();
  });
  it('records retryable pipeline errors without terminally failing the job', async () => {
    const fx = fixture();
    fx.get.mockRejectedValue(new Error('temporary store outage'));
    expect(await fx.pipeline.run(job)).toEqual({ state: 'failed', errorCode: 'INGESTION_FAILED' });
    expect(fx.fail).toHaveBeenCalledWith(job.id, 'INGESTION_FAILED', expect.objectContaining({ event: expect.objectContaining({ action: 'source.ingestion_failed' }) }), false);
  });
});
