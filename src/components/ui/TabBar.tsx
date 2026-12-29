import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type TabMeta = { label: string; icon: IconName; activeIcon: IconName };

type Tint = 'white' | 'primary' | 'primary-faint' | 'grey-200';

// Written out in full so Tailwind finds the class names.
const labelClass: Record<Tint, string> = {
  white: 'text-white',
  primary: 'text-primary',
  'primary-faint': 'text-primary-faint',
  'grey-200': 'text-grey-200',
};

/** The four main tabs, by route name (src/app/(app)/(tabs)). */
export const MAIN_TABS: Record<string, TabMeta> = {
  index: {
    label: 'Post',
    icon: 'plus-circle',
    activeIcon: 'plus-circle-filled',
  },
  shop: { label: 'Shop', icon: 'store', activeIcon: 'store' },
  messages: {
    label: 'Messages',
    icon: 'message',
    activeIcon: 'message-filled',
  },
  account: { label: 'Account', icon: 'user', activeIcon: 'user-filled' },
};

/**
 * The main tab bar from Figma. Purple while the Post tab is open (it sits on
 * the purple Post screen), white on the other tabs. `dots` puts a small
 * `unread` dot on a tab's icon by route name (Messages while a chat is unread).
 */
export function MainTabBar({
  state,
  emitter,
  navigateToTab,
  insets,
  dots = {},
}: BottomTabBarProps & { dots?: Record<string, boolean> }) {
  const onPurple = state.routes[state.index]?.name === 'index';

  return (
    <View
      testID="main-tab-bar"
      accessibilityRole="tablist"
      className={cn('flex-row border-t', onPurple ? 'border-primary-muted/35 bg-primary' : 'border-grey-25 bg-white')}
      // The home-indicator inset is a device value, so it stays a style.
      style={{ paddingBottom: insets.bottom }}
    >
      {state.routes.map((route, index) => {
        const meta = MAIN_TABS[route.name];
        if (!meta) return null;
        const focused = index === state.index;
        const tint: Tint = focused ? (onPurple ? 'white' : 'primary') : onPurple ? 'primary-faint' : 'grey-200';

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={dots[route.name] ? `${meta.label}, unread` : meta.label}
            accessibilityState={{ selected: focused }}
            testID={`tab-${route.name}`}
            className="flex-1 items-center gap-1.5 pb-3 pt-3"
          >
            <View>
              <Icon name={focused ? meta.activeIcon : meta.icon} color={tint} />
              {dots[route.name] ? (
                <View
                  testID={`tab-dot-${route.name}`}
                  className={cn(
                    'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 bg-unread',
                    onPurple ? 'border-primary' : 'border-white',
                  )}
                />
              ) : null}
            </View>
            <Text variant="caption" weight={focused ? 'semibold' : 'medium'} className={labelClass[tint]}>
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
