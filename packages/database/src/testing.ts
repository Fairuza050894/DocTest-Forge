import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { migrate } from './migrate.js';
import { seedSystemRoles } from './seed.js';

const DEFAULT_ADMIN_URL = 'postgresql://localhost:5432/postgres';

export interface DisposableDatabase {
  readonly name: string;
  readonly appRole: string;
  /** Cluster-level administrative connection; migrations, DB lifecycle only. */
  readonly clusterAdminPool: Pool;
  /** Privileged connection to the disposable database; test fixtures only. */
  readonly pool: Pool;
  /** Non-superuser application connection; request-path behavior. */
  readonly appPool: Pool;
  cleanup(): Promise<void>;
}

function adminUrl(): string {
  const value = process.env.TEST_DATABASE_ADMIN_URL ?? DEFAULT_ADMIN_URL;
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error('TEST_DATABASE_ADMIN_URL must be a PostgreSQL connection string');
  }
  return value;
}

function quoteIdentifier(value: string): string {
  if (!/^[a-z][a-z0-9_]{0,62}$/.test(value)) {
    throw new Error('unsafe generated identifier');
  }
  return `"${value}"`;
}

function databaseUrl(base: URL, name: string): string {
  const url = new URL(base.toString());
  url.pathname = `/${name}`;
  return url.toString();
}

export async function createDisposableDatabase(): Promise<DisposableDatabase> {
  const suffix = `${process.pid}_${Date.now().toString(36)}_${randomUUID().slice(0, 8)}`;
  const name = `doctest_forge_test_${suffix}`;
  const appRole = `doctest_forge_app_${suffix}`;
  const base = new URL(adminUrl());
  const clusterAdminPool = new Pool({ connectionString: base.toString() });
  await clusterAdminPool.query(`CREATE DATABASE ${quoteIdentifier(name)}`);
  const pool = new Pool({ connectionString: databaseUrl(base, name) });
  try {
    await migrate(pool);
    await seedSystemRoles(pool);
    await clusterAdminPool.query(
      `CREATE ROLE ${quoteIdentifier(appRole)} LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE`,
    );
    const quotedRole = quoteIdentifier(appRole);
    await pool.query(`GRANT USAGE ON SCHEMA public TO ${quotedRole}`);
    await pool.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${quotedRole}`);
    await pool.query(`REVOKE ALL ON TABLE schema_migrations FROM ${quotedRole}`);
    await pool.query(`REVOKE UPDATE, DELETE ON TABLE audit_events FROM ${quotedRole}`);
    await pool.query(
      `REVOKE INSERT, UPDATE, DELETE ON TABLE roles, permissions, role_permissions FROM ${quotedRole}`,
    );
    await pool.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${quotedRole}`);
    const appUrl = new URL(databaseUrl(base, name));
    appUrl.username = appRole;
    appUrl.password = '';
    const appPool = new Pool({ connectionString: appUrl.toString() });
    return {
      name,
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
