import {
  CreateProjectInputSchema,
  ListProjectsQuerySchema,
  ProjectIdSchema,
  type CreateProjectInput,
  type ListProjectsQuery,
  type Project,
  type Page,
} from '@doctest-forge/contracts';
import { ProjectAccessError } from '@doctest-forge/tenant-project';
import { ApiError, ForbiddenError, NotFoundError } from '../common/error-filter.js';
import type { AuthenticatedRequestContext, ResponseLike } from '../common/http-types.js';

export interface ProjectServiceLike {
  create(input: CreateProjectInput, context: { tenantId: string; actorId: string }): Promise<Project>;
  list(query: ListProjectsQuery, context: { tenantId: string; actorId: string }): Promise<Page<Project>>;
  getById(id: Project['id'], context: { tenantId: string; actorId: string }): Promise<Project | null>;
}

export interface ProjectsControllerOptions {
  projectService: ProjectServiceLike;
}

/**
 * Transport boundary for project resources. Every method receives only the
 * already-authenticated server session; scope and permission decisions live in
 * ProjectService, never in request-supplied fields.
 */
export class ProjectsController {
  private readonly projects: ProjectServiceLike;

  constructor(options: ProjectsControllerOptions) {
    this.projects = options.projectService;
  }

  async list(
    query: Record<string, string | string[] | undefined>,
    context: AuthenticatedRequestContext,
  ): Promise<ResponseLike> {
    const parsed = parseListQuery(query);
    const page = await this.projects.list(parsed, toProjectContext(context));
    return { status: 200, body: page };
  }

  async create(body: unknown, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsed = CreateProjectInputSchema.safeParse(body);
    if (!parsed.success) throw ApiError.validation(parsed.error);
    try {
      return {
        status: 201,
        body: await this.projects.create(parsed.data, toProjectContext(context)),
      };
    } catch (error) {
      if (error instanceof ProjectAccessError) throw new ForbiddenError();
      throw error;
    }
  }

  async getById(id: string, context: AuthenticatedRequestContext): Promise<ResponseLike> {
    const parsed = ProjectIdSchema.safeParse(id);
    if (!parsed.success) throw new NotFoundError('Project not found');
    const project = await this.projects.getById(parsed.data, toProjectContext(context));
    if (!project) throw new NotFoundError('Project not found');
    return { status: 200, body: project };
  }
}

function toProjectContext(context: AuthenticatedRequestContext): {
  tenantId: string;
  actorId: string;
} {
  return { tenantId: context.session.tenantId, actorId: context.session.userId };
}

function parseListQuery(
  query: Record<string, string | string[] | undefined>,
): ListProjectsQuery {
  const adapted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      if (value.length !== 1) continue;
      adapted[key] = value[0];
    } else if (value !== undefined) {
      adapted[key] = value;
    }
  }
  for (const key of ['page', 'pageSize']) {
    const value = adapted[key];
    if (typeof value === 'string' && /^\d+$/.test(value)) adapted[key] = Number(value);
  }
  const parsed = ListProjectsQuerySchema.safeParse(adapted);
  if (!parsed.success) throw ApiError.validation(parsed.error);
  return parsed.data;
}
