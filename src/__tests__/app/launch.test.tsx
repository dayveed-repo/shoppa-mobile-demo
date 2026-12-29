import { act, screen } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';

import { launchTimeline as t } from '../../features/onboarding/launch-timeline';
import { POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../test/auth-app';

const { setReducedMotion } = jest.requireMock<{ setReducedMotion: (value: boolean) => void }>(
  'react-native-reanimated',
);
const getItem = SecureStore.getItemAsync as jest.Mock;

// Fake timers drive the launch exactly; `findBy` would move them on by itself.
const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const splash = () => screen.queryByTestId('launch-splash');

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  setReducedMotion(false);
});

it('signed out: shows the logo for 1.2 s, then slides it onto onboarding and goes', async () => {
  await renderAuthApp({ launch: true });
  await wait(0);
  expect(splash()).toBeOnTheScreen();
  expect(screen.getByText('Shoppa')).toBeOnTheScreen();

  await wait(t.logoMin - 1);
  expect(splash()).toHaveProp('pointerEvents', 'auto');

  // The hand-over: onboarding takes taps from here, the splash lets them through.
  await wait(1);
  expect(splash()).toHaveProp('pointerEvents', 'none');

  await wait(t.toOnboardingMs);
  expect(splash()).toBeNull();
  expect(screen.getByText('Welcome to Shoppa')).toBeOnTheScreen();
  expect(screen).toHavePathname('/onboarding');
});

it('waits for the stored session, however long it takes', async () => {
  let finishRead: (value: string | null) => void = () => {};
  getItem.mockImplementationOnce(() => new Promise((resolve) => (finishRead = resolve)));
  await renderAuthApp({ launch: true });

  await wait(5000);
  expect(splash()).toHaveProp('pointerEvents', 'auto');

  await act(async () => finishRead(null));
  await wait(0);
  expect(splash()).toHaveProp('pointerEvents', 'none');
  await wait(t.toOnboardingMs);
  expect(splash()).toBeNull();
});

it('signed in: opens in a circle onto the Post tab, then goes', async () => {
  stubApi({ '/users/me': () => ({ user }) });
  await renderAuthApp({ launch: true, signedIn: true });
  await wait(t.logoMin);
  expect(screen.getByTestId('launch-reveal')).toBeOnTheScreen();

  await wait(t.toAppMs - 1);
  expect(splash()).toBeOnTheScreen();
  await wait(1);
  expect(splash()).toBeNull();
  expect(screen.getByText(POST_TAB_GREETING)).toBeOnTheScreen();
});

describe('with Reduce Motion on', () => {
  beforeEach(() => setReducedMotion(true));

  it('signed out: no slide, onboarding takes over at once', async () => {
    await renderAuthApp({ launch: true });
    await wait(t.logoMin);
    await wait(0);
    expect(splash()).toBeNull();
    // "Welcome to Shoppa" fades in at its time; until then screen readers skip it.
    await wait(t.intro.eyebrow);
    expect(screen.getByText('Welcome to Shoppa')).toBeOnTheScreen();
  });

  it('signed in: fades out, no circle', async () => {
    stubApi({ '/users/me': () => ({ user }) });
    await renderAuthApp({ launch: true, signedIn: true });
    await wait(t.logoMin);
    expect(screen.queryByTestId('launch-reveal')).toBeNull();
    expect(splash()).toBeOnTheScreen();
    await wait(t.reducedFadeMs);
    expect(splash()).toBeNull();
  });
});
