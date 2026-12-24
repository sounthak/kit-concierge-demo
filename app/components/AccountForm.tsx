"use client";

import type { ReactNode } from "react";
import { saveSessionId } from "./chat-session";

/** A plain form post, so the whole page reloads as the new identity. */
export default function AccountForm({ children }: { children: ReactNode }) {
  // eve ties a chat to whoever started it, so changing identity starts a new one.
  return (
    <form method="post" action="/api/account" onSubmit={() => saveSessionId(undefined)}>
      {children}
    </form>
  );
}
