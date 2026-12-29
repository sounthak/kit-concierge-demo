import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getOrders } from "../../lib/aws-orders";
import { customerFromCookies } from "../../lib/customer-session";
import AccountForm from "../components/AccountForm";
import HeaderLinks from "../components/HeaderLinks";
import { customers } from "../data/customers";

export const metadata: Metadata = {
  title: "Your account | Wayfell",
  description: "Your Wayfell orders.",
};

const button =
  "border border-[#39483d] px-5 py-3 text-[10px] font-medium uppercase tracking-[0.16em] text-[#39483d] transition-colors hover:bg-[#e9e9e2]";
const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
      <header className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#e5e3dc] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Wayfell home" className="font-serif text-[25px] leading-none tracking-[-0.06em]">
          wayfell
        </Link>
        <HeaderLinks />
      </header>
      <div className="mx-auto max-w-[760px] px-5 pb-32 pt-12 sm:px-8 sm:pt-16">
        <Suspense fallback={<p role="status" className="text-sm text-[#687766]">Loading your account...</p>}>
          <Account />
        </Suspense>
      </div>
    </main>
  );
}

async function Account() {
  await connection();
  const customerId = customerFromCookies((await headers()).get("cookie"));
  const customer = customers.find(({ id }) => id === customerId);
  return customer ? <Orders id={customer.id} name={customer.name} /> : <SignIn />;
}

function SignIn() {
  return (
    <>
      <h1 className="font-serif text-4xl tracking-[-0.05em] text-[#292d28] sm:text-5xl">Welcome back.</h1>
      <p className="mt-4 text-sm leading-6 text-[#555a51]">
        Sign in and Wayfinder can recommend kit that goes with what you already own.
      </p>
      <p className="mt-2 text-xs leading-5 text-[#687766]">
        This is a demo shop, so there are no passwords. Pick a sample customer.
      </p>
      <div className="mt-8 divide-y divide-[#e1dfd7] border-y border-[#e1dfd7]">
        {customers.map(({ id, name, about }) => (
          <AccountForm key={id}>
            <div className="flex items-center justify-between gap-4 py-5">
              <div>
                <p className="text-base text-[#292d28]">{name}</p>
                <p className="mt-1 text-xs text-[#687766]">{about}</p>
              </div>
              <button name="customer" value={id} className={button}>Sign in as {name}</button>
            </div>
          </AccountForm>
        ))}
      </div>
    </>
  );
}

async function Orders({ id, name }: { id: string; name: string }) {
  const orders = await getOrders(id);
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-serif text-4xl tracking-[-0.05em] text-[#292d28] sm:text-5xl">Hello, {name}.</h1>
        <AccountForm>
          <button name="action" value="sign-out" className={button}>Sign out</button>
        </AccountForm>
      </div>
      <p className="mt-4 text-sm leading-6 text-[#555a51]">
        Try asking Wayfinder: “What would go well with what I&apos;ve bought before?”
      </p>
      <h2 className="mt-10 text-[10px] font-medium uppercase tracking-[0.18em] text-[#51574f]">Your orders</h2>
      {orders ? (
        <ul className="mt-3 divide-y divide-[#e1dfd7] border-y border-[#e1dfd7]">
          {orders.map((order) => (
            <li key={order.id} className="py-5">
              <p className="flex justify-between gap-4 text-xs text-[#687766]">
                <span>{formatDate(order.date)} · {order.id}</span>
                <span className="capitalize">{order.status}</span>
              </p>
              <ul className="mt-2 space-y-1">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <Link href={`/products/${item.id}`} className="text-sm text-[#292d28] underline-offset-4 hover:underline">
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-3 text-sm text-[#687766]">We can&apos;t reach your orders right now. Please try again shortly.</p>
      )}
    </>
  );
}
