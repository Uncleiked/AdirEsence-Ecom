import { z } from "zod";
import { ALPHA_SIZES, type AlphaSize } from "../sizing/garment-sizing.ts";
import { sizeKey } from "./stock.ts";

const money = z.number().int().min(0).max(100_000_000);
const yards = z.number().min(0.01).max(1000).multipleOf(0.01);
export const bundleSchema = z.object({
  bundleYards: yards,
  bundlePrice: money.positive(),
});
// Prefix the keys because Sanity field names cannot begin with a digit.
export const styleSchema = z.object({
  yards: yards.max(21.87),
  cuts: z
    .partialRecord(
      z.enum(ALPHA_SIZES.map(sizeKey)),
      z.union([z.literal(0), yards.max(21.87)]),
    )
    .optional(),
  tailoring: money,
  packaging: money,
  profit: money,
});
export type Bundle = z.infer<typeof bundleSchema>;
export type Style = z.infer<typeof styleSchema>;
export type Cut = { price: number; usageCm: number; usageYards?: number };
import { cutCm } from "./yardage.ts";
export { cutCm };

export function suggestedYards(base: number, size: AlphaSize) {
  if (base !== 3) return base;
  return size === "4XL" || size === "5XL"
    ? 5
    : size === "2XL" || size === "3XL"
      ? 4
      : 3;
}
export function styleFromForm(form: FormData) {
  const amount = (key: string) => {
    const raw = String(form.get(key) ?? "").trim();
    return raw !== "" ? Number(raw) : null;
  };
  const cuts = Object.fromEntries(
    ALPHA_SIZES.flatMap((size) => {
      const value = amount("cut" + size);
      return value == null ? [] : [[sizeKey(size), value]];
    }),
  );
  return styleSchema.parse({
    yards: amount("yards"),
    tailoring: amount("tailoring"),
    packaging: amount("packaging"),
    profit: amount("profit"),
    cuts,
  });
}

// Round the fabric cost once. Preserve exact yardage and the equivalent for metre rolls.
export function customCut(
  style: unknown,
  bundle: unknown,
  baseCm?: number,
  size?: AlphaSize,
): Cut | null {
  const s = styleSchema.safeParse(style),
    b = bundleSchema.safeParse(bundle);
  if (
    !s.success ||
    !b.success ||
    (baseCm !== undefined && cutCm(s.data.yards) !== baseCm)
  )
    return null;
  const { yards, cuts, tailoring, packaging, profit } = s.data;
  const quantity = size
    ? (cuts?.[sizeKey(size)] ?? suggestedYards(yards, size))
    : yards;
  const cost = Math.round(
    (b.data.bundlePrice * Math.round(quantity * 100)) /
      Math.round(b.data.bundleYards * 100),
  );
  const price = cost + tailoring + packaging + profit;
  return cost > 0 && price <= 100_000_000
    ? { price, usageCm: cutCm(quantity), usageYards: quantity }
    : null;
}
export function customPrice(
  style: unknown,
  bundle: unknown,
  baseCm?: number,
  size?: AlphaSize,
) {
  return customCut(style, bundle, baseCm, size)?.price ?? null;
}
