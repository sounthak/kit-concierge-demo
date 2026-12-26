import { randomUUID } from "node:crypto";

type Fact = { type: string; data: Record<string, unknown> };
type Line = { facts?: Fact[]; progress?: { type?: string } };

const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

/** Lets scripts through Vercel Authentication on a preview. Empty elsewhere. */
export const bypassHeaders: Record<string, string> = bypass
  ? { "x-vercel-protection-bypass": bypass }
  : {};

export const newVisitor = () => `wf_visitor=${randomUUID()}`;

/** Follows a reply from its first event, and times each step from `started`. */
export async function follow(
  base: string,
  sessionId: string,
  cookie: string,
  { started = performance.now(), stopAfter }: { started?: number; stopAfter?: string } = {},
) {
  const since = () => Math.round(performance.now() - started);
  const abort = new AbortController();
  const stream = await fetch(`${base}/eve/v1/session/${sessionId}/stream?startIndex=0`, {
    headers: { cookie, ...bypassHeaders },
    signal: AbortSignal.any([abort.signal, AbortSignal.timeout(60_000)]),
  });
  if (!stream.ok || !stream.body) throw new Error(`stream: ${stream.status}`);

  const steps: [name: string, ms: number][] = [];
  const text: string[] = [];
  const tools: string[] = [];
  let costUsd: number | undefined; // stays undefined when the Gateway reports no cost
  let buffer = "";
  let streaming = false;
  const decoder = new TextDecoder();
  const reader = stream.body.getReader();
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      if (!raw.trim()) continue;
      const line = JSON.parse(raw) as Line;
      if (line.progress?.type === "content.delta" && !streaming) {
        streaming = true;
        steps.push(["first streamed output", since()]);
      }
      for (const { type, data } of line.facts ?? []) {
        if (/^(model\.(started|settled)|call\.(started|settled)|turn\.settled)$/.test(type)) {
          steps.push([data.outcome ? `${type} (${data.outcome})` : type, since()]);
        }
        if (type === "call.requested") tools.push((data.capability as { name: string }).name);
        if (type === "usage.recorded") {
          const spent = (data.usage as { costUsd?: number } | undefined)?.costUsd;
          if (spent !== undefined) costUsd = (costUsd ?? 0) + spent;
        }
        if (type === "content.completed" && data.kind === "text") text.push(String(data.value));
        if (type === "turn.settled" || type === stopAfter) {
          abort.abort();
          return { steps, tools, costUsd, answer: text.join("\n"), outcome: data.outcome };
        }
      }
    }
  }
  throw new Error("the stream ended before the turn settled");
}

export async function startChat(base: string, message: string, cookie = newVisitor()) {
  const response = await fetch(`${base}/eve/v1/session`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie, ...bypassHeaders },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) throw new Error(`could not start a chat: ${response.status}`);
  return { sessionId: ((await response.json()) as { sessionId: string }).sessionId, cookie };
}

/** Asks one question in a new conversation and waits for the whole reply. */
export async function ask(base: string, message: string, cookie?: string) {
  const started = performance.now();
  const chat = await startChat(base, message, cookie);
  const accepted = Math.round(performance.now() - started);
  const reply = await follow(base, chat.sessionId, chat.cookie, { started });
  return { ...chat, ...reply, steps: [["session accepted", accepted], ...reply.steps] as typeof reply.steps };
}
