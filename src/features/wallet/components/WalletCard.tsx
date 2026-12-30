import * as Clipboard from 'expo-clipboard';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { formatMoney } from '@/features/post/money';
import { colors } from '@/theme/tokens';

import { HIDDEN_BALANCE, useBalanceHidden } from '../balance-visibility';
import { formatAccountNumber, type Wallet } from '../wallet-api';

type WalletCardProps = {
  wallet: Wallet;
  /** Account: the whole card opens the Wallet screen. */
  onPress?: () => void;
  /** After the account number is copied, e.g. to show a toast. */
  onCopied: () => void;
};

/** The purple balance card and the account row under it (Figma "wallet", approved mockups "Account" and "Wallet"). */
export function WalletCard({ wallet, onPress, onCopied }: WalletCardProps) {
  const [hidden, setHidden] = useBalanceHidden();
  const balance = formatMoney(wallet.balanceAmount, wallet.currency);

  const card = (
    <View className="h-[140px] items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-primary">
      <Svg width="100%" height="100%" viewBox="0 0 350 140" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Circle cx={20} cy={120} r={42} fill={colors['primary-muted']} opacity={0.45} />
        <Circle cx={330} cy={10} r={40} fill={colors['primary-muted']} opacity={0.45} />
        <Circle cx={325} cy={130} r={26} fill={colors['primary-muted']} opacity={0.45} />
      </Svg>
      <Text variant="caption" weight="medium" className="text-primary-faint">
        WALLET BALANCE
      </Text>
      <View className="flex-row items-center gap-2.5">
        <Text
          variant="display"
          className="text-white"
          accessibilityLabel={hidden ? 'Balance hidden' : `Balance ${balance}`}
          testID="wallet-balance"
        >
          {hidden ? HIDDEN_BALANCE : balance}
        </Text>
        <Pressable
          onPress={() => setHidden(!hidden)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
          testID="wallet-balance-toggle"
        >
          <Icon name={hidden ? 'eye-off' : 'eye'} size={22} color="white" />
        </Pressable>
      </View>
      {onPress ? (
        <Text variant="caption" className="text-primary-faint">
          Tap to open your wallet
        </Text>
      ) : null}
    </View>
  );

  async function copy() {
    await Clipboard.setStringAsync(wallet.account.number);
    onCopied();
  }

  return (
    <View className="gap-2">
      {onPress ? (
        <PressScale
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel="Open your wallet"
          testID="wallet-card"
        >
          {card}
        </PressScale>
      ) : (
        card
      )}
      <Pressable
        onPress={copy}
        accessibilityRole="button"
        accessibilityLabel={`${wallet.account.bankName} account ${wallet.account.number}. Copy account number`}
        testID="wallet-copy"
        className="h-12 flex-row items-center justify-center gap-3.5 rounded-full bg-grey-25"
      >
        <Text variant="body-sm" className="text-grey-400">
          {wallet.account.bankName}
        </Text>
        <View className="h-[18px] w-px bg-grey-150" />
        <Text variant="body-sm" className="text-grey-400" testID="wallet-account-number">
          {formatAccountNumber(wallet.account.number)}
        </Text>
        <Icon name="copy" size={16} color="grey-400" />
      </Pressable>
    </View>
  );
}
