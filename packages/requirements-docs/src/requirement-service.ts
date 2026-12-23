import { hashRequest } from '@doctest-forge/platform';
import {
  CreateRequirementInputSchema,
  LinkRequirementEvidenceInputSchema,
  RemoveRequirementEvidenceInputSchema,
  ListRequirementsQuerySchema,
  UpdateRequirementInputSchema,
  ProjectIdSchema,
  RequirementDetailSchema,
  RequirementIdSchema,
  SourceChunkIdSchema,
  RequirementSummarySchema,
  TenantIdSchema,
  UserIdSchema,
  type CreateRequirementInput,
  type LinkRequirementEvidenceInput,
  type RemoveRequirementEvidenceInput,
  type SourceChunkId,
  type UpdateRequirementInput,
  type ListRequirementsQuery,
  type Page,
  type Project,
  type ProjectId,
  type Requirement,
  type RequirementDetail,
  type RequirementEvidence,
  type RequirementId,
  type RequirementSummary,
} from '@doctest-forge/contracts';
import type { AuditService } from '@doctest-forge/audit';
import type { EvidenceReader, CitationCandidate } from '@doctest-forge/intake-evidence';
import type { PoolClient } from 'pg';
import type { ProjectService } from '@doctest-forge/tenant-project';
import type { RequirementContext, RequirementRepositories } from './requirement-repositories.js';
import {
  RequirementAccessError,
  RequirementEvidenceLimitError,
  RequirementIdempotencyConflictError,
  RequirementNotFoundError,
  RequirementTransitionError,
  RequirementVersionConflictError,
} from './errors.js';

export interface RequirementServiceOptions {
  projects: Pick<ProjectService, 'getById'>;
  repositories: (context: RequirementContext) => RequirementRepositories;
  evidenceReader: EvidenceReader;
  audit: Pick<AuditService, 'appendInTransaction'>;
}

export class RequirementService {
  constructor(private readonly dependencies: RequirementServiceOptions) {}

  private async project(projectId: ProjectId, context: RequirementContext, permission: 'requirement:read' | 'requirement:write'): Promise<Project> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const actorId = UserIdSchema.parse(context.actorId);
    const project = await this.dependencies.projects.getById(projectId, { tenantId, actorId });
    if (!project) throw new RequirementNotFoundError();
    if (!project.permissions.includes(permission)) throw new RequirementAccessError();
    return project;
  }

  private async detail(client: PoolClient, requirement: Requirement, context: RequirementContext): Promise<RequirementDetail> {
    const repositories = this.dependencies.repositories(context);
    const evidence = await repositories.listEvidence(client, [requirement.id]);
    const candidates = evidence.length === 0 ? new Map() : await this.dependencies.evidenceReader.resolveMany(
      client,
      { tenantId: context.tenantId, projectId: requirement.projectId },
      [...new Map(evidence.map((item) => [item.chunkId, item.chunkId])).values()],
    );
    return RequirementDetailSchema.parse({ ...requirement, evidenceState: this.evidenceState(evidence, candidates, requirement.projectId), evidence });
  }

  private evidenceState(evidence: readonly RequirementEvidence[], candidates: ReadonlyMap<RequirementEvidence['chunkId'], CitationCandidate>, projectId: ProjectId): 'unlinked' | 'linked' | 'unavailable' {
    if (evidence.length === 0) return 'unlinked';
    return evidence.every((saved) => {
      const current = candidates.get(saved.chunkId);
      return current !== undefined && current.projectId === projectId && current.sourceId === saved.sourceId &&
        current.sourceVersionId === saved.sourceVersionId && current.chunkSha256 === saved.chunkSha256;
    }) ? 'linked' : 'unavailable';
  }


  async create(projectIdInput: ProjectId, input: CreateRequirementInput, key: string, context: RequirementContext): Promise<{ requirement: RequirementDetail; replayed: boolean }> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = CreateRequirementInputSchema.parse(input);
    const project = await this.project(projectId, context, 'requirement:write');
    const repositories = this.dependencies.repositories(context);
    const requestHash = hashRequest('POST', `projects/${projectId}/requirements`, parsed);
    return repositories.transaction(async (client) => {
      const claimed = await repositories.claimCreate(client, projectId, key, requestHash);
      if (!claimed) {
        const saved = await repositories.findCreate(client, projectId, key);
        if (!saved || !saved.responseBody) throw new Error('completed requirement idempotency claim missing');
        if (saved.requestHash !== requestHash) throw new RequirementIdempotencyConflictError();
        return { requirement: RequirementDetailSchema.parse(saved.responseBody), replayed: true };
      }
      const requirement = await repositories.create(client, projectId, parsed);
      const result = await this.detail(client, requirement, context);
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId,
        actorId: context.actorId,
        action: 'requirement.created',
        targetType: 'requirement',
        targetId: requirement.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'requirement-service',
        metadata: { requirementId: requirement.id, projectId, state: requirement.state, version: requirement.version, changedFields: ['title', 'description'] },
      });
      await repositories.completeCreate(client, projectId, key, result);
      return { requirement: result, replayed: false };
    });
  }

  async update(idInput: RequirementId, input: UpdateRequirementInput, context: RequirementContext): Promise<RequirementDetail> {
    const id = RequirementIdSchema.parse(idInput);
    const parsed = UpdateRequirementInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findById(client, id));
    if (!initial) throw new RequirementNotFoundError();
    const project = await this.project(initial.projectId, context, 'requirement:write');

    return repositories.transaction(async (client) => {
      const current = await repositories.lockById(client, id);
      if (!current) throw new RequirementNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new RequirementVersionConflictError();

      const hasFields = parsed.title !== undefined || parsed.description !== undefined;
      if (current.state === 'archived' && hasFields) throw new RequirementTransitionError();
      if (parsed.state !== undefined && parsed.state !== current.state) {
        const allowed = current.state === 'draft'
          ? parsed.state === 'active' || parsed.state === 'archived'
          : current.state === 'active'
            ? parsed.state === 'draft' || parsed.state === 'archived'
            : parsed.state === 'draft' && !hasFields;
        if (!allowed) throw new RequirementTransitionError();
      }

      const patch: Partial<Pick<Requirement, 'title' | 'description' | 'state'>> = {};
      if (parsed.title !== undefined && parsed.title !== current.title) patch.title = parsed.title;
      if (parsed.description !== undefined && parsed.description !== current.description) patch.description = parsed.description;
      if (parsed.state !== undefined && parsed.state !== current.state) patch.state = parsed.state;
      if (Object.keys(patch).length === 0) return this.detail(client, current, context);

      const updated = await repositories.update(client, id, parsed.expectedVersion, patch);
      if (!updated) throw new RequirementVersionConflictError();
      const oldVersion = current.version;
      const newVersion = updated.version;
      const common = {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        targetType: 'requirement',
        targetId: current.id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'requirement-service',
      } as const;
      const changedFields = (['title', 'description'] as const).filter((field) => patch[field] !== undefined);
      if (changedFields.length) {
        await this.dependencies.audit.appendInTransaction(client, {
          ...common,
          action: 'requirement.updated',
          metadata: { requirementId: current.id, projectId: current.projectId, oldVersion, newVersion, changedFields },
        });
      }
      if (patch.state !== undefined) {
        await this.dependencies.audit.appendInTransaction(client, {
          ...common,
          action: 'requirement.state_changed',
          metadata: { requirementId: current.id, projectId: current.projectId, oldState: current.state, newState: updated.state, oldVersion, newVersion },
        });
      }
      return this.detail(client, updated, context);
    });
  }

  async list(projectIdInput: ProjectId, query: ListRequirementsQuery, context: RequirementContext): Promise<Page<RequirementSummary>> {
    const projectId = ProjectIdSchema.parse(projectIdInput);
    const parsed = ListRequirementsQuerySchema.parse(query);
    await this.project(projectId, context, 'requirement:read');
    const repositories = this.dependencies.repositories(context);
    return repositories.transaction(async (client) => {
      const result = await repositories.listByProject(client, projectId, parsed);
      const ids = result.data.map((item) => item.id);
      const evidence = await repositories.listEvidence(client, ids);
      const grouped = new Map<RequirementId, RequirementEvidence[]>();
      for (const item of evidence) {
        const group = grouped.get(item.requirementId);
        if (group) group.push(item); else grouped.set(item.requirementId, [item]);
      }
      const chunkIds = [...new Set(evidence.map((item) => item.chunkId))];
      const candidates = chunkIds.length ? await this.dependencies.evidenceReader.resolveMany(client, { tenantId: context.tenantId, projectId }, chunkIds) : new Map();
      return {
        data: result.data.map((requirement) => RequirementSummarySchema.parse({
          ...requirement,
          evidenceState: this.evidenceState(grouped.get(requirement.id) ?? [], candidates, projectId),
        })),
        pagination: result.pagination,
      };
    });
  }

  async linkEvidence(idInput: RequirementId, input: LinkRequirementEvidenceInput, context: RequirementContext): Promise<RequirementDetail> {
    const id = RequirementIdSchema.parse(idInput);
    const parsed = LinkRequirementEvidenceInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findById(client, id));
    if (!initial) throw new RequirementNotFoundError();
    const project = await this.project(initial.projectId, context, 'requirement:write');

    return repositories.transaction(async (client) => {
      const current = await repositories.lockById(client, id);
      if (!current) throw new RequirementNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new RequirementVersionConflictError();
      if (current.state === 'archived') throw new RequirementTransitionError();

      const evidence = await repositories.listEvidence(client, [id]);
      if (evidence.some((item) => item.chunkId === parsed.chunkId)) return this.detail(client, current, context);
      const candidate = await this.dependencies.evidenceReader.lockForCitation(
        client,
        { tenantId: context.tenantId, projectId: current.projectId },
        parsed.chunkId,
      );
      if (!candidate) throw new RequirementNotFoundError();
      if (evidence.length >= 100) throw new RequirementEvidenceLimitError();

      const inserted = await repositories.insertEvidence(client, {
        requirementId: id,
        sourceId: candidate.sourceId,
        sourceVersionId: candidate.sourceVersionId,
        chunkId: candidate.chunkId,
        chunkSha256: candidate.chunkSha256,
        linkedBy: context.actorId,
        linkedAt: new Date().toISOString(),
      });
      if (!inserted) return this.detail(client, current, context);
      const updated = await repositories.update(client, id, parsed.expectedVersion, { state: current.state });
      if (!updated) throw new RequirementVersionConflictError();
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        action: 'requirement.evidence_linked',
        targetType: 'requirement',
        targetId: id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'requirement-service',
        metadata: { requirementId: id, projectId: current.projectId, chunkId: candidate.chunkId, chunkSha256: candidate.chunkSha256, oldVersion: current.version, newVersion: updated.version },
      });
      return this.detail(client, updated, context);
    });
  }

  async unlinkEvidence(idInput: RequirementId, chunkIdInput: SourceChunkId, input: RemoveRequirementEvidenceInput, context: RequirementContext): Promise<RequirementDetail> {
    const id = RequirementIdSchema.parse(idInput);
    const chunkId = SourceChunkIdSchema.parse(chunkIdInput);
    const parsed = RemoveRequirementEvidenceInputSchema.parse(input);
    const repositories = this.dependencies.repositories(context);
    const initial = await repositories.transaction((client) => repositories.findById(client, id));
    if (!initial) throw new RequirementNotFoundError();
    const project = await this.project(initial.projectId, context, 'requirement:write');

    return repositories.transaction(async (client) => {
      const current = await repositories.lockById(client, id);
      if (!current) throw new RequirementNotFoundError();
      if (current.version !== parsed.expectedVersion) throw new RequirementVersionConflictError();
      if (current.state === 'archived') throw new RequirementTransitionError();

      const removed = await repositories.deleteEvidence(client, id, chunkId);
      if (!removed) return this.detail(client, current, context);
      const updated = await repositories.update(client, id, parsed.expectedVersion, { state: current.state });
      if (!updated) throw new RequirementVersionConflictError();
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId: context.tenantId,
        workspaceId: project.workspaceId,
        projectId: current.projectId,
        actorId: context.actorId,
        action: 'requirement.evidence_unlinked',
        targetType: 'requirement',
        targetId: id,
        occurredAt: new Date().toISOString(),
        requestId: context.requestId ?? 'requirement-service',
        metadata: { requirementId: id, projectId: current.projectId, chunkId, oldVersion: current.version, newVersion: updated.version },
      });
      return this.detail(client, updated, context);
    });
  }

  async getById(idInput: RequirementId, context: RequirementContext): Promise<RequirementDetail> {
    const id = RequirementIdSchema.parse(idInput);
    const repositories = this.dependencies.repositories(context);
    const requirement = await repositories.transaction((client) => repositories.findById(client, id));
    if (!requirement) throw new RequirementNotFoundError();
    await this.project(requirement.projectId, context, 'requirement:read');
    return repositories.transaction((client) => this.detail(client, requirement, context));
  }
}
