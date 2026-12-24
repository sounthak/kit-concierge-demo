import { defineTool } from "eve/tools";
import { z } from "zod";
import { lookupPolicy } from "../../lib/aws-policy";

export default defineTool({
  description:
    "Look up Wayfell policy or FAQ text. Use a policy topic such as returns, delivery, warranty, or refunds, or the exact FAQ question.",
  inputSchema: z.object({ topic: z.string().min(1) }),
  execute: ({ topic }) => lookupPolicy({ topic }),
});
