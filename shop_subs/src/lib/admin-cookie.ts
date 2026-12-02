import { createHmac, timingSafeEqual } from "node:crypto";

// The is_admin cookie holds an HMAC signature of the user's access token,
// made with a secret only this server knows. Editing the cookie by hand (or
// copying it next to a different token) produces a signature that does not
// match, so the user is treated as a non-admin. The backend still enforces
// permissions on every request; this only decides what the app shows.

export const ADMIN_COOKIE = "is_admin";

function getSecret(): string | null {
  const secret = process.env.ADMIN_COOKIE_SECRET;
  if (!secret || secret.length < 32) {
    console.error(
      "ADMIN_COOKIE_SECRET is missing or shorter than 32 characters; admin links are disabled.",
    );
    return null;
  }
  return secret;
}

export function signAdmin(accessToken: string): string | null {
  const secret = getSecret();
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`admin:${accessToken}`)
    .digest("base64url");
}

export function isAdminCookieValid(
  accessToken: string | undefined,
  cookieValue: string | undefined,
): boolean {
  if (!accessToken || !cookieValue) return false;
  const expected = signAdmin(accessToken);
  if (!expected) return false;
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
