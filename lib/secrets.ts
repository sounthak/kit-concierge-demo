import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time comparison. Hashing first makes both sides the same length. */
export function sameSecret(given: string | null, expected: string | undefined) {
  if (!given || !expected) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}
