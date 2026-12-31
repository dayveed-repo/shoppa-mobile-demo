import * as Location from 'expo-location';
import { act, fireEvent, screen, waitFor, within } from 'expo-router/testing-library';

import type { AddressPage, SavedAddress } from '@/features/address/address-api';
import { LOCATION_HINTS } from '@/features/address/components/AddAddressSheet';
import { addressMessages } from '@/features/address/rules';
import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { ADDRESS_REMOVED, ADDRESS_SAVED } from '../../../../app/(app)/settings/addresses';

const location = Location as jest.Mocked<typeof Location>;
const granted = { granted: true, canAskAgain: true, status: 'granted' } as never;
const lekki = [
  { streetNumber: '12', street: 'Admiralty Way', district: 'Lekki Phase 1', city: 'Lagos', region: 'Lagos' },
] as never;

const saved = (id: string, address = `Address ${id}, Ikeja, Lagos`): SavedAddress => ({
  id,
  address,
  createdAt: '2026-12-30T10:00:00.000Z',
});

const page = (addresses: SavedAddress[], n = 1, totalPages = 1, total = addresses.length): AddressPage => ({
  addresses,
  page: n,
  limit: 20,
  total,
  totalPages,
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

/** A small in-memory API for /me/addresses. */
function addressApi(start: SavedAddress[]) {
  let list = [...start];
  const calls: ApiRequest[] = [];
  const stub = stubApi({});
  // DELETE /me/addresses/:id has the id in the path.
  stub.mockImplementation(async (request: ApiRequest) => {
    if (request.path.startsWith('/me/addresses/')) {
      calls.push(request);
      const id = request.path.split('/').pop()!;
      list = list.filter((a) => a.id !== id);
      return undefined;
    }
    if (request.path.startsWith('/me/addresses')) {
      calls.push(request);
      if (request.method === 'POST') {
        const text = (request.body as { address: string }).address;
        if (list.some((a) => a.address.toLowerCase() === text.toLowerCase())) {
          throw apiError(409, addressMessages.repeat, { address: addressMessages.repeat });
        }
        const added = saved(`n${list.length + 1}`, text);
        list = [added, ...list];
        return { address: added };
      }
      return page(list);
    }
    if (request.path === '/users/me') return { user };
    throw new Error(`No stub for ${request.path}`);
  });
  return { calls, list: () => list };
}

async function openAddresses() {
  await renderAuthApp({ signedIn: true, initialUrl: '/settings/addresses' });
  await screen.findByText('My Addresses');
}

async function openAddSheet() {
  await fireEvent.press(screen.getByTestId('addresses-add'));
  return within(await screen.findByTestId('add-address-sheet'));
}

it('lists saved addresses newest first, each with a remove button', async () => {
  addressApi([saved('a', '24 Allen Avenue, Ikeja, Lagos'), saved('b', '8 Bode Thomas Street, Surulere, Lagos')]);
  await openAddresses();
  expect(await screen.findByText('24 Allen Avenue, Ikeja, Lagos')).toBeOnTheScreen();
  expect(screen.getByText('8 Bode Thomas Street, Surulere, Lagos')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Remove 24 Allen Avenue, Ikeja, Lagos' })).toBeOnTheScreen();
  expect(screen.getByText('Save places you get deliveries to. They show up when you post.')).toBeOnTheScreen();
});

it('shows the empty state when nothing is saved', async () => {
  addressApi([]);
  await openAddresses();
  expect(await screen.findByText('No saved addresses')).toBeOnTheScreen();
  expect(screen.getByText('Add one to use it when you post.')).toBeOnTheScreen();
  expect(screen.getByTestId('addresses-add')).toBeEnabled();
});

it('shows an error with Try again when the list fails to load', async () => {
  let fail = true;
  stubApi({
    '/users/me': () => ({ user }),
    '/me/addresses': () => {
      if (fail) throw apiError(500, 'Server error');
      return page([saved('a')]);
    },
  });
  await openAddresses();
  expect(await screen.findByText('We couldn’t load your addresses')).toBeOnTheScreen();
  fail = false;
  await fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByText('Address a, Ikeja, Lagos')).toBeOnTheScreen();
});

it('loads the next page when scrolled to the end', async () => {
  const first = [saved('p0'), saved('p1')];
  const request = stubApi({
    '/users/me': () => ({ user }),
    '/me/addresses': ({ path }) =>
      path.includes('page=2') ? page([saved('last', 'Last address, Yaba, Lagos')], 2, 2, 3) : page(first, 1, 2, 3),
  });
  await openAddresses();
  await screen.findByText('Address p0, Ikeja, Lagos');
  await act(() => fireEvent(screen.getByTestId('addresses-list'), 'onEndReached'));
  expect(await screen.findByText('Last address, Yaba, Lagos')).toBeOnTheScreen();
  expect(request.mock.calls.some(([r]) => r.path.includes('page=2'))).toBe(true);
});

it('saves a typed address, closes the sheet and shows it at the top', async () => {
  const api = addressApi([saved('a', '24 Allen Avenue, Ikeja, Lagos')]);
  await openAddresses();
  await screen.findByText('24 Allen Avenue, Ikeja, Lagos');
  const sheet = await openAddSheet();

  expect(sheet.getByTestId('add-address-save')).toBeDisabled();
  await fireEvent.changeText(sheet.getByTestId('add-address-field'), '  5 Ajose   Adeogun Street,  Victoria Island ');
  expect(sheet.getByTestId('add-address-count')).toHaveTextContent('45/200');
  await fireEvent.press(sheet.getByTestId('add-address-save'));

  expect(await screen.findByText(ADDRESS_SAVED)).toBeOnTheScreen();
  await waitFor(() => expect(screen.queryByTestId('add-address-sheet')).toBeNull());
  expect(api.calls.find((c) => c.method === 'POST')?.body).toEqual({
    address: '5 Ajose Adeogun Street, Victoria Island',
  });
  const cards = screen.getAllByTestId(/^saved-address-[^-]+$/);
  expect(within(cards[0]).getByText('5 Ajose Adeogun Street, Victoria Island')).toBeOnTheScreen();
});

it('checks the length before saving', async () => {
  const api = addressApi([]);
  await openAddresses();
  const sheet = await openAddSheet();
  await fireEvent.changeText(sheet.getByTestId('add-address-field'), 'Ikej');
  await fireEvent.press(sheet.getByTestId('add-address-save'));
  expect(await sheet.findByText(addressMessages.tooShort)).toBeOnTheScreen();
  expect(api.calls.some((c) => c.method === 'POST')).toBe(false);
});

it('shows a repeat under the field and keeps the sheet open', async () => {
  addressApi([saved('a', '24 Allen Avenue, Ikeja, Lagos')]);
  await openAddresses();
  await screen.findByText('24 Allen Avenue, Ikeja, Lagos');
  const sheet = await openAddSheet();
  await fireEvent.changeText(sheet.getByTestId('add-address-field'), '24 ALLEN avenue, Ikeja, Lagos');
  await fireEvent.press(sheet.getByTestId('add-address-save'));
  expect(await sheet.findByText(addressMessages.repeat)).toBeOnTheScreen();
  expect(screen.getByTestId('add-address-sheet')).toBeOnTheScreen();
  expect(screen.queryByText(ADDRESS_SAVED)).toBeNull();
});

it('fills the field from the current location only when asked, and it stays editable', async () => {
  addressApi([]);
  await openAddresses();
  const sheet = await openAddSheet();
  expect(sheet.getByText(LOCATION_HINTS.idle)).toBeOnTheScreen();
  expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();

  location.requestForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.reverseGeocodeAsync.mockResolvedValueOnce(lekki);
  await fireEvent.press(sheet.getByTestId('add-address-location'));

  expect(await sheet.findByText(LOCATION_HINTS.found)).toBeOnTheScreen();
  expect(sheet.getByTestId('add-address-field')).toHaveDisplayValue('12 Admiralty Way, Lekki Phase 1, Lagos');
  await fireEvent.changeText(sheet.getByTestId('add-address-field'), 'Plot 12, Admiralty Way, Lekki Phase 1, Lagos');
  expect(sheet.getByTestId('add-address-field')).toHaveDisplayValue('Plot 12, Admiralty Way, Lekki Phase 1, Lagos');
});

it('says so when the location can’t be found', async () => {
  addressApi([]);
  await openAddresses();
  const sheet = await openAddSheet();
  location.requestForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.reverseGeocodeAsync.mockResolvedValueOnce([] as never);
  await fireEvent.press(sheet.getByTestId('add-address-location'));
  expect(await sheet.findByText(LOCATION_HINTS.failed)).toBeOnTheScreen();
  expect(sheet.getByTestId('add-address-field')).toHaveDisplayValue('');
});

it('says so when location is refused', async () => {
  addressApi([]);
  await openAddresses();
  const sheet = await openAddSheet();
  await fireEvent.press(sheet.getByTestId('add-address-location'));
  expect(await sheet.findByText(LOCATION_HINTS.off)).toBeOnTheScreen();
});

it('removes an address after confirming, and Cancel keeps it', async () => {
  const api = addressApi([
    saved('a', '24 Allen Avenue, Ikeja, Lagos'),
    saved('b', '8 Bode Thomas Street, Surulere, Lagos'),
  ]);
  await openAddresses();
  await fireEvent.press(await screen.findByTestId('saved-address-a-remove'));

  let sheet = within(await screen.findByTestId('remove-address-sheet'));
  expect(sheet.getByText('Remove this address?')).toBeOnTheScreen();
  expect(sheet.getByTestId('remove-address-text')).toHaveTextContent('24 Allen Avenue, Ikeja, Lagos');
  expect(sheet.getByText('Posts you’ve already made keep their address.')).toBeOnTheScreen();
  await fireEvent.press(sheet.getByTestId('remove-address-cancel'));
  await waitFor(() => expect(screen.queryByTestId('remove-address-sheet')).toBeNull());
  expect(api.calls.some((c) => c.method === 'DELETE')).toBe(false);

  await fireEvent.press(screen.getByTestId('saved-address-a-remove'));
  sheet = within(await screen.findByTestId('remove-address-sheet'));
  await fireEvent.press(sheet.getByTestId('remove-address-confirm'));

  expect(await screen.findByText(ADDRESS_REMOVED)).toBeOnTheScreen();
  await waitFor(() => expect(screen.queryByText('24 Allen Avenue, Ikeja, Lagos')).toBeNull());
  expect(screen.getByText('8 Bode Thomas Street, Surulere, Lagos')).toBeOnTheScreen();
  expect(api.calls.find((c) => c.method === 'DELETE')?.path).toBe('/me/addresses/a');
});

it('keeps the sheet open with the error when removing fails', async () => {
  stubApi({
    '/users/me': () => ({ user }),
    '/me/addresses': () => page([saved('a', '24 Allen Avenue, Ikeja, Lagos')]),
    '/me/addresses/a': () => {
      throw apiError(500, 'Server error');
    },
  });
  await openAddresses();
  await fireEvent.press(await screen.findByTestId('saved-address-a-remove'));
  const sheet = within(await screen.findByTestId('remove-address-sheet'));
  await fireEvent.press(sheet.getByTestId('remove-address-confirm'));
  expect(await sheet.findByText(/went wrong|try again/i)).toBeOnTheScreen();
  expect(screen.getByTestId('remove-address-sheet')).toBeOnTheScreen();
  expect(screen.queryByText(ADDRESS_REMOVED)).toBeNull();
});
