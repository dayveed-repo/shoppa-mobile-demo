import type { Tokens } from '@/lib/session';

/** Matches the backend's UserResponse. */
export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  goal: 'BUY';
  createdAt: string;
};

export type AuthResponse = Tokens & { user: User };

/** A photo from the picker, ready to upload. */
export type AvatarFile = {
  uri: string;
  /** `image/png` or `image/jpeg`. */
  mimeType: string;
  fileName?: string | null;
};
