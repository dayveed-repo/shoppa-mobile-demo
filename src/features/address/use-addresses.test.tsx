import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { api } from '@/lib/api';

import { addressKeys, type AddressPage, type SavedAddress } from './address-api';
import { useAddAddress, useAddresses, useRemoveAddress, withAdded, withRemoved } from './use-addresses';

const saved = (id: string): SavedAddress => ({
  id,
  address: `Address ${id}`,
  createdAt: '2026-12-30T10:00:00.000Z',
});

const page = (n: number, ids: string[], totalPages = 2, total = 3): AddressPage => ({
  addresses: ids.map(saved),
  page: n,
  limit: 2,
  total,
  totalPages,
});

const pages = (...list: AddressPage[]) => ({ pages: list, pageParams: list.map((p) => p.page) });

afterEach(() => jest.restoreAllMocks());

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, wrapper };
}

describe('withAdded and withRemoved', () => {
  it('puts a new address at the top of the first page and counts it', () => {
    const data = withAdded(pages(page(1, ['a', 'b']), page(2, ['c'])), saved('new'));
    expect(data?.pages[0].addresses.map((a) => a.id)).toEqual(['new', 'a', 'b']);
    expect(data?.pages[0].total).toBe(4);
    expect(data?.pages[1].addresses.map((a) => a.id)).toEqual(['c']);
  });

  it('leaves an unloaded list alone', () => {
    expect(withAdded(undefined, saved('new'))).toBeUndefined();
  });

  it('drops an address from whichever page holds it', () => {
    const data = withRemoved(pages(page(1, ['a', 'b']), page(2, ['c'])), 'c');
    expect(data?.pages.flatMap((p) => p.addresses.map((a) => a.id))).toEqual(['a', 'b']);
    expect(data?.pages[0].total).toBe(2);
  });

  it('changes nothing for an id it does not hold', () => {
    const data = pages(page(1, ['a']));
    expect(withRemoved(data, 'zz')).toBe(data);
  });
});

describe('useAddresses', () => {
  it('loads page 1, then the next page on request, with the total', async () => {
    const request = jest
      .spyOn(api, 'request')
      .mockImplementation(async ({ path }) => (path.includes('page=1') ? page(1, ['a', 'b']) : page(2, ['c'])));
    const { wrapper } = setup();
    const { result } = await renderHook(() => useAddresses(), { wrapper });

    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['a', 'b']));
    expect(result.current.total).toBe(3);
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['a', 'b', 'c']));
    expect(result.current.hasNextPage).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('asks for nothing until enabled', async () => {
    const request = jest.spyOn(api, 'request');
    const { wrapper } = setup();
    await renderHook(() => useAddresses({ enabled: false }), { wrapper });
    expect(request).not.toHaveBeenCalled();
  });
});

describe('saving and removing', () => {
  it('saves the tidied text and shows it at the top straight away', async () => {
    let list = page(1, ['a'], 1, 1);
    const request = jest.spyOn(api, 'request').mockImplementation(async ({ method }) => {
      if (method === 'POST') return { address: saved('new') };
      return list;
    });
    const { client, wrapper } = setup();
    client.setQueryData(addressKeys.list, pages(list));
    const { result } = await renderHook(() => useAddAddress(), { wrapper });

    list = page(1, ['new', 'a'], 1, 2);
    await act(async () => {
      await result.current.mutateAsync('  Address   new ');
    });

    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', body: { address: 'Address new' } }));
    const data = client.getQueryData<{ pages: AddressPage[] }>(addressKeys.list);
    expect(data?.pages[0].addresses[0].id).toBe('new');
  });

  it('does not retry a failed save', async () => {
    const request = jest.spyOn(api, 'request').mockRejectedValue(new Error('offline'));
    const { wrapper } = setup();
    const { result } = await renderHook(() => useAddAddress(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync('Address new')).rejects.toThrow('offline');
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('removes an address from the list straight away', async () => {
    jest
      .spyOn(api, 'request')
      .mockImplementation(async ({ method }) => (method === 'DELETE' ? undefined : page(1, ['b'], 1, 1)));
    const { client, wrapper } = setup();
    client.setQueryData(addressKeys.list, pages(page(1, ['a', 'b'], 1, 2)));
    const { result } = await renderHook(() => useRemoveAddress(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync('a');
    });

    const data = client.getQueryData<{ pages: AddressPage[] }>(addressKeys.list);
    expect(data?.pages[0].addresses.map((a) => a.id)).toEqual(['b']);
  });
});
