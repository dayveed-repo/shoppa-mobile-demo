import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';

import { flattenPages, nextPageParam } from '@/features/post/use-my-posts';

import {
  addAddress,
  addressKeys,
  fetchAddresses,
  removeAddress,
  type AddressPage,
  type SavedAddress,
} from './address-api';
import { tidyAddress } from './rules';

type Pages = InfiniteData<AddressPage>;

/** The user's saved addresses, 20 a page, loaded as they scroll. Shared by My Addresses and the post sheet. */
export function useAddresses({ enabled = true }: { enabled?: boolean } = {}) {
  const query = useInfiniteQuery({
    queryKey: addressKeys.list,
    queryFn: ({ pageParam }) => fetchAddresses({ page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    enabled,
  });
  return {
    ...query,
    addresses: flattenPages(query.data, (page) => page.addresses),
    total: query.data?.pages[0]?.total ?? 0,
  };
}

/** Puts a new address at the top of the first loaded page. */
export function withAdded(data: Pages | undefined, address: SavedAddress): Pages | undefined {
  if (!data?.pages.length) return data;
  const [first, ...rest] = data.pages;
  return {
    ...data,
    pages: [{ ...first, addresses: [address, ...first.addresses], total: first.total + 1 }, ...rest],
  };
}

/** Drops an address from every loaded page. */
export function withRemoved(data: Pages | undefined, id: string): Pages | undefined {
  if (!data) return data;
  const found = data.pages.some((page) => page.addresses.some((a) => a.id === id));
  if (!found) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      addresses: page.addresses.filter((a) => a.id !== id),
      total: Math.max(0, page.total - 1),
    })),
  };
}

/** Saves an address; it shows at the top of every list straight away. */
export function useAddAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (address: string) => addAddress(tidyAddress(address)),
    retry: false,
    onSuccess: (address) => {
      queryClient.setQueryData<Pages>(addressKeys.list, (data) => withAdded(data, address));
      return queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
  });
}

/** Removes an address; it leaves every list straight away. */
export function useRemoveAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeAddress(id),
    retry: false,
    onSuccess: (_result, id) => {
      queryClient.setQueryData<Pages>(addressKeys.list, (data) => withRemoved(data, id));
      return queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
  });
}
