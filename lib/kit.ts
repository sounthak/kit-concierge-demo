import { priceInPounds, type CatalogueItem, type searchCatalogue } from "./aws-catalogue";

const MAX_RESULTS = 8;
const MAX_KIT_ITEMS = 5;

type SearchResult = Awaited<ReturnType<typeof searchCatalogue>>;

// Decision: choose the kit and add it up in code. The model used to do this in its
// second call, where most of a kit reply's time goes, and it could get it wrong.
// Greedy in rank order: cheap, predictable, and easy to explain. It is not an
// optimal knapsack.
function buildKit(ranked: CatalogueItem[], budget: number, owned: ReadonlySet<string>) {
  const items: CatalogueItem[] = [];
  let total = 0;
  for (const item of ranked) {
    const price = priceInPounds(item.price);
    if (owned.has(item.id) || item.stock === 0 || total + price > budget) continue;
    items.push(item);
    total += price;
    if (items.length === MAX_KIT_ITEMS) break;
  }
  return { itemIds: items.map(({ id }) => id), total: `£${total}`, remaining: `£${budget - total}` };
}

/**
 * Turns a shared catalogue result into one shopper's answer. Decision: runs after
 * the cache, so what one customer owns can never end up in another's results.
 */
export function personalise(
  { items: candidates, wantsKit, ...rest }: SearchResult,
  owned: ReadonlySet<string> = new Set(),
) {
  const suggestedKit = wantsKit && rest.budget !== undefined
    ? buildKit(candidates, rest.budget, owned)
    : undefined;
  // Kit items go first so the cap can never cut one of them.
  const inKit = (item: CatalogueItem) => suggestedKit?.itemIds.includes(item.id) ?? false;
  const items = [...candidates.filter(inKit), ...candidates.filter((item) => !inKit(item))]
    .slice(0, MAX_RESULTS)
    .map((item) => (owned.has(item.id) ? { ...item, alreadyOwned: true } : item));
  return { ...rest, items, ...(suggestedKit ? { suggestedKit } : {}) };
}
