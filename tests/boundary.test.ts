import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { findProducts, getPriceAndStock } from "../lib/catalogue-client";
import { visitorFromCookies } from "../lib/visitor";

process.env.CATALOGUE_API_KEY = "test";

afterEach(() => {
  delete process.env.CATALOGUE_FAULT;
});

for (const fault of ["down", "slow"]) {
  test(`catalogue ${fault}: last good answer without stock, or an honest failure`, async () => {
    const live = await findProducts(`tent ${fault}`);
    assert.equal(live.status, "live");

    process.env.CATALOGUE_FAULT = fault;
    const started = Date.now();
    const stale = await findProducts(`tent ${fault}`);
    assert.equal(stale.status, "stale");
    assert.ok("items" in stale && stale.items.length > 0 && stale.items.every((item) => !("stock" in item)));
    assert.ok(Date.now() - started < 3_500, "gives up within two timeouts");

    // Product pages keep the last price, but never promise old stock.
    assert.deepEqual(await getPriceAndStock(`${fault === "down" ? "bothy-2p-tent" : "stillwater-flask"}`), {});

    assert.deepEqual(await findProducts(`never asked ${fault}`), { status: "unavailable" });
  });
}

test("only a well-formed visitor cookie is an identity", () => {
  const id = "3f0c1c52-6b0e-4a57-9a39-2f5a1e0c7d11";
  assert.equal(visitorFromCookies(`a=1; wf_visitor=${id}; b=2`), id);
  for (const header of [null, "", "wf_visitor=", "wf_visitor=admin", `not_wf_visitor=${id}`]) {
    assert.equal(visitorFromCookies(header), undefined);
  }
});
