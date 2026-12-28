import { fireEvent, render, screen } from '@testing-library/react-native';

import { AvatarPicker } from './AvatarPicker';

it('offers "Add image" with the placeholder when there is no photo', async () => {
  const onPress = jest.fn();
  await render(<AvatarPicker onPress={onPress} testID="avatar" />);
  expect(screen.getByText('Add image')).toBeTruthy();
  expect(screen.queryByTestId('avatar-image')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Add a profile photo'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('shows the photo and "Change image" once one is chosen', async () => {
  await render(<AvatarPicker uri="file:///photo.jpg" onPress={() => {}} testID="avatar" />);
  expect(screen.getByText('Change image')).toBeTruthy();
  expect(screen.getByTestId('avatar-image')).toBeTruthy();
  expect(screen.getByLabelText('Change profile photo')).toBeTruthy();
});

it('shows a photo problem under the label', async () => {
  await render(<AvatarPicker onPress={() => {}} error="Choose a PNG or JPEG image." />);
  expect(screen.getByText('Choose a PNG or JPEG image.')).toBeTruthy();
});

it('does nothing while disabled', async () => {
  const onPress = jest.fn();
  await render(<AvatarPicker onPress={onPress} disabled />);
  await fireEvent.press(screen.getByLabelText('Add a profile photo'));
  expect(onPress).not.toHaveBeenCalled();
});
