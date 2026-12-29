import { fireEvent, render, screen } from '@testing-library/react-native';

import { conversation } from '../../../../test/chat-fixtures';
import { chatListTime } from '../chat-time';

import { ConversationRow, previewOf } from './ConversationRow';

const last = (overrides: object) => ({
  id: 'm1',
  body: null,
  imageCount: 0,
  mine: false,
  createdAt: '2026-12-29T10:00:00.000Z',
  ...overrides,
});

it.each([
  [last({ body: 'On my way' }), 'On my way'],
  [last({ body: 'On my way', mine: true }), 'Me: On my way'],
  [last({ imageCount: 1 }), 'Photo'],
  [last({ imageCount: 3, mine: true }), 'Me: 3 photos'],
  [last({ body: 'Brand?', imageCount: 2 }), 'Brand?'],
  [null, 'No messages yet'],
])('previews %j as "%s"', (lastMessage, text) => {
  expect(previewOf(lastMessage)).toBe(text);
});

it('shows the name, category, last message and time on one line each', async () => {
  await render(<ConversationRow conversation={conversation('c1')} onPress={() => {}} />);
  expect(screen.getByText('Adamu G.')).toHaveProp('numberOfLines', 1);
  expect(screen.getByText('Grocery (food stuffs)')).toHaveProp('numberOfLines', 1);
  expect(screen.getByText('I can get all of these today.')).toHaveProp('numberOfLines', 1);
  expect(screen.getByText(chatListTime('2026-12-29T10:00:00.000Z'))).toBeOnTheScreen();
  expect(screen.queryByTestId('chat-unread-c1')).toBeNull();
});

it('marks a chat with unread messages with a blue dot and says so to screen readers', async () => {
  const onPress = jest.fn();
  await render(<ConversationRow conversation={conversation('c1', { unreadCount: 2 })} onPress={onPress} />);
  expect(screen.getByTestId('chat-unread-c1').props.className).toContain('bg-unread');
  expect(screen.getByRole('button').props.accessibilityLabel).toMatch(/\. Unread$/);

  await fireEvent.press(screen.getByTestId('chat-row-c1'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it("shows the other person's photo, or their initials", async () => {
  await render(<ConversationRow conversation={conversation('c1')} onPress={() => {}} />);
  expect(screen.getByText('AG', { includeHiddenElements: true })).toBeOnTheScreen();
});
