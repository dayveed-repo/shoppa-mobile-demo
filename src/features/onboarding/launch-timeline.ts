import { motion } from '@/theme/tokens';

/**
 * Every timing of the launch splash and the onboarding build-in, in ms
 * (prompts/07-splash.md and its approved mockup). The splash, onboarding and
 * their tests all read this object, so the numbers live in one place.
 */
export const launchTimeline = {
  /** The logo stays at least this long, so a fast start never cuts it short. */
  logoMin: 1200,
  bag: { delay: 80, dropFrom: 48, fadeMs: 200, landsAt: 380, squashMs: 220 },
  name: { delay: 340, rise: 12, durationMs: 420 },
  /** The bag breathes like BrandLoader while the session is still loading. */
  breatheLoop: motion.loop,
  /** Signed out: the logo slides onto onboarding's bag, then the splash goes. */
  toOnboardingMs: 420,
  /** Signed out, no measured bag: how far the logo moves down (Figma 382 to 397). */
  toOnboardingShift: 15,
  /** Signed in: the bag zooms through and the purple opens in a circle. */
  toAppMs: 600,
  zoomTo: 14,
  /** Reduce Motion: fades only. */
  reducedFadeMs: 300,
  /** Onboarding build-in, from the moment the splash hands over. */
  intro: {
    flowersFrom: 50,
    flowerGap: 70,
    flowerScaleFrom: 0.4,
    flowerRotateFrom: -24,
    photo: 150,
    photoScaleFrom: 0.85,
    eyebrow: 180,
    headline: 300,
    headlineRise: 16,
    /** Apple, Google, the Login and Sign Up row, the legal line. */
    actions: [450, 530, 610, 690],
    actionRise: 24,
    fadeMs: 360,
  },
  /** Onboarding flowers after the build-in: a slow drift, one after another. */
  drift: { loopMs: 12000, offset: 6, degrees: 6, stagger: 300 },
} as const;

/** How long the hand-over runs before the splash unmounts. */
export function handoverMs(target: 'signedIn' | 'signedOut', reduceMotion: boolean) {
  if (reduceMotion) return target === 'signedOut' ? 0 : launchTimeline.reducedFadeMs;
  return target === 'signedOut' ? launchTimeline.toOnboardingMs : launchTimeline.toAppMs;
}
