import * as ImagePicker from 'expo-image-picker';

/** A photo from the picker, ready to upload. */
export type ImageFile = {
  uri: string;
  /** `image/png` or `image/jpeg`. */
  mimeType: string;
  fileName?: string | null;
};

/** Same limits as the backend's photo uploads (profile and item photos). */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const imageMessages = {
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
export function checkImage(asset: PickedAsset): { image: ImageFile } | { error: string } {
  const mimeType = mimeFrom(asset);
  if (mimeType !== 'image/png' && mimeType !== 'image/jpeg' && mimeType !== 'image/jpg') {
    return { error: imageMessages.type };
  }
  if (asset.fileSize && asset.fileSize > IMAGE_MAX_BYTES) return { error: imageMessages.size };
  return {
    image: { uri: asset.uri, mimeType: mimeType === 'image/png' ? 'image/png' : 'image/jpeg', fileName: asset.fileName },
  };
}

/**
 * Opens the photo library (images only) with a square crop. The system
 * picker needs no permission prompt. Resolves null if the user cancels.
 */
export async function pickImage(): Promise<{ image: ImageFile } | { error: string } | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return checkImage(result.assets[0]);
}
