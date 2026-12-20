import { describe, expect, it } from 'vitest';
import { CurrentUserSchema } from './identity.js';
import { CreateProjectInputSchema, ProjectSchema } from './projects.js';

describe('identity and project contracts', () => {
  it('rejects malformed identity data without converting roles or IDs', () => {
    const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
    expect(CurrentUserSchema.safeParse({ id, email: 'a@example.com', displayName: 'A', tenantId: id, roles: ['Project Owner'] }).success).toBe(true);
    expect(CurrentUserSchema.safeParse({ id, email: 'bad', displayName: 'A', tenantId: id, roles: [3] }).success).toBe(false);
  });
  it('validates project input and authorization-aware project output strictly', () => {
    const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
    expect(CreateProjectInputSchema.safeParse({ name: 'Project A', workspaceId: id }).success).toBe(true);
    expect(CreateProjectInputSchema.safeParse({ name: ' ', workspaceId: id }).success).toBe(false);
    expect(CreateProjectInputSchema.safeParse({ name: 'Project A', workspaceId: id, unexpected: 1 }).success).toBe(false);
    expect(ProjectSchema.safeParse({ id, tenantId: id, workspaceId: id, name: 'A', description: null, createdAt: '2026-12-20T00:00:00.000Z', updatedAt: '2026-12-20T00:00:00.000Z', permissions: ['project:read'] }).success).toBe(true);
    expect(ProjectSchema.safeParse({ id, tenantId: id, workspaceId: id, name: 'A', description: null, createdAt: '2026-12-20T00:00:00.000Z', updatedAt: '2026-12-20T00:00:00.000Z', permissions: ['read'] }).success).toBe(false);
    expect(ProjectSchema.safeParse({ id, tenantId: id, workspaceId: id, name: 'A', createdAt: 'yesterday', permissions: [] }).success).toBe(false);
  });
});
