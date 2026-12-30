import { api } from '@/lib/api';

import type { User } from '@/features/auth/types';

import {
  hasChanges,
  profileChanges,
  requestResetCode,
  setNewPassword,
  updateProfile,
  verifyResetCode,
} from './account-api';

const user: User = {
  id: 'u1',
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada@mail.com',
  phone: '+2348031234567',
  avatarUrl: null,
  goal: 'BUY',
  createdAt: '2026-12-28T00:00:00.000Z',
};
const form = { firstName: 'Ada', lastName: 'Obi', email: 'ada@mail.com', avatar: null };
const photo = { uri: 'file:///photos/me.jpg', mimeType: 'image/jpeg' };

let request: jest.SpyInstance;
let append: jest.SpyInstance;
beforeEach(() => {
  request = jest.spyOn(api, 'request').mockResolvedValue({});
  append = jest.spyOn(FormData.prototype, 'append');
});
afterEach(() => jest.restoreAllMocks());

const sent = () => request.mock.calls[0][0];
/** What was appended to the form (read through a spy; see auth-api.test.ts). */
const parts = () => Object.fromEntries(append.mock.calls.map(([name, value]) => [name, value]));

describe('profileChanges', () => {
  it('finds nothing when the form matches the saved user, after trimming and lowercasing', () => {
    const changes = profileChanges(user, { ...form, firstName: ' Ada ', email: ' ADA@mail.com ' });
    expect(changes).toEqual({});
    expect(hasChanges(changes)).toBe(false);
  });

  it('keeps only the changed fields, cleaned up', () => {
    expect(profileChanges(user, { ...form, firstName: ' Adaeze ', email: 'New@Mail.com' })).toEqual({
      firstName: 'Adaeze',
      email: 'new@mail.com',
    });
  });

  it('counts a newly picked photo as a change', () => {
    const changes = profileChanges(user, { ...form, avatar: photo });
    expect(changes).toEqual({ avatar: photo });
    expect(hasChanges(changes)).toBe(true);
  });
});

describe('updateProfile', () => {
  it('sends only the changed fields as multipart and returns the saved user', async () => {
    request.mockResolvedValue({ user: { ...user, firstName: 'Adaeze' } });
    await expect(updateProfile({ firstName: ' Adaeze ' })).resolves.toMatchObject({ firstName: 'Adaeze' });
    const { method, path, body } = sent();
    expect(method).toBe('PATCH');
    expect(path).toBe('/users/me');
    expect(body).toBeInstanceOf(FormData);
    expect(parts()).toEqual({ firstName: 'Adaeze' });
  });

  it('lowercases the email and adds the photo as a file part', async () => {
    request.mockResolvedValue({ user });
    await updateProfile({ email: ' Ada@Mail.COM ', avatar: photo });
    const { email, avatar } = parts();
    expect(email).toBe('ada@mail.com');
    expect(avatar).toMatchObject({ uri: photo.uri, name: 'me.jpg' });
    expect(sent().timeoutMs).toBe(60_000);
  });

  it('never sends the phone', async () => {
    request.mockResolvedValue({ user });
    await updateProfile({ firstName: 'Ada', lastName: 'Obi', email: 'ada@mail.com' });
    expect(Object.keys(parts())).toEqual(['firstName', 'lastName', 'email']);
  });
});

describe('password reset calls', () => {
  it('requests a code for the signed-in user', async () => {
    request.mockResolvedValue({ expiresInSeconds: 30 });
    await expect(requestResetCode()).resolves.toEqual({ expiresInSeconds: 30 });
    expect(sent()).toEqual({ method: 'POST', path: '/me/password/code' });
  });

  it('verifies the code and returns the reset pass', async () => {
    request.mockResolvedValue({ resetToken: 'reset-pass' });
    await expect(verifyResetCode('123456')).resolves.toBe('reset-pass');
    expect(sent()).toMatchObject({ method: 'POST', path: '/me/password/verify', body: { code: '123456' } });
  });

  it('sends the pass with the trimmed password and returns the new pair', async () => {
    request.mockResolvedValue({ accessToken: 'a2', refreshToken: 'r2' });
    await expect(setNewPassword('reset-pass', ' NewPassword1 ')).resolves.toEqual({
      accessToken: 'a2',
      refreshToken: 'r2',
    });
    expect(sent()).toMatchObject({
      method: 'POST',
      path: '/me/password',
      body: { resetToken: 'reset-pass', password: 'NewPassword1' },
    });
  });
});
