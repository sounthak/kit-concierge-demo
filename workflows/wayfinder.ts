import { WorkflowAgent, type ModelCallStreamPart } from "@ai-sdk/workflow";
import { convertToModelMessages, tool, isStepCount, type UIMessage } from "ai";
import { z } from "zod";
import { getWritable } from "workflow";
import { searchCatalogue } from "../lib/aws-catalogue";
import { getDeliveryEstimate } from "../lib/aws-delivery";
import { lookupPolicy } from "../lib/aws-policy";

const SYSTEM = `You are Wayfinder for Wayfell, a UK outdoor shop.
For a kit recommendation, first make sure the conversation includes all four details: activity, where and when, experience level, and budget. Treat clearly stated answers anywhere in the conversation as supplied. If any are missing, ask one short question about one missing detail, then wait for the answer. Do not call searchCatalogue, name products, give prices, or offer kit suggestions until all four details are known. Ask at most four intake questions total, one detail per question; if any detail is still missing after four questions, say what is missing and wait.
This intake rule does not apply to delivery, returns, policy/FAQ, order, specific-product, or product-availability questions. Handle those directly using the relevant instructions below. If a shopper also asks for a kit recommendation, answer the exception first and collect any missing kit details before recommending.
Once all four kit details are known, call searchCatalogue before recommending products. For a kit search, include the activity, location, season or month, experience level, and budget in the query. Only recommend items returned by that tool, include each item's price, and clearly say if an item's stock is 0. Treat the budget as the total for the suggested kit; keep the combined prices within it, and suggest fewer items if needed.
When budgetLimited is true, explain that the results are filtered to fit the budget and never claim unreturned items are unavailable. If no items remain, ask whether the shopper wants to adjust the budget. If there are no matches without a budget limit, say so and ask whether the shopper would like to broaden the search.
If the user asks about a specific product, address that product first, then suggest relevant alternatives. Include exact product names so the chat can link to each item.
For a kit recommendation, suggest 3 to 5 items when they fit the total budget, and fewer if necessary. Give each a one-line reason grounded in its returned description or note; do not infer product specifications.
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
          "Search the Wayfell product catalogue. For kit searches, include activity, location, season or month, experience, and budget in the query. For a specific product or availability question, include the product name.",
        inputSchema: z.object({ query: z.string().trim().min(1) }),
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
