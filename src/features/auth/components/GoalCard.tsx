import { View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';

export type GoalCardProps = {
  label: string;
  icon: IconName;
  selected?: boolean;
  disabled?: boolean;
  /** Small line under the label, e.g. "Coming soon". */
  note?: string;
  testID?: string;
};

/**
 * A main-goal option (Figma "What is your main goal on Shoppa?"): 118 px
 * tall, 24 px corners, purple when chosen. Read as a radio button.
 */
export function GoalCard({ label, icon, selected = false, disabled = false, note, testID }: GoalCardProps) {
  const muted = disabled && !selected;
  return (
    <View
      className={cn(
        'h-[118px] items-center justify-center rounded-2xl px-4 py-2.5',
        note ? 'gap-1.5' : 'gap-2.5',
        selected ? 'bg-primary' : 'bg-grey-25',
      )}
      accessible
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={note ? `${label}, ${note.toLowerCase()}` : label}
      testID={testID}
    >
      <Icon name={icon} size={36} color={selected ? 'white' : muted ? 'grey-200' : 'grey-400'} />
      <Text weight="medium" className={selected ? 'text-white' : muted ? 'text-grey-300' : 'text-ink'}>
        {label}
      </Text>
      {note ? (
        <Text variant="caption" className="text-grey-300">
          {note}
        </Text>
      ) : null}
    </View>
  );
}
