import { View } from 'react-native';

export type ProgressBarProps = {
  /** 1-based step the user is on. */
  current: number;
  total: number;
};

/** The green bar at the top right of the create-post screens (80 × 6). */
export function ProgressBar({ current, total }: ProgressBarProps) {
  const share = Math.min(Math.max(current / total, 0), 1);
  return (
    <View
      className="h-1.5 w-20 overflow-hidden rounded-full bg-grey-50"
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: current }}
    >
      <View testID="progress-fill" className="h-full rounded-full bg-success" style={{ width: `${share * 100}%` }} />
    </View>
  );
}
