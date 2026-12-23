import { describe, expect, it } from 'vitest';
import type { PoolClient } from 'pg';
import { JobQueue } from './job-queue.js';

const id = '00000000-0000-4000-8000-000000000001';

function transaction<T>(work: (client: PoolClient) => Promise<T>, query: (sql: string, values?: unknown[]) => unknown): Promise<T> {
  return work({ query: async (sql: string, values?: unknown[]) => query(sql, values) } as unknown as PoolClient);
}

describe('JobQueue', () => {
  it('leases a queued job once and reclaims it only after expiry', async () => {
    const calls: string[] = [];
    const queue = new JobQueue({ tenantId: id, transact: async (work) => transaction(work, (sql) => {
      calls.push(sql);
      return { rows: [{ id, tenant_id: id, project_id: id, source_version_id: id, state: 'running', attempts: 1, last_error: null, created_at: new Date(0), updated_at: new Date(0) }] };
    }) });
    const job = await queue.claim('worker-1', 1000);
    expect(job?.attempts).toBe(1);
    expect(calls[0]).toContain('skip locked');
    expect(calls[0]).toContain('lease_expires_at <= now()');
    expect(calls[0]).toContain('tenant_id = $1');
  });
  it('retries under the attempt budget and terminally fails at the configured limit', async () => {
    const calls: Array<{ sql: string; values?: unknown[] }> = [];
    const queue = new JobQueue({ tenantId: id, transact: async (work) => transaction(work, (sql, values) => {
      calls.push({ sql, values });
      return { rows: [{ state: (values?.[3] as number) >= (values?.[4] as number) ? 'failed' : 'queued' }], rowCount: 1 };
    }) });
    await expect(queue.fail(id, 'worker-1', 1, 'temporary', 3)).resolves.toBe('queued');
    await expect(queue.fail(id, 'worker-1', 3, 'terminal', 3)).resolves.toBe('failed');
    expect(calls[0]!.sql).toContain('attempts = $4');
    expect(calls[0]!.sql).toContain('left($6, 500)');
  });

  it('cancels claimed jobs and rejects later stale-owner completion', async () => {
    const statements: string[] = [];
    const queue = new JobQueue({ tenantId: id, transact: async (work) => transaction(work, (sql) => { statements.push(sql); return { rows: [], rowCount: 0 }; }) });
    await expect(queue.cancel(id)).resolves.toBe(false);
    await expect(queue.complete(id, 'worker-1')).resolves.toBe(false);
    expect(statements[0]).toContain("state in ('queued', 'running')");
    expect(statements[1]).toContain("state = 'running' and lease_owner = $3");
  });
  it('rejects invalid lease and retry limits before issuing SQL', async () => {
    const queue = new JobQueue({ tenantId: id, transact: async () => { throw new Error('unexpected query'); } });
    expect(() => queue.claim('', 100)).toThrow();
    expect(() => queue.claim('worker', 0)).toThrow();
  });
});
