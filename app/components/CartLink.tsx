"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";

export default function CartLink() {
  const { itemCount } = useCart();

  return (
    <Link
      href="/cart"
      aria-label={`Basket, ${itemCount} item${itemCount === 1 ? "" : "s"}`}
      className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.13em] text-[#454941] transition-colors hover:text-[#718373]"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[19px]">
        <path d="M4.5 8.5h15l-1.2 11h-12l-1.8-11Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Basket</span>
      <span className="text-[#62675f]">({itemCount})</span>
    </Link>
  );
}
