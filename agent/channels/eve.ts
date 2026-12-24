import { localDev, vercelOidc, type AuthFn } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";
import { customerFromCookies } from "../../lib/customer-session";
import { visitorFromCookies } from "../../lib/visitor";
import { CUSTOMER_AUTHENTICATOR } from "../lib/customer";

const customer: AuthFn<Request> = (request) => {
  const id = customerFromCookies(request.headers.get("cookie"));
  if (!id) return null;
  return {
    authenticator: CUSTOMER_AUTHENTICATOR,
    principalId: id,
    principalType: "user",
    attributes: {},
  };
};

// Decision: anonymous, but not shared. With none() every visitor is the same
// principal, so anyone holding a session ID could read that chat. The random,
// httpOnly cookie from proxy.ts gives each browser its own identity, and eve only
// lets a session's creator read or continue it. Signing in or out therefore starts
// a new chat, which also keeps a customer's chat private on a shared computer.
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

export default eveChannel({ auth: [customer, visitor, vercelOidc(), localDev()] });
