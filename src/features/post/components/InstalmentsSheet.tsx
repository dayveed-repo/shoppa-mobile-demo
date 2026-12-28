import { useEffect, useState } from 'react';
import { Pressable, Switch, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

import {
  formatMoney,
  PAYMENT_COUNT,
  paymentLabel,
  paymentTypeFor,
  splitAmount,
  type PaymentType,
} from '../money';

export type InstalmentsSheetProps = {
  visible: boolean;
  /** Budget in kobo, for the split. */
  budgetAmount: number;
  /** The draft's choice, restored when the sheet reopens. */
  paymentType: PaymentType | null;
  onClose: () => void;
  onConfirm: (paymentType: PaymentType) => void;
};

/** Figma's sheet is 290 px; the split adds a row per payment plus its note. */
const BASE_HEIGHT = 290;
const SPLIT_ROW = 30;
const SPLIT_EXTRA = 96;

/**
 * Figma "Instalments": Skip moves on with full payment. Turning on "Pay in
 * instalments" changes Skip to Continue, which stays off until 2 or 3 is
 * picked; the split then shows under the choice (prompts/03-create-post.md).
 */
export function InstalmentsSheet({ visible, budgetAmount, paymentType, onClose, onConfirm }: InstalmentsSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [inInstalments, setInInstalments] = useState(false);
  const [count, setCount] = useState<2 | 3 | null>(null);

  useEffect(() => {
    if (!visible) return;
    const saved = paymentType ? PAYMENT_COUNT[paymentType] : 1;
    setInInstalments(saved > 1);
    setCount(saved === 2 || saved === 3 ? saved : null);
  }, [visible, paymentType]);

  const parts = inInstalments && count ? splitAmount(budgetAmount, count) : [];
  const uneven = parts.length > 0 && parts[0] !== parts[parts.length - 1];
  const sheetHeight = BASE_HEIGHT + insets.bottom + (parts.length ? parts.length * SPLIT_ROW + SPLIT_EXTRA : 0);

  function toggle(on: boolean) {
    setInInstalments(on);
    if (!on) setCount(null);
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      showClose={false}
      heightRatio={Math.min(sheetHeight / height, 0.9)}
      testID="instalments-sheet"
    >
      <View className="-mt-[11px] gap-5">
        <View className="flex-row items-center justify-between">
          <Text variant="display-sm" accessibilityRole="header">
            Instalments
          </Text>
          <Pill
            variant="solid"
            size="md"
            label={inInstalments ? 'Continue' : 'Skip'}
            disabled={inInstalments && !count}
            onPress={() => onConfirm(inInstalments && count ? paymentTypeFor(count) : 'FULL')}
            testID="instalments-confirm"
          />
        </View>

        <View className="flex-row items-center justify-between">
          <Text weight="medium">Pay in instalments</Text>
          <Switch
            testID="instalments-toggle"
            value={inInstalments}
            onValueChange={toggle}
            accessibilityLabel="Pay in instalments"
            trackColor={{ false: colors['grey-50'], true: colors.success }}
            thumbColor={colors.white}
            ios_backgroundColor={colors['grey-50']}
          />
        </View>

        {inInstalments ? (
          <View className="flex-row gap-2.5" accessibilityRole="radiogroup">
            {([2, 3] as const).map((option) => {
              const checked = count === option;
              return (
                <Pressable
                  key={option}
                  testID={`instalments-${option}`}
                  onPress={() => setCount(option)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  className={cn(
                    'h-[52px] flex-1 items-center justify-center rounded-lg border-2 bg-white',
                    checked ? 'border-success' : 'border-grey-50',
                  )}
                >
                  <Text weight="medium">{`${option} Instalments`}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {parts.length ? (
          <View testID="instalments-split" className="gap-2 rounded-lg bg-grey-25 px-4 py-3">
            {parts.map((amount, index) => (
              <View key={index} className="flex-row justify-between">
                <Text variant="body-sm" className="text-grey-400">
                  {paymentLabel(index)}
                </Text>
                <Text variant="body-sm" weight="semibold">
                  {formatMoney(amount)}
                </Text>
              </View>
            ))}
            <Text variant="caption" weight="regular" className="text-grey-300">
              {`Total ${formatMoney(budgetAmount)}. ${
                uneven ? 'The extra kobo go on the first payments.' : 'Shoppers see this when they make an offer.'
              }`}
            </Text>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}
