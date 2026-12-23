import { describe, expect, it } from 'vitest';
import {
  CreateRequirementInputSchema,
  ListRequirementsQuerySchema,
  LinkRequirementEvidenceInputSchema,
  PutRequirementEvidenceBodySchema,
  RemoveRequirementEvidenceInputSchema,
  RequirementDetailSchema,
  RequirementEvidenceSchema,
  RequirementSchema,
  RequirementSummarySchema,
  UpdateRequirementInputSchema,
} from './requirements.js';

const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
const otherId = '6c9f2b2a-2df4-4dd7-8a54-2b72b5b3e265';
const now = '2026-12-20T00:00:00.000Z';
const smile = String.fromCodePoint(0x1f600);

const requirement = {
  id,
  tenantId: id,
  projectId: otherId,
  title: 'Title',
  description: 'Description',
  state: 'draft',
  version: 1,
  createdBy: id,
  updatedBy: id,
  createdAt: now,
  updatedAt: now,
};
const evidence = {
  requirementId: id,
  sourceId: id,
  sourceVersionId: otherId,
  chunkId: id,
  chunkSha256: 'a'.repeat(64),
  linkedBy: id,
  linkedAt: now,
};

describe('requirement contracts', () => {
  it('trims and bounds Unicode content', () => {
    expect(CreateRequirementInputSchema.parse({ title: '  T  ', description: '  D  ' })).toEqual({ title: 'T', description: 'D' });
    for (const title of ['a', 'a'.repeat(200), smile.repeat(200)]) {
      expect(CreateRequirementInputSchema.safeParse({ title, description: 'd' }).success).toBe(true);
    }
    for (const title of ['', ' '.repeat(4), 'a'.repeat(201), smile.repeat(201)]) {
      expect(CreateRequirementInputSchema.safeParse({ title, description: 'd' }).success).toBe(false);
    }
    for (const description of ['a', 'a'.repeat(10_000), smile.repeat(10_000)]) {
      expect(CreateRequirementInputSchema.safeParse({ title: 't', description }).success).toBe(true);
    }
    for (const description of ['', '  ', 'a'.repeat(10_001), smile.repeat(10_001)]) {
      expect(CreateRequirementInputSchema.safeParse({ title: 't', description }).success).toBe(false);
    }
  });

  it('rejects client-owned and unknown fields', () => {
    expect(CreateRequirementInputSchema.safeParse({ title: 't', description: 'd' }).success).toBe(true);
    expect(UpdateRequirementInputSchema.safeParse({ expectedVersion: 1, title: 't' }).success).toBe(true);
    expect(CreateRequirementInputSchema.safeParse({ title: 't', description: 'd', tenantId: id }).success).toBe(false);
    expect(CreateRequirementInputSchema.safeParse({ title: 't', description: 'd', unknown: true }).success).toBe(false);
    for (const field of [{ tenantId: id }, { unknown: true }]) {
      const result = UpdateRequirementInputSchema.safeParse({ expectedVersion: 1, title: 't', ...field });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.code).toBe('unrecognized_keys');
    }
    expect(LinkRequirementEvidenceInputSchema.safeParse({ expectedVersion: 1, chunkId: id, sourceId: id }).success).toBe(false);
    expect(PutRequirementEvidenceBodySchema.safeParse({ expectedVersion: 1, chunkId: id }).success).toBe(false);
    expect(RemoveRequirementEvidenceInputSchema.safeParse({ expectedVersion: 1, chunkId: id }).success).toBe(false);
    expect(ListRequirementsQuerySchema.safeParse({ state: 'draft', other: true }).success).toBe(false);
    expect(RequirementSchema.safeParse({ ...requirement, approvedBy: id }).success).toBe(false);
    expect(RequirementEvidenceSchema.safeParse({ ...evidence, verified: true }).success).toBe(false);
  });

  it('rejects empty patch and invalid versions', () => {
    expect(UpdateRequirementInputSchema.safeParse({ expectedVersion: 1 }).success).toBe(false);
    for (const expectedVersion of [0, -1, 1.5, undefined]) {
      expect(UpdateRequirementInputSchema.safeParse({ expectedVersion, title: 'valid' }).success).toBe(false);
      expect(LinkRequirementEvidenceInputSchema.safeParse({ expectedVersion, chunkId: id }).success).toBe(false);
      expect(PutRequirementEvidenceBodySchema.safeParse({ expectedVersion }).success).toBe(false);
      expect(RemoveRequirementEvidenceInputSchema.safeParse({ expectedVersion }).success).toBe(false);
    }
    expect(LinkRequirementEvidenceInputSchema.safeParse({ expectedVersion: 1, chunkId: 'not-a-uuid' }).success).toBe(false);
    expect(LinkRequirementEvidenceInputSchema.safeParse({ expectedVersion: 1 }).success).toBe(false);
    expect(LinkRequirementEvidenceInputSchema.safeParse({ chunkId: id }).success).toBe(false);
  });

  it('accepts only authoring states', () => {
    for (const state of ['draft', 'active', 'archived']) {
      expect(UpdateRequirementInputSchema.safeParse({ expectedVersion: 1, state }).success).toBe(true);
    }
    for (const state of ['approved', 'verified', 'pending', 'deleted']) {
      expect(UpdateRequirementInputSchema.safeParse({ expectedVersion: 1, state }).success).toBe(false);
    }
  });

  it('parses summaries and bounded detail citations', () => {
    expect(RequirementSummarySchema.parse({ ...requirement, evidenceState: 'unlinked' })).toEqual({ ...requirement, evidenceState: 'unlinked' });
    expect(RequirementDetailSchema.parse({ ...requirement, evidenceState: 'linked', evidence: [evidence] })).toEqual({ ...requirement, evidenceState: 'linked', evidence: [evidence] });
    expect(RequirementDetailSchema.safeParse({ ...requirement, evidenceState: 'linked', evidence: Array(100).fill(evidence) }).success).toBe(true);
    expect(RequirementDetailSchema.safeParse({ ...requirement, evidenceState: 'linked', evidence: Array(101).fill(evidence) }).success).toBe(false);
    expect(RequirementDetailSchema.safeParse({ ...requirement, evidenceState: 'verified', evidence: [] }).success).toBe(false);
    expect(RequirementSchema.safeParse({ ...requirement, id: 'invalid' }).success).toBe(false);
    const { id: omittedId, ...requirementWithoutId } = requirement;
    expect(omittedId).toBe(requirement.id);
    expect(RequirementSchema.safeParse(requirementWithoutId).success).toBe(false);
    expect(RequirementSchema.safeParse({ ...requirement, state: 'approved' }).success).toBe(false);
    expect(ListRequirementsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(ListRequirementsQuerySchema.parse({ page: 2, pageSize: 100, state: 'active' })).toEqual({ page: 2, pageSize: 100, state: 'active' });
    expect(ListRequirementsQuerySchema.safeParse({ page: 0 }).success).toBe(false);
    expect(ListRequirementsQuerySchema.safeParse({ pageSize: 101 }).success).toBe(false);
  });
});
