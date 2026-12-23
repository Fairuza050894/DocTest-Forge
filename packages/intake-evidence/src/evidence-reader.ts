import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import type {
  ProjectId,
  SourceChunkId,
  SourceId,
  SourceVersionId,
  TenantId,
} from '@doctest-forge/contracts';

export interface CitationCandidate {
  chunkId: SourceChunkId;
  sourceId: SourceId;
  sourceVersionId: SourceVersionId;
  projectId: ProjectId;
  chunkSha256: string;
}

export interface EvidenceReader {
  resolveMany(
    client: PoolClient,
    scope: { tenantId: TenantId; projectId: ProjectId },
    chunkIds: readonly SourceChunkId[],
  ): Promise<ReadonlyMap<SourceChunkId, CitationCandidate>>;
  lockForCitation(
    client: PoolClient,
    scope: { tenantId: TenantId; projectId: ProjectId },
    chunkId: SourceChunkId,
  ): Promise<CitationCandidate | null>;
}

interface CandidateRow {
  chunk_id: string;
  source_id: string;
  source_version_id: string;
  project_id: string;
  chunk_sha256: string;
  chunk_text: string;
}

const candidateSql = `
  select
    c.id as chunk_id,
    s.id as source_id,
    sv.id as source_version_id,
    s.project_id,
    c.sha256 as chunk_sha256,
    c.text as chunk_text
  from source_chunks c
  join source_versions sv
    on sv.tenant_id = c.tenant_id
   and sv.id = c.source_version_id
   and sv.source_id = c.source_id
  join sources s
    on s.tenant_id = sv.tenant_id
   and s.id = sv.source_id
   and s.id = c.source_id
  join projects p
    on p.tenant_id = s.tenant_id
   and p.id = s.project_id
   and p.id = sv.project_id
  where c.tenant_id = $1
    and sv.tenant_id = $1
    and s.tenant_id = $1
    and p.tenant_id = $1
    and c.id = any($2::uuid[])
    and s.project_id = $3
    and sv.project_id = $3
    and p.id = $3
    and s.status = 'ready'
    and s.deleted_at is null
`;

const candidateFromRow = (row: CandidateRow): CitationCandidate | null => {
  const digest = createHash('sha256').update(row.chunk_text).digest('hex');
  if (digest !== row.chunk_sha256) return null;
  return {
    chunkId: row.chunk_id as SourceChunkId,
    sourceId: row.source_id as SourceId,
    sourceVersionId: row.source_version_id as SourceVersionId,
    projectId: row.project_id as ProjectId,
    chunkSha256: row.chunk_sha256,
  };
};

export function createEvidenceReader(): EvidenceReader {
  return {
    async resolveMany(client, scope, chunkIds) {
      if (chunkIds.length === 0) return new Map();
      const result = await client.query<CandidateRow>(candidateSql, [
        scope.tenantId,
        chunkIds,
        scope.projectId,
      ]);
      const candidates = new Map<SourceChunkId, CitationCandidate>();
      for (const row of result.rows) {
        const candidate = candidateFromRow(row);
        if (candidate) candidates.set(candidate.chunkId, candidate);
      }
      return candidates;
    },

    async lockForCitation(client, scope, chunkId) {
      const result = await client.query<CandidateRow>(
        `${candidateSql.replace('and c.id = any($2::uuid[])', 'and c.id = $2')} for share of s`,
        [scope.tenantId, chunkId, scope.projectId],
      );
      const row = result.rows[0];
      return row ? candidateFromRow(row) : null;
    },
  };
}
