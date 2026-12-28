import * as ImagePicker from 'expo-image-picker';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { newItem } from '@/features/post/post-draft';

import { apiError, renderAuthApp, stubApi, user } from '../../../../../test/auth-app';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

const photo = { uri: 'file:///tomatoes.jpg', mimeType: 'image/jpeg', fileName: 'tomatoes.jpg', fileSize: 1000 };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function openItems(postDraft = {}) {
  await renderAuthApp({ signedIn: true, initialUrl: '/create-post/items', postDraft: { category: 'Food', ...postDraft } });
  await screen.findByText('Add items');
}

async function addItem(name: string, withPhoto = false) {
  if (withPhoto) launch.mockResolvedValueOnce({ canceled: false, assets: [photo] });
  await fireEvent.press(screen.getByTestId('add-new-item'));
  const sheet = within(screen.getByTestId('add-item-sheet'));
  await fireEvent.changeText(sheet.getByTestId('item-name'), name);
  if (withPhoto) {
    await fireEvent.press(sheet.getByTestId('item-photo'));
    await sheet.findByTestId('item-photo-preview');
  }
  await fireEvent.press(sheet.getByTestId('add-item'));
}

afterEach(() => {
  jest.restoreAllMocks();
  launch.mockReset();
});

it('starts with an empty state and Continue off', async () => {
  stubApi({});
  await openItems();
  expect(screen.getByTestId('items-empty')).toBeOnTheScreen();
  expect(screen.getByTestId('items-continue')).toBeDisabled();
});

it('adds an item without a photo; the name is required', async () => {
  stubApi({});
  await openItems();
  await fireEvent.press(screen.getByTestId('add-new-item'));
  const sheet = within(screen.getByTestId('add-item-sheet'));
  expect(sheet.getByTestId('add-item')).toBeDisabled();
  await fireEvent.changeText(sheet.getByTestId('item-name'), '  Rice  ');
  await fireEvent.press(sheet.getByTestId('add-item'));

  expect(screen.queryByTestId('add-item-sheet')).toBeNull();
  expect(screen.getByText('Items (1)')).toBeOnTheScreen();
  expect(screen.getByText('Rice')).toBeOnTheScreen();
  expect(screen.getByTestId('items-continue')).toBeEnabled();
});

it('uploads a photo as soon as the item is added; Continue waits for it', async () => {
  const upload = deferred<{ url: string }>();
  const request = stubApi({ '/uploads/item-images': () => upload.promise });
  // Jest's FormData turns parts into text, so read what was appended instead.
  const append = jest.spyOn(FormData.prototype, 'append');
  await openItems();
  await addItem('Tomatoes', true);

  expect(screen.getByTestId('item-uploading-Tomatoes')).toBeOnTheScreen();
  expect(screen.getByText('Uploading photos…')).toBeOnTheScreen();
  const sent = request.mock.calls[0][0];
  expect(sent).toMatchObject({ method: 'POST', path: '/uploads/item-images' });
  expect(sent.body).toBeInstanceOf(FormData);
  expect(append).toHaveBeenCalledWith('image', expect.objectContaining({ uri: photo.uri }));

  await act(async () => upload.resolve({ url: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg' }));
  expect(screen.queryByTestId('item-uploading-Tomatoes')).toBeNull();
  expect(screen.getByTestId('items-continue')).toBeEnabled();
});

it('shows Retry when a photo fails, and blocks Continue until it uploads', async () => {
  let calls = 0;
  stubApi({
    '/uploads/item-images': () => {
      calls += 1;
      if (calls === 1) throw apiError(400, 'Choose a PNG or JPEG image.');
      return { url: 'https://res.cloudinary.com/demo/image/upload/shoppa/items/a.jpg' };
    },
  });
  await openItems();
  await addItem('Tomatoes', true);

  expect(await screen.findByText('Choose a PNG or JPEG image.')).toBeOnTheScreen();
  expect(screen.getByText('Retry or remove the photos that didn’t upload.')).toBeOnTheScreen();
  expect(screen.getByTestId('items-continue')).toBeDisabled();

  await fireEvent.press(screen.getByTestId('item-retry-Tomatoes'));
  expect(screen.queryByText('Choose a PNG or JPEG image.')).toBeNull();
  expect(screen.getByTestId('items-continue')).toBeEnabled();
  expect(calls).toBe(2);
});

it('refuses a photo that is not PNG or JPEG before uploading', async () => {
  const request = stubApi({});
  launch.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///a.gif', mimeType: 'image/gif' }] });
  await openItems();
  await fireEvent.press(screen.getByTestId('add-new-item'));
  await fireEvent.press(screen.getByTestId('item-photo'));
  expect(await screen.findByText('Choose a PNG or JPEG image.')).toBeOnTheScreen();
  expect(request).not.toHaveBeenCalled();
});

it('removes an item, back to the empty state', async () => {
  stubApi({});
  await openItems({ items: [newItem('Rice'), newItem('Beans')] });
  await fireEvent.press(screen.getByLabelText('Remove Rice'));
  expect(screen.queryByText('Rice')).toBeNull();
  expect(screen.getByText('Items (1)')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Remove Beans'));
  expect(screen.getByTestId('items-empty')).toBeOnTheScreen();
});

it('stops at 50 items', async () => {
  stubApi({});
  await openItems({ items: Array.from({ length: 50 }, (_, i) => newItem(`Item ${i + 1}`)) });
  expect(screen.getByTestId('add-new-item')).toBeDisabled();
  expect(screen.getByText('A list can have at most 50 items.')).toBeOnTheScreen();
});

it('moves on to the note step', async () => {
  stubApi({});
  await openItems({ items: [newItem('Rice')] });
  await fireEvent.press(screen.getByTestId('items-continue'));
  expect(await screen.findByText('Add a note')).toBeOnTheScreen();
});
