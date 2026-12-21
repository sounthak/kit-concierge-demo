# Wayfinder — reviewer guide

**Live demo:** [kit-concierge.vercel.app](https://kit-concierge.vercel.app)

## What this is

Wayfinder is a kit concierge for **Wayfell**, a fictional UK outdoor retailer. This is a composite demonstration scenario, not a real client or production retail service. It helps shoppers choose outdoor gear and answer basic delivery and policy questions.

Try asking:

- “I’m a beginner walking in the Lake District in March. What kit fits a £250 budget?”
- “Can I return a jacket I’ve worn once?”
- “How long does delivery take to M1 1AE?”

## Architecture

The Next.js experience and Wayfinder agent run on Vercel. The AI SDK powers the tool-using agent; AI Gateway is configured with Bedrock-first model routing and provider failover. Vercel Workflows runs the agent workflow and its tool steps. Fluid Compute supports the server-side experience, and Next.js Cache Components cache the product and category data.

The agent calls tools for catalogue search, delivery estimates, and policy/help lookup. These stand in for AWS services: catalogue data is served through a local API route, while delivery rules and help content come from local fixtures. There are no live retailer or AWS service integrations.

## Run locally

Install dependencies with `npm install`. Set these variables in an uncommitted `.env.local` file; obtain credentials through your own Vercel AI Gateway setup. **Variable names only are documented here; do not commit secret values.**

- `AI_GATEWAY_API_KEY` — model access
- `CATALOGUE_API_KEY` — catalogue stub access (also required by the eval script)
- `DEMO_FAILOVER` — optional; set to `1` to exercise the demo failover path

Then start the app with `npm run dev` and open [localhost:3000](http://localhost:3000).

## Run the evals

With the app running locally and `.env.local` configured, run `node scripts/eval.mjs` in another terminal. It sends its cases to `localhost:3000` and writes the report to `evals/results.md`. Cases exercise tool selection, supported answers, and some basic unsupported-question safeguards; the model-backed responses can vary.

## Known limitations

Catalogue, stock, delivery, and help data are demo fixtures—not live inventory or operational services. Delivery estimates use postcode-area rules, not carrier data. Wayfinder cannot access customer accounts or track orders, and checkout is a UI demo that neither takes payment nor submits an order. The eval suite is small and checks selected behaviors; it is not a guarantee of production reliability.
