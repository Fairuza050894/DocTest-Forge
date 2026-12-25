import { describe, expect, it } from 'vitest';
import {
  CreateDesignArtifactInputSchema,
  DesignArtifactDetailSchema,
  DesignArtifactPageSchema,
  DesignArtifactRequirementSchema,
  DesignArtifactSchema,
  DesignArtifactSummarySchema,
  ListDesignArtifactsQuerySchema,
  ListRtmQuerySchema,
  PutTraceLinkBodySchema,
  RemoveTraceLinkInputSchema,
  RtmRowSchema,
  TraceLinkInputSchema,
  UpdateDesignArtifactInputSchema,
} from './traceability.js';

const id = '5c9f2b2a-2df4-4dd7-8a54-2b72b5b3e264';
const otherId = '6c9f2b2a-2df4-4dd7-8a54-2b72b5b3e265';
const thirdId = '7c9f2b2a-2df4-4dd7-8a54-2b72b5b3e266';
const now = '2026-12-23T00:00:00.000Z';
const smile = String.fromCodePoint(0x1f600);

const artifact = {
  id,
  tenantId: id,
  projectId: otherId,
  kind: 'architecture',
  title: 'Architecture',
  body: 'Body text',
  state: 'draft',
  version: 1,
  createdBy: id,
  updatedBy: id,
  createdAt: now,
  updatedAt: now,
};
const link = {
  artifactId: id,
  requirementId: otherId,
  requirementTitle: 'Requirement',
  requirementState: 'draft',
  linkedRequirementVersion: 1,
  currentRequirementVersion: 1,
  freshness: 'current',
  linkedBy: thirdId,
  linkedAt: now,
};
const rtmArtifact = {
  artifactId: id,
  artifactKind: 'test_case',
  artifactTitle: 'Case',
  artifactState: 'active',
  artifactVersion: 2,
  linkedRequirementVersion: 1,
  freshness: 'current',
  linkedBy: thirdId,
  linkedAt: now,
};
const summary = {
  ...artifact,
  traceState: 'untraced',
  requirementLinkCount: 0,
};
const rtmRow = {
  requirementId: otherId,
  requirementTitle: 'Requirement',
  requirementState: 'active',
  requirementVersion: 3,
  traceState: 'stale',
  artifacts: [rtmArtifact],
};

describe('traceability contracts', () => {
  it('trims and bounds Unicode artifact content', () => {
    expect(
      CreateDesignArtifactInputSchema.parse({ kind: 'architecture', title: '  T  ', body: '  B  ' }),
    ).toEqual({ kind: 'architecture', title: 'T', body: 'B' });

    for (const title of ['a', 'a'.repeat(200), smile.repeat(200)]) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind: 'flow', title, body: 'b' }).success,
      ).toBe(true);
    }
    for (const title of ['', ' '.repeat(4), 'a'.repeat(201), smile.repeat(201)]) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind: 'flow', title, body: 'b' }).success,
      ).toBe(false);
    }
    for (const body of ['b', 'b'.repeat(20_000), smile.repeat(20_000)]) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind: 'flow', title: 't', body }).success,
      ).toBe(true);
    }
    for (const body of ['', '  ', 'b'.repeat(20_001), smile.repeat(20_001)]) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind: 'flow', title: 't', body }).success,
      ).toBe(false);
    }
  });

  it('accepts only the seven artifact kinds and three states', () => {
    const kinds = [
      'architecture',
      'flow',
      'erd_ddl',
      'api_draft',
      'test_strategy',
      'test_scenario',
      'test_case',
    ];
    for (const kind of kinds) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind, title: 't', body: 'b' }).success,
      ).toBe(true);
    }
    for (const kind of ['requirement', 'suite', 'ARCHITECTURE', '']) {
      expect(
        CreateDesignArtifactInputSchema.safeParse({ kind, title: 't', body: 'b' }).success,
      ).toBe(false);
    }
    for (const state of ['draft', 'active', 'archived']) {
      expect(
        UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, state }).success,
      ).toBe(true);
      expect(DesignArtifactSchema.safeParse({ ...artifact, state }).success).toBe(true);
    }
    for (const state of ['approved', 'verified', 'published', '']) {
      expect(
        UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, state }).success,
      ).toBe(false);
      expect(DesignArtifactSchema.safeParse({ ...artifact, state }).success).toBe(false);
    }
  });

  it('rejects client-owned and unknown fields', () => {
    expect(
      CreateDesignArtifactInputSchema.safeParse({ kind: 'flow', title: 't', body: 'b' }).success,
    ).toBe(true);
    expect(
      UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, title: 't' }).success,
    ).toBe(true);
    expect(
      TraceLinkInputSchema.safeParse({ expectedVersion: 1, requirementId: id }).success,
    ).toBe(true);
    expect(PutTraceLinkBodySchema.safeParse({ expectedVersion: 1 }).success).toBe(true);
    expect(RemoveTraceLinkInputSchema.safeParse({ expectedVersion: 1 }).success).toBe(true);

    for (const field of [
      { id },
      { tenantId: id },
      { projectId: id },
      { state: 'draft' },
      { version: 1 },
      { createdBy: id },
      { updatedBy: id },
      { createdAt: now },
      { updatedAt: now },
      { traceState: 'traced' },
      { requirementLinkCount: 0 },
      { approved: true },
      { coverage: 100 },
      { unknown: true },
    ]) {
      const result = CreateDesignArtifactInputSchema.safeParse({
        kind: 'flow',
        title: 't',
        body: 'b',
        ...field,
      });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.code).toBe('unrecognized_keys');
    }

    for (const field of [{ id }, { kind: 'flow' }, { unknown: true }]) {
      const result = UpdateDesignArtifactInputSchema.safeParse({
        expectedVersion: 1,
        title: 't',
        ...field,
      });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.code).toBe('unrecognized_keys');
    }
    for (const field of [{ expectedVersion: 1, requirementId: id, extra: true }]) {
      expect(TraceLinkInputSchema.safeParse(field).success).toBe(false);
    }
    expect(PutTraceLinkBodySchema.safeParse({ expectedVersion: 1, requirementId: id }).success).toBe(
      false,
    );
    expect(PutTraceLinkBodySchema.safeParse({ expectedVersion: 1, extra: true }).success).toBe(
      false,
    );
    expect(
      RemoveTraceLinkInputSchema.safeParse({ expectedVersion: 1, requirementId: id }).success,
    ).toBe(false);
    expect(ListDesignArtifactsQuerySchema.safeParse({ kind: 'flow', other: true }).success).toBe(
      false,
    );
    expect(ListRtmQuerySchema.safeParse({ kind: 'flow' }).success).toBe(false);
    expect(DesignArtifactSchema.safeParse({ ...artifact, approvedBy: id }).success).toBe(false);
    expect(
      DesignArtifactSchema.safeParse({ ...artifact, executionStatus: 'passed' }).success,
    ).toBe(false);
    expect(DesignArtifactRequirementSchema.safeParse({ ...link, satisfied: true }).success).toBe(
      false,
    );
    expect(RtmRowSchema.safeParse({ ...rtmRow, coveredByTests: true }).success).toBe(false);
  });

  it('rejects empty patch and invalid versions', () => {
    expect(UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1 }).success).toBe(false);
    expect(
      UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, title: 't' }).success,
    ).toBe(true);
    expect(
      UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, body: 'b' }).success,
    ).toBe(true);
    expect(
      UpdateDesignArtifactInputSchema.safeParse({ expectedVersion: 1, state: 'active' }).success,
    ).toBe(true);

    for (const expectedVersion of [0, -1, 1.5, undefined]) {
      expect(
        UpdateDesignArtifactInputSchema.safeParse({ expectedVersion, title: 't' }).success,
      ).toBe(false);
      expect(
        TraceLinkInputSchema.safeParse({ expectedVersion, requirementId: id }).success,
      ).toBe(false);
      expect(PutTraceLinkBodySchema.safeParse({ expectedVersion }).success).toBe(false);
      expect(RemoveTraceLinkInputSchema.safeParse({ expectedVersion }).success).toBe(false);
    }
    for (const requirementId of ['not-a-uuid', '', undefined]) {
      expect(
        TraceLinkInputSchema.safeParse({ expectedVersion: 1, requirementId }).success,
      ).toBe(false);
    }
  });

  it('parses bounded trace summaries, details and RTM rows', () => {
    expect(ListDesignArtifactsQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(ListRtmQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(ListDesignArtifactsQuerySchema.parse({ page: 2, pageSize: 100, kind: 'test_case', state: 'active' })).toEqual({
      page: 2,
      pageSize: 100,
      kind: 'test_case',
      state: 'active',
    });
    for (const query of [{ page: 0 }, { pageSize: 101 }, { page: 1.5 }, { page: '1' }]) {
      expect(ListDesignArtifactsQuerySchema.safeParse(query).success).toBe(false);
      expect(ListRtmQuerySchema.safeParse(query).success).toBe(false);
    }
    expect(ListDesignArtifactsQuerySchema.safeParse({ kind: 'unknown' }).success).toBe(false);
    expect(ListDesignArtifactsQuerySchema.safeParse({ state: 'approved' }).success).toBe(false);

    expect(DesignArtifactSummarySchema.parse(summary)).toEqual(summary);
    expect(DesignArtifactSummarySchema.safeParse({ ...summary, id: 'bad' }).success).toBe(false);
    expect(DesignArtifactSummarySchema.safeParse({ ...summary, traceState: 'covered' }).success).toBe(false);
    expect(DesignArtifactSummarySchema.safeParse({ ...summary, requirementLinkCount: -1 }).success).toBe(false);
    expect(DesignArtifactSummarySchema.safeParse({ ...summary, requirementLinkCount: 1.5 }).success).toBe(false);

    const detail = { ...summary, requirements: [link] };
    expect(DesignArtifactDetailSchema.parse(detail)).toEqual(detail);
    expect(DesignArtifactDetailSchema.safeParse({ ...detail, requirements: [] }).success).toBe(true);
    expect(
      DesignArtifactDetailSchema.safeParse({
        ...detail,
        requirements: Array.from({ length: 100 }, () => link),
      }).success,
    ).toBe(true);
    expect(
      DesignArtifactDetailSchema.safeParse({
        ...detail,
        requirements: Array.from({ length: 101 }, () => link),
      }).success,
    ).toBe(false);
    expect(DesignArtifactDetailSchema.safeParse({ ...detail, requirements: [{ ...link, freshness: 'unknown' }] }).success).toBe(false);

    expect(DesignArtifactRequirementSchema.parse(link)).toEqual(link);
    expect(DesignArtifactRequirementSchema.safeParse({ ...link, freshness: 'current' }).success).toBe(true);
    expect(DesignArtifactRequirementSchema.safeParse({ ...link, freshness: 'stale' }).success).toBe(true);
    expect(
      DesignArtifactRequirementSchema.safeParse({
        ...link,
        requirementId: 'not-a-uuid',
      }).success,
    ).toBe(false);

    expect(RtmRowSchema.parse(rtmRow)).toEqual(rtmRow);
    expect(RtmRowSchema.safeParse({ ...rtmRow, traceState: 'untraced' }).success).toBe(true);
    expect(RtmRowSchema.safeParse({ ...rtmRow, traceState: 'traced' }).success).toBe(true);
    expect(RtmRowSchema.safeParse({ ...rtmRow, traceState: 'covered' }).success).toBe(false);
    expect(
      RtmRowSchema.safeParse({
        ...rtmRow,
        artifacts: Array.from({ length: 100 }, () => rtmArtifact),
      }).success,
    ).toBe(true);
    expect(
      RtmRowSchema.safeParse({
        ...rtmRow,
        artifacts: Array.from({ length: 101 }, () => rtmArtifact),
      }).success,
    ).toBe(false);
    expect(RtmRowSchema.safeParse({ ...rtmRow, requirementVersion: 0 }).success).toBe(false);
    expect(RtmRowSchema.safeParse({ ...rtmRow, artifacts: [{ ...rtmArtifact, freshness: 'missing' }] }).success).toBe(false);

    expect(
      DesignArtifactPageSchema.parse({ data: [summary], pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 } }),
    ).toEqual({ data: [summary], pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 } });
  });
});
