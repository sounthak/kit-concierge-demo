import { getLiveProduct, searchCatalogue } from "./aws-catalogue";
import { personalise } from "./kit";

// Decision: this file is the boundary with the customer's AWS account. The agent
// and the pages only see "live", "stale" or "unavailable", so replacing the stub
// with a signed HTTPS call changes the two `call` arguments and nothing else.

export const TIMEOUT_MS = 1_500;
const ATTEMPTS = 2;
const MAX_STALE_MS = 15 * 60_000;
const MAX_ENTRIES = 500;

// Decision: live first, cache only as a fallback. Price and stock change all day,
// so a healthy API is always asked. This Map is per instance, which is enough for
// the demo; production would share it through Runtime Cache or Redis. It is also
// shared between shoppers, so it must never hold anything about one of them.
const lastGood = new Map<string, { value: unknown; at: number }>();

type Outcome<T> =
  | { status: "live"; value: T }
  | { status: "stale"; value: T; asOf: string }
  | { status: "unavailable" };

export async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timed out")), TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// Demo switch, like DEMO_FAILOVER: CATALOGUE_FAULT=slow or CATALOGUE_FAULT=down.
async function injectFault() {
  if (process.env.CATALOGUE_FAULT === "down") throw new Error("catalogue is down");
  if (process.env.CATALOGUE_FAULT === "slow") {
    await new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS * 2));
  }
}

async function ask<T>(key: string, call: () => Promise<T>): Promise<Outcome<T>> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const value = await withTimeout(injectFault().then(call));
      lastGood.delete(key);
      lastGood.set(key, { value, at: Date.now() });
      if (lastGood.size > MAX_ENTRIES) lastGood.delete(lastGood.keys().next().value!);
      return { status: "live", value };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "catalogue.failed", attempt, message }));
      // A bad key is our bug, not an outage: do not retry it or hide it with old data.
      if (message === "unauthorised") return { status: "unavailable" };
    }
  }
  const saved = lastGood.get(key);
  if (!saved || Date.now() - saved.at > MAX_STALE_MS) return { status: "unavailable" };
  return { status: "stale", value: saved.value as T, asOf: new Date(saved.at).toISOString() };
}

export async function findProducts(query: string, owned?: ReadonlySet<string>) {
  const outcome = await ask(`search:${query.trim().toLowerCase()}`, () =>
    searchCatalogue(query, process.env.CATALOGUE_API_KEY),
  );
  if (outcome.status === "unavailable") return outcome;
  const result = personalise(outcome.value, owned);
  if (outcome.status === "live") return { status: outcome.status, ...result };
  return {
    ...result,
    status: outcome.status,
    asOf: outcome.asOf,
    // Decision: an old price can be shown with a warning. Old stock is dropped,
    // because promising an item we do not have is the worse mistake.
    items: result.items.map((item) => {
      const { stock, ...rest } = item;
      void stock;
      return rest;
    }),
  };
}

/** Price and stock for a product page. Stale stock is dropped here too. */
export async function getPriceAndStock(id: string): Promise<{ price?: string; stock?: number }> {
  const outcome = await ask(`product:${id}`, () => getLiveProduct(id, process.env.CATALOGUE_API_KEY));
  if (outcome.status === "unavailable") return {};
  return outcome.status === "live" ? outcome.value : { price: outcome.value.price };
}
