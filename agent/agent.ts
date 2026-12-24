import { defineAgent } from "eve";

export default defineAgent({
  // Decision: Keep this switch to exercise provider failover without changing the
  // normal model. It is read at build time, so changing it needs a redeploy.
  model:
    process.env.DEMO_FAILOVER === "1"
      ? "anthropic/claude-unavailable-demo"
      : "anthropic/claude-sonnet-5.5",
  // Set explicitly because the demo model above is not in the Gateway catalogue.
  modelContextWindowTokens: 200_000,
  // Decision: low effort. The catalogue tool already picks the kit and adds it up,
  // so the model only has to explain it.
  reasoning: "low",
  modelOptions: {
    providerOptions: {
      gateway: {
        // Decision: Prefer Bedrock, then Anthropic, with Gemini as the final model fallback.
        order: ["bedrock", "anthropic"],
        models: ["google/gemini-3.1-pro-preview"],
        // eve's default affinity may move the last-used provider ahead of `order`.
        sessionAffinity: false,
      },
    },
  },
  // Decision: eve gives agents bash, file and web tools by default. A public shop
  // assistant gets only the read-only tools in agent/tools.
  defaultTools: false,
  // Decision: the chat is anonymous, so cap what one conversation can spend.
  limits: {
    sessionUsage: { limit: ({ total }) => (total.costUsd ?? 0) >= 0.5, onExceed: "fail" },
    sessionTimeoutMs: 7 * 24 * 60 * 60 * 1_000,
  },
});
