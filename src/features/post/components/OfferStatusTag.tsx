import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import type { OfferStatus } from '../post-api';

const LOOK: Record<Exclude<OfferStatus, 'PENDING'>, { label: string; box: string; text: string }> = {
  IN_PROGRESS: { label: 'In progress', box: 'bg-primary', text: 'text-white' },
  DECLINED: { label: 'Declined', box: 'bg-danger-soft', text: 'text-danger' },
  COMPLETED: { label: 'Completed', box: 'bg-grey-25', text: 'text-grey-300' },
};

export const OFFER_STATUS_LABEL = Object.fromEntries(
  Object.entries(LOOK).map(([status, look]) => [status, look.label]),
) as Record<Exclude<OfferStatus, 'PENDING'>, string>;

/** An offer's status as a small pill; a pending offer shows none (prompts/08-wallet-payments.md). */
export function OfferStatusTag({ status }: { status: OfferStatus }) {
  if (status === 'PENDING') return null;
  const look = LOOK[status];
  return (
    <View testID={`offer-status-${status}`} className={cn('rounded-full px-2.5 py-1', look.box)}>
      <Text variant="caption" weight="semibold" className={look.text}>
        {look.label}
      </Text>
    </View>
  );
}
