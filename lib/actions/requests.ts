"use server";
import { auth } from "@clerk/nextjs/server";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { writeClient } from "@/sanity/lib/client";
import { z } from "zod";
import { ALPHA_SIZES, purchaseSizing } from "@/lib/sizing/garment-sizing";
import { needsHeight, MAX_HEIGHT, MIN_HEIGHT } from "@/lib/commerce/stock";
import { takeRateLimit } from "@/lib/security/rate-limit";
const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const schema = z
  .object({
    productId: id,
    alphaSize: z.enum(ALPHA_SIZES).optional(),
    heightCm: z.number().int().min(MIN_HEIGHT).max(MAX_HEIGHT).optional(),
    materialId: id.optional(),
  })
  .strict();
export async function requestPiece(input: unknown) {
  const { userId } = await auth();
  if (
    !userId ||
    !takeRateLimit({ key: "request-" + userId, limit: 15, windowMs: 60000 })
      .allowed
  )
    return { ok: false, error: "Sign in or wait a minute and try again." };
  const data = schema.parse(input);
  const { product, material } = await writeClient.fetch<{
    product: {
      name: string;
      category: { slug: string; sizingMode: string };
      color: string;
      customOnly: boolean;
      customizationEnabled: boolean;
    } | null;
    material: string | null;
  }>(
    `{"product":*[_type=="product"&&_id==$id&&catalogVisible!=false][0]{name,color,customOnly,customizationEnabled,category->{"slug":slug.current,sizingMode}},"material":*[_type=="fabricMaterial"&&_id==$material&&enabled&&pattern->enabled][0]{ "name":pattern->name+" / "+colorName }.name}`,
    { id: data.productId, material: data.materialId || "" },
    { cache: "no-store" },
  );
  if (
    !product ||
    (purchaseSizing(product.category) === "alpha") !== !!data.alphaSize ||
    (needsHeight(product, data.materialId) && !data.heightCm) ||
    (data.materialId && (!material || !product.customizationEnabled))
  )
    return { ok: false, error: "Check the size, fabric and height." };
  const hash = createHash("sha256")
    .update(userId + JSON.stringify(data))
    .digest("hex");
  const _id = "requests." + hash;
  const record = {
    _id,
    _type: "pieceRequest",
    userId,
    ...data,
    productName: product.name,
    fabric: material || product.color || "As photographed",
    state: "pending",
    createdAt: new Date().toISOString(),
  };
  const old = await writeClient.getDocument<{ state: string }>(_id);
  if (old?.state === "pending" || old?.state === "checking")
    return { ok: true };
  if (old)
    await writeClient
      .patch(_id)
      .ifRevisionId(old._rev)
      .set({ state: "pending", createdAt: record.createdAt })
      .unset(["reply"])
      .commit();
  else await writeClient.createIfNotExists(record);
  revalidatePath("/shop/orders");
  revalidatePath("/admin/requests");
  return { ok: true };
}
