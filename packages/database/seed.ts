import { Pool } from 'pg';
import { migrate } from './src/migrate.js';
import { seedSystemRoles } from './src/seed.js';

/**
 * Privileged database setup command for local and deployment environments.
 * Uses DATABASE_URL (an owner/migration role), never the request-path pool.
 */
const connectionString = process.env.DATABASE_URL;
if (!connectionString || !/^postgres(ql)?:\/\//.test(connectionString)) {
  console.error('DATABASE_URL must be a PostgreSQL connection string');
  process.exit(1);
}

const pool = new Pool({ connectionString });
try {
  await migrate(pool);
  await seedSystemRoles(pool);
  console.log('database migrations and system role seed applied');
} finally {
  await pool.end();
}
