import { searchCatalogue, type CatalogueItem } from "./aws-catalogue";

// Decision: this file is the boundary with the customer's AWS account. The agent
// only sees the three outcomes below, so replacing the stub with a signed HTTPS
// call changes `callCatalogue` and nothing else.

type SearchResult = Awaited<ReturnType<typeof searchCatalogue>>;
type StaleResult = Omit<SearchResult, "items"> & { items: Omit<CatalogueItem, "stock">[] };

export type CatalogueResponse =
  | ({ status: "live" } & SearchResult)
  | ({ status: "stale"; asOf: string } & StaleResult)
  | { status: "unavailable" };

export const TIMEOUT_MS = 1_500;
const ATTEMPTS = 2;
const MAX_STALE_MS = 15 * 60_000;
const MAX_ENTRIES = 500;

// Decision: live first, cache only as a fallback. Price and stock change all day,
// so a healthy API is always asked. This Map is per instance, which is enough for
// the demo; production would share it through Runtime Cache or Redis.
const lastGood = new Map<string, { result: SearchResult; at: number }>();

async function callCatalogue(query: string): Promise<SearchResult> {
  // Demo switch, like DEMO_FAILOVER: CATALOGUE_FAULT=slow or CATALOGUE_FAULT=down.
  if (process.env.CATALOGUE_FAULT === "down") throw new Error("catalogue is down");
  if (process.env.CATALOGUE_FAULT === "slow") {
    await new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS * 2));
  }
  return searchCatalogue(query, process.env.CATALOGUE_API_KEY);
}

async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("catalogue timed out")), TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function findProducts(query: string): Promise<CatalogueResponse> {
  const key = query.trim().toLowerCase();

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const result = await withTimeout(callCatalogue(query));
      lastGood.delete(key);
      lastGood.set(key, { result, at: Date.now() });
      if (lastGood.size > MAX_ENTRIES) lastGood.delete(lastGood.keys().next().value!);
      return { status: "live", ...result };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({ event: "catalogue.failed", attempt, message }));
      // A bad key is our bug, not an outage: do not retry it or hide it with old data.
      if (message === "unauthorised") return { status: "unavailable" };
    }
  }

  const saved = lastGood.get(key);
  if (!saved || Date.now() - saved.at > MAX_STALE_MS) return { status: "unavailable" };
  return {
    ...saved.result,
    status: "stale",
    asOf: new Date(saved.at).toISOString(),
    // Decision: an old price can be shown with a warning. Old stock is dropped,
    // because promising an item we do not have is the worse mistake.
    items: saved.result.items.map((item) => {
      const { stock, ...rest } = item;
      void stock;
      return rest;
    }),
  };
}
