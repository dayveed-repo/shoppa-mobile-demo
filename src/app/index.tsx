import { Text, View } from 'react-native';

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-2 bg-white px-5">
      <Text className="font-display text-display text-ink">Shoppa</Text>
      <Text className="font-sans text-body text-ink">Onest Regular 16</Text>
      <Text className="font-sans-medium text-body text-ink">Onest Medium 16</Text>
      <Text className="font-sans-semibold text-body text-ink">Onest SemiBold 16</Text>
      <Text className="font-sans-bold text-heading text-ink">Onest Bold 20</Text>
    </View>
  );
}
