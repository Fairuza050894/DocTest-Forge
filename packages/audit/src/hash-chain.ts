import type { AuditEventRecord } from '@doctest-forge/contracts';
import { calculateEventHash } from './canonical-json.js';

export interface ChainedEvent {
  event: AuditEventRecord;
  previousHash: string | null;
}

/** Builds an ordered chain from already-validated events (used by fixtures/tests). */
export function linkChain(
  inputs: readonly Omit<AuditEventRecord, 'sequence' | 'previousHash' | 'eventHash'>[],
): AuditEventRecord[] {
  let previousHash: string | null = null;
  return inputs.map((input, index) => {
    const eventHash = calculateEventHash(previousHash, input);
    const event: AuditEventRecord = {
      ...input,
      sequence: index + 1,
      previousHash,
      eventHash,
    };
    previousHash = eventHash;
    return event;
  });
}
