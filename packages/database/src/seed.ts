import type { Pool } from 'pg';

export const SYSTEM_ROLES = [
  'Platform Admin',
  'Project Owner',
  'Business Analyst',
  'Product Manager',
  'Solution Architect',
  'Developer',
  'QA Engineer',
  'UAT Approver',
  'Principal Documentation',
  'Red Team Penetration Testing',
  'Auditor',
  'Viewer',
] as const;

export const SYSTEM_PERMISSIONS = [
  'tenant:read',
  'tenant:manage',
  'workspace:read',
  'workspace:manage',
  'project:read',
  'project:create',
  'project:update',
  'project:delete',
  'membership:read',
  'membership:manage',
  'audit:read',
  'audit:verify',
  'session:revoke',
  'source:read',
  'source:upload',
  'source:delete',
  'job:read',
  'requirement:read',
  'requirement:write',
  'design:read',
  'design:write',
  'execution:read',
  'execution:run',
  'uat:read',
  'uat:approve',
  'docs:read',
  'docs:publish',
  'security:read',
  'security:assess',
] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];
export type SystemPermission = (typeof SYSTEM_PERMISSIONS)[number];

const ALL = [...SYSTEM_PERMISSIONS];
const READ_ONLY = ['tenant:read', 'workspace:read', 'project:read', 'source:read', 'job:read', 'requirement:read', 'design:read', 'execution:read', 'uat:read', 'docs:read', 'security:read'] as const;

/** Fixed Phase 0 role-to-permission grants. */
export const ROLE_PERMISSIONS: Record<SystemRole, readonly SystemPermission[]> = {
  'Platform Admin': ALL,
  'Project Owner': [
    'tenant:read',
    'workspace:read',
    'workspace:manage',
    'project:read',
    'project:create',
    'project:update',
    'project:delete',
    'membership:read',
    'membership:manage',
    'audit:read',
    'source:read',
    'source:upload',
    'source:delete',
    'job:read',
    'requirement:read',
    'requirement:write',
    'design:read',
    'design:write',
    'execution:read',
    'execution:run',
    'uat:read',
    'uat:approve',
    'docs:read',
    'docs:publish',
    'security:read',
    'security:assess',
  ],
  'Business Analyst': [...READ_ONLY, 'requirement:write', 'design:write'],
  'Product Manager': [...READ_ONLY, 'requirement:write', 'design:write'],
  'Solution Architect': [...READ_ONLY, 'design:write'],
  Developer: READ_ONLY,
  'QA Engineer': [...READ_ONLY, 'design:write', 'execution:run'],
  'UAT Approver': [...READ_ONLY, 'uat:approve'],
  'Principal Documentation': [...READ_ONLY, 'docs:publish'],
  'Red Team Penetration Testing': [...READ_ONLY, 'security:assess'],
  Auditor: [...READ_ONLY, 'audit:read', 'audit:verify'],
  Viewer: READ_ONLY,
};

/** Seed fixed system roles and permissions. Idempotent. */
export async function seedSystemRoles(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const role of SYSTEM_ROLES) {
      await client.query(
        `insert into roles (name, description) values ($1, $2)
         on conflict (name) do update set description = excluded.description, is_system = true`,
        [role, `${role} system role`],
      );
    }
    for (const permission of ALL) {
      await client.query(
        `insert into permissions (name) values ($1) on conflict (name) do nothing`,
        [permission],
      );
    }
    // System role grants converge on the fixed matrix: stale grants are
    // removed so a permission dropped from the matrix cannot linger.
    await client.query(
      `delete from role_permissions
       where role_id in (select id from roles where is_system = true)`,
    );
    for (const role of SYSTEM_ROLES) {
      for (const permission of ROLE_PERMISSIONS[role]) {
        await client.query(
          `insert into role_permissions (role_id, permission_id)
           select r.id, p.id from roles r, permissions p
           where r.name = $1 and p.name = $2
           on conflict do nothing`,
          [role, permission],
        );
      }
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
