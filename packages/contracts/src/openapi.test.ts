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

  it('wires the project creation request body to the runtime schema', () => {
    const body = operation('/api/v1/projects', 'post').requestBody as { content: Record<string, { schema: Json }> };
    expect(normalize(body.content['application/json'].schema)).toEqual(runtimeShape(CreateProjectInputSchema));
  });
});
