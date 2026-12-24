import Link from "next/link";
import CartLink from "./CartLink";

export default function HeaderLinks() {
  return (
    <div className="flex items-center gap-5 sm:gap-7">
      <Link
        href="/account"
        className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#454941] transition-colors hover:text-[#718373]"
      >
        Account
      </Link>
      <CartLink />
    </div>
  );
}
