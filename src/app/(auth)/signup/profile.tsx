import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { AvatarPicker } from "@/components/ui/AvatarPicker";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/components/AuthScreen";
import { pickAvatar } from "@/features/auth/pick-avatar";
import {
  emailError,
  nameError,
  normaliseEmail,
  passwordError,
} from "@/features/auth/rules";
import { useSignupDraft } from "@/features/auth/signup-draft";

type Field = "firstName" | "lastName" | "email" | "password";

/**
 * Sign-up step 2 of 3 (Figma "Create a Profile"). The photo is optional.
 * Each field is checked once the user leaves it, then live as they type.
 * Server messages saved in the draft (e.g. a taken email) show under the field.
 */
export default function SignupProfile() {
  const { draft, update } = useSignupDraft();
  const [values, setValues] = useState({
    firstName: draft.firstName,
    lastName: draft.lastName,
    email: draft.email,
    password: draft.password,
  });
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    firstName: false,
    lastName: false,
    email: Boolean(draft.emailError),
    password: false,
  });
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState<string | null>(draft.emailError);

  // This screen stays mounted under the goal step, so a taken email from
  // register arrives here through the draft, not on first render.
  useEffect(() => {
    if (draft.emailError) {
      setEmailTaken(draft.emailError);
      setTouched((current) => ({ ...current, email: true }));
    }
  }, [draft.emailError]);

  if (!draft.signupToken) return <Redirect href="/signup/phone" />;

  const errors: Record<Field, string | null> = {
    firstName: nameError(values.firstName, "first name"),
    lastName: nameError(values.lastName, "last name"),
    email: emailTaken ?? emailError(values.email),
    password: passwordError(values.password),
  };
  const shown = (field: Field) => (touched[field] ? errors[field] : null);
  const valid = Object.values(errors).every((error) => !error);

  const set = (field: Field) => (text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    if (field === "email") {
      setEmailTaken(null);
      if (draft.emailError) update({ emailError: null });
    }
  };
  const blur = (field: Field) => () =>
    setTouched((current) => ({ ...current, [field]: true }));

  const choosePhoto = async () => {
    const picked = await pickAvatar();
    if (!picked) return;
    if ("error" in picked) {
      setAvatarError(picked.error);
      return;
    }
    setAvatarError(null);
    update({ avatar: picked.avatar });
  };

  const onContinue = () => {
    if (!valid) {
      setTouched({
        firstName: true,
        lastName: true,
        email: true,
        password: true,
      });
      return;
    }
    update({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: normaliseEmail(values.email),
      password: values.password.trim(),
      emailError: null,
    });
    router.push("/signup/goal");
  };

  return (
    <AuthScreen
      step={2}
      title="Create a Profile"
      subtitle="Let’s begin with the essentials. Fill in your basic details to get started"
      footer={
        <Button
          label="Continue"
          onPress={onContinue}
          disabled={!valid}
          testID="profile-continue"
        />
      }
    >
      <AvatarPicker
        uri={draft.avatar?.uri}
        onPress={choosePhoto}
        error={avatarError}
        testID="profile-avatar"
      />

      <View className="gap-5">
        <View className="flex-row gap-3.5">
          <View className="flex-1">
            <TextField
              label="First name"
              placeholder="Enter your first name"
              value={values.firstName}
              onChangeText={set("firstName")}
              onBlur={blur("firstName")}
              error={shown("firstName")}
              autoComplete="given-name"
              textContentType="givenName"
              autoCapitalize="words"
              testID="profile-first-name"
            />
          </View>
          <View className="flex-1">
            <TextField
              label="Last name"
              placeholder="Enter your last name"
              value={values.lastName}
              onChangeText={set("lastName")}
              onBlur={blur("lastName")}
              error={shown("lastName")}
              autoComplete="family-name"
              textContentType="familyName"
              autoCapitalize="words"
              testID="profile-last-name"
            />
          </View>
        </View>
        <TextField
          label="Email"
          placeholder="Enter your email"
          value={values.email}
          onChangeText={set("email")}
          onBlur={blur("email")}
          error={shown("email")}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          testID="profile-email"
        />
        <TextField
          label="Password"
          variant="password"
          hint="8+ characters"
          placeholder="••••••••"
          value={values.password}
          onChangeText={(text) => {
            set("password")(text);
            // Live rules once the password is long enough to judge.
            if (text.trim().length >= 8) blur("password")();
          }}
          onBlur={blur("password")}
          error={shown("password")}
          autoComplete="new-password"
          textContentType="newPassword"
          testID="profile-password"
        />
      </View>
    </AuthScreen>
  );
}
