import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  it('shows the message and retries once per tap until the retry settles', async () => {
    let finish!: () => void;
    const onRetry = jest.fn(() => new Promise<void>((res) => (finish = res)));
    await render(
      <ErrorState message="We couldn't load your offers. Check your connection and try again." onRetry={onRetry} />,
    );
    expect(screen.getByText('Something went wrong')).toBeOnTheScreen();

    const retry = screen.getByRole('button', { name: 'Try again' });
    await fireEvent.press(retry);
    await fireEvent.press(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(2);
  });
});
