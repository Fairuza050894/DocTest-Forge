import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { z } from 'zod';
import {
  AuditEventInputSchema,
  AuditEventRecordSchema,
  AuditVerificationPageSchema,
  AuditVerificationResultSchema,
} from './audit.js';
import { ApiErrorSchema } from './errors.js';
import { HealthResponseSchema } from './health.js';
import { CurrentUserSchema } from './identity.js';
import { AuditEventIdSchema, ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';
import { ListPageQuerySchema, PageSchema, PaginationMetaSchema } from './pagination.js';
import {
  IngestionJobIdSchema,
  IngestionJobSchema,
  SourceChunkIdSchema,
  SourceChunkSchema,
  SourceIdSchema,
  SourceSchema,
  SourceVerificationSchema,
  SourceVersionIdSchema,
  UploadSourceRequestSchema,
  VerifySourceQuerySchema,
} from './intake.js';
import { CreateProjectInputSchema, ListProjectsQuerySchema, ProjectSchema } from './projects.js';
import {
  CreateRequirementInputSchema,
  ListRequirementsQuerySchema,
  LinkRequirementEvidenceInputSchema,
  PutRequirementEvidenceBodySchema,
  RemoveRequirementEvidenceInputSchema,
  RequirementDetailSchema,
  RequirementPageSchema,
  RequirementSummarySchema,
  UpdateRequirementInputSchema,
} from './requirements.js';
import {
  CreateDesignArtifactInputSchema,
  DesignArtifactDetailSchema,
  DesignArtifactIdSchema,
  DesignArtifactKindSchema,
  DesignArtifactPageSchema,
  DesignArtifactRequirementSchema,
  DesignArtifactSchema,
  DesignArtifactStateSchema,
  DesignArtifactSummarySchema,
  ListDesignArtifactsQuerySchema,
  ListRtmQuerySchema,
  PutTraceLinkBodySchema,
  RemoveTraceLinkInputSchema,
  RtmArtifactLinkSchema,
  RtmPageSchema,
  RtmRowSchema,
  TraceFreshnessSchema,
  TraceLinkInputSchema,
  TraceStateSchema,
  UpdateDesignArtifactInputSchema,
} from './traceability.js';
import {
  CompileDocPublicationInputSchema,
  CreateSecurityFindingInputSchema,
  DocPublicationIdSchema,
  DocPublicationLanguageSchema,
  DocPublicationPageSchema,
  DocPublicationSchema,
  DocPublicationStatusSchema,
  DocPublicationTypeSchema,
  ExecuteSecurityAssessmentInputSchema,
  ExecuteTestRunInputSchema,
  ProjectGovernanceSummarySchema,
  QualityGateSummarySchema,
  QualityGateVerdictSchema,
  RecordUatSignoffInputSchema,
  SecurityAssessmentIdSchema,
  SecurityAssessmentPageSchema,
  SecurityAssessmentSchema,
  SecurityFindingIdSchema,
  SecurityFindingPageSchema,
  SecurityFindingSchema,
  SecurityFindingStatusSchema,
  SecurityPostureSchema,
  SecurityProbeOutcomeSchema,
  SecurityProbeResultSchema,
  SecurityProfileSchema,
  SecuritySeveritySchema,
  TestCaseExecutionResultSchema,
  TestCaseOutcomeSchema,
  TestEnvironmentSchema,
  TestRunIdSchema,
  TestRunPageSchema,
  TestRunSchema,
  TestRunStatusSchema,
  UatDecisionSchema,
  UatSignoffIdSchema,
  UatSignoffPageSchema,
  UatSignoffSchema,
  UpdateDocPublicationInputSchema,
  UpdateSecurityFindingInputSchema,
  WorkspacePageSchema,
  WorkspaceSummarySchema,
} from './orchestration.js';
import {
  BrownfieldArtifactKindSchema,
  BrownfieldAuthModeSchema,
  BrownfieldDebtCategorySchema,
  BrownfieldDebtSeveritySchema,
  BrownfieldDebtSmellSchema,
  BrownfieldDiscoveryIdSchema,
  BrownfieldDiscoveryPageSchema,
  BrownfieldDiscoverySchema,
  BrownfieldDomElementSchema,
  BrownfieldDomTestabilitySchema,
  BrownfieldForensicsSchema,
  BrownfieldHandoverScorecardSchema,
  BrownfieldHandoverVerdictSchema,
  BrownfieldHeaderCheckSchema,
  BrownfieldHeaderStatusSchema,
  BrownfieldInferredReqSchema,
  BrownfieldInspectionModeSchema,
  BrownfieldQaScenarioSchema,
  BrownfieldRouteItemSchema,
  BrownfieldStatusSchema,
  CreateBrownfieldDiscoveryInputSchema,
  CreateQaJourneyInputSchema,
  CreateTelemetryIncidentInputSchema,
  CreateTenantInputSchema,
  EscalateQaJourneyInputSchema,
  EscalateQaJourneyResultSchema,
  ProjectMonitoringOverviewSchema,
  PromoteBrownfieldInputSchema,
  PromoteBrownfieldResultSchema,
  ProvisionedTenantSchema,
  QaAnomalyCategorySchema,
  QaAnomalyFindingSchema,
  QaAnomalySeveritySchema,
  QaBehaviorModeSchema,
  QaForensicsSummarySchema,
  QaJourneyIdSchema,
  QaJourneyPageSchema,
  QaJourneySchema,
  QaJourneyStatusSchema,
  QaLoadMetricsSummarySchema,
  QaLoadStagePointSchema,
  QaLocatorCandidateSchema,
  QaLocatorStatusSchema,
  QaLocatorStrategySchema,
  QaNetworkProfileSchema,
  QaPersonaProfileSchema,
  QaStepActionTypeSchema,
  QaStepStatusSchema,
  QaVisualStepSchema,
  TelemetryHealthStatusSchema,
  TelemetryIncidentIdSchema,
  AuthExplorationSummarySchema,
  ExplorationEngineKindSchema,
  ExploredPageGateResultSchema,
  ExploredPageRecordSchema,
  SandboxAuthConfigInputSchema,
  SandboxAuthStrategySchema,
  TelemetryIncidentSchema,
  TelemetryIncidentSeveritySchema,
  TelemetryIncidentStatusSchema,
  TelemetrySeriesPointSchema,
  TelemetryServiceIdSchema,
  TelemetryServiceSchema,
  TelemetryTierSchema,
  UpdateTelemetryIncidentInputSchema,
} from './enterprise-v2.js';

const document = parse(readFileSync(new URL('../openapi.yaml', import.meta.url), 'utf8')) as Record<string, unknown>;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const MAX_SAFE_INTEGER = 9007199254740991;

/** Resolves local component refs and drops emission-only noise so shapes compare semantically. */
function normalize(value: Json): Json {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    if (typeof value.$ref === 'string') {
      const segments = value.$ref.replace(/^#\//, '').split('/');
      let target: Json = document as unknown as Json;
      for (const segment of segments) target = (target as { [key: string]: Json })[segment];
      return normalize(target);
    }
    const result: { [key: string]: Json } = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === '$schema' || key === 'description') continue;
      if (key === 'maximum' && child === MAX_SAFE_INTEGER) continue;
      if ((key === 'required' || key === 'enum') && Array.isArray(child)) {
        result[key] = [...child].map(normalize).sort((a, b) => String(a).localeCompare(String(b)));
        continue;
      }
      result[key] = normalize(child);
    }
    return result;
  }
  return value;
}

function runtimeShape(schema: z.ZodType, io: 'input' | 'output' = 'input'): Json {
  return normalize(JSON.parse(JSON.stringify(z.toJSONSchema(schema, { io }))) as Json);
}

function openApiShape(name: string): Json {
  const components = document.components as { schemas: Record<string, Json> };
  return normalize(components.schemas[name]);
}

 type Operation = {
  parameters?: { name: string; in: string; required?: boolean; schema: Json }[];
  requestBody?: { required?: boolean; content: Record<string, { schema: Json }> };
  responses?: Record<string, { $ref?: string; content?: Record<string, { schema?: Json }> }>;
};

function operation(path: string, method: string): Operation {
  return ((document.paths as Record<string, Record<string, Operation>>)[path] ?? {})[method] ?? {};
}

function queryParameters(path: string, method: string): Record<string, Json> {
  return Object.fromEntries(
    (operation(path, method).parameters ?? [])
      .filter((parameter) => parameter.in === 'query')
      .map((parameter) => [parameter.name, normalize(parameter.schema)]),
  );
}

function responseSchema(path: string, method: string, status: string): Json {
  const response = operation(path, method).responses?.[status];
  if (response?.$ref) {
    const componentName = response.$ref.split('/').at(-1)!;
    const components = document.components as { responses: Record<string, { content?: Record<string, { schema?: Json }> }> };
    return normalize(components.responses[componentName]?.content?.['application/json']?.schema ?? null);
  }
  return normalize(response?.content?.['application/json']?.schema ?? null);
}

describe('OpenAPI 3.1 contract', () => {
  it('is an OpenAPI 3.1 document exposing every required path', () => {
    expect(document.openapi).toMatch(/^3\.1\./);
    expect(Object.keys(document.paths as object)).toEqual(
      expect.arrayContaining([
        '/api/v1/health',
        '/api/v1/ready',
        '/api/v1/me',
        '/api/v1/projects',
        '/api/v1/audit-events',
        '/api/v1/audit-events/verify',
        '/api/v1/projects/{projectId}/sources',
        '/api/v1/sources/{sourceId}',
        '/api/v1/sources/{sourceId}/chunks',
        '/api/v1/sources/{sourceId}/verify',
        '/api/v1/ingestion-jobs/{jobId}',
        '/api/v1/projects/{projectId}/requirements',
        '/api/v1/requirements/{requirementId}',
        '/api/v1/requirements/{requirementId}/evidence/{chunkId}',
        '/api/v1/projects/{projectId}/design-artifacts',
        '/api/v1/design-artifacts/{artifactId}',
        '/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}',
        '/api/v1/projects/{projectId}/rtm',
        '/api/v1/workspaces',
        '/api/v1/projects/{projectId}/governance-summary',
        '/api/v1/projects/{projectId}/test-runs',
        '/api/v1/projects/{projectId}/uat-signoffs',
        '/api/v1/projects/{projectId}/documentation-publications',
        '/api/v1/documentation-publications/{publicationId}',
        '/api/v1/projects/{projectId}/security-assessments',
        '/api/v1/projects/{projectId}/security-findings',
        '/api/v1/security-findings/{findingId}',
        '/api/v1/tenants',
        '/api/v1/projects/{projectId}/qa-journeys',
        '/api/v1/projects/{projectId}/brownfield-discoveries',
        '/api/v1/brownfield-discoveries/{discoveryId}/promote',
        '/api/v1/projects/{projectId}/monitoring',
        '/api/v1/projects/{projectId}/monitoring/incidents',
        '/api/v1/monitoring/incidents/{incidentId}',
        '/api/v1/documentation-publications/{publicationId}/pdf',
        '/api/v1/projects/{projectId}/executive-report.pdf',
        '/api/v1/qa-journeys/{journeyId}/escalate',
        '/api/v1/brownfield-discoveries/{discoveryId}/forensic-dossier.pdf',
      ]),
    );
  });

  it.each([
    ['TenantId', TenantIdSchema],
    ['WorkspaceId', WorkspaceIdSchema],
    ['ProjectId', ProjectIdSchema],
    ['UserId', UserIdSchema],
    ['AuditEventId', AuditEventIdSchema],
    ['SourceId', SourceIdSchema],
    ['SourceVersionId', SourceVersionIdSchema],
    ['SourceChunkId', SourceChunkIdSchema],
    ['IngestionJobId', IngestionJobIdSchema],
    ['UploadSourceRequest', UploadSourceRequestSchema],
    ['Source', SourceSchema],
    ['SourceChunk', SourceChunkSchema],
    ['IngestionJob', IngestionJobSchema],
    ['SourceVerification', SourceVerificationSchema],
    ['ApiError', ApiErrorSchema],
    ['PaginationMeta', PaginationMetaSchema],
    ['CurrentUser', CurrentUserSchema],
    ['CreateProjectInput', CreateProjectInputSchema],
    ['Project', ProjectSchema],
    ['ProjectPage', PageSchema(ProjectSchema)],
    ['AuditEventPage', PageSchema(AuditEventRecordSchema)],
    ['AuditEventInput', AuditEventInputSchema],
    ['AuditEventRecord', AuditEventRecordSchema],
    ['AuditVerificationResult', AuditVerificationResultSchema],
    ['AuditVerificationPage', AuditVerificationPageSchema],
    ['HealthResponse', HealthResponseSchema],
    ['RequirementSummary', RequirementSummarySchema],
    ['RequirementDetail', RequirementDetailSchema],
    ['RequirementPage', RequirementPageSchema],
    ['CreateRequirementInput', CreateRequirementInputSchema],
    ['UpdateRequirementInput', UpdateRequirementInputSchema],
    ['LinkRequirementEvidenceInput', LinkRequirementEvidenceInputSchema],
    ['PutRequirementEvidenceBody', PutRequirementEvidenceBodySchema],
    ['RemoveRequirementEvidenceInput', RemoveRequirementEvidenceInputSchema],
    ['DesignArtifactId', DesignArtifactIdSchema],
    ['DesignArtifactKind', DesignArtifactKindSchema],
    ['DesignArtifactState', DesignArtifactStateSchema],
    ['TraceState', TraceStateSchema],
    ['TraceFreshness', TraceFreshnessSchema],
    ['DesignArtifact', DesignArtifactSchema],
    ['CreateDesignArtifactInput', CreateDesignArtifactInputSchema],
    ['UpdateDesignArtifactInput', UpdateDesignArtifactInputSchema],
    ['TraceLinkInput', TraceLinkInputSchema],
    ['PutTraceLinkBody', PutTraceLinkBodySchema],
    ['RemoveTraceLinkInput', RemoveTraceLinkInputSchema],
    ['DesignArtifactRequirement', DesignArtifactRequirementSchema],
    ['DesignArtifactSummary', DesignArtifactSummarySchema],
    ['DesignArtifactDetail', DesignArtifactDetailSchema],
    ['DesignArtifactPage', DesignArtifactPageSchema],
    ['RtmArtifactLink', RtmArtifactLinkSchema],
    ['RtmRow', RtmRowSchema],
    ['RtmPage', RtmPageSchema],
    ['TestRunId', TestRunIdSchema],
    ['UatSignoffId', UatSignoffIdSchema],
    ['TestEnvironment', TestEnvironmentSchema],
    ['TestRunStatus', TestRunStatusSchema],
    ['QualityGateVerdict', QualityGateVerdictSchema],
    ['TestCaseOutcome', TestCaseOutcomeSchema],
    ['TestCaseExecutionResult', TestCaseExecutionResultSchema],
    ['QualityGateSummary', QualityGateSummarySchema],
    ['ExecuteTestRunInput', ExecuteTestRunInputSchema],
    ['TestRun', TestRunSchema],
    ['TestRunPage', TestRunPageSchema],
    ['UatDecision', UatDecisionSchema],
    ['RecordUatSignoffInput', RecordUatSignoffInputSchema],
    ['UatSignoff', UatSignoffSchema],
    ['UatSignoffPage', UatSignoffPageSchema],
    ['WorkspaceSummary', WorkspaceSummarySchema],
    ['WorkspacePage', WorkspacePageSchema],
    ['ProjectGovernanceSummary', ProjectGovernanceSummarySchema],
    ['DocPublicationId', DocPublicationIdSchema],
    ['DocPublicationType', DocPublicationTypeSchema],
    ['DocPublicationStatus', DocPublicationStatusSchema],
    ['DocPublicationLanguage', DocPublicationLanguageSchema],
    ['CompileDocPublicationInput', CompileDocPublicationInputSchema],
    ['UpdateDocPublicationInput', UpdateDocPublicationInputSchema],
    ['DocPublication', DocPublicationSchema],
    ['DocPublicationPage', DocPublicationPageSchema],
    ['SecurityAssessmentId', SecurityAssessmentIdSchema],
    ['SecurityFindingId', SecurityFindingIdSchema],
    ['SecurityProfile', SecurityProfileSchema],
    ['SecurityPosture', SecurityPostureSchema],
    ['SecurityProbeOutcome', SecurityProbeOutcomeSchema],
    ['SecurityProbeResult', SecurityProbeResultSchema],
    ['ExecuteSecurityAssessmentInput', ExecuteSecurityAssessmentInputSchema],
    ['SecurityAssessment', SecurityAssessmentSchema],
    ['SecurityAssessmentPage', SecurityAssessmentPageSchema],
    ['SecuritySeverity', SecuritySeveritySchema],
    ['SecurityFindingStatus', SecurityFindingStatusSchema],
    ['CreateSecurityFindingInput', CreateSecurityFindingInputSchema],
    ['UpdateSecurityFindingInput', UpdateSecurityFindingInputSchema],
    ['SecurityFinding', SecurityFindingSchema],
    ['SecurityFindingPage', SecurityFindingPageSchema],
    ['QaJourneyId', QaJourneyIdSchema],
    ['BrownfieldDiscoveryId', BrownfieldDiscoveryIdSchema],
    ['TelemetryServiceId', TelemetryServiceIdSchema],
    ['TelemetryIncidentId', TelemetryIncidentIdSchema],
    ['CreateTenantInput', CreateTenantInputSchema],
    ['ProvisionedTenant', ProvisionedTenantSchema],
    ['QaNetworkProfile', QaNetworkProfileSchema],
    ['QaJourneyStatus', QaJourneyStatusSchema],
    ['QaStepStatus', QaStepStatusSchema],
    ['QaStepActionType', QaStepActionTypeSchema],
    ['QaPersonaProfile', QaPersonaProfileSchema],
    ['QaVisualStep', QaVisualStepSchema],
    ['CreateQaJourneyInput', CreateQaJourneyInputSchema],
    ['QaJourney', QaJourneySchema],
    ['QaJourneyPage', QaJourneyPageSchema],
    ['BrownfieldAuthMode', BrownfieldAuthModeSchema],
    ['BrownfieldInspectionMode', BrownfieldInspectionModeSchema],
    ['BrownfieldStatus', BrownfieldStatusSchema],
    ['BrownfieldHeaderStatus', BrownfieldHeaderStatusSchema],
    ['BrownfieldRouteItem', BrownfieldRouteItemSchema],
    ['BrownfieldInferredReq', BrownfieldInferredReqSchema],
    ['BrownfieldHeaderCheck', BrownfieldHeaderCheckSchema],
    ['BrownfieldQaScenario', BrownfieldQaScenarioSchema],
    ['CreateBrownfieldDiscoveryInput', CreateBrownfieldDiscoveryInputSchema],
    ['PromoteBrownfieldInput', PromoteBrownfieldInputSchema],
    ['PromoteBrownfieldResult', PromoteBrownfieldResultSchema],
    ['BrownfieldDiscovery', BrownfieldDiscoverySchema],
    ['BrownfieldDiscoveryPage', BrownfieldDiscoveryPageSchema],
    ['TelemetryTier', TelemetryTierSchema],
    ['TelemetryHealthStatus', TelemetryHealthStatusSchema],
    ['TelemetrySeriesPoint', TelemetrySeriesPointSchema],
    ['TelemetryService', TelemetryServiceSchema],
    ['TelemetryIncidentSeverity', TelemetryIncidentSeveritySchema],
    ['TelemetryIncidentStatus', TelemetryIncidentStatusSchema],
    ['TelemetryIncident', TelemetryIncidentSchema],
    ['CreateTelemetryIncidentInput', CreateTelemetryIncidentInputSchema],
    ['UpdateTelemetryIncidentInput', UpdateTelemetryIncidentInputSchema],
    ['ProjectMonitoringOverview', ProjectMonitoringOverviewSchema],
    ['QaBehaviorMode', QaBehaviorModeSchema],
    ['QaLocatorStrategy', QaLocatorStrategySchema],
    ['QaLocatorStatus', QaLocatorStatusSchema],
    ['QaLocatorCandidate', QaLocatorCandidateSchema],
    ['QaAnomalyCategory', QaAnomalyCategorySchema],
    ['QaAnomalySeverity', QaAnomalySeveritySchema],
    ['QaAnomalyFinding', QaAnomalyFindingSchema],
    ['QaLoadStagePoint', QaLoadStagePointSchema],
    ['QaLoadMetricsSummary', QaLoadMetricsSummarySchema],
    ['QaForensicsSummary', QaForensicsSummarySchema],
    ['EscalateQaJourneyInput', EscalateQaJourneyInputSchema],
    ['EscalateQaJourneyResult', EscalateQaJourneyResultSchema],
    ['BrownfieldArtifactKind', BrownfieldArtifactKindSchema],
    ['BrownfieldHandoverVerdict', BrownfieldHandoverVerdictSchema],
    ['BrownfieldDebtCategory', BrownfieldDebtCategorySchema],
    ['BrownfieldDebtSeverity', BrownfieldDebtSeveritySchema],
    ['BrownfieldDebtSmell', BrownfieldDebtSmellSchema],
    ['BrownfieldDomTestability', BrownfieldDomTestabilitySchema],
    ['BrownfieldDomElement', BrownfieldDomElementSchema],
    ['BrownfieldHandoverScorecard', BrownfieldHandoverScorecardSchema],
    ['BrownfieldForensics', BrownfieldForensicsSchema],
    ['SandboxAuthStrategy', SandboxAuthStrategySchema],
    ['SandboxAuthConfigInput', SandboxAuthConfigInputSchema],
    ['ExplorationEngineKind', ExplorationEngineKindSchema],
    ['ExploredPageGateResult', ExploredPageGateResultSchema],
    ['ExploredPageRecord', ExploredPageRecordSchema],
    ['AuthExplorationSummary', AuthExplorationSummarySchema],
  ])('documents %s exactly as the runtime schema enforces it', (name, schema) => {
    expect(openApiShape(name)).toEqual(runtimeShape(schema));
  });

  it.each([
    ['/api/v1/projects', 'get', ListProjectsQuerySchema],
    ['/api/v1/audit-events', 'get', ListPageQuerySchema],
    ['/api/v1/audit-events/verify', 'get', ListPageQuerySchema],
    ['/api/v1/projects/{projectId}/sources', 'get', ListPageQuerySchema],
    ['/api/v1/sources/{sourceId}/chunks', 'get', ListPageQuerySchema],
    ['/api/v1/sources/{sourceId}/verify', 'get', VerifySourceQuerySchema],
    ['/api/v1/projects/{projectId}/requirements', 'get', ListRequirementsQuerySchema],
    ['/api/v1/projects/{projectId}/design-artifacts', 'get', ListDesignArtifactsQuerySchema],
    ['/api/v1/projects/{projectId}/rtm', 'get', ListRtmQuerySchema],
  ])('documents every runtime query parameter for %s %s', (path, method, schema) => {
    const { properties = {} } = runtimeShape(schema) as { properties?: Record<string, Json> };
    expect(queryParameters(path, method)).toEqual(properties);
  });

  it.each([
    ['/api/v1/health', 'get', '200', HealthResponseSchema],
    ['/api/v1/ready', 'get', '200', HealthResponseSchema],
    ['/api/v1/me', 'get', '200', CurrentUserSchema],
    ['/api/v1/projects', 'get', '200', PageSchema(ProjectSchema)],
    ['/api/v1/projects', 'post', '201', ProjectSchema],
    ['/api/v1/audit-events', 'get', '200', PageSchema(AuditEventRecordSchema)],
    ['/api/v1/audit-events/verify', 'get', '200', AuditVerificationPageSchema],
    ['/api/v1/projects/{projectId}/sources', 'get', '200', PageSchema(SourceSchema)],
    ['/api/v1/projects/{projectId}/sources', 'post', '201', SourceSchema],
    ['/api/v1/sources/{sourceId}', 'get', '200', SourceSchema],
    ['/api/v1/sources/{sourceId}/chunks', 'get', '200', PageSchema(SourceChunkSchema)],
    ['/api/v1/sources/{sourceId}/verify', 'get', '200', SourceVerificationSchema],
    ['/api/v1/ingestion-jobs/{jobId}', 'get', '200', IngestionJobSchema],
    ['/api/v1/projects/{projectId}/requirements', 'get', '200', RequirementPageSchema],
    ['/api/v1/projects/{projectId}/requirements', 'post', '201', RequirementDetailSchema],
    ['/api/v1/requirements/{requirementId}', 'get', '200', RequirementDetailSchema],
    ['/api/v1/requirements/{requirementId}', 'patch', '200', RequirementDetailSchema],
    ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put', '200', RequirementDetailSchema],
    ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'delete', '200', RequirementDetailSchema],
    ['/api/v1/projects/{projectId}/design-artifacts', 'get', '200', DesignArtifactPageSchema],
    ['/api/v1/projects/{projectId}/design-artifacts', 'post', '201', DesignArtifactDetailSchema],
    ['/api/v1/design-artifacts/{artifactId}', 'get', '200', DesignArtifactDetailSchema],
    ['/api/v1/design-artifacts/{artifactId}', 'patch', '200', DesignArtifactDetailSchema],
    ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put', '200', DesignArtifactDetailSchema],
    ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'delete', '200', DesignArtifactDetailSchema],
    ['/api/v1/projects/{projectId}/rtm', 'get', '200', RtmPageSchema],
    ['/api/v1/workspaces', 'get', '200', WorkspacePageSchema],
    ['/api/v1/projects/{projectId}/governance-summary', 'get', '200', ProjectGovernanceSummarySchema],
    ['/api/v1/projects/{projectId}/test-runs', 'get', '200', TestRunPageSchema],
    ['/api/v1/projects/{projectId}/test-runs', 'post', '201', TestRunSchema],
    ['/api/v1/projects/{projectId}/uat-signoffs', 'get', '200', UatSignoffPageSchema],
    ['/api/v1/projects/{projectId}/uat-signoffs', 'post', '201', UatSignoffSchema],
    ['/api/v1/projects/{projectId}/documentation-publications', 'get', '200', DocPublicationPageSchema],
    ['/api/v1/projects/{projectId}/documentation-publications', 'post', '201', DocPublicationSchema],
    ['/api/v1/documentation-publications/{publicationId}', 'patch', '200', DocPublicationSchema],
    ['/api/v1/projects/{projectId}/security-assessments', 'get', '200', SecurityAssessmentPageSchema],
    ['/api/v1/projects/{projectId}/security-assessments', 'post', '201', SecurityAssessmentSchema],
    ['/api/v1/projects/{projectId}/security-findings', 'get', '200', SecurityFindingPageSchema],
    ['/api/v1/projects/{projectId}/security-findings', 'post', '201', SecurityFindingSchema],
    ['/api/v1/security-findings/{findingId}', 'patch', '200', SecurityFindingSchema],
    ['/api/v1/tenants', 'post', '201', ProvisionedTenantSchema],
    ['/api/v1/projects/{projectId}/qa-journeys', 'get', '200', QaJourneyPageSchema],
    ['/api/v1/projects/{projectId}/qa-journeys', 'post', '201', QaJourneySchema],
    ['/api/v1/projects/{projectId}/brownfield-discoveries', 'get', '200', BrownfieldDiscoveryPageSchema],
    ['/api/v1/projects/{projectId}/brownfield-discoveries', 'post', '201', BrownfieldDiscoverySchema],
    ['/api/v1/brownfield-discoveries/{discoveryId}/promote', 'post', '200', PromoteBrownfieldResultSchema],
    ['/api/v1/projects/{projectId}/monitoring', 'get', '200', ProjectMonitoringOverviewSchema],
    ['/api/v1/projects/{projectId}/monitoring/incidents', 'post', '201', TelemetryIncidentSchema],
    ['/api/v1/monitoring/incidents/{incidentId}', 'patch', '200', TelemetryIncidentSchema],
    ['/api/v1/qa-journeys/{journeyId}/escalate', 'post', '200', EscalateQaJourneyResultSchema],
  ])('wires the %s %s %s response to the runtime schema', (path, method, status, schema) => {
    expect(responseSchema(path, method, status)).toEqual(runtimeShape(schema, 'output'));
  });

  it('wires the source upload request body to the runtime schema', () => {
    const body = operation('/api/v1/projects/{projectId}/sources', 'post').requestBody as {
      content: Record<string, { schema: Json }>;
    };
    expect(normalize(body.content['application/json'].schema)).toEqual(runtimeShape(UploadSourceRequestSchema));
  });

  it('wires requirement creation, patch, and evidence mutation request bodies to runtime schemas', () => {
    const requestBody = (path: string, method: string) =>
      normalize(operation(path, method).requestBody?.content?.['application/json']?.schema ?? null);
    expect(requestBody('/api/v1/projects/{projectId}/requirements', 'post')).toEqual(runtimeShape(CreateRequirementInputSchema));
    expect(requestBody('/api/v1/requirements/{requirementId}', 'patch')).toEqual(runtimeShape(UpdateRequirementInputSchema));
    expect(requestBody('/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put')).toEqual(runtimeShape(PutRequirementEvidenceBodySchema));
    expect(requestBody('/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put')).not.toEqual(runtimeShape(LinkRequirementEvidenceInputSchema));
    expect(queryParameters('/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'delete')).toEqual(
      (runtimeShape(RemoveRequirementEvidenceInputSchema) as { properties: Record<string, Json> }).properties,
    );
  });

  it('documents required idempotency and CSRF headers on requirement mutations', () => {
    const header = (path: string, method: string, name: string) =>
      operation(path, method).parameters?.find((parameter) => parameter.in === 'header' && parameter.name === name);
    expect(header('/api/v1/projects/{projectId}/requirements', 'post', 'Idempotency-Key')?.required).toBe(true);
    expect(operation('/api/v1/projects/{projectId}/requirements', 'post').requestBody?.required).toBe(true);
    expect(operation('/api/v1/requirements/{requirementId}', 'patch').requestBody?.required).toBe(true);
    expect(operation('/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put').requestBody?.required).toBe(true);
    expect(operation('/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'delete').parameters?.find((parameter) => parameter.in === 'query' && parameter.name === 'expectedVersion')?.required).toBe(true);
    for (const [path, method] of [
      ['/api/v1/projects/{projectId}/requirements', 'post'],
      ['/api/v1/requirements/{requirementId}', 'patch'],
      ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put'],
      ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'delete'],
    ]) {
      expect(header(path, method, 'X-CSRF-Token')?.required).toBe(true);
    }
  });

  it('documents all declared requirement error responses with the safe API error envelope', () => {
    for (const [path, method] of [
      ['/api/v1/projects/{projectId}/requirements', 'get'],
      ['/api/v1/projects/{projectId}/requirements', 'post'],
      ['/api/v1/requirements/{requirementId}', 'get'],
      ['/api/v1/requirements/{requirementId}', 'patch'],
      ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'put'],
      ['/api/v1/requirements/{requirementId}/evidence/{chunkId}', 'delete'],
    ]) {
      const responses = operation(path, method).responses ?? {};
      for (const status of Object.keys(responses)) {
        if (status.startsWith('2')) continue;
        expect(responseSchema(path, method, status), `${method.toUpperCase()} ${path} ${status}`).toEqual(runtimeShape(ApiErrorSchema, 'output'));
      }
    }
  });

  it('wires traceability create, patch, and link request bodies to runtime schemas', () => {
    const requestBody = (path: string, method: string) =>
      normalize(operation(path, method).requestBody?.content?.['application/json']?.schema ?? null);
    expect(requestBody('/api/v1/projects/{projectId}/design-artifacts', 'post')).toEqual(runtimeShape(CreateDesignArtifactInputSchema));
    expect(requestBody('/api/v1/design-artifacts/{artifactId}', 'patch')).toEqual(runtimeShape(UpdateDesignArtifactInputSchema));
    expect(requestBody('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put')).toEqual(runtimeShape(PutTraceLinkBodySchema));
    expect(requestBody('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put')).not.toEqual(runtimeShape(TraceLinkInputSchema));
    expect((runtimeShape(PutTraceLinkBodySchema) as { properties: Record<string, Json> }).properties).not.toHaveProperty('requirementId');
    expect(queryParameters('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'delete')).toEqual(
      (runtimeShape(RemoveTraceLinkInputSchema) as { properties: Record<string, Json> }).properties,
    );
  });

  it('documents required idempotency and CSRF headers on traceability mutations', () => {
    const header = (path: string, method: string, name: string) =>
      operation(path, method).parameters?.find((parameter) => parameter.in === 'header' && parameter.name === name);
    expect(header('/api/v1/projects/{projectId}/design-artifacts', 'post', 'Idempotency-Key')?.required).toBe(true);
    expect(operation('/api/v1/projects/{projectId}/design-artifacts', 'post').requestBody?.required).toBe(true);
    expect(operation('/api/v1/design-artifacts/{artifactId}', 'patch').requestBody?.required).toBe(true);
    expect(operation('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put').requestBody?.required).toBe(true);
    expect(operation('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'delete').parameters?.find((parameter) => parameter.in === 'query' && parameter.name === 'expectedVersion')?.required).toBe(true);
    for (const [path, method] of [
      ['/api/v1/projects/{projectId}/design-artifacts', 'post'],
      ['/api/v1/design-artifacts/{artifactId}', 'patch'],
      ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put'],
      ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'delete'],
    ]) {
      expect(header(path, method, 'X-CSRF-Token')?.required).toBe(true);
    }
  });

  it('documents all declared traceability error responses with the safe API error envelope', () => {
    for (const [path, method] of [
      ['/api/v1/projects/{projectId}/design-artifacts', 'get'],
      ['/api/v1/projects/{projectId}/design-artifacts', 'post'],
      ['/api/v1/design-artifacts/{artifactId}', 'get'],
      ['/api/v1/design-artifacts/{artifactId}', 'patch'],
      ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put'],
      ['/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'delete'],
      ['/api/v1/projects/{projectId}/rtm', 'get'],
    ]) {
      const responses = operation(path, method).responses ?? {};
      for (const status of Object.keys(responses)) {
        if (status.startsWith('2')) continue;
        expect(responseSchema(path, method, status), `${method.toUpperCase()} ${path} ${status}`).toEqual(runtimeShape(ApiErrorSchema, 'output'));
      }
    }
  });

  it('documents traceability semantics without implying proof or coverage', () => {
    const text = (path: string, method: string) => {
      const op = operation(path, method) as { summary?: string; description?: string };
      return `${op.summary ?? ''}\n${op.description ?? ''}`;
    };
    expect(text('/api/v1/projects/{projectId}/design-artifacts', 'post')).toMatch(/Idempotency-Key/);
    expect(text('/api/v1/projects/{projectId}/design-artifacts', 'post')).toMatch(/replay the original/);
    expect(text('/api/v1/design-artifacts/{artifactId}', 'patch')).toMatch(/no-op/);
    expect(text('/api/v1/design-artifacts/{artifactId}/requirements/{requirementId}', 'put')).toMatch(/never silently retarget/);
    expect(text('/api/v1/projects/{projectId}/rtm', 'get')).toMatch(/untraced/);
    expect(text('/api/v1/projects/{projectId}/rtm', 'get')).toMatch(/derived on read/);
    expect(text('/api/v1/projects/{projectId}/rtm', 'get')).toMatch(/does not prove satisfaction, verification or test coverage|does not assert requirement\s+evidence state/);
    for (const method of ['get', 'post']) {
      expect(text('/api/v1/projects/{projectId}/design-artifacts', method)).not.toMatch(/approved by/);
    }
  });

  it('wires the project creation request body to the runtime schema', () => {
    const body = operation('/api/v1/projects', 'post').requestBody as { content: Record<string, { schema: Json }> };
    expect(normalize(body.content['application/json'].schema)).toEqual(runtimeShape(CreateProjectInputSchema));
  });
});
