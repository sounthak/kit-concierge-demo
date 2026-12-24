import { readCookie } from "./cookies";

export const VISITOR_COOKIE = "wf_visitor";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function visitorFromCookies(header: string | null) {
  const value = readCookie(header, VISITOR_COOKIE);
  return value && uuid.test(value) ? value : undefined;
}
