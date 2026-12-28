# 05. Offers on a post

Status: done
Branch: feature/offers
Date: 2026-12-28

## Goal

On a post's details, the buyer sees the offers shoppers have made, newest first and loaded as they scroll: each with the shopper's photo and short name, price, date and a message bubble (chat comes later).

## Context

- Builds on `04-my-posts.md`: the details screen `(app)/my-posts/[id].tsx` (C2) with its empty Offers card, `PostSummaryCard`, `postKeys`, the paged-list rules (`nextPageParam`, de-duplication, `InlineLoader` footer, "Couldn’t load more." with Retry, pull to refresh).
- Backend plan: `livelabs-backend-demo/prompts/04-offers.md` (`GET /me/posts/:id/offers`). Offers are made through Postman for now.
- Not in Figma. Patterns borrowed from Figma: the Messages list row (48 × 36 oval photo) and the chat header's pills. Mockup to approve: https://claude.ai/artifact/37pLPbiJ3Ri8jjjn5Y9ycU
- Research: Mobbin needs a sign-in, so it wasn't usable; bid and quote lists in marketplace apps put who, how much and when on one row with a single action.
- Skills: `expo-data-fetching` (`useInfiniteQuery`), `expo-design-system`.

## Decisions

User's answers (2026-12-28):

- **No push notifications** in this feature.
- **Row:** shopper photo, first name and last initial ("Adamu G."), price, full date, message bubble.
- **Message bubble:** shows the toast "Chat is coming soon" when tapped.
- **New offers while the post is open:** pull to refresh; offers also reload when the app comes back to the front or the post is opened again. No timed checks.
- **Heading:** "Offers (3)" with the total; plain "Offers" while loading and at 0.

Defaults:

- **Layout:** the details screen becomes one list: the summary card and the heading on top, then the offers in a white rounded card with thin dividers (mockup "Offers on a post").
- **Photo:** the shopper's photo as a 48 × 36 oval (Figma Messages list); without one, their initials on `primary-soft` in `primary`.
- **Bubble:** a 36 px `primary-soft` circle with the `message` icon in `primary`, labelled "Chat with Adamu G.". The toast is the shared `Toast` (`useToast`) in its `info` tone at the top.
- **States:** offers loading = compact brand loader in the card ("Loading offers…"); first load failed = `ErrorState` "We couldn’t load the offers" with Try again (the summary card stays); next page = dots, failed next page = "Couldn’t load more." with Retry; none = the existing "No offers yet" card.
- **Pull to refresh** reloads the post and its offers together.
- **Query key:** `postKeys.offers(id)` = `['posts', 'detail', id, 'offers']`.
- **No new tokens.**

## Scope

- In: offers API call and hook, offer rows, the coming-soon toast, refresh on pull, focus and app return, tests, AGENTS.md rules.
- Out (for later): push notifications, opening a chat, accepting an offer, the shopper's side of the app.

## Screens, API and design

- **API** (`src/features/post/post-api.ts`): `fetchPostOffers({ postId, page })` → `GET /me/posts/:id/offers?page=&limit=20`. Types `OfferSummary` (`id`, `priceAmount`, `currency`, `status`, `createdAt`, `conversationId`, `shopper: { id, name, avatarUrl }`), `OffersPage`.
- **Hook:** `use-post-offers.ts` (infinite, same paging helpers as My posts, made generic over the item type).
- **Components** (`src/features/post/components/`): `OfferRow`, `ShopperAvatar`.
- **Screen:** `(app)/my-posts/[id].tsx` turns its `ScrollView` into a `FlatList` of offers with the summary card and heading as its header; `useFocusEffect` refetches offers when the screen regains focus.
- **Backend dependency:** the list route must be running; offers come from Postman.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Data layer.** Files: `post-api.ts`, `use-post-offers.ts`, `use-my-posts.ts` (paging helpers made generic), `shopper.ts` (initials). Tests: request path, paging, initials. Commit: `feat(offers): load a post's offers`
2. **Offers on the details screen.** Files: `[id].tsx`, `OfferRow`, `ShopperAvatar`, test fixtures. Tests: rows (name, price, date, photo or initials), heading count, bubble toast, next page, failed next page, first-load error, empty, pull to refresh, refetch on focus. Commit: `feat(offers): show the offers on a post`
3. **Docs.** `AGENTS.md`, this plan's Result. Commit: `docs(offers): record offer rules`

## Tests

- Unit: beside the code and in `src/__tests__/app/(app)/my-posts/[id].test.tsx`.
- End-to-end: none; the planned Maestro list gains "open a post with offers".

## Verification

- Type check, all unit tests, the Android bundle.
- On the user's iPhone: make two or three offers in Postman, open the post, scroll, pull to refresh, tap a bubble.

## Result

Built 2026-12-28 on `feature/offers`, all three steps in one pass (the user asked for steps 1 to 3 together).

**What changed**
- Data: `fetchPostOffers`, `OfferSummary`, `OffersPage`, `postKeys.offers(id)` in `post-api.ts`; `usePostOffers`; `nextPageParam` now takes any page and `flattenPages` replaces the posts-only flattening (`flattenPosts` kept as a wrapper); `initialsOf` in `shopper.ts`.
- Screen: `(app)/my-posts/[id].tsx` is one `FlatList` (summary card and "Offers (n)" as header, `OfferRow`s in a white card, paged footer). Offers loading, failed and empty states sit in the card under the post. Pull to refresh reloads post and offers; `useFocusEffect` reloads offers when the screen is shown again; the app's focus manager covers coming back to the front.
- Components: `OfferRow`, `ShopperAvatar`. `Toast`/`useToast` take an optional `icon`; the bubble shows "Chat is coming soon" with the `message` icon.
- Tests: fixtures `offerSummary`, `offersPage`; tests for the API path and key, the hook, initials, the row, the toast icon, and the screen (rows and count, bubble toast, next page, failed next page and Retry, first-load error with the post still shown, pull to refresh, refetch when shown again). Two older screen tests that open a post now stub its offers.
- AGENTS.md: offers on the details screen, short names and avatars, chat and push not built, `flattenPages`, the offers key, test notes.

**Checks at close**
- Type check: pass. Unit tests: 341 of 341. Android bundle: builds (4.9 MB).
- Lint: not run (same reason as earlier features).
- Not yet seen on the user's iPhone; needs offers made in Postman (backend `prompts/04-offers.md`, Postman walk-through).

**Later**
- Opening a chat from the bubble; accepting an offer; push notifications (development build).
