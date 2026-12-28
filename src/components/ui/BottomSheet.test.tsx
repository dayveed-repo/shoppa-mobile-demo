import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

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
