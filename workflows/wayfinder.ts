import { WorkflowAgent, type ModelCallStreamPart } from "@ai-sdk/workflow";
import { convertToModelMessages, tool, isStepCount, type UIMessage } from "ai";
import { z } from "zod";
import { getWritable } from "workflow";
import { searchCatalogue } from "../lib/aws-catalogue";
import { getDeliveryEstimate } from "../lib/aws-delivery";
import { lookupPolicy } from "../lib/aws-policy";

const SYSTEM = `You are Wayfinder for Wayfell, a UK outdoor shop.
Ask one short question at a time, max 4: activity, where and when, experience, budget.
Before recommending products, call searchCatalogue. Only recommend items returned by that tool, include each item's price, and clearly say if an item's stock is 0.
If the user asks about a specific product, address that product first, then suggest relevant alternatives. Include exact product names so the chat can link to each item.
Then suggest 3 to 5 items, each with a one-line reason.
For delivery timing or postcode-specific questions, use getDeliveryEstimate; ask for the postcode if needed. For delivery, returns, warranty, refunds, or FAQ questions, use lookupPolicy. Never guess or add information that the tools did not return. If no matching policy or FAQ is found, say so and refer the customer to Wayfell Customer Service.
For order tracking, account, or payment questions, do not guess; refer the customer to Wayfell Customer Service at help@wayfell.example.
Don't invent products or prices. Stay on outdoor gear. Be brief.`;

// Decision: Put tool work in "use step" functions so Workflow can persist and replay each call.
async function searchCatalogueStep(query: string) {
  "use step";
  return searchCatalogue(query, process.env.CATALOGUE_API_KEY);
}

async function getDeliveryEstimateStep(postcode: string) {
  "use step";
  return getDeliveryEstimate({ postcode });
}

async function lookupPolicyStep(topic: string) {
  "use step";
  return lookupPolicy({ topic });
}

export async function wayfinder(messages: UIMessage[]) {
  "use workflow";

  // Decision: Keep this switch to exercise provider failover without changing the normal model.
  const model =
    process.env.DEMO_FAILOVER === "1"
      ? "anthropic/claude-unavailable-demo"
      : "anthropic/claude-sonnet-5.5";

  const agent = new WorkflowAgent({
    model,
    providerOptions: {
      gateway: {
        // Decision: Prefer Bedrock, then Anthropic, with Gemini as the final model fallback.
        order: ["bedrock", "anthropic"],
        models: ["google/gemini-3.1-pro-preview"],
      },
    },
    instructions: SYSTEM,
    tools: {
      searchCatalogue: tool({
        description:
          "Search the Wayfell product catalogue for relevant outdoor gear.",
        inputSchema: z.object({ query: z.string() }),
        execute: async ({ query }) => searchCatalogueStep(query),
      }),
      getDeliveryEstimate: tool({
        description: "Get the Wayfell delivery estimate for a UK postcode.",
        inputSchema: z.object({ postcode: z.string().min(1) }),
        execute: async ({ postcode }) => getDeliveryEstimateStep(postcode),
      }),
      lookupPolicy: tool({
        description:
          "Look up Wayfell policy or FAQ text. Use a policy topic such as returns, delivery, warranty, or refunds, or the exact FAQ question.",
        inputSchema: z.object({ topic: z.string().min(1) }),
        execute: async ({ topic }) => lookupPolicyStep(topic),
      }),
    },
    onStepEnd: ({ providerMetadata }) => {
      console.log(JSON.stringify(providerMetadata?.gateway, null, 2));
    },
  });

  await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
    // Decision: Bound each run to five model/tool steps.
    stopWhen: isStepCount(5),
  });
}

export { wayfinder as Wayfinder };
