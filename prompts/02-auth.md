# 02. Authentication

Status: done
Branch: feature/auth
Date: 2026-12-27

## Goal

A new user goes through sign-up (phone number, verification code, profile, main goal) to the Welcome screen, exactly as in Figma. A returning user logs in with phone number and password. The session survives app restarts.

## Context

- Builds on `01-design-system.md`: tokens, `Text`, `Button`, `TextField` (phone and password variants), `IconButton`, `Pill`, `InlineError`, `BrandLoader`, `getErrorMessage`, `ApiError`, the query client.
- Backend plan: `livelabs-backend-demo/prompts/01-auth.md` (routes, errors, token rules).
- Figma file `PmGdbP0TbimBp0FzxOQV3l`, page 2: "Create Account" section (phone, phone with keypad, OTP sheet, incorrect code, Create a Profile empty and filled, main goal, Welcome). The "Splash Screen" section (logo splash and the onboarding screen with Apple, Google, Login and Sign Up) is a separate feature.
- Screens not in Figma, mocked up for approval: https://claude.ai/artifact/EMmb85L4D6KofPSJH35adR (Log in, Log in with wrong details, the "Already have an account? Log in" link on the phone step, the locked main goal). Research: Mobbin's login examples (Instacart, Venmo and others) all use back button, title, fields, then a full-width button; the mockup follows the design's Sign up screen the same way.
- Skills: `expo-router`, `expo-data-fetching`, `expo-design-system`, `expo-animation`.

## Decisions

User's answers (2026-12-27):

- Follow the Figma steps and flow exactly.
- A link to Log in on the sign-up screen.
- Main goal: "Buy stuff" selected and locked; "Earn Money" shown but disabled with "Coming soon".
- Verification code is a fixed value set on the backend.
- Phone checked against the country code with `libphonenumber-js` (same rules as the backend).
- Fields trimmed and email lowercased before sending.
- Profile photo is **optional**; PNG or JPEG only.
- Password: at least 8 characters, 1 uppercase, 1 number, checked as you type.
- Log in with phone number and password.
- The splash screen is a separate feature (2026-12-27). That includes the onboarding screen in the same Figma section, so the Apple and Google buttons go with it.
- Unit tests cover the key pieces; Maestro end-to-end comes later, when there's a device setup for it.

Answered one by one (2026-12-28):

- **Libraries:** `expo-secure-store` (tokens, encrypted on the phone), `expo-image-picker` (choose a photo), `libphonenumber-js`, `react-native-keyboard-controller` (from the agreed list; it needs a check that Expo Go on SDK 58 includes it, else we fall back to React Native's `KeyboardAvoidingView` and tell you). All run in Expo Go. No Zod on mobile: the few rules are small functions with tests.
- **Country:** Nigeria only (+234), as in the design; the country box isn't tappable yet.
- **When the account is created:** on Continue on the main goal screen, the last step before Welcome. If the email turns out to be taken, the app goes back to Create a Profile with the message under the email field.
- **Where sign-up details live:** in memory for the sign-up screens only; nothing is saved until the account exists. Leaving sign-up clears them.
- **First screen:** until the splash feature exists, a signed-out user opens on sign-up step 1, which has the Log in link; Log in links back to Sign up. The back button is hidden on whichever of the two is the first screen.
- **Expired sessions:** the API client refreshes the access token once on a 401 and retries; if refresh fails, the user is sent to Log in with "Your session has ended. Please log in again."
- **Home:** a placeholder Home with the user's first name, photo and a Log out button, until the Home feature is planned.
- **Photo checks:** the picker offers images only and lets the user crop to a square; the app checks the type is PNG or JPEG before upload and shows "Choose a PNG or JPEG image" if not (HEIC from the iPhone camera is converted to JPEG by the picker).

## Scope

- In: sign-up (phone, code sheet, profile, goal), Welcome, Log in, session storage and refresh, route guard, placeholder Home, unit tests.
- Out (for later): the splash screen and onboarding (separate feature), Apple and Google sign-in, forgot password, other countries, the shopper ("Earn Money") path, Maestro flows, editing the profile.

## Screens and flow

Routes (expo-router, `src/app/`):

- `(auth)/login.tsx`: Log in (mockup).
- `(auth)/signup/phone.tsx`: step 1 of 3, "Sign up to Shoppa", phone field, Continue, "Already have an account? Log in". Continue requests the code and opens the code sheet.
- Code sheet (on the phone screen): "Verify your Phone Number", 6 boxes, "Didn't get the code? 0:30" counting down, then "Resend". A wrong code shows the red "Incorrect Code" toast and red boxes; the right code moves on.
- `(auth)/signup/profile.tsx`: step 2 of 3, "Create a Profile", photo (Add image / Change image), first and last name side by side, email, password with the "8+ characters" hint at the right of the label.
- `(auth)/signup/goal.tsx`: step 3 of 3, main goal, Continue creates the account.
- `(auth)/welcome.tsx`: purple Welcome, "Continue to Home".
- `(app)/index.tsx`: placeholder Home.
- Guard in the root layout: no session shows sign-up step 1, a session shows `(app)`. While the stored session is read at start, the current launch screen (the Expo default) stays up.

## Components and tokens

New shared components (in `src/components/ui/` unless noted), each with tests:

- `ProgressSteps` (3 segments, as in the design).
- `OtpInput` (6 boxes, one hidden input so paste and the phone's code autofill work, error state).
- `Toast` (top banner; error and info styles; used for "Incorrect Code").
- `BottomSheet` for the code sheet (slides up over a dimmed screen; built with Reanimated, no new library).
- `AvatarPicker` (oval placeholder, Add image / Change image).
- `TextField` change: the hint moves to the right end of the label row, as in Figma.

Possible new token: the dim behind the code sheet will be read from Figma when building. If it isn't already a token, it comes to you for approval first.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Session plumbing.** Install `expo-secure-store`, `libphonenumber-js`. `src/lib/api.ts` (base URL from `EXPO_PUBLIC_API_URL`, JSON and multipart, throws `ApiError`, adds the access token, one refresh-and-retry on 401), `src/lib/session.ts` (secure storage), `src/features/auth/` (API calls, `useSession` provider), phone and field rules. Tests: rules, API client (token added, refresh once, gives up after a failed refresh), session store. Commit: `feat(auth): add API client and session storage`
2. **New components.** `ProgressSteps`, `OtpInput`, `Toast`, `BottomSheet`, `AvatarPicker`, `TextField` hint. Added to the design-system preview. Tests. Commit: `feat(ui): add steps, code input, toast, sheet and avatar picker`
3. **Auth routing.** `(auth)` and `(app)` groups with the guard; placeholder Home with Log out. Tests: guard sends signed-out users to sign-up and signed-in users home; log out clears the session. Commit: `feat(auth): add auth routing and placeholder home`
4. **Phone and code.** Phone step with the Log in link, code sheet with countdown, resend, wrong code, taken number message. Tests. Commit: `feat(auth): add phone verification step`
5. **Profile.** Install `expo-image-picker`. Create a Profile with live password rules, PNG or JPEG check. Tests. Commit: `feat(auth): add create profile step`
6. **Goal, register and Welcome.** Locked goal screen, register call (multipart with the photo if chosen), Welcome screen. Tests: register success stores the session; email taken returns to the profile step. Commit: `feat(auth): create account and show welcome`
7. **Log in.** Log in screen from the mockup, wrong-details message, link back to Sign up. Tests. Commit: `feat(auth): add log in`
8. **Docs.** AGENTS.md: session and API client rules, `EXPO_PUBLIC_API_URL`, the auth flow as a planned Maestro flow. Commit: `docs(auth): record session and API rules`

## Tests

- Unit (key features): phone and password rules, API client refresh, session storage, every new component, the route guard, each step's validation and error handling (wrong code, taken phone, taken email, wrong login), double-tap blocked on every async button.
- End-to-end: Maestro sign-up and log in flows written later.

## Verification

- After each step: `npx tsc --noEmit`, `npm test`, `npx expo export --platform android` to a scratch folder.
- On your iPhone in Expo Go, with the backend running and `EXPO_PUBLIC_API_URL` set to your computer's local network address (e.g. `http://192.168.x.x:3000`): sign up a new number with the fixed code, add a photo, reach Welcome, close and reopen the app (still signed in), log out, log in again.

## Result

Filled in at close-out. Notes so far:

- New tokens approved 2026-12-28: `overlay` #0B0120 at 28% (sheet dim; Figma's 4px blur left out, it needs expo-blur), `danger-border` #FFB8B7 (wrong-code box outline), `md` radius 10px (code boxes). "Add image" uses the existing `info` blue instead of Figma's #63ACFB (user's choice). `display-sm` text style = Clash Grotesk at the heading size (existing tokens) for the code sheet title.
- Step 1 (2026-12-28): `src/lib/api.ts`, `src/lib/session.ts`, `src/lib/config.ts`, `src/features/auth/` (rules, API functions, types, `SessionProvider`). The session status comes from stored tokens only; the user loads through TanStack Query (`ME_QUERY_KEY`), so being offline at launch never signs anyone out, and a refresh that fails for lack of network keeps the session. `getErrorMessage` now shows the API's own message for 400, 401, 409 and 422, and `getFieldErrors` reads per-field messages. Found and fixed while testing: the client captured `fetch` once at start-up; it now looks it up per request.
- Step 2 (2026-12-28): `ProgressSteps`, `OtpInput`, `Toast` + `useToast`, `BottomSheet`, `AvatarPicker`, `TextField` hint at the right of the label. Toasts are placed by the screen (inside a sheet's `overlay` when a sheet is open) instead of a global provider, because a sheet is a native modal that covers anything outside it. Found while testing: marking only the sheet as the modal view hid the toast from VoiceOver; the sheet and its overlay now share one accessible container. `AvatarPicker` only shows the photo; choosing, cropping and the type check come with the profile screen (step 5).
- Steps 3 to 5 (2026-12-28):
  - Routing: `Stack.Protected` in `src/features/auth/RootNavigator.tsx` (the Expo Router pattern for SDK 58); the root layout keeps the splash screen up until the stored session is read. Groups `(app)` and `(auth)`; `(auth)` anchors on `signup`, whose stack anchors on `phone`. A signed-in user who opens a sign-up link lands on Home, and the other way round. Home's URL inside its group is `/(app)/index` in typed routes (no `/`), used by the dev preview's production redirect.
  - Sign-up details live in `SignupDraftProvider` in the sign-up stack's layout, so leaving sign-up (the Log in link replaces it) clears them.
  - `react-native-keyboard-controller` is in Expo Go on SDK 58 (its SDK page says so; the older keyboard guide doesn't), so it is used: `KeyboardAwareScrollView` for the form and `KeyboardStickyView` keeps Continue above the keyboard. `expo-image-picker` installed with it; the system picker needs no permission prompt.
  - Code sheet: checks the code when the 6th digit is in (no button); "Checking your code…" while it runs; a wrong code (401) shows the red boxes and "Incorrect Code" toast, other failures their plain message in the toast. Resend shows an info toast "We sent you a new code" (new copy, info style approved in step 2).
  - Profile: fields are checked once the user leaves them; the password is checked live once it reaches 8 characters, using the field's existing error line (no checklist, which isn't in Figma). Photo: PNG or JPEG, 5 MB, square crop; a taken email from register (step 6) comes back through the draft and shows under the email field.
  - Placeholders so links work until their steps: `(auth)/login.tsx` (step 7) and `(auth)/signup/goal.tsx` (step 6, now built).
  - Profile placeholders changed by the user to "Enter your first name", "Enter your last name", "Enter your email" (Figma has "enter name" / "enter your email"); intended, not a Figma mismatch.
  - Expo Router's test renderer loads Reanimated's own mock, which needs a native runtime; `jest.config.js` maps it to `test/reanimated-mock.js`. `unstable_settings.initialRouteName` is deprecated in SDK 58: layouts use `anchor`.
- Step 6 (2026-12-28):
  - New token approved: radius `2xl` 24px (goal cards). Icons exported from Figma: `bag-filled` (goal and Welcome) and `money-hand` (Earn Money). Welcome's five background shapes are exported paths in `WelcomeShapes`, filled with the existing `primary-muted`.
  - Goal title follows Figma: "What is your main goal on Shoppa?". "Earn Money" follows the approved mockup (grey icon and label, "Coming soon"); both cards are radio buttons for screen readers, Earn Money disabled.
  - Welcome lives in `(app)/welcome.tsx`, because signing in switches the guard to the signed-in screens. `SessionProvider` has `isNewAccount` (set by `signIn(auth, { newAccount: true })` from register, cleared by `finishWelcome()` or sign-out); `(app)/_layout.tsx` opens only Welcome while it's set, and only Home after, so Back never returns to Welcome and a returning user can't open it.
  - Register errors: taken email (409 with `fields.email`) goes back to Create a Profile with the message under Email; an expired sign-up pass (401) clears the pass and returns to the phone step with the server's message under Continue; anything else shows under the goal step's Continue, which retries.
- Step 7 (2026-12-28):
  - Log in follows the approved mockup: "Log in to Shoppa", "Welcome back. Enter your phone number and password.", phone and password, the error box above the button, "Don’t have an account? Sign up". Wrong details (401) show the mockup's "That phone number and password don’t match. Check them and try again." rather than the API's wording; other failures their plain message; Log in retries and can't be double-tapped.
  - Ended session: the real API client clears the tokens and the guard lands on `(auth)`, which keeps sign-up closed while `endedMessage` is set, so Log in opens with "Your session has ended. Please log in again." Typing hides the message; it is cleared by logging in or tapping Sign up. Clearing it as Log in opened made the router jump back to sign-up (found by the tests), so it isn't.
- Step 8 (2026-12-28): AGENTS.md records the guard rules (`isNewAccount`, `endedMessage`), the `.env` location for `EXPO_PUBLIC_API_URL`, the planned Maestro flows and the test-router note. `.env.example` now says copy to `.env`, matching the user's gitignore change.
- Fixes after the first iPhone test (2026-12-28):
  - Colours: every `Text` colour that sorts before "ink" (`danger`, `grey-*`, `info`) showed as ink, because `Text` always added `text-ink` and NativeWind orders colour rules alphabetically. `Text` now adds `text-ink` only when no colour class is passed (tests in `Text.test.tsx`).
  - Profile photo: "Add image" sat flush against the photo and left-aligned, because `PressScale`'s classes don't reach its inner animated view; the layout is now on an inner `View`. The frame uses iOS `borderCurve: 'continuous'` to match Figma's corner smoothing. New token `link` #63ACFB (approved 2026-12-28), replacing the earlier choice of `info`.
  - Errors: 413 (file over the upload limit) and 503 now have their own messages (503 shows the API's sentence, e.g. "We couldn't upload your photo."); any other 4xx shows the API's sentence when it wrote one. In development, errors with no specific message are logged to the Metro terminal with `console.warn`.
  - Photo upload: register failed on the iPhone with "Unsupported FormDataPart implementation" (shown by the new dev log). SDK 58's global fetch is `expo/fetch`, which can't send React Native's `{ uri, name, type }` part; the photo is now appended as `new File(uri)` from `expo-file-system` (added to package.json with the user's OK, 2026-12-28; already in Expo Go). Jest mocks it in `test/file-system-mock.js`. The unit tests couldn't catch this: Jest uses Node's FormData, not expo/fetch.

