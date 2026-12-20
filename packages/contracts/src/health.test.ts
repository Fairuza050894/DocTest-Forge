import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from './health.js';

describe('health contracts', () => {
  it('distinguishes healthy and unhealthy statuses and rejects malformed timestamps', () => {
    expect(HealthResponseSchema.safeParse({ status: 'ok', checkedAt: '2026-12-20T00:00:00.000Z' }).success).toBe(true);
    expect(HealthResponseSchema.safeParse({ status: 'degraded', checkedAt: '2026-12-20T00:00:00.000Z', dependencies: { database: 'unavailable' } }).success).toBe(true);
    expect(HealthResponseSchema.safeParse({ status: 'unknown', checkedAt: 'yesterday' }).success).toBe(false);
  });
});
