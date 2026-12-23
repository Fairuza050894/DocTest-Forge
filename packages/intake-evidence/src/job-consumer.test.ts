import { describe, expect, it } from 'vitest';
import { JobConsumer } from './job-consumer.js';
import { IngestionJobIdSchema, ProjectIdSchema, SourceVersionIdSchema, TenantIdSchema } from '@doctest-forge/contracts';

describe('JobConsumer', () => {
  it('processes one claimed job and persists completion', async () => {
    const events: string[] = [];
    const id = '00000000-0000-4000-8000-000000000001';
    const job = { id: IngestionJobIdSchema.parse(id), tenantId: TenantIdSchema.parse(id), projectId: ProjectIdSchema.parse(id), sourceVersionId: SourceVersionIdSchema.parse(id), attempts: 1, state: 'running' as const, lastError: null, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(), leaseOwner: 'worker' };
    const consumer = new JobConsumer({
      queue: { claim: async () => job, heartbeat: async () => true, complete: async () => { events.push('complete'); return true; }, fail: async () => 'queued', cancel: async () => true },
      pipeline: { run: async (input) => { events.push(input.id); return { state: 'succeeded', chunkCount: 1 }; } },
      owner: 'worker', leaseMs: 1000,
    });
    expect(await consumer.pollOnce()).toBe(true);
    expect(events).toEqual([job.id, 'complete']);
  });

  it('leaves the loop promptly after shutdown', async () => {
    const abort = new AbortController();
    const consumer = new JobConsumer({
      queue: { claim: async () => null, heartbeat: async () => true, complete: async () => true, fail: async () => null, cancel: async () => true },
      pipeline: { run: async () => ({ state: 'succeeded', chunkCount: 0 }) },
      owner: 'worker', leaseMs: 1000, idleDelayMs: 1,
    });
    abort.abort();
    await expect(consumer.run(abort.signal)).resolves.toBeUndefined();
  });
});
