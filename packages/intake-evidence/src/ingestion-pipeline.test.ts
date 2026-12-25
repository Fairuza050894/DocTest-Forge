import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { ArtifactRef } from '@doctest-forge/platform';
import { IngestionPipeline } from './ingestion-pipeline.js';
import type { SourceVersionRecord } from './intake-repositories.js';
import { createDefaultParserRegistry } from './parsers/registry.js';

const bytes = new TextEncoder().encode('# Intake\n\nEvidence text.');
const sha256 = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
const version: SourceVersionRecord = {
  id: '00000000-0000-4000-8000-000000000021',
  tenant_id: '00000000-0000-4000-8000-000000000001',
  source_id: '00000000-0000-4000-8000-000000000011',
  project_id: '00000000-0000-4000-8000-000000000031',
  workspace_id: '00000000-0000-4000-8000-000000000041',
  version: 1,
  sha256: sha256(bytes),
  byte_size: bytes.byteLength,
  content_type: 'text/markdown',
  storage_key: 'tenants/acme/source.md',
  parser_id: 'markdown',
  parser_version: '1.0',
  created_at: new Date().toISOString(),
};
const job = {
  id: '00000000-0000-4000-8000-000000000041',
  tenantId: version.tenant_id,
  projectId: version.project_id,
  sourceVersionId: version.id,
};

function stream(body: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream({ start(controller) { controller.enqueue(body); controller.close(); } });
}

function fixture(body = bytes) {
  const findById = vi.fn(async () => version);
  const get = vi.fn(async (ref: ArtifactRef) => {
    expect(ref.tenantId).toBe(version.tenant_id);
    return stream(body);
  });
  const appendInTransaction = vi.fn(async () => undefined);
  const append = appendInTransaction;
  const complete = vi.fn(async (_jobId: string, _sourceId: string, _versionId: string, drafts: readonly unknown[], audit: { appendInTransaction(client: unknown, event: unknown): Promise<unknown>; event: unknown }) => {
    await audit.appendInTransaction({}, audit.event);
    return drafts.length;
  });
  const fail = vi.fn(async (_jobId: string, _errorCode: string, audit: { appendInTransaction(client: unknown, event: unknown): Promise<unknown>; event: unknown }) => {
    await audit.appendInTransaction({}, audit.event);
  });
  const pipeline = new IngestionPipeline({
    repositories: {
      versions: { findById },
      ingestion: { complete, fail },
    },
    storage: { get, put: vi.fn(), delete: vi.fn() },
    registry: createDefaultParserRegistry(),
    audit: { appendInTransaction },
    actorId: '00000000-0000-4000-8000-000000000002',
  });
  return { pipeline, findById, get, complete, fail, append, appendInTransaction };
}

describe('ingestion pipeline', () => {
  it('verifies source bytes, writes chunks and audit, then succeeds', async () => {
    const fx = fixture();
    const outcome = await fx.pipeline.run(job);
    expect(outcome).toEqual({ state: 'succeeded', chunkCount: 1 });
    expect(fx.get).toHaveBeenCalledWith({
      tenantId: version.tenant_id,
      key: version.storage_key,
      contentType: version.content_type,
      size: version.byte_size,
      sha256: version.sha256,
    });
    expect(fx.complete).toHaveBeenCalledWith(job.id, version.source_id, version.id, [expect.objectContaining({ text: '# Intake\n\nEvidence text.' })], expect.objectContaining({ appendInTransaction: expect.any(Function), event: expect.objectContaining({ action: 'source.ingested' }) }));
    expect(fx.fail).not.toHaveBeenCalled();
    expect(fx.appendInTransaction).toHaveBeenCalledOnce();
  });

  it('cancels artifact reads when stored bytes exceed the recorded size', async () => {
    let cancelled = false;
    const oversized = new ReadableStream<Uint8Array>({
      start(controller) { controller.enqueue(new Uint8Array(version.byte_size + 1)); },
      cancel() { cancelled = true; },
    });
    const fx = fixture();
    fx.get.mockResolvedValue(oversized);
    const outcome = await fx.pipeline.run(job);
    expect(outcome).toEqual({ state: 'failed', errorCode: 'SOURCE_HASH_MISMATCH' });
    expect(cancelled).toBe(true);
  });

  it('fails closed when artifact bytes do not match the recorded source hash', async () => {
    const fx = fixture(new TextEncoder().encode('# changed'));
    const outcome = await fx.pipeline.run(job);
    expect(outcome).toEqual({ state: 'failed', errorCode: 'SOURCE_HASH_MISMATCH' });
    expect(fx.complete).not.toHaveBeenCalled();
    expect(fx.fail).toHaveBeenCalledWith(job.id, 'SOURCE_HASH_MISMATCH', expect.objectContaining({ appendInTransaction: expect.any(Function), event: expect.objectContaining({ action: 'source.ingestion_failed' }) }));
    expect(fx.appendInTransaction).toHaveBeenCalledOnce();
  });

  it('does not fail a persisted job when job scope claims do not match the version', async () => {
    const fx = fixture();
    const outcome = await fx.pipeline.run({ ...job, tenantId: '00000000-0000-4000-8000-000000000099' });
    expect(outcome).toEqual({ state: 'failed', errorCode: 'UNSUPPORTED_CONTENT' });
    expect(fx.fail).not.toHaveBeenCalled();
  });

  it('records parser failures without persisting partial chunks', async () => {
    const jsonBytes = new TextEncoder().encode('{');
    const jsonVersion = { ...version, content_type: 'application/json' as const, parser_id: 'json', sha256: sha256(jsonBytes), byte_size: jsonBytes.byteLength };
    const fx = fixture(jsonBytes);
    fx.findById.mockResolvedValue(jsonVersion);
    const outcome = await fx.pipeline.run({ ...job, sourceVersionId: jsonVersion.id });
    expect(outcome).toEqual({ state: 'failed', errorCode: 'MALFORMED_DOCUMENT' });
    expect(fx.complete).not.toHaveBeenCalled();
    expect(fx.fail).toHaveBeenCalledWith(job.id, 'MALFORMED_DOCUMENT', expect.objectContaining({ appendInTransaction: expect.any(Function), event: expect.objectContaining({ action: 'source.ingestion_failed' }) }));
  });
});
