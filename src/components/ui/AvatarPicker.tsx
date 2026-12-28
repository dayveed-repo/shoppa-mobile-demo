import { Image } from "expo-image";
import { View } from "react-native";

import { cn } from "@/lib/cn";

import { Icon } from "./Icon";
import { PressScale } from "./PressScale";
import { Text } from "./Text";

export type AvatarPickerProps = {
  /** Local or remote photo; empty shows the placeholder. */
  uri?: string | null;
  onPress: () => void;
  /** Plain-language problem with the photo, under the label. */
  error?: string | null;
  disabled?: boolean;
  testID?: string;
};

/**
 * The rounded profile photo from Figma "Create a Profile" (136 × 100, fully
 * rounded ends with corner smoothing) with
 * "Add image", or "Change image" once a photo is chosen. Choosing the photo
 * (picker, crop, type check) is the screen's job.
 */
export function AvatarPicker({
  uri,
  onPress,
  error,
  disabled = false,
  testID,
}: AvatarPickerProps) {
  const label = uri ? "Change image" : "Add image";

  return (
    <View className="items-center gap-2">
      <PressScale
        testID={testID}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={
          uri ? "Change profile photo" : "Add a profile photo"
        }
        accessibilityState={{ disabled }}
        className="self-center"
      >
        {/* Layout lives on this inner View: PressScale's className only reaches
            the outer touch area, not the animated view around its children. */}
        <View className="items-center gap-2">
          <View
            className={cn(
              "h-[100px] w-[136px] overflow-hidden rounded-full bg-grey-25",
              error && "border border-danger",
            )}
            // Figma's corner smoothing: iOS draws the same continuous curve.
            style={{ borderCurve: "continuous" }}
          >
            {uri ? (
              <Image
                source={{ uri }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
                accessibilityIgnoresInvertColors
                testID={testID ? `${testID}-image` : undefined}
              />
            ) : (
              <View className="items-center pt-[34px]">
                <Icon name="user-filled" size={84} color="grey-100" />
              </View>
            )}
          </View>
          <Text
            variant="body-sm"
            weight="medium"
            className="text-center text-link"
          >
            {label}
          </Text>
        </View>
      </PressScale>
      {error ? (
        <Text
          variant="caption"
          className="text-center text-danger"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
