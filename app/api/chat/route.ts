import { streamText, UIMessage, convertToModelMessages, createUIMessageStreamResponse, toUIMessageStream} from 'ai';

const SYSTEM =`You are the kit planning concierge for a UK outdoor shop.
Ask one short question at a time, max 4: activity, where and when, experience, budget.
Then suggest 3 to 5 items, each with a one-line reason.
Don't invent products or prices yet. Stay on outdoor gear. Be brief.`;

export async function POST(req: Request) {
    const {messages}:{messages:UIMessage[]} = await req.json();
    const result = streamText({
        model:'anthropic/claude-sonnet-5.5',
        system: SYSTEM,
        messages: await convertToModelMessages(messages),
    });
    return createUIMessageStreamResponse({
        stream: toUIMessageStream({stream: result.stream}),
    })
}