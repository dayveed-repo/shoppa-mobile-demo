import { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fontSize } from '@/theme/tokens';

import { CATEGORIES } from '../categories';

const [searchSize, { letterSpacing }] = fontSize['body-sm'];

export type CategorySheetProps = {
  visible: boolean;
  /** The draft's category; ticked when the sheet opens. */
  selected: string | null;
  onClose: () => void;
  onDone: (category: string) => void;
};

/** Figma "Select a Category": search, the category list with radios, Done. */
export function CategorySheet({ visible, selected, onClose, onDone }: CategorySheetProps) {
  const insets = useSafeAreaInsets();
  const [choice, setChoice] = useState<string | null>(selected);
  const [query, setQuery] = useState('');

  // Each opening starts from the draft's category and an empty search.
  useEffect(() => {
    if (visible) {
      setChoice(selected);
      setQuery('');
    }
  }, [visible, selected]);

  const search = query.trim().toLowerCase();
  const matches = search ? CATEGORIES.filter((category) => category.toLowerCase().includes(search)) : CATEGORIES;

  return (
    <BottomSheet visible={visible} onClose={onClose} heightRatio={0.8} testID="category-sheet">
      <View className="flex-1 gap-6" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="gap-3.5">
          <Text variant="display-sm" accessibilityRole="header">
            Select a category
          </Text>
          <View className="h-12 flex-row items-center gap-2 rounded-full bg-grey-25 px-4">
            <Icon name="search" size={20} color="grey-200" />
            <TextInput
              testID="category-search"
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories"
              placeholderTextColor={colors['grey-200']}
              selectionColor={colors.primary}
              accessibilityLabel="Search categories"
              autoCorrect={false}
              returnKeyType="search"
              className="font-sans-medium h-full flex-1"
              style={{ fontSize: parseFloat(searchSize), letterSpacing: parseFloat(letterSpacing), color: colors.ink }}
            />
          </View>
        </View>

        <View className="flex-1 gap-1">
          {search ? null : (
            <Text variant="body-sm" weight="medium" className="text-grey-150">
              Popular categories
            </Text>
          )}
          {matches.length === 0 ? (
            <EmptyState
              icon="search"
              title="No categories found"
              message="Try another word, or choose Others."
              testID="category-empty"
            />
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" accessibilityRole="radiogroup">
              {matches.map((category) => {
                const checked = category === choice;
                return (
                  <Pressable
                    key={category}
                    testID={`category-option-${category}`}
                    onPress={() => setChoice(category)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    accessibilityLabel={category}
                    className="flex-row items-center justify-between py-[13px]"
                  >
                    <Text weight="medium">{category}</Text>
                    {checked ? (
                      <Icon name="check-circle" size={24} color="success" />
                    ) : (
                      <View className="h-6 w-6 items-center justify-center">
                        <View className="h-5 w-5 rounded-full border-[1.5px] border-grey-100" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <Button label="Done" disabled={!choice} onPress={() => choice && onDone(choice)} testID="category-done" />
      </View>
    </BottomSheet>
  );
}
