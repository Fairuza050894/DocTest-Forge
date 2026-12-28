import { z } from 'zod';
import { ProjectIdSchema, TenantIdSchema, UserIdSchema, WorkspaceIdSchema } from './ids.js';
import { PageSchema } from './pagination.js';
import { RequirementIdSchema } from './requirements.js';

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
]);
export type QaStepActionType = z.infer<typeof QaStepActionTypeSchema>;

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
  index: z.number().int().min(1).max(50),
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
});
export type QaVisualStep = z.infer<typeof QaVisualStepSchema>;

export const CreateQaJourneyInputSchema = z.strictObject({
  title: z.string().trim().min(2).max(200),
  targetUrl: z.string().trim().min(4).max(500),
  intentPrompt: z.string().trim().min(10).max(2000),
  personaProfile: QaPersonaProfileSchema,
  linkedRequirementId: RequirementIdSchema.optional(),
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
  steps: z.array(QaVisualStepSchema).max(50),
  playwrightSpec: z.string().min(1).max(40000),
  linkedRequirementId: RequirementIdSchema.nullable(),
  evidenceDigest: sha256Hex,
  executedBy: UserIdSchema,
  executedAt: z.iso.datetime(),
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
});
export type CreateBrownfieldDiscoveryInput = z.infer<typeof CreateBrownfieldDiscoveryInputSchema>;

export const PromoteBrownfieldInputSchema = z.strictObject({
  createArchitectureArtifact: z.boolean(),
  requirementLimit: z.number().int().min(1).max(10).optional(),
});
export type PromoteBrownfieldInput = z.infer<typeof PromoteBrownfieldInputSchema>;

export const PromoteBrownfieldResultSchema = z.strictObject({
  discoveryId: BrownfieldDiscoveryIdSchema,
  requirementsCreated: z.number().int().min(0),
  artifactCreated: z.boolean(),
  status: BrownfieldStatusSchema,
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
  routes: z.array(BrownfieldRouteItemSchema).max(50),
  inferredRequirements: z.array(BrownfieldInferredReqSchema).max(50),
  architectureBlueprint: z.string().min(1).max(40000),
  headerChecks: z.array(BrownfieldHeaderCheckSchema).max(30),
  qaScenarios: z.array(BrownfieldQaScenarioSchema).max(30),
  evidenceDigest: sha256Hex,
  promotedCount: z.number().int().min(0),
  discoveredBy: UserIdSchema,
  discoveredAt: z.iso.datetime(),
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
