import * as Location from 'expo-location';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import type { AddressPage, SavedAddress } from '@/features/address/address-api';
import type { ApiRequest } from '@/lib/api';

import { apiError, renderAuthApp, stubApi } from '../../../../../test/auth-app';
import { SAVED_TO_MY_ADDRESSES } from '../../../../app/(app)/create-post/address';

const location = Location as jest.Mocked<typeof Location>;
const granted = { granted: true, canAskAgain: true, status: 'granted' } as never;
const lekki = [{ streetNumber: '12', street: 'Admiralty Way', district: 'Lekki Phase 1', city: 'Lagos', region: 'Lagos' }] as never;

const saved = (id: string, address: string): SavedAddress => ({ id, address, createdAt: '2026-12-30T10:00:00.000Z' });
const page = (addresses: SavedAddress[]): AddressPage => ({
  addresses,
  page: 1,
  limit: 20,
  total: addresses.length,
  totalPages: addresses.length ? 1 : 0,
});
const allen = saved('a', '24 Allen Avenue, Ikeja, Lagos');
const bode = saved('b', '8 Bode Thomas Street, Surulere, Lagos');

/** /me/addresses answers `list`; a POST saves and returns the new one. */
function addressesApi(list: SavedAddress[] = [allen, bode]) {
  const posts: ApiRequest[] = [];
  stubApi({
    '/me/addresses': (request) => {
      if (request.method === 'POST') {
        posts.push(request);
        return { address: saved('new', (request.body as { address: string }).address) };
      }
      return page(list);
    },
  });
  return posts;
}

beforeEach(() => {
  addressesApi();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

async function openAddress() {
  await renderAuthApp({
    signedIn: true,
    initialUrl: '/create-post/address',
    postDraft: { category: 'Food', note: 'Blend the pepper.', budget: 50_000, paymentType: 'FULL' },
  });
  await screen.findByText('Add a delivery address');
}

const openSheet = () => fireEvent.press(screen.getByTestId('address-field'));

it('shows step 5 of 5 with Continue off until an address is chosen', async () => {
  await openAddress();
  expect(screen.getByLabelText('Step 5 of 5')).toBeOnTheScreen();
  expect(screen.getByText('This is where your order will be delivered.')).toBeOnTheScreen();
  expect(screen.getByTestId('address-continue')).toBeDisabled();
});

it('lists my saved addresses; choosing one fills the field', async () => {
  await openAddress();
  await openSheet();
  const sheet = within(screen.getByTestId('address-sheet'));
  expect(await sheet.findByLabelText('24 Allen Avenue, Ikeja, Lagos, SAVED ADDRESS')).toBeOnTheScreen();
  expect(sheet.getByLabelText('8 Bode Thomas Street, Surulere, Lagos, SAVED ADDRESS')).toBeOnTheScreen();
  expect(sheet.queryByText('IKEJA CITY MALL')).toBeNull();
  await fireEvent.press(sheet.getByTestId('address-saved-b'));
  expect(screen.queryByTestId('address-sheet')).toBeNull();
  expect(screen.getByText('8 Bode Thomas Street, Surulere, Lagos')).toBeOnTheScreen();
  expect(screen.queryByTestId('address-saved-note')).toBeNull();
  expect(screen.getByTestId('address-continue')).toBeEnabled();
});

it('keeps the current location first and says so when nothing is saved', async () => {
  addressesApi([]);
  await openAddress();
  await openSheet();
  expect(
    await screen.findByText('No saved addresses yet. Add one and it’s kept in My Addresses for next time.'),
  ).toBeOnTheScreen();
  expect(screen.getByText('Use my current location')).toBeOnTheScreen();
});

it('offers Retry when the saved addresses fail to load', async () => {
  let fail = true;
  stubApi({
    '/me/addresses': () => {
      if (fail) throw apiError(500, 'Server error');
      return page([allen]);
    },
  });
  await openAddress();
  await openSheet();
  expect(await screen.findByText('We couldn’t load your addresses.')).toBeOnTheScreen();
  expect(screen.getByText('Use my current location')).toBeOnTheScreen();
  fail = false;
  await fireEvent.press(screen.getByText('Retry'));
  expect(await screen.findByTestId('address-saved-a')).toBeOnTheScreen();
});

it('puts the current location first when location is allowed', async () => {
  location.getForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.reverseGeocodeAsync.mockResolvedValueOnce(lekki);
  await openAddress();
  await openSheet();
  const current = await screen.findByLabelText('12 Admiralty Way, Lekki Phase 1, Lagos, CURRENT LOCATION');
  await fireEvent.press(current);
  expect(screen.getByText('12 Admiralty Way, Lekki Phase 1, Lagos')).toBeOnTheScreen();
  expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
});

it('asks for location only when the buyer taps "Use my current location"', async () => {
  await openAddress();
  await openSheet();
  expect(await screen.findByText('Use my current location')).toBeOnTheScreen();
  expect(screen.getByText('Location is off. Tap to allow it, or pick an address below.')).toBeOnTheScreen();
  expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();

  location.requestForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.reverseGeocodeAsync.mockResolvedValueOnce(lekki);
  await fireEvent.press(screen.getByTestId('address-current'));
  expect(await screen.findByText('12 Admiralty Way, Lekki Phase 1, Lagos')).toBeOnTheScreen();
});

it('opens Settings when location was refused for good', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  location.requestForegroundPermissionsAsync.mockResolvedValueOnce({
    granted: false,
    canAskAgain: false,
    status: 'denied',
  } as never);
  await openAddress();
  await openSheet();
  await fireEvent.press(await screen.findByTestId('address-current'));
  await waitFor(() => expect(openSettings).toHaveBeenCalled());
  expect(screen.getByText('Use my current location')).toBeOnTheScreen();
});

it('offers to try again when the location cannot be found', async () => {
  location.getForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.getCurrentPositionAsync.mockRejectedValueOnce(new Error('Location services are off'));
  await openAddress();
  await openSheet();
  expect(await screen.findByText('We couldn’t find your location')).toBeOnTheScreen();

  location.reverseGeocodeAsync.mockResolvedValueOnce(lekki);
  await fireEvent.press(screen.getByTestId('address-current'));
  expect(await screen.findByText('12 Admiralty Way, Lekki Phase 1, Lagos')).toBeOnTheScreen();
});

it('"Add new address" saves to My Addresses and chooses it', async () => {
  const posts = addressesApi();
  await openAddress();
  await openSheet();
  await fireEvent.press(screen.getByTestId('address-add-new'));
  const sheet = within(await screen.findByTestId('add-address-sheet'));
  await fireEvent.changeText(sheet.getByTestId('add-address-field'), '5 Ajose Adeogun Street, Victoria Island, Lagos');
  await fireEvent.press(sheet.getByTestId('add-address-save'));

  await waitFor(() => expect(screen.queryByTestId('add-address-sheet')).toBeNull());
  expect(screen.queryByTestId('address-sheet')).toBeNull();
  expect(screen.getByText('5 Ajose Adeogun Street, Victoria Island, Lagos')).toBeOnTheScreen();
  expect(screen.getByTestId('address-saved-note')).toHaveTextContent(SAVED_TO_MY_ADDRESSES);
  expect(posts).toHaveLength(1);
  expect(screen.getByTestId('address-continue')).toBeEnabled();
});

it('uses the current location for this post only, without saving it', async () => {
  const posts = addressesApi();
  location.getForegroundPermissionsAsync.mockResolvedValueOnce(granted);
  location.reverseGeocodeAsync.mockResolvedValueOnce(lekki);
  await openAddress();
  await openSheet();
  await fireEvent.press(await screen.findByLabelText('12 Admiralty Way, Lekki Phase 1, Lagos, CURRENT LOCATION'));
  expect(screen.getByText('12 Admiralty Way, Lekki Phase 1, Lagos')).toBeOnTheScreen();
  expect(posts).toHaveLength(0);
});

it('moves on to the review', async () => {
  await openAddress();
  await openSheet();
  await fireEvent.press(await screen.findByTestId('address-saved-a'));
  await fireEvent.press(screen.getByTestId('address-continue'));
  expect(await screen.findByText('Ready to get offers?')).toBeOnTheScreen();
});
