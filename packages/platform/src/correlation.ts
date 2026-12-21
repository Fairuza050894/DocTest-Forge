import { randomUUID } from 'node:crypto';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{8,120}$/;

export interface CorrelationContext {
  requestId: string;
  tenantId?: string;
  traceId?: string;
  spanId?: string;
}

export interface CorrelationInput {
  header?: string | string[] | undefined;
  tenantId?: string;
  traceId?: string;
  spanId?: string;
}

/** Accepts only a well-formed inbound request ID; otherwise generates one. */
export function resolveCorrelation(input: CorrelationInput = {}): CorrelationContext {
  const header = Array.isArray(input.header) ? input.header[0] : input.header;
  const requestId = header && REQUEST_ID_PATTERN.test(header) ? header : randomUUID();
  const context: CorrelationContext = { requestId };
  if (input.tenantId) context.tenantId = input.tenantId;
  if (input.traceId) context.traceId = input.traceId;
  if (input.spanId) context.spanId = input.spanId;
  return context;
}

/** OpenTelemetry-compatible span shape without requiring a collector. */
export interface Span {
  name: string;
  attributes: Record<string, string | number | boolean>;
  end(): void;
}

export interface Tracer {
  startSpan(name: string, attributes?: Record<string, string | number | boolean>): Span;
}

/** Minimal in-memory tracer for Phase 0; a real OTel adapter can replace it. */
export function createInMemoryTracer(onEnd?: (span: Span) => void): Tracer {
  return {
    startSpan(name, attributes = {}) {
      const startedAt = Date.now();
      const span: Span = {
        name,
        attributes: { ...attributes },
        end() {
          span.attributes.durationMs = Date.now() - startedAt;
          onEnd?.(span);
        },
      };
      return span;
    },
  };
}
