import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen } from 'expo-router/testing-library';

import { renderAuthApp } from '../../../../../test/auth-app';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
const launch = ImagePicker.launchImageLibraryAsync as jest.Mock;

const verified = { phone: '+2348031234567', signupToken: 'pass-1' };

async function openProfile(draft = {}) {
  await renderAuthApp({ initialUrl: '/signup/profile', draft: { ...verified, ...draft } });
  await screen.findByText('Create a Profile');
}

const type = (id: string, value: string) => fireEvent.changeText(screen.getByTestId(id), value);
const leave = (id: string) => fireEvent(screen.getByTestId(id), 'blur');

async function fillValid() {
  await type('profile-first-name', '  Ada ');
  await type('profile-last-name', ' Obi');
  await type('profile-email', ' Ada@Mail.COM ');
  await type('profile-password', 'Password1');
}

afterEach(() => jest.clearAllMocks());

it('sends anyone without a verified phone back to step 1', async () => {
  await renderAuthApp({ initialUrl: '/signup/profile' });
  expect(await screen.findByText('Sign up to Shoppa')).toBeOnTheScreen();
});

it('shows step 2 with the photo placeholder and the password hint', async () => {
  await openProfile();
  expect(screen.getByLabelText('Step 2 of 3')).toBeOnTheScreen();
  expect(screen.getByText('Add image')).toBeOnTheScreen();
  expect(screen.getByText('8+ characters')).toBeOnTheScreen();
});

it('keeps Continue disabled until every field is valid; the photo is optional', async () => {
  await openProfile();
  expect(screen.getByTestId('profile-continue')).toBeDisabled();
  await fillValid();
  expect(screen.getByTestId('profile-continue')).toBeEnabled();
});

it('explains each field once the user leaves it', async () => {
  await openProfile();
  await leave('profile-first-name');
  expect(screen.getByText('Enter your first name.')).toBeOnTheScreen();
  await type('profile-email', 'ada@mail');
  await leave('profile-email');
  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();
});

it('checks the password rules as the user types', async () => {
  await openProfile();
  await type('profile-password', 'password1');
  expect(screen.getByText('Your password needs at least 1 uppercase letter.')).toBeOnTheScreen();
  await type('profile-password', 'Password');
  expect(screen.getByText('Your password needs at least 1 number.')).toBeOnTheScreen();
  await type('profile-password', 'Password1');
  expect(screen.queryByText(/Your password needs/)).toBeNull();
});

it('refuses a photo that is not PNG or JPEG', async () => {
  launch.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.gif', mimeType: 'image/gif' }] });
  await openProfile();
  await fireEvent.press(screen.getByLabelText('Add a profile photo'));
  expect(await screen.findByText('Choose a PNG or JPEG image.')).toBeOnTheScreen();
  expect(screen.getByText('Add image')).toBeOnTheScreen();
});

it('shows the chosen photo with "Change image"', async () => {
  launch.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///me.jpg', mimeType: 'image/jpeg', fileSize: 1000 }] });
  await openProfile();
  await fireEvent.press(screen.getByLabelText('Add a profile photo'));
  expect(await screen.findByText('Change image')).toBeOnTheScreen();
  expect(screen.getByTestId('profile-avatar-image')).toBeOnTheScreen();
});

it('Continue goes to the goal step with the details kept', async () => {
  await openProfile();
  await fillValid();
  await fireEvent.press(screen.getByTestId('profile-continue'));
  expect(await screen.findByText('What is your main goal on Shoppa?')).toBeOnTheScreen();

  // Back on the profile step, what was typed is still there.
  await fireEvent.press(screen.getByLabelText('Go back'));
  expect(await screen.findByText('Create a Profile')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('Ada@Mail.COM')).toBeOnTheScreen();
});

it('shows a taken email from the register step under the email field', async () => {
  await openProfile({
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@mail.com',
    password: 'Password1',
    emailError: 'This email address already has an account.',
  });
  expect(screen.getByText('This email address already has an account.')).toBeOnTheScreen();
  expect(screen.getByTestId('profile-continue')).toBeDisabled();
  await type('profile-email', 'ada2@mail.com');
  expect(screen.queryByText('This email address already has an account.')).toBeNull();
  expect(screen.getByTestId('profile-continue')).toBeEnabled();
});
