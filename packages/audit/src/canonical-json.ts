import { createHash } from 'node:crypto';
import {
  AuditEventInputSchema,
  AuditEventRecordSchema,
  type AuditEventInput,
  type AuditEventRecord,
} from '@doctest-forge/contracts';

/**
 * Fields excluded from the hashed payload: chain fields are derived, and
 * metadata is allowlisted by the caller before it reaches this module.
 */
const HASHED_FIELDS = [
  'tenantId',
  'workspaceId',
  'projectId',
  'actorId',
  'action',
  'targetType',
  'targetId',
  'occurredAt',
  'requestId',
  'metadata',
] as const;

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

function canonicalValue(value: unknown, path: string): JsonValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`non-finite number at ${path}`);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => canonicalValue(item, `${path}[${index}]`));
  }
  if (typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(`unsupported non-plain object at ${path}`);
    }
    const record = value as Record<string, unknown>;
    const result: { [key: string]: JsonValue } = {};
    for (const key of Object.keys(record).sort()) {
      if (record[key] === undefined) continue;
      result[key] = canonicalValue(record[key], `${path}.${key}`);
    }
    return result;
  }
  throw new Error(`unsupported JSON value at ${path}`);
}

/** Deterministic JSON: sorted object keys, no whitespace, stable arrays. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value, '$'));
}

/** The exact, ordered payload covered by an audit event hash. */
export function canonicalAuditPayload(
  event: Pick<AuditEventRecord, (typeof HASHED_FIELDS)[number]>,
): string {
  const payload: Record<string, unknown> = {};
  for (const field of HASHED_FIELDS) {
    const value = event[field];
    if (value !== undefined) payload[field] = value;
  }
  return canonicalJson(payload);
}

/** SHA-256 over the previous hash (or empty for the first event) plus payload. */
export function calculateEventHash(
  previousHash: string | null,
  event: Pick<AuditEventRecord, (typeof HASHED_FIELDS)[number]>,
): string {
  const previous = previousHash ?? '';
  return createHash('sha256')
    .update(previous, 'utf8')
    .update(canonicalAuditPayload(event), 'utf8')
    .digest('hex');
}

/** Validate and normalize input before it enters the append transaction. */
export function parseAuditInput(input: AuditEventInput): AuditEventInput {
  return AuditEventInputSchema.parse(input);
}

export function parseAuditRecord(input: unknown): AuditEventRecord {
  return AuditEventRecordSchema.parse(input);
}
