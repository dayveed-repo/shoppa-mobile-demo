import { checkImage, IMAGE_MAX_BYTES, imageMessages, pickImage } from '@/lib/pick-image';

import type { AvatarFile } from './types';

/** Profile photos follow the shared photo rules (src/lib/pick-image.ts). */
export const AVATAR_MAX_BYTES = IMAGE_MAX_BYTES;

export const avatarMessages = imageMessages;

type Picked = { avatar: AvatarFile } | { error: string };

function asAvatar(result: { image: AvatarFile } | { error: string }): Picked {
  return 'image' in result ? { avatar: result.image } : result;
}

/** PNG or JPEG, at most 5 MB. The backend checks the file's contents again. */
export function checkAvatar(asset: Parameters<typeof checkImage>[0]): Picked {
  return asAvatar(checkImage(asset));
}

/** Photo library with a square crop. Resolves null if the user cancels. */
export async function pickAvatar(): Promise<Picked | null> {
  const result = await pickImage();
  return result ? asAvatar(result) : null;
}
