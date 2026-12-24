"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";

export default function ProductPurchaseActions({
  productId,
  productName,
  disabled = false,
}: {
  productId: string;
  productName: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const { addItem, buyNow, isReady } = useCart();
  const [added, setAdded] = useState(false);

  function handleAddToBasket() {
    addItem(productId);
    setAdded(true);
  }

  function handleBuyNow() {
    buyNow(productId);
    router.push("/checkout");
  }

  return (
    <div className="mt-8 space-y-3">
      <button
        type="button"
        disabled={!isReady || disabled}
        onClick={handleAddToBasket}
        className="w-full border border-[#39483d] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.16em] text-[#39483d] transition-colors hover:bg-[#e9e9e2] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Add to basket
      </button>
      {added && (
        <p role="status" className="text-center text-xs text-[#52644f]">
          {productName} added to your basket.
        </p>
      )}
      <button
        type="button"
        disabled={!isReady || disabled}
        onClick={handleBuyNow}
        className="w-full bg-[#39483d] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#4b5c4d] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Buy now
      </button>
      <p className="text-center text-[10px] text-[#687766]">
        Demo checkout — no payment will be taken.
      </p>
    </div>
  );
}
