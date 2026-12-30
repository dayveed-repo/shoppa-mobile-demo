import { renderHook } from '@testing-library/react-native';

import { useRequestId } from './use-request-id';

it('gives a retry of the same request the same id, and a new request a new one', async () => {
  const { result } = await renderHook(() => useRequestId());
  const first = result.current.idFor({ amount: 20_000 });

  expect(result.current.idFor({ amount: 20_000 })).toBe(first);
  const other = result.current.idFor({ amount: 5_000 });
  expect(other).not.toBe(first);
  expect(other).toMatch(/^[0-9a-f-]{36}$/);
});

it('starts over after reset, so the next identical request is a new one', async () => {
  const { result } = await renderHook(() => useRequestId());
  const first = result.current.idFor({ count: 1 });
  result.current.reset();
  expect(result.current.idFor({ count: 1 })).not.toBe(first);
});
