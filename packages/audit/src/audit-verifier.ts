import {
  AuditVerificationResultSchema,
  type AuditEventRecord,
  type AuditVerificationResult,
} from '@doctest-forge/contracts';
import { calculateEventHash } from './canonical-json.js';

export type AuditFailureReason = 'HASH_MISMATCH' | 'BROKEN_LINK' | 'OUT_OF_ORDER';

export interface AuditChainProgress {
  previousHash: string | null;
  expectedSequence: number;
  checkedEvents: number;
}

export type ChainStep =
  | { ok: true; progress: AuditChainProgress }
  | { ok: false; progress: AuditChainProgress; reason: AuditFailureReason };

export function startChain(): AuditChainProgress {
  return { previousHash: null, expectedSequence: 1, checkedEvents: 0 };
}

/**
 * Validates one event against the chain so far. Exported so the API can verify
 * a whole tenant chain page by page without holding it in memory; a changed
 * payload fails HASH_MISMATCH, a removed event fails BROKEN_LINK or
 * OUT_OF_ORDER, and a reordered event fails OUT_OF_ORDER.
 */
export function advanceChain(progress: AuditChainProgress, event: AuditEventRecord): ChainStep {
  if (event.sequence !== progress.expectedSequence) {
    return { ok: false, progress, reason: 'OUT_OF_ORDER' };
  }
  if (event.previousHash !== progress.previousHash) {
    return { ok: false, progress, reason: 'BROKEN_LINK' };
  }
  if (calculateEventHash(progress.previousHash, event) !== event.eventHash) {
    return { ok: false, progress, reason: 'HASH_MISMATCH' };
  }
  return {
    ok: true,
    progress: {
      previousHash: event.eventHash,
      expectedSequence: progress.expectedSequence + 1,
      checkedEvents: progress.checkedEvents + 1,
    },
  };
}

export class AuditVerifier {
  verify(events: readonly AuditEventRecord[]): AuditVerificationResult {
    let progress = startChain();
    while (progress.checkedEvents < events.length) {
      const step = advanceChain(progress, events[progress.checkedEvents]!);
      if (!step.ok) {
        return AuditVerificationResultSchema.parse({
          valid: false,
          checkedEvents: progress.checkedEvents,
          failureIndex: progress.checkedEvents,
          reason: step.reason,
        });
      }
      progress = step.progress;
    }
    return AuditVerificationResultSchema.parse({
      valid: true,
      checkedEvents: progress.checkedEvents,
    });
  }
}

export function createAuditVerifier(): AuditVerifier {
  return new AuditVerifier();
}
