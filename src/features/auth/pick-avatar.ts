import * as ImagePicker from 'expo-image-picker';

import type { AvatarFile } from './types';

/** Same limits as the backend (prompts/01-auth.md). */
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export const avatarMessages = {
  type: 'Choose a PNG or JPEG image.',
  size: 'Your photo must be 5 MB or smaller.',
} as const;

type PickedAsset = Pick<ImagePicker.ImagePickerAsset, 'uri' | 'mimeType' | 'fileName' | 'fileSize'>;

function mimeFrom(asset: PickedAsset): string | null {
  if (asset.mimeType) return asset.mimeType.toLowerCase();
  const extension = (asset.fileName ?? asset.uri).split('?')[0].split('.').pop()?.toLowerCase();
  if (extension === 'png') return 'image/png';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  return null;
}

/** PNG or JPEG, at most 5 MB. The backend checks the file's contents again. */
export function checkAvatar(asset: PickedAsset): { avatar: AvatarFile } | { error: string } {
  const mimeType = mimeFrom(asset);
  if (mimeType !== 'image/png' && mimeType !== 'image/jpeg' && mimeType !== 'image/jpg') {
    return { error: avatarMessages.type };
  }
  if (asset.fileSize && asset.fileSize > AVATAR_MAX_BYTES) return { error: avatarMessages.size };
  return {
    avatar: { uri: asset.uri, mimeType: mimeType === 'image/png' ? 'image/png' : 'image/jpeg', fileName: asset.fileName },
  };
}

/**
 * Opens the photo library (images only) with a square crop. The system
 * picker needs no permission prompt. Resolves null if the user cancels.
 */
export async function pickAvatar(): Promise<{ avatar: AvatarFile } | { error: string } | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return checkAvatar(result.assets[0]);
}
