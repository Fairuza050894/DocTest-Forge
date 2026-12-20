import { describe, expect, it } from 'vitest';
import { AuditEventInputSchema, AuditEventRecordSchema, AuditVerificationResultSchema } from './audit.js';

describe('audit contracts', () => {
  const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
  const input = { tenantId: id, actorId: id, action: 'project.created', targetType: 'project', targetId: id, occurredAt: '2026-12-20T00:00:00.000Z', requestId: id, metadata: { source: 'api' } };
  it('accepts valid audit input and rejects malformed scope or time without coercion', () => {
    expect(AuditEventInputSchema.parse(input)).toEqual(input);
    expect(AuditEventInputSchema.safeParse({ ...input, tenantId: 'bad' }).success).toBe(false);
    expect(AuditEventInputSchema.safeParse({ ...input, occurredAt: 'yesterday' }).success).toBe(false);
  });
  it('validates records and verification result shape', () => {
    expect(AuditEventRecordSchema.safeParse({ ...input, id, sequence: 1, previousHash: null, eventHash: 'a'.repeat(64) }).success).toBe(true);
    expect(AuditVerificationResultSchema.safeParse({ valid: false, checkedEvents: 4, failureIndex: 2, reason: 'HASH_MISMATCH' }).success).toBe(true);
    expect(AuditVerificationResultSchema.safeParse({ valid: true, checkedEvents: -1 }).success).toBe(false);
  });
});
