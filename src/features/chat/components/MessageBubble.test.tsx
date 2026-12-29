import { fireEvent, render, screen } from '@testing-library/react-native';

import { message } from '../../../../test/chat-fixtures';
import { bubbleTime } from '../chat-time';

import { MessageBubble, photoSize } from './MessageBubble';

const at = '2026-12-29T13:50:00.000Z';
const ticks = () =>
  ['tick-sending', 'tick-sent', 'tick-read'].filter((id) => screen.queryByTestId(id, { includeHiddenElements: true }));

it('shows their message on the left in white, with the time and no ticks', async () => {
  await render(<MessageBubble message={message('m1', { body: 'Is this the brand?', createdAt: at })} />);
  expect(screen.getByText('Is this the brand?')).toBeOnTheScreen();
  expect(screen.getByText(bubbleTime(at))).toBeOnTheScreen();
  expect(screen.getByTestId('message-m1').props.className).toContain('items-start');
  expect(ticks()).toEqual([]);
});

it('ticks your message grey when sent and purple when read', async () => {
  await render(<MessageBubble message={message('m1', { mine: true, body: 'Yes' })} />);
  expect(screen.getByTestId('message-m1').props.className).toContain('items-end');
  expect(ticks()).toEqual(['tick-sent']);
  expect(screen.getByLabelText('Sent')).toBeOnTheScreen();

  await render(<MessageBubble message={message('m2', { mine: true, body: 'Yes', readAt: at })} />);
  expect(ticks()).toEqual(['tick-read']);
  expect(screen.getByLabelText('Read')).toBeOnTheScreen();
});

it('shows a clock while sending, and "Not sent · Tap to retry" when it failed', async () => {
  await render(<MessageBubble message={message('m1', { mine: true, body: 'Onions', status: 'sending' })} />);
  expect(ticks()).toEqual(['tick-sending']);

  const onRetry = jest.fn();
  await render(
    <MessageBubble message={message('m2', { mine: true, body: 'Onions', status: 'failed' })} onRetry={onRetry} />,
  );
  expect(screen.getByText('Not sent · Tap to retry')).toBeOnTheScreen();
  expect(ticks()).toEqual([]);
  await fireEvent.press(screen.getByTestId('message-retry-m2'));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('shows photos above the caption', async () => {
  await render(
    <MessageBubble
      message={message('m1', { body: 'Receipts', images: [{ url: 'https://x/1.jpg', width: 800, height: 600 }] })}
    />,
  );
  expect(screen.getByTestId('message-photo-m1')).toBeOnTheScreen();
  expect(screen.getByText('Receipts')).toBeOnTheScreen();
});

it('sizes photos 220 wide, keeping their shape up to 280 tall', () => {
  expect(photoSize({ width: 800, height: 600 })).toEqual({ width: 220, height: 165 });
  expect(photoSize({ width: 600, height: 1200 })).toEqual({ width: 220, height: 280 });
  expect(photoSize({ width: 0, height: 0 })).toEqual({ width: 220, height: 220 });
});
