import { describe, expect, it } from 'vitest';
import { ApiErrorSchema } from './errors.js';

describe('API error envelope', () => {
  it('requires a structured error and does not coerce malformed values', () => {
    const valid = { error: { code: 'FORBIDDEN', message: 'Access denied', details: { scope: 'project' } } };
    expect(ApiErrorSchema.parse(valid)).toEqual(valid);
    expect(ApiErrorSchema.safeParse({ error: { code: 12, message: 'Access denied' } }).success).toBe(false);
    expect(ApiErrorSchema.safeParse({ code: 'FORBIDDEN', message: 'Access denied' }).success).toBe(false);
    expect(ApiErrorSchema.safeParse({ error: { code: 'BAD', message: 'x', extra: true } }).success).toBe(false);
  });
});
