import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { RootNavigator } from '@/features/auth/RootNavigator';
import { SessionProvider } from '@/features/auth/session-provider';
import { createQueryClient, listenToAppFocus } from '@/lib/query-client';
import { fontFiles } from '@/theme/fonts';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  const [loaded, error] = useFonts(fontFiles);

  useEffect(() => listenToAppFocus(), []);

  // Keep the splash screen up until fonts are ready. If loading fails, render
  // anyway: text falls back to the system font rather than blocking the app.
  if (!loaded && !error) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <KeyboardProvider>
          <RootNavigator />
        </KeyboardProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}
