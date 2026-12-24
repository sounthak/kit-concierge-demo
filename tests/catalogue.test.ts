import assert from "node:assert/strict";
import { test } from "node:test";
import { products } from "../app/data/products";
import { searchCatalogue } from "../lib/aws-catalogue";
import { personalise } from "../lib/kit";

// These run in seconds, without a model or an API key. The old evals only went
// through the model and only asserted that the tool was called, not what it returned.

process.env.CATALOGUE_API_KEY = "test";

const search = async (query: string) =>
  (await searchCatalogue(query, "test")).items.map(({ id }) => id);

const plural = (word: string) =>
  /(?:s|sh|ch|x)$/.test(word) ? `${word}es` : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;

test("singular and plural return the same products, for every product noun", async () => {
  const nouns = ["jacket", "tent", "coat", "shell", "backpack", "rucksack", "pack", "fleece", "flask", "bottle",
    "boot", "pole", "sock", "glove", "hat", "headtorch", "torch", "trouser", "base layer", "midlayer"];
  await Promise.all(nouns.map(async (noun) => {
    const [one, many] = await Promise.all([search(noun), search(plural(noun))]);
    assert.ok(one.length > 0, `"${noun}" finds nothing`);
    assert.deepEqual(many, one, `"${plural(noun)}" differs from "${noun}"`);
  }));
});

test("phrasing does not change the answer", async () => {
  assert.deepEqual(await search("do you sell jackets?"), ["alltitude-shell"]);
  assert.deepEqual(await search("do you sell a jacket?"), ["alltitude-shell"]);
  assert.deepEqual(await search("have you got any tents"), ["bothy-2p-tent"]);
});

test("every product can be found by its own name", async () => {
  await Promise.all(products.map(async ({ id, name }) => {
    assert.equal((await search(name))[0], id);
  }));
});

test("products we do not sell still return nothing", async () => {
  const queries = ["kayak", "kayaks", "do you sell kayaks?", "skis", "bicycles"];
  await Promise.all(queries.map(async (query) => assert.deepEqual(await search(query), [], query)));
});

test("season and budget still filter", async () => {
  assert.notDeepEqual(await search("day hike summer £250"), await search("day hike winter £250"));
  const { items } = await searchCatalogue("day hike spring £80", "test");
  assert.ok(items.length > 0 && items.every(({ price }) => Number(price.slice(1)) <= 80));
});

test("the suggested kit is in stock, within budget, returned, and added up", async () => {
  const trips = ["day hike march", "wild camping summer", "walking winter"];
  const cases = [30, 80, 150, 250, 400, 900].flatMap((budget) => trips.map((trip) => ({ budget, trip })));
  await Promise.all(cases.map(async ({ budget, trip }) => {
    const { items, suggestedKit } = personalise(
      await searchCatalogue(`${trip} beginner budget £${budget}`, "test"),
    );
    assert.ok(suggestedKit);
    const chosen = suggestedKit.itemIds.map((id) => items.find((item) => item.id === id));
    assert.ok(chosen.every((item) => item && item.stock > 0));
    const total = chosen.reduce((sum, item) => sum + Number(item!.price.slice(1)), 0);
    assert.equal(suggestedKit.total, `£${total}`);
    assert.ok(total <= budget && chosen.length <= 5);
  }));
});

test("a wrong key is refused", async () => {
  await assert.rejects(searchCatalogue("tent", "wrong"), /unauthorised/);
});
