import "server-only";
import { client } from "@/sanity/lib/client";
import { PRODUCTS_BY_IDS_QUERY } from "@/lib/sanity/queries/products";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import { customCut } from "./pricing";
import { costSheet } from "./costs";
import { needsHeight } from "./stock";
import {
  metresToCentimetres, requiresFabric,findFabricShortages,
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
export async function unitPricing(items: CheckoutItem[]) {
  const custom = items.filter((i) => !!i.customization);
  const costs = custom.length
    ? await costSheet(
        custom.flatMap((i) => [i.productId, i.customization!.materialId]),
      )
    : null;
  return (product:Shippable,item:CheckoutItem):{price?:number|null;usageCm?:number}=>{
    if(!item.customization)return {price:requiresFabric(product)?null:product.price}
    return customCut(costs?.get(item.productId),costs?.get(item.customization.materialId),metresToCentimetres(product.fabricRequiredMeters)||0,item.alphaSize)??{price:null,usageCm:0}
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
  const [products, price, materials] = await Promise.all([
    client.fetch<Shippable[]>(
      PRODUCTS_BY_IDS_QUERY,
      { ids: items.map((i) => i.productId) },
      { cache: "no-store", stega: false },
    ),
    unitPricing(items),
    items.some((i) => i.customization)
      ? client.fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
      : [],
  ]);
  const lines=items.map((i) => {
    const p = products.find((p) => p._id === i.productId);
    if (!p || !p.name || p.catalogVisible === false)
      throw Error("Unavailable item");
    const {price:unitPrice,usageCm}=price(p,i);
    const customization=i.customization?resolveFabricSelection(p,i.customization,materials,usageCm,i.alphaSize):undefined
    if (!unitPrice || unitPrice !== i.price) throw Error("Price changed");
    return {
      quantity: i.quantity,
      customization,
      name: p.name,
      unitPrice,
      ...shippingFields(p),
      fulfilment: needsHeight(p, i.customization) ? "custom" : "ready",
    };
  });
  if(findFabricShortages(lines,materials).length)throw Error("Not enough fabric for the bag.")
  return lines;
}
