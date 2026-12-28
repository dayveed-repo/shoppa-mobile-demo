import { File } from 'expo-file-system';

import { api } from '@/lib/api';

import { login, register, requestCode, verifyCode } from './auth-api';

let request: jest.SpyInstance;
beforeEach(() => {
  request = jest.spyOn(api, 'request').mockResolvedValue({});
});
afterEach(() => request.mockRestore());

const sent = () => request.mock.calls[0][0];

it('sends phones in E.164, without the access token', async () => {
  await requestCode('0803 123 4567');
  expect(sent()).toMatchObject({ path: '/auth/otp/request', body: { phone: '+2348031234567' }, auth: false });

  request.mockClear();
  await verifyCode('08031234567', '123456');
  expect(sent()).toMatchObject({ body: { phone: '+2348031234567', code: '123456' } });
});

it('log in trims the password and normalises the phone', async () => {
  await login(' +234 803 123 4567 ', '  Password1 ');
  expect(sent()).toMatchObject({ path: '/auth/login', body: { phone: '+2348031234567', password: 'Password1' }, auth: false });
});

/**
 * What was appended to the form. Read through a spy: Jest runs on Node's
 * FormData, which turns React Native's `{ uri, name, type }` file into text.
 */
let append: jest.SpyInstance;
beforeEach(() => {
  append = jest.spyOn(FormData.prototype, 'append');
});
afterEach(() => append.mockRestore());
const parts = (_form: FormData) => Object.fromEntries(append.mock.calls.map(([name, value]) => [name, value]));

it('register sends trimmed fields, a lowercased email and the goal, as multipart', async () => {
  await register({
    signupToken: 'pass',
    firstName: '  Ada ',
    lastName: ' Obi',
    email: ' Ada@Mail.COM ',
    password: ' Password1 ',
  });
  const { body, path, auth } = sent();
  expect(path).toBe('/auth/register');
  expect(auth).toBe(false);
  expect(body).toBeInstanceOf(FormData);
  expect(parts(body)).toEqual({
    signupToken: 'pass',
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@mail.com',
    password: 'Password1',
    goal: 'BUY',
  });
});

it('register attaches the photo as a File, the part expo/fetch can send', async () => {
  await register({
    signupToken: 'pass',
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@mail.com',
    password: 'Password1',
    avatar: { uri: 'file:///photo.png', mimeType: 'image/png' },
  });
  const avatar = parts(sent().body).avatar;
  expect(avatar).toBeInstanceOf(File);
  expect(avatar).toMatchObject({ uri: 'file:///photo.png', name: 'photo.png' });
});
