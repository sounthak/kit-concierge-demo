import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow";
import { createUIMessageStreamResponse, type UIMessage } from "ai";
import { start } from "workflow/api";
import { Wayfinder } from "@/workflows/wayfinder";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  // Decision: Start a durable workflow run and stream its output back to the chat client.
  const run = await start(Wayfinder, [messages]);

  return createUIMessageStreamResponse({
    stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
    headers: {
      "x-workflow-run-id": run.runId,
    },
  });
}