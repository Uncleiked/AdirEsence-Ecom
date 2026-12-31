import "server-only";
import { unstable_rethrow } from "next/navigation";
import { garmentPolicy } from "./garment-policy";
import { createHash } from "node:crypto";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import { client, writeClient } from "@/sanity/lib/client";
import { ALPHA_SIZES } from "../sizing/garment-sizing.ts";
import { customCut, type Style, type Bundle } from "./pricing";
import {
  materialAllowed,
  metresToCentimetres,
  type FabricMaterial,
  type FabricProduct,
} from "@/lib/customization/fabrics";
// Keep margins and supplier prices off public catalogue documents. Writes share the parent revision guard.
export function costDocument(
  source: string,
  fields: Partial<Style & Bundle & { readyUnitCost: number | null }>,
) {
  return {
    _type: "pieceCost",
    _id: "cost." + createHash("sha256").update(source).digest("hex"),
    source,
    ...fields,
  };
}
export async function costSheet(ids: string[], signal?: AbortSignal) {
  const rows = await writeClient.fetch<
    ({ source: string } & Partial<
      Style & Bundle & { readyUnitCost: number | null }
    >)[]
  >(
    '*[_type=="pieceCost" && source in $ids]{source,yards,cuts,tailoring,packaging,profit,marginPercent,readyUnitCost,bundleYards,bundlePrice}',
    { ids: [...new Set(ids)] },
    { cache: "no-store", signal },
  );
  return new Map(rows.map((r) => [r.source, r]));
}
export async function pricedOptions(
  product: FabricProduct,
  materials: FabricMaterial[],
  signal?: AbortSignal,
) {
  if (!product.customizationEnabled) return [];
  const matching = materials.filter((m) => materialAllowed(product, m));
  const costs =
    !matching.length || garmentPolicy(product.category).accessory
      ? new Map()
      : await costSheet([product._id, ...matching.map((m) => m._id)], signal);
  return priceMaterials(product, matching, costs);
}

function priceMaterials(
  product: FabricProduct,
  materials: FabricMaterial[],
  costs: Awaited<ReturnType<typeof costSheet>>,
) {
  if (!materials.length) return [];
  if (garmentPolicy(product.category).accessory)
    return materials.map((m) => ({ ...m, customPrice: product.price ?? null }));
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

// Fetch shared rolls and private prices once per catalogue page. Only the
// calculated offer leaves the server, never the cost sheet.
export async function collectionFabrics(products: FabricProduct[]) {
  const styles = products.filter(
    (p) =>
      p.customizationEnabled &&
      p.previewPatternId &&
      p.fabricRequiredMeters &&
      !garmentPolicy(p.category).top,
  );
  if (!styles.length) return () => [];
  try {
    const signal = AbortSignal.timeout(4000);
    const materials = await client.fetch<FabricMaterial[]>(
      FABRIC_MATERIALS_QUERY,
      {},
      { cache: "no-store", stega: false, signal },
    );
    const priced = styles.filter((p) => !garmentPolicy(p.category).accessory);
    const costs = priced.length
      ? await costSheet(
          [...priced, ...materials].map((m) => m._id),
          signal,
        )
      : new Map();
    return (p: FabricProduct) =>
      p.customizationEnabled
        ? priceMaterials(
            p,
            materials.filter((m) => materialAllowed(p, m)),
            costs,
          )
        : [];
  } catch (error) {
    // Next uses a control-flow exception when a request needs fresh prices.
    unstable_rethrow(error);
    // The catalogue can still offer finished units. The detail page retries
    // measured stock through /api/fabrics, and checkout verifies every price.
    console.warn("Unable to load fabric balances for collection prices.");
    return () => [];
  }
}
