// Minimal Reanimated mock for Jest. Reanimated 4's own mock needs a native or
// browser runtime that Jest doesn't have. Animations resolve to their final
// value at once; tests can turn Reduce Motion on with `setReducedMotion(true)`.
const React = require('react');
const RN = require('react-native');

let reducedMotion = false;

const passThrough = (value) => value;
const lastValue = (...steps) => steps[steps.length - 1];
const easing = () => passThrough;

const Easing = {
  linear: passThrough,
  ease: passThrough,
  quad: passThrough,
  cubic: passThrough,
  bezier: easing,
  in: easing,
  out: easing,
  inOut: easing,
};

function createAnimatedComponent(Component) {
  return React.forwardRef((props, ref) => React.createElement(Component, { ...props, ref }));
}

const Animated = {
  View: RN.View,
  Text: RN.Text,
  Image: RN.Image,
  ScrollView: RN.ScrollView,
  createAnimatedComponent,
};

module.exports = {
  __esModule: true,
  default: Animated,
  ...Animated,
  Easing,
  useSharedValue: (initial) => React.useRef({ value: initial }).current,
  useAnimatedStyle: (factory) => factory(),
  useAnimatedProps: (factory) => factory(),
  useDerivedValue: (factory) => ({ value: factory() }),
  useReducedMotion: () => reducedMotion,
  // Ends at once; runs the finished callback like a completed animation.
  withTiming: (value, _config, callback) => {
    if (callback) callback(true);
    return value;
  },
  withSpring: passThrough,
  withDelay: (_delay, value) => value,
  withRepeat: passThrough,
  withSequence: lastValue,
  cancelAnimation: () => {},
  interpolate: (value, input, output) => {
    const [i0, i1] = [input[0], input[input.length - 1]];
    const [o0, o1] = [output[0], output[output.length - 1]];
    return o0 + ((value - i0) / (i1 - i0 || 1)) * (o1 - o0);
  },
  interpolateColor: (_value, _input, output) => output[0],
  runOnJS: (fn) => fn,
  /** Test helper. */
  setReducedMotion: (value) => {
    reducedMotion = value;
  },
};
