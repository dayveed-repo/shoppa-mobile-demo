import { fireEvent, render, screen } from '@testing-library/react-native';

import { offerSummary } from '../../../../test/post-fixtures';
import { formatPostDate } from '../format-date';

import { OfferRow } from './OfferRow';

it('shows the shopper, the full date and the price', async () => {
  await render(<OfferRow offer={offerSummary('o1')} onMessage={() => {}} />);
  const date = formatPostDate('2026-12-28T15:02:00.000Z');
  expect(screen.getByText('Adamu G.')).toBeOnTheScreen();
  expect(screen.getByText(date)).toBeOnTheScreen();
  expect(screen.getByText('₦48,500')).toBeOnTheScreen();
  expect(screen.getByLabelText(`Adamu G. offered ₦48,500, ${date}`)).toBeOnTheScreen();
});

// The avatar is decoration (the row's label names the shopper), so it is hidden from screen readers.
it('shows initials when the shopper has no photo, and the photo when they do', async () => {
  await render(<OfferRow offer={offerSummary('o1')} onMessage={() => {}} />);
  expect(screen.getByText('AG', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByTestId('offer-avatar-o1-photo', { includeHiddenElements: true })).toBeNull();

  await render(
    <OfferRow
      offer={offerSummary('o2', { shopper: { id: 'u2', name: 'Chioma N.', avatarUrl: 'https://x/a.png' } })}
      onMessage={() => {}}
    />,
  );
  expect(screen.getByTestId('offer-avatar-o2-photo', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('CN', { includeHiddenElements: true })).toBeNull();
});

it('calls onMessage from the bubble', async () => {
  const onMessage = jest.fn();
  await render(<OfferRow offer={offerSummary('o1')} onMessage={onMessage} />);
  await fireEvent.press(screen.getByLabelText('Chat with Adamu G.'));
  expect(onMessage).toHaveBeenCalledTimes(1);
});

it('keeps a long name to one line', async () => {
  await render(
    <OfferRow
      offer={offerSummary('o1', { shopper: { id: 'u', name: 'Oluwaseyifunmi A.', avatarUrl: null } })}
      onMessage={() => {}}
    />,
  );
  expect(screen.getByText('Oluwaseyifunmi A.')).toHaveProp('numberOfLines', 1);
});

it('shows no tag on a pending offer', async () => {
  await render(<OfferRow offer={offerSummary('o1')} onMessage={() => {}} />);
  expect(screen.queryByTestId(/^offer-status-/)).toBeNull();
});

it.each([
  ['IN_PROGRESS', 'In progress'],
  ['DECLINED', 'Declined'],
  ['COMPLETED', 'Completed'],
] as const)('tags a %s offer "%s" and says so to screen readers', async (status, label) => {
  await render(<OfferRow offer={offerSummary('o1', { status })} onMessage={() => {}} />);
  expect(screen.getByTestId(`offer-status-${status}`)).toHaveTextContent(label);
  const date = formatPostDate('2026-12-28T15:02:00.000Z');
  expect(screen.getByLabelText(`Adamu G. offered ₦48,500, ${date}, ${label.toLowerCase()}`)).toBeOnTheScreen();
});
