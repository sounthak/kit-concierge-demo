import { connection } from "next/server";
import { getPriceAndStock } from "../../lib/catalogue-client";
import ProductPurchaseActions from "./ProductPurchaseActions";

/** Streams today's price and stock into the static product page. */
export default async function LivePrice({
  id,
  name,
  cachedPrice,
}: {
  id: string;
  name: string;
  cachedPrice: string;
}) {
  await connection(); // Per request: never part of the prerendered page.
  const { price, stock } = await getPriceAndStock(id);
  return <PriceAndActions id={id} name={name} price={price ?? cachedPrice} stock={stock} />;
}

export function PriceAndActions({
  id,
  name,
  price,
  stock,
  checking = false,
}: {
  id: string;
  name: string;
  price?: string;
  stock?: number;
  checking?: boolean;
}) {
  // Decision: if AWS is slow or down, shoppers can still buy at the last known
  // price; checkout has to confirm both. Only a confirmed zero blocks the button.
  const availability = checking
    ? "Checking price and stock..."
    : stock === undefined
      ? "We can't confirm stock right now. We'll check at checkout."
      : stock === 0
        ? "Out of stock"
        : stock <= 3
          ? `Only ${stock} left`
          : "In stock";

  return (
    <>
      <div className="mt-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">Price</p>
        <p className="mt-1 min-h-8 text-2xl text-[#30332e]">{price}</p>
        <p role="status" className="mt-1 text-xs text-[#687766]">{availability}</p>
      </div>
      <ProductPurchaseActions productId={id} productName={name} disabled={checking || stock === 0} />
    </>
  );
}
