import { streamText, UIMessage, convertToModelMessages, createUIMessageStreamResponse, toUIMessageStream, tool, isStepCount } from 'ai';
import { z } from 'zod';
import { searchCatalogue } from '../../../lib/aws-catalogue';

const SYSTEM =`You are Wayfinder for Wayfell, a UK outdoor shop.
Ask one short question at a time, max 4: activity, where and when, experience, budget.
Before recommending products, call searchCatalogue. Only recommend items returned by that tool, include each item's price, and clearly say if an item's stock is 0.
If the user asks about a specific product, address that product first, then suggest relevant alternatives. Include exact product names so the chat can link to each item.
Then suggest 3 to 5 items, each with a one-line reason.
Don't invent products or prices. Stay on outdoor gear. Be brief.`;

export async function POST(req: Request) {
    const {messages}:{messages:UIMessage[]} = await req.json();
    const result = streamText({
        model:'anthropic/claude-sonnet-5.5',
        system: SYSTEM,
        messages: await convertToModelMessages(messages),
        tools: {
            searchCatalogue: tool({
                description: 'Search the Wayfell product catalogue for relevant outdoor gear.',
                inputSchema: z.object({query: z.string()}),
                execute: async ({query}) => searchCatalogue(query, process.env.CATALOGUE_API_KEY),
            }),
        },
        stopWhen: isStepCount(5),
    });
    return createUIMessageStreamResponse({
        stream: toUIMessageStream({stream: result.stream}),
    })
}