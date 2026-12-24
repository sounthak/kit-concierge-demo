import { createHmac } from "node:crypto";
import { readCookie } from "./cookies";
import { sameSecret } from "./secrets";

// Decision: a small signed cookie stands in for the retailer's login. In production
// their identity provider (Cognito, Auth0, Okta...) issues the token, and only
// `customerFromCookies` changes. Pages and the agent both trust just this function.
export const CUSTOMER_COOKIE = "wf_customer";
export const SESSION_SECONDS = 8 * 60 * 60;

// Fail closed: without a real secret nobody can sign in, and no cookie is valid.
function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return undefined;
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function createCustomerSession(customerId: string, now = Date.now()) {
  const payload = `${customerId}.${now + SESSION_SECONDS * 1_000}`;
  const signature = sign(payload);
  return signature && `${payload}.${signature}`;
}

export function customerFromCookies(header: string | null, now = Date.now()) {
  const [id, expires, signature, extra] = readCookie(header, CUSTOMER_COOKIE)?.split(".") ?? [];
  if (!id || !expires || !signature || extra !== undefined) return undefined;
  if (!sameSecret(signature, sign(`${id}.${expires}`))) return undefined;
  return Number(expires) > now ? id : undefined;
}
