import { Pool } from 'pg';
import { migrate } from './src/migrate.js';
import { provisionRequestRole, quoteIdentifier } from './src/provisioning.js';
import { seedSystemRoles } from './src/seed.js';

/**
 * Privileged database setup command for local and deployment environments.
 * Uses DATABASE_URL (an owner/migration role), never the request-path pool.
 * Creates or reconciles the non-privileged request role named by
 * APP_DATABASE_ROLE (default: doctest_forge_app).
 */
const connectionString = process.env.DATABASE_URL;
if (!connectionString || !/^postgres(ql)?:\/\//.test(connectionString)) {
  console.error('DATABASE_URL must be a PostgreSQL connection string');
  process.exit(1);
}
const appRole = process.env.APP_DATABASE_ROLE ?? 'doctest_forge_app';
// Validate before opening a connection so an unsafe name fails immediately.
quoteIdentifier(appRole);

const pool = new Pool({ connectionString });
try {
  await migrate(pool);
  await seedSystemRoles(pool);
  await provisionRequestRole(pool, appRole);
  console.log(`database migrations, system seed, and request role ${appRole} applied`);
} finally {
  await pool.end();
}
