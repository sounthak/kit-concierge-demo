import { cacheLife, cacheTag } from "next/cache";
import { products } from "./products";

export async function getProducts() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return products;
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return [...new Set(products.map(({ category }) => category))];
}
