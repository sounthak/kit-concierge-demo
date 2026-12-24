import { revalidateTag } from "next/cache";
import { z } from "zod";
import { PRODUCTS_TAG, productTag } from "@/app/data/catalogue";
import { sameSecret } from "@/lib/secrets";

const body = z.object({ productIds: z.array(z.string().min(1).max(100)).min(1).max(100) });

/**
 * The retailer calls this when products change, for example from an EventBridge API
 * destination. It only marks pages as out of date and never accepts new prices, so
 * a leaked secret can cost us extra page renders but cannot change what we sell.
 */
export async function POST(request: Request) {
  if (!sameSecret(request.headers.get("x-api-key"), process.env.CATALOGUE_WEBHOOK_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = body.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return Response.json({ error: "Invalid body" }, { status: 400 });

  // "max": the next visitor gets the old page at once while the new one is built.
  for (const id of parsed.data.productIds) revalidateTag(productTag(id), "max");
  revalidateTag(PRODUCTS_TAG, "max");
  return Response.json({ refreshed: parsed.data.productIds.length });
}
