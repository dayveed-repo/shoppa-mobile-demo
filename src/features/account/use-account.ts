import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ME_QUERY_KEY } from '@/features/auth/session-provider';
import { saveTokens } from '@/lib/session';

import { requestResetCode, setNewPassword, updateProfile, type ProfileChanges } from './account-api';

/** Saves the profile and shows the new details everywhere straight away. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: ProfileChanges) => updateProfile(changes),
    retry: false,
    onSuccess: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
  });
}

/** Asks for the reset code before the code sheet opens. */
export function useRequestResetCode() {
  return useMutation({ mutationFn: requestResetCode, retry: false });
}

/**
 * Sets the new password and keeps this phone signed in with the pair the API
 * returns; every other phone is signed out by the API.
 */
export function useSetNewPassword() {
  return useMutation({
    mutationFn: async ({ resetToken, password }: { resetToken: string; password: string }) => {
      const tokens = await setNewPassword(resetToken, password);
      await saveTokens(tokens);
      return tokens;
    },
    retry: false,
  });
}
