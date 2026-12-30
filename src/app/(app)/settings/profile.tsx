import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { Toast, useToast } from '@/components/ui/Toast';
import { hasChanges, profileChanges, type ProfileForm } from '@/features/account/account-api';
import { leaveAccountNotice } from '@/features/account/account-notice';
import { useUpdateProfile } from '@/features/account/use-account';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { pickAvatar } from '@/features/auth/pick-avatar';
import { emailError, formatPhone, nameError } from '@/features/auth/rules';
import type { User } from '@/features/auth/types';
import { useMe } from '@/features/auth/use-me';
import { ApiError } from '@/lib/api-error';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';

export const PROFILE_UPDATED = 'Profile updated';

/** Loads the user, then the form (prompts/09-profile-password.md). */
export default function ProfileScreen() {
  const me = useMe();
  if (me.isPending) return <BrandLoader message="Loading your profile…" />;
  if (me.isError) return <ErrorState message={getErrorMessage(me.error)} onRetry={() => me.refetch()} />;
  return <ProfileEditor user={me.data} />;
}

type Field = 'firstName' | 'lastName' | 'email';

/**
 * Profile (approved mockup "Profile"): the sign-up "Create a Profile" layout
 * with the saved details, and the phone shown but locked. "Save changes"
 * stays off until something differs from what's saved; only the changes are
 * sent. Back just leaves. A taken email shows under the Email field.
 */
function ProfileEditor({ user }: { user: User }) {
  const [form, setForm] = useState<ProfileForm>({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    avatar: null,
  });
  const [touched, setTouched] = useState<Record<Field, boolean>>({ firstName: false, lastName: false, email: false });
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const toast = useToast();
  const save = useUpdateProfile();

  const errors: Record<Field, string | null> = {
    firstName: serverErrors.firstName ?? nameError(form.firstName, 'first name'),
    lastName: serverErrors.lastName ?? nameError(form.lastName, 'last name'),
    email: serverErrors.email ?? emailError(form.email),
  };
  const shown = (field: Field) => (touched[field] || serverErrors[field] ? errors[field] : null);
  const changes = profileChanges(user, form);
  const valid = Object.values(errors).every((error) => !error);

  const set = (field: Field) => (text: string) => {
    setForm((current) => ({ ...current, [field]: text }));
    setServerErrors((current) => ({ ...current, [field]: undefined }));
  };
  const blur = (field: Field) => () => setTouched((current) => ({ ...current, [field]: true }));

  const choosePhoto = async () => {
    const picked = await pickAvatar();
    if (!picked) return;
    if ('error' in picked) {
      setAvatarError(picked.error);
      return;
    }
    setAvatarError(null);
    setForm((current) => ({ ...current, avatar: picked.avatar }));
  };

  const onSave = async () => {
    if (!valid) {
      setTouched({ firstName: true, lastName: true, email: true });
      return;
    }
    try {
      await save.mutateAsync(changes);
      leaveAccountNotice(PROFILE_UPDATED);
      router.back();
    } catch (caught) {
      const fields = getFieldErrors(caught);
      if (caught instanceof ApiError && (fields.email || fields.firstName || fields.lastName)) {
        setServerErrors({ email: fields.email, firstName: fields.firstName, lastName: fields.lastName });
      } else {
        toast.show(getErrorMessage(caught));
      }
    }
  };

  return (
    <View className="flex-1">
      <AuthScreen
        title="Profile"
        subtitle="Update your details. Your phone number stays the same."
        footer={
          <Button
            label="Save changes"
            loadingLabel="Saving…"
            onPress={onSave}
            disabled={!hasChanges(changes) || !valid}
            testID="profile-save"
          />
        }
      >
        <AvatarPicker
          uri={form.avatar?.uri ?? user.avatarUrl ?? undefined}
          onPress={choosePhoto}
          disabled={save.isPending}
          error={avatarError}
          testID="profile-avatar"
        />

        <View className="gap-5">
          <View className="flex-row gap-3.5">
            <View className="flex-1">
              <TextField
                label="First name"
                placeholder="Enter your first name"
                value={form.firstName}
                onChangeText={set('firstName')}
                onBlur={blur('firstName')}
                error={shown('firstName')}
                autoComplete="given-name"
                textContentType="givenName"
                autoCapitalize="words"
                editable={!save.isPending}
                testID="profile-first-name"
              />
            </View>
            <View className="flex-1">
              <TextField
                label="Last name"
                placeholder="Enter your last name"
                value={form.lastName}
                onChangeText={set('lastName')}
                onBlur={blur('lastName')}
                error={shown('lastName')}
                autoComplete="family-name"
                textContentType="familyName"
                autoCapitalize="words"
                editable={!save.isPending}
                testID="profile-last-name"
              />
            </View>
          </View>
          <TextField
            label="Email"
            placeholder="Enter your email"
            value={form.email}
            onChangeText={set('email')}
            onBlur={blur('email')}
            error={shown('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            editable={!save.isPending}
            testID="profile-email"
          />
          <View className="gap-1.5">
            <TextField label="Phone number" value={formatPhone(user.phone)} locked testID="profile-phone" />
            <Text variant="caption" className="text-grey-300">
              Your phone number can’t be changed.
            </Text>
          </View>
        </View>
      </AuthScreen>
      <Toast message={toast.toast.message} tone={toast.toast.tone} testID="profile-toast" />
    </View>
  );
}
