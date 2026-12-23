export interface ArtifactWrite {
  tenantId: string;
  key: string;
  contentType: string;
  body: Uint8Array;
}

export interface ArtifactRef {
  tenantId: string;
  key: string;
  contentType: string;
  size: number;
  sha256: string;
}

export interface ArtifactStorage {
  put(input: ArtifactWrite): Promise<ArtifactRef>;
  get(ref: ArtifactRef): Promise<ReadableStream<Uint8Array>>;
  delete(ref: Pick<ArtifactRef, 'tenantId' | 'key'>): Promise<void>;
}

export interface InMemoryArtifactStorageOptions {
  maxBytes?: number;
}

const KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,500}$/;

/**
 * S3-compatible adapter boundary for Phase 0. Object keys are tenant-prefixed
 * and reads require the same tenant, so a guessed key cannot cross tenants.
 */
export class InMemoryArtifactStorage implements ArtifactStorage {
  private readonly objects = new Map<string, { contentType: string; body: Uint8Array }>();
  private readonly maxBytes: number;

  constructor(options: InMemoryArtifactStorageOptions = {}) {
    this.maxBytes = options.maxBytes ?? 10 * 1024 * 1024;
  }

  async put(input: ArtifactWrite): Promise<ArtifactRef> {
    if (!input.tenantId) throw new Error('tenantId is required');
    if (!KEY_PATTERN.test(input.key) || input.key.includes('..')) {
      throw new Error('artifact key is malformed');
    }
    if (input.body.byteLength > this.maxBytes) throw new Error('artifact exceeds the size limit');
    const key = `${input.tenantId}/${input.key}`;
    const body = new Uint8Array(input.body);
    this.objects.set(key, { contentType: input.contentType, body });
    return {
      tenantId: input.tenantId,
      key: input.key,
      contentType: input.contentType,
      size: body.byteLength,
      sha256: await sha256Hex(body),
    };
  }

  async get(ref: ArtifactRef): Promise<ReadableStream<Uint8Array>> {
    const stored = this.objects.get(`${ref.tenantId}/${ref.key}`);
    if (!stored) throw new Error('artifact not found');
    if ((await sha256Hex(stored.body)) !== ref.sha256) {
      throw new Error('artifact integrity check failed');
    }
    return new ReadableStream({
      start(controller) {
        controller.enqueue(stored.body);
        controller.close();
      },
    });
  }

  async delete(ref: Pick<ArtifactRef, 'tenantId' | 'key'>): Promise<void> {
    this.objects.delete(`${ref.tenantId}/${ref.key}`);
  }
}

async function sha256Hex(body: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', body as unknown as ArrayBuffer);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
