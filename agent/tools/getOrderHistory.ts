import { defineTool } from "eve/tools";
import { z } from "zod";
import { currentCustomerOrders } from "../lib/customer";

export default defineTool({
  description:
    "Get the signed-in customer's past Wayfell orders. Use it when they mention something they bought before, or ask for recommendations based on their history. It takes no input and only ever returns the current customer's orders.",
  inputSchema: z.object({}),
  execute: (_input, ctx) => currentCustomerOrders(ctx),
});
