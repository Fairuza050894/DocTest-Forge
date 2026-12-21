import { AuditVerificationResultSchema, type AuditEventRecord, type AuditVerificationResult } from '@doctest-forge/contracts';
import { calculateEventHash } from './canonical-json.js';

/**
 * Verifies one tenant's sequence-ordered chain. A changed payload fails
 * HASH_MISMATCH, a removed event fails BROKEN_LINK, and a reordered event fails
 * OUT_OF_ORDER.
 */
export class AuditVerifier {
  verify(events: readonly AuditEventRecord[]): AuditVerificationResult {
    let previousHash: string | null = null;
    let expectedSequence = 1;
    for (let index = 0; index < events.length; index += 1) {
      const event = events[index]!;
      if (event.sequence !== expectedSequence) {
        return AuditVerificationResultSchema.parse({
          valid: false,
          checkedEvents: index,
          failureIndex: index,
          reason: 'OUT_OF_ORDER',
        });
      }
      if (event.previousHash !== previousHash) {
        return AuditVerificationResultSchema.parse({
          valid: false,
          checkedEvents: index,
          failureIndex: index,
          reason: 'BROKEN_LINK',
        });
      }
      if (calculateEventHash(previousHash, event) !== event.eventHash) {
        return AuditVerificationResultSchema.parse({
          valid: false,
          checkedEvents: index,
          failureIndex: index,
          reason: 'HASH_MISMATCH',
        });
      }
      previousHash = event.eventHash;
      expectedSequence += 1;
    }
    return AuditVerificationResultSchema.parse({ valid: true, checkedEvents: events.length });
  }
}

export function createAuditVerifier(): AuditVerifier {
  return new AuditVerifier();
}
