import { createHash } from 'node:crypto';
import { z } from 'zod';

const KEY_PATTERN = /^[A-Za-z0-9._:-]{8,200}$/;
const MAX_RESPONSE_BYTES = 1024 * 1024;

export interface StoredResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

export interface IdempotencyClaim {
  key: string;
  requestHash: string;
  /** True when this caller created the claim; false for an in-flight duplicate. */
  claimed: boolean;
  expiresAt: string;
  response?: StoredResponse;
}

export interface IdempotencyConflict {
  conflict: true;
  reason: 'REQUEST_MISMATCH';
  key: string;
}

export interface IdempotencyInFlight {
  inFlight: true;
  key: string;
}

export type ClaimResult = IdempotencyClaim | IdempotencyConflict | IdempotencyInFlight;
export type ReplayResult = StoredResponse | IdempotencyConflict | IdempotencyInFlight;

interface Entry {
  key: string;
  requestHash: string;
  state: 'in-flight' | 'complete';
  expiresAt: number;
  createdAt: number;
  response?: StoredResponse;
}

export interface IdempotencyStoreOptions {
  ttlMs?: number;
  now?: () => number;
  /** Bounded entries; expired entries are removed first, then the oldest. */
  maxEntries?: number;
}

const StoredResponseSchema = z.object({
  status: z.number().int().min(100).max(599),
  body: z.unknown(),
  headers: z.record(z.string(), z.string()).optional(),
});

/**
 * Namespaces a client idempotency key by the authenticated caller, so two
 * tenants (or users) reusing the same key value never share a stored response.
 */
export function scopeIdempotencyKey(scope: string, key: string): string {
  const digest = createHash('sha256').update(`${scope}\u0000${key}`).digest('hex');
  return `scoped-${digest.slice(0, 64)}`;
}

/** Stable request fingerprint: method, path, and canonicalized payload. */
export function hashRequest(method: string, path: string, payload: unknown): string {
  const canonical = JSON.stringify({ method: method.toUpperCase(), path, payload }, (_key, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort());
    }
    return value;
  });
  return createHash('sha256').update(canonical).digest('hex');
}

/**
 * In-memory idempotency store with atomic synchronous claim semantics: one
 * claim per key, no check-then-insert gap. It is bounded and TTL-expiring.
 * Production may swap in a PostgreSQL/Redis implementation behind the same
 * interface; the claim contract does not change.
 */
export class IdempotencyStore {
  private readonly entries = new Map<string, Entry>();
  private readonly ttlMs: number;
  private readonly now: () => number;
  private readonly maxEntries: number;

  constructor(options: IdempotencyStoreOptions = {}) {
    this.ttlMs = options.ttlMs ?? 24 * 60 * 60 * 1000;
    this.now = options.now ?? (() => Date.now());
    this.maxEntries = options.maxEntries ?? 10_000;
    if (!Number.isInteger(this.ttlMs) || this.ttlMs <= 0) {
      throw new Error('ttlMs must be a positive integer');
    }
    if (!Number.isInteger(this.maxEntries) || this.maxEntries <= 0) {
      throw new Error('maxEntries must be a positive integer');
    }
  }

  async claim(key: string, requestHash: string): Promise<ClaimResult> {
    if (!KEY_PATTERN.test(key)) throw new Error('idempotency key is malformed');
    if (!/^[a-f0-9]{64}$/.test(requestHash)) throw new Error('request hash is malformed');
    this.prune();
    const existing = this.entries.get(key);
    if (existing) {
      if (existing.requestHash !== requestHash) {
        return { conflict: true, reason: 'REQUEST_MISMATCH', key };
      }
      if (existing.state === 'in-flight') {
        return { inFlight: true, key };
      }
      return Promise.resolve({
        key,
        requestHash,
        claimed: false,
        expiresAt: new Date(existing.expiresAt).toISOString(),
        response: existing.response,
      });
    }
    const now = this.now();
    const entry: Entry = {
      key,
      requestHash,
      state: 'in-flight',
      createdAt: now,
      expiresAt: now + this.ttlMs,
    };
    this.entries.set(key, entry);
    this.evictOverflow();
    return Promise.resolve({
      key,
      requestHash,
      claimed: true,
      expiresAt: new Date(entry.expiresAt).toISOString(),
    });
  }

  async complete(key: string, response: StoredResponse): Promise<void> {
    const parsed = StoredResponseSchema.parse(response);
    if (Buffer.byteLength(JSON.stringify(parsed.body)) > MAX_RESPONSE_BYTES) {
      throw new Error('stored response exceeds the size limit');
    }
    const entry = this.entries.get(key);
    if (!entry) throw new Error('no claimed idempotency key to complete');
    if (entry.state === 'complete') throw new Error('idempotency key is already complete');
    entry.state = 'complete';
    entry.response = parsed;
  }

  async replayOrReject(key: string, requestHash: string): Promise<ReplayResult> {
    const entry = this.entries.get(key);
    if (!entry || entry.expiresAt <= this.now()) {
      if (entry) this.entries.delete(key);
      return { conflict: true, reason: 'REQUEST_MISMATCH', key };
    }
    if (entry.requestHash !== requestHash) {
      return { conflict: true, reason: 'REQUEST_MISMATCH', key };
    }
    if (entry.state === 'in-flight') return { inFlight: true, key };
    return entry.response!;
  }

  private prune(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
  }

  private evictOverflow(): void {
    while (this.entries.size > this.maxEntries) {
      const oldest = [...this.entries.values()].sort(
        (left, right) => left.createdAt - right.createdAt,
      )[0];
      if (!oldest) return;
      this.entries.delete(oldest.key);
    }
  }
}
