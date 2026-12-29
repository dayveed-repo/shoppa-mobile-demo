import { useMutation } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { getErrorMessage } from '@/lib/errors';
import type { ImageFile } from '@/lib/pick-image';
import { uuid } from '@/lib/uuid';

import { uploadMessageImage, type MessageImage } from './chat-api';

/** At most this many photos in one message (the backend's limit too). */
export const MAX_MESSAGE_PHOTOS = 4;

export type PendingPhoto = {
  key: string;
  file: ImageFile;
  status: 'uploading' | 'done' | 'failed';
  image?: MessageImage;
  error?: string;
};

/**
 * Photos picked for the next message. Each uploads as soon as it's added
 * (network failures and 5xx retried by the shared rule first), and keeps its
 * own state for the strip above the message box: loader, done, or Retry.
 */
export function useMessagePhotos() {
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const { mutateAsync } = useMutation({ mutationFn: uploadMessageImage });

  const patch = useCallback(
    (key: string, change: Partial<PendingPhoto>) =>
      setPhotos((list) => list.map((photo) => (photo.key === key ? { ...photo, ...change } : photo))),
    [],
  );

  const upload = useCallback(
    async (key: string, file: ImageFile) => {
      patch(key, { status: 'uploading', error: undefined });
      try {
        const image = await mutateAsync(file);
        patch(key, { status: 'done', image });
      } catch (error) {
        patch(key, { status: 'failed', error: getErrorMessage(error) });
      }
    },
    [mutateAsync, patch],
  );

  const add = useCallback(
    (files: ImageFile[]) => {
      const added = files.map((file) => ({ key: uuid(), file, status: 'uploading' as const }));
      setPhotos((list) => [...list, ...added].slice(0, MAX_MESSAGE_PHOTOS));
      for (const photo of added) void upload(photo.key, photo.file);
    },
    [upload],
  );

  const retry = useCallback(
    (key: string) => {
      const photo = photos.find((p) => p.key === key);
      if (photo) void upload(key, photo.file);
    },
    [photos, upload],
  );

  const remove = useCallback((key: string) => setPhotos((list) => list.filter((p) => p.key !== key)), []);
  const clear = useCallback(() => setPhotos([]), []);

  return { photos, add, retry, remove, clear };
}
