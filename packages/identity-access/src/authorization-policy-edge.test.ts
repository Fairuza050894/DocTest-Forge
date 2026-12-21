import { describe, expect, it } from 'vitest';
import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
} from '@doctest-forge/contracts';
import {
  authorize,
  projectReadVisibility,
  type ActorContext,
} from './authorization-policy.js';

const tenantId = TenantIdSchema.parse('11111111-1111-4111-8111-111111111111');
const otherTenantId = TenantIdSchema.parse('22222222-2222-4222-8222-222222222222');
const userId = UserIdSchema.parse('33333333-3333-4333-8333-333333333333');
const workspaceId = WorkspaceIdSchema.parse('44444444-4444-4444-8444-444444444444');
const otherWorkspaceId = WorkspaceIdSchema.parse('55555555-5555-4555-8555-555555555555');
const projectId = ProjectIdSchema.parse('66666666-6666-4666-8666-666666666666');

function actor(role: string, workspace: string | null, project: string | null): ActorContext {
  return {
    tenantId,
    userId,
    memberships: [
      {
        role,
        workspaceId: workspace === null ? null : WorkspaceIdSchema.parse(workspace),
        projectId: project === null ? null : ProjectIdSchema.parse(project),
      },
    ],
  };
}

describe('authorization fail-closed precedence', () => {
  it('checks tenant, permission vocabulary, membership presence, then role', () => {
    expect(
      authorize(actor('Platform Admin', null, null), 'project:read', { tenantId: otherTenantId }),
    ).toMatchObject({ allowed: false, reason: 'TENANT_MISMATCH' });
    expect(
      authorize(actor('Platform Admin', null, null), 'project:nuke' as never, { tenantId }),
    ).toMatchObject({ allowed: false, reason: 'UNKNOWN_PERMISSION' });
    expect(
      authorize({ tenantId, userId, memberships: [] }, 'project:read', { tenantId }),
    ).toMatchObject({ allowed: false, reason: 'NO_MEMBERSHIP' });
    expect(
      authorize(actor('Superuser', null, null), 'project:read', { tenantId }),
    ).toMatchObject({ allowed: false, reason: 'UNKNOWN_ROLE' });
  });

  it('does not let an unknown role grant access alongside a known role', () => {
    const mixed: ActorContext = {
      tenantId,
      userId,
      memberships: [
        { role: 'Superuser', workspaceId: null, projectId: null },
        { role: 'Viewer', workspaceId: null, projectId: null },
      ],
    };
    expect(authorize(mixed, 'tenant:manage', { tenantId })).toMatchObject({
      allowed: false,
      reason: 'PERMISSION_DENIED',
    });
  });

  it('treats workspace membership as covering projects but not the tenant', () => {
    const owner = actor('Project Owner', workspaceId, null);
    expect(authorize(owner, 'project:create', { tenantId, workspaceId, projectId }).allowed).toBe(true);
    expect(authorize(owner, 'workspace:manage', { tenantId }).allowed).toBe(false);
  });

  it('ignores invalid membership shapes such as a project without a workspace', () => {
    const invalid: ActorContext = {
      tenantId,
      userId,
      memberships: [{ role: 'Platform Admin', workspaceId: null, projectId }],
    };
    expect(authorize(invalid, 'project:read', { tenantId, workspaceId, projectId })).toMatchObject({
      allowed: false,
      reason: 'SCOPE_DENIED',
    });
  });

  it('computes visibility only from read-capable memberships', () => {
    expect(
      projectReadVisibility({
        tenantId,
        userId,
        memberships: [
          { role: 'Unknown', workspaceId: null, projectId: null },
          { role: 'Viewer', workspaceId: otherWorkspaceId, projectId },
        ],
      }),
    ).toEqual({
      allProjects: false,
      workspaceIds: [],
      projects: [{ workspaceId: otherWorkspaceId, projectId }],
    });
  });
});
