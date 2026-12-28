# 03. Create a post

Status: done
Branch: feature/create-post
Date: 2026-12-28

## Goal

From the new Post tab, a buyer creates a shopping-list post step by step, exactly as in the Figma "Create Post" flow: category, items, note, budget (with optional instalments), delivery address, review, then "Posted Successfully".

## Context

- Builds on `02-auth.md` (session, API client, `(app)` group) and `01-design-system.md` (tokens, `Button`, `TextField`, `BottomSheet`, `Toast`, `BrandLoader`, `EmptyState`).
- Backend plan: `livelabs-backend-demo/prompts/02-create-post.md` (`POST /posts`).
- Figma "Create Post" section: Post tab, category + category sheet, items + Add Item sheet, note, budget + instalments sheet, address + address sheets, review, Posted Successfully (17 frames).
- Mockup of what Figma doesn't show: https://claude.ai/artifact/N6XtPiDWUunWCeHCvjXjhS (remove item, note counter and limit, budget error, instalment breakdown, address sheet states, posting states, the other three tabs).
- Research: Mobbin needs a sign-in, so it wasn't usable; the instalment breakdown follows the common pay-in-parts pattern.
- Expo docs: `expo-location` reverse geocoding uses the phone's own geocoder, free, no API key, included in Expo Go.
- Skills: `expo-router` (tabs, stacks), `expo-data-fetching` (mutation), `expo-design-system`, `expo-animation`.

## Decisions

User's answers (2026-12-28):

- The Post tab is where the flow starts; the app gets the four tabs from the design.
- Categories are a fixed list in the app (Figma's: Grocery (food stuffs), Electronics, Vehicles/ Parts, Home Appliances, Cooking Utensils, Building Materials, Food, Others), sent as text.
- Items: name and an optional picture each.
- Note required, at most 250 characters.
- Budget greater than 1, naira only, shown in currency format (₦50,000). Then the instalments sheet (2 or 3), which shows the split.
- Address field opens a sheet with 5 fixed, real public addresses, with the user's current location first (free with `expo-location`).
- Viewing posts is out of scope.

Answered one by one (2026-12-28):

- **Start points:** "Get Offers" starts the flow; a category chip starts it with that category chosen; text typed in "What do you want to buy?" becomes the first item.
- **Items:** a remove button on each row; at least 1 item to continue. A photo uploads as soon as its item is added (backend answer): the row shows a small loader, and a failed upload shows Retry on that row. Continue waits until every photo is uploaded.
- **Instalments sheet:** the header's "Skip" moves on with pay in full. Turning on "Pay in Instalments" changes Skip to "Continue", disabled until 2 or 3 is picked. The split shows under the choice (1st payment ₦25,000, 2nd payment ₦25,000); no extra button at the bottom. (Mockup boards to be updated to match.)
- **Address sheet:** current location first, then the 5 fixed addresses. "Add new address" stays, and its search filters the 5 fixed addresses only (no new places). If location is off, the first row says "Use my current location" and asks to allow it.
- **The 5 addresses:** Ikeja City Mall, 174/194 Obafemi Awolowo Way, Alausa, Ikeja, Lagos; The Palms Shopping Mall, 1 Bisola Durosinmi-Etti Drive, Lekki Phase 1, Lagos; Eko Hotel & Suites, Plot 1415 Adetokunbo Ademola Street, Victoria Island, Lagos; National Theatre, Iganmu, Lagos; Transcorp Hilton, 1 Aguiyi Ironsi Street, Maitama, Abuja.
- **Review:** the chevrons next to category and items go back to those steps. "Go to my Post" (Figma label kept) goes back to the Post tab until post details exist.
- **Tabs:** Shop and Messages show empty-state placeholders; Account takes today's placeholder Home (photo, name, phone, Log out).
- **Draft:** memory only, like sign-up; leaving the flow clears it.
- **New library:** `expo-location` (approved), added in the address step.
- **Budget:** ₦1 to ₦10,000,000, whole naira (backend answer).
- **Payment type (added 2026-12-28):** the instalments sheet sets the post's payment type: Skip = `FULL`, 2 = `TWO_INSTALMENTS`, 3 = `THREE_INSTALMENTS`, sent to the API as `paymentType`. Review shows it as "Full payment", "2 Instalments" or "3 Instalments" (the design's spelling) with the split.
- **Tokens:** add `primary-deep` #2B1559 (Get Offers button) and `primary-faint` #DDCFFD (inactive labels on the purple tab bar). The selected radio and instalment border use the existing `success`. The Post tab's divider and blobs use `primary-muted` at low opacity.

## Scope

- In: tab bar, Post tab, the six create-post steps, the sheets, review, success, the API call, unit tests.
- Out (for later): splash/onboarding, list of posts, post details, address search, Shop and Messages features.

## Screens, API and design

- Routes: `(app)/(tabs)/_layout.tsx` (Tabs: `index` = Post, `shop`, `messages`, `account`); `(app)/create-post/_layout.tsx` (Stack + draft provider) with `category`, `items`, `note`, `budget`, `address`, `review`; `(app)/create-post/success.tsx`.
- API: `uploadItemImage(uri)` → `POST /uploads/item-images` (multipart, `new File(uri)`), run when an item with a photo is added; `createPost(draft)` → `POST /posts` (JSON with the photo links). Both TanStack `useMutation`; nothing to invalidate yet (no post list).
- States: Post button "Posting…" with the shared loader dots, no double tap, errors above the button with retry; field errors under each field; address row loading ("Finding your location…") and location-off states.
- Money: `formatMoney(amount, currency)` (NGN → ₦50,000 via `Intl.NumberFormat('en-NG')`) and budget input formatting; amounts kept in the smallest unit, matching the API's `budgetAmount`, `currency` and instalment `amount`; the split worked out the same way as the API (shown before posting; the API's answer is the record).
- New components: `ProgressBar` (green bar, top right), `CategorySheet`, `AddItemSheet`, `InstalmentsSheet`, `AddressSheet`, `SummaryRow`, tab bar icons exported from Figma.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. Tabs: tab layout, tab icons, Account (today's Home), Shop and Messages placeholders, approved tokens. Commit: `feat(nav): add the four main tabs`.
2. Post tab screen (greeting, "What do you want to buy?", Get Offers, category chips). Commit: `feat(post): add the Post tab`.
3. Draft, progress bar, category step and category sheet. Commit: `feat(post): choose a category`.
4. Items step, Add Item sheet with optional photo (uploaded when added, per-row loader and Retry), remove. Commit: `feat(post): add items`.
5. Note step and budget step with the instalments sheet. Commit: `feat(post): add note, budget and instalments`.
6. Address step, address sheet (`expo-location`) and Add new address search over the 5 addresses. Commit: `feat(post): choose a delivery address`.
7. Review, `createPost`, success screen. Commit: `feat(post): review and post`.
8. Docs: AGENTS.md (tabs, money formatting, location), plan Result. Commit: `docs(post): record post rules`.

## Tests

- Unit: naira formatting and budget parsing; instalment split; note and item rules; draft provider; each step's Continue rules; category search; item photo upload (loader, failure, Retry, Continue waits); remove item; instalments sheet (Skip, toggle to Continue, disabled until picked); address sheet with location granted, denied and failed, and the search; review → API call with the right JSON, error and retry, double tap; success → Post tab; tab bar.
- End-to-end: Maestro flow written later with the others, if create post is agreed as critical.

## Verification

Type check, `npm test`, Android bundle export; you check the flow on your iPhone in Expo Go against Figma.

## Result

Built 2026-12-28 in steps 1 to 8 on `feature/create-post`; every step was committed by the user.

### Steps 1–2

- Tabs from `expo-router/js-tabs` with a custom `MainTabBar`; Figma's "Acconut" label is "Account". Account took over the old placeholder Home (photo, name, phone spaced by `formatPhone`, Log out). Shop and Messages are empty-state placeholders.
- Post tab: greeting by time of day, the five background shapes traced from Figma, the two chips Figma shows (Food Stuffs → "Grocery (food stuffs)", Electronic Devices → "Electronics"). The bell is decoration until notifications exist.
- New tokens approved: `primary-deep` #2B1559, `primary-faint` #DDCFFD.

### Steps 6–7 (built 2026-12-28)

- **Address:** `expo-location` ~58.0.24 (in Expo Go; `app.json` has the permission text for real builds). The sheet checks permission when it opens and only asks when the buyer taps "Use my current location"; if refused for good, it opens Settings. States: finding (loader), found (address from the phone's own geocoder, kept while the flow is open), off, couldn't find (tap to try again). "Add new address" searches the buyer's location and the 5 places by every typed word; no match shows the empty state. Copy fixes: "Add a delivery address", "This is where your order will be delivered.", search placeholder "Search street, area or city".
- **New icons** from Figma: `navigation` (current location arrow) and `location-filled` (place pin). `SelectField` gained `icon`, `chevron` and `lines` for the address field.
- **Review:** chevrons on category and items go back to those steps (`router.dismissTo`). Budget line reads "₦50,000 · 2 Instalments" with the split under it. Post shows "Posting…", blocks a second tap and shows errors above the button. **No automatic retry on POST /posts**: the API has no idempotency key, so a retried request could list the post twice; the buyer retries with the button. A photo link the API refuses marks that item failed and tells the buyer to retry it on Items.
- **Success:** shapes and badge exported from Figma; "Posted successfully!" (sentence case) and "Go to my post" return to the Post tab; no swipe-back, Android back also returns to the Post tab.

### Steps 3–5 (built 2026-12-28)

- **Copy fixed from Figma** (user: correct spelling, mixed currencies, placeholders): "What category is your shopping list in?", "Select your category", "Select a category", "Popular categories", "Add item", "Add a note", "Enter your budget" (sentence case throughout); the blurred budget box's "N" is "₦" everywhere; placeholders are examples ("e.g. Tomatoes", "e.g. Please pick firm, ripe tomatoes.", "e.g. 50,000"). The mockup's rounded split (₦16,667) shows exact amounts (₦16,666.67, ₦16,666.67, ₦16,666.66), matching the API. For step 6: "Add a delivery address" (Figma "Ad"), "This is where your order will be delivered." (Figma "This where…").
- **No new tokens.** The instalment choices use `rounded-lg` (14 px) for Figma's 12 px; the item thumbnail uses `rounded-sm` (6 px) for Figma's 5.7 px.
- **New shared components:** `ProgressBar`, `SelectField`, `DashedButton`; `TextField` gained `multiline`, `prefix` and `hintTone`; `BottomSheet` gained `showClose`. Photo picking moved to `src/lib/pick-image.ts` (sign-up uses it through `pick-avatar.ts`).
- **Items:** an empty list shows the shared empty state. Continue shows "Uploading photos…" while photos upload and is off while any failed ("Retry or remove the photos that didn't upload.").
- **Note:** the field stops at 250 characters, so the counter turns red at 250 rather than showing an error.
- **Address:** `create-post/address.tsx` is a placeholder (title, disabled field and Continue) so the instalments sheet has somewhere to go; step 6 replaces it.

Filled in at close-out.

### Fixes after iPhone tests

- Instalments sheet: Skip looked almost round. `Pill` gained size `md` (44 px tall, at least 88 px wide, 16 px text) to match Figma's 88 × 44 button.
- Success screen: the three next steps showed only their numbers. Their text used `flex-1` inside a centred column, which gave it zero width; it uses `shrink` now, with a test that guards it (rule added to AGENTS.md).

### Step 8

- AGENTS.md: tab and flow routing, `formatMoney`, photo picking and per-item upload, location rules, `retry: false` for creates the API can't recognise as repeats, regenerating typed routes, the new components and test mocks, and the planned Maestro flow for create post.

### Checks at close

- Type check passes; unit tests 297 of 297 (48 suites); the Android bundle builds (5 MB). Lint not run (`expo lint` would install ESLint first).
- On the user's iPhone: the budget, instalments and success screens were checked during the build; the full flow against the backend (including a real Cloudinary item photo) is the user's to confirm.

### Left for later

- Listing posts and post details ("Go to my post" opens the Post tab until then).
- An idempotency key on `POST /posts`, so the post can retry automatically.
- Cleaning up item photos uploaded for posts never sent (backend).
- Maestro flows once a device runner is set up.
