# 04. My posts: list and details

Status: done
Branch: feature/my-posts
Date: 2026-12-28

## Goal

A buyer sees all their posts in a scrolling list (filtered by All, Open or Completed) and opens any one to see it in full, with an Offers area that's ready for the offers feature.

## Context

- Builds on `03-create-post.md` (tabs, Post tab, `formatMoney`, `PAYMENT_TYPE_LABEL`, `splitAmount`, `ItemRow`, `BottomSheet`, `SummaryRow`, success screen) and `01-design-system.md` (`BrandLoader`, `EmptyState`, `ErrorState`, `InlineLoader`, `Pill`).
- Backend plan: `livelabs-backend-demo/prompts/03-my-posts.md` (`GET /me/posts`, `GET /me/posts/:id`, `COMPLETED` status).
- Not in Figma. Approved mockup: https://claude.ai/artifact/L2bNtAhj3QLXmKee8U7yLr. The user chose option A for the Post tab line and the list (A1, A2) and option C for details (C2 post with offers first, C3 full list sheet). Patterns borrowed from Figma: the Messages list rows, the chat header's post summary and pills, the wallet's grouped transactions.
- Research: Mobbin needs a sign-in, so it wasn't usable. 60fps.design for motion (shared-element list-to-detail transitions); none needed for this build.
- Skills: `expo-router` (stack beside the tabs, dynamic `[id]` route), `expo-data-fetching` (`useInfiniteQuery`, invalidation), `expo-design-system`.

## Decisions

User's answers (2026-12-28):

- **Flow:** option A for the list, option C2 and C3 for details.
- **Post tab (A1):** keep the category chips. Instead of a "Your posts" card, one line: "You have 6 posts. See your posts", the link opening My posts.
- **List (A2):** All, Open and Completed filter tabs (more statuses later). Rows truncate long text.
- **Paging:** page numbers, 20 a page (backend answer). Scrolling near the end loads the next page.
- **Rows:** no item photo; the same bag icon in a soft purple circle starts every row.
- **Dates:** always the full date: "28 Dec 2026, 14:24".
- **After posting:** "Go to my post" opens the new post's details; Back from there returns to the Post tab.
- **Details (C2):** "View full details" is the only pill (full width). Above it, grey text: "4 items · 2 Instalments · 28 Dec 2026, 14:24".
- **Filter tabs:** always open on All.

Defaults:

- **Post tab line:** uses page 1 of the All list (the same query, so opening My posts is instant). Hidden while it loads, on error, and when there are no posts. "You have 1 post." for one.
- **Rows (A2):** category on one line with the date on the right; "₦50,000 · 4 items" with the status chip; the address on one line with a pin. Every long text ends in "…". Status chips: Open = purple on lilac (`primary` on `primary-soft`), Completed = grey (`grey-300` on `grey-25`).
- **Repeats from page numbers:** a post that shifts onto the next page after a new post appears is shown once (the list drops ids it already has).
- **States:** first load = `BrandLoader`; pull to refresh; next page = `InlineLoader` at the bottom; next page failed = an inline "Couldn't load more. Retry"; first load failed = `ErrorState` with Try again. Empty, one message per tab:
  - All: "No posts yet" / "Post a shopping list and shoppers will send you offers." with a "Post a list" button that starts the create-post flow.
  - Open: "No open posts" / "Posts waiting for offers show here."
  - Completed: "No completed posts yet" / "Posts you’ve finished show here."
- **Details (C2):** grey (`grey-25`) screen. White top card: back, "Your post", status chip; bag icon, category (one line) and budget; the grey text line; "View full details". Then "Offers" with an empty state: "No offers yet" / "Shoppers can see your list. Their offers will show up here." Loading = `BrandLoader`; 404 = `EmptyState` "Post not found" / "It may have been removed." with Back; other errors = `ErrorState`.
- **Full list sheet (C3):** title "Your list"; Items (n) with photos (`expo-image`, a grey box when there's none), Note, Budget (amount and payment type, split under it), Delivery address. Scrolls when long.
- **Refresh:** creating a post invalidates the My posts queries, so the list and the Post tab line update.
- **Date format:** device time zone, 24-hour clock, English month names, through `Intl.DateTimeFormat` (Hermes supports it).
- **No new tokens:** filter tabs use `primary`/`white` (on) and `grey-25`/`grey-300` (off), 36 px tall (`h-9`).

## Scope

- In: Post tab line, My posts list with filters and paging, post details with the full list sheet and an empty Offers area, "Go to my post" change, tests, AGENTS.md rules.
- Out (for later): real offers, marking a post completed, editing or deleting a post, the shopper's view of posts, push notifications for new offers.

## Screens, API and design

- **Routes:** `src/app/(app)/my-posts/_layout.tsx` (a stack beside the tabs), `my-posts/index.tsx` (list), `my-posts/[id].tsx` (details). Registered in `(app)/_layout.tsx` next to `create-post`.
- **Code lives in `src/features/post/`** with the create-post code (one folder per resource, decided 2026-12-28).
- **API** (`post-api.ts`): `fetchMyPosts({ filter, page, limit })` → `GET /me/posts`, `fetchMyPost(id)` → `GET /me/posts/:id`. Types `PostSummary`, `MyPostsPage`, `PostFilter`, `PostStatus` (`OPEN` | `COMPLETED`); the details use `Post`.
- **Query keys** (`postKeys` in `post-api.ts`): `['posts', 'mine', filter]` (infinite), `['posts', 'detail', id]`. `createPost` success invalidates `['posts']` and seeds the new post's detail cache.
- **Components:** `src/features/post/components/PostRow.tsx`, `StatusChip.tsx`, `FilterTabs.tsx`, `PostSummaryCard.tsx` (C2 top), `FullListSheet.tsx` (C3); `src/features/post/format-date.ts`.
- **Backend dependency:** the backend steps for both routes must be running before the phone test.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Data layer.** Files: `post-api.ts`, `format-date.ts`, `use-my-posts.ts` (infinite query, next page from `page < totalPages`, de-duplicated ids), `use-my-post.ts`, the invalidation in the review screen. Tests: date format, paging and de-duplication, query keys, invalidation after posting. Commit: `feat(posts): load my posts`
2. **List and Post tab line.** Files: the `my-posts` stack layout and `index.tsx`, `PostRow`, `StatusChip`, `FilterTabs`, the Post tab line, `test/auth-app.tsx`. Tests: rows and truncation props, each filter and its empty state, next page on scroll, next page failed and Retry, first load error, pull to refresh, the Post tab line (hidden at 0, singular, link). Commit: `feat(posts): list my posts`
3. **Details.** Files: `[id].tsx`, `PostSummaryCard`, `FullListSheet`, the success screen's "Go to my post". Tests: summary and text line, sheet contents and split, empty offers, 404 and error states, "Go to my post" opens the new post and Back reaches the Post tab. Commit: `feat(posts): show a post with its offers area`
4. **Docs.** Files: `AGENTS.md` (My posts routes, query keys and invalidation, date format, status chips, filter tabs), this plan's Result. Commit: `docs(posts): record my posts rules`

## Tests

- Unit: listed per step above, beside the code and in `src/__tests__/app/(app)/my-posts/`.
- End-to-end: none for now. The planned Maestro list gains "open My posts from the Post tab and open a post".

## Verification

- Type check (after regenerating the typed routes), all unit tests, the Android bundle.
- On the user's iPhone: the Post tab line, scrolling and filters on My posts, opening a post and its full list sheet, and "Go to my post" after posting.

## Result

Closed 2026-12-28 on `feature/my-posts`.

1. **Data layer** (commit `58db92d`): `fetchMyPosts`, `fetchMyPost`, `PostSummary`, `MyPostsPage`, `PostFilter` and `postKeys` in `post-api.ts`; `use-my-posts.ts` (`nextPageParam`, `flattenPosts`), `use-my-post.ts`, `format-date.ts`. Posting seeds the new post's detail and refreshes the lists.
2. and 3. **List, Post tab line and details** (one commit, `51bcea6`, because the test helper loads both routes and the success screen links into details): `(app)/my-posts/_layout`, `index`, `[id]`; `StatusChip`, `FilterTabs`, `BagBadge`, `PostRow`, `MyPostsLink`, `PostSummaryCard`, `FullDetailsSheet`; "Go to my post" leaves the flow for the Post tab and opens the new post.
4. **Docs**: AGENTS.md rules (resource folders, `postKeys` and what to invalidate, paged lists, post dates, status chips and filters, `/me/posts`, the planned Maestro flow, test fixtures); this Result.

Differences from the plan:

- **Folder:** the plan put the code in `features/my-posts/`. At the user's request it was folded into `features/post/` before the first commit (one folder per resource); the plan's paths were updated.
- **Query keys:** `['posts', 'mine', filter]` and `['posts', 'detail', id]` instead of `['my-posts', …]`. Posting invalidates only `['posts', 'mine']`: invalidating all of `['posts']` made the just-seeded detail reload.
- **Dates:** built by hand instead of `Intl.DateTimeFormat`, so the text is the same on every device.
- **`createPost`** now unwraps the API's `{ post }` answer. The app had typed it as the post itself; nothing read it until "Go to my post".
- **Post tab line:** under the category chips, the whole line is one link.

Checks at close: type check, 324 unit tests (27 new) and the Android bundle (4.8 MB) pass. Lint not run (`expo lint` would install ESLint). Not yet seen on the user's iPhone.

Left for later: real offers on the details, marking a post completed, editing or deleting a post, the shopper's view, and the Maestro flow above.
