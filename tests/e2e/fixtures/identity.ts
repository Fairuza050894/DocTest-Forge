import {
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
  type VerifiedIdentity,
} from '../../../packages/contracts/src/index.js';

export interface E2eIdentity {
  tenantId: string;
  userId: string;
  workspaceId: string;
  email: string;
  role: 'Project Owner' | 'Viewer' | 'Auditor';
  identity: VerifiedIdentity;
}

export function identityFixture(input: {
  tenantId: string;
  userId: string;
  workspaceId: string;
  email: string;
  role: E2eIdentity['role'];
}): E2eIdentity {
  const tenantId = TenantIdSchema.parse(input.tenantId);
  const userId = UserIdSchema.parse(input.userId);
  const workspaceId = WorkspaceIdSchema.parse(input.workspaceId);
  return {
    tenantId,
    userId,
    workspaceId,
    email: input.email,
    role: input.role,
    identity: {
      subject: `${input.role.toLowerCase().replaceAll(' ', '-')}-e2e`,
      email: input.email,
      displayName: input.role,
      tenantHints: [tenantId],
      assurance: 'MFA',
    },
  };
}
