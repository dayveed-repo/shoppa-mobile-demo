# 09. Profile and forgot password

Status: done
Branch: feature/profile-password
Date: 2026-12-30

## Goal

From the Account tab, a user can edit their profile (name, email, photo; phone shown but locked) and reset their password with a 6-digit code. The Account tab looks like Figma, and the rows not built yet say they're coming soon.

## Context

- Builds on `02-auth.md` (sign-up "Create a Profile" screen, `CodeSheet`, `AvatarPicker`, `pickAvatar`, `rules.ts` field and password rules, `AuthScreen`), `08-wallet-payments.md` (Account tab with `WalletCard`), and the session code (`saveTokens`, `ME_QUERY_KEY`).
- Figma "Account" (node 2947:11762): photo, name, email, wallet card and account row; "Account": Profile, My Addresses, Notifications (switch); "Security": Change Password, Forgot Password; "Help & Feedback": Report a Problem, Feedback; outlined red Logout. Profile and new-password screens aren't in Figma: they reuse the sign-up layout, shown in a mockup for approval before those steps are built.
- Backend plan: `livelabs-backend-demo/prompts/07-profile-password.md`.
- Skills: `expo-router`, `expo-data-fetching`, `expo-design-system`.

## Decisions

User's answers (2026-12-30):

1. **Account tab** as Figma, except **Change Password is left out**. Profile and Forgot Password work; My Addresses, Report a Problem and Feedback show "<Row> is coming soon". The dev design-system link stays (dev builds only).
2. **Notifications switch:** shown off; tapping it shows "Notifications are coming soon" and it stays off.
3. **Profile screen:** the sign-up layout: back and "Profile", the photo picker ("Change image"), first and last name side by side, email, then the phone greyed out with a lock and "Your phone number can't be changed." No password field. "Save changes" at the bottom, off until something changes and everything is valid.
4. **After saving:** back to Account (new name, email and photo show at once) with "Profile updated". A taken email stays under the Email field.
5. **Unsaved changes:** Back just leaves; nothing is asked.
6. **Code sheet:** tapping Forgot Password asks for a code (the row shows a loader), then opens the sign-up code sheet titled "Verify it's you", "Enter the 6-digit code we sent to +234 803 ••• 4567", same boxes, red "Incorrect Code", countdown then Resend.
7. **New password screen:** sign-up layout, "Set a new password", "New password" (live rules: 8+ characters, 1 uppercase, 1 number) and "Confirm password" ("Passwords don't match" once typed). The button is off until both pass. After saving: back to Account with "Password changed. Other devices have been signed out." This phone saves the new tokens and stays signed in.
8. **Expired or used pass:** back to Account with "Your code has expired. Tap Forgot Password to get a new one." as an error toast.
9. **Icons and colours:** export `lock` and `feedback` icons from Figma; no new tokens. Section labels `grey-300`, row text `ink-strong`, row icons `grey-300`, chevrons `grey-200`, Logout `danger` text and border.

Defaults:

- **Routes:** `(app)/settings/profile.tsx` and `(app)/settings/new-password.tsx` in a `(app)/settings` stack (not under `account`, which is the tab's path). The reset pass travels as a route param only from the code sheet to the new-password screen, never stored.
- **Code sheet:** `CodeSheet` takes the title, message and the verify and resend functions as props, so sign-up and Forgot Password share it.
- **Saving the profile:** sends only what changed; the photo goes as `new File(uri)` like sign-up. On success the `ME_QUERY_KEY` cache is set from the answer.
- **Masked phone:** `maskPhone("+2348031234567")` gives "+234 803 ••• 4567".
- **New rows:** `SettingsRow` (icon, label, chevron or switch) and `SettingsSection` (grey label) in `src/features/account/components/`.

## Scope

- In: Account tab as Figma (minus Change Password), Profile screen and save, Forgot Password code sheet, new-password screen, coming-soon toasts, unit tests.
- Out (for later): Change Password, My Addresses, Notifications, Report a Problem, Feedback, forgot password from Log in, removing the photo, a Maestro flow.

## Screens, API and design

- **Routes:** `(tabs)/account.tsx` (rebuilt), `settings/_layout.tsx`, `settings/profile.tsx`, `settings/new-password.tsx`.
- **API:** `GET /users/me`, `PATCH /users/me` (multipart), `POST /me/password/code`, `POST /me/password/verify`, `POST /me/password`.
- **Query keys:** `ME_QUERY_KEY` set after saving the profile.
- **States:** async buttons with the shared loader and error under them; the Forgot Password row shows a loader while the code is requested and a toast if it fails.
- **Tokens:** none new. New icons: `lock`, `feedback` (from Figma).
- **Mockup (approved 2026-12-30):** https://claude.ai/artifact/XtQcMknAhvVwAK7QpgndSF: Account, Profile (after a change, email taken), after saving, the "Verify it's you" code sheet, Set a new password, and after the new password. Copy from it: Profile subtitle "Update your details. Your phone number stays the same."; new-password subtitle "Your new password signs you in on this phone. Other devices will be signed out."; button "Save new password". The small grey "Soon" label (`grey-200`, caption) drawn on My Addresses was approved with the mockup, so every not-yet-built row (My Addresses, Report a Problem, Feedback) shows it beside its chevron, and still shows the coming-soon toast when tapped.
- **Depends on:** backend plan 07 steps 1 to 3.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Data and shared pieces.** Files: `src/features/account/account-api.ts` (`updateProfile`, `requestResetCode`, `verifyResetCode`, `setNewPassword`), `use-account.ts` hooks, `maskPhone` in `src/features/auth/rules.ts`, `CodeSheet` props for title, message, verify and resend. Tests: API calls and multipart, mask, new password saves tokens, code sheet with given functions. Commit: `feat(account): add profile and password reset data`
2. **Account tab as Figma.** Files: icons `lock`, `feedback` (`npm run icons`), `SettingsRow`, `SettingsSection`, `(tabs)/account.tsx`. Tests: rows, coming-soon toasts, switch stays off, Logout. Commit: `feat(account): rebuild the account tab`
3. **Profile screen.** Files: `settings/_layout.tsx`, `settings/profile.tsx`. Tests: loads the user, locked phone, Save off until a change, validation, taken email under the field, photo sent, back to Account with toast and new details. Commit: `feat(account): edit the profile`
4. **Forgot password.** Files: Account row wiring, the code sheet, `settings/new-password.tsx`. Tests: code request loader and error, wrong code, verify opens the screen, rules and match, saves tokens, toast on Account, expired pass back to Account. Commit: `feat(account): reset the password with a code`
5. **Docs.** `AGENTS.md` (account and settings rules, structure), this plan's Result. Commit: `docs(account): record profile and password rules`

## Tests

- Unit (jest-expo): the rules and screens named in each step, with the API mocked.
- End-to-end: none for this feature; the planned Maestro list gains "edit the profile" and "reset the password".

## Verification

- `npx tsc --noEmit`, `npx jest`: pass. `npx expo export --platform android` builds. Lint not run (`npx expo lint` would install ESLint).
- On the iPhone in Expo Go: edit name, email and photo; reset the password with the code, then log out and log in with the new one.

## Result

Closed 2026-12-30 on `feature/profile-password`.

1. **Data and shared pieces** (commit `553772c`): `account-api.ts` (`updateProfile`, `requestResetCode`, `verifyResetCode`, `setNewPassword`, `profileChanges`, `hasChanges`), `use-account.ts`, `maskPhone`, and `CodeSheet` taking its title, message, verify and resend as props.
2. **Account tab** (commit `0be8bb0`): icons `lock`, `feedback`, `signpost`, `bell-filled` from Figma, `SettingsRow`, `SettingsSection`, `Button variant="danger-outline"`.
3. **Profile** (commit `23b230a`): the rebuilt Account tab, `settings/_layout.tsx`, `settings/profile.tsx`, `TextField locked`, `account-notice.ts` for the toast shown back on Account.
4. **Forgot Password** (commit `58e9719`): the row's loader, the "Verify it’s you" sheet, `settings/new-password.tsx`.
5. **Docs**: AGENTS.md (Account and settings rules, structure); this Result.

Differences from the plan:

- **Rebuilt Account tab** landed with step 3, not step 2: it opens Profile, which only exists from step 3.
- **Two more Figma icons** (`signpost` for My Addresses, `bell-filled` for Notifications) so every row matches the design; no new colours.
- **Logout** reads "Logout" as in Figma (was "Log out"); the design-system link on Account was removed by the user.
- **Profile photo errors** show under the photo (the picker's own message), not as a toast.
- **Row loader** is tested in `SettingsRow.test.tsx`: holding the code request open inside the full app test left the test runner stuck.

Checks at close: type check, all 554 unit tests and the Android bundle pass. Lint not run (`expo lint` would install ESLint). Not yet confirmed on the user's iPhone: editing name, email and photo; resetting the password with the code, then logging out and in with the new one. The backend migration `20261230120000_add_password_changed_at` must be applied before the reset works against a real database.

Left for later: Change Password, My Addresses, Notifications, Report a Problem, Feedback, forgot password from Log in, removing the photo, the two Maestro flows above.
