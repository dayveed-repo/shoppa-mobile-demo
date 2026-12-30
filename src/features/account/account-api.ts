import { File } from 'expo-file-system';

import { normaliseEmail } from '@/features/auth/rules';
import type { AvatarFile, User } from '@/features/auth/types';
import { api } from '@/lib/api';
import type { Tokens } from '@/lib/session';

/** What the Profile screen holds; the photo is a new pick, or null to keep the old one. */
export type ProfileForm = {
  firstName: string;
  lastName: string;
  email: string;
  avatar: AvatarFile | null;
};

export type ProfileChanges = Partial<Pick<ProfileForm, 'firstName' | 'lastName' | 'email'>> & {
  avatar?: AvatarFile;
};

/**
 * Only the fields that differ from the saved user, trimmed (email also
 * lowercased), so "Save changes" stays off until something really changed
 * and PATCH /users/me gets just those (prompts/09-profile-password.md).
 */
export function profileChanges(user: User, form: ProfileForm): ProfileChanges {
  const changes: ProfileChanges = {};
  const firstName = form.firstName.trim();
  const lastName = form.lastName.trim();
  const email = normaliseEmail(form.email);
  if (firstName !== user.firstName) changes.firstName = firstName;
  if (lastName !== user.lastName) changes.lastName = lastName;
  if (email !== user.email) changes.email = email;
  if (form.avatar) changes.avatar = form.avatar;
  return changes;
}

export const hasChanges = (changes: ProfileChanges) => Object.keys(changes).length > 0;

/** PATCH /users/me, multipart like sign-up. The phone can't be changed. */
export function updateProfile(changes: ProfileChanges) {
  const form = new FormData();
  if (changes.firstName !== undefined) form.append('firstName', changes.firstName.trim());
  if (changes.lastName !== undefined) form.append('lastName', changes.lastName.trim());
  if (changes.email !== undefined) form.append('email', normaliseEmail(changes.email));
  if (changes.avatar) {
    // Same as register: expo/fetch needs a File part (see auth-api.ts).
    form.append('avatar', new File(changes.avatar.uri) as unknown as Blob);
  }
  return api
    .request<{ user: User }>({
      method: 'PATCH',
      path: '/users/me',
      body: form,
      timeoutMs: 60_000, // photo upload
    })
    .then((res) => res.user);
}

/** Sends the reset code to the user's own phone (the fixed code for now). */
export function requestResetCode() {
  return api.request<{ expiresInSeconds: number }>({ method: 'POST', path: '/me/password/code' });
}

/** The 30-minute, one-use pass for setting the new password. */
export function verifyResetCode(code: string) {
  return api
    .request<{ resetToken: string }>({ method: 'POST', path: '/me/password/verify', body: { code } })
    .then((res) => res.resetToken);
}

/** Saves the new password; the answer is this phone's new token pair. */
export function setNewPassword(resetToken: string, password: string) {
  return api.request<Tokens>({
    method: 'POST',
    path: '/me/password',
    body: { resetToken, password: password.trim() },
  });
}
