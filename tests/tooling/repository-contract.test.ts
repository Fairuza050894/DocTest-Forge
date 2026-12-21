import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const rootPackage = JSON.parse(readFileSync('package.json', 'utf8')) as {
  scripts?: Record<string, string>;
};

const exampleEnv = readFileSync('.env.example', 'utf8');
const tsconfig = JSON.parse(readFileSync('tsconfig.base.json', 'utf8')) as {
  compilerOptions?: { strict?: boolean };
};

describe('repository foundation', () => {
  it('provides all required workspace quality gates', () => {
    expect(rootPackage.scripts).toEqual(
      expect.objectContaining({
        lint: expect.any(String),
        typecheck: expect.any(String),
        test: expect.any(String),
        build: expect.any(String),
        'validate:contracts': expect.any(String),
      }),
    );
  });

  it('keeps environment examples placeholder-only', () => {
    const assignments = exampleEnv
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => line.match(/^(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(.*)$/)?.[1])
      .filter((value): value is string => value !== undefined);

    expect(assignments.length).toBeGreaterThan(0);
    for (const value of assignments) {
      expect(value).toMatch(/^<[^<>]+>$/);
    }
  });

  it('enables strict TypeScript checks', () => {
    expect(tsconfig.compilerOptions?.strict).toBe(true);
  });
});
