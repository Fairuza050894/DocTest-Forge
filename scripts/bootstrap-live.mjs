import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL, URL } from 'node:url';
import { build } from 'esbuild';
import { Pool } from 'pg';

const bundleOut = resolve('dist/bundles/database-bootstrap.mjs');
cpSync(resolve('packages/database/migrations'), resolve('dist/migrations'), { recursive: true });
await build({
  entryPoints: ['packages/database/src/index.ts'],
  outfile: bundleOut,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['pg-native'],
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});

const {
  migrate,
  provisionRequestRole,
  quoteIdentifier,
  seedEnterpriseDemoData,
  seedSystemRoles,
} = await import(pathToFileURL(bundleOut).href);

const adminUrl = process.env.ADMIN_DATABASE_URL ?? 'postgresql://127.0.0.1:5432/postgres';
const targetDb = process.env.POSTGRES_DB ?? 'doctest_forge';
const appRole = process.env.APP_DATABASE_ROLE ?? 'doctest_forge_app';
const targetUrl = new URL(adminUrl);
targetUrl.pathname = `/${targetDb}`;

quoteIdentifier(targetDb);
quoteIdentifier(appRole);

const adminPool = new Pool({ connectionString: adminUrl });
try {
  const existing = await adminPool.query('select 1 from pg_database where datname = $1', [targetDb]);
  if ((existing.rowCount ?? 0) === 0) {
    await adminPool.query(`create database ${quoteIdentifier(targetDb)}`);
    console.log(`created database ${targetDb}`);
  }
} finally {
  await adminPool.end();
}

const pool = new Pool({ connectionString: targetUrl.toString() });
try {
  await migrate(pool);
  await seedSystemRoles(pool);
  await provisionRequestRole(pool, appRole);
  await seedEnterpriseDemoData(pool);
  console.log(`bootstrapped ${targetDb} with migrations, system roles, ${appRole}, and enterprise demo seed`);
} finally {
  await pool.end();
}
