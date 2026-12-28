import { describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type PermissionName,
} from '@doctest-forge/contracts';
import { ROLE_PERMISSIONS as SEEDED_ROLE_PERMISSIONS } from '../../database/src/seed.js';
import {
  AUTHORIZATION_PERMISSIONS,
  AUTHORIZATION_ROLES,
  ROLE_PERMISSION_MATRIX,
  authorize,
  permissionsFor,
  projectReadVisibility,
  type ActorContext,
  type AuthorizationRole,
  type ResourceScope,
} from './authorization-policy.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const otherTenantId = TenantIdSchema.parse('22222222-2222-4222-8222-222222222222');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const otherWorkspaceId = WorkspaceIdSchema.parse('55555555-5555-4555-8555-555555555555');
const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');
const otherProjectId = ProjectIdSchema.parse('77777777-7777-4777-8777-777777777777');

const READ_ONLY: PermissionName[] = [
  'tenant:read',
  'workspace:read',
  'project:read',
  'source:read',
  'job:read',
  'requirement:read',
  'design:read',
  'execution:read',
  'uat:read',
  'docs:read',
  'security:read',
];

/** Explicit fixed role/permission matrix — must not drift from the seeded roles. */
const EXPECTED_MATRIX: Record<AuthorizationRole, PermissionName[]> = {
  'Platform Admin': [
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
  ],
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

const sorted = (values: readonly string[]) => [...values].sort();

function actor(role: AuthorizationRole, scope: 'tenant' | 'workspace' | 'project'): ActorContext {
  return {
    tenantId,
    userId,
    memberships: [
      {
        role,
        workspaceId: scope === 'tenant' ? null : workspaceId,
        projectId: scope === 'project' ? projectId : null,
      },
    ],
  };
}

const tenantScope: ResourceScope = { tenantId };
const workspaceScope: ResourceScope = { tenantId, workspaceId };
const projectScope: ResourceScope = { tenantId, workspaceId, projectId };

describe('fixed system role permission matrix', () => {
  it('publishes exactly the twelve fixed roles and twenty-nine permissions', () => {
    expect(AUTHORIZATION_ROLES).toEqual(Object.keys(EXPECTED_MATRIX));
    expect(AUTHORIZATION_PERMISSIONS).toHaveLength(29);
    expect(sorted(AUTHORIZATION_PERMISSIONS)).toEqual(sorted(EXPECTED_MATRIX['Platform Admin']));
  });

  it('declares the explicit matrix for every role and matches the database seed', () => {
    for (const role of AUTHORIZATION_ROLES) {
      expect(sorted(ROLE_PERMISSION_MATRIX[role])).toEqual(sorted(EXPECTED_MATRIX[role]));
      expect(sorted(SEEDED_ROLE_PERMISSIONS[role])).toEqual(sorted(EXPECTED_MATRIX[role]));
    }
  });

  it.each(AUTHORIZATION_ROLES)(
    'grants %s only its listed permissions at tenant, workspace, and project scope',
    (role) => {
      const expected = new Set<PermissionName>(EXPECTED_MATRIX[role]);
      for (const [scopeName, scope] of [
        ['tenant', tenantScope],
        ['workspace', workspaceScope],
        ['project', projectScope],
      ] as const) {
        for (const action of AUTHORIZATION_PERMISSIONS) {
          const decision = authorize(actor(role, scopeName), action, scope);
          expect(decision.allowed, `${role} ${action} at ${scopeName}`).toBe(expected.has(action));
          expect(decision.action).toBe(action);
        }
      }
    },
  );
});

describe('scope containment and fail-closed evaluation', () => {
  it('requires a membership scope to contain the requested resource scope', () => {
    const workspaceOwner = actor('Project Owner', 'workspace');
    expect(authorize(workspaceOwner, 'workspace:manage', workspaceScope).allowed).toBe(true);
    expect(authorize(workspaceOwner, 'project:create', projectScope).allowed).toBe(true);
    expect(authorize(workspaceOwner, 'workspace:manage', tenantScope)).toMatchObject({
      allowed: false,
      reason: 'SCOPE_DENIED',
    });
    expect(
      authorize(workspaceOwner, 'project:read', { tenantId, workspaceId: otherWorkspaceId }).allowed,
    ).toBe(false);
    expect(
      authorize(workspaceOwner, 'project:read', {
        tenantId,
        workspaceId: otherWorkspaceId,
        projectId,
      }).allowed,
    ).toBe(false);

    const projectViewer = actor('Viewer', 'project');
    expect(authorize(projectViewer, 'project:read', projectScope).allowed).toBe(true);
    expect(authorize(projectViewer, 'project:read', workspaceScope)).toMatchObject({
      allowed: false,
      reason: 'SCOPE_DENIED',
    });
    expect(
      authorize(projectViewer, 'project:read', {
        tenantId,
        workspaceId,
        projectId: otherProjectId,
      }).allowed,
    ).toBe(false);

    const projectOwner = actor('Project Owner', 'project');
    expect(authorize(projectOwner, 'project:create', projectScope).allowed).toBe(true);
    expect(authorize(projectOwner, 'project:create', workspaceScope).allowed).toBe(false);
  });

  it('checks requirement and design permissions for every role against foreign and sibling scopes', () => {
    for (const role of AUTHORIZATION_ROLES) {
      const scopedActor = actor(role, 'project');
      for (const permission of ['requirement:read', 'requirement:write', 'design:read', 'design:write'] as const) {
        expect(
          authorize(scopedActor, permission, { tenantId: otherTenantId, workspaceId, projectId }),
        ).toMatchObject({ allowed: false, reason: 'TENANT_MISMATCH' });
        expect(
          authorize(scopedActor, permission, { tenantId, workspaceId: otherWorkspaceId, projectId })
            .allowed,
        ).toBe(false);
        expect(
          authorize(scopedActor, permission, { tenantId, workspaceId, projectId: otherProjectId })
            .allowed,
        ).toBe(false);
      }
    }
  });

  it('denies cross-tenant access even for Platform Admin', () => {
    const platformAdmin = actor('Platform Admin', 'tenant');
    expect(
      authorize(platformAdmin, 'project:read', { tenantId: otherTenantId, workspaceId, projectId }),
    ).toMatchObject({ allowed: false, reason: 'TENANT_MISMATCH' });
    expect(
      authorize(platformAdmin, 'tenant:manage', { tenantId: otherTenantId }).allowed,
    ).toBe(false);
  });

  it('fails closed for unknown roles, unknown permissions, empty memberships, and malformed scopes', () => {
    const unknownRole: ActorContext = {
      tenantId,
      userId,
      memberships: [{ role: 'Superuser', workspaceId: null, projectId: null }],
    };
    expect(authorize(unknownRole, 'tenant:manage', tenantScope)).toMatchObject({
      allowed: false,
      reason: 'UNKNOWN_ROLE',
    });

    const admin = actor('Platform Admin', 'tenant');
    expect(authorize(admin, 'project:destroy' as PermissionName, projectScope)).toMatchObject({
      allowed: false,
      reason: 'UNKNOWN_PERMISSION',
    });
    expect(authorize({ tenantId, userId, memberships: [] }, 'tenant:read', tenantScope)).toMatchObject({
      allowed: false,
      reason: 'NO_MEMBERSHIP',
    });
    expect(
      authorize(admin, 'project:read', { tenantId, projectId } as ResourceScope),
    ).toMatchObject({ allowed: false, reason: 'INVALID_SCOPE' });
  });

  it('ignores forged claims or UI state outside the verified actor context', () => {
    const forged = {
      ...actor('Viewer', 'workspace'),
      roles: ['Platform Admin'],
      isAdmin: true,
      claims: { role: 'Platform Admin' },
      permissions: ['project:create'],
    } as unknown as ActorContext;
    expect(authorize(forged, 'project:create', projectScope)).toMatchObject({
      allowed: false,
      reason: 'PERMISSION_DENIED',
    });
    expect(Object.isFrozen(forged)).toBe(false);
    const before = JSON.stringify(forged);
    authorize(forged, 'project:read', projectScope);
    expect(JSON.stringify(forged)).toBe(before);
  });
});

describe('permission and visibility helpers', () => {
  it('lists permissions authorized for the resource in canonical order', () => {
    expect(permissionsFor(actor('Viewer', 'workspace'), projectScope)).toEqual(READ_ONLY);
    expect(permissionsFor(actor('Platform Admin', 'tenant'), projectScope)).toEqual([
      ...AUTHORIZATION_PERMISSIONS,
    ]);
    expect(permissionsFor(actor('Project Owner', 'project'), tenantScope)).toEqual([]);
  });

  it('computes readable project visibility from scoped memberships', () => {
    const mixed: ActorContext = {
      tenantId,
      userId,
      memberships: [
        { role: 'Project Owner', workspaceId: null, projectId: null },
        { role: 'Auditor', workspaceId: null, projectId: null },
      ],
    };
    expect(projectReadVisibility(mixed)).toEqual({
      allProjects: true,
      workspaceIds: [],
      projects: [],
    });

    const scoped: ActorContext = {
      tenantId,
      userId,
      memberships: [
        { role: 'Viewer', workspaceId, projectId: null },
        { role: 'Viewer', workspaceId: otherWorkspaceId, projectId },
        { role: 'Platform Admin', workspaceId: otherWorkspaceId, projectId: otherProjectId },
        { role: 'Unknown', workspaceId: null, projectId: null },
      ],
    };
    expect(projectReadVisibility(scoped)).toEqual({
      allProjects: false,
      workspaceIds: [workspaceId],
      projects: [
        { workspaceId: otherWorkspaceId, projectId },
        { workspaceId: otherWorkspaceId, projectId: otherProjectId },
      ],
    });

    const noRead: ActorContext = {
      tenantId,
      userId,
      memberships: [{ role: 'Unknown', workspaceId: null, projectId: null }],
    };
    expect(projectReadVisibility(noRead)).toEqual({
      allProjects: false,
      workspaceIds: [],
      projects: [],
    });
  });
});
