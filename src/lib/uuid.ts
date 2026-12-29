/**
 * A random version 4 UUID, for ids the app makes itself (a message's
 * `clientId`, so a resent message is saved once). Hermes has no
 * `crypto.randomUUID`; uniqueness only has to hold for one person's messages.
 */
export function uuid(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[8 + Math.floor(Math.random() * 4)];
    else out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}
