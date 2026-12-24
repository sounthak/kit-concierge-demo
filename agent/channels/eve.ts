import { localDev, vercelOidc, type AuthFn } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";
import { visitorFromCookies } from "../../lib/visitor";

// Decision: anonymous, but not shared. With none() every visitor is the same
// principal, so anyone holding a session ID could read that chat. The random,
// httpOnly cookie from proxy.ts gives each browser its own identity, and eve only
// lets a session's creator read or continue it. A real login would replace this.
const visitor: AuthFn<Request> = (request) => {
  const id = visitorFromCookies(request.headers.get("cookie"));
  if (!id) return null;
  return {
    authenticator: "wayfell-visitor",
    principalId: id,
    principalType: "user",
    attributes: {},
  };
};

export default eveChannel({ auth: [visitor, vercelOidc(), localDev()] });
