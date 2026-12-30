import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * Field rules for sign-up and log in. They match the backend
 * (livelabs-backend-demo src/common/phone.ts and fields.ts), so the app
 * catches mistakes before a request is sent.
 */

export const COUNTRY = { code: 'NG', dialCode: '+234', flag: '🇳🇬' } as const;

export const messages = {
  phone: 'Enter a valid Nigerian phone number.',
  code: 'Enter the 6-digit code.',
  email: 'Enter a valid email address.',
  password: 'Enter your password.',
} as const;

/** Any way a Nigerian user types a number, in E.164 (`+2348031234567`), or null. */
export function toE164(input: string): string | null {
  const parsed = parsePhoneNumberFromString(input.trim(), COUNTRY.code);
  if (!parsed?.isValid() || parsed.country !== COUNTRY.code) return null;
  return parsed.number;
}

/** A stored E.164 number for display: `+2348031234567` → `+234 803 123 4567`. */
export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

/** A stored number with its middle hidden: `+2348031234567` → `+234 803 ••• 4567`. */
export function maskPhone(e164: string): string {
  const parts = formatPhone(e164).split(' ');
  if (parts.length !== 4) return formatPhone(e164);
  parts[2] = '•••';
  return parts.join(' ');
}

export function phoneError(input: string): string | null {
  return toE164(input) ? null : messages.phone;
}

export function isCompleteCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}

export function nameError(value: string, label: 'first name' | 'last name'): string | null {
  const name = value.trim();
  if (!name) return `Enter your ${label}.`;
  if (name.length > 50) return `Your ${label} can be at most 50 characters.`;
  return null;
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function emailError(value: string): string | null {
  const email = normaliseEmail(value);
  if (!email) return 'Enter your email address.';
  if (email.length > 254) return 'That email address is too long.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? null : messages.email;
}

/** Password rules, each shown with a tick as the user types. */
export const passwordRules = [
  { id: 'length', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'uppercase', label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { id: 'number', label: 'One number', test: (p: string) => /\d/.test(p) },
] as const;

export function passwordChecks(value: string) {
  const password = value.trim();
  return passwordRules.map((rule) => ({ id: rule.id, label: rule.label, met: rule.test(password) }));
}

export function passwordError(value: string): string | null {
  const password = value.trim();
  if (password.length > 128) return 'Your password can be at most 128 characters.';
  if (password.length < 8) return 'Your password needs at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Your password needs at least 1 uppercase letter.';
  if (!/\d/.test(password)) return 'Your password needs at least 1 number.';
  return null;
}
