import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** True while the app is in front ("inactive", iOS's brief Control Center state, counts as in front). */
export function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state !== 'background'));
    return () => subscription.remove();
  }, []);
  return active;
}
