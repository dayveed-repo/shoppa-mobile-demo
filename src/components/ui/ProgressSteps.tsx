import { View } from 'react-native';

import { cn } from '@/lib/cn';

export type ProgressStepsProps = {
  /** 1-based step the user is on. Steps up to it are filled. */
  current: number;
  total?: number;
};

/** The short bars at the top right of the sign-up screens (33 × 6, 8 apart). */
export function ProgressSteps({ current, total = 3 }: ProgressStepsProps) {
  return (
    <View
      className="flex-row gap-2"
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: current }}
    >
      {Array.from({ length: total }, (_, index) => (
        <View
          key={index}
          testID={`progress-step-${index + 1}`}
          className={cn('h-1.5 w-[33px] rounded-full', index < current ? 'bg-primary' : 'bg-grey-50')}
        />
      ))}
    </View>
  );
}
