import {
  ListPageQuerySchema,
  type AuditEventRecord,
  type Page,
} from '@doctest-forge/contracts';
import type { ScopedRepositories } from '@doctest-forge/database';
import {
  authorize,
  type ActorContext,
} from '@doctest-forge/identity-access';
import type { MembershipGrant } from '@doctest-forge/tenant-project';
import { ApiError, ForbiddenError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';
import { AuditVerifier } from '@doctest-forge/audit';

export interface AuditControllerOptions {
  memberships: { listForUser(tenantId: string, userId: string): Promise<MembershipGrant[]> };
  repositories(context: { tenantId: string; actorId: string }): Pick<ScopedRepositories, 'auditRecords'>;
  now?: () => Date;
}

interface AuditListResult extends Page<AuditEventRecord> {
  verification: ReturnType<AuditVerifier['verify']> | null;
}

/**
 * Auditor read and verification boundary. There is deliberately no mutation
 * path here; audit rows are append-only for request roles.
 */
export class AuditController {
  private readonly options: AuditControllerOptions;

  constructor(options: AuditControllerOptions) {
    this.options = options;
  }

  async list(
    query: Record<string, string | string[] | undefined>,
    context: AuthenticatedRequestContext,
    verify: boolean,
  ): Promise<ResponseLike> {
    const adapted: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'string') adapted[key] = value;
      else if (Array.isArray(value) && value.length === 1) adapted[key] = value[0];
    }
    for (const key of ['page', 'pageSize']) {
      const value = adapted[key];
      if (typeof value === 'string' && /^\d+$/.test(value)) adapted[key] = Number(value);
    }
    const parsed = ListPageQuerySchema.safeParse(adapted);
    if (!parsed.success) throw ApiError.validation(parsed.error);

    const grants = await this.options.memberships.listForUser(
      context.session.tenantId,
      context.session.userId,
    );
    const actor: ActorContext = {
      tenantId: context.session.tenantId as ActorContext['tenantId'],
      userId: context.session.userId as ActorContext['userId'],
      memberships: grants.map((grant) => ({
        role: grant.role,
        workspaceId: grant.workspaceId,
        projectId: grant.projectId,
      })),
    };
    const action = verify ? 'audit:verify' : 'audit:read';
    const decision = authorize(actor, action, { tenantId: actor.tenantId });
    if (!decision.allowed) throw new ForbiddenError();

    const repositories = this.options.repositories({
      tenantId: context.session.tenantId,
      actorId: context.session.userId,
    });
    const page = await repositories.auditRecords.list({
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
    const result: AuditListResult = {
      ...page,
      verification: verify ? new AuditVerifier().verify(page.data) : null,
    };
    return { status: 200, body: result };
  }
}
