import { customers } from "../app/data/customers";
import { products } from "../app/data/products";
import { withTimeout } from "./catalogue-client";

/** Stand-in for the order system in AWS. */
async function fetchOrders(customerId: string) {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const customer = customers.find(({ id }) => id === customerId);
  return (customer?.orders ?? []).map(({ id, date, status, productIds }) => ({
    id,
    date,
    status,
    items: productIds.map((productId) => ({
      id: productId,
      name: products.find((product) => product.id === productId)?.name ?? productId,
    })),
  }));
}

/**
 * `undefined` means the order system did not answer. Decision: no fallback copy.
 * Order history is personal, so it stays out of the shared cache.
 */
export async function getOrders(customerId: string) {
  try {
    return await withTimeout(fetchOrders(customerId));
  } catch (error) {
    console.error(JSON.stringify({ event: "orders.failed", message: String(error) }));
    return undefined;
  }
}

/** Products the customer still has: a returned item can be recommended again. */
export function ownedProductIds(orders: Awaited<ReturnType<typeof getOrders>>): ReadonlySet<string> {
  return new Set(
    (orders ?? [])
      .filter(({ status }) => status !== "returned")
      .flatMap(({ items }) => items.map(({ id }) => id)),
  );
}
