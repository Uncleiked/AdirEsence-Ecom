import "server-only";
import { createHash } from "node:crypto";
import { writeClient } from "@/sanity/lib/client";
import { customPrice, type Style, type Bundle } from "./pricing";
import {
  metresToCentimetres,
  type FabricMaterial,
  type FabricProduct,
} from "@/lib/customization/fabrics";
// Keep margins and supplier prices off public catalogue documents. Writes share the parent revision guard.
export function costDocument(source: string, fields: Partial<Style & Bundle>) {
  return {
    _type: "pieceCost",
    _id: "cost." + createHash("sha256").update(source).digest("hex"),
    source,
    ...fields,
  };
}
export async function costSheet(ids: string[]) {
  const rows = await writeClient.fetch<
    ({ source: string } & Partial<Style & Bundle>)[]
  >(
    '*[_type=="pieceCost" && source in $ids]{source,yards,tailoring,packaging,profit,bundleYards,bundlePrice}',
    { ids: [...new Set(ids)] },
    { cache: "no-store" },
  );
  return new Map(rows.map((r) => [r.source, r]));
}
export async function pricedOptions(
  product: FabricProduct,
  materials: FabricMaterial[],
) {
  if (!product.customizationEnabled || !materials.length) return [];
  const costs = await costSheet([product._id, ...materials.map((m) => m._id)]);
  return materials.map((m) => ({
    ...m,
    customPrice: customPrice(
      costs.get(product._id),
      costs.get(m._id),
      metresToCentimetres(product.fabricRequiredMeters) || 0,
    ),
  }));
}
