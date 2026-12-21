import type { Pool, PoolClient } from 'pg';

let configuredPool: Pool | undefined;

/** Configure the application connection pool used by scoped repositories. */
export function configureDatabase(pool: Pool): void {
  configuredPool = pool;
}

export function getDatabasePool(): Pool {
  if (!configuredPool) {
    throw new Error('database pool has not been configured');
  }
  return configuredPool;
}

/**
 * Run a unit of work in a transaction with the tenant context scoped to that
 * transaction. A lingering connection setting can never expose another tenant.
 */
export async function withTenantTransaction<T>(
  tenantId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getDatabasePool().connect();
  try {
    await client.query('begin');
    await client.query(`select set_config('app.tenant_id', $1, true)`, [tenantId]);
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
