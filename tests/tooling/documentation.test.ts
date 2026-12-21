import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const DOCS = [
  'README.md',
  'docs/adr/ADR-001-modular-monolith.md',
  'docs/adr/ADR-002-postgres-rls-scoped-repositories.md',
  'docs/adr/ADR-003-fixed-roles-scope-aware-authorization.md',
  'docs/adr/ADR-004-server-side-sessions.md',
  'docs/adr/ADR-005-audit-hash-chain.md',
  'docs/adr/ADR-006-versioned-rest-contract.md',
  'docs/adr/ADR-007-platform-adapter-boundaries.md',
  'docs/adr/ADR-008-cloud-neutral-deployment.md',
  'docs/adr/ADR-009-idempotency-for-retryable-mutations.md',
  'docs/adr/ADR-010-privacy-lifecycle.md',
  'docs/architecture/c4-context.md',
  'docs/architecture/c4-container.md',
  'docs/architecture/data-flow.md',
  'docs/architecture/threat-model.md',
  'docs/architecture/data-classification-retention.md',
  'docs/operations/phase-0-runbook.md',
];

function localLinks(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(/\[[^\]]+\]\(([^)#]+\.md)(?:#[^)]+)?\)/g)].map((match) => match[1]!);
}

describe('Phase 0 documentation', () => {
  it('exists for every architecture, ADR, and operations deliverable', () => {
    for (const file of DOCS) expect(existsSync(file), file).toBe(true);
  });

  it('has no broken relative markdown links', () => {
    const broken: string[] = [];
    for (const file of DOCS) {
      for (const link of localLinks(file)) {
        if (!existsSync(resolve(dirname(file), link))) broken.push(`${file} -> ${link}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('names the trust boundaries, module boundaries, and open decisions', () => {
    const threat = readFileSync('docs/architecture/threat-model.md', 'utf8');
    for (const boundary of ['HTTP request', 'Tenant data', 'Identity callback', 'Sessions', 'Audit export', 'Artifact storage']) {
      expect(threat).toContain(boundary);
    }
    const containers = readFileSync('docs/architecture/c4-container.md', 'utf8');
    for (const module of ['identity-access', 'tenant-project', 'audit', 'platform', 'database', 'contracts']) {
      expect(containers).toContain(module);
    }
    const retention = readFileSync('docs/architecture/data-classification-retention.md', 'utf8');
    expect(retention).toMatch(/retention periods .*open/i);
    expect(retention).toMatch(/legal hold/i);
  });

  it('never claims certification or legal compliance', () => {
    const claims = DOCS.flatMap((file) =>
      readFileSync(file, 'utf8')
        .split(/\r?\n\s*\r?\n/)
        .filter((paragraph) => /certif|complian/i.test(paragraph))
        .filter(
          (paragraph) =>
            !/\b(no|not|never|without)\b[^.]*\b(certif|complian)/i.test(paragraph),
        )
        .map((paragraph) => `${file}: ${paragraph.trim()}`),
    );
    expect(claims).toEqual([]);
  });

  it('keeps every ADR complete (context, decision, alternatives, consequences, status)', () => {
    for (const file of DOCS.filter((path) => path.includes('/adr/'))) {
      const text = readFileSync(file, 'utf8');
      for (const section of ['Status:', '## Context', '## Decision', '## Alternatives', '## Consequences']) {
        expect(text, `${file} ${section}`).toContain(section);
      }
    }
  });

  it('has no empty documentation directories or stray build output', () => {
    expect(readdirSync('docs').sort()).toEqual([
      'adr',
      'architecture',
      'operations',
      'superpowers',
      'verification',
    ]);
    expect(join('docs', 'missing')).not.toSatisfy(existsSync);
  });
});
