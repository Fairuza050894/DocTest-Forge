import { describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type AuditEventRecord,
} from '@doctest-forge/contracts';
import { canonicalJson, calculateEventHash } from './canonical-json.js';
import { AuditVerifier } from './audit-verifier.js';
import { linkChain } from './hash-chain.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const otherTenantId = TenantIdSchema.parse('22222222-2222-4222-8222-222222222222');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');

function input(overrides: Partial<Omit<AuditEventRecord, 'sequence' | 'previousHash' | 'eventHash'>> = {}) {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    tenantId,
    workspaceId,
    projectId,
    actorId: userId,
    action: 'project.created',
    targetType: 'project',
    targetId: projectId,
    occurredAt: '2026-12-21T00:00:00.000Z',
    requestId: 'request-1',
    metadata: { name: 'Example', nested: { b: 2, a: 1 }, tags: ['z', 'a'] },
    ...overrides,
  } as Omit<AuditEventRecord, 'sequence' | 'previousHash' | 'eventHash'>;
}

describe('canonical audit JSON', () => {
  it('sorts object keys deterministically while preserving array order', () => {
    expect(canonicalJson({ b: 1, a: { d: [3, 1], c: true } })).toBe(
      '{"a":{"c":true,"d":[3,1]},"b":1}',
    );
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
  });

  it('rejects values that cannot serialize deterministically', () => {
    expect(() => canonicalJson({ bad: Number.NaN })).toThrow(/non-finite/);
    expect(() => canonicalJson({ bad: undefined as never })).not.toThrow();
    expect(() => canonicalJson({ when: new Date() })).toThrow(/unsupported/);
  });
});

describe('audit hash chain and verifier', () => {
  const verifier = new AuditVerifier();
  const chain = linkChain([input(), input({ action: 'project.updated', requestId: 'request-2' })]);

  it('starts with a null previous hash and chains each event', () => {
    expect(chain[0]).toMatchObject({ sequence: 1, previousHash: null });
    expect(chain[1]).toMatchObject({ sequence: 2, previousHash: chain[0]!.eventHash });
    expect(chain[1]!.eventHash).toBe(calculateEventHash(chain[0]!.eventHash, chain[1]!));
    expect(verifier.verify(chain)).toEqual({ valid: true, checkedEvents: 2 });
  });

  it('rejects a changed event payload', () => {
    const changed = [{ ...chain[0]!, action: 'project.deleted' }, chain[1]!];
    expect(verifier.verify(changed)).toMatchObject({
      valid: false,
      failureIndex: 0,
      reason: 'HASH_MISMATCH',
    });
  });

  it('rejects a removed event', () => {
    const third = linkChain([
      input(),
      input({ action: 'project.updated', requestId: 'request-2' }),
      input({ action: 'project.deleted', requestId: 'request-3' }),
    ]);
    expect(verifier.verify([third[0]!, third[2]!])).toMatchObject({
      valid: false,
      failureIndex: 1,
      reason: 'OUT_OF_ORDER',
    });
  });

  it('rejects reordered events', () => {
    expect(verifier.verify([chain[1]!, chain[0]!])).toMatchObject({
      valid: false,
      failureIndex: 0,
      reason: 'OUT_OF_ORDER',
    });
  });

  it('rejects a chain whose tenant changes mid-stream', () => {
    const foreign = linkChain([input({ tenantId: otherTenantId })])[0]!;
    expect(verifier.verify([chain[0]!, { ...chain[1]!, tenantId: otherTenantId }])).toMatchObject({
      valid: false,
      reason: 'HASH_MISMATCH',
    });
    expect(foreign.tenantId).toBe(otherTenantId);
  });

  it('rejects a broken link even when the event hash is self-consistent', () => {
    const forgedSecond = {
      ...chain[1]!,
      previousHash: 'f'.repeat(64),
      eventHash: calculateEventHash('f'.repeat(64), chain[1]!),
    };
    expect(verifier.verify([chain[0]!, forgedSecond])).toMatchObject({
      valid: false,
      failureIndex: 1,
      reason: 'BROKEN_LINK',
    });
  });
});
