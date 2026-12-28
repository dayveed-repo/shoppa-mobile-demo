import { fireEvent, screen, within } from 'expo-router/testing-library';

import { renderAuthApp, stubApi } from '../../../../../test/auth-app';

beforeEach(() => {
  stubApi({});
});

afterEach(() => jest.restoreAllMocks());

async function openBudget(budget: number | null = null) {
  await renderAuthApp({
    signedIn: true,
    initialUrl: '/create-post/budget',
    postDraft: { category: 'Food', note: 'Blend the pepper.', budget },
  });
  await screen.findByText('Enter your budget');
}

const type = (text: string) => fireEvent.changeText(screen.getByTestId('budget-input'), text);

it('shows ₦ and formats the amount as the buyer types', async () => {
  await openBudget();
  expect(screen.getByLabelText('Step 4 of 5')).toBeOnTheScreen();
  expect(screen.getByText('₦')).toBeOnTheScreen();
  expect(screen.getByTestId('budget-input').props.keyboardType).toBe('number-pad');
  await type('50000');
  expect(screen.getByTestId('budget-input').props.value).toBe('50,000');
  expect(screen.getByTestId('budget-continue')).toBeEnabled();
});

it('explains a budget out of range and keeps Continue off', async () => {
  await openBudget();
  expect(screen.getByTestId('budget-continue')).toBeDisabled();
  await type('0');
  expect(screen.getByText('Enter a budget of at least ₦1.')).toBeOnTheScreen();
  expect(screen.getByTestId('budget-continue')).toBeDisabled();
  await type('10000001');
  expect(screen.getByText('Your budget can be at most ₦10,000,000.')).toBeOnTheScreen();
  await type('1');
  expect(screen.queryByText(/Enter a budget|at most/)).toBeNull();
  expect(screen.getByTestId('budget-continue')).toBeEnabled();
});

it('Skip moves on with full payment', async () => {
  await openBudget(50_000);
  await fireEvent.press(screen.getByTestId('budget-continue'));
  const sheet = within(screen.getByTestId('instalments-sheet'));
  expect(sheet.getByText('Skip')).toBeOnTheScreen();
  expect(sheet.queryByLabelText('Close')).toBeNull();
  await fireEvent.press(sheet.getByTestId('instalments-confirm'));
  expect(await screen.findByText('Add a delivery address')).toBeOnTheScreen();
});

it('with instalments on, Continue waits for 2 or 3 and shows the split', async () => {
  await openBudget(50_000);
  await fireEvent.press(screen.getByTestId('budget-continue'));
  const sheet = within(screen.getByTestId('instalments-sheet'));
  await fireEvent(sheet.getByTestId('instalments-toggle'), 'valueChange', true);

  expect(sheet.getByText('Continue')).toBeOnTheScreen();
  expect(sheet.getByTestId('instalments-confirm')).toBeDisabled();
  expect(sheet.queryByTestId('instalments-split')).toBeNull();

  await fireEvent.press(sheet.getByTestId('instalments-2'));
  expect(sheet.getByTestId('instalments-2')).toBeChecked();
  const split = within(sheet.getByTestId('instalments-split'));
  expect(split.getByText('1st payment')).toBeOnTheScreen();
  expect(split.getAllByText('₦25,000')).toHaveLength(2);
  expect(split.getByText('Total ₦50,000. Shoppers see this when they make an offer.')).toBeOnTheScreen();
  expect(sheet.getByTestId('instalments-confirm')).toBeEnabled();

  await fireEvent.press(sheet.getByTestId('instalments-confirm'));
  expect(await screen.findByText('Add a delivery address')).toBeOnTheScreen();
});

it('puts the extra kobo on the first payments when 3 does not divide evenly', async () => {
  await openBudget(50_000);
  await fireEvent.press(screen.getByTestId('budget-continue'));
  const sheet = within(screen.getByTestId('instalments-sheet'));
  await fireEvent(sheet.getByTestId('instalments-toggle'), 'valueChange', true);
  await fireEvent.press(sheet.getByTestId('instalments-3'));
  const split = within(sheet.getByTestId('instalments-split'));
  expect(split.getAllByText('₦16,666.67')).toHaveLength(2);
  expect(split.getByText('₦16,666.66')).toBeOnTheScreen();
  expect(split.getByText('3rd payment')).toBeOnTheScreen();
});

it('turning instalments off goes back to Skip', async () => {
  await openBudget(50_000);
  await fireEvent.press(screen.getByTestId('budget-continue'));
  const sheet = within(screen.getByTestId('instalments-sheet'));
  await fireEvent(sheet.getByTestId('instalments-toggle'), 'valueChange', true);
  await fireEvent.press(sheet.getByTestId('instalments-3'));
  await fireEvent(sheet.getByTestId('instalments-toggle'), 'valueChange', false);
  expect(sheet.getByText('Skip')).toBeOnTheScreen();
  expect(sheet.queryByTestId('instalments-split')).toBeNull();
  expect(sheet.getByTestId('instalments-confirm')).toBeEnabled();
});
