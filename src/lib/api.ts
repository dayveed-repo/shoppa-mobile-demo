import { ApiError } from './api-error';
import { apiBaseUrl } from './config';
import { clearTokens, loadTokens, saveTokens, type Tokens } from './session';

export type ApiRequest = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  /** A plain object is sent as JSON; FormData as multipart (for photos). */
  body?: object | FormData;
  /** Send the access token, and refresh it once on a 401. Default true. */
  auth?: boolean;
  timeoutMs?: number;
};

type ClientOptions = {
  baseUrl: () => string;
  getTokens: () => Promise<Tokens | null>;
  setTokens: (tokens: Tokens) => Promise<void>;
  clearTokens: () => Promise<void>;
  /** Called once when the session can't be renewed (refresh refused). */
  onSessionEnded: () => void;
  fetch?: typeof fetch;
};

const DEFAULT_TIMEOUT_MS = 20_000;

/** fetch with a timeout that rejects with a `TimeoutError` (see lib/errors). */
async function fetchWithTimeout(
  doFetch: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    return await doFetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) {
      const timeout = new Error('Request timed out');
      timeout.name = 'TimeoutError';
      throw timeout;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * The one way the app talks to the API. Adds the access token, turns non-2xx
 * answers into `ApiError`, and on a 401 renews the token pair once and
 * retries. If renewing is refused, it clears the session and calls
 * `onSessionEnded`, so the app can send the user to Log in.
 */
export function createApiClient(options: ClientOptions) {
  // Looked up per request, so a fetch replaced later (debugger, tests) is used.
  const doFetch: typeof fetch = (input, init) => (options.fetch ?? globalThis.fetch)(input, init);
  let refreshing: Promise<Tokens | null> | null = null;

  async function send(request: ApiRequest, accessToken?: string): Promise<Response> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    let body: BodyInit | undefined;
    if (request.body instanceof FormData) {
      body = request.body; // fetch sets the multipart boundary itself
    } else if (request.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(request.body);
    }
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    return fetchWithTimeout(
      doFetch,
      `${options.baseUrl()}${request.path}`,
      { method: request.method ?? (body ? 'POST' : 'GET'), headers, body },
      request.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    );
  }

  /**
   * Swaps the refresh token for a new pair. Concurrent 401s share one call,
   * because each refresh token works only once. Resolves null when the server
   * refuses it (session over); network failures reject, so being offline
   * never logs anyone out.
   */
  function renew(current: Tokens): Promise<Tokens | null> {
    refreshing ??= (async () => {
      try {
        const response = await send({
          method: 'POST',
          path: '/auth/refresh',
          body: { refreshToken: current.refreshToken },
        });
        if (!response.ok) {
          if (response.status >= 500) throw new ApiError(response.status, await readBody(response));
          return null;
        }
        const tokens = (await readBody(response)) as Tokens;
        await options.setTokens(tokens);
        return tokens;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  async function request<T>(req: ApiRequest): Promise<T> {
    const useAuth = req.auth ?? true;
    const tokens = useAuth ? await options.getTokens() : null;
    let response = await send(req, tokens?.accessToken);

    if (response.status === 401 && tokens) {
      const renewed = await renew(tokens);
      if (!renewed) {
        const body = await readBody(response);
        await options.clearTokens();
        options.onSessionEnded();
        throw new ApiError(401, body);
      }
      response = await send(req, renewed.accessToken);
    }

    const body = await readBody(response);
    if (!response.ok) throw new ApiError(response.status, body);
    return body as T;
  }

  /**
   * Renews the token pair outside a request: the chat socket calls it when
   * the server refuses or drops it for an expired token. True when there's a
   * fresh access token to reconnect with. A refused refresh ends the session
   * like a request's would; being offline just answers false.
   */
  async function renewSession(): Promise<boolean> {
    const tokens = await options.getTokens();
    if (!tokens) return false;
    let renewed: Tokens | null;
    try {
      renewed = await renew(tokens);
    } catch {
      return false;
    }
    if (renewed) return true;
    await options.clearTokens();
    options.onSessionEnded();
    return false;
  }

  return { request, renewSession };
}

let sessionEndedHandler: () => void = () => {};

/** The session provider registers what happens when a session ends. */
export function setSessionEndedHandler(handler: () => void): void {
  sessionEndedHandler = handler;
}

export const api = createApiClient({
  baseUrl: apiBaseUrl,
  getTokens: loadTokens,
  setTokens: saveTokens,
  clearTokens,
  onSessionEnded: () => sessionEndedHandler(),
});
