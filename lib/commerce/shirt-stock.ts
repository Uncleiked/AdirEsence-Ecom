import { ALPHA_SIZES } from "../sizing/garment-sizing.ts";
import { sizeKey, type SizeStock } from "./stock.ts";
import { garmentPolicy } from "./garment-policy.ts";

type ShirtCounts = {
  sizeStock?: SizeStock | null;
  stock?: number | null;
  availableSizes?: readonly string[] | null;
};

export function shirtStockIssue(p: ShirtCounts) {
  const sizes =
    p.availableSizes ??
    ALPHA_SIZES.filter((s) => (p.sizeStock?.[sizeKey(s)] ?? 0) > 0);
  if (
    !sizes.length ||
    sizes.some((s) => !ALPHA_SIZES.some((size) => size === s))
  )
    return "Choose the sizes stocked for this colour.";
  if (!Number.isInteger(p.stock) || (p.stock ?? -1) < 0)
    return "Enter a whole number of finished shirts.";
  if (!p.sizeStock)
    return sizes.length === 1 ? null : "Count each size separately in Admin.";
  let total = 0;
  for (const size of ALPHA_SIZES) {
    const count = p.sizeStock[sizeKey(size)] ?? 0;
    if (
      !Number.isInteger(count) ||
      count < 0 ||
      (count > 0 && !sizes.includes(size))
    )
      return "Check the quantity for size " + size + ".";
    total += count;
  }
  return total === p.stock
    ? null
    : "The size counts must add up to the total stock.";
}

// Include a sold-out size while the shop still intends to carry it.
// A size never offered by the shop should not appear on the restock list.
export function lowShirtSizes(
  p: ShirtCounts & { categorySlug?: string | null },
) {
  if (!garmentPolicy({ slug: p.categorySlug }).shirt || shirtStockIssue(p))
    return [];
  return ALPHA_SIZES.flatMap((size) => {
    const count = p.sizeStock
      ? (p.sizeStock[sizeKey(size)] ?? 0)
      : (p.stock ?? 0);
    const listed = p.availableSizes?.includes(size) ?? count > 0;
    return listed && count <= 2 ? [size + " × " + count] : [];
  });
}
