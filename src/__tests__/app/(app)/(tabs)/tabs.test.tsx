import { fireEvent, screen } from 'expo-router/testing-library';

import { POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';
import { conversationsPage } from '../../../../../test/chat-fixtures';

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  stubApi({
    '/users/me': () => ({ user }),
    '/me/conversations': () => conversationsPage([]),
    '/me/conversations/unread': () => ({ conversations: 0 }),
  });
});

const tab = (name: string) => screen.getByTestId(`tab-${name}`);
// NativeWind classes aren't compiled under Jest, so check the class names.
const barClasses = (): string[] => screen.getByTestId('main-tab-bar').props.className.split(' ');

it('opens on the Post tab, with the four tabs in Figma order', async () => {
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText(POST_TAB_GREETING)).toBeOnTheScreen();
  expect(screen.getAllByRole('tab').map((t) => t.props.accessibilityLabel)).toEqual([
    'Post',
    'Shop',
    'Messages',
    'Account',
  ]);
  expect(tab('index')).toBeSelected();
});

it('is purple on the Post tab and white on the others', async () => {
  await renderAuthApp({ signedIn: true });
  await screen.findByText(POST_TAB_GREETING);
  expect(barClasses()).toContain('bg-primary');

  await fireEvent.press(tab('messages'));
  expect(await screen.findByText('No messages yet')).toBeOnTheScreen();
  expect(barClasses()).toContain('bg-white');
  expect(tab('messages')).toBeSelected();
});

it('shows the Shop and Messages placeholders', async () => {
  await renderAuthApp({ signedIn: true });
  await screen.findByText(POST_TAB_GREETING);

  await fireEvent.press(tab('shop'));
  expect(await screen.findByText('Shopping is coming soon')).toBeOnTheScreen();

  await fireEvent.press(tab('messages'));
  expect(await screen.findByText("When a shopper makes an offer on your list, you'll chat here.")).toBeOnTheScreen();
});
