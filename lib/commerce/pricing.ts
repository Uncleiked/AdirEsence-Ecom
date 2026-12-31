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
export const styleSchema = z
  .object({
    yards: yards.max(21.87),
    cuts: z
      .partialRecord(
        z.enum(ALPHA_SIZES.map(sizeKey)),
        z.union([z.literal(0), yards.max(21.87)]),
      )
      .nullish(),
    tailoring: money,
    packaging: money,
    // Legacy flat profits are retained until the merchant opts into a margin.
    profit: money.nullish(),
    marginPercent: z.number().min(0).max(99.99).multipleOf(0.01).nullish(),
  })
  .refine((s) => s.marginPercent != null || s.profit != null, {
    message: "Enter a gross margin between 0 and 99.99%.",
    path: ["marginPercent"],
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
export function styleFromForm(form: FormData, legacyProfit?: number | null) {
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
    ...(amount("marginPercent") != null
      ? { marginPercent: amount("marginPercent") }
      : {
          profit: form.has("marginPercent") ? legacyProfit : amount("profit"),
        }),
    cuts,
  });
}

// Round the fabric cost once. Preserve exact yardage and the equivalent for metre rolls.
export function pricedCut(
  style: unknown,
  bundle: unknown,
  baseCm?: number,
  size?: AlphaSize,
) {
  const s = styleSchema.safeParse(style),
    b = bundleSchema.safeParse(bundle);
  if (
    !s.success ||
    !b.success ||
    (baseCm !== undefined && cutCm(s.data.yards) !== baseCm)
  )
    return null;
  const { yards, cuts, tailoring, packaging, profit, marginPercent } = s.data;
  const quantity = size
    ? (cuts?.[sizeKey(size)] ?? suggestedYards(yards, size))
    : yards;
  const fabricCost = Math.round(
    (b.data.bundlePrice * Math.round(quantity * 100)) /
      Math.round(b.data.bundleYards * 100),
  );
  const unitCost = fabricCost + tailoring + packaging;
  // Integer basis points avoid float drift around half-naira rounding boundaries.
  const price =
    marginPercent == null
      ? unitCost + (profit ?? 0)
      : Math.round(
          (unitCost * 10000) / (10000 - Math.round(marginPercent * 100)),
        );
  if (!fabricCost || price > 100_000_000) return null;
  return {
    price,
    usageCm: cutCm(quantity),
    usageYards: quantity,
    fabricCost,
    unitCost,
    profitNaira: price - unitCost,
    margin: (100 * (price - unitCost)) / price,
    markup: (100 * (price - unitCost)) / unitCost,
  };
}

// Only the public offer may be passed to storefront components.
export function customCut(
  style: unknown,
  bundle: unknown,
  baseCm?: number,
  size?: AlphaSize,
): Cut | null {
  const result = pricedCut(style, bundle, baseCm, size);
  return result
    ? {
        price: result.price,
        usageCm: result.usageCm,
        usageYards: result.usageYards,
      }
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
