import { fireEvent, screen } from 'expo-router/testing-library';

import { POST_TAB_GREETING, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';

const mockStartPost = jest.fn();
jest.mock('@/features/post/start-post', () => ({
  useStartPost: () => mockStartPost,
}));

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  mockStartPost.mockClear();
  stubApi({ '/users/me': () => ({ user }) });
});

async function openPostTab() {
  await renderAuthApp({ signedIn: true });
  await screen.findByText(POST_TAB_GREETING);
}

it('greets the buyer by first name, as in Figma', async () => {
  await openPostTab();
  expect(screen.getByText('Shoppa')).toBeOnTheScreen();
  expect(screen.getByText('Post a request. Get your Shoppa.')).toBeOnTheScreen();
  expect(screen.getByPlaceholderText('What do you want to buy?')).toBeOnTheScreen();
  expect(screen.getByText('Food Stuffs')).toBeOnTheScreen();
  expect(screen.getByText('Electronic Devices')).toBeOnTheScreen();
});

it('Get Offers with nothing typed starts an empty post', async () => {
  await openPostTab();
  await fireEvent.press(screen.getByTestId('get-offers'));
  expect(mockStartPost).toHaveBeenCalledWith({});
});

it('what was typed becomes the first item, trimmed', async () => {
  await openPostTab();
  await fireEvent.changeText(screen.getByTestId('post-query'), '  Tomatoes ');
  await fireEvent.press(screen.getByTestId('get-offers'));
  expect(mockStartPost).toHaveBeenCalledWith({ firstItem: 'Tomatoes' });
});

it('the keyboard Go key starts it the same way', async () => {
  await openPostTab();
  await fireEvent.changeText(screen.getByTestId('post-query'), 'Rice');
  await fireEvent(screen.getByTestId('post-query'), 'submitEditing');
  expect(mockStartPost).toHaveBeenCalledWith({ firstItem: 'Rice' });
});

it('only spaces typed counts as nothing typed', async () => {
  await openPostTab();
  await fireEvent.changeText(screen.getByTestId('post-query'), '   ');
  await fireEvent.press(screen.getByTestId('get-offers'));
  expect(mockStartPost).toHaveBeenCalledWith({});
});

it.each([
  ['Food Stuffs', 'Grocery (food stuffs)'],
  ['Electronic Devices', 'Electronics'],
])('the %s chip starts a post in %s', async (label, category) => {
  await openPostTab();
  await fireEvent.press(screen.getByLabelText(label));
  expect(mockStartPost).toHaveBeenCalledWith({ category });
});

it('still greets the buyer while their name loads', async () => {
  jest.restoreAllMocks();
  stubApi({ '/users/me': () => new Promise(() => undefined) });
  await renderAuthApp({ signedIn: true });
  expect(await screen.findByText(/^Good (morning|afternoon|evening)$/)).toBeOnTheScreen();
});
