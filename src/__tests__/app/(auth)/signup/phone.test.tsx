import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { apiError, renderAuthApp, stubApi } from '../../../../../test/auth-app';

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const typePhone = async (value: string) => {
  await fireEvent.changeText(screen.getByTestId('phone-input'), value);
};
const pressContinue = () => fireEvent.press(screen.getByText('Continue'));

const happyApi = (overrides: Record<string, () => unknown> = {}) =>
  stubApi({
    '/auth/otp/request': () => ({ expiresInSeconds: 30 }),
    '/auth/otp/verify': () => ({ signupToken: 'pass-1' }),
    ...overrides,
  });

async function openSheet(api = happyApi()) {
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await typePhone('0803 123 4567');
  await pressContinue();
  await screen.findByText('Verify your Phone Number');
  return api;
}

it('keeps Continue disabled until the number is a valid Nigerian one', async () => {
  happyApi();
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  expect(screen.getByTestId('phone-continue')).toBeDisabled();
  await typePhone('0803');
  expect(screen.getByTestId('phone-continue')).toBeDisabled();
  await typePhone('08031234567');
  expect(screen.getByTestId('phone-continue')).toBeEnabled();
});

it('explains an invalid number once the user leaves the field', async () => {
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await typePhone('0803');
  expect(screen.queryByText('Enter a valid Nigerian phone number.')).toBeNull();
  await fireEvent(screen.getByTestId('phone-input'), 'blur');
  expect(screen.getByText('Enter a valid Nigerian phone number.')).toBeOnTheScreen();
});

it('links to Log in', async () => {
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await fireEvent.press(screen.getByText('Log in'));
  expect(await screen.findByText('Log in to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/login');
});

it('sends the number in E.164 and opens the code sheet', async () => {
  const api = await openSheet();
  expect(api).toHaveBeenCalledWith(expect.objectContaining({ path: '/auth/otp/request', body: { phone: '+2348031234567' } }));
  expect(screen.getByText('0:30')).toBeOnTheScreen();
});

it('shows a taken number under the field', async () => {
  happyApi({
    '/auth/otp/request': () => {
      throw apiError(409, 'This phone number already has an account. Log in instead.', { phone: 'x' });
    },
  });
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await typePhone('08031234567');
  await pressContinue();
  expect(await screen.findByText('This phone number already has an account. Log in instead.')).toBeOnTheScreen();
  expect(screen.queryByText('Verify your Phone Number')).toBeNull();
});

it('shows a connection problem under the button, and Continue works again', async () => {
  let calls = 0;
  happyApi({
    '/auth/otp/request': () => {
      calls += 1;
      if (calls === 1) throw new TypeError('Network request failed');
      return { expiresInSeconds: 30 };
    },
  });
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await typePhone('08031234567');
  await pressContinue();
  expect(await screen.findByText(/You're offline/)).toBeOnTheScreen();
  await pressContinue();
  expect(await screen.findByText('Verify your Phone Number')).toBeOnTheScreen();
});

it('sends only one request when Continue is tapped twice', async () => {
  let release: () => void = () => {};
  const api = happyApi({
    '/auth/otp/request': () => new Promise((resolve) => (release = () => resolve({ expiresInSeconds: 30 }))),
  });
  await renderAuthApp({ initialUrl: '/signup/phone' });
  await screen.findByText('Sign up to Shoppa');
  await typePhone('08031234567');
  await pressContinue();
  await fireEvent.press(screen.getByTestId('phone-continue'));
  await act(async () => release());
  await screen.findByText('Verify your Phone Number');
  expect(api.mock.calls.filter(([r]) => r.path === '/auth/otp/request')).toHaveLength(1);
});

it('a wrong code turns the boxes red and shows "Incorrect Code"', async () => {
  await openSheet(
    happyApi({
      '/auth/otp/verify': () => {
        throw apiError(401, 'Incorrect code.');
      },
    }),
  );
  await fireEvent.changeText(screen.getByTestId('code-input'), '111111');
  expect(await screen.findByText('Incorrect Code')).toBeOnTheScreen();
  expect(screen.getByTestId('code-input-box-1')).toHaveProp('className', expect.stringContaining('border-danger-border'));

  // Editing the code clears the red outline.
  await fireEvent.changeText(screen.getByTestId('code-input'), '1');
  expect(screen.getByTestId('code-input-box-1')).not.toHaveProp('className', expect.stringContaining('border-danger-border'));
});

it('the right code moves on to Create a Profile', async () => {
  const api = await openSheet();
  await fireEvent.changeText(screen.getByTestId('code-input'), '123456');
  expect(await screen.findByText('Create a Profile')).toBeOnTheScreen();
  expect(api).toHaveBeenCalledWith(
    expect.objectContaining({ path: '/auth/otp/verify', body: { phone: '+2348031234567', code: '123456' } }),
  );
  expect(screen).toHavePathname('/signup/profile');
});

it('counts down, then offers Resend, which sends a new code', async () => {
  jest.useFakeTimers();
  const api = await openSheet();
  for (let i = 0; i < 4; i += 1) await act(async () => jest.advanceTimersByTime(1000));
  expect(screen.getByText('0:26')).toBeOnTheScreen();
  for (let i = 0; i < 26; i += 1) await act(async () => jest.advanceTimersByTime(1000));
  await fireEvent.press(screen.getByText('Resend'));
  await waitFor(() => expect(screen.getByText('We sent you a new code')).toBeOnTheScreen());
  expect(api.mock.calls.filter(([r]) => r.path === '/auth/otp/request')).toHaveLength(2);
  expect(screen.getByText('0:30')).toBeOnTheScreen();
});

it('closing the sheet keeps the user on the phone step', async () => {
  await openSheet();
  await fireEvent.press(screen.getByLabelText('Close'));
  await waitFor(() => expect(screen.queryByText('Verify your Phone Number')).toBeNull());
  expect(screen.getByText('Sign up to Shoppa')).toBeOnTheScreen();
});
