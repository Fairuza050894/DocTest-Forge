import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const read = (path: string) => readFileSync(path, 'utf8');

const compose = parse(read('infra/compose/docker-compose.yml')) as {
  services: Record<string, Record<string, unknown>>;
};
const values = parse(read('infra/helm/doctest-forge/values.yaml')) as Record<string, unknown>;
const chart = parse(read('infra/helm/doctest-forge/Chart.yaml')) as Record<string, unknown>;
const ci = read('.github/workflows/ci.yml');

describe('development deployment manifests', () => {
  it('defines every Phase 0 Compose service with health checks', () => {
    expect(Object.keys(compose.services).sort()).toEqual(
      ['api', 'minio', 'postgres', 'redis', 'temporal', 'web', 'worker'].sort(),
    );
    for (const [name, service] of Object.entries(compose.services)) {
      if (name !== 'web' && name !== 'worker') {
        expect(service.healthcheck, `${name} healthcheck`).toBeTruthy();
      }
      expect(service.security_opt, `${name} security options`).toContain(
        'no-new-privileges:true',
      );
      expect(service.deploy, `${name} resource limits`).toMatchObject({
        resources: { limits: { cpus: expect.any(String), memory: expect.any(String) } },
      });
    }
    const api = compose.services.api!;
    expect(api.read_only).toBe(true);
    expect(api.tmpfs).toEqual(['/tmp']);
    expect(api.ports).toEqual(['127.0.0.1:3000:3000']);
  });

  it('uses environment references rather than committed credentials', () => {
    const text = read('infra/compose/docker-compose.yml');
    expect(text).toContain('${POSTGRES_PASSWORD:-doctest-development-only}');
    expect(text).toContain('development-only');
    const literalPasswords = text
      .split('\n')
      .filter((line) => /POSTGRES_PASSWORD:/.test(line))
      .filter((line) => !line.includes('${POSTGRES_PASSWORD'));
    expect(literalPasswords).toEqual([]);
  });

  it('exposes non-secret Helm values and secret references', () => {
    expect(chart).toMatchObject({ apiVersion: 'v2', name: 'doctest-forge', type: 'application' });
    expect(values).toMatchObject({
      images: { api: { repository: expect.any(String), tag: expect.any(String) } },
      resources: { api: { limits: { cpu: expect.any(String), memory: expect.any(String) } } },
      secrets: {
        applicationSecretName: expect.any(String),
        databaseSecretName: expect.any(String),
      },
      security: { runAsNonRoot: true, readOnlyRootFilesystem: true },
    });
    expect(JSON.stringify(values)).not.toMatch(/password|secretKey|accessKey/i);
  });

  it('renders least-privilege Helm templates from secret references', () => {
    const api = read('infra/helm/doctest-forge/templates/api-deployment.yaml');
    expect(api).toContain('runAsNonRoot');
    expect(api).toContain('readOnlyRootFilesystem');
    expect(api).toContain('drop:');
    expect(api).toContain('secretKeyRef');
    expect(api).toContain('databaseSecretName');
    expect(api).toMatch(/readinessProbe/);
    expect(api).toMatch(/livenessProbe/);
    expect(api).toMatch(/resources:/);
  });

  it('keeps CI fail-closed with frozen installs and security gates', () => {
    expect(ci).toContain('pnpm install --frozen-lockfile --ignore-scripts');
    for (const gate of ['pnpm lint', 'pnpm typecheck', 'pnpm validate:contracts', 'pnpm test', 'pnpm build']) {
      expect(ci).toContain(gate);
    }
    expect(ci).toContain('pnpm audit --audit-level=high');
    expect(ci).toContain('Secret scan');
    expect(ci).toContain('docker/build-push-action');
    expect(ci).toContain('contents: read');
  });
});
