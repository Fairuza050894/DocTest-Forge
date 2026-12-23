import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { loadConfig } from '@doctest-forge/config';
import { configureDatabase, withTenantTransaction } from '@doctest-forge/database';
import { AuditService } from '@doctest-forge/audit';
import { TenantIdSchema } from '@doctest-forge/contracts';
import { IngestionPipeline, createDefaultParserRegistry, createIntakeRepositories, JobConsumer, JobQueue } from '@doctest-forge/intake-evidence';
import { InMemoryArtifactStorage, InProcessWorkflowRunner } from '@doctest-forge/platform';
import { WorkerRuntime } from './worker-runtime.js';

const config = loadConfig(process.env);
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');
const pool = new Pool({ connectionString: databaseUrl });
configureDatabase(pool);
const runtime = new WorkerRuntime({
  workflows: new InProcessWorkflowRunner(),
  readinessChecks: [async () => { await pool.query('select 1'); return 'ok'; }],
});
const startup = await runtime.startup();
if (!startup.ready) {
  console.error('worker dependencies are not ready');
  await pool.end();
  process.exitCode = 1;
} else {
  const tenantId = TenantIdSchema.parse(process.env.WORKER_TENANT_ID);
  const actorId = process.env.WORKER_ACTOR_ID;
  if (!actorId) throw new Error('WORKER_ACTOR_ID is required');
  const storage = new InMemoryArtifactStorage({ maxBytes: 25 * 1024 * 1024 });
  const audit = new AuditService({ runInTenant: withTenantTransaction });
  const queue = new JobQueue({ tenantId });
  const pipeline = new IngestionPipeline({ repositories: createIntakeRepositories({ tenantId, actorId }), storage, registry: createDefaultParserRegistry(), audit, actorId });
  const consumer = new JobConsumer({ queue, pipeline, owner: process.env.WORKER_ID ?? randomUUID(), leaseMs: 30_000 });
  const abort = new AbortController();
  process.once('SIGINT', () => abort.abort());
  process.once('SIGTERM', () => abort.abort());
  console.log(`worker ready in ${config.nodeEnv}`);
  try {
    await consumer.run(abort.signal);
  } finally {
    await pool.end();
  }
}
