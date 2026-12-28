import { fireEvent, screen } from 'expo-router/testing-library';

import { renderAuthApp, stubApi } from '../../../../../test/auth-app';

beforeEach(() => {
  stubApi({});
});

afterEach(() => jest.restoreAllMocks());

async function openNote() {
  await renderAuthApp({ signedIn: true, initialUrl: '/create-post/note', postDraft: { category: 'Food' } });
  await screen.findByText('Add a note');
}

it('needs a note before Continue', async () => {
  await openNote();
  expect(screen.getByLabelText('Step 3 of 5')).toBeOnTheScreen();
  expect(screen.getByTestId('note-continue')).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('note-input'), '   ');
  expect(screen.getByTestId('note-continue')).toBeDisabled();
  await fireEvent.changeText(screen.getByTestId('note-input'), 'Blend the pepper, please.');
  expect(screen.getByTestId('note-continue')).toBeEnabled();
});

it('counts characters up to 250 and turns the count red at the limit', async () => {
  await openNote();
  expect(screen.getByText('0/250')).toBeOnTheScreen();
  expect(screen.getByTestId('note-input').props.maxLength).toBe(250);
  await fireEvent.changeText(screen.getByTestId('note-input'), 'x'.repeat(250));
  expect(screen.getByText('250/250')).toHaveProp('className', expect.stringContaining('text-danger'));
});

it('moves on to the budget step', async () => {
  await openNote();
  await fireEvent.changeText(screen.getByTestId('note-input'), 'Blend the pepper, please.');
  await fireEvent.press(screen.getByTestId('note-continue'));
  expect(await screen.findByText('Enter your budget')).toBeOnTheScreen();
});
