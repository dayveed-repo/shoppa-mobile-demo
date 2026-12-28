import { useMutation } from '@tanstack/react-query';

import { getErrorMessage } from '@/lib/errors';
import type { ImageFile } from '@/lib/pick-image';

import { uploadItemImage } from './post-api';
import { usePostDraft } from './post-draft';

/**
 * Uploads an item's photo and records the result on that item: a loader while
 * it runs, the link when done, or a message and Retry when it fails. Network
 * failures and 5xx are retried by the shared rule first.
 */
export function useItemPhotoUpload() {
  const { updateItem } = usePostDraft();
  const mutation = useMutation({ mutationFn: uploadItemImage });

  return async (id: string, photo: ImageFile) => {
    updateItem(id, { upload: 'uploading', imageUrl: null, uploadError: null });
    try {
      const { url } = await mutation.mutateAsync(photo);
      updateItem(id, { upload: 'done', imageUrl: url });
    } catch (error) {
      updateItem(id, { upload: 'failed', uploadError: getErrorMessage(error) });
    }
  };
}
