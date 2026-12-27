import { ApiError } from './api-error';
import { createQueryClient, MAX_RETRIES, retryDelay, shouldRetry } from './query-client';

describe('retry rule', () => {
  it('retries 5xx and network errors up to the limit, never 4xx', () => {
    expect(shouldRetry(0, new ApiError(500))).toBe(true);
    expect(shouldRetry(1, new TypeError('Network request failed'))).toBe(true);
    expect(shouldRetry(MAX_RETRIES, new ApiError(500))).toBe(false);
    expect(shouldRetry(0, new ApiError(404))).toBe(false);
    expect(shouldRetry(0, new ApiError(422))).toBe(false);
  });

  it('backs off 1 s, 2 s, 4 s and caps at 8 s', () => {
    expect([0, 1, 2, 3, 6].map(retryDelay)).toEqual([1000, 2000, 4000, 8000, 8000]);
  });
});

describe('createQueryClient', () => {
  // Same retry rule, no waiting between tries.
  async function attempts(error: unknown) {
    const client = createQueryClient();
    const queryFn = jest.fn(async () => {
      throw error;
    });
    await expect(
      client.fetchQuery({ queryKey: ['test'], queryFn, retryDelay: 0 }),
    ).rejects.toBe(error);
    client.clear();
    return queryFn.mock.calls.length;
  }

  it('tries a failing 5xx request three times in all', async () => {
    expect(await attempts(new ApiError(503))).toBe(1 + MAX_RETRIES);
  });

  it('tries a 4xx request once', async () => {
    expect(await attempts(new ApiError(400))).toBe(1);
  });

  it('applies the same rule to mutations', () => {
    const client = createQueryClient();
    expect(client.getDefaultOptions().mutations?.retry).toBe(shouldRetry);
  });
});
