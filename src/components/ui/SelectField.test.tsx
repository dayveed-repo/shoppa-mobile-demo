import { fireEvent, render, screen } from '@testing-library/react-native';

import { SelectField } from './SelectField';

it('shows the placeholder until a value is chosen, and opens on press', async () => {
  const onPress = jest.fn();
  const { rerender } = await render(
    <SelectField label="Category" placeholder="Select your category" onPress={onPress} />,
  );
  expect(screen.getByText('Select your category')).toHaveProp('className', expect.stringContaining('text-grey-200'));
  await fireEvent.press(screen.getByLabelText('Category: Select your category'));
  expect(onPress).toHaveBeenCalledTimes(1);

  await rerender(<SelectField label="Category" placeholder="Select your category" value="Food" onPress={onPress} />);
  expect(screen.getByText('Food')).toHaveProp('className', expect.stringContaining('text-ink'));
});

it('does nothing while disabled', async () => {
  const onPress = jest.fn();
  await render(<SelectField label="Address" placeholder="Choose" onPress={onPress} disabled />);
  await fireEvent.press(screen.getByLabelText('Address: Choose'));
  expect(onPress).not.toHaveBeenCalled();
});
