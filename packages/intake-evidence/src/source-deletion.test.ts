import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Pool } from 'pg';
import { AuditService } from '@doctest-forge/audit';
import { configureDatabase } from '@doctest-forge/database';
import { createDisposableDatabase, type DisposableDatabase } from '../../database/src/testing.js';
import { InMemoryArtifactStorage } from '@doctest-forge/platform';
import { SourceDeletionService, SourceLegalHoldError } from './source-deletion.js';
import { SourceNotFoundError } from './source-service.js';

const tenantId = '00000000-0000-4000-8000-000000000001';
const actorId = '00000000-0000-4000-8000-000000000002';
const workspaceId = '00000000-0000-4000-8000-000000000003';
const projectId = '00000000-0000-4000-8000-000000000004';
const sourceId = '00000000-0000-4000-8000-000000000005';
const versionId = '00000000-0000-4000-8000-000000000006';
const sha256 = 'a'.repeat(64);
let db: DisposableDatabase;
let appPool: Pool;

beforeAll(async () => {
  db = await createDisposableDatabase();
  appPool = db.pool;
  configureDatabase(appPool);
  await appPool.query(`insert into tenants (id, slug, name) values ($1, 'tenant-one', 'Tenant')`, [tenantId]);
  await appPool.query(`insert into users (id, tenant_id, email, display_name) values ($1, $2, 'actor@example.test', 'Actor')`, [actorId, tenantId]);
  await appPool.query(`insert into workspaces (id, tenant_id, slug, name) values ($1, $2, 'workspace-one', 'Workspace')`, [workspaceId, tenantId]);
  await appPool.query(`insert into projects (id, tenant_id, workspace_id, name) values ($1, $2, $3, 'Project')`, [projectId, tenantId, workspaceId]);
});

afterAll(async () => { await db?.cleanup(); });

async function seedSource(legalHold = false) {
  await appPool.query(`delete from audit_events where tenant_id = $1 and target_id = $2 and action = 'source.deleted'`, [tenantId, sourceId]);
  await appPool.query(`insert into sources (id, tenant_id, project_id, file_name, content_type, sha256, byte_size, created_by, legal_hold)
    values ($1,$2,$3,'evidence.txt','text/plain',$4,4,$5,$6)`, [sourceId, tenantId, projectId, sha256, actorId, legalHold]);
  await appPool.query(`insert into source_versions (id, tenant_id, source_id, project_id, version, sha256, byte_size, content_type, storage_key, parser_id, parser_version)
    values ($1,$2,$3,$4,1,$5,4,'text/plain','tenants/one/source/1','text','1')`, [versionId, tenantId, sourceId, projectId, sha256]);
  await appPool.query(`insert into source_chunks (tenant_id, source_id, source_version_id, ordinal, text, sha256, byte_start, byte_end, char_start, char_end)
    values ($1,$2,$3,0,'text',$4,0,4,0,4)`, [tenantId, sourceId, versionId, sha256]);
  await appPool.query(`insert into ingestion_jobs (tenant_id, project_id, source_version_id) values ($1,$2,$3)`, [tenantId, projectId, versionId]);
  await appPool.query(`insert into evidence_links (tenant_id, source_version_id, kind, digest) values ($1,$2,'source-hash',$3)`, [tenantId, versionId, sha256]);
}

function service(storage = new InMemoryArtifactStorage()) {
  const audit = new AuditService({ runInTenant: async () => { throw new Error('append() is not expected'); } });
  return { storage, deletion: new SourceDeletionService({ storage, audit, requestId: 'deletion-test' }) };
}

const context = { tenantId, actorId };

describe('source deletion', () => {
  it('blocks a legal-held source without deleting data or appending a success audit', async () => {
    await seedSource(true);
    const { deletion } = service();

    await expect(deletion.delete(sourceId, context)).rejects.toBeInstanceOf(SourceLegalHoldError);

    const result = await appPool.query<{ count: string }>('select count(*) from sources where tenant_id = $1 and id = $2', [tenantId, sourceId]);
    expect(result.rows[0]?.count).toBe('1');
    const audits = await appPool.query<{ count: string }>(`select count(*) from audit_events where tenant_id = $1 and action = 'source.deleted'`, [tenantId]);
    expect(audits.rows[0]?.count).toBe('0');
    await appPool.query('delete from sources where tenant_id = $1 and id = $2', [tenantId, sourceId]);
  });

  it('deletes source-owned rows and records audit in the same transaction', async () => {
    await seedSource();
    const { storage, deletion } = service();
    const artifact = await storage.put({ tenantId, key: 'tenants/one/source/1', contentType: 'text/plain', body: new TextEncoder().encode('text') });

    await deletion.delete(sourceId, context);

    await expect(storage.get(artifact)).rejects.toThrow('artifact not found');
    for (const table of ['sources', 'source_versions', 'source_chunks', 'evidence_links', 'ingestion_jobs']) {
      const result = await appPool.query<{ count: string }>(`select count(*) from ${table} where tenant_id = $1`, [tenantId]);
      expect(result.rows[0]?.count, table).toBe('0');
    }
    const audits = await appPool.query<{ count: string }>(`select count(*) from audit_events where tenant_id = $1 and action = 'source.deleted'`, [tenantId]);
    expect(audits.rows[0]?.count).toBe('1');
  });

  it('keeps source metadata when deleting its artifact fails', async () => {
    await seedSource();
    const storage = new InMemoryArtifactStorage();
    const deleteArtifact = vi.spyOn(storage, 'delete').mockRejectedValueOnce(new Error('storage unavailable'));
    const { deletion } = service(storage);

    await expect(deletion.delete(sourceId, context)).rejects.toThrow('storage unavailable');

    const result = await appPool.query<{ count: string }>('select count(*) from sources where tenant_id = $1 and id = $2', [tenantId, sourceId]);
    expect(result.rows[0]?.count).toBe('1');
    const audits = await appPool.query<{ count: string }>(`select count(*) from audit_events where tenant_id = $1 and action = 'source.deleted'`, [tenantId]);
    expect(audits.rows[0]?.count).toBe('0');
    expect(deleteArtifact).toHaveBeenCalledOnce();
    await appPool.query('delete from sources where tenant_id = $1 and id = $2', [tenantId, sourceId]);
  });

  it('returns not-found on a repeated delete', async () => {
    await seedSource();
    const { deletion } = service();
    await deletion.delete(sourceId, context);

    await expect(deletion.delete(sourceId, context)).rejects.toBeInstanceOf(SourceNotFoundError);
  });
});
