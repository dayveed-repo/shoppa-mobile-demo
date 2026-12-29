import { ApiError } from './api-error';
import { createApiClient } from './api';
import type { Tokens } from './session';

type Call = { url: string; init: RequestInit };

/** A fetch stand-in answering from a queue, recording every call. */
function fakeFetch(...answers: (Response | Error)[]) {
  const calls: Call[] = [];
  const fn = jest.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const next = answers.shift();
    if (!next) throw new Error(`Unexpected request to ${url}`);
    if (next instanceof Error) throw next;
    return next;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function setup(answers: (Response | Error)[], start: Tokens | null = { accessToken: 'a1', refreshToken: 'r1' }) {
  let tokens = start;
  const onSessionEnded = jest.fn();
  const { fn, calls } = fakeFetch(...answers);
  const client = createApiClient({
    baseUrl: () => 'http://api.test',
    getTokens: async () => tokens,
    setTokens: async (next) => {
      tokens = next;
    },
    clearTokens: async () => {
      tokens = null;
    },
    onSessionEnded,
    fetch: fn,
  });
  return { client, calls, onSessionEnded, tokens: () => tokens };
}

const header = (call: Call, name: string) => (call.init.headers as Record<string, string>)[name];

it('sends JSON with the access token and returns the parsed body', async () => {
  const { client, calls } = setup([json(200, { ok: true })]);
  await expect(client.request({ method: 'POST', path: '/lists', body: { name: 'Eggs' } })).resolves.toEqual({ ok: true });
  expect(calls[0].url).toBe('http://api.test/lists');
  expect(calls[0].init.body).toBe('{"name":"Eggs"}');
  expect(header(calls[0], 'Content-Type')).toBe('application/json');
  expect(header(calls[0], 'Authorization')).toBe('Bearer a1');
});

it('sends FormData as is, letting fetch set the multipart header', async () => {
  const { client, calls } = setup([json(201, {})]);
  const form = new FormData();
  form.append('firstName', 'Ada');
  await client.request({ method: 'POST', path: '/auth/register', body: form, auth: false });
  expect(calls[0].init.body).toBe(form);
  expect(header(calls[0], 'Content-Type')).toBeUndefined();
});

it('leaves the token off public requests', async () => {
  const { client, calls } = setup([json(200, {})]);
  await client.request({ method: 'POST', path: '/auth/login', body: {}, auth: false });
  expect(header(calls[0], 'Authorization')).toBeUndefined();
});

it('returns undefined for 204', async () => {
  const { client } = setup([new Response(null, { status: 204 })]);
  await expect(client.request({ method: 'POST', path: '/auth/logout', body: {} })).resolves.toBeUndefined();
});

it('throws ApiError with the status and body', async () => {
  const body = { statusCode: 409, message: 'This email address already has an account.', fields: { email: 'x' } };
  const { client } = setup([json(409, body)]);
  const error = await client.request({ path: '/x', auth: false }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 409, body });
});

it('on a 401, refreshes once and retries with the new token', async () => {
  const { client, calls, tokens, onSessionEnded } = setup([
    json(401, { message: 'Your session has ended. Please log in again.' }),
    json(200, { accessToken: 'a2', refreshToken: 'r2' }),
    json(200, { user: 'ada' }),
  ]);
  await expect(client.request({ path: '/users/me' })).resolves.toEqual({ user: 'ada' });
  expect(calls[1].url).toBe('http://api.test/auth/refresh');
  expect(calls[1].init.body).toBe('{"refreshToken":"r1"}');
  expect(header(calls[1], 'Authorization')).toBeUndefined();
  expect(header(calls[2], 'Authorization')).toBe('Bearer a2');
  expect(tokens()).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it('shares one refresh between requests that fail together', async () => {
  const { client, calls } = setup([
    json(401),
    json(401),
    json(200, { accessToken: 'a2', refreshToken: 'r2' }),
    json(200, { n: 1 }),
    json(200, { n: 2 }),
  ]);
  await Promise.all([client.request({ path: '/a' }), client.request({ path: '/b' })]);
  expect(calls.filter((c) => c.url.endsWith('/auth/refresh'))).toHaveLength(1);
});

it('gives up when the refresh is refused: clears tokens and ends the session', async () => {
  const { client, calls, tokens, onSessionEnded } = setup([json(401), json(401)]);
  const error = await client.request({ path: '/users/me' }).catch((e: unknown) => e);
  expect(error).toMatchObject({ status: 401 });
  expect(calls).toHaveLength(2); // no retry after a refused refresh
  expect(tokens()).toBeNull();
  expect(onSessionEnded).toHaveBeenCalledTimes(1);
});

it('keeps the session when the refresh fails for lack of network', async () => {
  const offline = new TypeError('Network request failed');
  const { client, tokens, onSessionEnded } = setup([json(401), offline]);
  await expect(client.request({ path: '/users/me' })).rejects.toBe(offline);
  expect(tokens()).not.toBeNull();
  expect(onSessionEnded).not.toHaveBeenCalled();
});

it('does not refresh a 401 from a public request (wrong password)', async () => {
  const { client, calls } = setup([json(401, { message: 'Phone number or password is incorrect.' })]);
  await expect(client.request({ path: '/auth/login', body: {}, auth: false })).rejects.toMatchObject({ status: 401 });
  expect(calls).toHaveLength(1);
});

it('rejects with a TimeoutError when the server is too slow', async () => {
  jest.useFakeTimers();
  const fetchFn = jest.fn(
    (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const client = createApiClient({
    baseUrl: () => 'http://api.test',
    getTokens: async () => null,
    setTokens: async () => {},
    clearTokens: async () => {},
    onSessionEnded: () => {},
    fetch: fetchFn as unknown as typeof fetch,
  });
  const pending = client.request({ path: '/slow', timeoutMs: 1000 });
  const check = expect(pending).rejects.toMatchObject({ name: 'TimeoutError' });
  await jest.advanceTimersByTimeAsync(1000);
  await check;
  jest.useRealTimers();
});

describe('renewSession (for the chat socket)', () => {
  it('swaps the refresh token for a new pair', async () => {
    const { client, calls, tokens } = setup([json(200, { accessToken: 'a2', refreshToken: 'r2' })]);
    await expect(client.renewSession()).resolves.toBe(true);
    expect(calls[0].url).toBe('http://api.test/auth/refresh');
    expect(calls[0].init.body).toBe('{"refreshToken":"r1"}');
    expect(tokens()).toEqual({ accessToken: 'a2', refreshToken: 'r2' });
  });

  it('ends the session when the refresh is refused', async () => {
    const { client, onSessionEnded, tokens } = setup([json(401, { message: 'Your session has ended.' })]);
    await expect(client.renewSession()).resolves.toBe(false);
    expect(tokens()).toBeNull();
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when offline', async () => {
    const { client, onSessionEnded, tokens } = setup([new TypeError('Network request failed')]);
    await expect(client.renewSession()).resolves.toBe(false);
    expect(tokens()).toEqual({ accessToken: 'a1', refreshToken: 'r1' });
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('does nothing when signed out', async () => {
    const { client, calls } = setup([], null);
    await expect(client.renewSession()).resolves.toBe(false);
    expect(calls).toHaveLength(0);
  });
});
