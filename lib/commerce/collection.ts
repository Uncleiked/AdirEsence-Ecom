import { purchaseOptions } from "../customization/purchase.ts";
import type {
  FabricMaterial,
  PurchaseProduct,
} from "../customization/fabrics.ts";
import { purchaseSizing } from "../sizing/garment-sizing.ts";

export interface CollectionFilters {
  readyOnly?: boolean;
  colour?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
}

// Calculate with actual cuts before filtering. A style's old retail price or
// total stock can describe a different size or an earlier production run.
export function filterCollection<T extends PurchaseProduct>(
  products: T[],
  fabrics: (p: T) => FabricMaterial[],
  filters: CollectionFilters = {},
) {
  const colour = filters.colour?.trim().toLowerCase();
  const results = products.flatMap((p) => {
    const { group } = purchaseOptions(
      p,
      fabrics(p),
      [],
      purchaseSizing(p.category) === "alpha",
      true,
    );
    const choices = group.colours
      .flatMap((c) =>
        !colour ||
        c.name.toLowerCase() === colour ||
        (c.original && p.color?.toLowerCase() === colour)
          ? c.available
          : [],
      )
      .filter((o) => !filters.readyOnly || o.kind === "ready");
    const prices = choices.map((o) => o.price);
    if (
      (colour || filters.readyOnly || filters.minPrice || filters.maxPrice) &&
      !prices.some(
        (price) =>
          (!filters.minPrice || price >= filters.minPrice) &&
          (!filters.maxPrice || price <= filters.maxPrice),
      )
    )
      return [];
    const price = prices.length ? Math.min(...prices) : null;
    return [
      {
        ...p,
        offer: {
          price,
          variable: prices.some((value) => value !== price),
          hasCuts: choices.some((o) => !!o.selection),
          tailored:
            choices.length > 0 && choices.every((o) => o.kind === "tailored"),
          finished: choices.some((o) => o.kind === "ready" && !o.selection),
        },
      },
    ];
  });
  if (filters.sort === "price_asc" || filters.sort === "price_desc") {
    const direction = filters.sort === "price_asc" ? 1 : -1;
    results.sort((a, b) => {
      const left = a.offer.price,
        right = b.offer.price;
      if (left === null || right === null)
        return Number(left === null) - Number(right === null);
      return direction * (left - right);
    });
  }
  return results;
}

// Preserve the chosen sort order. Availability comes first, then featured
// designs, then the original shirt ahead of its additional colour listings.
export function categoryHighlights<
  T extends {
    _id: string;
    category?: { slug?: string | null } | null;
    slug?: string | null;
    offer: { price: number | null };
    hasPhoto?: boolean | null;
    shirtOriginalId?: string | null;
  },
>(products: T[], featuredIds: ReadonlySet<string> = new Set()) {
  const groups = new Map<string, T>();
  const rank = (item: T) =>
    Number(item.offer.price != null) * 8 +
    Number(!!item.hasPhoto) * 4 +
    Number(featuredIds.has(item._id)) * 2 +
    Number(!item.shirtOriginalId);
  for (const item of products) {
    const slug = item.category?.slug;
    if (!slug || !item.slug) continue;
    const prior = groups.get(slug);
    if (!prior || rank(item) > rank(prior)) groups.set(slug, item);
  }
  return products.filter(
    (item) => groups.get(item.category?.slug ?? "") === item,
  );
}
