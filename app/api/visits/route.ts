import { createHash } from "node:crypto";
import { z } from "zod";
import { writeClient } from "@/sanity/lib/client";
import { lagosDay } from "@/lib/commerce/insights";
import { takeRateLimit } from "@/lib/security/rate-limit";
const event = z
  .object({
    visitor: z.uuid(),
    pieces: z
      .array(
        z
          .object({
            slug: z.string().regex(/^[a-z0-9_-]{1,150}$/i),
            views: z.number().int().min(0).max(1),
            clicks: z.number().int().min(0).max(100),
            adds: z.number().int().min(0).max(100),
          })
          .strict(),
      )
      .max(12)
      .default([]),
    views: z.number().int().min(0).max(1),
    clicks: z.number().int().min(0).max(100),
  })
  .strict()
  .refine(
    (e) =>
      (e.views + e.clicks > 0 || e.pieces.some((p) => p.adds > 0)) &&
      new Set(e.pieces.map((p) => p.slug)).size === e.pieces.length &&
      e.pieces.reduce((n, p) => n + p.views, 0) <= e.views &&
      e.pieces.reduce((n, p) => n + p.clicks, 0) <= e.clicks,
  );
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    new URL(req.url).origin !== origin ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length") || 0) > 4096)
    return new Response(null, { status: 413 });
  const input = event.safeParse(await req.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  const { visitor, views, clicks, pieces } = input.data;
  const day = lagosDay(Date.now());
  const _id =
    "visits." +
    day +
    "." +
    createHash("sha256")
      .update(day + visitor)
      .digest("hex");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  if (
    !takeRateLimit({ key: "views-" + ip, limit: 180, windowMs: 60000 })
      .allowed ||
    !takeRateLimit({ key: _id, limit: 60, windowMs: 60000 }).allowed
  )
    return new Response(null, { status: 429 });
  const tx = writeClient
    .transaction()
    .createIfNotExists({ _type: "storeVisit", _id, day, views: 0, clicks: 0 })
    .patch(_id, (p) => p.inc({ views, clicks }));
  if (pieces.length) {
    const products = await writeClient.fetch<{ id: string; slug: string }[]>(
      '*[_type=="product"&&catalogVisible!=false&&slug.current in $slugs]{"id":_id,"slug":slug.current}',
      { slugs: pieces.map((p) => p.slug) },
      { perspective: "published", cache: "no-store" },
    );
    for (const p of pieces) {
      const productId = products.find((product) => product.slug === p.slug)?.id;
      if (!productId) continue;
      const row =
        "pieceTraffic." +
        day +
        "." +
        createHash("sha256").update(productId).digest("hex");
      tx.createIfNotExists({
        _id: row,
        _type: "pieceTraffic",
        day,
        productId,
        views: 0,
        clicks: 0,
        adds: 0,
      }).patch(row, (v) =>
        v.inc({ views: p.views, clicks: p.clicks, adds: p.adds }),
      );
    }
  }
  await tx.commit({ visibility: "async" });
  return new Response(null, { status: 204 });
}
