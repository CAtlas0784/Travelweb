/**
 * Application error type shared by API routes and the client.
 * `code` is stable and machine-readable; `message` is safe to show to the
 * user (never contains stack traces, provider internals, or secrets).
 */

export type AppErrorCode =
  | 'setup_required' // server lacks required configuration
  | 'unauthorized' // no/invalid session
  | 'validation' // request payload failed Zod validation
  | 'rate_limited' // too many requests
  | 'not_found'
  | 'forbidden'
  | 'admin_required' // signed in but not an admin
  | 'source_unavailable' // external data source failed (platform keeps running)
  | 'internal';

const STATUS_BY_CODE: Record<AppErrorCode, number> = {
  setup_required: 503,
  unauthorized: 401,
  validation: 400,
  rate_limited: 429,
  not_found: 404,
  forbidden: 403,
  admin_required: 403,
  source_unavailable: 502,
  internal: 500,
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly details?: unknown;

  constructor(code: AppErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
  }

  get status(): number {
    return STATUS_BY_CODE[this.code];
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) {
    return Response.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  // Unexpected: log server-side, return sanitized body.
  console.error('[api] unhandled error', error);
  return Response.json(
    { error: { code: 'internal', message: 'An unexpected error occurred.' } },
    { status: 500 },
  );
}
