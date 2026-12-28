import Constants from 'expo-constants';

const API_PORT = 3000;

/**
 * Where the Shoppa API lives. `EXPO_PUBLIC_API_URL` wins (set it in `.env`).
 * In development without it, the app uses the computer running Metro on port
 * 3000, so Expo Go on a phone on the same Wi-Fi reaches the local backend.
 */
export function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  const metroHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (__DEV__ && metroHost) return `http://${metroHost}:${API_PORT}`;

  throw new Error('EXPO_PUBLIC_API_URL is not set.');
}
