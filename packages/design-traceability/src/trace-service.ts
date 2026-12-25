import type { PoolClient } from 'pg';
import {
  CreateDesignArtifactInputSchema,
  DesignArtifactDetailSchema,
  DesignArtifactIdSchema,
  ListDesignArtifactsQuerySchema,
  ListRtmQuerySchema,
  ProjectIdSchema,
  RequirementIdSchema,
  RemoveTraceLinkInputSchema,
  TraceLinkInputSchema,
  UpdateDesignArtifactInputSchema,
  TenantIdSchema,
  UserIdSchema,
  type CreateDesignArtifactInput,
  type DesignArtifact,
  type DesignArtifactDetail,
  type DesignArtifactId,
  type DesignArtifactRequirement,
  type DesignArtifactSummary,
  type ListDesignArtifactsQuery,
  type ListRtmQuery,
  type Page,
  type PermissionName,
  type Project,
  type ProjectId,
  type RemoveTraceLinkInput,
  type RequirementId,
  type RtmArtifactLink,
  type RtmRow,
  type TraceLinkInput,
  type UpdateDesignArtifactInput,
} from '@doctest-forge/contracts';
import type { AuditService } from '@doctest-forge/audit';
import { hashRequest } from '@doctest-forge/platform';
import type { ProjectService } from '@doctest-forge/tenant-project';
import {
  TraceAccessError,
  TraceIdempotencyConflictError,
  TraceLinkLimitError,
  TraceNotFoundError,
  TraceRequirementUnavailableError,
  TraceTransitionError,
  TraceVersionConflictError,
} from './errors.js';
import type {
  ArtifactRequirementLinkRecord,
  TraceContext,
  TraceRepositories,
} from './trace-repositories.js';
import type {
  RequirementTraceReader,
  TraceableRequirement,
} from '@doctest-forge/requirements-docs';

export interface TraceServiceOptions {
  projects: Pick<ProjectService, 'getById'>;
  repositories: (context: TraceContext) => TraceRepositories;
  requirementReader: RequirementTraceReader;
  audit: Pick<AuditService, 'appendInTransaction'>;
}

const READ = 'design:read';
const WRITE = 'design:write';
const LINK_LIMIT = 100;

export class TraceService {
  constructor(private readonly dependencies: TraceServiceOptions) {}

  private async project(
    projectId: ProjectId,
    context: TraceContext,
    permission: PermissionName,
    alsoRequire: readonly PermissionName[] = [],
  ): Promise<Project> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const actorId = UserIdSchema.parse(context.actorId);
    const project = await this.dependencies.projects.getById(projectId, { tenantId, actorId });
    if (!project) throw new TraceNotFoundError();
    if (!project.permissions.includes(permission) ||
        !alsoRequire.every((required) => project.permissions.includes(required))) {
      throw new TraceAccessError();
    }
    return project;
  }

  private async readRequirements(
    client: PoolClient,
    context: TraceContext,
    projectId: ProjectId,
    ids: readonly RequirementId[],
  ): Promise<ReadonlyMap<RequirementId, TraceableRequirement>> {
    if (ids.length === 0) return new Map();
    try {
      return await this.dependencies.requirementReader.resolveMany(
        client,
        { tenantId: context.tenantId, projectId },
        ids,
      );
    } catch {
      throw new TraceRequirementUnavailableError('requirement trace resolution failed');
    }
  }

  private async lockRequirement(
    client: PoolClient,
    context: TraceContext,
    projectId: ProjectId,
    requirementId: RequirementId,
  ): Promise<TraceableRequirement> {
    let requirement: TraceableRequirement | null;
    try {
      requirement = await this.dependencies.requirementReader.lockForTrace(
        client,
        { tenantId: context.tenantId, projectId },
        requirementId,
      );
    } catch {
      throw new TraceRequirementUnavailableError('requirement trace lock failed');
    }
    if (!requirement) throw new TraceNotFoundError();
    return requirement;
  }

  private async listRequirementsPage(
    client: PoolClient,
    context: TraceContext,
    projectId: ProjectId,
    query: ListRtmQuery,
  ): Promise<Page<TraceableRequirement>> {
    try {
      return await this.dependencies.requirementReader.listPage(
        client,
        { tenantId: context.tenantId, projectId },
        query,
      );
    } catch {
      throw new TraceRequirementUnavailableError('requirement trace listing failed');
    }
  }

  private linkDetail(
    artifact: DesignArtifact,
    link: ArtifactRequirementLinkRecord,
    requirement: TraceableRequirement,
  ): DesignArtifactRequirement {
    return {
      artifactId: artifact.id,
      requirementId: link.requirementId,
      requirementTitle: requirement.title,
      requirementState: requirement.state,
      linkedRequirementVersion: link.linkedRequirementVersion,
      currentRequirementVersion: requirement.version,
      freshness: link.linkedRequirementVersion === requirement.version ? 'current' : 'stale',
      linkedBy: link.linkedBy,
      linkedAt: link.linkedAt,
    };
  }

  private traceState(links: readonly DesignArtifactRequirement[]): 'untraced' | 'traced' | 'stale' {
    if (links.length === 0) return 'untraced';
    return links.some((link) => link.freshness === 'stale') ? 'stale' : 'traced';
  }

  private async detailFor(
    client: PoolClient,
    artifact: DesignArtifact,
    context: TraceContext,
  ): Promise<DesignArtifactDetail> {
    const repositories = this.dependencies.repositories(context);
    const links = await repositories.listArtifactLinks(client, artifact.id);
    const requirementIds = [...new Set(links.map((link) => link.requirementId))];
    const requirements = await this.readRequirements(client, context, artifact.projectId, requirementIds);
    const items = links.map((link) => {
      const requirement = requirements.get(link.requirementId);
      if (!requirement) throw new TraceRequirementUnavailableError('linked requirement is unavailable');
      return this.linkDetail(artifact, link, requirement);
    });
    return DesignArtifactDetailSchema.parse({
      ...artifact,
      traceState: this.traceState(items),
      requirementLinkCount: items.length,
      requirements: items,
    });
  }

  async createArtifact(
    projectIdInput: ProjectId,
    input: CreateDesignArtifactInput,
    key: string,
    context: TraceContext,
  ): Promise<{ artifact: DesignArtifactDetail; replayed: boolean }> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = CreateDesignArtifactInputSchema.parse(input);
    const project = await this.project(projectId, context, WRITE);
    const repositories = this.dependencies.repositories(context);
    const requestHash = hashRequest('POST', `projects/${projectId}/design-artifacts`, parsed);
    return repositories.transaction(async (client) => {
      const claimed = await repositories.claimCreate(client, projectId, key, requestHash);
      if (claimed === 'existing') {
        const saved = await repositories.findCreate(client, projectId, key);
        if (!saved || !saved.responseBody) throw new TraceIdempotencyConflictError();
        if (saved.requestHash !== requestHash) throw new TraceIdempotencyConflictError();
        return {
          artifact: DesignArtifactDetailSchema.parse(saved.responseBody),
          replayed: true,
        };
      }
      const artifact = await repositories.createArtifact(client, projectId, parsed);
      const detail = await this.detailFor(client, artifact, context);
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId,
        actorId: context.actorId,
        action: 'design_artifact.created',
        targetType: 'design_artifact',
        targetId: artifact.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'design-traceability-service',
        metadata: {
          artifactId: artifact.id,
          projectId,
          kind: artifact.kind,
          state: artifact.state,
          version: artifact.version,
          changedFields: ['kind', 'title', 'body'],
        },
      });
      await repositories.completeCreate(client, projectId, key, detail);
      return { artifact: detail, replayed: false };
    });
  }

  async listArtifacts(
    projectIdInput: ProjectId,
    query: ListDesignArtifactsQuery,
    context: TraceContext,
  ): Promise<Page<DesignArtifactSummary>> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = ListDesignArtifactsQuerySchema.parse(query);
    await this.project(projectId, context, READ);
    const repositories = this.dependencies.repositories(context);
    return repositories.transaction(async (client) => {
      const page = await repositories.listArtifactsByProject(client, projectId, parsed);
      const ids = page.data.map((artifact) => artifact.id);
      const links = await repositories.listArtifactLinksForArtifacts(client, ids);
      const requirementIds = [...new Set(links.map((link) => link.requirementId))];
      const requirements = await this.readRequirements(client, context, projectId, requirementIds);
      const grouped = new Map<DesignArtifactId, ArtifactRequirementLinkRecord[]>();
      for (const link of links) {
        const group = grouped.get(link.artifactId);
        if (group) group.push(link);
        else grouped.set(link.artifactId, [link]);
      }
      const data = page.data.map((artifact) => {
        const artifactLinks = grouped.get(artifact.id) ?? [];
        const items = artifactLinks.map((link) => {
          const requirement = requirements.get(link.requirementId);
          if (!requirement) {
            throw new TraceRequirementUnavailableError('linked requirement is unavailable');
          }
          return this.linkDetail(artifact, link, requirement);
        });
        return {
          ...artifact,
          traceState: this.traceState(items),
          requirementLinkCount: items.length,
        };
      });
      return { data, pagination: page.pagination };
    });
  }

  async getArtifactById(
    idInput: DesignArtifactId,
    context: TraceContext,
  ): Promise<DesignArtifactDetail> {
    const id = DesignArtifactIdSchema.parse(idInput);
    const repositories = this.dependencies.repositories(context);
    const artifact = await repositories.transaction((client) => repositories.findArtifactById(client, id));
    if (!artifact) throw new TraceNotFoundError();
    await this.project(artifact.projectId, context, READ);
    return repositories.transaction(async (client) => {
      const current = await repositories.findArtifactById(client, id);
      if (!current) throw new TraceNotFoundError();
      return this.detailFor(client, current, context);
    });
  }

  async updateArtifact(
    idInput: DesignArtifactId,
    input: UpdateDesignArtifactInput,
    context: TraceContext,
  ): Promise<DesignArtifactDetail> {
    const id = DesignArtifactIdSchema.parse(idInput);
    const parsed = UpdateDesignArtifactInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findArtifactById(client, id));
    if (!initial) throw new TraceNotFoundError();
    const project = await this.project(initial.projectId, context, WRITE);

    return repositories.transaction(async (client) => {
      const current = await repositories.lockArtifactById(client, id);
      if (!current) throw new TraceNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new TraceVersionConflictError();

      const hasFields = parsed.title !== undefined || parsed.body !== undefined;
      if (current.state === 'archived' && hasFields) throw new TraceTransitionError();
      if (parsed.state !== undefined && parsed.state !== current.state) {
        const allowed = current.state === 'draft'
          ? parsed.state === 'active' || parsed.state === 'archived'
          : current.state === 'active'
            ? parsed.state === 'draft' || parsed.state === 'archived'
            : parsed.state === 'draft' && !hasFields;
        if (!allowed) throw new TraceTransitionError();
      }

      const patch: Partial<Pick<DesignArtifact, 'title' | 'body' | 'state'>> = {};
      if (parsed.title !== undefined && parsed.title !== current.title) patch.title = parsed.title;
      if (parsed.body !== undefined && parsed.body !== current.body) patch.body = parsed.body;
      if (parsed.state !== undefined && parsed.state !== current.state) patch.state = parsed.state;
      if (Object.keys(patch).length === 0) return this.detailFor(client, current, context);

      const updated = await repositories.updateArtifact(client, id, parsed.expectedVersion, patch);
      if (!updated) throw new TraceVersionConflictError();
      const oldVersion = current.version;
      const newVersion = updated.version;
      const common = {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        targetType: 'design_artifact',
        targetId: current.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'design-traceability-service',
      } as const;
      const changedFields = (['title', 'body'] as const).filter((field) => patch[field] !== undefined);
      if (changedFields.length > 0) {
        await this.dependencies.audit.appendInTransaction(client, {
          ...common,
          action: 'design_artifact.updated',
          metadata: {
            artifactId: current.id,
            projectId: current.projectId,
            kind: current.kind,
            oldVersion,
            newVersion,
            changedFields,
          },
        });
      }
      if (patch.state !== undefined) {
        await this.dependencies.audit.appendInTransaction(client, {
          ...common,
          action: 'design_artifact.state_changed',
          metadata: {
            artifactId: current.id,
            projectId: current.projectId,
            kind: current.kind,
            oldState: current.state,
            newState: updated.state,
            oldVersion,
            newVersion,
          },
        });
      }
      return this.detailFor(client, updated, context);
    });
  }

  async linkRequirement(
    idInput: DesignArtifactId,
    input: TraceLinkInput,
    context: TraceContext,
  ): Promise<DesignArtifactDetail> {
    const id = DesignArtifactIdSchema.parse(idInput);
    const parsed = TraceLinkInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findArtifactById(client, id));
    if (!initial) throw new TraceNotFoundError();
    const project = await this.project(initial.projectId, context, WRITE, ['requirement:read']);

    return repositories.transaction(async (client) => {
      const current = await repositories.lockArtifactById(client, id);
      if (!current) throw new TraceNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new TraceVersionConflictError();
      if (current.state === 'archived') throw new TraceTransitionError();

      const requirement = await this.lockRequirement(
        client,
        context,
        current.projectId,
        parsed.requirementId,
      );
      const links = await repositories.listArtifactLinks(client, id);
      const existing = links.find((link) => link.requirementId === parsed.requirementId);
      const common = {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        targetType: 'design_artifact',
        targetId: current.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'design-traceability-service',
      } as const;

      if (existing) {
        if (existing.linkedRequirementVersion === requirement.version) {
          return this.detailFor(client, current, context);
        }
        const refreshed = await repositories.refreshArtifactLink(
          client,
          id,
          parsed.requirementId,
          requirement.version,
        );
        if (!refreshed) throw new TraceVersionConflictError();
        const updated = await repositories.updateArtifact(client, id, parsed.expectedVersion, {
          state: current.state,
        });
        if (!updated) throw new TraceVersionConflictError();
        await this.dependencies.audit.appendInTransaction(client, {
          ...common,
          action: 'design_artifact.requirement_refreshed',
          metadata: {
            artifactId: current.id,
            projectId: current.projectId,
            kind: current.kind,
            requirementId: parsed.requirementId,
            oldLinkedRequirementVersion: existing.linkedRequirementVersion,
            newLinkedRequirementVersion: requirement.version,
            oldVersion: current.version,
            newVersion: updated.version,
          },
        });
        return this.detailFor(client, updated, context);
      }

      if ((await repositories.countArtifactLinks(client, id)) >= LINK_LIMIT) {
        throw new TraceLinkLimitError();
      }
      if ((await repositories.countRequirementLinks(client, parsed.requirementId)) >= LINK_LIMIT) {
        throw new TraceLinkLimitError();
      }
      const inserted = await repositories.insertArtifactLink(client, {
        artifactId: id,
        projectId: current.projectId,
        requirementId: parsed.requirementId,
        linkedRequirementVersion: requirement.version,
      });
      if (!inserted) throw new TraceVersionConflictError();
      const updated = await repositories.updateArtifact(client, id, parsed.expectedVersion, {
        state: current.state,
      });
      if (!updated) throw new TraceVersionConflictError();
      await this.dependencies.audit.appendInTransaction(client, {
        ...common,
        action: 'design_artifact.requirement_linked',
        metadata: {
          artifactId: current.id,
          projectId: current.projectId,
          kind: current.kind,
          requirementId: parsed.requirementId,
          linkedRequirementVersion: requirement.version,
          oldVersion: current.version,
          newVersion: updated.version,
        },
      });
      return this.detailFor(client, updated, context);
    });
  }

  async unlinkRequirement(
    idInput: DesignArtifactId,
    requirementIdInput: RequirementId,
    input: RemoveTraceLinkInput,
    context: TraceContext,
  ): Promise<DesignArtifactDetail> {
    const id = DesignArtifactIdSchema.parse(idInput);
    const requirementId = RequirementIdSchema.parse(requirementIdInput);
    const parsed = RemoveTraceLinkInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findArtifactById(client, id));
    if (!initial) throw new TraceNotFoundError();
    const project = await this.project(initial.projectId, context, WRITE, ['requirement:read']);

    return repositories.transaction(async (client) => {
      const current = await repositories.lockArtifactById(client, id);
      if (!current) throw new TraceNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new TraceVersionConflictError();
      if (current.state === 'archived') throw new TraceTransitionError();

      const removed = await repositories.deleteArtifactLink(client, id, requirementId);
      if (!removed) return this.detailFor(client, current, context);
      const updated = await repositories.updateArtifact(client, id, parsed.expectedVersion, {
        state: current.state,
      });
      if (!updated) throw new TraceVersionConflictError();
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        action: 'design_artifact.requirement_unlinked',
        targetType: 'design_artifact',
        targetId: current.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'design-traceability-service',
        metadata: {
          artifactId: current.id,
          projectId: current.projectId,
          kind: current.kind,
          requirementId,
          oldVersion: current.version,
          newVersion: updated.version,
        },
      });
      return this.detailFor(client, updated, context);
    });
  }

  async listRtm(
    projectIdInput: ProjectId,
    query: ListRtmQuery,
    context: TraceContext,
  ): Promise<Page<RtmRow>> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = ListRtmQuerySchema.parse(query);
    await this.project(projectId, context, READ, ['requirement:read']);
    const repositories = this.dependencies.repositories(context);
    return repositories.transaction(async (client) => {
      const page = await this.listRequirementsPage(client, context, projectId, parsed);
      const requirementIds = page.data.map((requirement) => requirement.requirementId);
      const links = await repositories.listLinksForRequirements(client, requirementIds);
      const artifactIds = [...new Set(links.map((link) => link.artifactId))];
      const artifacts = await repositories.listArtifactsByIds(client, artifactIds);
      const artifactMap = new Map(artifacts.map((artifact) => [artifact.id, artifact]));
      const grouped = new Map<RequirementId, ArtifactRequirementLinkRecord[]>();
      for (const link of links) {
        const group = grouped.get(link.requirementId);
        if (group) group.push(link);
        else grouped.set(link.requirementId, [link]);
      }
      const data = page.data.map((requirement) => {
        const items: RtmArtifactLink[] = (grouped.get(requirement.requirementId) ?? []).map((link) => {
          const artifact = artifactMap.get(link.artifactId);
          if (!artifact) throw new TraceRequirementUnavailableError('linked artifact is unavailable');
          return {
            artifactId: artifact.id,
            artifactKind: artifact.kind,
            artifactTitle: artifact.title,
            artifactState: artifact.state,
            artifactVersion: artifact.version,
            linkedRequirementVersion: link.linkedRequirementVersion,
            freshness: link.linkedRequirementVersion === requirement.version ? 'current' : 'stale',
            linkedBy: link.linkedBy,
            linkedAt: link.linkedAt,
          };
        });
        const traceState: 'untraced' | 'traced' | 'stale' = items.length === 0
          ? 'untraced'
          : items.some((item) => item.freshness === 'stale')
            ? 'stale'
            : 'traced';
        return {
          requirementId: requirement.requirementId,
          requirementTitle: requirement.title,
          requirementState: requirement.state,
          requirementVersion: requirement.version,
          traceState,
          artifacts: items,
        };
      });
      return { data, pagination: page.pagination };
    });
  }
}
