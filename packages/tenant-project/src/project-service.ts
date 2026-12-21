import {
  CreateProjectInputSchema,
  ListProjectsQuerySchema,
  ProjectIdSchema,
  ProjectSchema,
  TenantIdSchema,
  UserIdSchema,
  type CreateProjectInput,
  type ListProjectsQuery,
  type Page,
  type Project,
  type ProjectId,
} from '@doctest-forge/contracts';
import {
  createScopedRepositories,
  type ScopedRepositories,
  type TenantContext,
} from '@doctest-forge/database';
import {
  authorize,
  permissionsFor,
  projectReadVisibility,
  type ActorContext,
  type ProjectReadVisibility,
} from '@doctest-forge/identity-access';
import { MembershipDirectory, type MembershipGrant } from './membership-service.js';

export interface ProjectRequestContext {
  tenantId: import('@doctest-forge/contracts').TenantId;
  actorId: import('@doctest-forge/contracts').UserId;
  workspaceId?: import('@doctest-forge/contracts').WorkspaceId;
  projectId?: import('@doctest-forge/contracts').ProjectId;
}

export interface ProjectServiceOptions {
  /** Repository factory; defaults to the database package's scoped repositories. */
  repositories?: (context: TenantContext) => ScopedRepositories;
  /** Membership lookup for the verified actor; defaults to a tenant-scoped query. */
  memberships?: Pick<MembershipDirectory, 'listForUser'>;
}

export class ProjectService {
  private readonly repositories: (context: TenantContext) => ScopedRepositories;
  private readonly memberships: Pick<MembershipDirectory, 'listForUser'>;

  constructor(options: ProjectServiceOptions = {}) {
    this.repositories = options.repositories ?? createScopedRepositories;
    this.memberships = options.memberships ?? new MembershipDirectory();
  }

  private async actorFor(context: ProjectRequestContext): Promise<ActorContext> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const userId = UserIdSchema.parse(context.actorId);
    const memberships: MembershipGrant[] = await this.memberships.listForUser(tenantId, userId);
    return {
      tenantId,
      userId,
      memberships: memberships.map((membership) => ({
        role: membership.role,
        workspaceId: membership.workspaceId,
        projectId: membership.projectId,
      })),
    };
  }

  async create(input: CreateProjectInput, context: ProjectRequestContext): Promise<Project> {
    const parsed = CreateProjectInputSchema.parse(input);
    const actor = await this.actorFor(context);
    const resource = { tenantId: actor.tenantId, workspaceId: parsed.workspaceId };
    const decision = authorize(actor, 'project:create', resource);
    if (!decision.allowed) throw new ProjectAccessError(decision.reason);
    const repositories = this.repositories({
      tenantId: actor.tenantId,
      actorId: actor.userId,
      workspaceId: parsed.workspaceId,
    });
    const created = await repositories.projects.create(parsed);
    return ProjectSchema.parse({
      ...created,
      permissions: permissionsFor(actor, resource),
    });
  }

  async list(query: ListProjectsQuery, context: ProjectRequestContext): Promise<Page<Project>> {
    const parsed = ListProjectsQuerySchema.parse(query);
    const actor = await this.actorFor(context);
    const visibility = projectReadVisibility(actor);
    if (!visibility.allProjects && visibility.workspaceIds.length === 0 && visibility.projects.length === 0) {
      return {
        data: [],
        pagination: { page: parsed.page, pageSize: parsed.pageSize, totalItems: 0, totalPages: 0 },
      };
    }
    const repositories = this.repositories({
      tenantId: actor.tenantId,
      actorId: actor.userId,
      ...(parsed.workspaceId ? { workspaceId: parsed.workspaceId } : {}),
    });
    const page = await repositories.projects.list({
      page: parsed.page,
      pageSize: parsed.pageSize,
      workspaceId: parsed.workspaceId,
      search: parsed.search,
    });
    const data = page.data
      .filter((project) => visibility.allProjects || this.isVisible(project, visibility))
      .map((project) =>
        ProjectSchema.parse({
          ...project,
          permissions: permissionsFor(actor, {
            tenantId: actor.tenantId,
            workspaceId: project.workspaceId,
            projectId: project.id,
          }),
        }),
      );
    const totalItems = visibility.allProjects ? page.pagination.totalItems : data.length;
    return {
      data,
      pagination: {
        page: page.pagination.page,
        pageSize: page.pagination.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / parsed.pageSize),
      },
    };
  }

  async getById(projectId: ProjectId, context: ProjectRequestContext): Promise<Project | null> {
    const id = ProjectIdSchema.parse(projectId);
    const actor = await this.actorFor(context);
    const visibility = projectReadVisibility(actor);
    const repositories = this.repositories({ tenantId: actor.tenantId, actorId: actor.userId });
    const project = await repositories.projects.getById(id);
    if (!project) return null;
    if (!visibility.allProjects && !this.isVisible(project, visibility)) return null;
    const resource = { tenantId: actor.tenantId, workspaceId: project.workspaceId, projectId: project.id };
    if (!authorize(actor, 'project:read', resource).allowed) return null;
    return ProjectSchema.parse({
      ...project,
      permissions: permissionsFor(actor, resource),
    });
  }

  private isVisible(
    project: { id: ProjectId; workspaceId: import('@doctest-forge/contracts').WorkspaceId },
    visibility: ProjectReadVisibility,
  ): boolean {
    return (
      visibility.workspaceIds.includes(project.workspaceId) ||
      visibility.projects.some(
        (candidate) =>
          candidate.workspaceId === project.workspaceId && candidate.projectId === project.id,
      )
    );
  }
}

export class ProjectAccessError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super('You do not have permission to access this resource');
    this.name = 'ProjectAccessError';
    this.reason = reason;
  }
}
