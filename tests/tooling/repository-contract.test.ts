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
    expect(exampleEnv).toMatch(/<[^<>]+>/);
    expect(exampleEnv).not.toMatch(/(password|secret|token)\s*=\s*[^\s#<>]+/i);
  });

  it('enables strict TypeScript checks', () => {
    expect(tsconfig.compilerOptions?.strict).toBe(true);
  });
});
