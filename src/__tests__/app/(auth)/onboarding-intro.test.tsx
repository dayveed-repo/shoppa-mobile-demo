import { act, fireEvent, screen } from 'expo-router/testing-library';
import { StyleSheet } from 'react-native';

import { launchTimeline as t } from '../../../features/onboarding/launch-timeline';
import { renderAuthApp, stubApi, user } from '../../../../test/auth-app';

const { setReducedMotion } = jest.requireMock<{ setReducedMotion: (value: boolean) => void }>(
  'react-native-reanimated',
);

const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const flatStyle = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style);
const bagOpacity = () =>
  StyleSheet.flatten(screen.getByTestId('onboarding-bag', { includeHiddenElements: true }).parent?.props.style)
    ?.opacity;

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  setReducedMotion(false);
});

it('on launch, its buttons take no taps until they appear', async () => {
  await renderAuthApp({ launch: true });
  await wait(t.logoMin);
  expect(screen.getByTestId('onboarding-reveal-account', { includeHiddenElements: true })).toHaveProp(
    'pointerEvents',
    'none',
  );

  // The Login and Sign Up row appears 610 ms after the hand-over.
  await wait(t.intro.actions[2] - 1);
  expect(screen.getByTestId('onboarding-reveal-account', { includeHiddenElements: true })).toHaveProp(
    'pointerEvents',
    'none',
  );
  await wait(1);
  expect(screen.getByTestId('onboarding-reveal-account')).toHaveProp('pointerEvents', 'auto');

  await fireEvent.press(screen.getByTestId('onboarding-signup'));
  await wait(0);
  expect(screen).toHavePathname('/signup/phone');
});

it('keeps its own bag hidden until the splash logo has landed on it', async () => {
  await renderAuthApp({ launch: true });
  await wait(t.logoMin);
  expect(bagOpacity()).toBe(0);
  await wait(t.toOnboardingMs);
  expect(screen.queryByTestId('launch-splash')).toBeNull();
  expect(bagOpacity()).toBe(1);
});

it('plays the build-in once: after logging out it is simply there', async () => {
  stubApi({ '/users/me': () => ({ user }), '/auth/logout': () => undefined });
  await renderAuthApp({ launch: true, signedIn: true });
  await wait(t.logoMin);
  await wait(t.toAppMs);
  expect(screen.queryByTestId('launch-splash')).toBeNull();

  await fireEvent.press(screen.getByTestId('tab-account'));
  await wait(0);
  await fireEvent.press(screen.getByText('Log out'));
  await wait(0);
  await wait(0);

  expect(screen.getByText('Welcome to Shoppa')).toBeOnTheScreen();
  expect(screen.getByTestId('onboarding-reveal-apple')).toHaveProp('pointerEvents', 'auto');
  expect(screen.getByTestId('onboarding-reveal-account')).toHaveProp('pointerEvents', 'auto');
  expect(bagOpacity()).toBe(1);
});

it('rises into place on launch, with the flowers drifting', async () => {
  await renderAuthApp({ launch: true });
  await wait(t.logoMin);
  expect(flatStyle('onboarding-reveal-headline').transform).toEqual([
    { translateY: t.intro.headlineRise },
    { scale: 1 },
  ]);
  expect(screen.getByTestId('onboarding-flowers', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('with Reduce Motion: nothing moves and the flowers stay still', async () => {
  setReducedMotion(true);
  await renderAuthApp({ launch: true });
  await wait(t.logoMin);
  await wait(0);
  expect(flatStyle('onboarding-reveal-headline').transform).toEqual([{ translateY: 0 }, { scale: 1 }]);
  expect(screen.getByTestId('onboarding-flowers-still', { includeHiddenElements: true })).toBeOnTheScreen();
});
