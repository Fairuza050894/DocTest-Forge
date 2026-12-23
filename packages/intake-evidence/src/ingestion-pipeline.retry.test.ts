import { describe, expect, it } from 'vitest';
import { IngestionPipeline } from './ingestion-pipeline.js';

const t = '00000000-0000-4000-8000-000000000001';
const p = '00000000-0000-4000-8000-000000000002';
const s = '00000000-0000-4000-8000-000000000003';
const v = '00000000-0000-4000-8000-000000000004';
const j = '00000000-0000-4000-8000-000000000005';

describe('IngestionPipeline retry ownership', () => {
  it('records retryable errors without prematurely making the job terminal', async () => {
    let terminal: boolean | undefined;
    const pipeline = new IngestionPipeline({
      repositories: {
        versions: { findById: async () => ({ id: v, tenant_id: t, project_id: p, source_id: s, workspace_id: p, version: 1, sha256: 'a'.repeat(64), byte_size: 1, content_type: 'text/plain', storage_key: 'k', parser_id: 'text', parser_version: '1', created_at: new Date() }) },
        ingestion: { complete: async () => 0, fail: async (_job, _error, _audit, isTerminal) => { terminal = isTerminal; } },
      },
      storage: { get: async () => { throw new Error('temporary store outage'); } } as never,
      registry: {} as never,
      audit: { appendInTransaction: async () => undefined },
      actorId: p,
    });
    await expect(pipeline.run({ id: j, tenantId: t, projectId: p, sourceVersionId: v })).resolves.toEqual({ state: 'failed', errorCode: 'INGESTION_FAILED' });
    expect(terminal).toBe(false);
  });
});
