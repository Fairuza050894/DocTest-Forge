import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { migrate } from './migrate.js';
import { provisionRequestRole, quoteIdentifier } from './provisioning.js';
import { seedSystemRoles } from './seed.js';

const DEFAULT_ADMIN_URL = 'postgresql://localhost:5432/postgres';

export interface DisposableDatabase {
  readonly name: string;
  readonly connectionString: string;
  readonly appRole: string;
  /** Cluster-level administrative connection; migrations, DB lifecycle only. */
  readonly clusterAdminPool: Pool;
  /** Privileged connection to the disposable database; test fixtures only. */
  readonly pool: Pool;
  /** Non-superuser application connection; request-path behavior. */
  readonly appPool: Pool;
  cleanup(): Promise<void>;
}

export interface DisposableDatabaseOptions {
  migrate?: boolean;
  seed?: boolean;
  provisionAppRole?: boolean;
}

function adminUrl(): string {
  const value = process.env.TEST_DATABASE_ADMIN_URL ?? DEFAULT_ADMIN_URL;
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error('TEST_DATABASE_ADMIN_URL must be a PostgreSQL connection string');
  }
  return value;
}

function databaseUrl(base: URL, name: string): string {
  const url = new URL(base.toString());
  url.pathname = `/${name}`;
  return url.toString();
}

export async function createDisposableDatabase(
  options: DisposableDatabaseOptions = {},
): Promise<DisposableDatabase> {
  const suffix = `${process.pid}_${Date.now().toString(36)}_${randomUUID().slice(0, 8)}`;
  const name = `doctest_forge_test_${suffix}`;
  const appRole = `doctest_forge_app_${suffix}`;
  const base = new URL(adminUrl());
  const clusterAdminPool = new Pool({ connectionString: base.toString() });
  await clusterAdminPool.query(`CREATE DATABASE ${quoteIdentifier(name)}`);
  const connectionString = databaseUrl(base, name);
  const pool = new Pool({ connectionString });
  // Cleanup drops the database with FORCE, which terminates stragglers; an
  // unhandled pool/client error event would crash the whole test run.
  pool.on('error', () => undefined);
  clusterAdminPool.on('error', () => undefined);
  try {
    if (options.migrate !== false) {
      await migrate(pool);
      if (options.seed !== false) await seedSystemRoles(pool);
      if (options.provisionAppRole !== false) await provisionRequestRole(pool, appRole);
    }
    const appUrl = new URL(connectionString);
    appUrl.username = appRole;
    appUrl.password = '';
    const appPool = new Pool({ connectionString: appUrl.toString() });
    appPool.on('error', () => undefined);
    return {
      name,
      connectionString,
      appRole,
      clusterAdminPool,
      pool,
      appPool,
      async cleanup() {
        await appPool.end().catch(() => undefined);
        await pool.end().catch(() => undefined);
        await clusterAdminPool.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)} WITH (FORCE)`);
        await clusterAdminPool.query(`DROP ROLE IF EXISTS ${quoteIdentifier(appRole)}`);
        await clusterAdminPool.end();
      },
    };
  } catch (error) {
    await pool.end().catch(() => undefined);
    await clusterAdminPool
      .query(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)} WITH (FORCE)`)
      .catch(() => undefined);
    await clusterAdminPool
      .query(`DROP ROLE IF EXISTS ${quoteIdentifier(appRole)}`)
      .catch(() => undefined);
    await clusterAdminPool.end();
    throw error;
  }
}
