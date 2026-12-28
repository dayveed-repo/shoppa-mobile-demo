import { api } from '@/lib/api';

import { COUNTRY, normaliseEmail, toE164 } from './rules';
import type { AuthResponse, AvatarFile, User } from './types';

/** Phones go to the API in E.164; the backend accepts other spellings too. */
const e164 = (phone: string) => toE164(phone) ?? phone.trim();

export function requestCode(phone: string) {
  return api.request<{ expiresInSeconds: number }>({
    method: 'POST',
    path: '/auth/otp/request',
    body: { phone: e164(phone) },
    auth: false,
  });
}

export function verifyCode(phone: string, code: string) {
  return api.request<{ signupToken: string }>({
    method: 'POST',
    path: '/auth/otp/verify',
    body: { phone: e164(phone), code },
    auth: false,
  });
}

export type RegisterInput = {
  signupToken: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  avatar?: AvatarFile | null;
};

export function register(input: RegisterInput) {
  const form = new FormData();
  form.append('signupToken', input.signupToken);
  form.append('firstName', input.firstName.trim());
  form.append('lastName', input.lastName.trim());
  form.append('email', normaliseEmail(input.email));
  form.append('password', input.password.trim());
  form.append('goal', 'BUY');
  if (input.avatar) {
    const extension = input.avatar.mimeType === 'image/png' ? 'png' : 'jpg';
    // React Native's FormData takes a file as { uri, name, type }.
    form.append('avatar', {
      uri: input.avatar.uri,
      name: input.avatar.fileName ?? `avatar.${extension}`,
      type: input.avatar.mimeType,
    } as unknown as Blob);
  }
  return api.request<AuthResponse>({
    method: 'POST',
    path: '/auth/register',
    body: form,
    auth: false,
    timeoutMs: 60_000, // photo upload
  });
}

export function login(phone: string, password: string) {
  return api.request<AuthResponse>({
    method: 'POST',
    path: '/auth/login',
    body: { phone: e164(phone), password: password.trim() },
    auth: false,
  });
}

export function logout(refreshToken: string) {
  return api.request<void>({ method: 'POST', path: '/auth/logout', body: { refreshToken } });
}

export function fetchMe() {
  return api.request<{ user: User }>({ path: '/users/me' }).then((res) => res.user);
}

export { COUNTRY };
