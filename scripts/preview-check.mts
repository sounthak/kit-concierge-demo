import { writeFile } from "node:fs/promises";
import { ask, bypassHeaders, follow, newVisitor, startChat } from "./ask.mjs";

// Checks a deployment from the outside, then measures it. Uses the real model.
//   npm run check:preview -- https://your-preview.vercel.app
// A protected preview also needs VERCEL_AUTOMATION_BYPASS_SECRET.
const target = process.argv[2];
if (!target || !URL.canParse(target)) {
  console.error("Usage: npm run check:preview -- https://your-preview.vercel.app");
  process.exit(1);
}
const base = new URL(target).origin;
const KIT = "Lake District day walk in March, beginner, £250 budget, what kit?";
const KIT_RUNS = 5;

const get = (path: string, headers: Record<string, string> = {}) =>
  fetch(base + path, {
    headers: { ...bypassHeaders, ...headers },
    redirect: "manual",
    signal: AbortSignal.timeout(20_000),
  });
const post = (path: string, body: BodyInit, headers: Record<string, string> = {}) =>
  fetch(base + path, {
    method: "POST",
    body,
    headers: { ...bypassHeaders, ...headers },
    redirect: "manual",
    signal: AbortSignal.timeout(20_000),
  });

const home = await get("/").catch((error: Error) => error);
if (home instanceof Error) {
  console.error(`Could not reach ${base}: ${home.message}`);
  process.exit(1);
}
if (home.status !== 200) {
  console.error(
    `${base} answered ${home.status}. If this is a protected preview, set VERCEL_AUTOMATION_BYPASS_SECRET ` +
      "(Vercel: Settings > Deployment Protection > Protection Bypass for Automation).",
  );
  process.exit(1);
}

type Result = { area: string; name: string; passed: boolean; detail: string };
const results: Result[] = [];

/** `run` returns a detail to show, and throws when the check fails. */
async function check(area: string, name: string, run: () => Promise<string | void>) {
  let result: Result;
  try {
    result = { area, name, passed: true, detail: (await run()) ?? "" };
  } catch (error) {
    result = { area, name, passed: false, detail: error instanceof Error ? error.message : String(error) };
  }
  results.push(result);
  console.log(`${result.passed ? "PASS" : "FAIL"}  ${name}${result.detail ? `  (${result.detail})` : ""}`);
}
function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
async function expectStatus(response: Promise<Response>, status: number) {
  const { status: actual } = await response;
  expect(actual === status, `expected ${status}, got ${actual}`);
}
// An outage answer is quick and polite, so without this it would pass as a fast kit reply.
function expectCatalogue(answer: string) {
  expect(!/(?:can['’]t|cannot|unable to) reach the catalogue/i.test(answer), "the agent could not reach the catalogue");
}
const json = { "content-type": "application/json" };

console.log(`Checking ${base}\n`);

// None of these use the model, so they can run together.
await Promise.all([
  check("Pages", "Storefront pages load", async () => {
    for (const path of ["/clothing", "/help", "/cart", "/account"]) {
      const { status } = await get(path);
      expect(status === 200, `${path} answered ${status}`);
    }
  }),
  check("Pages", "Product page shows live stock", async () => {
    const html = await (await get("/products/bothy-2p-tent")).text();
    expect(!html.includes("confirm stock right now"), "stock is unavailable: is CATALOGUE_API_KEY set for this environment?");
    expect(html.includes("Only 1 left"), "no stock on the page");
  }),
  check("Security", "Security headers are set", async () => {
    expect(home.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"), "no frame-ancestors");
    expect(home.headers.get("x-content-type-options") === "nosniff", "no nosniff");
  }),
  check("Security", "Visitor cookie is httpOnly", async () => {
    const cookie = home.headers.getSetCookie().find((value) => value.startsWith("wf_visitor="));
    expect(cookie && /httponly/i.test(cookie), "cookie missing or readable by scripts");
  }),
  check("Security", "Agent refuses a caller with no identity", () =>
    expectStatus(post("/eve/v1/session", '{"message":"hi"}', json), 401)),
  check("Security", "Refresh endpoint refuses a wrong key", () =>
    expectStatus(post("/api/aws/catalogue/changed", '{"productIds":["x"]}', { ...json, "x-api-key": "wrong" }), 401)),
  check("Security", "Sign-in from another site is refused", () =>
    expectStatus(post("/api/account", new URLSearchParams({ customer: "cust_maya" }), { origin: "https://example.com" }), 403)),
]);

let maya: string | undefined;
await check("Customers", "Maya can sign in and sees only her orders", async () => {
  const response = await post("/api/account", new URLSearchParams({ customer: "cust_maya" }), { origin: base });
  expect(response.status !== 503, "SESSION_SECRET is not set for this environment");
  maya = response.headers.getSetCookie().find((value) => value.startsWith("wf_customer="))?.split(";")[0];
  expect(maya, `sign-in answered ${response.status}`);
  const html = await (await get("/account", { cookie: maya })).text();
  expect(html.includes("WF-10482"), "her orders are missing");
  expect(!html.includes("WF-10765"), "another customer's order is on the page");
});

await check("Agent", "Alan's question: 'do you sell tents?'", async () => {
  const { answer } = await ask(base, "do you sell tents?");
  expect(/Bothy 2P Tent/i.test(answer), `answer was: ${answer.slice(0, 160)}`);
});
await check("Agent", "Alan's question: 'do you sell jackets?'", async () => {
  const { answer } = await ask(base, "do you sell jackets?");
  expect(/Alltitude Shell/i.test(answer), `answer was: ${answer.slice(0, 160)}`);
});

await check("Agent", "A reply survives a dropped connection", async () => {
  const chat = await startChat(base, KIT);
  await follow(base, chat.sessionId, chat.cookie, { stopAfter: "call.requested" }); // then hang up
  const { answer, outcome } = await follow(base, chat.sessionId, chat.cookie);
  expect(outcome === "completed" && answer, "the reply did not finish");

  const path = `/eve/v1/session/${chat.sessionId}/stream?startIndex=0&follow=false`;
  await expectStatus(get(path, { cookie: newVisitor() }), 404);
  return "and another visitor cannot read it";
});

await check("Customers", "Recommends from Maya's order history", async () => {
  expect(maya, "sign-in failed");
  const { tools, answer } = await ask(base, "What would go well with what I've bought before?", maya);
  expect(tools.includes("getOrderHistory"), "it did not look at her orders");
  expectCatalogue(answer);
  return answer.replace(/\s+/g, " ").slice(0, 90);
});

// Speed: one after another, so the runs do not slow each other down.
type Timing = { firstText: number; total: number; firstCall: number; tools: number; secondCall: number };
const costs: number[] = [];
const timings: Timing[] = [];
console.log(`\nTiming a kit reply, ${KIT_RUNS} runs`);
for (let run = 1; run <= KIT_RUNS; run++) {
  await check("Speed", `Kit reply ${run}`, async () => {
    const { steps, answer, costUsd } = await ask(base, KIT);
    expectCatalogue(answer);
    expect(answer.includes("£"), "the reply has no prices, so it is not a kit");
    const at = (name: string) => steps.filter(([step]) => step.startsWith(name)).map(([, ms]) => ms);
    const models = at("model.started");
    const callStart = at("call.started")[0];
    const callEnd = at("call.settled").at(-1);
    const [firstText] = at("first streamed output").slice(-1);
    const [total] = at("turn.settled");
    expect(models.length === 2 && callStart && callEnd && firstText && total, `unexpected steps: ${steps.map(([s]) => s).join(", ")}`);
    timings.push({
      firstText,
      total,
      firstCall: callStart - models[0],
      tools: callEnd - callStart,
      secondCall: total - models[1],
    });
    if (costUsd !== undefined) costs.push(costUsd);
    return `first text ${(firstText / 1000).toFixed(1)}s, finished ${(total / 1000).toFixed(1)}s`;
  });
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const row = (label: string, key: keyof Timing) => {
  const values = timings.map((timing) => timing[key]).sort((a, b) => a - b);
  if (!values.length) return `| ${label} | - | - |`;
  const middle = values.length / 2;
  const median = values.length % 2 ? values[Math.floor(middle)] : (values[middle - 1] + values[middle]) / 2;
  return `| ${label} | ${seconds(median)} | ${seconds(values[0])} to ${seconds(values.at(-1)!)} |`;
};
const dollars = (value: number) => `$${value.toFixed(4)}`;
const cost = costs.length
  ? `${dollars(costs.reduce((sum, value) => sum + value, 0) / costs.length)} on average, ${dollars(Math.min(...costs))} to ${dollars(Math.max(...costs))} (${costs.length} replies, model cost only)`
  : "not reported";
const passed = results.filter((result) => result.passed).length;
const cell = (value: string) => value.replace(/\s+/g, " ").replace(/\|/g, "\\|");
const report = `# Preview check

${base}
${new Date().toISOString()}

**${passed} of ${results.length} checks passed**

## Speed of a kit reply (${timings.length} runs)

| Step | Median | Range |
|---|---|---|
${[
  row("First text on screen", "firstText"),
  row("Whole reply", "total"),
  row("First model call (decides to search)", "firstCall"),
  row("Catalogue search (300ms is simulated)", "tools"),
  row("Second model call (writes the answer)", "secondCall"),
].join("\n")}

Cost of a kit reply: ${cost}

## Checks

| Area | Check | Result | Detail |
|---|---|---|---|
${results.map((r) => `| ${r.area} | ${cell(r.name)} | ${r.passed ? "PASS" : "FAIL"} | ${cell(r.detail)} |`).join("\n")}
`;
await writeFile("preview-report.md", report);
console.log(`\n${report.slice(report.indexOf("## Speed"), report.indexOf("## Checks"))}`);
console.log(`${passed} of ${results.length} checks passed. Full report: preview-report.md`);
process.exitCode = passed === results.length ? 0 : 1;
