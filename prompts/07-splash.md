# 07. Splash and onboarding

Status: done
Branch: feature/splash
Date: 2026-12-29

## Goal

Opening Shoppa plays a short branded animation: the bag drops in and "Shoppa" rises. Signed-out users then watch the onboarding screen build itself around the bag, with Apple, Google, Login and Sign Up. Signed-in users see the bag zoom through into the Post tab.

## Context

- Figma file `PmGdbP0TbimBp0FzxOQV3l`, page 2, "Splash Screen" section, read 2026-12-29:
  - Frame 1 (`2947:10527`): logo splash.
  - Frame 2 (`2947:10496`): onboarding.
  - Exact values are under "Screens, API and design". Figma has no motion or prototype transitions for these frames.
- Animated mockup, which needs approval because the motion isn't in Figma: https://claude.ai/artifact/KSDbGvQR2kchSS2CyucV6u. Phone 1 is signed out, phone 2 signed in, phone 3 Reduce Motion, followed by a timing table.
- Research: 60fps.design "Splash" patterns: Opal's logo reveal, the District and Atlas intros, and Duolingo's zoom-in reveal. The common moves are a scaling logo, a fading background and elements revealed one after another.
- Builds on `02-auth.md`:
  - It put splash and onboarding off to this feature.
  - Apple and Google show "coming soon".
  - Sign-up step 1 is today's first signed-out screen.
  - `AuthScreen` already hides its back button when there's nothing to go back to.
- Today's code:
  - `src/app/_layout.tsx` holds the native splash until fonts load.
  - `RootNavigator` hides it once the saved session is read.
  - `(auth)/_layout.tsx` anchors on `signup`.
  - `BrandLoader` has the bag "breathe" loop.
  - `WelcomeShapes` shows how decorative shapes are drawn on purple.
- Skills: `expo-animation` (Reanimated: shared values, `withSpring`, `withDelay`, `useReducedMotion`, animated SVG props), `expo-router` (the anchor and guard), `expo-design-system` (new components).
- Libraries: Reanimated and react-native-svg, both already installed and both in Expo Go. No new libraries.

## Decisions

Answers from the user (2026-12-29):

1. **Launch screen:** a plain Shoppa-purple still screen (#905FF8, no logo) in `app.json`. The animation then runs in the app, starting from an empty purple frame and ending exactly on Figma frame 1. In Expo Go, Expo's own loader shows before it. Q1 chose the still screen to match frame 1; Q9 changed it to plain purple so the drop-in doesn't jump.
2. **Logo motion (about 1.2 s):**
   - The bag drops in with a spring and squashes slightly on landing.
   - "Shoppa" rises under it a beat later.
   - If reading the saved sign-in takes longer, the bag "breathes" like `BrandLoader` until it's done.
3. **Into onboarding (signed out):**
   - The bag stays where it is. The logo moves down 15 px to its onboarding spot, and "Shoppa" turns into "Welcome to Shoppa".
   - The flower shapes bloom in one by one, the photo scales up, and the headline rises.
   - Then the buttons slide up one after another.
   - About 1 s, on one continuous screen.
4. **Signed in:** the bag grows and fades as the purple opens out in a circle from its centre, showing the Post tab. About 0.6 s.
5. **Onboarding afterwards:** the flowers drift and turn very slowly (12 s loop).
6. **Landing:**
   - Onboarding is the signed-out first screen every time, after launch and after logging out.
   - Sign Up opens phone step 1 and Login opens Log in; both now show a back button to onboarding.
   - The full build-in plays only on app launch. Reached any other way, onboarding is simply there, with the flowers drifting.
7. **Legal links:** tapping "Terms and Conditions" or "Privacy Policy" shows an info toast: "Terms and Conditions are coming soon" or "The Privacy Policy is coming soon".
8. **Legal line colour:** the existing `primary-faint` (#DDCFFD) instead of Figma's #D5C2FC. No new token.

Defaults:

- **Apple and Google buttons** show "Sign up with Apple is coming soon" or "Sign up with Google is coming soon" (per `02-auth.md`). (default)
- **Session ended by the API:** the app still lands on Log in with "Your session has ended…", not onboarding. Onboarding is behind the same `!endedMessage` guard as sign-up. (default)
- **Reduce Motion** (`useReducedMotion()`): nothing moves. Logo and onboarding fade in (300 ms), the signed-in hand-over is a 300 ms fade, and the flowers don't drift. (default)
- **Taps during the build-in:** a button works as soon as it's visible. Nothing else on the screen takes taps. (default)
- **Minimum logo time:** 1.2 s from the first in-app frame, so a fast session read never cuts the animation short. No maximum: the bag breathes until the session is known. (default)
- **Status bar:** light (white) on the splash and onboarding, like Welcome. (default)
- **Figma's 40 px background blur** behind the buttons is left out. On a flat purple it's invisible, and it would need `expo-blur`. (default)
- **Copy:** Figma's copy is used as written: "Welcome to Shoppa", "Post What You Need / Let Shoppers Do the Rest", "Sign up with Apple", "Sign up with Google", "Login", "Sign Up", and the legal line. "Login" is a noun; as a button it should arguably be "Log in" (the Log in screen's own title). Kept as in Figma unless you say otherwise. (default)

## Scope

- In: the native launch screen colour; the animated logo splash; the signed-in zoom-through; the onboarding screen (route, layout, build-in, drift, buttons, toasts); onboarding as the signed-out first screen; back buttons on Log in and sign-up step 1; Reduce Motion.
- Out (for later): real Apple and Google sign-in; terms and privacy pages; the app icon and Android adaptive icon (still the Expo template's); haptics (would need `expo-haptics`); a Maestro flow.

## Screens, API and design

No API changes. No backend work.

**Native launch screen** (`app.json`, `expo-splash-screen` plugin): `backgroundColor` `#905FF8` and no image. `assets/images/splash-icon.png` is then unused, so it's deleted. Shown only in real builds.

**Hand-over from the native screen:**
- The root layout hides the native splash as soon as fonts are loaded (today it waits for the session as well).
- `LaunchSplash` is then on screen in the same purple, so there's no flash.
- `RootNavigator` keeps rendering the Stack underneath. `LaunchSplash` is an absolute, full-screen layer above it until it finishes, then it unmounts.

**`LaunchSplash`** (`src/features/onboarding/LaunchSplash.tsx`):
- Purple fill (`bg-primary`), with the bag (white `bag-filled`, 36 px, centred at x 177, y 382 in the 390 × 844 frame; centred horizontally and placed by the same offset from the centre on other screen sizes) and "Shoppa" under it (`text-display` Clash Grotesk 24/36, white, 8 px gap).
- Timeline (also in the mockup):
  - 80 ms: the bag drops from 48 px above (Reanimated `withSpring`, damping about 12, stiffness about 180), fading in over the first 40%.
  - On landing: a squash, `scaleX` 1.08 / `scaleY` 0.9, back to 1 in 220 ms.
  - 340 ms: "Shoppa" rises 12 px and fades in (420 ms, ease-out).
  - From 1.2 s: once the session is known, it finishes as below. Until then, the bag breathes with the `BrandLoader` loop.
- **Signed out:**
  - The logo moves down 15 px (420 ms), "Shoppa" fades out, then `LaunchSplash` unmounts.
  - The onboarding screen under it draws the bag and "Welcome to Shoppa" in exactly that spot and starts its build-in.
  - The hand-over flag is `useLaunch().playIntro`, read once by onboarding.
- **Signed in:**
  - The bag scales to 14× and fades out, while the purple layer opens in a circle from the bag's centre to cover the screen (600 ms, ease-in-out). The Post tab under it shows through.
  - The circle is an `Svg` `Mask` (full-screen white `Rect` minus a black `Circle`) whose `r` is driven by Reanimated `useAnimatedProps`, so it works in Expo Go.
- **Reduce Motion:** the logo fades in (300 ms). Then signed out: an instant hand-over, and onboarding fades in. Signed in: the layer fades out (300 ms).
- **State:** `LaunchProvider` (in `RootNavigator`) holds `phase: 'logo' | 'handover' | 'done'` and `playIntro`. Timings live in `launch-timeline.ts`, one exported object, so tests and both components use the same numbers.

**Onboarding screen** (`src/app/(auth)/onboarding.tsx`, the new `(auth)` anchor):
- Purple, 390 × 844 design, laid out from the bottom so the buttons sit above the home indicator on every phone.
- **Flowers:** six white shapes at 21% (`white/20`, as approved for "decorative shapes" in 01), drawn with `react-native-svg` from Figma's paths and transforms. They're copied into `src/features/onboarding/flower-paths.ts`, partly off-screen at the edges as in Figma.
- **Photo:** a 224 × 205 full-radius oval (`rounded-full`) at x 83, y 157, `bg-grey-25` behind it, `expo-image`, `contentFit="cover"`. File `assets/images/onboarding-shopper.jpg` is exported from Figma's image fill at 3×, 672 × 615. It's hidden from screen readers.
- **Logo block:**
  - The bag (36 px, white, at x 178, y 397).
  - "Welcome to Shoppa" 8 px under it: Onest SemiBold 12/18, `white/60` (Figma 62%, as approved in 01).
  - The headline, 8 px lower: "Post What You Need" / "Let Shoppers Do the Rest", Clash Grotesk 24/36 (`text-display`), white, centred, 279 wide.
- **Buttons** (`Button`, 318 wide, 56 high, 8 px apart, 36 px side margin):
  - "Sign up with Apple": `white`, with the `apple` icon.
  - "Sign up with Google": `white`, with the `google` icon.
  - A row of "Login" (`glass`, half width) and "Sign Up" (`white`, half width).
- **Legal line:** 12/18 Onest SemiBold `primary-faint`, centred, 274 wide, under the buttons. The two names are Onest Bold, white and underlined, and each is its own pressable text.
- **Build-in** (only when `playIntro`; timings relative to the hand-over at 1.2 s, as in the mockup):
  - The six flowers bloom from 50 ms after the hand-over, 70 ms apart: `scale` 0.4 to 1, `rotate` -24° to 0, fade in, spring.
  - The photo scales from 0.85 at 150 ms (spring).
  - "Welcome to Shoppa" fades in at 180 ms.
  - The headline rises 16 px at 300 ms.
  - Apple, Google, the Login and Sign Up row and the legal line rise 24 px at 450 ms, 530, 610 and 690 ms.
- **Drift:** each flower loops `translate` ±6 px and `rotate` ±6° over 12 s, ease-in-out, each starting 300 ms after the last. It's off with Reduce Motion.
- **Actions:**
  - Sign Up → `/signup/phone`. Login → `/login`.
  - Apple, Google and the legal links → info toasts (`useToast`, `tone 'info'`).
- **Status bar:** `StatusBar style="light"`.

**Routing** (`src/app/(auth)/_layout.tsx`):
- `unstable_settings.anchor` becomes `onboarding`.
- `index` and `signup` sit inside the `!endedMessage` guard, so an ended session still lands on Log in.
- Logging out lands on onboarding with no build-in.
- `AuthScreen` already shows the back button whenever there's a screen to go back to, so phone step 1 and Log in gain it with no change. Their "Log in" and "Sign up" links stay.

**Tokens:** none new. Uses `primary`, `primary-faint`, `white` with 20/25/60 opacity, `ink-strong` (button text), `grey-25`, `rounded-full`, `text-display`, `text-caption`. Figma's 12/18 caption line height is 19 in the `caption` token, the same as everywhere else.

**Assets:**
- New: `assets/images/onboarding-shopper.jpg` (from Figma).
- Existing: `bag-filled`, `apple`, `google` icons.
- Deleted: `assets/images/splash-icon.png`.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Onboarding screen, still.**
   - `src/app/(auth)/onboarding.tsx` (a named route: `(auth)/index` would clash with the Post tab at `/`).
   - `src/features/onboarding/` with `FlowerField` (static), `flower-paths.ts` and `onboarding-copy.ts`.
   - `assets/images/onboarding-shopper.jpg`.
   - The `(auth)/_layout.tsx` anchor and guard.
   - Toasts.
   - `test/auth-app.tsx` registers the route.
   - Tests:
     - Signed out opens on onboarding.
     - Sign Up goes to phone step 1 and Login to Log in, each with a working back button.
     - Each of Apple, Google, Terms and Privacy shows its toast.
     - An ended session still lands on Log in with its message.
     - Logging out lands on onboarding.
   - Existing tests that expect sign-up step 1 first are updated.
   - Commit: `feat(onboarding): add the onboarding screen`
2. **Launch splash.**
   - `app.json` launch screen purple with no image, and `splash-icon.png` deleted.
   - `launch-timeline.ts`, `LaunchProvider` / `useLaunch`, `LaunchSplash` (drop, rise, breathe, signed-out hand-over, signed-in circle zoom-through, Reduce Motion).
   - `_layout.tsx` hides the native splash after fonts; `RootNavigator` renders the Stack plus `LaunchSplash`.
   - Tests (fake timers, Reanimated mocked):
     - The logo stays at least 1.2 s.
     - It waits while the session is loading.
     - Signed out, it hands over and sets `playIntro`.
     - Signed in, it hands over to the Post tab.
     - It unmounts when done.
     - The Reduce Motion path.
   - Commit: `feat(onboarding): animate the launch splash`
3. **Onboarding build-in and drift.**
   - Bloom, photo, headline and button stagger on `playIntro`; flower drift; Reduce Motion fades only; buttons take taps once shown.
   - Tests:
     - `playIntro` is read once: a second visit after logging out doesn't replay it.
     - Buttons can't be pressed before they appear.
     - Reduce Motion skips movement.
   - Commit: `feat(onboarding): build onboarding in on launch`
4. **Docs.**
   - `AGENTS.md`: the launch and onboarding rules, `launch-timeline.ts`, the signed-out first screen, the Structure entry.
   - This plan's Result.
   - Commit: `docs(onboarding): record launch and onboarding rules`

## Tests

- Unit (jest-expo):
  - `launch-timeline` and `LaunchProvider` state.
  - `LaunchSplash` sequencing with fake timers.
  - The onboarding screen's actions and toasts.
  - Routing (signed-out first screen, back buttons, ended session, log out) through `renderAuthApp`.
  - Reanimated is mocked in `jest.setup.js`, so tests check what's mounted, the hand-over state and the timings, not how the motion looks.
- End-to-end: none agreed. Add "launch signed out → onboarding → Sign Up → phone step 1" to the planned Maestro list in AGENTS.md.

## Verification

- `npx tsc --noEmit`, `npm test`, `npx expo export --platform android --output-dir <scratch>` all pass.
- Lint isn't run (see AGENTS.md Checks).
- On the user's iPhone in Expo Go:
  - **Cold start signed out:** the logo drop, then the onboarding build-in, then the flowers drift.
  - **Cold start signed in:** the zoom-through to the Post tab.
  - **Log out:** onboarding with no build-in.
  - **Reduce Motion on** (Settings > Accessibility > Motion): fades only.
- Screenshots are compared with Figma frames 1 and 2 and the mockup, and differences listed.

## Result

Closed 2026-12-29 on `feature/splash`.

1. **Onboarding screen, still** (commit `9137490`): `(auth)/onboarding.tsx`, `FlowerField`, `flower-paths.ts`, `onboarding-copy.ts`, the photo from Figma, onboarding as the `(auth)` anchor inside the `!endedMessage` guard, coming-soon toasts.
2. **Launch splash** (commit `66fe290`): `app.json` launch screen plain purple, `splash-icon.png` deleted, `launch-timeline.ts`, `LaunchProvider` / `useLaunch`, `LaunchSplash`; the native splash hides after fonts.
3. **Build-in and drift** (commit `3f8144c`): `Reveal`, the animated `FlowerField`, onboarding's staged build-in and its bag anchor.
4. **Docs**: AGENTS.md (launch and onboarding rules, structure, guard note, test notes, planned Maestro flow); this Result.

Differences from the plan:

- **Route name:** `(auth)/onboarding`, not `(auth)/index`, which would clash with the Post tab at `/`.
- **Back button on Sign up and Log in:** `AuthScreen` asked the router before the push had landed, so the button never showed. It now asks its own navigator again once the screen is focused.
- **"Sign up" after an ended session:** clearing the message resets the signed-out stack to onboarding, so Log in now opens sign-up after that reset (on top of onboarding, so back works).
- **Splash position:** the logo lands on onboarding's measured bag rather than a fixed 15 px move, so it lines up on every screen size; 15 px is the fallback.
- **Flower drift** goes one way and back (up to 6 px and 6°), not ±6 either side.
- **Screen tests** start with the splash off (`RootNavigator`'s `launch` setting); only the launch tests turn it on.

Checks at close: type check, 445 unit tests in 69 files, and the Android bundle pass. Lint not run (`expo lint` would install ESLint). Not yet confirmed on the user's iPhone: motion, the circle reveal and Reduce Motion still need a look in Expo Go, and the plain purple launch screen only shows in a real build.

Left for later: real Apple and Google sign-in; terms and privacy pages; the app icon and Android adaptive icon (still Expo's); haptics; the Maestro flow above.
