import { File } from 'expo-file-system';

import { api } from '@/lib/api';
import type { ImageFile } from '@/lib/pick-image';

/**
 * Uploads one item photo as soon as its item is added (POST /uploads/item-images).
 * The post later sends the returned link. Like sign-up's photo, the part is an
 * expo-file-system File: SDK 58's fetch rejects the old { uri, name, type } object.
 */
export function uploadItemImage(photo: ImageFile) {
  const form = new FormData();
  form.append('image', new File(photo.uri) as unknown as Blob);
  return api.request<{ url: string }>({
    method: 'POST',
    path: '/uploads/item-images',
    body: form,
    timeoutMs: 60_000, // photo upload
  });
}
