import { ApiError } from './api-error';

/** Messages users see. Never show raw error text from fetch or the server. */
export const errorMessages = {
  offline: "You're offline or the connection dropped. Check your internet and try again.",
  timeout: 'This is taking longer than it should. Check your connection and try again.',
  badRequest: "Something in that request wasn't right. Check the details and try again.",
  unauthorized: 'Your session has ended. Please log in again.',
  forbidden: "You don't have access to this.",
  notFound: "We couldn't find that. It may have been removed.",
  conflict: 'This changed while you were on it. Refresh and try again.',
  validation: 'Some details need fixing. Check the form and try again.',
  tooManyRequests: 'Too many attempts. Wait a moment and try again.',
  server: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
} as const;

/** fetch rejects with a TypeError when the request never reaches the server. */
export function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError &&
    /network request failed|failed to fetch|network ?error|load failed/i.test(error.message)
  );
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

/** Worth retrying: the server may succeed next time. 4xx answers won't change. */
export function isRetryableError(error: unknown): boolean {
  if (isNetworkError(error) || isTimeoutError(error)) return true;
  return error instanceof ApiError && error.status >= 500;
}

/** First field message from a NestJS validation response, if it's usable. */
function firstValidationMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('message' in body)) return null;
  const { message } = body as { message: unknown };
  const first = Array.isArray(message) ? message[0] : message;
  if (typeof first !== 'string') return null;
  const text = first.trim();
  if (!text || text.length > 160) return null;
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/\.?$/, '.');
}

/** Maps any error to a short plain-language message for the UI. */
export function getErrorMessage(error: unknown): string {
  if (isNetworkError(error)) return errorMessages.offline;
  if (isTimeoutError(error)) return errorMessages.timeout;
  if (!(error instanceof ApiError)) return errorMessages.unknown;

  switch (error.status) {
    case 400:
      return errorMessages.badRequest;
    case 401:
      return errorMessages.unauthorized;
    case 403:
      return errorMessages.forbidden;
    case 404:
      return errorMessages.notFound;
    case 409:
      return errorMessages.conflict;
    case 422:
      return firstValidationMessage(error.body) ?? errorMessages.validation;
    case 429:
      return errorMessages.tooManyRequests;
    default:
      return error.status >= 500 ? errorMessages.server : errorMessages.unknown;
  }
}
