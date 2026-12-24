"use client";

import Image from "next/image";
import Link from "next/link";
import HeaderLinks from "../components/HeaderLinks";
import { formatPounds, getCartProduct, useCart } from "../components/CartProvider";

export default function CartPage() {
  const { items, itemCount, subtotal, isReady, removeItem, setQuantity } = useCart();

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="font-serif text-[25px] leading-none tracking-[-0.06em]">
          wayfell
        </Link>
        <HeaderLinks />
      </header>

      <section className="mx-auto max-w-[1000px] px-5 py-10 sm:px-8 sm:py-16">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#687766]">Your selection</p>
        <h1 className="mt-2 font-serif text-4xl tracking-[-0.05em] text-[#292d28]">Your basket</h1>

        {!isReady ? (
          <p role="status" className="mt-8 text-sm text-[#555a51]">Loading your basket...</p>
        ) : items.length === 0 ? (
          <div className="mt-8 border-y border-[#e1dfd7] py-8">
            <p className="text-sm text-[#555a51]">Your basket is empty.</p>
            <Link href="/#shop" className="mt-5 inline-block text-[10px] font-medium uppercase tracking-[0.15em] text-[#39483d] underline underline-offset-4">
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-10 md:grid-cols-[1fr_280px]">
            <div className="divide-y divide-[#e1dfd7] border-y border-[#e1dfd7]">
              {items.map((item) => {
                const product = getCartProduct(item.productId);
                return (
                  <article key={item.productId} className="flex gap-4 py-5">
                    <Link href={`/products/${product.id}`} className="relative size-24 shrink-0 overflow-hidden bg-[#e8e6de] sm:size-28">
                      <Image src={product.image} alt={product.alt} fill sizes="112px" className="object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-[9px] uppercase tracking-[0.15em] text-[#687766]">{product.category}</p>
                        <Link href={`/products/${product.id}`} className="mt-1 block font-serif text-lg text-[#30332e] hover:underline">
                          {product.name}
                        </Link>
                        <p className="mt-1 text-xs text-[#687766]">{product.price}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => setQuantity(item.productId, item.quantity - 1)}
                          className="grid size-8 place-items-center border border-[#dcdad2] text-lg text-[#39483d] hover:bg-[#e9e9e2]"
                        >
                          &minus;
                        </button>
                        <span aria-label={`Quantity ${item.quantity}`} className="min-w-5 text-center text-sm">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() => setQuantity(item.productId, item.quantity + 1)}
                          className="grid size-8 place-items-center border border-[#dcdad2] text-lg text-[#39483d] hover:bg-[#e9e9e2]"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="ml-2 text-[9px] uppercase tracking-[0.12em] text-[#74776f] underline underline-offset-4 hover:text-[#313b33]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <aside className="h-fit border border-[#e1dfd7] bg-white/60 p-5">
              <h2 className="font-serif text-xl text-[#30332e]">Order summary</h2>
              <div className="mt-5 flex justify-between text-xs text-[#555a51]">
                <span>Items ({itemCount})</span>
                <span>{formatPounds(subtotal)}</span>
              </div>
              <div className="mt-4 flex justify-between border-t border-[#e1dfd7] pt-4 text-sm font-medium text-[#30332e]">
                <span>Subtotal</span>
                <span>{formatPounds(subtotal)}</span>
              </div>
              <p className="mt-3 text-[10px] leading-5 text-[#74776f]">Demo checkout only. No payment will be taken.</p>
              <Link href="/checkout" className="mt-5 block bg-[#39483d] px-4 py-3 text-center text-[10px] font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#4b5c4d]">
                Continue to checkout
              </Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
