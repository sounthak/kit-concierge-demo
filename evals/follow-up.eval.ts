import { defineEval } from "eve/evals";
import { satisfies } from "eve/evals/expect";
import { products } from "../app/data/products";

// Single questions live in scripts/eval.mjs. This covers what one question cannot:
// the session keeping details from earlier turns.
export default defineEval({
  description: "A follow-up budget completes the kit request from the first message",
  async test(t) {
    const first = await t.send("I'm a beginner planning a day hike in the Lake District in March.");
    first.usedNoTools();
    const second = await first.session.send("£150");
    t.succeeded();
    second.calledTool("searchCatalogue");
    t.check(
      second.reply ?? "",
      satisfies((reply: string) => {
        const kit = products.filter(({ name }) => reply.toLowerCase().includes(name.toLowerCase()));
        const cost = kit.reduce((sum, { price }) => sum + Number(price.slice(1)), 0);
        return kit.length > 0 && cost <= 150;
      }, "recommends a kit that costs at most £150"),
    );
  },
});
