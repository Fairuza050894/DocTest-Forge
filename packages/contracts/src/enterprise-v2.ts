import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';
import { PageSchema } from './pagination.js';
import { RequirementIdSchema } from './requirements.js';
import { DesignArtifactIdSchema } from './traceability.js';

const uuid = z.uuid();
const sha256Hex = z.string().regex(/^[a-f0-9]{64}$/);
const slugSchema = z.string().trim().regex(/^[a-z0-9](?:[a-z0-9-]{1,62})$/);

export const QaJourneyIdSchema = uuid.brand<'QaJourneyId'>();
export type QaJourneyId = z.infer<typeof QaJourneyIdSchema>;

export const BrownfieldDiscoveryIdSchema = uuid.brand<'BrownfieldDiscoveryId'>();
export type BrownfieldDiscoveryId = z.infer<typeof BrownfieldDiscoveryIdSchema>;

export const TelemetryServiceIdSchema = uuid.brand<'TelemetryServiceId'>();
export type TelemetryServiceId = z.infer<typeof TelemetryServiceIdSchema>;

export const TelemetryIncidentIdSchema = uuid.brand<'TelemetryIncidentId'>();
export type TelemetryIncidentId = z.infer<typeof TelemetryIncidentIdSchema>;

export const CreateTenantInputSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  region: z.string().trim().min(2).max(60),
  industry: z.string().trim().min(2).max(80),
  initialWorkspaceName: z.string().trim().min(2).max(120),
  initialProjectName: z.string().trim().min(2).max(120),
});
export type CreateTenantInput = z.infer<typeof CreateTenantInputSchema>;

export const ProvisionedTenantSchema = z.strictObject({
  tenantId: TenantIdSchema,
  slug: z.string().min(1).max(63),
  name: z.string().min(1).max(120),
  region: z.string().min(1).max(60),
  industry: z.string().min(1).max(80),
  workspaceId: WorkspaceIdSchema,
  projectId: ProjectIdSchema,
  adminEmail: z.string().min(3).max(200),
  personasProvisioned: z.number().int().min(1),
  createdAt: z.iso.datetime(),
});
export type ProvisionedTenant = z.infer<typeof ProvisionedTenantSchema>;

export const QaNetworkProfileSchema = z.enum(['fiber_apac', 'corp_vpn', 'mobile_4g_id']);
export type QaNetworkProfile = z.infer<typeof QaNetworkProfileSchema>;

export const QaJourneyStatusSchema = z.enum(['passed', 'healed_passed', 'failed']);
export type QaJourneyStatus = z.infer<typeof QaJourneyStatusSchema>;

export const QaStepStatusSchema = z.enum(['passed', 'healed', 'failed']);
export type QaStepStatus = z.infer<typeof QaStepStatusSchema>;

export const QaStepActionTypeSchema = z.enum([
  'navigate',
  'hover',
  'click',
  'type_human',
  'wait_dwell',
  'assert_visual',
  'double_click_race',
  'keyboard_tab',
  'paste_boundary',
  'back_nav_probe',
  'network_throttle',
  'api_assert',
  'load_ramp',
]);
export type QaStepActionType = z.infer<typeof QaStepActionTypeSchema>;

export const QaBehaviorModeSchema = z.enum([
  'smoke_regression',
  'standard_journey',
  'api_contract',
  'load_performance',
  'adversarial_monkey',
  'accessibility_keyboard',
  'slow_network_chaos',
  'exploratory_crawler',
]);
export type QaBehaviorMode = z.infer<typeof QaBehaviorModeSchema>;

export const QaLocatorStrategySchema = z.enum([
  'aria_role',
  'label_text',
  'test_id',
  'css_xpath',
]);
export type QaLocatorStrategy = z.infer<typeof QaLocatorStrategySchema>;

export const QaLocatorStatusSchema = z.enum([
  'selected',
  'fallback_ready',
  'missing_in_dom',
  'brittle_broken',
]);
export type QaLocatorStatus = z.infer<typeof QaLocatorStatusSchema>;

export const QaLocatorCandidateSchema = z.strictObject({
  strategy: QaLocatorStrategySchema,
  expression: z.string().min(1).max(240),
  confidencePct: z.number().min(0).max(100),
  status: QaLocatorStatusSchema,
});
export type QaLocatorCandidate = z.infer<typeof QaLocatorCandidateSchema>;

export const QaAnomalyCategorySchema = z.enum([
  'race_condition',
  'missing_idempotency',
  'unhandled_exception',
  'a11y_violation',
  'brittle_dom',
  'silent_200_error',
  'slo_latency_breach',
  'api_contract_drift',
]);
export type QaAnomalyCategory = z.infer<typeof QaAnomalyCategorySchema>;

export const QaAnomalySeveritySchema = z.enum(['critical', 'high', 'medium', 'low']);
export type QaAnomalySeverity = z.infer<typeof QaAnomalySeveritySchema>;

export const QaAnomalyFindingSchema = z.strictObject({
  code: z.string().min(1).max(40),
  severity: QaAnomalySeveritySchema,
  category: QaAnomalyCategorySchema,
  title: z.string().min(1).max(200),
  detail: z.string().min(1).max(600),
  remediation: z.string().min(1).max(400),
});
export type QaAnomalyFinding = z.infer<typeof QaAnomalyFindingSchema>;

export const SandboxAuthStrategySchema = z.enum([
  'none',
  'form_login',
  'cookie_header',
  'bearer_token',
  'workspace_env',
]);
export type SandboxAuthStrategy = z.infer<typeof SandboxAuthStrategySchema>;

export const SandboxAuthConfigInputSchema = z.strictObject({
  strategy: SandboxAuthStrategySchema,
  loginUrl: z.string().trim().min(1).max(500).optional(),
  loginAsRole: z.string().trim().min(1).max(100).optional(),
  username: z.string().trim().min(1).max(200).optional(),
  password: z.string().min(1).max(500).optional(),
  usernameSelector: z.string().trim().min(1).max(200).optional(),
  passwordSelector: z.string().trim().min(1).max(200).optional(),
  submitSelector: z.string().trim().min(1).max(200).optional(),
  preLoginClickSelector: z.string().trim().min(1).max(200).optional(),
  cookieHeader: z.string().trim().min(3).max(4000).optional(),
  bearerToken: z.string().trim().min(3).max(4000).optional(),
  enableReaExploration: z.boolean().optional(),
  maxPagesToExplore: z.number().int().min(1).max(60).optional(),
});
export type SandboxAuthConfigInput = z.infer<typeof SandboxAuthConfigInputSchema>;

export const ExplorationEngineKindSchema = z.enum([
  'cdp_chromium',
  'http_cookie_jar',
  'static_bundle',
]);
export type ExplorationEngineKind = z.infer<typeof ExplorationEngineKindSchema>;

export const ExploredPageGateResultSchema = z.enum([
  'public_rendered',
  'authenticated_rendered',
  'redirected_to_login',
  'forbidden_or_error',
  'captcha_halted',
]);
export type ExploredPageGateResult = z.infer<typeof ExploredPageGateResultSchema>;

export const ExploredPageRecordSchema = z.strictObject({
  path: z.string().min(1).max(240),
  finalPath: z.string().min(1).max(240),
  httpStatus: z.number().int().min(0).max(599),
  title: z.string().max(200),
  authGateResult: ExploredPageGateResultSchema,
  interactiveCount: z.number().int().min(0),
  formsCount: z.number().int().min(0),
  apiCallsObserved: z.number().int().min(0),
  consoleErrors: z.number().int().min(0),
  loadMs: z.number().int().min(0),
});
export type ExploredPageRecord = z.infer<typeof ExploredPageRecordSchema>;

export const AuthExplorationSummarySchema = z.strictObject({
  engine: ExplorationEngineKindSchema,
  strategy: SandboxAuthStrategySchema,
  loginAttempted: z.boolean(),
  authenticated: z.boolean(),
  authNote: z.string().min(1).max(300),
  pagesExploredCount: z.number().int().min(0),
  protectedRoutesVerifiedCount: z.number().int().min(0),
  authenticatedRoutesUnlockedCount: z.number().int().min(0),
  observedApiEndpointsCount: z.number().int().min(0),
  exploredPages: z.array(ExploredPageRecordSchema).max(80),
  reaStepsLog: z.array(z.string().min(1).max(260)).max(80).optional(),
});
export type AuthExplorationSummary = z.infer<typeof AuthExplorationSummarySchema>;

export const QaLoadStagePointSchema = z.strictObject({
  stageLabel: z.string().min(1).max(60),
  virtualUsers: z.number().int().min(1).max(10000),
  rps: z.number().min(0).max(100000),
  p50Ms: z.number().int().min(0).max(120000),
  p95Ms: z.number().int().min(0).max(120000),
  p99Ms: z.number().int().min(0).max(120000),
  errorRatePct: z.number().min(0).max(100),
});
export type QaLoadStagePoint = z.infer<typeof QaLoadStagePointSchema>;

export const QaLoadMetricsSummarySchema = z.strictObject({
  executionKind: z.enum(['measured_loopback_probe', 'modeled_slo_profile']),
  peakVirtualUsers: z.number().int().min(1).max(10000),
  totalRequests: z.number().int().min(1).max(10000000),
  peakRps: z.number().min(0).max(100000),
  avgRps: z.number().min(0).max(100000),
  p50Ms: z.number().int().min(0).max(120000),
  p95Ms: z.number().int().min(0).max(120000),
  p99Ms: z.number().int().min(0).max(120000),
  errorRatePct: z.number().min(0).max(100),
  sloTargetP95Ms: z.number().int().min(1).max(120000),
  sloPassed: z.boolean(),
  apdexScore: z.number().min(0).max(1),
  k6Script: z.string().min(1).max(20000),
  stages: z.array(QaLoadStagePointSchema).min(1).max(12),
});
export type QaLoadMetricsSummary = z.infer<typeof QaLoadMetricsSummarySchema>;

export const QaForensicsSummarySchema = z.strictObject({
  lcpMs: z.number().int().min(0),
  clsScore: z.number().min(0).max(10),
  inpMs: z.number().int().min(0),
  consoleErrorsCount: z.number().int().min(0),
  networkFailuresCount: z.number().int().min(0),
  a11yViolationsCount: z.number().int().min(0),
  domTestabilityScore: z.number().int().min(0).max(100),
  anomalies: z.array(QaAnomalyFindingSchema).max(20),
  exploration: AuthExplorationSummarySchema.optional(),
  loadMetrics: QaLoadMetricsSummarySchema.optional(),
});
export type QaForensicsSummary = z.infer<typeof QaForensicsSummarySchema>;

export const EscalateQaJourneyInputSchema = z.strictObject({
  createTestCaseArtifact: z.boolean(),
  createSecurityFinding: z.boolean(),
});
export type EscalateQaJourneyInput = z.infer<typeof EscalateQaJourneyInputSchema>;

export const EscalateQaJourneyResultSchema = z.strictObject({
  journeyId: QaJourneyIdSchema,
  testCaseArtifactId: DesignArtifactIdSchema.nullable(),
  securityFindingCode: z.string().min(1).max(40).nullable(),
});
export type EscalateQaJourneyResult = z.infer<typeof EscalateQaJourneyResultSchema>;

export const QaPersonaProfileSchema = z.strictObject({
  humanLabel: z.string().trim().min(1).max(100),
  typingWpm: z.number().int().min(20).max(120),
  dwellMsMin: z.number().int().min(100).max(5000),
  dwellMsMax: z.number().int().min(100).max(8000),
  viewport: z.string().trim().min(5).max(30),
  locale: z.enum(['en-SG', 'id-ID', 'en-US']),
  mouseJitter: z.enum(['natural', 'focused', 'cautious']),
  networkProfile: QaNetworkProfileSchema,
});
export type QaPersonaProfile = z.infer<typeof QaPersonaProfileSchema>;

export const QaVisualStepSchema = z.strictObject({
  index: z.number().int().min(1).max(80),
  actionType: QaStepActionTypeSchema,
  targetLabel: z.string().min(1).max(160),
  semanticSelector: z.string().min(1).max(240),
  healedFromSelector: z.string().min(1).max(240).nullable(),
  confidencePct: z.number().min(0).max(100),
  humanWaitMs: z.number().int().min(0),
  durationMs: z.number().int().min(0),
  status: QaStepStatusSchema,
  assertionText: z.string().min(1).max(280),
  viewportNote: z.string().min(1).max(240),
  locatorCandidates: z.array(QaLocatorCandidateSchema).max(6).optional(),
  networkCall: z.string().min(1).max(240).optional(),
  consoleSignal: z.string().min(1).max(240).optional(),
  a11yNote: z.string().min(1).max(240).optional(),
});
export type QaVisualStep = z.infer<typeof QaVisualStepSchema>;

export const CreateQaJourneyInputSchema = z.strictObject({
  title: z.string().trim().min(2).max(200),
  targetUrl: z.string().trim().min(4).max(500),
  intentPrompt: z.string().trim().min(10).max(2000),
  personaProfile: QaPersonaProfileSchema,
  linkedRequirementId: RequirementIdSchema.optional(),
  behaviorMode: QaBehaviorModeSchema.optional(),
  observedDomSnippet: z.string().trim().max(12000).optional(),
  authConfig: SandboxAuthConfigInputSchema.optional(),
  enableDeepBrowserCrawl: z.boolean().optional(),
});
export type CreateQaJourneyInput = z.infer<typeof CreateQaJourneyInputSchema>;

export const QaJourneySchema = z.strictObject({
  id: QaJourneyIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  title: z.string().min(1).max(200),
  targetUrl: z.string().min(1).max(500),
  intentPrompt: z.string().min(1).max(2000),
  personaProfile: QaPersonaProfileSchema,
  status: QaJourneyStatusSchema,
  selfHealedCount: z.number().int().min(0),
  confidencePct: z.number().min(0).max(100),
  durationMs: z.number().int().min(0),
  steps: z.array(QaVisualStepSchema).max(80),
  playwrightSpec: z.string().min(1).max(40000),
  linkedRequirementId: RequirementIdSchema.nullable(),
  evidenceDigest: sha256Hex,
  executedBy: UserIdSchema,
  executedAt: z.iso.datetime(),
  behaviorMode: QaBehaviorModeSchema.optional(),
  forensics: QaForensicsSummarySchema.optional(),
});
export type QaJourney = z.infer<typeof QaJourneySchema>;

export const QaJourneyPageSchema = PageSchema(QaJourneySchema);
export type QaJourneyPage = z.infer<typeof QaJourneyPageSchema>;

export const BrownfieldAuthModeSchema = z.enum([
  'authorized_internal_division',
  'vendor_written_consent',
  'self_sandbox_probe',
]);
export type BrownfieldAuthMode = z.infer<typeof BrownfieldAuthModeSchema>;

export const BrownfieldInspectionModeSchema = z.enum([
  'live_safe_get_sandbox',
  'blueprint_deconstruction',
]);
export type BrownfieldInspectionMode = z.infer<typeof BrownfieldInspectionModeSchema>;

export const BrownfieldStatusSchema = z.enum(['completed', 'promoted']);
export type BrownfieldStatus = z.infer<typeof BrownfieldStatusSchema>;

export const BrownfieldHeaderStatusSchema = z.enum(['present', 'missing', 'advisory']);
export type BrownfieldHeaderStatus = z.infer<typeof BrownfieldHeaderStatusSchema>;

export const BrownfieldArtifactKindSchema = z.enum([
  'url_only',
  'html_dom',
  'har_trace',
  'openapi_spec',
  'curl_script',
  'live_sandbox_crawl',
]);
export type BrownfieldArtifactKind = z.infer<typeof BrownfieldArtifactKindSchema>;

export const BrownfieldHandoverVerdictSchema = z.enum([
  'takeover_ready',
  'conditional_remediation',
  'reject_vendor_handover',
]);
export type BrownfieldHandoverVerdict = z.infer<typeof BrownfieldHandoverVerdictSchema>;

export const BrownfieldDebtCategorySchema = z.enum([
  'undocumented_endpoint',
  'brittle_dom',
  'auth_hygiene',
  'missing_idempotency',
  'silent_error_contract',
  'a11y_gap',
]);
export type BrownfieldDebtCategory = z.infer<typeof BrownfieldDebtCategorySchema>;

export const BrownfieldDebtSeveritySchema = z.enum(['critical', 'high', 'medium', 'low']);
export type BrownfieldDebtSeverity = z.infer<typeof BrownfieldDebtSeveritySchema>;

export const BrownfieldDebtSmellSchema = z.strictObject({
  code: z.string().min(1).max(40),
  severity: BrownfieldDebtSeveritySchema,
  category: BrownfieldDebtCategorySchema,
  title: z.string().min(1).max(200),
  evidence: z.string().min(1).max(300),
  takeoverAction: z.string().min(1).max(300),
});
export type BrownfieldDebtSmell = z.infer<typeof BrownfieldDebtSmellSchema>;

export const BrownfieldDomTestabilitySchema = z.enum(['resilient', 'needs_testid', 'brittle']);
export type BrownfieldDomTestability = z.infer<typeof BrownfieldDomTestabilitySchema>;

export const BrownfieldDomElementSchema = z.strictObject({
  tag: z.string().min(1).max(30),
  label: z.string().min(1).max(160),
  rawSelector: z.string().min(1).max(200),
  recommendedLocator: z.string().min(1).max(240),
  testability: BrownfieldDomTestabilitySchema,
});
export type BrownfieldDomElement = z.infer<typeof BrownfieldDomElementSchema>;

export const BrownfieldHandoverScorecardSchema = z.strictObject({
  overallScore: z.number().int().min(0).max(100),
  apiClarityScore: z.number().int().min(0).max(100),
  domTestabilityScore: z.number().int().min(0).max(100),
  securityHygieneScore: z.number().int().min(0).max(100),
  resilienceIdempotencyScore: z.number().int().min(0).max(100),
  docsCompletenessScore: z.number().int().min(0).max(100),
});
export type BrownfieldHandoverScorecard = z.infer<typeof BrownfieldHandoverScorecardSchema>;

export const BrownfieldForensicsSchema = z.strictObject({
  scorecard: BrownfieldHandoverScorecardSchema,
  smells: z.array(BrownfieldDebtSmellSchema).max(30),
  domInventory: z.array(BrownfieldDomElementSchema).max(80),
  synthesizedOpenApiYaml: z.string().min(1).max(30000),
  synthesizedErdDdl: z.string().min(1).max(20000),
  exploration: AuthExplorationSummarySchema.optional(),
});
export type BrownfieldForensics = z.infer<typeof BrownfieldForensicsSchema>;

export const BrownfieldRouteItemSchema = z.strictObject({
  path: z.string().min(1).max(200),
  method: z.string().min(3).max(10),
  purpose: z.string().min(1).max(260),
  authRequired: z.boolean(),
  dataSensitivity: z.enum(['public', 'internal', 'regulated']),
});
export type BrownfieldRouteItem = z.infer<typeof BrownfieldRouteItemSchema>;

export const BrownfieldInferredReqSchema = z.strictObject({
  code: z.string().min(1).max(40),
  title: z.string().min(1).max(200),
  statement: z.string().min(1).max(1000),
  category: z.enum(['functional', 'security', 'resilience', 'audit']),
});
export type BrownfieldInferredReq = z.infer<typeof BrownfieldInferredReqSchema>;

export const BrownfieldHeaderCheckSchema = z.strictObject({
  header: z.string().min(1).max(80),
  status: BrownfieldHeaderStatusSchema,
  observedValue: z.string().min(1).max(200),
  recommendation: z.string().min(1).max(260),
});
export type BrownfieldHeaderCheck = z.infer<typeof BrownfieldHeaderCheckSchema>;

export const BrownfieldQaScenarioSchema = z.strictObject({
  title: z.string().min(1).max(200),
  persona: z.string().min(1).max(100),
  intent: z.string().min(1).max(400),
});
export type BrownfieldQaScenario = z.infer<typeof BrownfieldQaScenarioSchema>;

export const CreateBrownfieldDiscoveryInputSchema = z.strictObject({
  targetUrl: z.string().trim().min(7).max(500),
  targetLabel: z.string().trim().min(2).max(200),
  authMode: BrownfieldAuthModeSchema,
  ownershipAttested: z.boolean(),
  attestationNote: z.string().trim().min(5).max(500),
  observedSnippet: z.string().trim().max(12000).optional(),
  artifactKind: BrownfieldArtifactKindSchema.optional(),
  authConfig: SandboxAuthConfigInputSchema.optional(),
  enableDeepBrowserCrawl: z.boolean().optional(),
});
export type CreateBrownfieldDiscoveryInput = z.infer<typeof CreateBrownfieldDiscoveryInputSchema>;

export const PromoteBrownfieldInputSchema = z.strictObject({
  createArchitectureArtifact: z.boolean(),
  requirementLimit: z.number().int().min(1).max(10).optional(),
  createOpenApiArtifact: z.boolean().optional(),
  createErdDdlArtifact: z.boolean().optional(),
  seedQaJourneys: z.boolean().optional(),
  createSecurityFindings: z.boolean().optional(),
});
export type PromoteBrownfieldInput = z.infer<typeof PromoteBrownfieldInputSchema>;

export const PromoteBrownfieldResultSchema = z.strictObject({
  discoveryId: BrownfieldDiscoveryIdSchema,
  requirementsCreated: z.number().int().min(0),
  artifactCreated: z.boolean(),
  status: BrownfieldStatusSchema,
  openApiArtifactCreated: z.boolean().optional(),
  erdArtifactCreated: z.boolean().optional(),
  qaJourneysCreated: z.number().int().min(0).optional(),
  securityFindingsCreated: z.number().int().min(0).optional(),
});
export type PromoteBrownfieldResult = z.infer<typeof PromoteBrownfieldResultSchema>;

export const BrownfieldDiscoverySchema = z.strictObject({
  id: BrownfieldDiscoveryIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  targetUrl: z.string().min(1).max(500),
  targetLabel: z.string().min(1).max(200),
  authMode: BrownfieldAuthModeSchema,
  ownershipAttested: z.boolean(),
  attestationNote: z.string().min(1).max(500),
  inspectionMode: BrownfieldInspectionModeSchema,
  status: BrownfieldStatusSchema,
  securityScore: z.number().int().min(0).max(100),
  routes: z.array(BrownfieldRouteItemSchema).max(120),
  inferredRequirements: z.array(BrownfieldInferredReqSchema).max(50),
  architectureBlueprint: z.string().min(1).max(40000),
  headerChecks: z.array(BrownfieldHeaderCheckSchema).max(30),
  qaScenarios: z.array(BrownfieldQaScenarioSchema).max(30),
  evidenceDigest: sha256Hex,
  promotedCount: z.number().int().min(0),
  discoveredBy: UserIdSchema,
  discoveredAt: z.iso.datetime(),
  artifactKind: BrownfieldArtifactKindSchema.optional(),
  handoverVerdict: BrownfieldHandoverVerdictSchema.optional(),
  forensics: BrownfieldForensicsSchema.optional(),
});
export type BrownfieldDiscovery = z.infer<typeof BrownfieldDiscoverySchema>;

export const BrownfieldDiscoveryPageSchema = PageSchema(BrownfieldDiscoverySchema);
export type BrownfieldDiscoveryPage = z.infer<typeof BrownfieldDiscoveryPageSchema>;

export const TelemetryTierSchema = z.enum(['edge', 'core_api', 'ledger', 'async_worker']);
export type TelemetryTier = z.infer<typeof TelemetryTierSchema>;

export const TelemetryHealthStatusSchema = z.enum(['healthy', 'degraded', 'critical']);
export type TelemetryHealthStatus = z.infer<typeof TelemetryHealthStatusSchema>;

export const TelemetrySeriesPointSchema = z.strictObject({
  label: z.string().min(1).max(24),
  rps: z.number().int().min(0),
  errorPct: z.number().min(0).max(100),
  p50Ms: z.number().int().min(0),
  p95Ms: z.number().int().min(0),
  p99Ms: z.number().int().min(0),
});
export type TelemetrySeriesPoint = z.infer<typeof TelemetrySeriesPointSchema>;

export const TelemetryServiceSchema = z.strictObject({
  id: TelemetryServiceIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  serviceKey: z.string().min(1).max(64),
  serviceName: z.string().min(1).max(120),
  region: z.string().min(1).max(60),
  tier: TelemetryTierSchema,
  healthStatus: TelemetryHealthStatusSchema,
  availabilityPct: z.number().min(0).max(100),
  errorRatePct: z.number().min(0).max(100),
  p50Ms: z.number().int().min(0),
  p95Ms: z.number().int().min(0),
  p99Ms: z.number().int().min(0),
  rps: z.number().int().min(0),
  saturationPct: z.number().int().min(0).max(100),
  series: z.array(TelemetrySeriesPointSchema).max(48),
  updatedAt: z.iso.datetime(),
});
export type TelemetryService = z.infer<typeof TelemetryServiceSchema>;

export const TelemetryIncidentSeveritySchema = z.enum(['sev1', 'sev2', 'sev3']);
export type TelemetryIncidentSeverity = z.infer<typeof TelemetryIncidentSeveritySchema>;

export const TelemetryIncidentStatusSchema = z.enum(['open', 'mitigating', 'resolved']);
export type TelemetryIncidentStatus = z.infer<typeof TelemetryIncidentStatusSchema>;

export const TelemetryIncidentSchema = z.strictObject({
  id: TelemetryIncidentIdSchema,
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  serviceId: TelemetryServiceIdSchema,
  serviceName: z.string().min(1).max(120),
  code: z.string().min(1).max(40),
  title: z.string().min(1).max(200),
  severity: TelemetryIncidentSeveritySchema,
  status: TelemetryIncidentStatusSchema,
  errorSignature: z.string().min(1).max(300),
  traceId: z.string().min(1).max(80),
  rootCauseNote: z.string().min(1).max(2000),
  linkedRequirementId: RequirementIdSchema.nullable(),
  detectedAt: z.iso.datetime(),
  resolvedAt: z.iso.datetime().nullable(),
  updatedBy: UserIdSchema,
});
export type TelemetryIncident = z.infer<typeof TelemetryIncidentSchema>;

export const CreateTelemetryIncidentInputSchema = z.strictObject({
  serviceId: TelemetryServiceIdSchema,
  title: z.string().trim().min(2).max(200),
  severity: TelemetryIncidentSeveritySchema,
  errorSignature: z.string().trim().min(2).max(300),
  rootCauseNote: z.string().trim().min(2).max(2000),
  linkedRequirementId: RequirementIdSchema.optional(),
});
export type CreateTelemetryIncidentInput = z.infer<typeof CreateTelemetryIncidentInputSchema>;

export const UpdateTelemetryIncidentInputSchema = z.strictObject({
  status: TelemetryIncidentStatusSchema,
  rootCauseNote: z.string().trim().min(2).max(2000).optional(),
});
export type UpdateTelemetryIncidentInput = z.infer<typeof UpdateTelemetryIncidentInputSchema>;

export const ProjectMonitoringOverviewSchema = z.strictObject({
  tenantId: TenantIdSchema,
  projectId: ProjectIdSchema,
  overallStatus: TelemetryHealthStatusSchema,
  totalRps: z.number().int().min(0),
  errorRatePct: z.number().min(0).max(100),
  avgAvailabilityPct: z.number().min(0).max(100),
  p95Ms: z.number().int().min(0),
  p99Ms: z.number().int().min(0),
  activeIncidentsCount: z.number().int().min(0),
  services: z.array(TelemetryServiceSchema).max(50),
  incidents: z.array(TelemetryIncidentSchema).max(100),
  combinedSeries: z.array(TelemetrySeriesPointSchema).max(48),
  generatedAt: z.iso.datetime(),
});
export type ProjectMonitoringOverview = z.infer<typeof ProjectMonitoringOverviewSchema>;
