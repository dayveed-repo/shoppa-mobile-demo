import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import type { AvatarFile } from './types';

/** What the user has entered so far in sign-up. Memory only, never stored. */
export type SignupDraft = {
  /** E.164, set once the code is verified. */
  phone: string | null;
  signupToken: string | null;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  avatar: AvatarFile | null;
  /** Set when register says the email is taken; shown under the field. */
  emailError: string | null;
  /** Set when the sign-up pass expired; shown on the phone step. */
  phoneNotice: string | null;
};

const empty: SignupDraft = {
  phone: null,
  signupToken: null,
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  avatar: null,
  emailError: null,
  phoneNotice: null,
};

type SignupDraftValue = {
  draft: SignupDraft;
  update: (changes: Partial<SignupDraft>) => void;
};

const SignupDraftContext = createContext<SignupDraftValue | null>(null);

/**
 * Lives in the sign-up stack's layout, so the draft disappears when the user
 * leaves sign-up (to Log in, or once the account exists).
 */
export function SignupDraftProvider({ children, initial }: { children: ReactNode; initial?: Partial<SignupDraft> }) {
  const [draft, setDraft] = useState<SignupDraft>({ ...empty, ...initial });
  const value = useMemo(
    () => ({ draft, update: (changes: Partial<SignupDraft>) => setDraft((current) => ({ ...current, ...changes })) }),
    [draft],
  );
  return <SignupDraftContext value={value}>{children}</SignupDraftContext>;
}

export function useSignupDraft(): SignupDraftValue {
  const value = use(SignupDraftContext);
  if (!value) throw new Error('useSignupDraft must be used inside <SignupDraftProvider>.');
  return value;
}
