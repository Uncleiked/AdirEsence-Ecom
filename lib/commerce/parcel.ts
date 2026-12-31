import "server-only";
import { client } from "@/sanity/lib/client";
import { PRODUCTS_BY_IDS_QUERY } from "@/lib/sanity/queries/products";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import { customCut, pricedCut } from "./pricing";
import { costSheet } from "./costs";
import { garmentPolicy } from "./garment-policy";
import { isTailored } from "./stock";
import {
  metresToCentimetres,
  originalCapacity,
  readyPrice,
  findFabricShortages,
  resolveFabricSelection,
  type FabricMaterial,
  type FabricProduct,
} from "@/lib/customization/fabrics";
import type { CheckoutItem } from "@/lib/validation/checkout";
import type { ParcelLine } from "./terminal-rates";
export type Shippable = FabricProduct & {
  price?: number | null;
  shippingGrams?: number | null;
  hsCode?: string | null;
  customOnly?: boolean | null;
};
export async function unitPricing(
  items: CheckoutItem[],
  products: Shippable[],
  signal?: AbortSignal,
) {
  const sources = items.flatMap((i) => {
    const p = products.find((p) => p._id === i.productId);
    if (garmentPolicy(p?.category).readyOnly) return [i.productId];
    const fabric =
      i.customization?.materialId ??
      (i.alphaSize && p?.customizationEnabled ? p.originalMaterialId : null);
    return fabric ? [i.productId, fabric] : [i.productId];
  });
  const costs = sources.length ? await costSheet(sources, signal) : null;
  return (
    product: Shippable,
    item: CheckoutItem,
  ): {
    price?: number | null;
    usageCm?: number;
    usageYards?: number;
    unitCost?: number;
  } => {
    const style = costs?.get(item.productId);
    const finishedCost =
      style?.readyUnitCost != null &&
      Number.isSafeInteger(style.readyUnitCost) &&
      style.readyUnitCost >= 0 &&
      style.readyUnitCost <= 100000000
        ? { unitCost: style.readyUnitCost }
        : {};
    const base = metresToCentimetres(product.fabricRequiredMeters) || 0;
    const policy = garmentPolicy(product.category);
    if (item.customization && policy.top) return { price: null };
    if (
      policy.shirt &&
      (!item.alphaSize ||
        originalCapacity(product, item.alphaSize) < item.quantity)
    )
      return { price: null };
    if (policy.accessory)
      return { ...finishedCost, price: readyPrice(product), usageCm: base };
    if (!item.customization) {
      const bundle = product.originalMaterialId
        ? costs?.get(product.originalMaterialId)
        : null;
      if (!bundle || !style || !item.alphaSize)
        return { ...finishedCost, price: readyPrice(product) };
      return {
        ...finishedCost,
        price: readyPrice(
          product,
          customCut(style, bundle, base)?.price,
          customCut(style, bundle, base, item.alphaSize)?.price,
        ),
      };
    }
    return (
      pricedCut(
        style,
        costs?.get(item.customization.materialId),
        base,
        item.alphaSize,
      ) ?? { price: null, usageCm: 0 }
    );
  };
}
export function shippingFields(product: Shippable) {
  return {
    shippingGrams: product.shippingGrams || undefined,
    hsCode: product.hsCode || undefined,
  };
}
// Quotes never take a parcel value, weight, customs code or name from the browser.
export async function parcelForCart(
  items: CheckoutItem[],
): Promise<ParcelLine[]> {
  const [products, materials] = await Promise.all([
    client.fetch<Shippable[]>(
      PRODUCTS_BY_IDS_QUERY,
      { ids: items.map((i) => i.productId) },
      { cache: "no-store", stega: false },
    ),
    items.some((i) => i.customization)
      ? client.fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
      : [],
  ]);
  const price = await unitPricing(items, products);
  const lines = items.map((i) => {
    const p = products.find((p) => p._id === i.productId);
    if (!p || !p.name || p.catalogVisible === false)
      throw Error("Unavailable item");
    const { price: unitPrice, usageCm, usageYards } = price(p, i);
    const customization = i.customization
      ? resolveFabricSelection(
          p,
          i.customization,
          materials,
          usageCm,
          i.alphaSize,
          usageYards,
        )
      : undefined;
    if (!unitPrice || unitPrice !== i.price) throw Error("Price changed");
    return {
      quantity: i.quantity,
      customization,
      name: p.name,
      unitPrice,
      ...shippingFields(p),
      fulfilment: isTailored(p, i.customization)
        ? ("custom" as const)
        : ("ready" as const),
    };
  });
  if (findFabricShortages(lines, materials).length)
    throw Error("Not enough fabric for the bag.");
  return lines;
}
