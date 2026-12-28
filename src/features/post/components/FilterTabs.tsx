import { View } from 'react-native';

import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

import type { PostFilter } from '../post-api';

export const POST_FILTERS: { value: PostFilter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'COMPLETED', label: 'Completed' },
];

type FilterTabsProps = {
  value: PostFilter;
  onChange: (value: PostFilter) => void;
};

/** All / Open / Completed above My posts (mockup A2). */
export function FilterTabs({ value, onChange }: FilterTabsProps) {
  return (
    <View className="flex-row gap-2 px-5" accessibilityRole="tablist">
      {POST_FILTERS.map((filter) => {
        const selected = filter.value === value;
        return (
          <PressScale
            key={filter.value}
            onPress={() => onChange(filter.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            testID={`filter-${filter.value}`}
          >
            <View className={cn('h-9 justify-center rounded-full px-4', selected ? 'bg-primary' : 'bg-grey-25')}>
              <Text variant="body-sm" weight="medium" className={selected ? 'text-white' : 'text-grey-300'}>
                {filter.label}
              </Text>
            </View>
          </PressScale>
        );
      })}
    </View>
  );
}
