import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import type { PostStatus } from '../post-api';

export const POST_STATUS_LOOK: Record<PostStatus, { label: string; box: string; text: string }> = {
  OPEN: { label: 'Open', box: 'bg-primary-soft', text: 'text-primary' },
  IN_PROGRESS: { label: 'In progress', box: 'bg-primary', text: 'text-white' },
  COMPLETED: { label: 'Completed', box: 'bg-grey-25', text: 'text-grey-300' },
};

/** A post's status as a small pill (mockup A2 and C2). */
export function StatusChip({ status }: { status: PostStatus }) {
  const look = POST_STATUS_LOOK[status];
  return (
    <View testID={`status-${status}`} className={cn('rounded-full px-2.5 py-1', look.box)}>
      <Text variant="caption" weight="semibold" className={look.text}>
        {look.label}
      </Text>
    </View>
  );
}
