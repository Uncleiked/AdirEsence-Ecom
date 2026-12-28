import { garmentPolicy, type GarmentCategory } from "./garment-policy.ts";
import { ALPHA_SIZES, type AlphaSize } from "../sizing/garment-sizing.ts";
export type SizeStock = Partial<Record<string, number | null>>;
export interface Supply {
  stock?: number | null;
  sizeStock?: SizeStock | null;
  customOnly?: boolean | null;
  openOrders?: boolean | null;
}
export const sizeKey = (size: string) => "size" + size;
export const onDemand = (s: Supply) =>
  !!s.customOnly && !!s.openOrders && !s.sizeStock;
export function available(s: Supply, size?: string) {
  if (onDemand(s)) return 100;
  const cap = Math.max(0, Math.floor(s.stock || 0));
  if (!s.sizeStock) return cap;
  return size ? Math.max(0, Math.min(cap, s.sizeStock[sizeKey(size)] || 0)) : 0;
}
export function consumeSizes(
  product: Supply,
  items: { alphaSize?: string; quantity: number }[],
) {
  if (!product.sizeStock) return {};
  const next = { ...product.sizeStock };
  for (const item of items) {
    const size = item.alphaSize;
    if (
      !size ||
      !ALPHA_SIZES.includes(size as AlphaSize) ||
      item.quantity > available({ ...product, sizeStock: next }, size)
    )
      return null;
    next[sizeKey(size)] = (next[sizeKey(size)] || 0) - item.quantity;
  }
  return { sizeStock: next };
}
export const MIN_HEIGHT = 90,
  MAX_HEIGHT = 250;
export function isTailored(product: Supply, material: unknown) {
  return !!product.customOnly || !!material;
}
export function needsHeight(
  product: Supply & { category?: GarmentCategory | null },
  material: unknown,
) {
  return !garmentPolicy(product.category).top && isTailored(product, material);
}
export function validHeight(n: unknown): n is number {
  return (
    typeof n === "number" &&
    Number.isInteger(n) &&
    n >= MIN_HEIGHT &&
    n <= MAX_HEIGHT
  );
}
