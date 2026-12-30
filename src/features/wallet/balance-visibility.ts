import { useSyncExternalStore } from 'react';

/**
 * Whether wallet balances are hidden (the eye on the wallet card). Shared by
 * Account and Wallet, kept while the app is open and never saved
 * (prompts/08-wallet-payments.md).
 */
let hidden = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setBalanceHidden(value: boolean): void {
  hidden = value;
  for (const listener of listeners) listener();
}

export function useBalanceHidden(): [boolean, (value: boolean) => void] {
  const value = useSyncExternalStore(subscribe, () => hidden);
  return [value, setBalanceHidden];
}

/** What shows instead of a hidden balance. */
export const HIDDEN_BALANCE = '₦••••••';
