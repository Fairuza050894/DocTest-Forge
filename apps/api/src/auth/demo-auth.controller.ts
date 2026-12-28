import { z } from 'zod';
import {
  TenantIdSchema,
  UserIdSchema,
  type PermissionName,
  type VerifiedIdentity,
} from '@doctest-forge/contracts';
import {
  DEMO_TENANT_IDS,
  DEMO_TENANT_METADATA,
  getDatabasePool,
  withTenantTransaction,
} from '@doctest-forge/database';
import {
  AUTHORIZATION_PERMISSIONS,
  AUTHORIZATION_ROLES,
  ROLE_PERMISSION_MATRIX,
  serializeSessionCookie,
  type AuthorizationRole,
  type Session,
} from '@doctest-forge/identity-access';
import { ApiError, NotFoundError } from '../common/error-filter.js';
import type { ResponseLike } from '../common/http-types.js';

const DemoSessionInputSchema = z.strictObject({
  tenantId: TenantIdSchema,
  userId: UserIdSchema,
});

const DEFAULT_JOB_TITLES: Record<AuthorizationRole, string> = {
  'Platform Admin': 'VP Platform Infrastructure',
  'Project Owner': 'Head of Payment Delivery',
  'Business Analyst': 'Principal Business Analyst',
  'Product Manager': 'VP Cross-Border Payments',
  'Solution Architect': 'Chief Settlement Architect',
  Developer: 'Staff Clearing Engineer',
  'QA Engineer': 'Lead Quality Automation Engineer',
  'UAT Approver': 'Director of Operational Acceptance',
  'Principal Documentation': 'Principal Documentation Architect',
  'Red Team Penetration Testing': 'Principal Offensive Security & Red Team Lead',
  Auditor: 'Head of Technology Audit & Assurance',
  Viewer: 'External Regulatory Observer',
};

const TENANT_JOB_TITLES: Record<string, Partial<Record<AuthorizationRole, string>>> = {
  '10000000-0000-4000-8000-000000000002': {
    'Project Owner': 'Head of Sovereign Security Delivery',
    'Product Manager': 'Director of Zero-Trust Platform',
    'Solution Architect': 'Principal Cloud Security Architect',
    Developer: 'Staff Identity Mesh Engineer',
    Viewer: 'CSA External Assessor',
  },
  '10000000-0000-4000-8000-000000000003': {
    'Project Owner': 'Head of Clinical Interoperability',
    'Product Manager': 'VP Digital Health Records',
    'Solution Architect': 'Chief FHIR Architect',
    Developer: 'Staff Clinical Integration Engineer',
    'UAT Approver': 'Chief Medical Informatics Officer',
    Viewer: 'Ministry of Health Liaison',
  },
};

function jobTitleFor(tenantId: string, role: AuthorizationRole): string {
  return TENANT_JOB_TITLES[tenantId]?.[role] ?? DEFAULT_JOB_TITLES[role];
}

function isDemoTenantId(tenantId: string): tenantId is (typeof DEMO_TENANT_IDS)[number] {
  return (DEMO_TENANT_IDS as readonly string[]).includes(tenantId);
}

function isKnownRole(role: string): role is AuthorizationRole {
  return Object.hasOwn(ROLE_PERMISSION_MATRIX, role);
}

export interface DemoAuthControllerOptions {
  enabled: boolean;
  sessionService: {
    create(input: VerifiedIdentity): Promise<Session>;
  };
  csrfTokenFactory: (sessionId: string) => string;
}

interface TenantRow {
  id: string;
  slug: string;
  name: string;
}

interface WorkspaceRow {
  id: string;
  slug: string;
  name: string;
}

interface ProjectRow {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
}

interface PersonaRow {
  user_id: string;
  email: string;
  display_name: string;
  role_name: string;
}

interface UserMembershipRow {
  id: string;
  email: string;
  display_name: string;
  role_name: string;
  workspace_id: string | null;
}

interface TenantRegistryRow {
  id: string;
  slug: string;
  name: string;
  region: string;
  industry: string;
}

export class DemoAuthController {
  constructor(private readonly options: DemoAuthControllerOptions) {}

  private assertEnabled(): void {
    if (!this.options.enabled || process.env.NODE_ENV === 'production') {
      throw new NotFoundError('Route not found');
    }
  }

  private async loadRegistryRows(): Promise<TenantRegistryRow[]> {
    try {
      const res = await getDatabasePool().query<TenantRegistryRow>(
        `select id, slug, name, region, industry
           from tenant_registry
          order by created_at asc, id asc`,
      );
      return res.rows;
    } catch {
      return [];
    }
  }

  private async isAllowedTenantId(tenantId: string): Promise<boolean> {
    if (isDemoTenantId(tenantId)) return true;
    try {
      const res = await getDatabasePool().query(
        `select 1 from tenant_registry where id = $1`,
        [tenantId],
      );
      return (res.rowCount ?? 0) > 0;
    } catch {
      return false;
    }
  }

  async listPersonas(): Promise<ResponseLike> {
    this.assertEnabled();
    const registryRows = await this.loadRegistryRows();
    const registryMap = new Map(registryRows.map((row) => [row.id, row]));
    const tenantIds: string[] = [...DEMO_TENANT_IDS];
    for (const row of registryRows) {
      if (!tenantIds.includes(row.id)) tenantIds.push(row.id);
    }

    const tenants = [];
    for (const tenantId of tenantIds) {
      const tenant = await withTenantTransaction(tenantId, async (client) => {
        const tenantRow = (
          await client.query<TenantRow>(`select id, slug, name from tenants where id = $1`, [tenantId])
        ).rows[0];
        if (!tenantRow) return null;

        const workspaces = (
          await client.query<WorkspaceRow>(
            `select id, slug, name from workspaces where tenant_id = $1 order by created_at asc, id asc`,
            [tenantId],
          )
        ).rows;
        const projects = (
          await client.query<ProjectRow>(
            `select id, workspace_id, name, description from projects where tenant_id = $1 order by created_at asc, id asc`,
            [tenantId],
          )
        ).rows;
        const personaRows = (
          await client.query<PersonaRow>(
            `select u.id as user_id, u.email, u.display_name, r.name as role_name
               from users u
               join memberships m on m.tenant_id = u.tenant_id and m.user_id = u.id
               join roles r on r.id = m.role_id
              where u.tenant_id = $1`,
            [tenantId],
          )
        ).rows;

        const roleOrder = new Map<string, number>(
          AUTHORIZATION_ROLES.map((role, index) => [role, index]),
        );
        const personas = personaRows
          .filter((row) => isKnownRole(row.role_name))
          .sort(
            (left, right) =>
              (roleOrder.get(left.role_name) ?? 999) - (roleOrder.get(right.role_name) ?? 999) ||
              left.display_name.localeCompare(right.display_name),
          )
          .map((row) => {
            const role = row.role_name as AuthorizationRole;
            const permissions = [...ROLE_PERMISSION_MATRIX[role]];
            return {
              userId: row.user_id,
              email: row.email,
              displayName: row.display_name,
              role,
              jobTitle: jobTitleFor(tenantId, role),
              permissionCount: permissions.length,
              permissions,
            };
          });

        const seededMeta = isDemoTenantId(tenantId) ? DEMO_TENANT_METADATA[tenantId] : undefined;
        const regMeta = registryMap.get(tenantId);
        const region = seededMeta?.region ?? regMeta?.region ?? 'APAC';
        const industry = seededMeta?.industry ?? regMeta?.industry ?? 'Enterprise';
        const badge =
          seededMeta?.badge ??
          `${industry.split(/\s+/)[0]?.toUpperCase() || 'ENTERPRISE'} / ${region.toUpperCase()}`;

        return {
          id: tenantRow.id,
          slug: tenantRow.slug,
          name: tenantRow.name,
          region,
          industry,
          badge,
          workspaces: workspaces.map((w) => ({ id: w.id, slug: w.slug, name: w.name })),
          projects: projects.map((p) => ({
            id: p.id,
            workspaceId: p.workspace_id,
            name: p.name,
            description: p.description,
          })),
          personas,
        };
      });
      if (tenant) tenants.push(tenant);
    }

    return {
      status: 200,
      body: {
        enabled: true,
        tenants,
      },
    };
  }

  async createSession(body: unknown): Promise<ResponseLike> {
    this.assertEnabled();
    const parsed = DemoSessionInputSchema.safeParse(body);
    if (!parsed.success) throw ApiError.validation(parsed.error);
    const { tenantId, userId } = parsed.data;
    if (!(await this.isAllowedTenantId(tenantId))) throw new NotFoundError('Demo tenant not found');

    const user = await withTenantTransaction(tenantId, async (client) => {
      const { rows } = await client.query<UserMembershipRow>(
        `select u.id, u.email, u.display_name, r.name as role_name, m.workspace_id
           from users u
           join memberships m on m.tenant_id = u.tenant_id and m.user_id = u.id
           join roles r on r.id = m.role_id
          where u.tenant_id = $1 and u.id = $2
          order by m.created_at asc, m.id asc`,
        [tenantId, userId],
      );
      if (rows.length === 0) return null;
      const roles = [...new Set(rows.map((row) => row.role_name))];
      const workspaceIds = [
        ...new Set(
          rows
            .map((row) => row.workspace_id)
            .filter((workspaceId): workspaceId is string => workspaceId !== null),
        ),
      ];
      return {
        id: rows[0]!.id,
        email: rows[0]!.email,
        displayName: rows[0]!.display_name,
        roles,
        workspaceIds,
      };
    });

    if (!user) throw new NotFoundError('Demo persona not found');

    const session = await this.options.sessionService.create({
      subject: `demo-${user.id}`,
      email: user.email,
      displayName: user.displayName,
      tenantHints: [tenantId],
      assurance: 'MFA',
      development: true,
    });
    const csrfToken = this.options.csrfTokenFactory(session.id);

    const permissionSet = new Set<PermissionName>();
    for (const role of user.roles) {
      if (!isKnownRole(role)) continue;
      for (const permission of ROLE_PERMISSION_MATRIX[role]) {
        permissionSet.add(permission);
      }
    }
    const permissions = AUTHORIZATION_PERMISSIONS.filter((permission) =>
      permissionSet.has(permission),
    );

    return {
      status: 200,
      headers: {
        'set-cookie': serializeSessionCookie(session.cookie),
        'x-csrf-token': csrfToken,
      },
      body: {
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          tenantId,
          workspaceIds: user.workspaceIds,
          roles: user.roles,
          permissions,
        },
        csrfToken,
      },
    };
  }
}
