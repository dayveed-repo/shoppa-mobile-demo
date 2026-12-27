import { act, render, screen } from '@testing-library/react-native';

import { BrandLoader } from './BrandLoader';

// Test helper from test/reanimated-mock.js (the Jest mock of Reanimated).
const { setReducedMotion } = jest.requireMock<{
  setReducedMotion: (value: boolean) => void;
}>('react-native-reanimated');

describe('BrandLoader', () => {
  afterEach(() => setReducedMotion(false));

  describe('timing', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('waits 300 ms before appearing so fast loads never flash it', async () => {
      await render(<BrandLoader message="Loading your lists…" />);
      expect(screen.queryByRole('progressbar')).toBeNull();

      await act(async () => jest.advanceTimersByTime(299));
      expect(screen.queryByRole('progressbar')).toBeNull();

      await act(async () => jest.advanceTimersByTime(1));
      expect(screen.getByRole('progressbar', { name: 'Loading your lists…' })).toBeOnTheScreen();
      expect(screen.getByText('Loading your lists…')).toBeOnTheScreen();
    });

    it('switches to the slow message after 3 seconds', async () => {
      await render(<BrandLoader message="Loading your lists…" delayMs={0} />);
      await act(async () => jest.advanceTimersByTime(3000));
      expect(screen.getByText('Still working, almost there…')).toBeOnTheScreen();
    });
  });

  it('breathes when motion is allowed', async () => {
    await render(<BrandLoader delayMs={0} />);
    expect(screen.getByTestId('brand-loader-breathe')).toBeOnTheScreen();
  });

  it('only fades when Reduce Motion is on', async () => {
    setReducedMotion(true);
    await render(<BrandLoader delayMs={0} />);
    expect(screen.getByTestId('brand-loader-reduced')).toBeOnTheScreen();
  });

  it('has no text in the compact size', async () => {
    await render(<BrandLoader size="compact" message="Loading" delayMs={0} />);
    expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeOnTheScreen();
    expect(screen.queryByText('Loading')).toBeNull();
  });
});
