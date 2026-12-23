import { describe, expect, it } from 'vitest';
import { InMemoryArtifactStorage } from './artifact-storage.js';

describe('InMemoryArtifactStorage.delete', () => {
  it('removes only the tenant-scoped object', async () => {
    const storage = new InMemoryArtifactStorage();
    const body = new TextEncoder().encode('artifact');
    const ref = await storage.put({ tenantId: 'tenant-a', key: 'source/1', contentType: 'text/plain', body });
    await storage.put({ tenantId: 'tenant-b', key: 'source/1', contentType: 'text/plain', body });

    await storage.delete(ref);

    await expect(storage.get(ref)).rejects.toThrow('artifact not found');
    await expect(storage.get({ ...ref, tenantId: 'tenant-b' })).resolves.toBeInstanceOf(ReadableStream);
  });
});
