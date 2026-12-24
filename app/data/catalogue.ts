import { cacheLife, cacheTag } from "next/cache";
import { products } from "./products";

// Decision: cache what rarely changes (names, photos, descriptions) and keep price
// and stock out of it: the product page streams those live. Listing pages do show
// the cached price, so AWS calls /api/aws/catalogue/changed to refresh these tags.
// "hours" is only the safety net for a missed call.
export const PRODUCTS_TAG = "products";
export const productTag = (id: string) => `product:${id}`;

export async function getProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag(PRODUCTS_TAG);
  return products;
}

export async function getProduct(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(productTag(id));
  return products.find((product) => product.id === id);
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(PRODUCTS_TAG);
  return [...new Set(products.map(({ category }) => category))];
}
