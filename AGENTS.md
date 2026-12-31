# Shoppa mobile

Expo React Native app for Shoppa. A buyer posts a shopping list with a budget, agrees a price with a shopper in chat, and pays from their wallet. The API (NestJS) lives in `../livelabs-backend-demo`.

This is a demo project for an interview: keep it small, polished and well tested rather than broad.

This file is the project's memory: it holds every decision that is still true. Plans in `prompts/` are history.

## Product terms

Use these names in code, routes and copy so both repos say the same thing.

- **Buyer**: posts a list and pays. **Shopper**: shops the list and gets paid. One account can be either.
- **List**: items plus a budget. **Offer**: a shopper's price for a list, agreed in **chat**.
- **Wallet**: each user's balance. Paying for an agreed list moves money from the buyer's wallet.

## Expo

- Expo ships breaking changes every SDK release (this app is on SDK 58), so don't trust memory. Search the docs with the agent CLI (see Commands at the end), or read `https://docs.expo.dev/versions/v58.0.0/`. For anything else, start from https://docs.expo.dev/llms.txt.
- Routes live in `src/app/`: every file is a screen and `_layout.tsx` files define navigators. Keep components, hooks and utils outside `src/app/`. Import `Link`, `router` and `useLocalSearchParams` from `expo-router`.
- `ios/` and `android/` are generated. Never create or edit them by hand; configure native behaviour in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `npx @expo/agent-cli status` to see whether a development build is needed.
- Install packages with `npx @expo/agent-cli install <pkg>`, never `npm install`.
- Typed routes and the React Compiler are on (`app.json` experiments): don't add `useMemo`/`useCallback` for performance by habit.

## Skills

Load the matching Expo skill before starting the work, and follow it over memory. The skills are committed in `.agents/skills/<name>/SKILL.md`: if the skill isn't offered as a tool, read that file (and the references it links) directly.

| Work | Skill |
| --- | --- |
| Anything Expo, start here | `expo-overview` |
| Screens, navigation, routing, deep links | `expo-router` |
| API calls, caching, server state | `expo-data-fetching` |
| Tokens, theme, reusable components | `expo-design-system` |
| Animations and gestures | `expo-animation` |

## Libraries

Each library has one job. These are chosen; install each with the agent CLI when the first feature needs it, in its own commit. Ask before adding anything else or swapping one of these.

- **Styling:** NativeWind (Tailwind classes) everywhere. No `StyleSheet.create` or inline style objects except where a library requires a style prop; then read values from the tokens.
- **Keyboard:** `react-native-keyboard-controller` for every screen with inputs (forms, chat). Check it runs in Expo Go before adding it; if it needs a development build, raise it with the user.
- **Server data:** TanStack Query for every API read and write: caching, retries, refetching. No fetching in `useEffect`. Query keys and API functions live together per feature.
- **Images:** `expo-image`, never React Native's `Image`.
- **Push notifications:** `expo-notifications`, only for the features we agree on.
- **Realtime:** `socket.io-client` (plain JavaScript, works in Expo Go), for chat only. The app sends through the REST API and only listens on the socket.
- **Animation and gestures:** Reanimated and Gesture Handler (already installed).
- **Tests:** `jest-expo` for unit tests, Maestro for end-to-end tests.

## Design system

The theme and tokens set in this project are the only source of colours, type, spacing, radii and shadows.

- Use the tokens through NativeWind classes. Never hardcode a hex value, font size, spacing value or radius, and never use Tailwind's default palette or arbitrary values (`bg-[#fff]`, `p-[13px]`) in screens.
- **IMPORTANT: new tokens need approval.** If a design needs a value with no token, list it in the plan as a proposed token (name, value, where used) and wait for the user to approve it before adding it. Don't approximate with the nearest token silently: say so.
- Reusable UI (buttons, inputs, cards, list rows, empty and error states) lives in `src/components/ui/` and is built once from tokens. Screens compose these instead of restyling.
- **Tokens** live in `src/theme/tokens.ts` (read by `tailwind.config.js`; JS such as Reanimated or SVG fills imports the same file). Tailwind's default colours, font sizes and radii are removed; its 4 px spacing scale stays. Screen side padding is `px-5`.
  - Colours: `primary` `primary-soft` `primary-muted` `primary-deep` (Get Offers) `primary-faint` (inactive labels on the purple tab bar), `ink` `ink-strong`, `grey-400` `grey-300` `grey-200` `grey-150` `grey-100` `grey-50` `grey-25`, `white` `black`, `success` `danger` `danger-soft` `danger-border` `info` `link` (photo "Add image", your chat bubbles), `unread` (unread dots in the Messages list and on its tab), `overlay` (sheet dim, see-through). Disabled primary is `bg-primary/40`.
  - Never put two classes that set the same property on one element (two text colours, two backgrounds): NativeWind orders rules alphabetically, not by the order you write them. `Text` drops its default `text-ink` when a colour class is passed; do the same in new components.
  - `PressScale`'s `className` styles only the outer touch area; put layout (centring, gaps) on a `View` inside it.
  - Type: `text-display`, `text-title` and `<Text variant="display-sm">` (Clash Grotesk at the heading size), `text-heading` `text-body-lg` `text-body` `text-body-sm` `text-caption` (Onest). Fonts are one family per weight: `font-display`, `font-sans`, `font-sans-medium`, `font-sans-semibold`, `font-sans-bold` (never `font-semibold`). Prefer `<Text variant weight>`.
  - Radii: `rounded-full` (buttons, pills), `rounded-2xl` 24 (goal cards), `rounded-xl` 16 (cards), `rounded-lg` 14 (fields), `rounded-md` 10 (code boxes), `rounded-sm` 6 (thumbnails). Motion: `motion.fast` 150 ms, `motion.loop` 1400 ms.
- **Components** (`src/components/ui/`): `Text`, `Icon` (names from `assets/icons`, `npm run icons` after adding one), `Button` (`primary` `white` `glass` `soft`), `Pill` (`soft` `solid` `outline`; size `sm` 42 px or `md` 44 px, at least 88 wide, for sheet header actions like Skip), `IconButton`, `TextField` (`text` `password` `phone`; `multiline`, `prefix` such as ₦, `hintTone` for a red counter), `SelectField` (opens a picker; `icon` box, `chevron`, `lines`), `DashedButton` (Figma "Upload" box), `InlineLoader`, `InlineError`, `BrandLoader`, `EmptyState`, `ErrorState`, `ProgressSteps` (sign-up), `ProgressBar` (create post), `OtpInput`, `Toast` + `useToast` (`show(message, tone, icon?)`: `icon` replaces the tone's icon, e.g. `message` for "Chat is coming soon"), `BottomSheet` (`showClose={false}` when the header has its own action; one on screen at a time: a sheet asked to open waits until a closing one has slid away, because iOS shows one modal at a time and opening two at once left an invisible layer that blocked every tap. To go from one sheet to another, close the first and open the second in the same update), `AvatarPicker`, `TabBar` (`MainTabBar`), `TabHeader`. A sheet covers everything outside it, so a toast shown while a sheet is open goes in the sheet's `overlay`. See them all on a device at `/dev/design-system` (dev builds only).
- Shared components that fill space use `grow`, not `flex-1`: `flex-1` starts at zero height and collapses inside a card or scroll view. The same goes for text in a row inside a centred column (`items-center`): that column is only as wide as its content, so `flex-1` text gets zero width and disappears (the success screen's steps did on the iPhone). Use `shrink` there.

## Loading, empty and async states

Every screen and action uses the shared components below, so the whole app feels the same. Never build a one-off spinner, empty message or error banner in a screen.

- **Page and list loading:** the brand loader (`<BrandLoader />`), an animated loader built from the Shoppa logo and theme. Use it for a screen's first load and a list's first load, never `ActivityIndicator` or "Loading..." text. Pull-to-refresh and loading the next page keep the content on screen and show a small inline loader instead of replacing it.
- **Empty data:** the shared `<EmptyState />` for every empty list or screen with no data. Same layout everywhere (illustration or icon, title, one line of help, optional action such as "Post a list"); only the copy and icon change. Each screen gets its own message written for that screen, never a generic "No data".
- **Load errors:** `<ErrorState message={getErrorMessage(error)} onRetry={refetch} />`. If cached data is on screen, keep it and show the error inline instead.
- **Buttons that start async work** (submit, pay, send offer, accept): `<Button>` or `<Pill>` with `loading={mutation.isPending}` (or an `onPress` that returns a promise) and `error={...}`.
  - While it runs, the button shows a loading indicator in place of its label and states what is happening where useful ("Paying…").
  - It cannot be pressed again until it finishes: disabled while pending, and the handler ignores presses while pending. Payments, top-ups and new posts also send a `clientId` (see Wallet and orders) so a retried request counts once.
  - On failure, network errors, timeouts and 5xx retry automatically (`src/lib/query-client.ts`: 2 retries, 1 s then 2 s); 4xx never retry. API calls throw `ApiError` (`src/lib/api-error.ts`) for non-2xx responses.
  - When it still fails, show `getErrorMessage(error)` (`src/lib/errors.ts`) under the control, with a way to try again. It uses the API's own message for 400, 401, 409 and 422 (the backend writes them for people); `getFieldErrors(error)` gives per-field messages for forms. Never fail silently or show raw error text. Add new cases to `errors.ts`, not to screens.
- Unit test the shared pieces: the button's pending and no-double-press behaviour, and the error-message mapping.

## Building from designs

Designs come from the Figma file (https://www.figma.com/design/PmGdbP0TbimBp0FzxOQV3l/Untitled?node-id=117-7) or are attached in the chat. Screens must match them: layout, spacing, sizes, colours, type, radii, icons and copy.

- Icons, fonts and brand images come from `assets/` or the chosen icon library, never recreated from a screenshot. If an asset is missing, use a marked placeholder and list it.
- **Screens or features not in the design:** research first. Look at how good apps handle the same screen on https://mobbin.com/ and, for motion, https://60fps.design/. Then build a sample mockup (an artifact page) that uses this project's tokens and components, and wait for the user to approve it before writing any app code. Put the references used and the approved mockup's link in the plan.
- UI plans describe the design (elements, states, tokens, assets) well enough to build without the image. In a new session, ask for the design to be attached again.
- **Device testing is on the user's iPhone in Expo Go.** Don't boot an Android emulator or iOS simulator (too slow and heavy on this machine). The agent's own checks are type check, lint, unit tests and an Android bundle (`npx expo export --platform android --output-dir <scratch folder>`), which proves the app compiles. Then the user runs `npx expo start` (the agent may start it in the background when asked), opens it in Expo Go, and shares screenshots; compare them with the design, list every difference, fix and repeat. Say which values were estimated from an image.
- Because the app runs in Expo Go, prefer libraries Expo Go includes. A library that needs a development build must be raised with the user before it's added.

## Structure

```
src/
  app/                 # routes only
    (app)/(tabs)/      #   the four main tabs: index (Post), shop, messages, account
    (app)/create-post/ #   the create-post stack; its layout holds the draft
    (app)/my-posts/    #   My posts (index) and a post's details ([id])
    (app)/chats/       #   one chat ([id]), opened from the Messages tab or an offer
    (app)/wallet/      #   the Wallet screen (index), opened from the Account tab
    (app)/settings/    #   account settings opened from the Account tab: profile, new-password, addresses
    (auth)/            #   onboarding (first screen when signed out), signup/, login
  components/ui/       # design-system components
  features/<feature>/  # one folder per resource (post, auth, chat, onboarding, wallet, order, account, address): components, hooks, API functions, query keys
                       # (auth/RootNavigator.tsx is the signed-in/out guard and draws the launch splash)
  lib/                 # api client, query client, helpers
  theme/               # tokens (until the design-system plan decides otherwise)
.maestro/              # end-to-end flows
prompts/               # feature plans (history)
```

## Rules

- Call the API only through `api.request` (`src/lib/api.ts`): it adds the access token, throws `ApiError`, and on a 401 refreshes the token pair once and retries; if refresh is refused it clears the session and the app returns to Log in. Feature API functions live in `src/features/<feature>/` (auth: `auth-api.ts`).
- Uploads: SDK 58's global `fetch` is `expo/fetch`, which rejects React Native's `{ uri, name, type }` form parts. Append `new File(uri)` from `expo-file-system` instead (see `register` in `auth-api.ts`).
- Tokens live only in secure storage (`src/lib/session.ts`, expo-secure-store), never AsyncStorage. `useSession()` gives `status`, `signIn`, `signOut`, `endedMessage`, `isNewAccount`; the signed-in user is the `ME_QUERY_KEY` query.
- Routing is guarded, never checked per screen: `src/features/auth/RootNavigator.tsx` opens `(app)` when signed in and `(auth)` when signed out (`Stack.Protected`). Inside them, `(app)` shows only Welcome while `isNewAccount` is set, and `(auth)` opens on onboarding (its anchor) but keeps onboarding and sign-up closed while `endedMessage` is set, so an ended session lands on Log in. Sign up and Log in show a back button whenever there's a screen behind them (`AuthScreen` checks its own navigator once focused). New signed-in screens go in `(app)`; never navigate across the guard by hand (sign in or out and let it move).
- The API base URL comes from `EXPO_PUBLIC_API_URL` (set it in `.env`, which is gitignored); in development without it, the app uses the Metro computer's address on port 3000. Anything `EXPO_PUBLIC_` is bundled into the app, so no secrets there or anywhere in the app. Never commit `.env`; keep names without values in `.env.example`.
- Money arrives from the API in integer minor units (kobo for NGN) beside a `currency`. Format it only with `formatMoney(amount, currency)` in `src/features/post/money.ts` ("₦50,000", kobo only when there are some, "₦16,666.66"); never do money maths in floats. Amounts the user types (budget, top-up) are whole naira. Splits (`splitAmount`) round down and put the leftover kobo on the last payment (₦50,000 in 3: 16,666.66 + 16,666.66 + 16,666.68), mirroring the backend; the API's answer is the record. Posts made before this rule keep the split they were saved with.
- Signed-in screens live under `(app)`: the four tabs in `(app)/(tabs)` with `MainTabBar` (purple while Post is open, white on the others), and flows that cover the tabs as their own stack beside them (`(app)/create-post`). A flow's in-progress data lives in a provider in its stack layout (`PostDraftProvider`, like sign-up's `SignupDraftProvider`), memory only, so leaving the flow clears it. The Post tab starts the flow with `useStartPost()` (optional category and first item as route params). Going back to an earlier step uses `router.dismissTo(...)`, not `push`.
- Photos: choose them with `pickImage()` in `src/lib/pick-image.ts` (photo library, square crop, PNG or JPEG up to 5 MB); sign-up uses it through `pick-avatar.ts`. Item photos upload as soon as the item is added (`useItemPhotoUpload`), each row showing its own loader or Retry; the post sends only the returned links.
- Location: `expo-location` (in Expo Go), through `useCurrentLocation` (`src/features/address/`). The post's address sheet checks permission when it opens; the Add address sheet looks nothing up until its row is tapped. Only ask when the person taps "Use my current location"; if refused for good, open Settings. Addresses come from the phone's own geocoder (free, no key); no paid address search and no fixed list of places. `app.json` holds the permission text for real builds.
- Code is grouped by resource, not by screen or feature plan: everything about posts (create, My posts, details, a post's offers) is in `src/features/post/`, its calls and query keys in `post-api.ts`. Offers get their own folder only once they have screens of their own (chat, accepting).
- Query keys come from the resource's key object (`postKeys`: `all` `['posts']`, `mine` `['posts', 'mine']`, `myList(filter)`, `detail(id)`, `offers(id)` `['posts', 'detail', id, 'offers']`), never written inline. After creating a post, seed its detail (`setQueryData(postKeys.detail(id), post)`) and invalidate `postKeys.mine`, not `postKeys.all`, so the new post opens without a reload while the lists and the Post tab line refetch.
- Paged lists use `useInfiniteQuery` with the API's page numbers (`nextPageParam`: next while `page < totalPages`) and drop ids already shown (`flattenPages(data, page => page.<rows>)`; `flattenPosts` for posts), since page-number paging can repeat a row when a new one arrives. A new paged list reuses `nextPageParam` and `flattenPages` from `use-my-posts.ts`. A `FlatList` loads more in `onEndReached` (never while a page is loading or has just failed), shows `InlineLoader` in the footer while it loads and an inline "Couldn’t load more." with Retry when it fails, and has pull to refresh.
- Dates on posts use `formatPostDate` (`src/features/post/format-date.ts`): always the full date, "28 Dec 2026, 14:24", phone time zone, 24-hour.
- A post's status shows as `StatusChip` (Open: `primary` on `primary-soft`; In progress: `white` on `primary`; Completed: `grey-300` on `grey-25`). List filters use `FilterTabs` (All, Open, In progress, Completed; it scrolls sideways on narrow phones; a new status adds an entry there and to `POST_STATUS_LOOK`). Each filter has its own empty message.
- An offer's status shows as `OfferStatusTag` beside its date in `OfferRow` and in the chat header: none while pending, In progress (`white` on `primary`), Declined (`danger` on `danger-soft`), Completed (`grey-300` on `grey-25`). Row labels for screen readers end with the status.
- A buyer's own posts load from `/me/posts` (`fetchMyPosts`, `fetchMyPost`). A 404 on details shows "Post not found" with Back, never the generic error.
- A post's offers (`usePostOffers`, `GET /me/posts/:id/offers`) show on its details screen as one `FlatList`: the summary card and "Offers (n)" (plain "Offers" while loading and at 0) as its header, `OfferRow`s in one white card, then the paged-list footer. Their own loading, failed and empty states sit in that card, so the post stays on screen. Pull to refresh reloads the post and its offers; offers also reload when the screen is shown again (`useFocusEffect`, skipping the first run) and, like every query, when the app comes to the front (`listenToAppFocus`). No timed polling.
- Other users show by the API's short name ("Adamu G.") with `ShopperAvatar`: their photo in the 48 × 36 oval, or initials (`initialsOf`) on `primary-soft`. The avatar is hidden from screen readers; the row's label names the person.
- No push notifications: remote push needs a development build, and the app runs in Expo Go.
- **Chat** lives in `src/features/chat/`: calls and `chatKeys` in `chat-api.ts` (everything under `['chats']`: `list`, `unread`, `detail(id)`, `messages(id)`), hooks `useConversations`, `useConversation`, `useMessages`, `useHasUnreadChats`, `useMarkRead`, `useSendMessage`, `useMessagePhotos`.
  - **Socket:** `SocketProvider` (in the `(app)` layout, so only while signed in) keeps one connection (`src/lib/socket.ts`) while the app is in front; it disconnects in the background, where iOS's brief "inactive" counts as in front. It sends the current access token on every connect. When the server refuses it (`connect_error` "unauthorized") or drops it at token expiry (`session:expired`, then "io server disconnect"), it calls `api.renewSession()` once and reconnects; a refused refresh ends the session like a request's would. After every reconnect it invalidates `['chats']` so nothing missed stays missing.
  - **Socket events go into the cache, never a refetch** (`chat-cache.ts`): `message:new` adds the message to its chat's first page (replacing your own faded copy by `clientId`), moves the chat to the top with its new last message, and counts it unread unless it's yours or that chat is open (`setOpenChat`, set by the chat screen while focused). `messages:read` sets `readAt` on the other side's messages and clears your unread count and the tab dot when you're the reader. Only a chat that isn't in the loaded list makes the list refetch.
  - **Read:** the chat screen marks the other person's messages read when it opens and for each new one while it's focused and the app is in front (`useMarkRead`, once per newest unread message).
  - **Sending** (`useSendMessage`): the bubble is added at once with `status: 'sending'` (faded, clock), solid when the API answers, `'failed'` shows "Not sent · Tap to retry". Every message gets a `clientId` (`uuid()` in `src/lib/uuid.ts`; Hermes has no `crypto.randomUUID`) and a retry reuses it, so the API saves it once; `status` exists only on this phone.
  - **Photos:** up to 4 a message from `pickImages(limit)` (multiple, no crop, same PNG/JPEG 5 MB checks as `pickImage`). Each uploads as soon as it's picked (`useMessagePhotos`) and shows in `PhotoStrip` with its loader, Retry and remove; Send stays off while one is uploading or failed. The typed text is the caption.
  - **Screens:** Messages tab rows are `ConversationRow` (short name, category, "Me: …" / "Photo" preview, `chatListTime`, `unread` dot); `MainTabBar` takes `dots` (Messages while `useHasUnreadChats`). The chat (`(app)/chats/[id]`) is `ChatHeader` (back, photo, name, "…"; category, the offer's status tag and budget; "View details" opens `FullDetailsSheet` for both people, "Make Payment" for the buyer only while the offer is pending and unpaid), an inverted `FlatList` of `MessageBubble`s with a `DayLabel` above each day's first message (older pages load at the top), and `Composer` inside `KeyboardAvoidingView`. A 404 shows "Chat not found". "…" shows a coming-soon toast. Once paid, `OrderBar` sits under the header; once declined, `DeclinedNotice` replaces `Composer` for both people (see Wallet and orders). An offer's bubble opens `/chats/<conversationId>`.
  - **Times:** `chat-time.ts`: list "now", "5m", "1h", "Yesterday", "28 Dec" (year added when not this year); bubbles "14:50"; day labels "Today", "Yesterday", "28 Dec 2026". Bubble times use `caption` (12 px; Figma's 10 px has no token).
- **Launch and onboarding** (`src/features/onboarding/`, plan `prompts/07-splash.md`):
  - The native launch screen is plain purple (`app.json`, no image) and hides as soon as fonts load (`src/app/_layout.tsx`). `LaunchSplash` then covers the app in the same purple until the session is known: the bag drops in, "Shoppa" rises, the bag breathes if the read is slow. It always shows at least 1.2 s.
  - It then hands over. Signed out, the logo slides onto onboarding's bag (onboarding reports where its bag is with `setAnchor`). Signed in, the bag zooms through as the purple opens in a circle (an SVG mask) onto the Post tab. Then it unmounts.
  - Every timing is in `launch-timeline.ts`; change motion there, not in the components. `LaunchProvider` / `useLaunch()` hold the phase (`logo`, `handover`, `done`). `takeIntro()` is true once, for the onboarding screen that mounts during launch.
  - Onboarding (`(auth)/onboarding.tsx`) builds in only on launch: the flowers bloom one by one (`FlowerField`), then the photo, eyebrow, headline and the four action rows appear in turn (`Reveal`). A part takes taps and is read by screen readers only once it starts to appear. Reached any other way (log out), it's simply there. The flowers drift on a 12 s loop.
  - Reduce Motion (`useReducedMotion()`): fades only, no drift, no circle.
  - Apple, Google, Terms and Privacy show coming-soon toasts (`onboarding-copy.ts`) until those exist.
- **Wallet and orders** (`src/features/wallet/`, `src/features/order/`, plan `prompts/08-wallet-payments.md`):
  - **Calls and keys:** `wallet-api.ts` (`walletKeys.all` `['wallet']`, `walletKeys.transactions` `['wallet', 'transactions']`; `fetchWallet`, `fetchTransactions`, `topUpWallet`, `WALLET_LIMITS`, `topUpError`, `formatSignedMoney`, `formatAccountNumber`) and `order-api.ts` (`orderKeys.detail(id)`; `payOffer`, `payNext`, `confirmOrder`, `fetchOrder`; `shortfallOf(error)` reads the 409's `shortfallAmount`). Hooks: `useWallet({ enabled })`, `useWalletTransactions`, `useTopUp`, `usePayOffer`, `usePayNext`, `useConfirmOrder`.
  - **Counted once:** every money request and `POST /posts` sends a `clientId` from `useRequestId()` (`src/lib/use-request-id.ts`): `idFor(request)` keeps one id while the same request is retried and makes a new one when the request changes; call `reset()` after success and when the sheet closes. These mutations keep `retry: false`; the person retries with the button and the API returns the first answer for a repeated `clientId`.
  - **Cache:** after paying or confirming, `applyOrderResult` sets the order and the returned wallet, patches the chat's order and statuses, and invalidates the wallet history, chats and posts. The socket's `order:updated` goes through `applyOrderEvent` (the same, but refetches the wallet: the event has none). Never refetch the order by hand after a payment.
  - **Payment rules** (`payment-plan.ts`): `planPayments` mirrors the backend's schedule (1st due today in Lagos, then +7 and +14 days). The picker (`PaymentPicker`) goes in order only (`canToggle`, `toggleCount`): the first is always ticked, only the next can be added, only the last ticked can be removed. Button and line text come from `payButtonLabel`, `orderLine`, `paidTag`, `paymentStatusLine`; don't write them in screens.
  - **Screens:** Account shows the `WalletCard` (hide/show balance shared by every card while the app is open, copy account number) and opens `/wallet` (card, Top up, history by month, 20 a page). In the chat: `PaySheet` (offer or next payments, wallet line, shortfall with "Top up ₦X" that comes back to the sheet), `OrderBar`, `OrderSheet` (read-only for the shopper), `ConfirmSheet`. Amounts and limits shown to the person use the API's wording (`topUpError`, the 409 messages).
  - No card or bank details are typed anywhere; the account number on the card is the API's demo number, shown only to its owner.
- **Account and settings** (`src/features/account/`, plan `prompts/09-profile-password.md`):
  - **Account tab** follows Figma "Account" without Change Password: photo, name, email, `WalletCard`, then `SettingsSection`s of `SettingsRow`s (grey icon, label, chevron; `switchValue` for a switch; `loading` shows the loader and blocks taps). Rows not built yet pass `soon` (grey "Soon" by the chevron) and show "<Row> is coming soon" (`COMING_SOON` in `(tabs)/account.tsx`); the Notifications switch always stays off. Logout is `Button variant="danger-outline"`.
  - **Toast after leaving a screen:** a settings screen that closes calls `leaveAccountNotice(message, tone)` before `router.back()`; the Account tab takes it once when it's shown again (`takeAccountNotice` in `useFocusEffect`). Don't pass toast text as a route param.
  - **Profile** (`settings/profile.tsx`) reuses `AuthScreen` and the sign-up fields. The phone is a `TextField` with `locked` (lock icon, not editable). `profileChanges(user, form)` sends only what differs (trimmed, email lowercased); Save stays off until `hasChanges`. `useUpdateProfile` puts the returned user in `ME_QUERY_KEY`, so every screen shows the change at once. API field errors (`fields.email` on a 409) show under their field; other failures show as a toast. Back just leaves.
  - **Forgot Password:** the row calls `useRequestResetCode`, then opens the shared `CodeSheet` (`title` "Verify it’s you", `message` with `maskPhone`, `verify={verifyResetCode}`). The right code pushes `settings/new-password` with the reset pass as a route param; it is never stored. That screen uses the sign-up password rules (`passwordError`) and must match ("Passwords don’t match"); the API checks only the rules. Success saves the new token pair (`useSetNewPassword`) and stays signed in; a 401 means the pass expired or was used, so it goes back to Account with the expired message.
  - A wrong code or an expired pass is a 401 from a signed-in route: the client refreshes once, retries, then throws the 401 without ending the session.
- **Saved addresses** (`src/features/address/`, plan `prompts/10-addresses.md`):
  - **Calls and keys:** `address-api.ts` (`addressKeys.all` `['addresses']`, `addressKeys.list`; `fetchAddresses`, `addAddress`, `removeAddress`), 20 a page, newest first. Hooks: `useAddresses({ enabled })` (infinite, gives `addresses` and `total`), `useAddAddress`, `useRemoveAddress`. Both mutations update the cached list at once (`setQueryData`), then invalidate it, so My Addresses and the post sheet always agree.
  - **Text rules** (`rules.ts`): 5 to 200 characters after `tidyAddress` (runs of spaces and line breaks become one space); `addressError` gives the message. A repeat (case and spacing ignored) is the API's 409 in `fields.address`, shown under the field, and the sheet stays open.
  - **My Addresses** (`settings/addresses.tsx`, from the Account row): `SavedAddressCard`s with a bin button, "Add new address" at the bottom, paged-list states, "Address saved" and "Address removed" toasts. Removing goes through `RemoveAddressSheet` ("Posts you’ve already made keep their address."); a 404 counts as removed.
  - **Adding** (`AddAddressSheet`, used by My Addresses and the post flow): "Use my current location" fills the field, which stays editable; `onSaved` gets the API's address.
  - **In a post** (`create-post/address.tsx`, `AddressSheet`): current location first, then the saved addresses, then "Add new address". Nothing is preselected. A new address added there is saved, chosen and noted ("Saved to My Addresses."); the current location is used for that post only and never saved. A post keeps its own copy of the text, so removing a saved address changes no post.
- Sheets with a text field and a bottom button pass `avoidKeyboard` to `BottomSheet`: while the keyboard is open the sheet sits on it and shrinks to the space left, so the button stays reachable (a multi-line field's Return adds a line, so it can't close the keyboard).
- Creating something the API can't recognise as a repeat uses `retry: false`: a retried request could create it twice. The person retries with the button. Reads and safe writes keep the shared retry rule.
- After adding a route, regenerate the typed routes before the type check: run `npx expo start` briefly (on a spare port if the user's is in use) so `.expo/types/router.d.ts` is rewritten; `expo export` doesn't do it.
- Screens that load data handle loading, error and empty states as described in "Loading, empty and async states".
- Every input screen works with the keyboard open on a small Android phone.
- Whenever you need the user's input, use the question panel with two to four options, the recommended one first.

## Testing

- Unit tests (`jest-expo` + `@testing-library/react-native`) sit beside the code as `*.test.ts(x)`, except screens: Expo Router turns every file in `src/app/` into a route, so screen tests go in `src/__tests__/app/` mirroring the route path. Run them with `npm test`. Write them for every critical or important piece as it is built (money formatting, list and offer state, wallet maths, hooks with rules), and run them before the step is called done.
- End-to-end tests are Maestro flows in `.maestro/`, only for the critical flows agreed with the user, listed here once agreed:
  - _None agreed yet._ Planned for when a device runner is set up: sign-up (phone, code, profile, goal) to Welcome, then the Post tab; log out then log in; create a post from the Post tab to "Posted successfully!"; open My posts from the Post tab, then a post and its full details; and open a post with offers (made in Postman), scroll, pull to refresh, tap a message bubble; open a chat from the Messages tab, send text and a photo, and see the other account's reply arrive; top up, pay an offer's 1st of 3, pay the 2nd, pay the rest and confirm; launch signed out, watch onboarding build in, then Sign Up to phone step 1.
- `render`, `fireEvent` and `rerender` from Testing Library are async here: always `await` them. Screen tests that need routing use `test/auth-app.tsx` (`renderAuthApp`, `stubApi`): the launch splash is off unless a test passes `launch: true` (then drive it with fake timers and `act(() => jest.advanceTimersByTime(ms))`, not `findBy`, which moves fake timers on by itself; the Reanimated mock ends every animation at once, so check phases, taps and styles at render, not motion). The real auth routes, guard, tabs, create-post and my-posts stacks in Expo Router's test renderer (`postDraft` starts a create-post screen with a given draft), with `api.request` stubbed by path, query string ignored (or `globalThis.fetch`, with `EXPO_PUBLIC_API_URL` set, to run the real client). After a guard redirect the test router's pathname can lag, so assert what is on screen. `jest.setup.js` mocks Reanimated, secure storage (`__reset()` between tests), safe-area insets, keyboard-controller, `expo-file-system` (a `File` that keeps its URI) and `expo-location` (`jest.fn()`s, location off by default). Jest's FormData turns parts into text, so check uploads by spying on `FormData.prototype.append`. Sample API posts are in `test/post-fixtures.ts` (`postSummary`, `postsPage`, `fullPost`, `offerSummary`, `offersPage`), chats in `test/chat-fixtures.ts` (`conversation`, `conversationsPage`, `conversationDetail`, `message`, `messagesPage`), wallets and orders in `test/order-fixtures.ts` (`wallet`, `transaction`, `transactionsPage`, `order` (₦50,000 in 3, 1st paid), `completedOrder`). A chat screen test stubs `/me/wallet` (the buyer's chat loads it). Tests that need a sheet to stay mid-slide spy on Reanimated's `withTiming` (see `BottomSheet.test.tsx`). `socket.io-client` is mocked (`test/socket-mock.js`): a test plays the server with `__emit(event, payload)` on every socket in `__sockets` (the provider can remount while the app settles; closed sockets have no listeners), then `waitFor` the screen, since the query cache tells it a tick later. `jest.setup.js` sets `EXPO_PUBLIC_API_URL` because the socket reads it on mount; a test that changes it puts it back. A screen test that opens a post stubs `/me/posts/<id>/offers` too. Icons and other elements hidden from screen readers are found with `{ includeHiddenElements: true }`. The test QueryClient has no stale time, so a mounted query refetches: check cached data by what's on screen, not by request counts.
- Never mark a check passed without running it.

## Git and commits

The user makes every commit and creates every branch. Never run `git add`, `git commit`, `git push`, `git switch -c` or any other command that changes git history or branches.

- Each major feature gets its own branch from the default branch (`main`), named `feature/<short-kebab-name>`; fixes use `fix/<name>`, chores `chore/<name>`. Propose the name in the plan.
- Break every plan into steps that are each one commit. After each step, stop and give: the files changed, the checks that passed, and a suggested message in Conventional Commits form (`feat(lists): add create list screen`). Wait until the user says they've committed before starting the next step.

## How we build features

For a new feature or a change across several files. Small fixes and questions skip this.

1. **Understand.** Read the code involved. Open an earlier plan only if this feature builds directly on it (pick by file name). Load the matching skill and read the current docs for the APIs you'll use. Check the backend's routes and response shapes for anything the screen calls.
2. **Ask.** If a real decision is unclear (scope, visible behaviour, data shape), ask in the question panel, batched into one round. Pick defaults for the rest and list them. If a decision in this file looks wrong, raise it instead of changing it.
3. **Plan.** Copy `prompts/TEMPLATE.md` to `prompts/NN-feature-name.md` (next number) and fill it in, including the branch name, the commit-sized steps and any proposed tokens. The plan must be self-contained, so a fresh session can build it from this file plus the plan alone.
4. **IMPORTANT: stop and wait.** Write no app code until the user approves the plan. On approval, set `Status: approved` and ask the user to create the branch.
5. **Build** one step at a time, following "Git and commits". If a step turns out wrong, stop and explain instead of redesigning.
6. **Close out.**
   - Run the plan's Verification and give the report described under Reporting.
   - Add a short `## Result` to the plan and set `Status: done`.
   - Update this file: put each lasting decision in the section it belongs to. Replace rules that are no longer true instead of appending.

## Reporting

End every piece of work that changes code with this report. Use these headings in this order and leave out empty ones.

- **Done:** one line on the outcome, then the files changed and what changed in each.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshot). List what wasn't checked as ❌ with the reason.
- **Commit:** the suggested commit message (and branch, if new).
- **You need to:** numbered actions only the user can take (keys, env values, assets, commits).
- **Test it yourself:** numbered steps from a fresh start, ending with `Expected:` and what the user should see.
- **Notes:** defaults picked, trade-offs, and anything left for later.

## Checks

Type check, lint, unit tests and the Android bundle export pass before any task is called done (`npx @expo/agent-cli typecheck`, `npx @expo/agent-cli lint`, `npm test`), plus the Maestro flow for the area touched when one exists. Lint isn't set up yet: `expo lint` installs ESLint and writes `eslint.config.js` when they're missing, so don't run it until the user agrees to add them; say lint wasn't run. Visual checks happen on the user's iPhone in Expo Go.

## Ask first

Adding a dependency not listed under Libraries, adding a design token, changing an agreed API contract, or deleting data.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

No package skills are available.

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
