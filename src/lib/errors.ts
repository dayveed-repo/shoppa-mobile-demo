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
  tooLarge: "That's too large to upload. Choose a smaller file and try again.",
  unavailable: "We can't do that right now. Please try again in a moment.",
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

/**
 * The API's own message, when it wrote one for people (Shoppa's backend
 * does for 400, 401, 409 and 422: "This email address already has an
 * account."). Short sentences only, so a stack trace never reaches the UI.
 */
export function serverMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('message' in body)) return null;
  const { message } = body as { message: unknown };
  const first = Array.isArray(message) ? message[0] : message;
  if (typeof first !== 'string') return null;
  const text = first.trim();
  if (!text || text.length > 160) return null;
  return text.charAt(0).toUpperCase() + text.slice(1).replace(/\.?$/, '.');
}

/**
 * Per-field messages from a 400 or 409 (`{ fields: { email: "..." } }`), so a
 * form can show each one under its field.
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.body || typeof error.body !== 'object') return {};
  const { fields } = error.body as { fields?: unknown };
  if (!fields || typeof fields !== 'object') return {};
  return Object.fromEntries(
    Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

/**
 * In development, print errors the app has no specific message for, so the
 * real cause shows in the Metro terminal instead of only "Something went wrong".
 */
function reportUnexpected(error: unknown) {
  if (__DEV__ && process.env.NODE_ENV !== 'test') {
    console.warn('[getErrorMessage] no specific message for this error:', error);
  }
}

/** Maps any error to a short plain-language message for the UI. */
export function getErrorMessage(error: unknown): string {
  if (isNetworkError(error)) return errorMessages.offline;
  if (isTimeoutError(error)) return errorMessages.timeout;
  if (!(error instanceof ApiError)) {
    reportUnexpected(error);
    return errorMessages.unknown;
  }

  switch (error.status) {
    case 400:
      return serverMessage(error.body) ?? errorMessages.badRequest;
    case 401:
      return serverMessage(error.body) ?? errorMessages.unauthorized;
    case 403:
      return errorMessages.forbidden;
    case 404:
      return errorMessages.notFound;
    case 409:
      return serverMessage(error.body) ?? errorMessages.conflict;
    case 422:
      return serverMessage(error.body) ?? errorMessages.validation;
    case 413:
      return errorMessages.tooLarge;
    case 429:
      return errorMessages.tooManyRequests;
    case 503:
      // Shoppa's API writes its 503s for people ("We couldn't upload your photo…").
      return serverMessage(error.body)?.replace(/^service unavailable\.?$/i, '') || errorMessages.unavailable;
    default:
      if (error.status >= 500) return errorMessages.server;
      // Any other 4xx: the API's own sentence if it wrote one.
      reportUnexpected(error);
      return serverMessage(error.body) ?? errorMessages.unknown;
  }
}
