import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './Button';

function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('Button', () => {
  it('calls onPress and shows the label', async () => {
    const onPress = jest.fn();
    await render(<Button label="Continue" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows the loader and is busy while the promise is pending', async () => {
    const work = deferred();
    await render(<Button label="Pay" loadingLabel="Paying…" onPress={() => work.promise} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));

    const button = screen.getByRole('button', { name: 'Paying…' });
    expect(screen.getByTestId('inline-loader')).toBeOnTheScreen();
    expect(button).toBeBusy();
    expect(button).toBeDisabled();

    await act(async () => work.resolve());
    expect(screen.queryByTestId('inline-loader')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pay' })).toBeEnabled();
  });

  it('ignores a second press while the first is still running', async () => {
    const work = deferred();
    const onPress = jest.fn(() => work.promise);
    await render(<Button label="Pay" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Pay' });

    await fireEvent.press(button);
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);

    await act(async () => work.resolve());
  });

  it('blocks a fast double tap on a synchronous handler', async () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    await render(<Button label="Send offer" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Send offer' });

    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);

    await act(async () => jest.advanceTimersByTime(500));
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('is enabled again after a failure so the user can retry', async () => {
    const work = deferred();
    const onPress = jest.fn(() => work.promise);
    await render(<Button label="Pay" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));

    await act(async () => work.reject(new Error('Network down')));
    const button = screen.getByRole('button', { name: 'Pay' });
    expect(button).toBeEnabled();
    expect(button).not.toBeBusy();

    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('uses the loading prop (mutation isPending) and ignores presses', async () => {
    const onPress = jest.fn();
    await render(<Button label="Top up" loading onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Top up' });
    expect(button).toBeBusy();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does nothing when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Continue" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows the error message under the button', async () => {
    await render(<Button label="Pay" error="Your wallet balance is too low." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Your wallet balance is too low.');
  });
});
