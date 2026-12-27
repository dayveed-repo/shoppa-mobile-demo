import { View } from 'react-native';

import { Icon } from './Icon';
import { Text } from './Text';

export type InlineErrorProps = {
  message: string;
  testID?: string;
};

/** Plain-language error shown under the control that failed. */
export function InlineError({ message, testID = 'inline-error' }: InlineErrorProps) {
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-start gap-2 rounded-lg bg-danger-soft px-3 py-2"
    >
      <Icon name="alert" size={16} color="danger" />
      <Text variant="caption" weight="medium" className="flex-1 text-danger">
        {message}
      </Text>
    </View>
  );
}
