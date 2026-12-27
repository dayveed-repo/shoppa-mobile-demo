import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('shows the screen-specific title and message', async () => {
    await render(
      <EmptyState
        icon="message"
        title="No messages yet"
        message="Chats with shoppers show up here once you get an offer."
      />,
    );
    expect(screen.getByText('No messages yet')).toBeOnTheScreen();
    expect(screen.getByText('Chats with shoppers show up here once you get an offer.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers the next step when given an action', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState
        icon="document"
        title="No lists yet"
        message="Post what you need and shoppers nearby will send offers."
        action={{ label: 'Post a list', onPress }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Post a list' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
