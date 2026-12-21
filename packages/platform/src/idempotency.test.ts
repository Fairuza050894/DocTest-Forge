import { describe, expect, it } from 'vitest';
import { hashRequest, IdempotencyStore, scopeIdempotencyKey } from './idempotency.js';

const hashA = hashRequest('POST', '/api/v1/projects', { name: 'A', workspaceId: 'w' });
const hashB = hashRequest('POST', '/api/v1/projects', { name: 'B', workspaceId: 'w' });

function setup(ttlMs = 1000, start = 1_000_000) {
  let now = start;
  const store = new IdempotencyStore({ ttlMs, now: () => now });
  return { store, advance: (ms: number) => (now += ms) };
}

describe('idempotency store', () => {
  it('claims once, then reports an in-flight duplicate', async () => {
    const { store } = setup();
    await expect(store.claim('key-0001', hashA)).resolves.toMatchObject({ claimed: true });
    await expect(store.claim('key-0001', hashA)).resolves.toEqual({ inFlight: true, key: 'key-0001' });
  });

  it('replays the stored response after completion', async () => {
    const { store } = setup();
    await store.claim('key-0002', hashA);
    const response = { status: 201, body: { id: 'p1' }, headers: { location: '/p1' } };
    await store.complete('key-0002', response);
    await expect(store.claim('key-0002', hashA)).resolves.toMatchObject({
      claimed: false,
      response,
    });
    await expect(store.replayOrReject('key-0002', hashA)).resolves.toEqual(response);
  });

  it('rejects the same key with a different payload instead of replaying', async () => {
    const { store } = setup();
    await store.claim('key-0003', hashA);
    await store.complete('key-0003', { status: 201, body: { id: 'p1' } });
    await expect(store.claim('key-0003', hashB)).resolves.toEqual({
      conflict: true,
      reason: 'REQUEST_MISMATCH',
      key: 'key-0003',
    });
    await expect(store.replayOrReject('key-0003', hashB)).resolves.toMatchObject({
      conflict: true,
    });
  });

  it('expires entries after the retention window', async () => {
    const { store, advance } = setup(1000);
    await store.claim('key-0004', hashA);
    await store.complete('key-0004', { status: 201, body: {} });
    advance(1001);
    await expect(store.claim('key-0004', hashB)).resolves.toMatchObject({ claimed: true });
  });

  it('serializes concurrent claims on one key', async () => {
    const { store } = setup();
    const results = await Promise.all([
      store.claim('key-0005', hashA),
      store.claim('key-0005', hashA),
      store.claim('key-0005', hashA),
    ]);
    expect(results.filter((result) => 'claimed' in result && result.claimed)).toHaveLength(1);
    expect(results.filter((result) => 'inFlight' in result)).toHaveLength(2);
  });

  it('validates keys, hashes, completion state, and response bounds', async () => {
    const { store } = setup();
    await expect(store.claim('bad', hashA)).rejects.toThrow(/malformed/);
    await expect(store.claim('key-0006', 'nope')).rejects.toThrow(/malformed/);
    await expect(store.complete('key-0006', { status: 200, body: {} })).rejects.toThrow(/no claimed/);
    await store.claim('key-0006', hashA);
    await expect(store.complete('key-0006', { status: 99, body: {} })).rejects.toThrow();
    await store.complete('key-0006', { status: 200, body: {} });
    await expect(store.complete('key-0006', { status: 200, body: {} })).rejects.toThrow(/already/);
  });

  it('never shares a stored response between callers reusing the same key', async () => {
    const { store } = setup();
    const tenantA = scopeIdempotencyKey('tenant-a:user-1', 'project-create-0001');
    const tenantB = scopeIdempotencyKey('tenant-b:user-1', 'project-create-0001');
    expect(tenantA).not.toBe(tenantB);
    expect(tenantA).toMatch(/^scoped-[a-f0-9]{64}$/);
    await store.claim(tenantA, hashA);
    await store.complete(tenantA, { status: 201, body: { id: 'a' } });
    await expect(store.claim(tenantB, hashA)).resolves.toMatchObject({ claimed: true });
    await expect(store.claim(tenantA, hashA)).resolves.toMatchObject({
      claimed: false,
      response: { status: 201, body: { id: 'a' } },
    });
  });

  it('binds the request fingerprint to method, path, and payload ordering', () => {
    expect(hashRequest('post', '/p', { a: 1, b: 2 })).toBe(hashRequest('POST', '/p', { b: 2, a: 1 }));
    expect(hashRequest('POST', '/p', { a: 1 })).not.toBe(hashRequest('POST', '/q', { a: 1 }));
    expect(hashRequest('POST', '/p', { a: 1 })).not.toBe(hashRequest('PUT', '/p', { a: 1 }));
  });
});
