import { defineTool } from "eve/tools";
import { z } from "zod";
import { findProducts } from "../../lib/catalogue-client";

export default defineTool({
  description:
    "Search the Wayfell product catalogue. For kit searches, include activity, location, season or month, experience, and budget in the query. For a specific product or availability question, include the product name.",
  inputSchema: z.object({ query: z.string().trim().min(1) }),
  execute: ({ query }) => findProducts(query),
});
