# 10. My Addresses

Status: done
Branch: feature/my-addresses
Date: 2026-12-30

## Goal

From Account, a buyer sees their saved delivery addresses, removes any of them, and adds new ones by typing or from their current location. When posting, the delivery address sheet offers their current location and these saved addresses in place of the 5 fixed places.

## Context

- Account tab (`src/app/(app)/(tabs)/account.tsx`, plan `09-profile-password.md`): My Addresses is a "Soon" row today. Settings screens live in the `(app)/settings` stack and leave a toast on Account with `leaveAccountNotice`.
- Post step 5 (`src/app/(app)/create-post/address.tsx`, plan `03-create-post.md`): `AddressSheet` (current location, the 5 `FIXED_ADDRESSES`, "Add new address") and `AddressSearchSheet` (searches the 5). `useCurrentLocation` (`src/features/post/use-current-location.ts`) finds the address with the phone's geocoder; `AddressOption` and `CurrentLocationOption` draw the cards.
- Paged lists follow the AGENTS.md rule (`useInfiniteQuery`, `nextPageParam`, `flattenPages`, footer loader and Retry).
- Backend plan: `livelabs-backend-demo/prompts/08-addresses.md` (`GET`, `POST /me/addresses`, `DELETE /me/addresses/:id`).
- No Figma design for these screens. Mockup for approval: https://claude.ai/artifact/FrFbD4KRN7gDFwvgJ5pEd3 (My Addresses, empty, add, after using location, repeat, saved, remove confirm, removed; post step, post sheet, post sheet with nothing saved, add from the post, address chosen).
- Skills: `expo-data-fetching`, `expo-design-system`.

## Decisions

User's answers (2026-12-30):

1. **My Addresses screen:** title, back, the grey address cards (pin and text) each with a red bin button, "Add new address" fixed at the bottom. Empty: pin, "No saved addresses", "Add one to use it when you post."
2. **Removing:** a confirm sheet: "Remove this address?", the address, "Posts you've already made keep their address.", red outlined "Remove" (with the loader) and "Cancel". Then the card goes and "Address removed" shows.
3. **Adding:** one "Add new address" sheet, used from My Addresses and the post flow: a "Use my current location" row that fills the field (still editable), a multi-line "Address" field (5 to 200 characters, counter shown), "Save address".
4. **Post sheet:** current location first, then the saved addresses (20 a page, more as they scroll), then "Add new address". Saving there also chooses it and closes the sheets.
5. **Preselect:** nothing chosen on the address step, as today.
6. **After saving from My Addresses:** the sheet closes, the address is at the top, "Address saved" shows. A repeat shows "You've already saved this address." under the field and the sheet stays.
7. **Fixed places:** removed (backend decision 3), with their search sheet.
8. **Current location** is never saved by itself; only what's saved through the add sheet is.

Defaults:

- **Resource folder:** `src/features/address/` (used by Account and the post flow): `address-api.ts`, hooks, `rules.ts`, components. `useCurrentLocation` and `formatPlace` move there from `features/post`.
- **Cache:** `addressKeys.all` `['addresses']`, `addressKeys.list` `['addresses', 'list']`. Saving puts the new address at the top of the first page and invalidates the list; removing drops it from every loaded page and invalidates. The post sheet and My Addresses share the query.
- **Location in the add sheet:** the row asks for permission only when tapped (opens Settings if refused for good), shows "Finding your location…" with the loader, then fills the field and says "Location added. Edit it if you need to." If it fails: "We couldn't find your location. Type the address instead." under the row.
- **Field rules** mirror the backend (trimmed, spaces collapsed, 5 to 200); the error shows once the field has been left or Save tapped. Save stays off while the field is empty.
- **Retry of a save:** `retry: false`; a 409 on the person's second tap after a network failure is shown as the repeat message (the API is the record).
- **Post sheet loading:** saved addresses show `BrandLoader` in the list area while loading; a failure shows "We couldn't load your addresses." with Retry under the current location card; with none saved, "No saved addresses yet. Add one and it's kept in My Addresses for next time."
- **No new tokens:** cards reuse `AddressOption`'s look and colours. **One new icon:** the app has no bin, so step 2 exports a `trash` icon from the Figma file's icon set (`assets/icons/trash.svg`, `currentColor`, 24×24, `npm run icons`), drawn in `danger`.

## Scope

- In: My Addresses screen, add and remove sheets, Account row, the post sheet using saved addresses, removing the fixed places and their search, unit tests, AGENTS.md.
- Out (for later): labels, editing an address, a default address, address search, Maestro flows.

## Screens, API and design

- **Routes:** `(app)/settings/addresses.tsx` (new). Account's My Addresses row loses "Soon" and opens it.
- **Components (`src/features/address/components/`):** `SavedAddressCard` (pin, text, optional bin), `AddAddressSheet`, `RemoveAddressSheet`. `AddressSheet` (post) is rewritten to use `useAddresses`; `AddressSearchSheet` and `src/features/post/addresses.ts` are deleted.
- **API:** `fetchAddresses(page)`, `addAddress(address)`, `removeAddress(id)`; hooks `useAddresses` (infinite), `useAddAddress`, `useRemoveAddress`.
- **States:** list loading (`BrandLoader`), error (`ErrorState` with Retry), empty (`EmptyState`), paged footer; Save and Remove buttons with the shared loader and errors under them.
- **Depends on:** backend plan 08 (routes and migration).

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Data and location.** Files: `src/features/address/address-api.ts`, `use-addresses.ts`, `rules.ts`, move `use-current-location.ts` (and its test) from `features/post`. Tests: API calls and paging, cache after add and remove, the text rules, location hook still passes. Commit: `feat(address): add saved address data`
2. **My Addresses.** Files: `assets/icons/trash.svg`, `settings/addresses.tsx`, `SavedAddressCard`, `AddAddressSheet`, `RemoveAddressSheet`, Account row wiring, typed routes. Tests: list, empty, error, paging footer, add typed, add from location (filled and editable, failure message), repeat under the field, saved toast, remove confirm and cancel, removed toast, Account row opens it. Commit: `feat(address): manage saved addresses`
3. **Post flow.** Files: `features/post/components/AddressSheet.tsx`, `create-post/address.tsx`; delete `AddressSearchSheet.tsx`, `features/post/addresses.ts` and their tests. Tests: current location first, saved addresses listed and chosen, none saved, load failure, add from the post saves and chooses it, location not saved. Commit: `feat(post): deliver to saved addresses`
4. **Docs.** `AGENTS.md` (address rules, structure; replace the fixed-places rule), this plan's Result. Commit: `docs(address): record saved address rules`

## Tests

- Unit (jest-expo): the cases in each step, with the API mocked.
- End-to-end: none for this feature.

## Verification

- `npx tsc --noEmit`, `npx jest`: pass. `npx expo export --platform android` builds. Lint not run (`npx expo lint` would install ESLint).
- On the iPhone in Expo Go (after the backend migration is applied): add a typed address and one from your location, remove one, then post using a saved address and a new one added from the post.

## Result

Built in four commits on `feature/my-addresses`: `8943a7a` (data), `ee97863` (My Addresses), `4b9c938` (post flow), and the docs commit.

- **Built as planned:** saved address data and hooks in `src/features/address/` (location hook moved there); My Addresses with add and remove sheets and toasts; the post's address sheet on saved addresses with "Add new address" saving and choosing; the 5 fixed places and their search removed.
- **Changed while building:**
  - Address cards in the post sheet show 2 lines instead of 1, so long saved addresses aren't cut off.
  - On the iPhone the keyboard covered "Save address" (the multi-line field's Return adds a line). `BottomSheet` gained `avoidKeyboard`: the sheet sits on the keyboard and shrinks to fit. Only the Add address sheet uses it; the Item and Top-up sheets may need it too.
- **Open:** the bin icon (`assets/icons/trash.svg`) is a stand-in drawn in the app's icon style, because Figma and Chrome were unreachable; swap it for the Figma export.
- **Checks:** `npx tsc --noEmit` clean; `npx jest` 89 suites, 583 tests pass; Android export builds. Not yet tried end to end on the iPhone against the dev API: the backend's `20261230180000_add_addresses` migration has to be applied first.
