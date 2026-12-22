import { createHash } from 'node:crypto';
import type { SourceVerification, SourceVerificationFailure } from '@doctest-forge/contracts';
import type { ArtifactStorage } from '@doctest-forge/platform';
import type { IntakeRepositories, SourceVersionRecord } from './intake-repositories.js';

export class ProvenanceSourceNotFoundError extends Error {}

/** Verify every immutable version, without trusting the storage adapter's digest. */
export async function verifySourceProvenance(
  repositories: Pick<IntakeRepositories, 'sources' | 'versions' | 'chunks'>,
  storage: ArtifactStorage,
  sourceId: string,
): Promise<SourceVerification> {
  const source = await repositories.sources.findById(sourceId);
  if (!source) throw new ProvenanceSourceNotFoundError();
  const versions = await repositories.versions.listBySource(source.id);
  const failures: SourceVerificationFailure[] = [];
  let checkedChunks = 0;
  let valid = source.status === 'ready' && versions.length > 0;
  for (const version of versions) {
    const artifactValid = await verifyArtifact(storage, version);
    if (!artifactValid) valid = false;
    let page = 1;
    let totalPages: number;
    do {
      const chunks = await repositories.chunks.listByVersion(version.id, { page, pageSize: 100 });
      totalPages = Math.ceil(chunks.totalItems / 100);
      for (const chunk of chunks.items) {
        checkedChunks++;
        const hashValid = createHash('sha256').update(chunk.text).digest('hex') === chunk.sha256;
        if (!hashValid || !artifactValid) {
          valid = false;
          failures.push({ chunkId: chunk.id, ordinal: chunk.ordinal, reason: !hashValid ? 'HASH_MISMATCH' : 'ARTIFACT_MISMATCH' });
        }
      }
      page++;
    } while (page <= totalPages);
  }
  return { sourceId: source.id, valid, checkedChunks, failures };
}

async function verifyArtifact(storage: ArtifactStorage, version: SourceVersionRecord): Promise<boolean> {
  try {
    const stream = await storage.get({
      tenantId: version.tenant_id, key: version.storage_key, contentType: version.content_type,
      size: version.byte_size, sha256: version.sha256,
    });
    const reader = stream.getReader();
    const digest = createHash('sha256');
    let size = 0;
    try {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        size += next.value.byteLength;
        if (size > version.byte_size) {
          await reader.cancel();
          return false;
        }
        digest.update(next.value);
      }
      return size === version.byte_size && digest.digest('hex') === version.sha256;
    } finally {
      reader.releaseLock();
    }
  } catch {
    // Missing, unreadable, or corrupted originals can never be presented as verified.
    return false;
  }
}
