import type { PoolClient } from 'pg';
import { TenantIdSchema, IngestionJobIdSchema, ProjectIdSchema, SourceVersionIdSchema, type IngestionJob } from '@doctest-forge/contracts';
import { withTenantTransaction } from '@doctest-forge/database';

export interface ClaimedJob extends IngestionJob { leaseOwner: string }

export class JobQueue {
  private readonly tenantId: string;
  private readonly transact: <T>(work: (client: PoolClient) => Promise<T>) => Promise<T>;

  constructor(input: { tenantId: string; transact?: <T>(work: (client: PoolClient) => Promise<T>) => Promise<T> }) {
    this.tenantId = TenantIdSchema.parse(input.tenantId);
    this.transact = input.transact ?? ((work) => withTenantTransaction(this.tenantId, work));
  }

  claim(owner: string, leaseMs: number): Promise<ClaimedJob | null> {
    this.validateLease(owner, leaseMs);
    return this.transact(async (client) => {
      const { rows } = await client.query<JobRow>(
        `with candidate as (
           select id from ingestion_jobs
           where tenant_id = $1 and (state = 'queued' or (state = 'running' and lease_expires_at <= now()))
           order by created_at, id for update skip locked limit 1
         )
         update ingestion_jobs j set state = 'running', lease_owner = $2,
           lease_expires_at = now() + ($3::bigint * interval '1 millisecond'),
           attempts = j.attempts + 1, updated_at = now()
         from candidate c where j.tenant_id = $1 and j.id = c.id returning j.*`,
        [this.tenantId, owner, leaseMs],
      );
      return rows[0] ? toClaimed(rows[0], owner) : null;
    });
  }

  heartbeat(jobId: string, owner: string, leaseMs: number): Promise<boolean> {
    this.validateLease(owner, leaseMs);
    return this.transact(async (client) => {
      const result = await client.query(
        `update ingestion_jobs set lease_expires_at = now() + ($4::bigint * interval '1 millisecond'), updated_at = now()
         where tenant_id = $1 and id = $2 and state = 'running' and lease_owner = $3 and lease_expires_at > now()`,
        [this.tenantId, IngestionJobIdSchema.parse(jobId), owner, leaseMs],
      );
      return result.rowCount === 1;
    });
  }

  complete(jobId: string, owner: string): Promise<boolean> {
    return this.transact(async (client) => {
      const result = await client.query(
        `update ingestion_jobs set state = 'succeeded', lease_owner = null, lease_expires_at = null, last_error = null, updated_at = now()
         where tenant_id = $1 and id = $2 and state = 'running' and lease_owner = $3 and lease_expires_at > now()`,
        [this.tenantId, IngestionJobIdSchema.parse(jobId), owner],
      );
      return result.rowCount === 1;
    });
  }

  fail(jobId: string, owner: string, attempt: number, error: string, maxAttempts = 3): Promise<'queued' | 'failed' | null> {
    if (!Number.isSafeInteger(attempt) || attempt < 1 || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1) throw new Error('invalid retry count');
    return this.transact(async (client) => {
      const { rows } = await client.query<{ state: 'queued' | 'failed' }>(
        `update ingestion_jobs set state = case when $4 >= $5 then 'failed' else 'queued' end,
           last_error = left($6, 500), lease_owner = null, lease_expires_at = null, updated_at = now()
         where tenant_id = $1 and id = $2 and state = 'running' and lease_owner = $3 and attempts = $4
         returning state`,
        [this.tenantId, IngestionJobIdSchema.parse(jobId), owner, attempt, maxAttempts, error],
      );
      if (rows[0]?.state === 'failed') {
        await client.query(
          `update sources s set status = 'failed'
           from ingestion_jobs j join source_versions v on v.tenant_id = j.tenant_id and v.id = j.source_version_id
           where j.tenant_id = $1 and j.id = $2 and j.state = 'failed'
             and s.tenant_id = v.tenant_id and s.id = v.source_id`,
          [this.tenantId, IngestionJobIdSchema.parse(jobId)],
        );
      }
      return rows[0]?.state ?? null;
    });
  }

  cancel(jobId: string): Promise<boolean> {
    return this.transact(async (client) => {
      const result = await client.query(
        `update ingestion_jobs set state = 'cancelled', lease_owner = null, lease_expires_at = null, updated_at = now()
         where tenant_id = $1 and id = $2 and state in ('queued', 'running')`,
        [this.tenantId, IngestionJobIdSchema.parse(jobId)],
      );
      return result.rowCount === 1;
    });
  }

  private validateLease(owner: string, leaseMs: number): void {
    if (!owner.trim() || owner.length > 120 || !Number.isSafeInteger(leaseMs) || leaseMs <= 0) throw new Error('invalid job lease');
  }
}

interface JobRow {
  id: string; tenant_id: string; project_id: string; source_version_id: string; state: IngestionJob['state'];
  attempts: number; last_error: string | null; created_at: Date | string; updated_at: Date | string;
}

function toClaimed(row: JobRow, owner: string): ClaimedJob {
  return {
    id: IngestionJobIdSchema.parse(row.id), tenantId: TenantIdSchema.parse(row.tenant_id), projectId: ProjectIdSchema.parse(row.project_id),
    sourceVersionId: SourceVersionIdSchema.parse(row.source_version_id),
    state: row.state, attempts: row.attempts, lastError: row.last_error,
    createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString(), leaseOwner: owner,
  };
}
