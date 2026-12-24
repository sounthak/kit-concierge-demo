import { defineTool } from "eve/tools";
import { z } from "zod";
import { ownedProductIds } from "../../lib/aws-orders";
import { findProducts } from "../../lib/catalogue-client";
import { currentCustomerOrders } from "../lib/customer";

export default defineTool({
  description:
    "Search the Wayfell product catalogue. For kit searches, include activity, location, season or month, experience, and budget in the query. For a specific product or availability question, include the product name.",
  inputSchema: z.object({ query: z.string().trim().min(1) }),
  async execute({ query }, ctx) {
    // Decision: look up what they own here, not in a separate model step, so a
    // returning customer's kit skips it without another round trip to the model.
    const history = await currentCustomerOrders(ctx);
    return findProducts(query, history.status === "ok" ? ownedProductIds(history.orders) : undefined);
  },
});
