import { NextResponse, type NextRequest } from "next/server";
import { VISITOR_COOKIE, visitorFromCookies } from "./lib/visitor";

/** Gives each browser the identity that agent/channels/eve.ts checks. */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (!visitorFromCookies(request.headers.get("cookie"))) {
    response.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/|_eve_internal/|eve/|api/|images/|.*\\..*).*)"],
};
