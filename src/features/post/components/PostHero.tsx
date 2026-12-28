import { ScrollView, TextInput, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { PressScale } from '@/components/ui/PressScale';
import { Text } from '@/components/ui/Text';
import { colors, fontSize } from '@/theme/tokens';

import { CATEGORY_CHIPS, type Category } from '../categories';

// Fixed sizes from the Figma Post tab: 50 px field and button, 18 px side
// padding, 36 px chips with a 1.5 px border. Kept here, not in the screen.
const [inputSize, { letterSpacing }] = fontSize['body-sm'];
const inputStyle = {
  height: 50,
  paddingHorizontal: 18,
  fontSize: parseFloat(inputSize),
  letterSpacing: parseFloat(letterSpacing),
  color: colors.ink,
};

type PostHeroProps = {
  greeting: string;
  query: string;
  onChangeQuery: (text: string) => void;
  onGetOffers: () => void;
  onPickCategory: (category: Category) => void;
};

/** The middle of the Post tab: greeting, what-to-buy field, Get Offers and category chips. */
export function PostHero({ greeting, query, onChangeQuery, onGetOffers, onPickCategory }: PostHeroProps) {
  return (
    <View className="gap-6">
      <View className="gap-6 px-5">
        <Text variant="body-sm" weight="semibold" className="text-white" testID="post-greeting">
          {greeting}
        </Text>
        <View className="gap-2.5">
          <Text variant="display-sm" className="text-white" accessibilityRole="header">
            Post a request. Get your Shoppa.
          </Text>
          <TextInput
            value={query}
            onChangeText={onChangeQuery}
            onSubmitEditing={onGetOffers}
            returnKeyType="go"
            placeholder="What do you want to buy?"
            placeholderTextColor={colors['grey-150']}
            selectionColor={colors.primary}
            accessibilityLabel="What do you want to buy?"
            testID="post-query"
            className="font-sans-medium rounded-full bg-grey-25"
            style={inputStyle}
          />
          <PressScale onPress={onGetOffers} accessibilityRole="button" testID="get-offers">
            <View
              className="flex-row items-center justify-between rounded-full bg-primary-deep"
              style={{ height: 50, paddingLeft: 18, paddingRight: 18 }}
            >
              <Text variant="body-sm" weight="semibold" className="text-white">
                Get Offers
              </Text>
              <Icon name="chevron-right" color="white" />
            </View>
          </PressScale>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-1.5 px-5"
        accessibilityLabel="Categories"
      >
        {CATEGORY_CHIPS.map((chip) => (
          <PressScale
            key={chip.label}
            onPress={() => onPickCategory(chip.category)}
            accessibilityRole="button"
            accessibilityLabel={chip.label}
            testID={`chip-${chip.category}`}
          >
            <View
              className="flex-row items-center gap-2.5 rounded-full border-white/30"
              style={{ height: 36, borderWidth: 1.5, paddingHorizontal: 14 }}
            >
              <Icon name={chip.icon} size={18} color="white" />
              <Text variant="body-sm" weight="medium" className="text-white">
                {chip.label}
              </Text>
            </View>
          </PressScale>
        ))}
      </ScrollView>
    </View>
  );
}
