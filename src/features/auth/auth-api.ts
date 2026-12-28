import { File } from 'expo-file-system';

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
    // SDK 58's fetch (expo/fetch) needs a part that can hand over its bytes;
    // React Native's old { uri, name, type } object is rejected on the phone
    // ("Unsupported FormDataPart implementation"). The backend checks the
    // bytes, so a wrong extension can't sneak a non-image through.
    form.append('avatar', new File(input.avatar.uri) as unknown as Blob);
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
