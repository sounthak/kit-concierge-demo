# Wayfinder — reviewer guide

**Live demo:** [kit-concierge.vercel.app](https://kit-concierge.vercel.app)

## What this is

Wayfinder is a kit concierge for **Wayfell**, a fictional UK outdoor retailer. This is a composite demonstration scenario, not a real client or production retail service. It helps shoppers choose outdoor gear and answer basic delivery and policy questions.

Try asking:

- “I’m a beginner walking in the Lake District in March. What kit fits a £250 budget?”
- “Can I return a jacket I’ve worn once?”
- “How long does delivery take to M1 1AE?”

Signed in as a sample customer (**Account → Sign in as Maya**):

- “What would go well with what I've bought before?”

## Architecture

| Layer | What runs there |
|---|---|
| Next.js on Vercel | Static storefront pages, with live price and stock streamed into product pages |
| eve agent (`agent/`) | A separate service at `/eve/v1/*`. Each conversation is a durable session on Vercel Workflow |
| AI Gateway | Claude on Bedrock first, then Anthropic, then Gemini as the last fallback |
| Stays in AWS (stubbed in `lib/aws-*.ts`) | Catalogue, prices, stock, orders, delivery and policies |

`lib/catalogue-client.ts` is the boundary. Everything on the Vercel side sees only “live”, “stale” or “unavailable”, so replacing the stub does not touch the agent or the pages.

## What is cached, and why

| Data | Changes | How it is served |
|---|---|---|
| Name, photo, description | Rarely | Static page, `"use cache"`, tagged per product |
| Price on listing pages | During the day | Cached. AWS calls `POST /api/aws/catalogue/changed` to refresh it; the hourly profile covers a missed call |
| Price and stock on product pages and in the chat | All day | Always asked live |
| Order history | Personal | Never cached |

**If AWS is slow or down:** each call gets 1.5 seconds and one retry. After that we use the last good answer from the past 15 minutes, with the stock removed, because an old price can carry a warning but an item we don't have can't be delivered. With no recent answer, Wayfinder says it can't reach the catalogue and does not guess. Set `CATALOGUE_FAULT=slow` or `down` to see it.

**At 50,000 products** search belongs in the customer's search service (such as OpenSearch), not in our code. The basket and chat would also stop importing the product list into the browser, as they do in this demo.

## Security and identity

- **Shoppers:** each browser gets a random, httpOnly cookie. eve only lets the identity that started a chat read or continue it.
- **Customers:** a signed, 8-hour cookie. The sample sign-in has no password and stands in for the retailer's identity provider; `lib/customer-session.ts` is the part that would change.
- **Orders:** the agent's order tool takes no input. The customer comes from the verified login, never from the model, so no prompt can ask for someone else's orders.
- **Agent tools:** eve's default tools (shell, files, web) are off. It has four read-only tools.
- **Cost:** one conversation can spend at most about $0.50. Limiting how many conversations someone starts needs the firewall rule below.
- **Browser:** other sites can't embed the shop. There is no script allowlist, because its per-request nonce would stop pages being static.

### Firewall rule to add in Vercel

Project → **Firewall** → **Configure** → **New Rule**:

| Field | Value |
|---|---|
| If | Request Path *starts with* `/eve/v1/session`, and Method *equals* `POST` |
| Then | Rate Limit, fixed window, 20 requests per 60 seconds, by IP address |
| Action | Start with **Log**, then change to **Too Many Requests (429)** |

### Connecting to the real AWS account (designed, not built)

1. **Identity:** Vercel OIDC. AWS trusts this Vercel project and environment, and gives it temporary credentials for one IAM role that can only read the catalogue and orders APIs. There is no AWS key to store or leak.
2. **Network:** a public API Gateway with IAM authorization is the simplest start. If the APIs must stay private, use AWS PrivateLink or Static IPs, or Secure Compute with VPC peering (Enterprise plan).
3. **Region:** run the functions in the same region as the APIs.

## Release plan (designed, not built)

Preview deployment with the evals run against it, then a Rolling Release to a small share of traffic, watching errors, cost per conversation and time to first text. Roll back instantly if they move.

## Local setup

Use Node 24. Install dependencies with `npm install`, then create `.env.local`:

- `AI_GATEWAY_API_KEY` — model access
- `CATALOGUE_API_KEY` — catalogue stub access (also required by the eval script)
- `SESSION_SECRET` — signs customer logins; at least 32 characters (`openssl rand -hex 32`)
- `CATALOGUE_WEBHOOK_SECRET` — lets AWS call the refresh endpoint (`openssl rand -hex 32`)
- `DEMO_FAILOVER` — optional; `1` exercises provider failover (rebuild after changing it)
- `CATALOGUE_FAULT` — optional; `slow` or `down` exercises the catalogue fallback

Then start the app with `npm run dev` and open [localhost:3000](http://localhost:3000).

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Search, kits, fallbacks, logins and privacy. No model or keys needed |
| `node scripts/eval.mjs` | Real answers from the running app, written to `evals/results.md` |
| `npm run eval` | A conversation over two turns, using eve's own eval runner |
| `npm run check:preview -- <url>` | A deployment from the outside: pages, security, sign-in, durability and speed. Writes `preview-report.md` |
| `npm run timing` | Where the time goes in a kit reply. Add `-- <url>` for a deployment |

Model answers vary, so a passing eval is evidence, not a guarantee.

## Known limitations

Catalogue, stock, orders, delivery and help data are demo fixtures. The fallback copy of the catalogue lives in each server instance; production would share it through Runtime Cache or Redis. Checkout is a demo that takes no payment, and a real one must confirm price and stock again. Orders placed in the demo are not added to the order history.
