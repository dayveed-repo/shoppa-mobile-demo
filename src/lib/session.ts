import * as SecureStore from 'expo-secure-store';

/** The pair the API issues at sign-up, log in and refresh. */
export type Tokens = {
  accessToken: string;
  refreshToken: string;
};

const KEY = 'shoppa.session';

/**
 * Tokens live in the phone's secure storage (Keychain on iOS, encrypted
 * storage on Android), never in plain storage. A copy is kept in memory so
 * every request doesn't read the Keychain.
 */
let cached: Tokens | null | undefined;

function isTokens(value: unknown): value is Tokens {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Tokens).accessToken === 'string' &&
    typeof (value as Tokens).refreshToken === 'string'
  );
}

export async function loadTokens(): Promise<Tokens | null> {
  if (cached !== undefined) return cached;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    cached = isTokens(parsed) ? parsed : null;
  } catch {
    // Unreadable entry (e.g. restored from another device): start signed out.
    cached = null;
  }
  return cached;
}

export async function saveTokens(tokens: Tokens): Promise<void> {
  cached = tokens;
  await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  cached = null;
  await SecureStore.deleteItemAsync(KEY);
}

/** Tests only: forget the in-memory copy so the next load reads storage. */
export function resetTokenCacheForTests(): void {
  cached = undefined;
}
