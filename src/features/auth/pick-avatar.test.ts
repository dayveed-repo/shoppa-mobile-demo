import * as ImagePicker from 'expo-image-picker';

import { AVATAR_MAX_BYTES, checkAvatar, pickAvatar } from './pick-avatar';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

describe('checkAvatar', () => {
  it('accepts PNG and JPEG', () => {
    expect(checkAvatar({ uri: 'file:///a.png', mimeType: 'image/png', fileName: 'a.png', fileSize: 1000 })).toEqual({
      avatar: { uri: 'file:///a.png', mimeType: 'image/png', fileName: 'a.png' },
    });
    expect(checkAvatar({ uri: 'file:///a.jpg', mimeType: 'image/jpeg' })).toMatchObject({ avatar: { mimeType: 'image/jpeg' } });
  });

  it('falls back to the file extension when the type is missing', () => {
    expect(checkAvatar({ uri: 'file:///photo.JPEG' })).toMatchObject({ avatar: { mimeType: 'image/jpeg' } });
    expect(checkAvatar({ uri: 'file:///photo.png?x=1' })).toMatchObject({ avatar: { mimeType: 'image/png' } });
  });

  it('refuses other types', () => {
    for (const asset of [
      { uri: 'file:///a.gif', mimeType: 'image/gif' },
      { uri: 'file:///a.heic', mimeType: 'image/heic' },
      { uri: 'file:///a.webp' },
    ]) {
      expect(checkAvatar(asset)).toEqual({ error: 'Choose a PNG or JPEG image.' });
    }
  });

  it('refuses photos over 5 MB', () => {
    expect(checkAvatar({ uri: 'file:///a.jpg', mimeType: 'image/jpeg', fileSize: AVATAR_MAX_BYTES + 1 })).toEqual({
      error: 'Your photo must be 5 MB or smaller.',
    });
  });
});

describe('pickAvatar', () => {
  it('opens the library for images with a square crop', async () => {
    launch.mockResolvedValue({ canceled: true, assets: null });
    await expect(pickAvatar()).resolves.toBeNull();
    expect(launch).toHaveBeenCalledWith(expect.objectContaining({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] }));
  });

  it('checks the chosen photo', async () => {
    launch.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.gif', mimeType: 'image/gif' }] });
    await expect(pickAvatar()).resolves.toEqual({ error: 'Choose a PNG or JPEG image.' });
  });
});
