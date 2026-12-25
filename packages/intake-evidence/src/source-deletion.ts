import { ProjectIdSchema, SourceIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from '@doctest-forge/contracts';
import type { AuditService } from '@doctest-forge/audit';
import { withTenantTransaction } from '@doctest-forge/database';
import type { ArtifactStorage } from '@doctest-forge/platform';
import { SourceNotFoundError } from './source-service.js';

export class SourceLegalHoldError extends Error {}

export interface SourceDeletionContext {
  tenantId: string;
  actorId: string;
}

export interface SourceDeletionServiceOptions {
  storage: Pick<ArtifactStorage, 'delete'>;
  audit: Pick<AuditService, 'appendInTransaction'>;
  requestId?: string;
}

/** Removes source artifacts and database-owned intake records for one tenant. */
export class SourceDeletionService {
  private readonly requestId: string;

  constructor(private readonly dependencies: SourceDeletionServiceOptions) {
    this.requestId = dependencies.requestId ?? 'source-deletion-service';
  }

  async delete(sourceIdInput: string, context: SourceDeletionContext): Promise<void> {
    const tenantId = TenantIdSchema.parse(context.tenantId);
    const actorId = UserIdSchema.parse(context.actorId);
    const sourceId = SourceIdSchema.parse(sourceIdInput);

    await withTenantTransaction(tenantId, async (client) => {
      const sourceResult = await client.query<{
        id: string;
        project_id: string;
        workspace_id: string;
        legal_hold: boolean;
      }>(
        `select s.id, s.project_id, p.workspace_id, s.legal_hold
         from sources s
         join projects p on p.tenant_id = s.tenant_id and p.id = s.project_id
         where s.tenant_id = $1 and s.id = $2
         for update of s`,
        [tenantId, sourceId],
      );
      const source = sourceResult.rows[0];
      if (!source) throw new SourceNotFoundError();
      if (source.legal_hold) throw new SourceLegalHoldError();

      const versions = await client.query<{ storage_key: string }>(
        `select storage_key from source_versions where tenant_id = $1 and source_id = $2`,
        [tenantId, sourceId],
      );
      for (const version of versions.rows) {
        await this.dependencies.storage.delete({ tenantId, key: version.storage_key });
      }

      await client.query('delete from sources where tenant_id = $1 and id = $2', [tenantId, sourceId]);
      await this.dependencies.audit.appendInTransaction(client, {
        tenantId,
        workspaceId: WorkspaceIdSchema.parse(source.workspace_id),
        projectId: ProjectIdSchema.parse(source.project_id),
        actorId,
        action: 'source.deleted',
        targetType: 'source',
        targetId: source.id,
        occurredAt: new Date().toISOString(),
        requestId: this.requestId,
        metadata: {},
      });
    });
  }
}
