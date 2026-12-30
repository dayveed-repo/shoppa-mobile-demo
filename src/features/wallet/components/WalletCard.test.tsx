import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';

import { wallet } from '../../../../test/order-fixtures';
import { setBalanceHidden } from '../balance-visibility';

import { WalletCard } from './WalletCard';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

afterEach(() => act(() => setBalanceHidden(false)));

it('shows the balance with kobo only when there are some, and the account in groups', async () => {
  await render(<WalletCard wallet={wallet()} onCopied={jest.fn()} />);
  expect(screen.getByTestId('wallet-balance')).toHaveTextContent('₦60,460');
  expect(screen.getByText('Shoppa Demo')).toBeOnTheScreen();
  expect(screen.getByTestId('wallet-account-number')).toHaveTextContent('9912 345 678');
  expect(screen.queryByText('Tap to open your wallet')).toBeNull();
});

it('hides the balance on every card until shown again', async () => {
  await render(
    <>
      <WalletCard wallet={wallet()} onCopied={jest.fn()} />
      <WalletCard wallet={wallet({ balanceAmount: 1_666_666 })} onCopied={jest.fn()} />
    </>,
  );
  await fireEvent.press(screen.getAllByTestId('wallet-balance-toggle')[0]);
  expect(screen.getAllByTestId('wallet-balance').map((b) => b.props.children)).toEqual(['₦••••••', '₦••••••']);
  expect(screen.getAllByLabelText('Show balance')).toHaveLength(2);

  await fireEvent.press(screen.getAllByTestId('wallet-balance-toggle')[1]);
  expect(screen.getAllByTestId('wallet-balance')[1]).toHaveTextContent('₦16,666.66');
});

it('copies the plain account number', async () => {
  const onCopied = jest.fn();
  await render(<WalletCard wallet={wallet()} onCopied={onCopied} />);
  await fireEvent.press(screen.getByTestId('wallet-copy'));
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith('9912345678');
  expect(onCopied).toHaveBeenCalled();
});

it('opens the wallet when the card is tappable', async () => {
  const onPress = jest.fn();
  await render(<WalletCard wallet={wallet()} onPress={onPress} onCopied={jest.fn()} />);
  expect(screen.getByText('Tap to open your wallet')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('wallet-card'));
  expect(onPress).toHaveBeenCalled();
});
