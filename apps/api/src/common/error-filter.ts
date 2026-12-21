import { z } from 'zod';
import type { ApiError as ApiErrorBody } from '@doctest-forge/contracts';

/** Status-carrying API error rendered through the single contract envelope. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static validation(error: z.ZodError): ApiError {
    return new ApiError(422, 'VALIDATION_ERROR', 'Request validation failed', {
      fieldErrors: z.flattenError(error).fieldErrors,
    });
  }

  toBody(): ApiErrorBody {
    const body: ApiErrorBody = {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details === undefined ? {} : { details: this.details }),
      },
    };
    return body;
  }
}

export class UnauthenticatedError extends ApiError {
  constructor() {
    super(401, 'UNAUTHENTICATED', 'Authentication is required');
    this.name = 'UnauthenticatedError';
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = 'You do not have permission to access this resource') {
    super(403, 'FORBIDDEN', message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found') {
    super(404, 'NOT_FOUND', message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends ApiError {
  constructor(message = 'The resource already exists or changed') {
    super(409, 'CONFLICT', message);
    this.name = 'ConflictError';
  }
}

export class CsrfError extends ApiError {
  constructor() {
    super(403, 'CSRF_FAILED', 'A valid CSRF token is required for this request');
    this.name = 'CsrfError';
  }
}

export class IdempotencyConflictError extends ApiError {
  constructor() {
    super(409, 'IDEMPOTENCY_KEY_REUSED', 'The idempotency key was already used with a different request');
    this.name = 'IdempotencyConflictError';
  }
}

export class IdempotencyInFlightError extends ApiError {
  constructor() {
    super(409, 'IDEMPOTENCY_IN_PROGRESS', 'A request with this idempotency key is still in progress');
    this.name = 'IdempotencyInFlightError';
  }
}

export class IdempotencyKeyRequiredError extends ApiError {
  constructor() {
    super(422, 'IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required for this mutation');
    this.name = 'IdempotencyKeyRequiredError';
  }
}

export class RateLimitError extends ApiError {
  constructor() {
    super(429, 'RATE_LIMITED', 'Too many requests');
    this.name = 'RateLimitError';
  }
}

/**
 * Maps thrown errors to the one public envelope. Unexpected errors never leak
 * their message, SQL, or stack to clients.
 */
export function toErrorResponse(error: unknown): { status: number; body: ApiErrorBody } {
  if (error instanceof ApiError) {
    return { status: error.status, body: error.toBody() };
  }
  if (error instanceof z.ZodError) {
    const apiError = ApiError.validation(error);
    return { status: apiError.status, body: apiError.toBody() };
  }
  return {
    status: 500,
    body: { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } },
  };
}
