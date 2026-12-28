import { fireEvent, screen, within } from 'expo-router/testing-library';

import { CATEGORIES } from '@/features/post/categories';

import { renderAuthApp, stubApi, user } from '../../../../../test/auth-app';

beforeEach(() => {
  stubApi({ '/users/me': () => ({ user }) });
});

afterEach(() => jest.restoreAllMocks());

async function openCategory(initialUrl = '/create-post/category') {
  await renderAuthApp({ signedIn: true, initialUrl });
  await screen.findByText('Start with a category');
}

it('shows step 1 of 5 with Continue off until a category is chosen', async () => {
  await openCategory();
  expect(screen.getByLabelText('Step 1 of 5')).toBeOnTheScreen();
  expect(screen.getByText('Select your category')).toBeOnTheScreen();
  expect(screen.getByTestId('category-continue')).toBeDisabled();
});

it('lists every category and keeps the choice only after Done', async () => {
  await openCategory();
  await fireEvent.press(screen.getByTestId('category-field'));
  const sheet = within(screen.getByTestId('category-sheet'));
  for (const category of CATEGORIES) expect(sheet.getByText(category)).toBeOnTheScreen();
  expect(sheet.getByTestId('category-done')).toBeDisabled();

  await fireEvent.press(sheet.getByTestId('category-option-Electronics'));
  expect(sheet.getByTestId('category-option-Electronics')).toBeChecked();
  await fireEvent.press(sheet.getByTestId('category-done'));

  expect(screen.queryByTestId('category-sheet')).toBeNull();
  expect(screen.getByLabelText('Category: Electronics')).toBeOnTheScreen();
  expect(screen.getByTestId('category-continue')).toBeEnabled();
});

it('closing the sheet without Done keeps the old choice', async () => {
  await openCategory();
  await fireEvent.press(screen.getByTestId('category-field'));
  await fireEvent.press(screen.getByTestId('category-option-Food'));
  await fireEvent.press(within(screen.getByTestId('category-sheet')).getByLabelText('Close'));
  expect(screen.getByLabelText('Category: Select your category')).toBeOnTheScreen();
});

it('filters the list as the buyer searches, with an empty state for no match', async () => {
  await openCategory();
  await fireEvent.press(screen.getByTestId('category-field'));
  await fireEvent.changeText(screen.getByTestId('category-search'), 'app');
  expect(screen.getByText('Home Appliances')).toBeOnTheScreen();
  expect(screen.queryByText('Electronics')).toBeNull();

  await fireEvent.changeText(screen.getByTestId('category-search'), 'zzz');
  expect(screen.getByTestId('category-empty')).toBeOnTheScreen();
  expect(screen.getByText('No categories found')).toBeOnTheScreen();
});

it('moves on to the items step', async () => {
  await openCategory('/create-post/category?category=Food');
  await fireEvent.press(screen.getByTestId('category-continue'));
  expect(await screen.findByText('Add items')).toBeOnTheScreen();
  expect(screen.getByLabelText('Step 2 of 5')).toBeOnTheScreen();
});

it('a chip on the Post tab starts the flow with its category chosen', async () => {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('chip-Grocery (food stuffs)'));
  expect(await screen.findByText('Start with a category')).toBeOnTheScreen();
  expect(screen.getByLabelText('Category: Grocery (food stuffs)')).toBeOnTheScreen();
});

it('text typed on the Post tab becomes the first item', async () => {
  await renderAuthApp({ signedIn: true });
  await fireEvent.changeText(await screen.findByTestId('post-query'), '  Fresh tomatoes ');
  await fireEvent.press(screen.getByTestId('get-offers'));
  await screen.findByText('Start with a category');
  await fireEvent.press(screen.getByTestId('category-field'));
  await fireEvent.press(screen.getByTestId('category-option-Food'));
  await fireEvent.press(screen.getByTestId('category-done'));
  await fireEvent.press(screen.getByTestId('category-continue'));
  expect(await screen.findByText('Fresh tomatoes')).toBeOnTheScreen();
});

it('Back returns to the Post tab', async () => {
  await renderAuthApp({ signedIn: true });
  await fireEvent.press(await screen.findByTestId('get-offers'));
  await screen.findByText('Start with a category');
  await fireEvent.press(screen.getByLabelText('Go back'));
  expect(await screen.findByText('Post a request. Get your Shoppa.')).toBeOnTheScreen();
});
