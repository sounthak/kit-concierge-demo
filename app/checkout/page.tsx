"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import HeaderLinks from "../components/HeaderLinks";
import { formatPounds, getCartProduct, useCart } from "../components/CartProvider";

export default function CheckoutPage() {
  const { items, subtotal, isReady, clearCart } = useCart();
  const [orderComplete, setOrderComplete] = useState(false);
  const [customerName, setCustomerName] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("fullName");
    if (typeof name !== "string" || !name.trim()) {
      event.currentTarget.reportValidity();
      return;
    }

    setCustomerName(name.trim());
    clearCart();
    setOrderComplete(true);
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="font-serif text-[25px] leading-none tracking-[-0.06em]">
          wayfell
        </Link>
        <HeaderLinks />
      </header>

      <section className="mx-auto max-w-[1000px] px-5 py-10 sm:px-8 sm:py-16">
        {orderComplete ? (
          <div className="mx-auto max-w-xl border-y border-[#e1dfd7] py-10 text-center">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#687766]">Demo order confirmed</p>
            <h1 className="mt-3 font-serif text-4xl tracking-[-0.05em] text-[#292d28]">Thank you, {customerName}.</h1>
            <p className="mt-4 text-sm leading-6 text-[#555a51]">
              This is a demo checkout. No payment was taken and no order was submitted.
            </p>
            <Link href="/#shop" className="mt-7 inline-block bg-[#39483d] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.15em] text-white hover:bg-[#4b5c4d]">
              Continue shopping
            </Link>
          </div>
        ) : !isReady ? (
          <p role="status" className="text-sm text-[#555a51]">Loading your basket...</p>
        ) : items.length === 0 ? (
          <div className="border-y border-[#e1dfd7] py-8">
            <h1 className="font-serif text-3xl text-[#292d28]">Your basket is empty.</h1>
            <Link href="/#shop" className="mt-5 inline-block text-[10px] font-medium uppercase tracking-[0.15em] text-[#39483d] underline underline-offset-4">
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#687766]">Almost there</p>
            <h1 className="mt-2 font-serif text-4xl tracking-[-0.05em] text-[#292d28]">Checkout</h1>
            <p className="mt-3 border border-[#dcdad2] bg-white/60 px-4 py-3 text-xs leading-5 text-[#555a51]">
              Demo checkout only. This form does not take payment or submit an order.
            </p>

            <div className="mt-8 grid gap-10 md:grid-cols-[1fr_300px]">
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="font-serif text-2xl text-[#30332e]">Delivery details</h2>
                <label className="block text-xs text-[#555a51]">
                  Full name
                  <input name="fullName" autoComplete="name" required className="mt-2 w-full border border-[#dcdad2] bg-white px-3 py-3 text-sm text-[#30332e] outline-none focus:border-[#8d9989]" />
                </label>
                <label className="block text-xs text-[#555a51]">
                  Email address
                  <input name="email" type="email" autoComplete="email" required className="mt-2 w-full border border-[#dcdad2] bg-white px-3 py-3 text-sm text-[#30332e] outline-none focus:border-[#8d9989]" />
                </label>
                <label className="block text-xs text-[#555a51]">
                  Address
                  <input name="address" autoComplete="address-line1" required className="mt-2 w-full border border-[#dcdad2] bg-white px-3 py-3 text-sm text-[#30332e] outline-none focus:border-[#8d9989]" />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block text-xs text-[#555a51]">
                    Town or city
                    <input name="city" autoComplete="address-level2" required className="mt-2 w-full border border-[#dcdad2] bg-white px-3 py-3 text-sm text-[#30332e] outline-none focus:border-[#8d9989]" />
                  </label>
                  <label className="block text-xs text-[#555a51]">
                    Postcode
                    <input name="postcode" autoComplete="postal-code" required className="mt-2 w-full border border-[#dcdad2] bg-white px-3 py-3 text-sm text-[#30332e] outline-none focus:border-[#8d9989]" />
                  </label>
                </div>
                <button type="submit" className="w-full bg-[#39483d] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#4b5c4d]">
                  Place demo order
                </button>
              </form>

              <aside className="h-fit border border-[#e1dfd7] bg-white/60 p-5">
                <h2 className="font-serif text-xl text-[#30332e]">Your order</h2>
                <ul className="mt-4 divide-y divide-[#e1dfd7]">
                  {items.map((item) => {
                    const product = getCartProduct(item.productId);
                    return (
                      <li key={item.productId} className="flex justify-between gap-3 py-3 text-xs">
                        <span className="text-[#555a51]">{product.name} × {item.quantity}</span>
                        <span className="shrink-0 text-[#30332e]">
                          {formatPounds(Number(product.price.replace(/[^\d.]/g, "")) * item.quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-2 flex justify-between border-t border-[#e1dfd7] pt-4 text-sm font-medium text-[#30332e]">
                  <span>Subtotal</span>
                  <span>{formatPounds(subtotal)}</span>
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
