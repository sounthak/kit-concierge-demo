// Only the eve session ID lives in the browser. It is not a credential: eve also
// checks the visitor cookie that created the session (agent/channels/eve.ts).
const KEY = "wayfinder.session";
const listeners = new Set<() => void>();

export function readSessionId() {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined; // Storage can be blocked; the chat still works for this page.
  }
}

export function saveSessionId(sessionId: string | undefined) {
  if (sessionId === readSessionId()) return;
  try {
    if (sessionId) localStorage.setItem(KEY, sessionId);
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeSessionId(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
