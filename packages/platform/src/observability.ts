export type LogValue = string | number | boolean | null | undefined;
export type LogFields = Record<string, unknown>;

/**
 * Keys that may never be logged, even when a caller passes them. Values are
 * replaced, not merely omitted, so a nested object cannot leak through.
 */
const FORBIDDEN_KEYS = new Set([
  'password',
  'passwd',
  'secret',
  'token',
  'accessToken',
  'refreshToken',
  'idToken',
  'authorization',
  'cookie',
  'setCookie',
  'apiKey',
  'privateKey',
  'clientSecret',
  'csrf',
  'csrfToken',
  'sessionToken',
  'assertion',
  'email',
  'phone',
  'address',
  'ip',
]);

const REDACTED = '[REDACTED]';

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[TRUNCATED]';
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, child]) => [
        key,
        FORBIDDEN_KEYS.has(key) ? REDACTED : redactValue(child, depth + 1),
      ]),
    );
  }
  return value;
}

export interface LogRecord {
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  fields: Record<string, unknown>;
  timestamp: string;
}

export interface Logger {
  log(level: LogRecord['level'], message: string, fields?: LogFields): LogRecord;
}

/** Structured logger that redacts secrets and direct PII by key. */
export function createLogger(options: { now?: () => Date } = {}): Logger {
  const now = options.now ?? (() => new Date());
  return {
    log(level, message, fields = {}) {
      return {
        level,
        message,
        fields: redactValue(fields) as Record<string, unknown>,
        timestamp: now().toISOString(),
      };
    },
  };
}

export { redactValue, REDACTED };
