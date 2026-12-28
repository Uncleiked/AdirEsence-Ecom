import "server-only";
import { createHash } from "node:crypto";
import { writeClient } from "@/sanity/lib/client";
import { ALPHA_SIZES } from "../sizing/garment-sizing.ts";
import { customCut, type Style, type Bundle } from "./pricing";
import {
  materialAllowed,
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
    '*[_type=="pieceCost" && source in $ids]{source,yards,cuts,tailoring,packaging,profit,bundleYards,bundlePrice}',
    { ids: [...new Set(ids)] },
    { cache: "no-store" },
  );
  return new Map(rows.map((r) => [r.source, r]));
}
export async function pricedOptions(
  product: FabricProduct,
  materials: FabricMaterial[],
) {
  if (!product.customizationEnabled) return [];
  materials = materials.filter((m) => materialAllowed(product, m));
  if (!materials.length) return [];
  const costs = await costSheet([product._id, ...materials.map((m) => m._id)]);
  const style = costs.get(product._id);
  const baseCm = metresToCentimetres(product.fabricRequiredMeters) || 0;
  return materials.map((m) => {
    const bundle = costs.get(m._id);
    const standard = customCut(style, bundle, baseCm);
    return {
      ...m,
      customPrice: standard?.price ?? null,
      cuts: Object.fromEntries(
        ALPHA_SIZES.map((size) => [
          size,
          customCut(style, bundle, baseCm, size),
        ]),
      ),
    };
  });
}
