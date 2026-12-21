import {
  AuditVerificationPageSchema,
  ListPageQuerySchema,
  type AuditVerificationResult,
} from '@doctest-forge/contracts';
import type { ScopedRepositories } from '@doctest-forge/database';
import { authorize, type ActorContext } from '@doctest-forge/identity-access';
import type { MembershipGrant } from '@doctest-forge/tenant-project';
import { advanceChain, startChain } from '@doctest-forge/audit';
import { ApiError, ForbiddenError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';

export interface AuditControllerOptions {
  memberships: { listForUser(tenantId: string, userId: string): Promise<MembershipGrant[]> };
  repositories(context: { tenantId: string; actorId: string }): Pick<ScopedRepositories, 'auditRecords'>;
  now?: () => Date;
}

/** Upper bound on events walked by one verification request. */
const MAX_VERIFIED_EVENTS = 100_000;
/** Page size used when walking the chain for verification. */
const VERIFY_PAGE_SIZE = 100;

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
    if (!verify) return { status: 200, body: page };
    return {
      status: 200,
      body: AuditVerificationPageSchema.parse({
        ...page,
        verification: await verifyWholeChain(repositories),
      }),
    };
  }
}

/**
 * Walks every page of the tenant chain in sequence order. Verifying only the
 * returned page would miss tampering elsewhere in the chain.
 */
async function verifyWholeChain(
  repositories: Pick<ScopedRepositories, 'auditRecords'>,
): Promise<AuditVerificationResult> {
  let progress = startChain();
  let pageNumber = 1;
  for (;;) {
    const page = await repositories.auditRecords.list({
      page: pageNumber,
      pageSize: VERIFY_PAGE_SIZE,
    });
    for (const event of page.data) {
      if (progress.checkedEvents >= MAX_VERIFIED_EVENTS) {
        return {
          valid: false,
          checkedEvents: progress.checkedEvents,
          failureIndex: progress.checkedEvents,
          reason: 'OUT_OF_ORDER',
        };
      }
      const step = advanceChain(progress, event);
      if (!step.ok) {
        return {
          valid: false,
          checkedEvents: progress.checkedEvents,
          failureIndex: progress.checkedEvents,
          reason: step.reason,
        };
      }
      progress = step.progress;
    }
    if (pageNumber >= page.pagination.totalPages || page.data.length === 0) break;
    pageNumber += 1;
  }
  return { valid: true, checkedEvents: progress.checkedEvents };
}
