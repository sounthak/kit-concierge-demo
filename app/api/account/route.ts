import { cookies } from "next/headers";
import { customers } from "@/app/data/customers";
import { createCustomerSession, CUSTOMER_COOKIE, SESSION_SECONDS } from "@/lib/customer-session";

const backToAccount = () => new Response(null, { status: 303, headers: { location: "/account" } });

/** Demo sign-in and sign-out. The retailer's identity provider would replace it. */
export async function POST(request: Request) {
  // Only our own pages may change who is signed in.
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) {
    return new Response("Forbidden", { status: 403 });
  }

  const form = await request.formData();
  const jar = await cookies();
  if (form.get("action") === "sign-out") {
    jar.delete(CUSTOMER_COOKIE);
    return backToAccount();
  }

  const customer = customers.find(({ id }) => id === form.get("customer"));
  if (!customer) return new Response("Unknown customer", { status: 400 });
  const session = createCustomerSession(customer.id);
  if (!session) return new Response("SESSION_SECRET is not set", { status: 503 });
  jar.set(CUSTOMER_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return backToAccount();
}
