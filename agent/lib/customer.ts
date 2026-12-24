import type { ToolContext } from "eve/tools";
import { getOrders } from "../../lib/aws-orders";

export const CUSTOMER_AUTHENTICATOR = "wayfell-account";

/**
 * Decision: the customer comes from the verified login on this turn, never from the
 * model. No tool takes a customer ID, so no prompt can ask for someone else's orders.
 */
export async function currentCustomerOrders(ctx: Pick<ToolContext, "session">) {
  const caller = ctx.session.auth.current;
  if (caller?.authenticator !== CUSTOMER_AUTHENTICATOR) return { status: "signed-out" as const };
  const orders = await getOrders(caller.principalId);
  return orders ? { status: "ok" as const, orders } : { status: "unavailable" as const };
}
