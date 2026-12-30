import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { transactionsPage, wallet } from '../../../../../test/order-fixtures';
import { emailError } from '../../../../features/auth/rules';
import type { ApiRequest } from '../../../../lib/api';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

afterEach(() => {
  jest.restoreAllMocks();
  launch.mockReset();
});

function handlers(extra: Record<string, (request: ApiRequest) => unknown> = {}) {
  return {
    '/users/me': (request: ApiRequest) => {
      if (request.method === 'PATCH') return extra.patch?.(request);
      return { user };
    },
    '/me/wallet': () => ({ wallet: wallet() }),
    '/me/wallet/transactions': () => transactionsPage([]),
  };
}

async function openProfile() {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('tab-account'));
  await fireEvent.press(await screen.findByTestId('row-profile'));
  await screen.findByText('Update your details. Your phone number stays the same.');
}

const sent = (api: jest.SpyInstance) => {
  const call = api.mock.calls.find(([request]) => request.method === 'PATCH');
  return call ? (call[0].body as FormData) : null;
};

it('loads the saved details and shows the phone locked', async () => {
  stubApi(handlers());
  await openProfile();
  expect(screen.getByTestId('profile-first-name')).toHaveDisplayValue('Ada');
  expect(screen.getByTestId('profile-last-name')).toHaveDisplayValue('Obi');
  expect(screen.getByTestId('profile-email')).toHaveDisplayValue('ada@mail.com');
  const phone = screen.getByTestId('profile-phone');
  expect(phone).toHaveDisplayValue('+234 803 123 4567');
  expect(phone).toHaveProp('editable', false);
  expect(screen.getByTestId('profile-phone-lock')).toBeOnTheScreen();
  expect(screen.getByText('Your phone number can’t be changed.')).toBeOnTheScreen();
  expect(screen.getByText('Add image')).toBeOnTheScreen();
});

it('keeps Save off until something changes, and off again when it changes back', async () => {
  stubApi(handlers());
  await openProfile();
  const save = screen.getByTestId('profile-save');
  expect(save).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('profile-first-name'), 'Adaeze');
  expect(save).toBeEnabled();
  await fireEvent.changeText(screen.getByTestId('profile-first-name'), 'Ada');
  expect(save).toBeDisabled();
});

it('checks the fields like sign-up', async () => {
  stubApi(handlers());
  await openProfile();
  await fireEvent.changeText(screen.getByTestId('profile-email'), 'ada@');
  await fireEvent(screen.getByTestId('profile-email'), 'blur');
  expect(await screen.findByText(emailError('ada@')!)).toBeOnTheScreen();
  expect(screen.getByTestId('profile-save')).toBeDisabled();
});

it('sends only what changed, then goes back to Account with the new name and a toast', async () => {
  const updated = { ...user, firstName: 'Adaeze', email: 'adaeze@mail.com' };
  const api = stubApi(handlers({ patch: () => ({ user: updated }) }));
  await openProfile();
  await fireEvent.changeText(screen.getByTestId('profile-first-name'), '  Adaeze ');
  await fireEvent.changeText(screen.getByTestId('profile-email'), 'AdaEze@Mail.com');
  await fireEvent.press(screen.getByTestId('profile-save'));

  expect(await screen.findByText('Profile updated')).toBeOnTheScreen();
  expect(screen.getByText('Adaeze Obi')).toBeOnTheScreen();
  expect(screen).toHavePathname('/account');
  const form = sent(api)!;
  expect(form.get('firstName')).toBe('Adaeze');
  expect(form.get('email')).toBe('adaeze@mail.com');
  expect(form.get('lastName')).toBeNull();
  expect(form.get('avatar')).toBeNull();
});

it('shows a taken email under the Email field and stays', async () => {
  stubApi(
    handlers({
      patch: () => {
        throw apiError(409, 'Email taken', { email: 'An account with this email already exists.' });
      },
    }),
  );
  await openProfile();
  await fireEvent.changeText(screen.getByTestId('profile-email'), 'tobi@mail.com');
  await fireEvent.press(screen.getByTestId('profile-save'));
  expect(await screen.findByText('An account with this email already exists.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/settings/profile');
  await fireEvent.changeText(screen.getByTestId('profile-email'), 'tobi2@mail.com');
  expect(screen.queryByText('An account with this email already exists.')).toBeNull();
});

it('shows other failures as a toast and keeps what was typed', async () => {
  stubApi(
    handlers({
      patch: () => {
        throw apiError(500, 'Internal server error');
      },
    }),
  );
  await openProfile();
  await fireEvent.changeText(screen.getByTestId('profile-last-name'), 'Okafor');
  await fireEvent.press(screen.getByTestId('profile-save'));
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen.getByTestId('profile-last-name')).toHaveDisplayValue('Okafor');
});

it('sends a newly picked photo', async () => {
  launch.mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///new.jpg', mimeType: 'image/jpeg', fileSize: 1000, fileName: 'new.jpg' }],
  });
  const api = stubApi(
    handlers({ patch: () => ({ user: { ...user, avatarUrl: 'https://res.cloudinary.com/x/n.jpg' } }) }),
  );
  await openProfile();
  await fireEvent.press(screen.getByTestId('profile-avatar'));
  expect(await screen.findByText('Change image')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('profile-save'));
  expect(await screen.findByText('Profile updated')).toBeOnTheScreen();
  expect(sent(api)!.get('avatar')).not.toBeNull();
  await waitFor(() => expect(screen.getByTestId('account-avatar')).toBeOnTheScreen());
});

it('just leaves on Back, without saving', async () => {
  const api = stubApi(handlers());
  await openProfile();
  await fireEvent.changeText(screen.getByTestId('profile-first-name'), 'Adaeze');
  await fireEvent.press(screen.getByLabelText('Go back'));
  expect(await screen.findByText('Ada Obi')).toBeOnTheScreen();
  expect(sent(api)).toBeNull();
  expect(screen.queryByText('Profile updated')).toBeNull();
});
