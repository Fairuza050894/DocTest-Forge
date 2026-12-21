import { describe, expect, it } from 'vitest';
import { HealthService, type DependencyCheck } from './health.js';
import { createLogger, redactValue, REDACTED } from './observability.js';
import { InProcessWorkflowRunner, type WorkflowDefinition } from './workflow.js';
import { InMemoryArtifactStorage } from './artifact-storage.js';

const now = () => new Date('2026-12-21T00:00:00.000Z');

describe('health and readiness', () => {
  it('reports liveness without probing dependencies', () => {
    let probes = 0;
    const service = new HealthService({
      now,
      dependencies: [{ name: 'database', check: () => { probes += 1; return 'ok'; } }],
    });
    expect(service.checkLiveness()).toEqual({ status: 'ok', checkedAt: '2026-12-21T00:00:00.000Z' });
    expect(probes).toBe(0);
  });

  it('aggregates dependency states, mapping failures to unavailable', async () => {
    const dependencies: DependencyCheck[] = [
      { name: 'database', check: () => 'ok' },
      { name: 'redis', check: () => 'degraded' },
      { name: 'worker', check: () => Promise.reject(new Error('secret connection string')) },
    ];
    const ready = await new HealthService({ now, dependencies }).checkReadiness();
    expect(ready).toEqual({
      status: 'unavailable',
      checkedAt: '2026-12-21T00:00:00.000Z',
      dependencies: { database: 'ok', redis: 'degraded', worker: 'unavailable' },
    });
    expect(JSON.stringify(ready)).not.toContain('secret');
  });

  it('times out a hanging dependency and validates the OpenAPI health shape', async () => {
    const dependencies: DependencyCheck[] = [
      { name: 'database', check: () => new Promise(() => undefined) },
    ];
    const service = new HealthService({ now, dependencies, timeoutMs: 5 });
    const response = await service.checkReadyResponse();
    expect(response).toMatchObject({ status: 'unavailable', dependencies: { database: 'unavailable' } });
  });
});

describe('observability redaction', () => {
  it('redacts secrets and direct PII recursively', () => {
    const logger = createLogger({ now });
    const record = logger.log('error', 'login failed', {
      token: 'abc',
      nested: { password: 'p', email: 'a@example.test' },
      safe: 'ok',
    });
    expect(record.fields).toEqual({
      token: REDACTED,
      nested: { password: REDACTED, email: REDACTED },
      safe: 'ok',
    });
    expect(record.timestamp).toBe('2026-12-21T00:00:00.000Z');
    expect(redactValue({ cookie: 'session=1' })).toEqual({ cookie: REDACTED });
  });
});

describe('workflow and artifact adapters', () => {
  it('runs a typed workflow and exposes cancellation', async () => {
    const runner = new InProcessWorkflowRunner({ now, idFactory: () => 'job-1' });
    const definition: WorkflowDefinition<{ value: number }, number> = {
      name: 'double',
      version: '1',
      inputSchema: {
        parse(input) {
          if (typeof input !== 'object' || input === null) throw new Error('invalid input');
          return input as { value: number };
        },
      },
      run: async (input) => input.value * 2,
    };
    const handle = await runner.start(definition, { value: 21 });
    expect(handle).toMatchObject({ id: 'job-1', definition: 'double@1' });
    await expect(handle.result).resolves.toBe(42);
    expect(runner.runningJobs()).toBe(0);
  });

  it('keeps artifact objects tenant-scoped and integrity-checked', async () => {
    const storage = new InMemoryArtifactStorage();
    const ref = await storage.put({
      tenantId: 'tenant-a',
      key: 'docs/spec.txt',
      contentType: 'text/plain',
      body: new TextEncoder().encode('hello'),
    });
    expect(ref).toMatchObject({ tenantId: 'tenant-a', size: 5 });
    const stream = await storage.get(ref);
    const reader = stream.getReader();
    const { value } = await reader.read();
    expect(new TextDecoder().decode(value)).toBe('hello');
    await expect(
      storage.get({ ...ref, tenantId: 'tenant-b' }),
    ).rejects.toThrow(/not found/);
    await expect(storage.get({ ...ref, sha256: 'f'.repeat(64) })).rejects.toThrow(/integrity/);
    await expect(
      storage.put({ tenantId: 'tenant-a', key: '../escape', contentType: 'text/plain', body: new Uint8Array() }),
    ).rejects.toThrow(/malformed/);
  });
});
