import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsRow } from './SettingsRow';

it('calls onPress and shows the chevron', async () => {
  const onPress = jest.fn();
  await render(<SettingsRow icon="lock" label="Forgot Password" onPress={onPress} testID="row" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Forgot Password' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('row-loader')).toBeNull();
});

it('shows the loader in place of the chevron and blocks taps while loading', async () => {
  const onPress = jest.fn();
  await render(<SettingsRow icon="lock" label="Forgot Password" onPress={onPress} loading testID="row" />);
  expect(screen.getByTestId('row-loader')).toBeOnTheScreen();
  const row = screen.getByTestId('row');
  expect(row).toBeDisabled();
  expect(row).toHaveProp('accessibilityState', expect.objectContaining({ busy: true }));
  await fireEvent.press(row);
  expect(onPress).not.toHaveBeenCalled();
});

it('marks a row that is coming soon', async () => {
  await render(<SettingsRow icon="feedback" label="Feedback" soon onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Feedback, coming soon' })).toBeOnTheScreen();
  expect(screen.getByText('Soon')).toBeOnTheScreen();
});
