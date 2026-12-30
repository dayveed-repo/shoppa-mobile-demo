import * as SecureStore from 'expo-secure-store';
import { fireEvent, screen } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { transactionsPage, wallet } from '../../../../../test/order-fixtures';
import type { ApiRequest } from '../../../../lib/api';

const store = SecureStore as unknown as { __store: Map<string, string> };

afterEach(() => jest.restoreAllMocks());

type Handler = (request: ApiRequest) => unknown;

function handlers(extra: Record<string, Handler> = {}) {
  return {
    '/users/me': () => ({ user }),
    '/me/wallet': () => ({ wallet: wallet() }),
    '/me/wallet/transactions': () => transactionsPage([]),
    '/me/password/code': () => ({ expiresInSeconds: 30 }),
    '/me/password/verify': ({ body }: ApiRequest) => {
      if ((body as { code: string }).code !== '123456') throw apiError(401, 'Incorrect code.');
      return { resetToken: 'reset-1' };
    },
    '/me/password': () => ({ accessToken: 'a2', refreshToken: 'r2' }),
    ...extra,
  };
}

async function openAccount() {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('tab-account'));
  await screen.findByText('Ada Obi');
}

async function openNewPassword() {
  await openAccount();
  await fireEvent.press(screen.getByTestId('row-forgot-password'));
  await fireEvent.changeText(await screen.findByTestId('code-input'), '123456');
  await screen.findByText('Set a new password');
}

async function typePasswords(password: string, confirm: string) {
  await fireEvent.changeText(screen.getByTestId('new-password'), password);
  await fireEvent(screen.getByTestId('new-password'), 'blur');
  await fireEvent.changeText(screen.getByTestId('new-password-confirm'), confirm);
}

it('asks for a code, then opens "Verify it’s you" with the masked phone', async () => {
  const api = stubApi(handlers());
  await openAccount();
  await fireEvent.press(screen.getByTestId('row-forgot-password'));
  expect(await screen.findByText('Verify it’s you')).toBeOnTheScreen();
  expect(screen.getByText('Enter the 6-digit code we sent to +234 803 ••• 4567')).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', path: '/me/password/code' }));
});

it('shows a toast when the code can’t be sent, and no sheet', async () => {
  stubApi(
    handlers({
      '/me/password/code': () => {
        throw apiError(500, 'Internal server error');
      },
    }),
  );
  await openAccount();
  await fireEvent.press(screen.getByTestId('row-forgot-password'));
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen.queryByText('Verify it’s you')).toBeNull();
});

it('says a wrong code is incorrect and stays on the sheet', async () => {
  stubApi(handlers());
  await openAccount();
  await fireEvent.press(screen.getByTestId('row-forgot-password'));
  await fireEvent.changeText(await screen.findByTestId('code-input'), '111111');
  expect(await screen.findByText('Incorrect Code')).toBeOnTheScreen();
  expect(screen.queryByText('Set a new password')).toBeNull();
});

it('opens the new password screen with the pass after the right code', async () => {
  stubApi(handlers());
  await openNewPassword();
  expect(screen).toHavePathname('/settings/new-password');
  expect(screen).toHaveSearchParams({ resetToken: 'reset-1' });
  expect(screen.getByTestId('new-password-save')).toBeDisabled();
});

it('applies the sign-up password rules', async () => {
  stubApi(handlers());
  await openNewPassword();
  await typePasswords('password1', 'password1');
  expect(await screen.findByText('Your password needs at least 1 uppercase letter.')).toBeOnTheScreen();
  expect(screen.getByTestId('new-password-save')).toBeDisabled();
});

it('says when the passwords don’t match, and enables Save once they do', async () => {
  stubApi(handlers());
  await openNewPassword();
  await typePasswords('Password1', 'Password2');
  expect(await screen.findByText('Passwords don’t match')).toBeOnTheScreen();
  expect(screen.getByTestId('new-password-save')).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('new-password-confirm'), 'Password1');
  expect(screen.queryByText('Passwords don’t match')).toBeNull();
  expect(screen.getByTestId('new-password-save')).toBeEnabled();
});

it('saves the password, keeps this phone signed in with the new tokens, and says so on Account', async () => {
  const api = stubApi(handlers());
  await openNewPassword();
  await typePasswords('Password1', 'Password1');
  await fireEvent.press(screen.getByTestId('new-password-save'));

  expect(await screen.findByText('Password changed. Other devices have been signed out.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/account');
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({ path: '/me/password', body: { resetToken: 'reset-1', password: 'Password1' } }),
  );
  expect(store.__store.get('shoppa.session')).toContain('r2');
});

it('goes back to Account when the pass has expired or was used', async () => {
  stubApi(
    handlers({
      '/me/password': () => {
        throw apiError(401, 'Your code has expired. Request a new one.');
      },
    }),
  );
  await openNewPassword();
  await typePasswords('Password1', 'Password1');
  await fireEvent.press(screen.getByTestId('new-password-save'));
  expect(await screen.findByText('Your code has expired. Tap Forgot Password to get a new one.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/account');
  expect(screen.getByText('Ada Obi')).toBeOnTheScreen();
});

it('shows other failures under the button and keeps the passwords', async () => {
  stubApi(
    handlers({
      '/me/password': () => {
        throw apiError(500, 'Internal server error');
      },
    }),
  );
  await openNewPassword();
  await typePasswords('Password1', 'Password1');
  await fireEvent.press(screen.getByTestId('new-password-save'));
  expect(await screen.findByText('Something went wrong on our side. Please try again.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/settings/new-password');
  expect(screen.getByTestId('new-password')).toHaveDisplayValue('Password1');
});
