import type { AuditService } from '@doctest-forge/audit';
import { withTenantTransaction } from '@doctest-forge/database';
import {
  IngestionPipeline,
  createDefaultParserRegistry,
  createIntakeRepositories,
} from '@doctest-forge/intake-evidence';
import type { ArtifactStorage } from '@doctest-forge/platform';

export interface DispatchedIngestionJob {
  jobId: string;
  tenantId: string;
  projectId: string;
  sourceVersionId: string;
  actorId: string;
}

export interface IngestionDispatcherOptions {
  storage: ArtifactStorage;
  audit: Pick<AuditService, 'appendInTransaction'>;
}

export interface IngestionDispatcher {
  schedule(job: DispatchedIngestionJob): void;
}

/**
 * Lightweight in-process async dispatcher for newly uploaded sources in the API
 * process. It transitions a queued job to running under tenant isolation and
 * executes IngestionPipeline on the next event loop turn without blocking HTTP 201.
 */
export function createIngestionDispatcher(
  options: IngestionDispatcherOptions,
): IngestionDispatcher {
  const registry = createDefaultParserRegistry();

  const runJob = async (job: DispatchedIngestionJob): Promise<void> => {
    try {
      const claimed = await withTenantTransaction(job.tenantId, async (client) => {
        const result = await client.query<{ id: string }>(
          `update ingestion_jobs
              set state = 'running',
                  attempts = attempts + 1,
                  lease_owner = 'api-dispatcher',
                  lease_expires_at = now() + interval '5 minutes',
                  updated_at = now()
            where tenant_id = $1 and id = $2 and state = 'queued'
            returning id`,
          [job.tenantId, job.jobId],
        );
        return (result.rowCount ?? 0) > 0;
      });
      if (!claimed) return;

      const pipeline = new IngestionPipeline({
        repositories: createIntakeRepositories({
          tenantId: job.tenantId,
          actorId: job.actorId,
        }),
        storage: options.storage,
        registry,
        audit: options.audit,
        actorId: job.actorId,
        requestId: job.jobId,
      });

      const outcome = await pipeline.run({
        id: job.jobId,
        tenantId: job.tenantId,
        projectId: job.projectId,
        sourceVersionId: job.sourceVersionId,
      });

      if (outcome.state === 'failed') {
        console.warn(
          JSON.stringify({
            event: 'ingestion_dispatch_failed',
            tenantId: job.tenantId,
            jobId: job.jobId,
            errorCode: outcome.errorCode,
          }),
        );
      }
    } catch {
      console.error(
        JSON.stringify({
          event: 'ingestion_dispatch_error',
          tenantId: job.tenantId,
          jobId: job.jobId,
        }),
      );
    }
  };

  return {
    schedule(job: DispatchedIngestionJob): void {
      setImmediate(() => {
        void runJob(job);
      });
    },
  };
}
