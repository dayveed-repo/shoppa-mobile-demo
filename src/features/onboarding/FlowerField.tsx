import { View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

import { FRAME, flowerCentre, flowers } from './flower-paths';

/**
 * The flower shapes behind onboarding (white at 20%, Figma 21%). The 390 x 844
 * Figma frame is scaled to the screen width and pinned to the bottom, like the
 * screen's content, so the flowers keep their place around the photo on any
 * phone. Each flower is its own layer so it can bloom and drift on its own.
 */
export function FlowerField() {
  const { width } = useWindowDimensions();
  const scale = width / FRAME.width;
  const height = FRAME.height * scale;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="onboarding-flowers"
      style={{ position: 'absolute', left: 0, bottom: 0, width, height }}
    >
      {flowers.map((flower) => {
        const centre = flowerCentre(flower);
        return (
          <View
            key={flower.id}
            testID={`flower-${flower.id}`}
            style={{
              position: 'absolute',
              inset: 0,
              transformOrigin: [centre.x * scale, centre.y * scale, 0],
            }}
          >
            <Svg width={width} height={height} viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}>
              <Path
                d={flower.d}
                transform={`matrix(${flower.transform.join(' ')})`}
                fill={colors.white}
                fillOpacity={0.2}
              />
            </Svg>
          </View>
        );
      })}
    </View>
  );
}
