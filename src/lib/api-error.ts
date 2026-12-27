/**
 * Error thrown for any non-2xx API response. The API client (added with the
 * first feature that calls the backend) throws this, so screens and the
 * query client can tell HTTP failures apart from network ones.
 */
export class ApiError extends Error {
  readonly status: number;
  /** Parsed JSON body, if any (NestJS: `{ statusCode, message, error }`). */
  readonly body: unknown;

  constructor(status: number, body?: unknown, message = `Request failed with status ${status}`) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}
