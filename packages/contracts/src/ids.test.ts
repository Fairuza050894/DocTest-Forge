import { describe, expect, it } from 'vitest';
import {
  AuditEventIdSchema,
  ProjectIdSchema,
  TenantIdSchema,
  UserIdSchema,
  WorkspaceIdSchema,
} from './ids.js';

describe('branded ID schemas', () => {
  it('accepts UUID IDs and rejects malformed external values without coercion', () => {
    const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
    for (const schema of [TenantIdSchema, WorkspaceIdSchema, ProjectIdSchema, UserIdSchema, AuditEventIdSchema]) {
      expect(schema.parse(id)).toBe(id);
      expect(schema.safeParse(17).success).toBe(false);
      expect(schema.safeParse('not-an-id').success).toBe(false);
    }
  });
});
