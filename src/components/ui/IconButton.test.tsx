import { fireEvent, render, screen } from '@testing-library/react-native';

import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('is announced by its label and pressable', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="chevron-left" accessibilityLabel="Go back" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
