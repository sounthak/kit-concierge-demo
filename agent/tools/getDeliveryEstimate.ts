import { defineTool } from "eve/tools";
import { z } from "zod";
import { getDeliveryEstimate } from "../../lib/aws-delivery";

export default defineTool({
  description: "Get the Wayfell delivery estimate for a UK postcode.",
  inputSchema: z.object({ postcode: z.string().min(1) }),
  execute: ({ postcode }) => getDeliveryEstimate({ postcode }),
});
