import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';

import { Toast, useToast } from './Toast';

it('renders nothing without a message', async () => {
  await render(<Toast message={null} testID="toast" />);
  expect(screen.queryByTestId('toast')).toBeNull();
});

it('shows the message as an alert', async () => {
  await render(<Toast message="Incorrect Code" testID="toast" />);
  expect(screen.getByText('Incorrect Code')).toBeTruthy();
  expect(screen.getByTestId('toast')).toHaveProp('accessibilityRole', 'alert');
  expect(screen.getByTestId('toast')).toHaveProp('className', expect.stringContaining('bg-danger'));
});

it('has an info style', async () => {
  await render(<Toast message="Code sent" tone="info" testID="toast" />);
  expect(screen.getByTestId('toast')).toHaveProp('className', expect.stringContaining('bg-ink-strong'));
});

it('uses the tone’s icon unless another is given', async () => {
  await render(<Toast message="Code sent" tone="info" testID="toast" />);
  expect(screen.getByTestId('toast-icon-check-circle', { includeHiddenElements: true })).toBeTruthy();
  await render(<Toast message="Chat is coming soon" tone="info" icon="message" testID="toast" />);
  expect(screen.getByTestId('toast-icon-message', { includeHiddenElements: true })).toBeTruthy();
});

function Harness() {
  const { toast, show } = useToast(3000);
  return (
    <View>
      <Pressable onPress={() => show('Incorrect Code')}>
        <Text>show</Text>
      </Pressable>
      <Pressable onPress={() => show('Code sent', 'info')}>
        <Text>info</Text>
      </Pressable>
      <Toast {...toast} testID="toast" />
    </View>
  );
}

it('useToast hides the toast after 3 seconds', async () => {
  jest.useFakeTimers();
  await render(<Harness />);
  await fireEvent.press(screen.getByText('show'));
  expect(screen.getByText('Incorrect Code')).toBeTruthy();
  await act(async () => jest.advanceTimersByTime(2999));
  expect(screen.getByText('Incorrect Code')).toBeTruthy();
  await act(async () => jest.advanceTimersByTime(1));
  expect(screen.queryByTestId('toast')).toBeNull();
  jest.useRealTimers();
});

it('a new toast replaces the old one and restarts the timer', async () => {
  jest.useFakeTimers();
  await render(<Harness />);
  await fireEvent.press(screen.getByText('show'));
  await act(async () => jest.advanceTimersByTime(2000));
  await fireEvent.press(screen.getByText('info'));
  expect(screen.queryByText('Incorrect Code')).toBeNull();
  await act(async () => jest.advanceTimersByTime(2000));
  expect(screen.getByText('Code sent')).toBeTruthy();
  jest.useRealTimers();
});
