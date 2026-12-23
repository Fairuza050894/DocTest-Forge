import { createHash } from 'node:crypto';
import { AuditEventInputSchema, TenantIdSchema, ProjectIdSchema, UserIdSchema } from '@doctest-forge/contracts';
import type { AuditEventInput } from '@doctest-forge/contracts';
import type { ArtifactRef, ArtifactStorage } from '@doctest-forge/platform';
import { chunkDocument, chunkOptions, type ChunkOptions } from './chunker.js';
import { ParserError } from './errors.js';
import type { SourceVersionRecord } from './intake-repositories.js';
import type { ParserRegistry } from './parsers/types.js';

export interface IngestionJobInput {
  id: string;
  tenantId: string;
  projectId: string;
  sourceVersionId: string;
}

export type IngestionOutcome =
  | { state: 'succeeded'; chunkCount: number }
  | { state: 'failed'; errorCode: string };

export interface IngestionPipelineOptions {
  repositories: {
    versions: { findById(id: string): Promise<SourceVersionRecord | null> };
    ingestion: {
      complete(jobId: string, sourceId: string, sourceVersionId: string, drafts: readonly ReturnType<typeof chunkDocument>[number][], audit: { appendInTransaction(client: import('pg').PoolClient, input: AuditEventInput): Promise<unknown>; event: AuditEventInput }): Promise<number>;
      fail(jobId: string, errorCode: string, audit: { appendInTransaction(client: import('pg').PoolClient, input: AuditEventInput): Promise<unknown>; event: AuditEventInput }, terminal?: boolean): Promise<void>;
    };
  };
  storage: ArtifactStorage;
  registry: ParserRegistry;
  audit: { appendInTransaction(client: import('pg').PoolClient, input: AuditEventInput): Promise<unknown> };
  actorId: string;
  requestId?: string;
  chunkOptions?: ChunkOptions;
}

export class IngestionPipeline {
  constructor(private readonly dependencies: IngestionPipelineOptions) {}

  async run(job: IngestionJobInput, signal?: AbortSignal): Promise<IngestionOutcome> {
    let version: SourceVersionRecord | null = null;
    let chunkCount = 0;
    let versionScopeValidated = false;
    try {
      version = await this.dependencies.repositories.versions.findById(job.sourceVersionId);
      if (!version || version.tenant_id !== job.tenantId || version.project_id !== job.projectId) {
        throw new ParserError('UNSUPPORTED_CONTENT', 'Source version is unavailable in the job scope');
      }
      versionScopeValidated = true;
      const ref: ArtifactRef = {
        tenantId: version.tenant_id,
        key: version.storage_key,
        contentType: version.content_type,
        size: version.byte_size,
        sha256: version.sha256,
      };
      const body = await readStream(await this.dependencies.storage.get(ref), version.byte_size, signal);
      if (sha256(body) !== version.sha256) throw new ParserError('SOURCE_HASH_MISMATCH', 'Stored artifact hash does not match source metadata');
      const parser = this.dependencies.registry.resolve(version.content_type);
      if (parser.id !== version.parser_id || parser.version !== version.parser_version) {
        throw new ParserError('UNSUPPORTED_CONTENT', 'Recorded parser version is unavailable');
      }
      if (signal?.aborted) throw new Error('INGESTION_CANCELLED');
      const parsed = parser.parse(body);
      const chunks = chunkDocument(parsed.text, this.dependencies.chunkOptions ?? chunkOptions());
      chunkCount = await this.dependencies.repositories.ingestion.complete(
        job.id,
        version.source_id,
        version.id,
        chunks,
        {
          appendInTransaction: this.dependencies.audit.appendInTransaction.bind(this.dependencies.audit),
          event: AuditEventInputSchema.parse({
            tenantId: TenantIdSchema.parse(version.tenant_id),
            workspaceId: version.workspace_id,
            projectId: ProjectIdSchema.parse(version.project_id),
            actorId: UserIdSchema.parse(this.dependencies.actorId),
            action: 'source.ingested',
            targetType: 'source',
            targetId: version.source_id,
            occurredAt: new Date().toISOString(),
            requestId: this.dependencies.requestId ?? job.id,
            metadata: { sourceVersionId: version.id, chunkCount: chunks.length },
          }),
        },
      );
    } catch (error) {
      if (signal?.aborted) return { state: 'failed', errorCode: 'INGESTION_CANCELLED' };
      const errorCode = error instanceof ParserError ? error.code : 'INGESTION_FAILED';
      if (versionScopeValidated) {
        const failedEvent = AuditEventInputSchema.parse({
          tenantId: TenantIdSchema.parse(version!.tenant_id),
          workspaceId: version!.workspace_id,
          projectId: ProjectIdSchema.parse(version!.project_id),
          actorId: UserIdSchema.parse(this.dependencies.actorId),
          action: 'source.ingestion_failed',
          targetType: 'source',
          targetId: version!.source_id,
          occurredAt: new Date().toISOString(),
          requestId: this.dependencies.requestId ?? job.id,
          metadata: { errorCode },
        });
        await this.dependencies.repositories.ingestion.fail(job.id, errorCode, {
          appendInTransaction: this.dependencies.audit.appendInTransaction.bind(this.dependencies.audit),
          event: failedEvent,
        }, error instanceof ParserError);
      }
      return { state: 'failed', errorCode };
    }

    return { state: 'succeeded', chunkCount };
  }
}

async function readStream(stream: ReadableStream<Uint8Array>, expectedSize: number, signal?: AbortSignal): Promise<Uint8Array> {
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      if (signal?.aborted) throw new Error('INGESTION_CANCELLED');
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > expectedSize) throw new ParserError('SOURCE_HASH_MISMATCH', 'Stored artifact exceeds recorded size');
      parts.push(value);
    }
  } catch (error) {
    await reader.cancel(error);
    throw error;
  } finally {
    reader.releaseLock();
  }
  if (size !== expectedSize) throw new ParserError('SOURCE_HASH_MISMATCH', 'Stored artifact size does not match source metadata');
  const body = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    body.set(part, offset);
    offset += part.byteLength;
  }
  return body;
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}
