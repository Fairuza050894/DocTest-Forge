import type { Pool } from 'pg';

export function quoteIdentifier(value: string): string {
  if (!/^[a-z][a-z0-9_]{0,62}$/.test(value)) {
    throw new Error('unsafe generated identifier');
  }
  return `"${value}"`;
}

/**
 * Create or reconcile the non-privileged request-path role. The role can read
 * and write tenant rows subject to RLS, but cannot alter system roles or
 * update/delete audit events.
 */
export async function provisionRequestRole(pool: Pool, roleName: string): Promise<void> {
  const quoted = quoteIdentifier(roleName);
  const existing = await pool.query(`select 1 from pg_roles where rolname = $1`, [roleName]);
  if ((existing.rowCount ?? 0) === 0) {
    await pool.query(
      `create role ${quoted} login nosuperuser nobypassrls nocreatedb nocreaterole`,
    );
  } else {
    // Fail closed: an existing role must not retain privileged attributes
    // that bypass RLS or the audit-append-only revokes.
    await pool.query(
      `alter role ${quoted} login nosuperuser nobypassrls nocreatedb nocreaterole`,
    );
  }
  await pool.query(`grant usage on schema public to ${quoted}`);
  await pool.query(
    `grant select, insert, update, delete on all tables in schema public to ${quoted}`,
  );
  await pool.query(`revoke all on table schema_migrations from ${quoted}`);
  await pool.query(`revoke update, delete on table audit_events from ${quoted}`);
  await pool.query(
    `revoke insert, update, delete on table roles, permissions, role_permissions from ${quoted}`,
  );
  await pool.query(`grant usage, select on all sequences in schema public to ${quoted}`);
}
