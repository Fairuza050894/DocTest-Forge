import {
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type PermissionName,
  type ProjectId,
  type TenantId,
  type UserId,
  type WorkspaceId,
} from '@doctest-forge/contracts';
import { z } from 'zod';

/**
 * Fixed Phase 0 role vocabulary. Order is the canonical display order and is
 * asserted against the database seed by the policy tests.
 */
export const AUTHORIZATION_ROLES = [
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
export type AuthorizationRole = (typeof AUTHORIZATION_ROLES)[number];

/** Canonical permission order used by `permissionsFor` output. */
export const AUTHORIZATION_PERMISSIONS = [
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
] as const satisfies readonly PermissionName[];
export type AuthorizationPermission = (typeof AUTHORIZATION_PERMISSIONS)[number];

const READ_ONLY = [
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
] as const;

/**
 * Explicit fixed role/permission matrix. This is intentionally independent of
 * the database seed; a test proves the two cannot drift.
 */
export const ROLE_PERMISSION_MATRIX: Record<
  AuthorizationRole,
  readonly AuthorizationPermission[]
> = {
  'Platform Admin': AUTHORIZATION_PERMISSIONS,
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

/** One server-resolved membership grant. Roles are strings so unknown roles fail closed. */
export interface ActorMembership {
  role: string;
  workspaceId: WorkspaceId | null;
  projectId: ProjectId | null;
}

/** Verified actor context derived from a server-side session, never from client claims. */
export interface ActorContext {
  tenantId: TenantId;
  userId: UserId;
  memberships: readonly ActorMembership[];
}

export interface ResourceScope {
  tenantId: TenantId;
  workspaceId?: WorkspaceId;
  projectId?: ProjectId;
}

export type AuthorizationDenyReason =
  | 'INVALID_ACTOR'
  | 'INVALID_SCOPE'
  | 'TENANT_MISMATCH'
  | 'UNKNOWN_PERMISSION'
  | 'NO_MEMBERSHIP'
  | 'UNKNOWN_ROLE'
  | 'SCOPE_DENIED'
  | 'PERMISSION_DENIED';

export type AuthorizationDecision =
  | { allowed: true; action: PermissionName }
  | { allowed: false; action: PermissionName; reason: AuthorizationDenyReason };

export interface ProjectReadVisibility {
  allProjects: boolean;
  workspaceIds: WorkspaceId[];
  projects: { workspaceId: WorkspaceId; projectId: ProjectId }[];
}

const ActorMembershipSchema = z.object({
  role: z.string().min(1).max(60),
  workspaceId: WorkspaceIdSchema.nullable(),
  projectId: ProjectIdSchema.nullable(),
});

const ActorContextSchema = z.object({
  tenantId: TenantIdSchema,
  userId: UserIdSchema,
  memberships: z.array(ActorMembershipSchema).max(100),
});

const ResourceScopeSchema = z
  .object({
    tenantId: TenantIdSchema,
    workspaceId: WorkspaceIdSchema.optional(),
    projectId: ProjectIdSchema.optional(),
  })
  .refine((scope) => !scope.projectId || Boolean(scope.workspaceId), {
    message: 'workspaceId is required when projectId is set',
  });

function deny(action: PermissionName, reason: AuthorizationDenyReason): AuthorizationDecision {
  return { allowed: false, action, reason };
}

function isKnownRole(role: string): role is AuthorizationRole {
  return Object.hasOwn(ROLE_PERMISSION_MATRIX, role);
}

function membershipCovers(membership: ActorMembership, scope: ResourceScope): boolean {
  if (membership.workspaceId === null && membership.projectId !== null) return false;
  if (membership.projectId !== null) {
    return (
      membership.workspaceId !== null &&
      membership.workspaceId === scope.workspaceId &&
      membership.projectId === scope.projectId
    );
  }
  if (membership.workspaceId !== null) {
    return membership.workspaceId === scope.workspaceId;
  }
  // A tenant-wide membership covers tenant, workspace, and project resources.
  return true;
}

/**
 * Pure authorization decision over a verified actor context and resource
 * scope. Unknown roles, permissions, malformed scopes, and cross-tenant
 * resources all fail closed; no UI state or unverified claim is read.
 */
export function authorize(
  actor: ActorContext,
  action: PermissionName,
  resource: ResourceScope,
): AuthorizationDecision {
  const parsedActor = ActorContextSchema.safeParse(actor);
  if (!parsedActor.success) return deny(action, 'INVALID_ACTOR');
  const parsedScope = ResourceScopeSchema.safeParse(resource);
  if (!parsedScope.success) return deny(action, 'INVALID_SCOPE');
  if (parsedActor.data.tenantId !== parsedScope.data.tenantId) {
    return deny(action, 'TENANT_MISMATCH');
  }
  if (!(AUTHORIZATION_PERMISSIONS as readonly string[]).includes(action)) {
    return deny(action, 'UNKNOWN_PERMISSION');
  }
  const memberships = parsedActor.data.memberships;
  if (memberships.length === 0) return deny(action, 'NO_MEMBERSHIP');

  let sawKnownRole = false;
  let sawScopeDenied = false;
  for (const membership of memberships) {
    if (!isKnownRole(membership.role)) continue;
    sawKnownRole = true;
    if (!ROLE_PERMISSION_MATRIX[membership.role].includes(action as AuthorizationPermission)) {
      continue;
    }
    if (membershipCovers(membership, parsedScope.data)) {
      return { allowed: true, action };
    }
    sawScopeDenied = true;
  }
  if (!sawKnownRole) return deny(action, 'UNKNOWN_ROLE');
  if (sawScopeDenied) return deny(action, 'SCOPE_DENIED');
  return deny(action, 'PERMISSION_DENIED');
}

/** Permissions the actor may exercise on the resource, in canonical order. */
export function permissionsFor(actor: ActorContext, resource: ResourceScope): PermissionName[] {
  return AUTHORIZATION_PERMISSIONS.filter(
    (permission) => authorize(actor, permission, resource).allowed,
  );
}

/**
 * The project visibility implied by read-capable memberships:
 * tenant-wide grants all projects; workspace grants a whole workspace;
 * project grants exactly one project.
 */
export function projectReadVisibility(actor: ActorContext): ProjectReadVisibility {
  const parsedActor = ActorContextSchema.safeParse(actor);
  if (!parsedActor.success) {
    return { allProjects: false, workspaceIds: [], projects: [] };
  }
  const workspaceIds = new Set<WorkspaceId>();
  const projects = new Map<string, { workspaceId: WorkspaceId; projectId: ProjectId }>();
  for (const membership of parsedActor.data.memberships) {
    if (
      !isKnownRole(membership.role) ||
      !ROLE_PERMISSION_MATRIX[membership.role].includes('project:read')
    ) {
      continue;
    }
    if (membership.workspaceId === null && membership.projectId === null) {
      return { allProjects: true, workspaceIds: [], projects: [] };
    }
    if (membership.workspaceId !== null && membership.projectId === null) {
      workspaceIds.add(membership.workspaceId);
    } else if (membership.workspaceId !== null && membership.projectId !== null) {
      projects.set(`${membership.workspaceId}:${membership.projectId}`, {
        workspaceId: membership.workspaceId,
        projectId: membership.projectId,
      });
    }
  }
  return {
    allProjects: false,
    workspaceIds: [...workspaceIds].sort(),
    projects: [...projects.values()].sort(
      (left, right) =>
        left.workspaceId.localeCompare(right.workspaceId) ||
        left.projectId.localeCompare(right.projectId),
    ),
  };
}
