import type { PoolClient } from 'pg';
import {
  AuditEventRecordSchema,
  AuditEventInputSchema,
  type AuditEventInput,
  type AuditEventRecord,
} from '@doctest-forge/contracts';
import { calculateEventHash } from './canonical-json.js';

export interface AuditAppendClient {
  query<T extends Record<string, unknown>>(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: T[]; rowCount: number | null }>;
}

export interface AuditServiceOptions {
  /** Runs work inside a tenant-scoped transaction (the database package's `withTenantTransaction`). */
  runInTenant: <T>(tenantId: string, work: (client: PoolClient) => Promise<T>) => Promise<T>;
}

interface ChainTailRow {
  sequence: string | number;
  event_hash: string;
}

interface AuditRow {
  id: string;
  tenant_id: string;
  sequence: string | number;
  workspace_id: string | null;
  project_id: string | null;
  actor_id: string;
  action: string;
  target_type: string;
  target_id: string;
  occurred_at: Date | string;
  request_id: string;
  metadata: Record<string, unknown>;
  previous_hash: string | null;
  event_hash: string;
}

/**
 * Appends audit events to one per-tenant hash chain. The chain tail is read
 * under a transaction advisory lock keyed by tenant, so concurrent appends are
 * serialized and each committed event has exactly one predecessor.
 */
export class AuditService {
  private readonly runInTenant: AuditServiceOptions['runInTenant'];

  constructor(options: AuditServiceOptions) {
    this.runInTenant = options.runInTenant;
  }

  async append(input: AuditEventInput): Promise<AuditEventRecord> {
    const parsed = AuditEventInputSchema.parse(input);
    return this.runInTenant(parsed.tenantId, async (client) => {
      await client.query(`select pg_advisory_xact_lock(hashtext($1))`, [
        `audit-chain:${parsed.tenantId}`,
      ]);
      const tail = await client.query<ChainTailRow>(
        `select sequence, event_hash from audit_events
         where tenant_id = $1 order by sequence desc limit 1`,
        [parsed.tenantId],
      );
      const previous = tail.rows[0];
      const sequence = previous ? Number(previous.sequence) + 1 : 1;
      const previousHash = previous ? previous.event_hash : null;
      const eventHash = calculateEventHash(previousHash, parsed);
      const inserted = await client.query<AuditRow>(
        `insert into audit_events
           (tenant_id, sequence, workspace_id, project_id, actor_id, action, target_type,
            target_id, occurred_at, request_id, metadata, previous_hash, event_hash)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         returning id, tenant_id, sequence, workspace_id, project_id, actor_id, action,
                   target_type, target_id, occurred_at, request_id, metadata,
                   previous_hash, event_hash`,
        [
          parsed.tenantId,
          sequence,
          parsed.workspaceId ?? null,
          parsed.projectId ?? null,
          parsed.actorId,
          parsed.action,
          parsed.targetType,
          parsed.targetId,
          parsed.occurredAt,
          parsed.requestId,
          parsed.metadata ?? {},
          previousHash,
          eventHash,
        ],
      );
      const row = inserted.rows[0];
      if (!row) throw new Error('audit append returned no row');
      return AuditEventRecordSchema.parse({
        id: row.id,
        tenantId: row.tenant_id,
        workspaceId: row.workspace_id ?? undefined,
        projectId: row.project_id ?? undefined,
        actorId: row.actor_id,
        action: row.action,
        targetType: row.target_type,
        targetId: row.target_id,
        occurredAt: new Date(row.occurred_at).toISOString(),
        requestId: row.request_id,
        metadata: row.metadata,
        sequence: Number(row.sequence),
        previousHash: row.previous_hash,
        eventHash: row.event_hash,
      });
    });
  }
}
