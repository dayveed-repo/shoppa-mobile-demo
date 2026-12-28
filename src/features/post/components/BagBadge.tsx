import { View } from 'react-native';

import { Icon } from '@/components/ui/Icon';

/** The purple bag in a soft circle that starts each post (no item photo in lists). */
export function BagBadge() {
  return (
    <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
      <Icon name="bag" size={22} color="primary" />
    </View>
  );
}
