# 06. Realtime messaging between buyer and shopper

Status: done
Branch: feature/messaging
Date: 2026-12-28

## Goal

From an offer's message bubble, or from the Messages tab, the buyer and the shopper open their chat and talk in real time while the app is open: text and up to 4 photos a message, ticks that turn purple when read, unread dots on chats and on the tab, and the chat's post one tap away.

## Context

- Builds on `05-offers.md` (offer rows with the bubble, `ShopperAvatar`, `flattenPages`, the coming-soon toast) and `04-my-posts.md` (`FullDetailsSheet`, `formatPostDate`).
- Figma: Messages section (list, empty list, chat, photo picker, photos in chat). Mockup for what Figma lacks: https://claude.ai/artifact/JpQPFG5K3pPnHre7qRaejo
- Backend plan: `livelabs-backend-demo/prompts/05-messaging.md` (routes, `clientId`, socket events).
- Skills: `expo-data-fetching` (queries, cache updates), `expo-router` (the chat route), `expo-design-system` (new components), `expo-animation` (only if a bubble needs motion).

## Decisions

User's answers (2026-12-28):

- **Realtime:** `socket.io-client` 4.8 (plain JavaScript, works in Expo Go). The app sends with the REST route and receives over the socket.
- **Chat rows:** the other person's photo and short name as the title, the post's category in small grey under it, then the last message ("Me: …" when it's yours, "Photo" for a photo-only one), the time, and a blue unread dot. The newest chat moves to the top live.
- **Times:** short, as Figma. List: "now", "5m", "1h" today, "Yesterday", then "28 Dec" (with the year when it isn't this year). Bubbles: "14:50" (24-hour, like posts), with a centred day label ("Today", "Yesterday", "28 Dec 2026") between days.
- **Ticks:** grey double tick when sent, purple when the other person has read it.
- **Photos:** up to 4 from the phone's own picker; each uploads as soon as it's picked and shows as a thumbnail above the message box with its own loader, Retry and remove. The typed text is the caption. Send waits until every photo is uploaded.
- **Sending:** the bubble shows at once, faded with a small clock; solid when saved; on failure "Not sent · Tap to retry" in red.
- **"View details":** opens the same full-details sheet as My posts (items, note, address, payment), for both people. No offers list in chat.
- **"Make Payment":** only the buyer sees it; tapping shows "Payments are coming soon". The shopper's "View details" is full width.
- **"…" button:** kept; tapping shows "More options are coming soon". Blocking and cancelled offers are later features.
- **Tab dot:** a small blue dot on the Messages tab while any chat has unread messages; updates live.
- **New token:** `unread` #0065E0 (the list dot and the tab dot).
- **Tests:** unit tests only.

Defaults:

- **Routes:** chat at `(app)/chats/[id]` (its own stack, covering the tabs like My posts). The offer bubble opens `/chats/<conversationId>`; the Messages tab rows open the same.
- **Socket life:** one connection while signed in and the app is in front (`SocketProvider` in the `(app)` layout); closed in the background and on log out. It reads the current access token; when the server refuses it (`connect_error` `unauthorized`) or drops it for an expired token (`session:expired`, then disconnect reason `io server disconnect`), the app refreshes through the API client and reconnects. On every reconnect it refetches the chat list, unread count and the open chat's messages, so nothing is missed.
- **Live updates in the cache, not refetches:** `message:new` adds the message to that chat's first page (dropping its own faded copy by `clientId`), moves the chat to the top of the list with the new last message, and adds to its unread count when it isn't open; `messages:read` sets `readAt` on your messages in that chat. A chat that isn't in the loaded list makes the list refetch.
- **Marking read:** when a chat opens, and again for each message that arrives while it's open and the app is in front. The list's count and the tab dot clear straight away.
- **Messages list:** an inverted `FlatList` (newest at the bottom, older pages load as you scroll up), `flattenPages` to drop repeats. Loading: `BrandLoader` "Loading messages…"; error: `ErrorState` with Try again; a new chat always has the offer's message, so there's no empty state.
- **Photos in bubbles:** 220 px wide, height from the stored size (capped at 280), corner 14, `expo-image` with a soft placeholder. Tapping one does nothing yet.
- **Composer:** grey 50 px box "Message to Adamu", image button, Send pill (as Figma); grows to 4 lines; stays above the keyboard (`KeyboardAvoidingView` from `react-native-keyboard-controller`). Send is off when there's nothing to send, a photo is uploading, or one failed.
- **Picker:** `expo-image-picker` with multiple selection, at most 4 minus those already added, no crop; PNG or JPEG up to 5 MB each, the same messages as items.
- **Header:** back, the other person's photo (43 × 32 oval) and name, "…"; under it the bag icon, category and budget, then the pills.

## Scope

- In: socket connection, chat data layer, Messages tab list and tab dot, chat screen, sending text and photos, read ticks, `unread` token, tests, AGENTS.md.
- Out (for later): push notifications, blocking, cancelled offers, payments, opening a photo full screen, typing indicators, online status, Maestro flow.

## Screens, API and design

- **Messages tab:** `TabHeader` "Messages", paged `FlatList` of `ConversationRow`s, pull to refresh, Figma's empty state "No messages yet", `BrandLoader` and `ErrorState`.
- **Chat:** `ChatHeader`, inverted list of `MessageBubble`s and `DayLabel`s, `Composer` with `PhotoStrip`, `FullDetailsSheet`, `Toast`.
- **API:** `GET /me/conversations`, `/me/conversations/unread`, `/me/conversations/:id`, `/me/conversations/:id/messages`, `POST /me/conversations/:id/messages`, `POST /me/conversations/:id/read`, `POST /uploads/message-image`; socket events `message:new`, `messages:read`.
- **Tokens:** add `unread`. Bubbles use `link` (yours) and `white` (theirs) on `grey-25`; ticks `grey-200` / `primary`; times `grey-200`; failed `danger`.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Chat data and socket.** Install `socket.io-client`. Files: `src/features/chat/` (`chat-api.ts` with `chatKeys` and calls, `use-conversations.ts`, `use-conversation.ts`, `use-messages.ts`, `use-unread-chats.ts`, `chat-time.ts`, `chat-cache.ts` for the live cache updates), `src/lib/socket.ts` + `SocketProvider`, `src/app/(app)/_layout.tsx`. Tests: calls and keys, time formats, cache updates for each event, reconnect after an expired token. Commit: `feat(chat): load chats and connect for live updates`
2. **Messages tab.** Files: `src/app/(app)/(tabs)/messages.tsx`, `src/features/chat/components/ConversationRow.tsx`, `MainTabBar` dot, `unread` token in `tailwind.config.js` and `src/theme/tokens.ts`. Tests: rows, unread dot, "Me:"/"Photo" previews, live move to top, tab dot, states. Commit: `feat(chat): list my chats`
3. **Chat screen.** Files: `src/app/(app)/chats/_layout.tsx`, `[id].tsx`, `ChatHeader`, `MessageBubble`, `DayLabel`, the offer bubble link in `[id].tsx` of My posts, `test/auth-app.tsx`. Tests: bubbles and ticks, day labels, older pages, mark read on open and on arrival, "View details" sheet, buyer/shopper pills, toasts, 404. Commit: `feat(chat): open a chat`
4. **Sending.** Files: `Composer`, `PhotoStrip`, `use-send-message.ts`, `use-message-photo-upload.ts`, `src/lib/pick-image.ts` (multiple). Tests: faded then solid, failed and retry with the same `clientId`, photo upload states, Send rules, caption with photos. Commit: `feat(chat): send messages and photos`
5. **Docs.** `AGENTS.md` (socket, chat cache rules, `unread`, components), this plan's Result. Commit: `docs(chat): record chat rules`

## Tests

- Unit (`jest-expo`): every piece above; the socket mocked in `jest.setup.js` with a fake that tests can emit from.
- No Maestro flow yet; planned: buyer opens a chat from an offer, sends text and a photo, shopper sees it.

## Verification

- Type check, unit tests, Android bundle export pass. Lint as before.
- On the user's iPhone: two accounts (one in the app, one in Postman or a second phone): send both ways, see ticks turn purple and the list reorder.

## Result

Closed 2026-12-29 on `feature/messaging`.

1. **Chat data and socket** (commit `99fca9c`): `socket.io-client`; `chat-api.ts`, `chat-time.ts`, `chat-cache.ts`, the four query hooks, `SocketProvider` in the `(app)` layout, `src/lib/socket.ts`, and `api.renewSession()` in `src/lib/api.ts` for the socket's token renewal.
2. **Messages tab** (commit `88a8fe0`): `ConversationRow`, the `unread` token, the Messages tab list and the tab dot (`MainTabBar` `dots`).
3. and 4. **Chat screen and sending** (one commit, `52e0233`, because the chat screen holds both the view and the message box): `(app)/chats/_layout` and `[id]`, `ChatHeader`, `MessageBubble`, `DayLabel`, `Composer`, `PhotoStrip`, `useMarkRead`, `useSendMessage`, `useMessagePhotos`, `pickImages`, `uuid`, `useAppActive`; the Messages tab rows and offer bubbles open the chat.
5. **Docs**: AGENTS.md (realtime library, `unread`, chat rules, socket test mock, planned Maestro flow, lint note); this Result.

Differences from the plan:

- **Token renewal for the socket:** the API client had no way to renew outside a request, so it gained `renewSession()` (same rules: a refused refresh ends the session, being offline doesn't).
- **Bubble times** are 12 px (`caption`): Figma's 10 px has no type token. Raise it if a 10 px token is wanted.
- **Icons:** `check-double`, `clock` and `refresh` added to `assets/icons` from the approved mockup (ticks, sending, photo Retry).
- **Offers without a chat** (none should exist; `conversationId` is nullable in the API) show "This offer has no chat yet." instead of opening nothing.
- **`ShopperAvatar`** gained `size="sm"` for the 43 × 32 header oval.
- **Tests:** `jest.setup.js` sets `EXPO_PUBLIC_API_URL`, and the login test now puts it back instead of deleting it, since every signed-in screen opens the socket.
- **Backend fix found while testing in Postman:** `GET /me/conversations` failed with Prisma P2028 against the Neon dev database (2 s to start a transaction wasn't enough after it slept). Fixed in the backend (`e0e6bd1`): transactions get 10 s to start and 15 s to run.

Checks at close: type check, 426 unit tests in 65 files, and the Android bundle pass. Lint not run (`expo lint` would install ESLint). Not yet confirmed on the user's iPhone; that needs the backend's `20261228210000_add_message_read_and_photos` migration on the dev database.

Left for later: push notifications (needs a development build), blocking, cancelled offers, payments behind "Make Payment", opening a photo full screen, typing and online status, and the Maestro flow above.
