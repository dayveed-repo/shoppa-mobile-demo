import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Pill } from './Pill';

describe('Pill', () => {
  it('runs one payment at a time and recovers afterwards', async () => {
    let finish!: () => void;
    const onPress = jest.fn(() => new Promise<void>((res) => (finish = res)));
    await render(<Pill label="Make Payment" onPress={onPress} />);
    const pill = screen.getByRole('button', { name: 'Make Payment' });

    await fireEvent.press(pill);
    await fireEvent.press(pill);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(pill).toBeBusy();
    expect(screen.getByTestId('inline-loader')).toBeOnTheScreen();

    await act(async () => finish());
    expect(pill).not.toBeBusy();
  });
});
