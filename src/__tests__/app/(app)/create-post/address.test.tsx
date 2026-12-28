import * as Location from 'expo-location';
import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { renderAuthApp, stubApi } from '../../../../../test/auth-app';

const location = Location as jest.Mocked<typeof Location>;
const granted = { granted: true, canAskAgain: true, status: 'granted' } as never;
const lekki = [{ streetNumber: '12', street: 'Admiralty Way', district: 'Lekki Phase 1', city: 'Lagos', region: 'Lagos' }] as never;

beforeEach(() => {
  stubApi({});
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

it('lists the five places; choosing one fills the field', async () => {
  await openAddress();
  await openSheet();
  const sheet = within(screen.getByTestId('address-sheet'));
  for (const label of ['IKEJA CITY MALL', 'THE PALMS', 'EKO HOTEL', 'NATIONAL THEATRE', 'TRANSCORP HILTON']) {
    expect(sheet.getByText(label)).toBeOnTheScreen();
  }
  await fireEvent.press(sheet.getByTestId('address-national-theatre'));
  expect(screen.queryByTestId('address-sheet')).toBeNull();
  expect(screen.getByText('National Theatre, Iganmu, Lagos')).toBeOnTheScreen();
  expect(screen.getByTestId('address-continue')).toBeEnabled();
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

it('"Add new address" searches only the five places, with an empty state', async () => {
  await openAddress();
  await openSheet();
  await fireEvent.press(screen.getByTestId('address-add-new'));
  const sheet = within(screen.getByTestId('address-search-sheet'));
  await fireEvent.changeText(sheet.getByTestId('address-search'), 'lekki');
  expect(sheet.getByTestId('address-result-the-palms')).toBeOnTheScreen();
  expect(sheet.queryByTestId('address-result-eko-hotel')).toBeNull();

  await fireEvent.changeText(sheet.getByTestId('address-search'), 'kano');
  expect(sheet.getByTestId('address-search-empty')).toBeOnTheScreen();

  await fireEvent.changeText(sheet.getByTestId('address-search'), 'abuja');
  await fireEvent.press(sheet.getByTestId('address-result-transcorp-hilton'));
  expect(screen.queryByTestId('address-search-sheet')).toBeNull();
  expect(screen.getByText('Transcorp Hilton, 1 Aguiyi Ironsi Street, Maitama, Abuja')).toBeOnTheScreen();
});

it('moves on to the review', async () => {
  await openAddress();
  await openSheet();
  await fireEvent.press(screen.getByTestId('address-eko-hotel'));
  await fireEvent.press(screen.getByTestId('address-continue'));
  expect(await screen.findByText('Ready to get offers?')).toBeOnTheScreen();
});
