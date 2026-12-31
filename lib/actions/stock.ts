"use server";

import { unstable_rethrow } from "next/navigation";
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
  const parsed = checkoutItemsSchema.safeParse(value);
  if (!parsed.success) return { status: "invalid" as const };
  const items = parsed.data;
  const signal = AbortSignal.timeout(5000);
  try {
    const [products, materials] = await Promise.all([
      client.fetch<AvailabilityProduct[]>(
        PRODUCTS_BY_IDS_QUERY,
        { ids: [...new Set(items.map((item) => item.productId))] },
        { cache: "no-store", stega: false, signal },
      ),
      items.some((item) => item.customization)
        ? client.fetch<FabricMaterial[]>(
            FABRIC_MATERIALS_QUERY,
            {},
            { cache: "no-store", stega: false, signal },
          )
        : Promise.resolve([]),
    ]);
    const priceFor = await unitPricing(items, products, signal);
    const prices = new Map(
      items.map((i) => {
        const p = products.find((p) => p._id === i.productId);
        return [i.lineId, p ? priceFor(p, i) : { price: null }] as const;
      }),
    );
    return {
      status: "verified" as const,
      lines: assessCartAvailability(items, products, materials, prices),
    };
  } catch (error) {
    unstable_rethrow(error);
    // A transport failure says nothing about how many pieces are available.
    console.warn(
      "Cart availability check unavailable.",
      error instanceof Error ? error.name : "Unknown error",
    );
    return { status: "unavailable" as const };
  }
}
