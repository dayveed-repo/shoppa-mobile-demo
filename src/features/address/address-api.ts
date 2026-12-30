import { api } from '@/lib/api';

/** One saved delivery address (backend src/addresses/address.response.ts). */
export type SavedAddress = {
  id: string;
  address: string;
  createdAt: string;
};

export type AddressPage = {
  addresses: SavedAddress[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export const ADDRESS_PAGE_SIZE = 20;

/** My Addresses and the post's address sheet share one list. */
export const addressKeys = {
  all: ['addresses'] as const,
  list: ['addresses', 'list'] as const,
};

/** One page of the signed-in user's saved addresses (GET /me/addresses), newest first. */
export function fetchAddresses({ page, limit = ADDRESS_PAGE_SIZE }: { page: number; limit?: number }) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return api.request<AddressPage>({ path: `/me/addresses?${query.toString()}` });
}

/** Saves an address (POST /me/addresses). A repeat is a 409 with `fields.address`. */
export function addAddress(address: string) {
  return api
    .request<{ address: SavedAddress }>({ method: 'POST', path: '/me/addresses', body: { address } })
    .then((res) => res.address);
}

/** Removes one of the user's addresses for good (DELETE /me/addresses/:id). Posts keep their own copy. */
export function removeAddress(id: string) {
  return api.request<void>({ method: 'DELETE', path: `/me/addresses/${encodeURIComponent(id)}` });
}
