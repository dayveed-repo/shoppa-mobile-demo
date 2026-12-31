import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import { BottomSheet } from './BottomSheet';

it('renders nothing while hidden', async () => {
  await render(
    <BottomSheet visible={false} onClose={() => {}} testID="sheet">
      <Text>Verify your Phone Number</Text>
    </BottomSheet>,
  );
  expect(screen.queryByText('Verify your Phone Number')).toBeNull();
});

it('shows its content over the dim', async () => {
  await render(
    <BottomSheet visible onClose={() => {}} testID="sheet">
      <Text>Verify your Phone Number</Text>
    </BottomSheet>,
  );
  expect(screen.getByText('Verify your Phone Number')).toBeTruthy();
  expect(screen.getByTestId('sheet')).toHaveProp('className', expect.stringContaining('bg-white'));
});

it('closes from the close button and from a tap on the dim', async () => {
  const onClose = jest.fn();
  await render(
    <BottomSheet visible onClose={onClose} testID="sheet">
      <Text>Body</Text>
    </BottomSheet>,
  );
  await fireEvent.press(screen.getByLabelText('Close'));
  // The dim is hidden from screen readers (they use the close button).
  await fireEvent.press(screen.getByTestId('sheet-dim', { includeHiddenElements: true }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

it('can hide the close button when the sheet has its own action', async () => {
  await render(
    <BottomSheet visible onClose={() => {}} showClose={false}>
      <Text>Instalments</Text>
    </BottomSheet>,
  );
  expect(screen.queryByLabelText('Close')).toBeNull();
});

it('unmounts after it is hidden', async () => {
  const { rerender } = await render(
    <BottomSheet visible onClose={() => {}}>
      <Text>Body</Text>
    </BottomSheet>,
  );
  await rerender(
    <BottomSheet visible={false} onClose={() => {}}>
      <Text>Body</Text>
    </BottomSheet>,
  );
  expect(screen.queryByText('Body')).toBeNull();
});

it('shows a floating overlay such as a toast above the sheet', async () => {
  await render(
    <BottomSheet visible onClose={() => {}} overlay={<Text>Incorrect Code</Text>}>
      <Text>Body</Text>
    </BottomSheet>,
  );
  expect(screen.getByText('Incorrect Code')).toBeTruthy();
});

it('keeps screen readers on the sheet, not the dimmed screen', async () => {
  await render(
    <BottomSheet visible onClose={() => {}} testID="sheet">
      <Text>Body</Text>
    </BottomSheet>,
  );
  expect(screen.queryByTestId('sheet-dim')).toBeNull();
  expect(screen.getAllByLabelText('Close')).toHaveLength(1);
});

describe('one sheet at a time (iOS shows one modal at a time)', () => {
  // Hold each slide until the test says it has finished.
  let finishSlides: () => void;
  beforeEach(() => {
    const pending: (() => void)[] = [];
    finishSlides = () => pending.splice(0).forEach((finish) => finish());
    jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation((value: unknown, _config: unknown, callback?: (finished: boolean) => void) => {
        if (callback) pending.push(() => callback(true));
        return value as number;
      });
  });
  afterEach(() => jest.restoreAllMocks());

  function Two({ second }: { second: boolean }) {
    return (
      <>
        <BottomSheet visible={!second} onClose={() => {}}>
          <Text>Pay</Text>
        </BottomSheet>
        <BottomSheet visible={second} onClose={() => {}}>
          <Text>Top up</Text>
        </BottomSheet>
      </>
    );
  }

  it('opens the next sheet only once the closing one has gone', async () => {
    const { rerender } = await render(<Two second={false} />);
    expect(screen.getByText('Pay')).toBeTruthy();

    await rerender(<Two second />);
    expect(screen.getByText('Pay')).toBeTruthy(); // still sliding away
    expect(screen.queryByText('Top up')).toBeNull();

    await act(() => finishSlides());
    expect(screen.queryByText('Pay')).toBeNull();
    expect(screen.getByText('Top up')).toBeTruthy();
  });
});

describe('avoidKeyboard', () => {
  const keyboard = jest.requireMock('react-native-keyboard-controller') as {
    useReanimatedKeyboardAnimation: jest.Mock;
  };
  const open = (height: number) => ({ height: { value: height }, progress: { value: height ? 1 : 0 } });

  afterEach(() => keyboard.useReanimatedKeyboardAnimation.mockReset());

  it('sits on top of the open keyboard and shrinks to the space left', async () => {
    keyboard.useReanimatedKeyboardAnimation.mockReturnValue(open(-400));
    await render(
      <BottomSheet visible onClose={() => {}} heightRatio={0.8} avoidKeyboard testID="sheet">
        <Text>Body</Text>
      </BottomSheet>,
    );
    // Test window is 1334 tall: 1334 - 400 keyboard = 934, less than 0.8 of it.
    expect(screen.getByTestId('sheet')).toHaveStyle({ bottom: 400, height: 934 });
  });

  it('stays at full height with the keyboard closed, and ignores it unless asked', async () => {
    keyboard.useReanimatedKeyboardAnimation.mockReturnValue(open(0));
    await render(
      <BottomSheet visible onClose={() => {}} heightRatio={0.8} avoidKeyboard testID="sheet">
        <Text>Body</Text>
      </BottomSheet>,
    );
    expect(screen.getByTestId('sheet')).toHaveStyle({ bottom: 0, height: 1334 * 0.8 });

    keyboard.useReanimatedKeyboardAnimation.mockReturnValue(open(-400));
    await render(
      <BottomSheet visible onClose={() => {}} heightRatio={0.8} testID="plain">
        <Text>Body</Text>
      </BottomSheet>,
    );
    expect(screen.getByTestId('plain')).toHaveStyle({ bottom: 0, height: 1334 * 0.8 });
  });
});
