import type { Project } from '../../../packages/contracts/src/index.js';

export interface ProjectFixture {
  name: string;
  description?: string;
}

export function projectFixture(
  created: Project,
  input: ProjectFixture,
): Project & { fixtureName: string } {
  return { ...created, fixtureName: input.name };
}
