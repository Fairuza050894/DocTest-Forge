import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Pool } from 'pg';

const migrationDirectoryCandidates = [
  new URL('../migrations', import.meta.url),
  new URL('../../migrations', import.meta.url),
];
const MIGRATIONS_DIRECTORY = fileURLToPath(
  migrationDirectoryCandidates.find((candidate) => existsSync(fileURLToPath(candidate))) ??
    migrationDirectoryCandidates[0]!,
);

/** Apply pending SQL migrations in filename order inside one transaction. */
export async function migrate(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    // Serialize concurrent migration runners before any DDL, including the
    // schema_migrations table itself.
    await client.query(`select pg_advisory_xact_lock(hashtext('doctest-forge-migrations'))`);
    await client.query(`
      create table if not exists schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      )
    `);
    const applied = new Set(
      (await client.query<{ name: string }>('select name from schema_migrations')).rows.map(
        (row) => row.name,
      ),
    );
    const files = readdirSync(MIGRATIONS_DIRECTORY)
      .filter((file) => file.endsWith('.sql'))
      .sort();
    for (const file of files) {
      if (applied.has(file)) continue;
      await client.query(readFileSync(`${MIGRATIONS_DIRECTORY}/${file}`, 'utf8'));
      await client.query('insert into schema_migrations (name) values ($1)', [file]);
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
