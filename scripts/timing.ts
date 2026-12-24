import { randomUUID } from "node:crypto";

// Where does a reply spend its time? Reads eve's own event timestamps.
//   npm run timing -- https://your-preview.vercel.app
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const question = process.argv[3] ?? "Lake District day walk in March, beginner, £250 budget, what kit?";
const RUNS = 3;

type Fact = { type: string; data: Record<string, unknown> };
type Line = { at?: string | number; facts?: Fact[]; progress?: { type?: string } };

const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

async function run() {
  // Its own visitor identity, the same way a browser gets one.
  const headers = {
    "content-type": "application/json",
    cookie: `wf_visitor=${randomUUID()}`,
    ...(bypass ? { "x-vercel-protection-bypass": bypass } : {}),
  };
  const started = performance.now();
  const since = () => Math.round(performance.now() - started);
  const created = await fetch(`${base}/eve/v1/session`, {
    method: "POST",
    headers,
    body: JSON.stringify({ message: question }),
  });
  if (!created.ok) throw new Error(`${created.status} ${await created.text()}`);
  const { sessionId } = (await created.json()) as { sessionId: string };
  const steps: [string, number][] = [["session accepted", since()]];

  const abort = new AbortController();
  const stream = await fetch(`${base}/eve/v1/session/${sessionId}/stream?startIndex=0`, {
    headers,
    signal: abort.signal,
  });
  if (!stream.ok || !stream.body) throw new Error(`stream: ${stream.status}`);

  let buffer = "";
  let firstText = true;
  const decoder = new TextDecoder();
  const reader = stream.body.getReader();
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    buffer += decoder.decode(chunk.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      if (!raw.trim()) continue;
      const line = JSON.parse(raw) as Line;
      if (line.progress?.type === "content.delta" && firstText) {
        firstText = false;
        steps.push(["first streamed output", since()]);
      }
      for (const { type, data } of line.facts ?? []) {
        if (/^(model\.(started|settled)|call\.(started|settled)|turn\.settled)$/.test(type)) {
          steps.push([data.outcome ? `${type} (${data.outcome})` : type, since()]);
        }
        if (type === "turn.settled") {
          abort.abort();
          return steps;
        }
      }
    }
  }
  throw new Error("the stream ended before the turn settled");
}

for (let i = 1; i <= RUNS; i++) {
  console.log(`\nrun ${i}`);
  let previous = 0;
  for (const [name, ms] of await run()) {
    console.log(`${String(ms).padStart(6)} ms  +${String(ms - previous).padEnd(6)} ${name}`);
    previous = ms;
  }
}
