import { fireEvent, screen } from 'expo-router/testing-library';

import { APPLE_SOON, GOOGLE_SOON, PRIVACY_SOON, TERMS_SOON } from '../../../features/onboarding/onboarding-copy';
import { renderAuthApp } from '../../../../test/auth-app';

afterEach(() => jest.restoreAllMocks());

async function openOnboarding() {
  await renderAuthApp();
  await screen.findByText('Welcome to Shoppa');
}

it('shows the Figma onboarding: photo, flowers, headline, buttons and the legal line', async () => {
  await openOnboarding();
  expect(screen.getByRole('header', { name: 'Post What You Need\nLet Shoppers Do the Rest' })).toBeOnTheScreen();
  expect(screen.getByTestId('onboarding-photo', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByTestId('onboarding-flowers', { includeHiddenElements: true })).toBeOnTheScreen();
  for (const label of ['Sign up with Apple', 'Sign up with Google', 'Login', 'Sign Up']) {
    expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
  }
  expect(screen.getByRole('link', { name: 'Terms and Conditions' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'Privacy Policy' })).toBeOnTheScreen();
});

it('Sign Up opens phone step 1, whose back button returns to onboarding', async () => {
  await openOnboarding();
  await fireEvent.press(screen.getByTestId('onboarding-signup'));
  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/signup/phone');

  await fireEvent.press(screen.getByLabelText('Go back'));
  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
});

it('Login opens Log in, whose back button returns to onboarding', async () => {
  await openOnboarding();
  await fireEvent.press(screen.getByTestId('onboarding-login'));
  expect(await screen.findByText('Log in to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/login');

  await fireEvent.press(screen.getByLabelText('Go back'));
  expect(await screen.findByText('Welcome to Shoppa')).toBeOnTheScreen();
});

it.each([
  ['onboarding-apple', APPLE_SOON],
  ['onboarding-google', GOOGLE_SOON],
  ['onboarding-terms', TERMS_SOON],
  ['onboarding-privacy', PRIVACY_SOON],
])('%s says it is coming soon', async (testID, message) => {
  await openOnboarding();
  await fireEvent.press(screen.getByTestId(testID));
  expect(await screen.findByText(message)).toBeOnTheScreen();
  expect(screen).toHavePathname('/onboarding');
});
