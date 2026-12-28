import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';
import { PageSchema } from './pagination.js';
import { DesignArtifactIdSchema } from './traceability.js';
import { RequirementIdSchema } from './requirements.js';

const uuid = z.uuid();
const sha256Hex = z.string().regex(/^[a-f0-9]{64}$/);

export const TestRunIdSchema = uuid.brand<'TestRunId'>();
export type TestRunId = z.infer<typeof TestRunIdSchema>;

export const UatSignoffIdSchema = uuid.brand<'UatSignoffId'>();
export type UatSignoffId = z.infer<typeof UatSignoffIdSchema>;

export const TestEnvironmentSchema = z.enum(['sandbox', 'staging', 'pre_prod_apac']);
export type TestEnvironment = z.infer<typeof TestEnvironmentSchema>;

export const TestRunStatusSchema = z.enum(['passed', 'failed', 'blocked']);
export type TestRunStatus = z.infer<typeof TestRunStatusSchema>;

export const QualityGateVerdictSchema = z.enum(['pass', 'attention', 'blocked']);
export type QualityGateVerdict = z.infer<typeof QualityGateVerdictSchema>;

export const TestCaseOutcomeSchema = z.enum(['passed', 'warning', 'blocked']);
export type TestCaseOutcome = z.infer<typeof TestCaseOutcomeSchema>;

export const TestCaseExecutionResultSchema = z.strictObject({
  artifactId: DesignArtifactIdSchema,
  title: z.string().min(1).max(200),
  artifactVersion: z.number().int().min(1),
  linkedRequirementCount: z.number().int().min(0),
  staleLinkCount: z.number().int().min(0),
  outcome: TestCaseOutcomeSchema,
  durationMs: z.number().int().min(0),
});
export type TestCaseExecutionResult = z.infer<typeof TestCaseExecutionResultSchema>;

export const QualityGateSummarySchema = z.strictObject({
  verdict: QualityGateVerdictSchema,
  evidenceCoveragePct: z.number().int().min(0).max(100),
  rtmCoveragePct: z.number().int().min(0).max(100),
  staleTraceCount: z.number().int().min(0),
  caseResults: z.array(TestCaseExecutionResultSchema).max(200),
});
export type QualityGateSummary = z.infer<typeof QualityGateSummarySchema>;

export const ExecuteTestRunInputSchema = z.strictObject({
  suiteName: z.string().trim().min(1).max(200),
  environment: TestEnvironmentSchema,
});
export type ExecuteTestRunInput = z.infer<typeof ExecuteTestRunInputSchema>;

export const TestRunSchema = z.strictObject({
  id: TestRunIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  suiteName: z.string().min(1).max(200),
  environment: TestEnvironmentSchema,
  status: TestRunStatusSchema,
  totalCases: z.number().int().min(0),
  passedCases: z.number().int().min(0),
  failedCases: z.number().int().min(0),
  blockedCases: z.number().int().min(0),
  evidenceDigest: sha256Hex,
  gateSummary: QualityGateSummarySchema,
  executedBy: UserIdSchema,
  executedAt: z.iso.datetime(),
});
export type TestRun = z.infer<typeof TestRunSchema>;

export const TestRunPageSchema = PageSchema(TestRunSchema);
export type TestRunPage = z.infer<typeof TestRunPageSchema>;

export const UatDecisionSchema = z.enum(['approved', 'changes_requested', 'rejected']);
export type UatDecision = z.infer<typeof UatDecisionSchema>;

export const RecordUatSignoffInputSchema = z.strictObject({
  testRunId: TestRunIdSchema,
  releaseTag: z.string().trim().min(1).max(80),
  decision: UatDecisionSchema,
  notes: z.string().trim().min(1).max(4000),
});
export type RecordUatSignoffInput = z.infer<typeof RecordUatSignoffInputSchema>;

export const UatSignoffSchema = z.strictObject({
  id: UatSignoffIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  testRunId: TestRunIdSchema,
  releaseTag: z.string().min(1).max(80),
  decision: UatDecisionSchema,
  notes: z.string().min(1).max(4000),
  evidenceSnapshotDigest: sha256Hex,
  decidedBy: UserIdSchema,
  decidedAt: z.iso.datetime(),
});
export type UatSignoff = z.infer<typeof UatSignoffSchema>;

export const UatSignoffPageSchema = PageSchema(UatSignoffSchema);
export type UatSignoffPage = z.infer<typeof UatSignoffPageSchema>;

export const WorkspaceSummarySchema = z.strictObject({
  id: WorkspaceIdSchema,
  tenantId: TenantIdSchema,
  slug: z.string().min(1).max(63),
  name: z.string().min(1).max(120),
});
export type WorkspaceSummary = z.infer<typeof WorkspaceSummarySchema>;

export const WorkspacePageSchema = PageSchema(WorkspaceSummarySchema);
export type WorkspacePage = z.infer<typeof WorkspacePageSchema>;

export const DocPublicationIdSchema = uuid.brand<'DocPublicationId'>();
export type DocPublicationId = z.infer<typeof DocPublicationIdSchema>;

export const DocPublicationTypeSchema = z.enum([
  'srs_dossier',
  'api_arch_handbook',
  'operations_runbook',
  'release_manual',
]);
export type DocPublicationType = z.infer<typeof DocPublicationTypeSchema>;

export const DocPublicationStatusSchema = z.enum(['draft', 'published', 'superseded']);
export type DocPublicationStatus = z.infer<typeof DocPublicationStatusSchema>;

export const DocPublicationLanguageSchema = z.enum(['en', 'id', 'bilingual']);
export type DocPublicationLanguage = z.infer<typeof DocPublicationLanguageSchema>;

export const CompileDocPublicationInputSchema = z.strictObject({
  docType: DocPublicationTypeSchema,
  title: z.string().trim().min(1).max(200),
  language: DocPublicationLanguageSchema,
  executivePreface: z.string().trim().max(2000).optional(),
});
export type CompileDocPublicationInput = z.infer<typeof CompileDocPublicationInputSchema>;

export const UpdateDocPublicationInputSchema = z.strictObject({
  status: DocPublicationStatusSchema,
});
export type UpdateDocPublicationInput = z.infer<typeof UpdateDocPublicationInputSchema>;

export const DocPublicationSchema = z.strictObject({
  id: DocPublicationIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  docType: DocPublicationTypeSchema,
  title: z.string().min(1).max(200),
  version: z.number().int().min(1),
  status: DocPublicationStatusSchema,
  language: DocPublicationLanguageSchema,
  compiledMarkdown: z.string().min(1).max(100000),
  sourceManifestSha256: sha256Hex,
  citationCount: z.number().int().min(0),
  inSync: z.boolean(),
  publishedBy: UserIdSchema,
  publishedAt: z.iso.datetime(),
});
export type DocPublication = z.infer<typeof DocPublicationSchema>;

export const DocPublicationPageSchema = PageSchema(DocPublicationSchema);
export type DocPublicationPage = z.infer<typeof DocPublicationPageSchema>;

export const SecurityAssessmentIdSchema = uuid.brand<'SecurityAssessmentId'>();
export type SecurityAssessmentId = z.infer<typeof SecurityAssessmentIdSchema>;

export const SecurityFindingIdSchema = uuid.brand<'SecurityFindingId'>();
export type SecurityFindingId = z.infer<typeof SecurityFindingIdSchema>;

export const SecurityProfileSchema = z.enum([
  'owasp_asvs_l2',
  'multi_tenant_rls_isolation',
  'api_auth_csrf_idempotency',
  'mas_trm_ojk_financial',
]);
export type SecurityProfile = z.infer<typeof SecurityProfileSchema>;

export const SecurityPostureSchema = z.enum([
  'hardened',
  'remediation_required',
  'critical_exposure',
]);
export type SecurityPosture = z.infer<typeof SecurityPostureSchema>;

export const SecurityProbeOutcomeSchema = z.enum(['blocked_attack', 'attention', 'exposed']);
export type SecurityProbeOutcome = z.infer<typeof SecurityProbeOutcomeSchema>;

export const SecurityProbeResultSchema = z.strictObject({
  controlId: z.string().min(1).max(60),
  controlName: z.string().min(1).max(200),
  owaspRef: z.string().min(1).max(80),
  outcome: SecurityProbeOutcomeSchema,
  detail: z.string().min(1).max(400),
  strideCategory: z.string().min(1).max(60).optional(),
  cvssScore: z.number().min(0).max(10).optional(),
  remediationHint: z.string().min(1).max(240).optional(),
});
export type SecurityProbeResult = z.infer<typeof SecurityProbeResultSchema>;

export const ExecuteSecurityAssessmentInputSchema = z.strictObject({
  campaignName: z.string().trim().min(1).max(200),
  profile: SecurityProfileSchema,
  targetScope: z.string().trim().min(1).max(200),
});
export type ExecuteSecurityAssessmentInput = z.infer<typeof ExecuteSecurityAssessmentInputSchema>;

export const SecurityAssessmentSchema = z.strictObject({
  id: SecurityAssessmentIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  campaignName: z.string().min(1).max(200),
  profile: SecurityProfileSchema,
  targetScope: z.string().min(1).max(200),
  vectorsExecuted: z.number().int().min(0),
  vectorsBlocked: z.number().int().min(0),
  openFindingsCount: z.number().int().min(0),
  posture: SecurityPostureSchema,
  probeResults: z.array(SecurityProbeResultSchema).max(50),
  evidenceDigest: sha256Hex,
  assessedBy: UserIdSchema,
  assessedAt: z.iso.datetime(),
});
export type SecurityAssessment = z.infer<typeof SecurityAssessmentSchema>;

export const SecurityAssessmentPageSchema = PageSchema(SecurityAssessmentSchema);
export type SecurityAssessmentPage = z.infer<typeof SecurityAssessmentPageSchema>;

export const SecuritySeveritySchema = z.enum([
  'critical',
  'high',
  'medium',
  'low',
  'informational',
]);
export type SecuritySeverity = z.infer<typeof SecuritySeveritySchema>;

export const SecurityFindingStatusSchema = z.enum([
  'open',
  'remediated_pending_retest',
  'verified_closed',
  'accepted_risk',
]);
export type SecurityFindingStatus = z.infer<typeof SecurityFindingStatusSchema>;

export const CreateSecurityFindingInputSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  severity: SecuritySeveritySchema,
  owaspCategory: z.string().trim().min(1).max(120),
  cweId: z.string().trim().min(1).max(40),
  attackVector: z.string().trim().min(1).max(2000),
  remediationPlan: z.string().trim().min(1).max(2000),
  linkedRequirementId: RequirementIdSchema.optional(),
});
export type CreateSecurityFindingInput = z.infer<typeof CreateSecurityFindingInputSchema>;

export const UpdateSecurityFindingInputSchema = z.strictObject({
  status: SecurityFindingStatusSchema,
  remediationPlan: z.string().trim().min(1).max(2000).optional(),
});
export type UpdateSecurityFindingInput = z.infer<typeof UpdateSecurityFindingInputSchema>;

export const SecurityFindingSchema = z.strictObject({
  id: SecurityFindingIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  code: z.string().min(1).max(40),
  title: z.string().min(1).max(200),
  severity: SecuritySeveritySchema,
  owaspCategory: z.string().min(1).max(120),
  cweId: z.string().min(1).max(40),
  status: SecurityFindingStatusSchema,
  attackVector: z.string().min(1).max(2000),
  remediationPlan: z.string().min(1).max(2000),
  linkedRequirementId: RequirementIdSchema.nullable(),
  reportedBy: UserIdSchema,
  updatedBy: UserIdSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SecurityFinding = z.infer<typeof SecurityFindingSchema>;

export const SecurityFindingPageSchema = PageSchema(SecurityFindingSchema);
export type SecurityFindingPage = z.infer<typeof SecurityFindingPageSchema>;

export const ProjectGovernanceSummarySchema = z.strictObject({
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  sourcesTotal: z.number().int().min(0),
  sourcesReady: z.number().int().min(0),
  sourcesLegalHold: z.number().int().min(0),
  chunksTotal: z.number().int().min(0),
  requirements: z.strictObject({
    total: z.number().int().min(0),
    byState: z.strictObject({
      draft: z.number().int().min(0),
      active: z.number().int().min(0),
      archived: z.number().int().min(0),
    }),
    byEvidenceState: z.strictObject({
      linked: z.number().int().min(0),
      unlinked: z.number().int().min(0),
      unavailable: z.number().int().min(0),
    }),
  }),
  designArtifacts: z.strictObject({
    total: z.number().int().min(0),
    byKind: z.strictObject({
      architecture: z.number().int().min(0),
      flow: z.number().int().min(0),
      erd_ddl: z.number().int().min(0),
      api_draft: z.number().int().min(0),
      test_strategy: z.number().int().min(0),
      test_scenario: z.number().int().min(0),
      test_case: z.number().int().min(0),
    }),
  }),
  rtm: z.strictObject({
    total: z.number().int().min(0),
    traced: z.number().int().min(0),
    stale: z.number().int().min(0),
    untraced: z.number().int().min(0),
  }),
  documentation: z.strictObject({
    total: z.number().int().min(0),
    published: z.number().int().min(0),
    inSync: z.number().int().min(0),
  }),
  security: z.strictObject({
    assessmentsTotal: z.number().int().min(0),
    openCriticalHigh: z.number().int().min(0),
    openTotal: z.number().int().min(0),
    verifiedClosed: z.number().int().min(0),
    posture: SecurityPostureSchema,
  }),
  latestTestRun: TestRunSchema.nullable(),
  latestUatSignoff: UatSignoffSchema.nullable(),
});
export type ProjectGovernanceSummary = z.infer<typeof ProjectGovernanceSummarySchema>;
