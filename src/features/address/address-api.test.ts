import { api } from '@/lib/api';

import { addAddress, fetchAddresses, removeAddress } from './address-api';

const saved = { id: 'a1', address: '12 Allen Avenue, Ikeja', createdAt: '2026-12-30T10:00:00.000Z' };

afterEach(() => jest.restoreAllMocks());

it('asks for one page of 20, newest first', async () => {
  const request = jest
    .spyOn(api, 'request')
    .mockResolvedValue({ addresses: [], page: 2, limit: 20, total: 0, totalPages: 0 });
  await fetchAddresses({ page: 2 });
  expect(request).toHaveBeenCalledWith({ path: '/me/addresses?page=2&limit=20' });
});

it('saves an address and returns it', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue({ address: saved });
  await expect(addAddress('12 Allen Avenue, Ikeja')).resolves.toEqual(saved);
  expect(request).toHaveBeenCalledWith({
    method: 'POST',
    path: '/me/addresses',
    body: { address: '12 Allen Avenue, Ikeja' },
  });
});

it('removes an address by id', async () => {
  const request = jest.spyOn(api, 'request').mockResolvedValue(undefined);
  await removeAddress('a/1');
  expect(request).toHaveBeenCalledWith({ method: 'DELETE', path: '/me/addresses/a%2F1' });
});
