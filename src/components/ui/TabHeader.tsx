import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from './Text';

/** Title at the top of the white tabs (Shop, Messages, Account). */
export function TabHeader({ title }: { title: string }) {
  return (
    <SafeAreaView edges={['top']} className="bg-white px-5 pb-1 pt-6">
      <Text variant="display" accessibilityRole="header">
        {title}
      </Text>
    </SafeAreaView>
  );
}
