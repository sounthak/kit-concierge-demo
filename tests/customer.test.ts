import assert from "node:assert/strict";
import { test } from "node:test";
import { CUSTOMER_AUTHENTICATOR, currentCustomerOrders } from "../agent/lib/customer";
import { getOrders, ownedProductIds } from "../lib/aws-orders";
import { findProducts } from "../lib/catalogue-client";
import { createCustomerSession, customerFromCookies, SESSION_SECONDS } from "../lib/customer-session";
import { sameSecret } from "../lib/secrets";

process.env.CATALOGUE_API_KEY = "test";
process.env.SESSION_SECRET = "a-test-secret-that-is-long-enough-to-use";

const cookie = (value: string | undefined) => `wf_customer=${value}`;
const kitQuery = "day walk Lake District March beginner budget £250";

test("a signed login is accepted until it expires", () => {
  const now = Date.now();
  const session = cookie(createCustomerSession("cust_maya", now));
  assert.equal(customerFromCookies(session, now), "cust_maya");
  assert.equal(customerFromCookies(session, now + SESSION_SECONDS * 1_000 + 1), undefined);
});

test("a forged or edited login is refused", () => {
  const session = createCustomerSession("cust_maya")!;
  const [, expires, signature] = session.split(".");
  for (const value of [
    "cust_maya",
    `cust_tom.${expires}.${signature}`,
    `cust_maya.${Number(expires) + 1}.${signature}`,
    `cust_maya.${expires}.`,
    `${session}.extra`,
  ]) {
    assert.equal(customerFromCookies(cookie(value)), undefined, value);
  }
});

test("without a real secret nobody can sign in", () => {
  const valid = cookie(createCustomerSession("cust_maya"));
  const secret = process.env.SESSION_SECRET;
  for (const weak of ["", "short"]) {
    process.env.SESSION_SECRET = weak;
    assert.equal(createCustomerSession("cust_maya"), undefined);
    assert.equal(customerFromCookies(valid), undefined);
  }
  process.env.SESSION_SECRET = secret;
  assert.equal(sameSecret("", ""), false);
  assert.equal(sameSecret("x", undefined), false);
});

test("the agent sees orders only for a signed-in customer, and only their own", async () => {
  const as = (authenticator: string, principalId: string) =>
    ({ session: { auth: { current: { authenticator, principalId } } } }) as unknown as
      Parameters<typeof currentCustomerOrders>[0];
  // A visitor cannot become a customer by having a customer's ID.
  assert.deepEqual(await currentCustomerOrders(as("wayfell-visitor", "cust_maya")), { status: "signed-out" });
  const tom = await currentCustomerOrders(as(CUSTOMER_AUTHENTICATOR, "cust_tom"));
  assert.ok(tom.status === "ok");
  assert.deepEqual(tom.orders.map(({ id }) => id), ["WF-10765"]);
});

test("a kit leaves out what the customer still owns, but not what they returned", async () => {
  const owned = ownedProductIds(await getOrders("cust_maya"));
  assert.ok(owned.has("bracken-fleece-midlayer") && !owned.has("ridgeway-38l-pack"));

  const anyone = await findProducts(kitQuery);
  const maya = await findProducts(kitQuery, owned);
  assert.ok(anyone.status === "live" && maya.status === "live");
  assert.ok(anyone.suggestedKit?.itemIds.includes("bracken-fleece-midlayer"));
  assert.ok(maya.suggestedKit!.itemIds.length > 0);
  assert.ok(maya.suggestedKit!.itemIds.every((id) => !owned.has(id)));
});

test("one customer's purchases never reach the next shopper through the cache", async () => {
  await findProducts(kitQuery, new Set(["bracken-fleece-midlayer"]));
  process.env.CATALOGUE_FAULT = "down"; // forces the shared cache
  const next = await findProducts(kitQuery);
  delete process.env.CATALOGUE_FAULT;
  assert.ok(next.status === "stale");
  assert.ok(next.suggestedKit?.itemIds.includes("bracken-fleece-midlayer"));
  assert.ok(next.items.every((item) => !("alreadyOwned" in item)));
});
