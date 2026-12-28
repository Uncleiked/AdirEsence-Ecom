"use server";

import { unitPricing } from "@/lib/commerce/parcel";
import { sanityFetch } from "@/sanity/lib/live";
import { PRODUCTS_BY_IDS_QUERY } from "@/lib/sanity/queries/products";
import { client } from "@/sanity/lib/client";
import { checkoutItemsSchema } from "@/lib/validation/checkout";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import {
  assessCartAvailability,
  type AvailabilityProduct,
} from "@/lib/customization/cart-availability";
import type { FabricMaterial } from "@/lib/customization/fabrics";

export async function fetchProductStock(productIds: string[]) {
  const { data } = await sanityFetch({
    query: PRODUCTS_BY_IDS_QUERY,
    params: {
      ids: productIds,
    },
  });
  return data;
}

export async function fetchCartAvailability(value: unknown) {
  const items = checkoutItemsSchema.parse(value);
  const [products, materials] = await Promise.all([
    client.fetch<AvailabilityProduct[]>(
      PRODUCTS_BY_IDS_QUERY,
      { ids: [...new Set(items.map((item) => item.productId))] },
      { cache: "no-store", stega: false },
    ),
    items.some((item) => item.customization)
      ? client.fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
      : Promise.resolve([]),
  ]);
  const priceFor = await unitPricing(items, products);
  const prices = new Map(
    items.map((i) => {
      const p = products.find((p) => p._id === i.productId);
      return [i.lineId, p ? priceFor(p, i) : { price: null }] as const;
    }),
  );
  return assessCartAvailability(items, products, materials, prices);
}
