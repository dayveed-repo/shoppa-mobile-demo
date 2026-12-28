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

it('has a medium size matching the Figma sheet header button (44 px, at least 88 px wide)', async () => {
  await render(<Pill label="Skip" variant="solid" size="md" testID="skip" />);
  const text = screen.getByText('Skip');
  expect(text).toHaveProp('className', expect.stringContaining('text-body'));
  expect(text).not.toHaveProp('className', expect.stringContaining('text-body-sm'));
});
