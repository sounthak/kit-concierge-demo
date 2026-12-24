import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { findProducts } from "../lib/catalogue-client";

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

    assert.deepEqual(await findProducts(`never asked ${fault}`), { status: "unavailable" });
  });
}
