# 01. Design system

Status: built (awaiting device check of the preview screen)
Branch: feature/design-system
Date: 2026-12-27

## Goal

Set up the tokens, fonts, icons and shared components every Shoppa screen will use, so features are built from one set of parts that match the Figma design: text, buttons, text fields, the brand loader, empty and error states, and the TanStack Query setup behind async buttons.

## Context

- App is the cleaned Expo SDK 58 starter: `src/app/_layout.tsx` (a `Stack`) and `src/app/index.tsx` (placeholder). No styling library, tests or components yet.
- Design: Figma file `PmGdbP0TbimBp0FzxOQV3l` (https://www.figma.com/design/PmGdbP0TbimBp0FzxOQV3l/Untitled?node-id=117-7), page 2. Five sections: Splash Screen (2 frames), Create Account (10), Create Post (17), Messages (14), Account and settings (Account, Wallet). All frames are 390 x 844, light mode only.
- Values below were read from the file's styles and nodes through the Figma editor (exact, not estimated). The file mixes several UI kits (iOS kit, other kits), so the tokens consolidate what Shoppa's own screens use.
- Docs read: Expo SDK 58 Tailwind guide (`docs.expo.dev/guides/tailwind`), Expo fonts guide (`expo-font` config plugin). NativeWind 4.2.7 is the latest stable (Tailwind 3); 5.0 is a release candidate.
- Research for parts the design doesn't show (brand loader, async button states, most empty states): 60fps.design loading, empty and button categories (Uber shape-loop loader, District idle-loop empty state, WhatsApp looping empty messages, Plasma button error animation). Mobbin's empty-state pages need a login (404 publicly), so none used.

## Decisions

From the user:
- NativeWind **4.2.7** stable with Tailwind 3; tokens in `tailwind.config.js`.
- Icons: **export the SVGs the design uses from Figma** into `assets/icons/`, rendered with `react-native-svg`.
- Fonts: **Clash Grotesk** (headings) files supplied by the user into `assets/fonts/`; **Onest** (body) from `@expo-google-fonts/onest`. Loaded at startup with `useFonts` from `expo-font`, holding the splash screen until they're ready (changed from the config plugin during the build: the plugin doesn't work in Expo Go, where the user tests). A config plugin can replace this once the app moves to a development build.
- **Light mode only.** `userInterfaceStyle: "light"`. Tokens named by role so dark mode can be added later.

Defaults picked (change any before approving):
- Tokens live in `src/theme/tokens.ts` (one source) and are spread into `tailwind.config.js`, so JS code that needs a raw value (Reanimated, SVG fills) reads the same numbers.
- Tailwind's default colour palette, font sizes and radii are **replaced**, not extended, so only Shoppa tokens exist. Tailwind's default 4 px spacing scale is kept (the design's spacing is all on it: 4, 6, 8, 10, 12, 14, 16, 20, 24, 40).
- Screen side padding 20 (`px-5`), as in every frame.
- The brand loader shows after a 300 ms delay, so fast loads never flash it.
- A dev-only preview route `/dev/design-system` shows every component for checking against Figma; hidden in production builds.

## Tokens (from Figma)

### Colours

| Token | Value | Figma source | Used for |
| --- | --- | --- | --- |
| `primary` | #905FF8 | Primary/Purple | buttons, active nav, splash background, pill text |
| `primary-soft` | #F7F3FF | raw fill | pill background, soft highlights |
| `primary-muted` | #A881F9 | raw fill | secondary purple accents |
| `ink` | #333333 | Grey alpha/450 | main text, icons |
| `ink-strong` | #1A1A1A | Grey alpha/500 | text on white buttons |
| `grey-400` | #484848 | Grey alpha/400 | field labels, list titles |
| `grey-300` | #767676 | Grey alpha/300 | secondary text |
| `grey-200` | #A3A3A3 | Grey alpha/200 | placeholders, inactive nav, timestamps |
| `grey-150` | #BABABA | Grey alpha/150 | subtle icons |
| `grey-100` | #D1D1D1 | Grey alpha/100 | empty-state icon and text, avatar placeholder |
| `grey-50` | #E8E8E8 | Grey alpha/50 | borders, dividers, country-code box |
| `grey-25` | #F5F5F5 | Grey alpha/25 | input background, round icon buttons |
| `white` | #FFFFFF | Neutral/White | screens, cards |
| `black` | #000000 | Label Color/Light/Primary | system text, icons |
| `success` | #00CC2C | Transaction/Green | credits, success |
| `danger` | #E63047 | Transaction/Red | debits, errors |
| `info` | #2189F9 | raw fill | transaction direction badge |

Overlays on purple (splash): white at 25% (secondary button), 62% (eyebrow text), 21% (decorative shapes) as `white/25`, `white/60`, `white/20` via Tailwind opacity.

### Type

| Token | Font | Size / line height | Figma style |
| --- | --- | --- | --- |
| `display` | Clash Grotesk Semibold | 24 / 36 | Heading/H4 (screen titles, splash) |
| `title` | Clash Grotesk Semibold | 18 / 25 | Heading/H6 (header bar titles) |
| `heading` | Onest Bold | 20 / 28 | Heading/H5 |
| `body-lg` | Onest SemiBold | 18 / 28 | Body/Large/Semibold (amounts) |
| `body` | Onest Regular, Medium, SemiBold | 16 / 25 | Body/Medium/* (buttons, inputs, list items) |
| `body-sm` | Onest Regular, Medium, SemiBold | 14 / 22 | Body/Small/* (labels, most text) |
| `caption` | Onest Medium, SemiBold | 12 / 19 | Body/XSmall/* (nav labels, hints) |

Onest styles use letter spacing -1.5% (about -0.2 px at 14 and 16); Clash Grotesk uses 0.

### Radii

| Token | Value | Used for |
| --- | --- | --- |
| `rounded-full` | 9999 | buttons, pills, avatars, icon buttons |
| `rounded-xl` | 16 | upload / add-item cards |
| `rounded-lg` | 14 | text fields |
| `rounded-sm` | 6 | item thumbnails (Figma 5.71, rounded) |

### Sizes

Buttons and text fields are 56 high; round icon buttons 32; nav icons 24; nav bar 72 plus the home indicator. No shadows in Shoppa's own screens (only iOS keyboard and sheet chrome).

### New tokens not in Figma (approved 2026-12-27)

| Token | Value | Why |
| --- | --- | --- |
| `primary` at 40% opacity (`bg-primary/40`) | #905FF8 @ 40% | Disabled primary button. The design has no disabled state. |
| `danger-soft` | #FDECEE | Background of the inline error message under a button and of the error state icon. |
| Motion `duration-fast` / `duration-loop` | 150 ms / 1400 ms | Button press feedback; brand loader loop length (60fps research: loops of about 1 to 1.5 s). |

## Scope

- In: NativeWind and tokens, fonts, icons, `Text`, `Button`, `IconButton`, `Pill`, `TextField` (with password and phone variants), `BrandLoader`, `InlineLoader`, `EmptyState`, `ErrorState`, error-message mapping, TanStack Query client with the retry policy, jest-expo setup, dev preview route.
- Out (later features): bottom tab bar and screens, chat bubbles, list rows, wallet card, keyboard controller (installed with the first form screen), push notifications, Maestro (first agreed critical flow).

## Screens, API and design

Mockup for approval (brand loader, empty and error states, async buttons): https://claude.ai/artifact/BGvQ9nw7wyJJSC5ESg39US. It uses Space Grotesk as a stand-in for Clash Grotesk.

### Brand loader (`<BrandLoader />`)
Chosen by the user: the **morph (breathe)** version. The Shoppa bag (from the splash logo) in `primary`, centred, with a soft purple shadow under it. It stays in place and loops every 1.4 s with ease-in-out, so each loop flows into the next with no jump: the body squashes (scale 1.07 x 0.93 from the bottom) and returns, the white handle curve flattens to a line (scaleY 0.25) and curves back, and the fill shifts slightly toward `primary-muted` (#A881F9) at the midpoint. No falling items, no bounce. Optional message line under it in `body-sm grey-300` ("Loading your lists…"); for waits over 3 s the line fades to a second message. Full-screen variant for first page load, compact variant (24 px bag) for inline use. Built with Reanimated; respects Reduce Motion (falls back to a gentle opacity pulse).

### Inline loader (`<InlineLoader />`)
Three dots in the button's text colour that pulse in sequence; used inside buttons and for pull-to-refresh and next-page loading.

### Empty state (`<EmptyState icon title message action? />`)
Matches the design's "No messages yet": centred stack, 28 px icon in `grey-100`, 10 gap. Extended for every screen with the same layout: icon in a 64 px `grey-25` circle, title `body` SemiBold `ink`, one line `body-sm grey-300`, optional primary button (not full width). The icon has a slow idle float (3 s loop). Each screen passes its own copy, for example:
- Messages: "No messages yet" / "Chats with shoppers show up here once you get an offer."
- My lists: "No lists yet" / "Post what you need and shoppers nearby will send offers." / [Post a list]
- Offers: "No offers yet" / "Shoppers usually reply within minutes. We'll notify you."
- Wallet history: "No transactions yet" / "Top up your wallet to pay for your first shop." / [Top up]

### Error state (`<ErrorState message onRetry />`)
Same layout as the empty state, icon in `danger-soft` circle, title "Something went wrong", the mapped message, and a secondary **Try again** button that refetches.

### Button (`<Button />`)
- Variants from Figma: `primary` (purple, white text), `white` (white, `ink-strong` text, used on purple), `glass` (white 25%, white text, used on purple), `soft` (the pill: `primary-soft`, purple text). Height 56, full radius, `body` SemiBold. Optional leading icon (Apple, Google).
- Props: `onPress` may return a promise, or the button takes `loading` from a mutation's `isPending`. While pending: label swaps for `<InlineLoader />` plus optional `loadingLabel` ("Paying…"), width stays fixed, `disabled` and `accessibilityState.busy` set, and presses are ignored until it settles (guards double taps even before React re-renders).
- Press feedback: scale to 0.97 over 150 ms.
- On failure, the screen shows the mapped error under the button (small `danger` text on `danger-soft`) and the button returns to enabled so the user can retry.

### Async behaviour (`src/lib/`)
- `query-client.ts`: one `QueryClient`. Queries and mutations retry network errors and 5xx up to 2 times with exponential backoff; 4xx never retry. Mutations that move money (pay, top up) pass an idempotency key so retries are safe.
- `errors.ts`: `getErrorMessage(error)` maps network failures, timeouts, 401, 403, 404, 409, 422 (first field message from the API), 5xx and unknown errors to short plain-language messages. Never shows raw error text.

### Icons
Export from Figma as SVG (24 px, `currentColor` stroke or fill): bag, plus-circle, store, message bubble, person, bell, chevron-right, chevron-down, chevron-bottom, close, dots, image, location pin, send, arrow-top-right, eye-off, Apple, Google. `<Icon name size color />` renders them with `react-native-svg`.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Styling foundation.** Install `nativewind@4.2.7`, `tailwindcss@3`, `react-native-css-interop` peers per the NativeWind docs; add `tailwind.config.js`, `global.css`, Babel and Metro config, `nativewind-env.d.ts`; `src/theme/tokens.ts`; set `userInterfaceStyle: "light"`. Commit: `feat(design-system): add NativeWind and Shoppa tokens`
2. **Fonts.** Add `@expo-google-fonts/onest` and Clash Grotesk files (from the user), load them with `useFonts` in the root layout (Expo Go compatible), map `font-display`, `font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold` (one family per weight, since React Native picks weights by family name). Commit: `feat(design-system): add Onest and Clash Grotesk fonts`
3. **Unit test setup.** Install `jest-expo` and `@testing-library/react-native` (new dependency, needs approval), `jest.config.js`, `npm test` script, one smoke test. Commit: `chore(test): set up jest-expo`
4. **Icons.** Install `react-native-svg`; add the exported SVGs and `<Icon />`. Commit: `feat(design-system): add icon set from Figma`
5. **Text, Button, IconButton, Pill, InlineLoader** with tests (pending state, no double press, loading label, accessibility state). Commit: `feat(design-system): add text and button components`
6. **TextField** (default, password with show/hide, phone with country code box) with tests for the password toggle. Commit: `feat(design-system): add text fields`
7. **BrandLoader, EmptyState, ErrorState** with tests (delay before showing, Reduce Motion fallback, retry calls `onRetry`). Commit: `feat(design-system): add brand loader, empty and error states`
8. **Async layer.** Install `@tanstack/react-query`; `query-client.ts`, `errors.ts`, provider in the root layout; tests for the retry rule and every error mapping. Commit: `feat(data): add query client, retry policy and error messages`
9. **Preview and rules.** `/dev/design-system` route showing every component and state; record tokens and component names in AGENTS.md. Commit: `docs(design-system): add preview screen and record tokens`

## Tests

- Unit (jest-expo): Button (pending shows loader, ignores second press, disabled and busy states, returns to enabled after failure), TextField password toggle, BrandLoader delay and Reduce Motion fallback, ErrorState retry, `getErrorMessage` for every case, query client retry rule (retries 5xx and network, not 4xx).
- End-to-end: none (no user flow yet).

## Verification

- `npx @expo/agent-cli typecheck`, `npx @expo/agent-cli lint`, `npm test` all pass.
- `npx expo export --platform android` bundles cleanly.
- On the user's iPhone in Expo Go, `/dev/design-system`: the user's screenshots compared with the Figma splash, create-account and messages frames (button, field, pill, empty state); differences listed and fixed.
- Brand loader, button pending state and empty states compared with the approved mockup.

## Result

Built on `feature/design-system`, one commit per step (steps 1 to 9).

- Tokens, fonts, 31 icons, `Text`, `Button`, `Pill`, `IconButton`, `TextField`, `InlineLoader`, `InlineError`, `BrandLoader`, `EmptyState`, `ErrorState`, the query client with the retry rule, `getErrorMessage`, and the `/dev/design-system` preview.
- Tests: 14 files, 69 tests (jest-expo). Type check and Android bundle export pass. Lint not run yet (`expo lint` would install ESLint, a new dependency).

Changes from the plan, and why:
- Fonts load with `useFonts`, not the config plugin, which doesn't work in Expo Go.
- Font families sit in Tailwind `extend`: NativeWind's preset overrode `sans` with a system font that rendered as a serif on iOS.
- Figma's "chevron-right-small" points left (the back button): saved as `chevron-left`, mirrored for `chevron-right`. The set has no open eye, so `eye` was drawn to match `eye-off`.
- Added a `Pill` `outline` variant (white, `grey-50` border) for Try again, from the approved mockup.
- Field focus border `primary` and error border `danger`, and 40% opacity for disabled white, glass and soft buttons: not in the design; use existing tokens. Approved by the user 2026-12-27, along with the drawn `eye` icon and the `outline` pill.
- Reanimated 4's own Jest mock needs a native or browser runtime; tests use `test/reanimated-mock.js` instead (animations jump to their end value; `setReducedMotion` for Reduce Motion tests).
- Screen tests live in `src/__tests__/app/` because Expo Router turns every file in `src/app/` into a route.
- Offline pause (NetInfo + `onlineManager`) left out: new dependency. Queries refetch when the app returns to the foreground (`AppState` + `focusManager`).
- Idempotency keys: rule recorded; the helper comes with the API client in the first feature that moves money.
