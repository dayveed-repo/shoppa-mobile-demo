# 08. Wallet and paying offers

Status: done
Branch: feature/wallet-payments
Date: 2026-12-29

## Goal

The Account tab shows the user's wallet. They can open the full wallet, see its history and top it up with mock money. In a chat, the buyer pays the shopper's offer from their wallet, in full or in instalments picked in order. They follow the order from a one-line bar, and when the items arrive they pay anything left and confirm delivery. The shopper sees the order and their payout.

## Context

- Builds on `02-auth.md` (Account placeholder, session), `04-my-posts.md` (filter tabs, status chips, full-details sheet), `05-offers.md` (offers list on a post), `06-messaging.md` (chat screen, header with "Make Payment" showing "Payments are coming soon", socket provider, `uuid()` in `src/lib/uuid.ts`).
- Backend plan: `livelabs-backend-demo/prompts/06-wallet-payments.md` (routes, errors, `order:updated`).
- Figma: "Account and settings" section, frames `Account` (2947:11762) and `wallet` (2947:11923). Mockups for everything else (approved in discussion 2026-12-29): https://claude.ai/artifact/S2G8YK49rN1jafjswXk13o
- Skills: `expo-data-fetching`, `expo-design-system`, `expo-router`, `expo-animation`.

## Decisions

User's answers (2026-12-29), app side:

- **Paying an offer:** "Make Payment" (buyer only) opens the pay sheet: offer price, the schedule with due dates, wallet balance, and "Pay ₦X now".
- **Picking payments:** tick boxes in order only. The 1st is always ticked; only the next unpaid one can be ticked; only the last ticked can be unticked. The button shows the total ("Pay ₦33,333.32 (2 payments) now").
- **Not enough in the wallet:** the sheet shows the shortfall in red with "Top up ₦X", which opens the top-up sheet with that amount filled in.
- **Order in the chat:** one line under the header, "Order · 1 of 3 paid · next due 5 Jan", with "View details". The details sheet shows the schedule, the amount Shoppa holds, "Make a payment" (the same in-order picker) and "Pay the rest and confirm".
- **Confirm delivery:** only the buyer. The sheet lists what's left, the wallet balance and "Pay ₦X and confirm"; it says the shopper gets the full price and it can't be undone.
- **Top-up sheet:** amount, quick amounts (₦5,000 / ₦10,000 / ₦20,000 / ₦50,000), the limits line, and the Top up button. No payment-method row.
- **Limits:** ₦100 to ₦10,000,000 per top-up; a wallet holds at most ₦10,000,000.
- **Statuses:** the paid offer shows "In progress"; other offers show "Declined". The declined shopper can read the chat but the message box is replaced by "This offer was declined". My posts gets an **In progress** tab (All / Open / In progress / Completed).
- **Wallet card:** as Figma: balance with a hide/show eye, and the account row ("Shoppa Demo | 9912345678") with copy.

Defaults (need your approval with the plan):

- **New library:** `expo-clipboard` (in Expo Go) for the copy button.
- **Hide balance** lasts while the app is open (not saved).
- **Account tab:** avatar, name, email, the wallet card (tap to open Wallet), and Log out. Figma's other rows (Profile, My Addresses, Notifications, Change Password, Help) are left out until their features exist.
- **Wallet screen:** back, title, the card, "Top up wallet" (not in Figma), and Transactions grouped by month (Figma's format "2 Feb, 2026 14:24"), 20 a page with infinite scroll. Money in is green (`success`), money out is dark (`ink-strong`), as in Figma. No new tokens.
- **Money text:** naira with commas; kobo shown only when there are any (₦20,000 but ₦16,666.66).
- **Counted once:** each pay, confirm and top-up makes one `clientId` when the sheet's button is pressed and reuses it on retry. Creating a post sends a `clientId` too.
- **Shopper's view:** the same order bar and details sheet, read-only, plus "You'll be paid ₦X when the buyer confirms delivery." Shoppers see payouts in their own wallet.
- **Live updates:** `order:updated` refreshes the chat's order, the wallet and My posts.
- **After paying:** a success toast ("Paid ₦16,666.66 to Shoppa"), the sheet closes and the order bar appears.

## Scope

- In: Account wallet card, Wallet screen, top-up sheet, pay sheet with in-order picker, shortfall and top-up from it, order bar and details sheet, confirm sheet, declined chat state, offer status tags, In progress tab, `clientId` on posts, unit tests.
- Out (for later): withdrawals, refunds, cancelling, reminders, overdue states, other Account rows, push notifications, a Maestro flow.

## Screens, API and design

- **Routes:** `(tabs)/account.tsx` (rewritten), new `wallet/index.tsx` (stack). Sheets are components on the screens that open them.
- **API:** `GET /me/wallet`, `GET /me/wallet/transactions`, `POST /me/wallet/top-ups`, `POST /me/conversations/:id/order`, `GET /me/orders/:id`, `POST /me/orders/:id/payments`, `POST /me/orders/:id/confirm`, `POST /posts` (with `clientId`), `GET /me/posts?status=IN_PROGRESS`.
- **Query keys:** `['wallet']`, `['wallet', 'transactions']`, `['order', id]`; paying or confirming invalidates the wallet, its history, the conversation, the post and My posts. `order:updated` does the same on the other person's phone.
- **States:** `BrandLoader` while the wallet or history loads, `EmptyState` for no transactions ("No transactions yet"), error states with Retry, async buttons with the shared loader and double-tap blocking. API errors show their message (not enough, already has an order, declined, over the cap).
- **Tokens:** none new. Uses `primary`, `primary-soft`, `primary-muted`, `primary-faint`, `danger`, `danger-soft`, `success`, `ink-strong`, the grey scale and `overlay`.
- **Depends on:** backend plan 06 steps 3 to 6.

## Steps

Each step is one commit. Stop after each and wait for the user to commit.

1. **Data layer.** Files: `src/features/wallet/` (api, types, money format, hooks for wallet, history, top-up), `src/features/order/` (api, hooks for pay, pay next, confirm, the in-order picker rule), socket `order:updated` handling, `clientId` on post creation, `IN_PROGRESS` post status. Tests: money format, picker rule, `clientId` reused on retry, cache updates. Commit: `feat(wallet): add wallet and order data`
2. **Account and Wallet.** Install `expo-clipboard`. Files: `(tabs)/account.tsx`, `wallet/index.tsx`, `WalletCard`, transactions list, top-up sheet. Tests: hide balance, copy, month groups, paging, empty and error states, top-up limits and cap message. Commit: `feat(wallet): show the wallet and top up`
3. **Paying in the chat.** Files: chat screen and header, pay sheet, payment picker, shortfall with top-up, order bar, order details sheet, confirm sheet, declined state. Tests: buyer only, picker order, totals, shortfall, success, declined chat, shopper read-only view. Commit: `feat(orders): pay offers and confirm delivery`
4. **Posts.** Files: My posts filter tabs and status chips (In progress), offers list Declined tag. Tests: tab, chips, tag. Commit: `feat(posts): show in-progress posts and declined offers`
5. **Docs.** `AGENTS.md` (wallet and payment rules), this plan's Result. Commit: `docs(wallet): record wallet and payment rules`

## Tests

- Unit (jest-expo): the rules and screens named in each step, with the API mocked.
- End-to-end: covered by the backend money tests; no Maestro flow (agreed earlier: Expo Go on iPhone).

## Verification

- `npx tsc --noEmit`, `npx jest`: pass. `npx expo export --platform android` builds. Lint not run (`npx expo lint` would install ESLint).
- On your iPhone in Expo Go: top up, pay an offer in 3 payments, pay the 2nd, pay the rest and confirm; check the shopper's wallet in Postman.

## Result

Closed 2026-12-30 on `feature/wallet-payments`.

1. **Data layer** (commit `643a0a7`): `src/features/wallet/` and `src/features/order/` calls, hooks, payment rules and cache updates; `useRequestId`; `clientId` on new posts; `order:updated` on the socket; leftover kobo moved to the last payment.
2. **Account and Wallet** (commit `62ff4a1`): `expo-clipboard`, `WalletCard`, the Wallet screen with history and `TopUpSheet`, the rewritten Account tab.
3. **Paying in the chat** (commit `f4dbdfd`): `PaySheet`, `PaymentPicker`, `WalletLine`, `OrderBar`, `OrderSheet`, `ConfirmSheet`, `DeclinedNotice`, `OfferStatusTag` in the chat header.
4. **Posts**: the In progress tab, `POST_STATUS_LOOK`, offer status tags on `OfferRow`.
5. **Docs**: AGENTS.md (Wallet and orders rules, sheets, statuses, money rounding, structure, tests); this Result.

Fix after step 3 (commit `121119e`): on the iPhone, tapping "Top up ₦X" in the pay sheet froze the app. iOS shows one modal at a time, and the top-up sheet opened while the pay sheet was still sliding away. `BottomSheet` now waits until any closing sheet has gone before it opens (applies to every sheet-to-sheet move).

Differences from the plan:

- **Account tab** no longer shows the phone number; it shows the email under the name.
- **Shopper's chat** never loads a wallet (`useWallet({ enabled })`); payouts show in the shopper's own Wallet.
- **Confirm with nothing left to pay** shows "Confirm delivery" instead of "Pay ₦X and confirm".
- **Top-up amount from a shortfall** is rounded up to whole naira (at least ₦100), so it always covers it.
- **Filter tabs** scroll sideways: four tabs don't fit a 375-wide phone.

Checks at close: type check, all unit tests and the Android bundle pass. Lint not run (`expo lint` would install ESLint). Not yet confirmed on the user's iPhone: the whole money flow (top up, pay 1st of 3, pay the 2nd, pay the rest and confirm), and the sheet-to-sheet fix.

Left for later: withdrawals, refunds, cancelling an order, payment reminders and overdue states, the other Account rows, the Maestro flow above.
